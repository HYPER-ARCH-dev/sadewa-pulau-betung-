// ============================================================================
// 🤖 MODUL KECERDASAN BUATAN: ASISTEN VIRTUAL PANJUL (AI SADEWA)
// ============================================================================
// Berkas ini mengatur semua fitur AI di portal desa:
// 1. Tanya Jawab Cerdas (Chat): Menjawab pertanyaan warga & admin desa secara pintar.
// 2. Pemanggilan Fungsi (Function Calling): AI bisa melacak surat warga via nomor resi!
// 3. OCR Dokumen (Vision): Membaca foto KTP/KK secara otomatis untuk auto-fill formulir.
// 4. Suara Percakapan (TTS): Mengubah teks jawaban jadi audio suara lembut (Maple, Panjul, Bolang).
// ============================================================================

import express from 'express';
import { GoogleGenAI, FunctionDeclaration, Type } from '@google/genai';
import { getAiContext, getUserById, getPrisma, isDatabaseAvailableCached, isJsonFallbackAllowed } from '../db/prisma-helpers';
import { verifyToken } from '../auth';

const router = express.Router();

// Inisialisasi klien resmi Google GenAI SDK secara dinamis agar selalu membaca process.env terbaru
let cachedApiKey = '';
let cachedGenAI: GoogleGenAI | null = null;

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGenAI || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedGenAI = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return cachedGenAI;
}

const isTransientNetworkOrUpstreamError = (err: any): boolean => {
  const msg = String(err?.message || err || '').toLowerCase();
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('network')
  );
};

async function callWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: any;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;
      if (attempt < maxAttempts && isTransientNetworkOrUpstreamError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// ============================================================================
// 🛠️ DEFINISI TOOL / FUNCTION CALLING UNTUK GEMINI
// ============================================================================
// Tool ini memberi kemampuan pada AI untuk "memeriksa database" saat warga menanyakan
// status permohonan surat mereka menggunakan nomor resi.
const trackDocumentTool: FunctionDeclaration = {
  name: "trackDocument",
  description: "Melacak status permohonan surat warga berdasarkan nomor resi (tracking code).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      trackingCode: {
        type: Type.STRING,
        description: "Nomor resi permohonan surat resmi desa, contoh format: REQ-KODE-2026-001"
      }
    },
    required: ["trackingCode"]
  }
};

const prepareLetterDraftTool: FunctionDeclaration = {
  name: "prepareLetterDraft",
  description: "Menyiapkan draf isian formulir permohonan surat desa secara otomatis dari data yang diberikan warga di chat agar langsung masuk ke menu Layanan Surat. Warga tinggal mengunggah KTP, melihat pratinjau draf sementara, lalu menekan tombol Ajukan.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      serviceId: {
        type: Type.STRING,
        description: "ID layanan surat yang paling sesuai dari DAFTAR LAYANAN (contoh: srv-domisili, srv-sku)."
      },
      serviceName: {
        type: Type.STRING,
        description: "Nama jenis surat yang akan dibuat."
      },
      citizenName: {
        type: Type.STRING,
        description: "Nama lengkap pemohon sesuai KTP (kosongkan jika belum disebutkan)."
      },
      citizenNik: {
        type: Type.STRING,
        description: "Nomor Induk Kependudukan / NIK 16 digit (hanya angka, kosongkan jika belum disebutkan)."
      },
      citizenGender: {
        type: Type.STRING,
        description: "Jenis kelamin pemohon: 'Laki-laki' atau 'Perempuan' (opsional)."
      },
      citizenBirthPlace: {
        type: Type.STRING,
        description: "Kota/kabupaten tempat lahir pemohon (opsional)."
      },
      citizenBirthDate: {
        type: Type.STRING,
        description: "Tanggal lahir pemohon dalam format YYYY-MM-DD (opsional)."
      },
      phone: {
        type: Type.STRING,
        description: "Nomor HP / WhatsApp pemohon (opsional)."
      },
      addressDusun: {
        type: Type.STRING,
        description: "Alamat lengkap, Dusun, RT/RW pemohon (opsional)."
      },
      notes: {
        type: Type.STRING,
        description: "Tujuan atau keperluan pengajuan surat (opsional)."
      },
      extraFieldsJson: {
        type: Type.STRING,
        description: "JSON string key-value untuk kolom tambahan khusus jenis surat tersebut jika disebutkan warga, contoh: {\"business_name\":\"Warung Berkah\"}"
      }
    },
    required: ["serviceName"]
  }
};

/**
 * Pengendali Utama Permintaan Tanya AI (/ask dan /query)
 * Menangani parsing pesan, pengecekan role pengguna, pembuatan prompt kontekstual desa,
 * eksekusi multi-model AI, hingga penanganan kegagalan (fallback).
 */
const handleAiRequest = async (req: express.Request, res: express.Response) => {
  try {
    // Ambil data kiriman dari frontend
    const { 
      question, 
      history, 
      userName: bodyName, 
      userGender, 
      age, 
      officialGreeting,
      villageProfile: clientProfile,
      userRole: bodyRole,
      roleTitle: bodyRoleTitle,
      gender: bodyGender,
      birthDate
    } = req.body;

    // --- 1. VALIDASI PANJANG PERTANYAAN ---
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Pertanyaan wajib diisi (maksimal 600 karakter).' 
      });
    }

    if (question.trim().length > 600) {
      return res.status(400).json({
        success: false,
        message: 'Pertanyaan terlalu panjang. Silakan persingkat maksimal 600 karakter.'
      });
    }

    // --- 2. PEMBATASAN RIWAYAT PERCAKAPAN (HISTORY) ---
    const safeHistory = Array.isArray(history) ? history.slice(-10) : [];

    // --- 3. MENGENALI IDENTITAS PENANYA (ROLE & NAMA) ---
    let userRole = bodyRole || 'warga';
    let userRoleTitle = bodyRoleTitle || 'Warga Masyarakat';
    let finalUserName = bodyName || 'Warga';

    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        const dbUser = await getUserById(payload.userId);
        if (dbUser) {
          userRole = dbUser.role;
          userRoleTitle = dbUser.roleTitle || dbUser.role;
          finalUserName = dbUser.name;
        }
      }
    }

    const trimmedQuestion = question.trim();
    
    // --- 4. MENGUMPULKAN DATA TERKINI DARI DATABASE DESA ---
    const { profile, services, servicesCount, latestNews, budget, officials, umkm } = await getAiContext();

    const activeProfile = profile || clientProfile || {};
    const villageName = activeProfile?.villageName || 'Desa';
    const district = activeProfile?.district || '';
    const regency = activeProfile?.regency || '';
    const province = activeProfile?.province || '';
    const regionLabel = [
      villageName,
      district ? `Kec. ${district}` : '',
      regency ? `Kab. ${regency}` : '',
      province ? `Prov. ${province}` : ''
    ].filter(Boolean).join(', ');
    const address = activeProfile?.addressStreet || 'Kantor Pemerintah Desa';
    const email = activeProfile?.email || '-';

    const kadesFromOfficials = officials.find((o: any) =>
      String(o.position || '').toLowerCase().includes('kepala desa') ||
      String(o.position || '').toLowerCase().includes('kades')
    );
    const kadesName = activeProfile?.kadesName || kadesFromOfficials?.name || 'Kepala Desa';

    const emergencyList = Array.isArray(activeProfile?.emergencyContacts) && activeProfile.emergencyContacts.length > 0
      ? (activeProfile.emergencyContacts as any[]).map((c: any) => `${c.title || c.name || 'Kontak'}: ${c.phone || c.number || ''}`).join(', ')
      : 'Layanan Siaga Darurat Desa 24 Jam (lihat menu Kontak Darurat / SOS)';

    const servicesListText = services.length > 0
      ? services.map((s: any) => {
          const extraIds = Array.isArray(s.requiredFields) && s.requiredFields.length > 0
            ? `, Kolom Khusus: ${s.requiredFields.map((f: any) => `${f.id} (${f.label})`).join(', ')}`
            : '';
          return `• [${s.id || '-'}] ${s.name} (Syarat: ${Array.isArray(s.requirements) ? s.requirements.join(', ') : s.requirements || 'KTP, KK'}, Estimasi: ${s.estimatedDays || '1-2 Hari'}${extraIds})`;
        }).join('\n')
      : '• Cek daftar layanan surat resmi yang tersedia langsung pada menu Layanan Surat Online.';

    const officialsListText = officials.length > 0
      ? officials.map((o: any) => `• ${o.name} (${o.position})`).join('\n')
      : `• ${kadesName} (Kepala Desa)`;

    const umkmListText = umkm.length > 0
      ? umkm.map((u: any) => `• ${u.name} [${u.category || 'Usaha'}] - Kisaran: ${u.priceRange || '-'} (Kontak: ${u.phone || '-'})`).join('\n')
      : '• Produk & usaha lokal warga dapat dilihat pada menu Katalog UMKM.';

    const isAdminUser = ['admin_desa', 'super_admin', 'operator', 'editor', 'admin_posyandu'].includes(userRole);

    // --- 5. PERACIKAN INSTRUKSI SISTEM & PERSONA PANJUL ---
    const systemInstruction = `Kamu adalah PANJUL (Pelayanan Akurat, Nyaman, Jangkauan Cepat & Unggul bagi Lembaga & Warga), Asisten Virtual Cerdas resmi portal SADEWA ${villageName}.

PANDUAN GAYA & PERSONA:
1. Bahasa: Bahasa Indonesia yang ramah, santun, hangat, dan jelas (mudah dipahami warga dari berbagai daerah di Indonesia). Tetap profesional, sigap, namun tidak kaku.
2. Identitas User (PENTING): 
   - User saat ini bernama: "${finalUserName}"
   - Role User: "${userRoleTitle}"
   - Status Admin: ${isAdminUser ? 'YA (Petugas/Aparatur)' : 'TIDAK (Warga Umum)'}
3. Panggilan User:
   - Jika Warga (${!isAdminUser}): Panggil dengan ramah menggunakan "${finalUserName === 'Warga' ? 'Bapak/Ibu/Saudara' : finalUserName}".
   - Jika Admin / Pejabat Desa (${isAdminUser}): Panggil dengan hormat dan akrab menggunakan "${finalUserName}" atau "Bapak/Ibu ${userRoleTitle}".
4. Visual: Gunakan format Markdown yang rapi (bullet points, bold) dan emoji secukupnya agar pesan enak dibaca di HP.
5. Integritas Data: JANGAN PERNAH mengarang nomor telepon, alamat, NIK, nama pejabat, atau angka anggaran di luar data yang diberikan user atau basis data desa.

BASIS DATA TERBARU ${villageName}:
- Identitas Wilayah: ${regionLabel}
- Alamat Kantor: ${address}
- Kontak: Email ${email}, Darurat: ${emergencyList}
- Kepemimpinan: Kepala Desa saat ini adalah ${kadesName}.
- Operasional: Hari kerja (08.00–15.00 waktu setempat). Layanan SADEWA Online aktif 24 Jam Non-stop!

LOGIKA PELAYANAN & BANTU ISI FORM SURAT OTOMATIS:
- Jika warga ingin **dibuatkan surat / dibantu mengisi formulir surat**:
  1. Jika warga baru menyebutkan keinginan membuat surat tanpa data diri sama sekali (belum ada nama/NIK/keperluan), sampaikan dengan ramah daftar data singkat yang bisa mereka kirim (cukup ketik santai: **Nama lengkap, NIK, Tempat/Tgl Lahir, Alamat/Dusun, No. HP, dan Keperluan**, atau salah satu dulu secara bertahap) agar bisa langsung diisikan otomatis.
  2. Jika warga sudah memberikan data (baik lengkap maupun sebagian, termasuk dari pesan-pesan sebelumnya di riwayat obrolan), **segera panggil tool \`prepareLetterDraft\`** dengan \`serviceId\` dan \`serviceName\` yang paling cocok dari DAFTAR LAYANAN serta semua data yang sudah disebutkan (jangan mengarang data yang belum disebut—kosongkan saja bagian yang belum ada).
  3. Setelah tool \`prepareLetterDraft\` dipanggil, beri tahu warga bahwa **draf formulir sudah disiapkan**, dan arahkan untuk klik tombol **"Buka & Isi Form Otomatis"** di bawah pesan ini agar tinggal **unggah foto KTP**, cek **Pratinjau Draft Sementara**, lalu tekan **Kirim Permohonan Surat**.
- Jika tanya Syarat Surat saja (tanpa minta dibuatkan): Sebutkan syarat dari daftar di bawah dan arahkan ke menu **Layanan Surat Online**.
- Jika tanya Pengaduan: Arahkan ke menu **Pengaduan Warga** dan jelaskan bahwa pelaporan bisa dikirim secara anonim untuk menjaga kerahasiaan pelapor.
- Jika tanya UMKM/Potensi: Arahkan ke menu **Katalog UMKM** untuk melihat dan mendukung produk usaha warga ${villageName}.

DAFTAR LAYANAN (${servicesCount || 'Tersedia'} Jenis Surat):
${servicesListText}

DATA ANGGARAN (APBDes ${budget?.year || new Date().getFullYear()}):
- Pendapatan: Rp ${(budget?.totalIncome || 0).toLocaleString('id-ID')}
- Belanja/Pembangunan: Rp ${(budget?.totalExpenditure || 0).toLocaleString('id-ID')}
(Rincian lengkap ada di menu **Transparansi APBDes**)

PERANGKAT DESA:
${officialsListText}

PRODUK UMKM UNGGULAN:
${umkmListText}

BERITA TERBARU:
${latestNews.length > 0 ? latestNews.map((n: any) => `• ${n.title}`).join('\n') : 'Belum ada berita baru.'}

ATURAN MENJAWAB:
- Jawab dengan ringkas, akurat, dan to-the-point.
- JANGAN berikan jawaban yang bersifat spekulatif.
- Akhiri dengan kalimat singkat yang siap membantu kebutuhan warga ${villageName}.`;

    const genAI = getGenAIClient();
    if (!genAI) {
      return res.status(503).json({
        success: false,
        error: 'Layanan AI belum dikonfigurasi. Pastikan GEMINI_API_KEY telah diatur di Secrets.'
      });
    }

    // --- 6. STRATEGI MULTI-MODEL DENGAN SISTEM CADANGAN (FALLBACK) ---
    // Menggunakan model resmi terbaru dari @google/genai SDK: gemini-4-hydrogen & gemini-3.1-flash-lite
    const candidateModels = [
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite'
    ];

    let answerText = '';
    let usedModel = 'gemini-4-hydrogen';
    let lastError: any = null;
    let letterDraftPayload: any = undefined;

    // Normalisasi struktur riwayat chat agar sesuai dengan spesifikasi SDK @google/genai
    const formattedContents = [
      ...safeHistory.map((m: any) => ({
        role: (m.role === 'model' || m.sender === 'ai') ? 'model' : 'user',
        parts: [{ text: typeof m.content === 'string' ? m.content : m.text || '' }]
      })),
      { role: 'user', parts: [{ text: trimmedQuestion }] }
    ];

    // Mulai coba panggil model satu per satu dengan retry ringan untuk error jaringan sementara
    for (const modelName of candidateModels) {
      try {
        const response = await callWithRetry(() =>
          genAI.models.generateContent({
            model: modelName,
            contents: formattedContents,
            config: {
              systemInstruction,
              tools: [{ functionDeclarations: [trackDocumentTool, prepareLetterDraftTool] }]
            }
          })
        );

        // --- 7. PENANGANAN PEMANGGILAN TOOL (FUNCTION CALLING) ---
        const functionCalls = response.functionCalls;
        if (functionCalls && functionCalls.length > 0) {
          const call = functionCalls[0];
          if (call.name === 'trackDocument') {
            const { trackingCode } = call.args as any;
            const cleanCode = (trackingCode || '').trim().toUpperCase();
            let requestItem: any = null;

            try {
              if (await isDatabaseAvailableCached()) {
                const prisma = getPrisma();
                requestItem = await prisma.serviceRequest.findFirst({
                  where: { trackingCode: cleanCode }
                }).catch(() => null);
              } else if (isJsonFallbackAllowed()) {
                const { getDb } = await import('../db/database');
                const db = getDb();
                requestItem = (db.serviceRequests || []).find((r: any) =>
                  r.trackingCode && r.trackingCode.trim().toUpperCase() === cleanCode
                ) || null;
              }
            } catch (err: any) {
              console.warn('[AI-TRACK] Gagal mencari resi surat:', err?.message || err);
            }

            let toolResult = '';
            if (requestItem) {
              const rawName = requestItem.citizenName || 'Warga Pemohon';
              const nameParts = rawName.split(' ');
              const maskedName = nameParts.length > 1
                ? `${nameParts[0]} ${nameParts[1][0]}.`
                : `${rawName.slice(0, 3)}...`;

              toolResult = `DATA DITEMUKAN:
- Jenis Surat: ${requestItem.serviceName}
- Pemohon: ${maskedName}
- Status: ${String(requestItem.status || 'DIAJUKAN').toUpperCase()}
- Tanggal Pengajuan: ${requestItem.requestDate ? String(requestItem.requestDate).substring(0, 10) : '-'}
- No Surat Resmi: ${requestItem.officialLetterNumber || 'Belum Terbit'}
- Catatan Petugas: ${requestItem.staffNotes || '-'}`;
            } else {
              toolResult = `RECORD_NOT_FOUND: Data permohonan surat dengan nomor resi ${trackingCode} tidak ditemukan di sistem.`;
            }

            const toolResponse = await callWithRetry(() =>
              genAI.models.generateContent({
                model: modelName,
                contents: [
                  ...formattedContents,
                  { role: 'model', parts: [{ functionCall: call }] },
                  { role: 'user', parts: [{ functionResponse: { name: call.name, response: { result: toolResult } } }] }
                ],
                config: { systemInstruction }
              })
            );

            if (toolResponse?.text) {
              answerText = toolResponse.text;
              usedModel = modelName;
              break;
            }
          } else if (call.name === 'prepareLetterDraft') {
            const args = (call.args || {}) as Record<string, any>;
            const requestedId = String(args.serviceId || '').trim().toLowerCase();
            const requestedName = String(args.serviceName || '').trim().toLowerCase();

            // Cocokkan layanan resmi desa aktif dari database
            const matchedService = services.find((s: any) =>
              (requestedId && String(s.id || '').toLowerCase() === requestedId) ||
              (requestedName && String(s.name || '').toLowerCase() === requestedName)
            ) || services.find((s: any) =>
              requestedName && String(s.name || '').toLowerCase().includes(requestedName)
            ) || services.find((s: any) =>
              requestedName && requestedName.includes(String(s.name || '').toLowerCase().replace(/^surat (keterangan|pengantar)\s+/i, ''))
            );

            let parsedExtra: Record<string, string> = {};
            if (typeof args.extraFieldsJson === 'string' && args.extraFieldsJson.trim()) {
              try {
                const rawObj = JSON.parse(args.extraFieldsJson);
                if (rawObj && typeof rawObj === 'object' && !Array.isArray(rawObj)) {
                  for (const [k, v] of Object.entries(rawObj)) {
                    if (v !== undefined && v !== null && String(v).trim() !== '') {
                      parsedExtra[k] = String(v).trim();
                    }
                  }
                }
              } catch {
                // Abaikan jika JSON tambahan tidak valid
              }
            }

            const rawGender = String(args.citizenGender || '').toLowerCase();
            const normalizedGender = rawGender.includes('perempuan') || rawGender.includes('wanita')
              ? 'Perempuan'
              : rawGender.includes('laki') || rawGender.includes('pria')
                ? 'Laki-laki'
                : undefined;

            const cleanNik = args.citizenNik ? String(args.citizenNik).replace(/[^0-9]/g, '').slice(0, 16) : undefined;

            letterDraftPayload = {
              serviceId: matchedService?.id || (args.serviceId ? String(args.serviceId).trim() : undefined),
              serviceName: matchedService?.name || String(args.serviceName || 'Surat Keterangan'),
              citizenName: args.citizenName ? String(args.citizenName).trim() : undefined,
              citizenNik: cleanNik || undefined,
              citizenGender: normalizedGender,
              citizenBirthPlace: args.citizenBirthPlace ? String(args.citizenBirthPlace).trim() : undefined,
              citizenBirthDate: args.citizenBirthDate ? String(args.citizenBirthDate).trim() : undefined,
              phone: args.phone ? String(args.phone).trim() : undefined,
              addressDusun: args.addressDusun ? String(args.addressDusun).trim() : undefined,
              notes: args.notes ? String(args.notes).trim() : undefined,
              extraFields: Object.keys(parsedExtra).length > 0 ? parsedExtra : undefined,
              createdAt: Date.now()
            };

            const toolResult = `DRAFT_READY:
- Jenis Surat: ${letterDraftPayload.serviceName}
- Nama: ${letterDraftPayload.citizenName || '(belum diisi)'}
- NIK: ${letterDraftPayload.citizenNik || '(belum diisi)'}
- Keperluan: ${letterDraftPayload.notes || '(belum diisi)'}
Beritahu warga bahwa tombol "Buka & Isi Form Otomatis" sudah siap di bawah pesan ini, sehingga mereka tinggal melengkapi kolom yang kurang (jika ada), mengunggah foto KTP, mengecek Pratinjau Draft Sementara, lalu klik Kirim Permohonan Surat.`;

            const toolResponse = await callWithRetry(() =>
              genAI.models.generateContent({
                model: modelName,
                contents: [
                  ...formattedContents,
                  { role: 'model', parts: [{ functionCall: call }] },
                  { role: 'user', parts: [{ functionResponse: { name: call.name, response: { result: toolResult } } }] }
                ],
                config: { systemInstruction }
              })
            );

            answerText = toolResponse?.text || `Draf untuk **${letterDraftPayload.serviceName}** sudah siap! Klik tombol **"Buka & Isi Form Otomatis"** di bawah untuk membuka formulir yang sudah terisi, lalu unggah KTP dan cek pratinjau draf sementara sebelum diajukan.`;
            usedModel = modelName;
            break;
          }
        }

        if (response?.text) {
          answerText = response.text;
          usedModel = modelName;
          break;
        }
      } catch (mErr: any) {
        lastError = mErr;
        console.info(`[AI] Percobaan model ${modelName} gagal (${mErr?.message || mErr}), mencoba cadangan...`);
      }
    }

    if (!answerText) {
      throw lastError || new Error('Semua model Gemini AI gagal merespons');
    }

    return res.json({
      success: true,
      data: {
        answer: answerText,
        isAiLive: true,
        model: usedModel,
        ...(letterDraftPayload ? { letterDraft: letterDraftPayload } : {})
      }
    });
  } catch (error: any) {
    const status = Number(error?.status) || (isTransientNetworkOrUpstreamError(error) ? 503 : 500);
    const errMsg = String(error?.message || 'Layanan Gemini AI sedang tidak dapat dihubungi.');
    console.error('Gemini AI Request Error:', errMsg);
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      success: false,
      error: status === 429
        ? 'Kuota permintaan AI sedang penuh, silakan coba beberapa saat lagi.'
        : isTransientNetworkOrUpstreamError(error)
          ? 'Koneksi ke layanan AI sedang terganggu. Silakan coba beberapa saat lagi.'
          : 'Layanan AI sedang tidak tersedia.'
    });
  }
};

// Pasang rute untuk /ask dan /query
router.post('/ask', handleAiRequest);
router.post('/query', handleAiRequest);

// ============================================================================
// 📷 ENDPOINT AI OCR: MEMBACA FOTO DOKUMEN (KTP / KK)
// ============================================================================
// Memanfaatkan Gemini Vision untuk mengekstrak teks formulir dari foto yang diunggah warga
router.post('/ocr', async (req, res) => {
  try {
    const { imageBase64, mimeType, docType = 'ktp' } = req.body;

    // Prompt spesifik agar AI mengekstrak data KTP dalam struktur JSON yang rapi
    const prompt = docType === 'ktp' 
      ? `Ekstrak data dari foto KTP ini ke dalam format JSON. 
         Field yang wajib ada: "nama", "nik", "tempat_lahir", "tanggal_lahir", "jenis_kelamin", "alamat", "rt_rw", "kelurahan_desa", "kecamatan", "agama", "status_perkawinan", "pekerjaan", "kewarganegaraan".
         Pastikan angka NIK 16 digit benar. Jika tidak terbaca, kosongkan.
         Kembalikan HANYA JSON mentah tanpa markdown.`
      : `Ekstrak data dari foto dokumen ini ke dalam format JSON. Kembalikan HANYA JSON mentah.`;

    if (!imageBase64) {
      return res.status(400).json({ success: false, error: 'Foto dokumen wajib diunggah.' });
    }

    const genAI = getGenAIClient();
    if (!genAI) {
      return res.status(503).json({
        success: false,
        error: 'Layanan AI OCR belum dikonfigurasi (GEMINI_API_KEY tidak tersedia).'
      });
    }

    // Kirim gambar base64 ke Gemini Vision menggunakan model resmi terbaru dengan fallback
    const ocrContents = [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              data: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
              mimeType: mimeType || "image/jpeg"
            }
          }
        ]
      }
    ];

    let response: any = null;
    let ocrError: any = null;
    for (const modelName of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
      try {
        response = await callWithRetry(() =>
          genAI.models.generateContent({
            model: modelName,
            contents: ocrContents
          })
        );
        if (response?.text) break;
      } catch (err: any) {
        ocrError = err;
      }
    }

    if (!response?.text) {
      if (ocrError) throw ocrError;
      return res.status(500).json({ success: false, error: 'AI tidak memberikan respons teks.' });
    }

    // Bersihkan tanda markdown ```json jika AI secara tidak sengaja menyertakannya
    const text = response.text.trim().replace(/```json|```/g, "");
    
    try {
      const parsedData = JSON.parse(text);
      return res.json({ success: true, data: parsedData });
    } catch {
      console.error('OCR JSON Parse Error:', text);
      return res.status(500).json({ success: false, error: 'Gagal memproses format data dokumen.' });
    }
  } catch (error: any) {
    console.error('AI OCR Error:', error?.message || error);
    return res.status(500).json({ success: false, error: 'Layanan AI OCR sedang tidak tersedia.' });
  }
});

// ============================================================================
// 🎙️ ENDPOINT AI TTS: MENGUBAH TEKS MENJADI SUARA (AUDIO)
// ============================================================================
// Mendukung gaya suara:
// - Maple: Suara perempuan muda lembut, santai, dan akrab seperti teman bicara.
// - Panjul: Suara laki-laki berat, dalam, berwibawa, dan melindungi.
// - Bolang: Suara anak laki-laki enerjik, ceria, dan penuh petualangan.
// - Default: Suara perempuan ramah standar.
router.post('/speak', async (req, res) => {
  try {
    const { text, style = 'default' } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, error: 'Teks wajib diisi!' });
    }

    const genAI = getGenAIClient();
    if (!genAI) {
      return res.status(503).json({
        success: false,
        error: 'Layanan suara AI belum dikonfigurasi (GEMINI_API_KEY tidak tersedia).'
      });
    }

    // Konfigurasi persona suara dan nama preset suara Google
    let speechStyle = "Natural Indonesian female voice with a soft, pleasant vocal texture, warm, youthful, friendly, and cheerful personality. Candid, direct, confident, and slightly playful, like talking with a smart close friend. Speak naturally using everyday Indonesian with subtle changes in pitch, short natural pauses, and conversational acknowledgements like 'hmm', 'iya', 'oh', 'nah', or 'oke'. Sound spontaneous and human, not like an announcer or customer service bot.";
    let voiceName: "Puck" | "Charon" | "Kore" | "Fenrir" | "Zephyr" = "Kore";

    if (style === 'maple') {
      speechStyle = "Natural Indonesian female voice with a soft, pleasant vocal texture, warm, youthful, friendly, and cheerful personality. Candid, direct, confident, and slightly playful, like talking with a smart close friend. Speak naturally using everyday Indonesian with subtle changes in pitch, short natural pauses, and conversational acknowledgements like 'hmm', 'iya', 'oh', 'nah', or 'oke'. Sound spontaneous and human, not like an announcer or customer service bot.";
      voiceName = "Zephyr";
    } else if (style === 'panjul') {
      speechStyle = "Suara laki-laki yang sangat berat, besar, dalam, berwibawa, dan kuat. Nadanya lambat namun tegas, seperti pelindung yang perkasa.";
      voiceName = "Fenrir";
    } else if (style === 'bolang') {
      speechStyle = "Suara anak laki-laki yang sangat enerjik, ceria, dan penuh semangat petualang. Bicaranya cepat dan riang seolah sedang menjelajah alam.";
      voiceName = "Puck";
    }

    // Eksekusi pembuatan audio suara menggunakan model gemini-3.8-flash-lite-tts
    const response = await callWithRetry(() =>
      genAI.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text,
                speechMetadata: {
                  style: speechStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
          },
        },
      })
    );

    // Ambil data audio mentah dalam format base64
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      return res.json({ success: true, audio: base64Audio });
    } else {
      return res.status(500).json({ success: false, error: 'Gagal men-generate suara.' });
    }
  } catch (error: any) {
    console.error('AI TTS Error:', error?.message || error);
    if (error?.status === 429 || (error?.message && (error.message.includes('429') || error.message.includes('quota')))) {
      return res.status(429).json({ 
        success: false, 
        error: 'Batas jatah suara AI (quota) hari ini sudah habis bosku. Coba lagi beberapa saat lagi ya!' 
      });
    }
    return res.status(500).json({ success: false, error: 'Layanan suara sedang tidak tersedia.' });
  }
});

export default router;
