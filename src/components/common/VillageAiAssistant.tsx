// ============================================================================
// 🤖 KOMPONEN ASISTEN VIRTUAL PANJUL (FLOATING AI WIDGET)
// ============================================================================
// Komponen ini menampilkan tombol melayang (floating button) di pojok kanan bawah
// yang dapat diklik oleh warga atau admin desa untuk membuka ruang obrolan cerdas.
// Fitur-fitur unggulannya:
// 1. Tanya Jawab Cerdas seputar syarat surat, jam kantor, anggaran APBDes, dll.
// 2. Input Suara (Voice-to-Text): Warga cukup bicara lewat mikrofon HP.
// 3. Audio Pembaca Jawaban (TTS): Menyuarakkan jawaban dengan pilihan karakter suara:
//    - Sadewi: Suara perempuan ramah standar.
//    - Maple: Suara perempuan muda super lembut & akrab.
//    - Panjul: Suara laki-laki berat berwibawa & gagah.
//    - Bolang: Suara bocah petualang ceria & lincah.
// 4. Jawaban Cadangan Offline (Local Fallback): Tetap bisa menjawab jika kuota API habis.
// ============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { Send, X, RefreshCw, MessageSquare, ChevronDown, ChevronLeft, Check, Copy, Mic, MicOff, Volume2, VolumeX, FileText, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { PanjulLetterDraft } from '../../types';
import { EmergencySosModal } from './EmergencySosModal';

const SosBeaconIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M12 3.25L4.75 6.35V11.6C4.75 16.05 7.84 19.98 12 21.15C16.16 19.98 19.25 16.05 19.25 11.6V6.35L12 3.25Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M12 8.75V14.75M9 11.75H15"
      stroke="#fde68a"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M19.25 4.25C20.35 5.15 21 6.45 21 7.85"
      stroke="#fde68a"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const PanjulCoreIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M5.5 4.75H18.5C20.0188 4.75 21.25 5.98122 21.25 7.5V15.5C21.25 17.0188 20.0188 18.25 18.5 18.25H10.25L6.15 21.15C5.65 21.5 4.95 21.15 4.95 20.53V18.25C3.75 18.02 2.75 16.88 2.75 15.5V7.5C2.75 5.98122 3.98122 4.75 5.5 4.75Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M12 7.5L13.15 10.35L16 11.5L13.15 12.65L12 15.5L10.85 12.65L8 11.5L10.85 10.35L12 7.5Z"
      fill="#fde68a"
    />
    <circle cx="17.25" cy="8.25" r="1.15" fill="#6ee7b7" />
  </svg>
);

// Tipe data tiap gelembung pesan chat
interface Message {
  id: string;              // ID unik pesan
  sender: 'user' | 'ai';   // Pengirim: 'user' (warga) atau 'ai' (Panjul)
  text: string;            // Isi teks pesan
  time: string;            // Jam kirim (HH:mm)
  isLive?: boolean;        // Apakah jawaban berasal langsung dari Gemini AI aktif
  letterDraft?: PanjulLetterDraft; // Draf form surat otomatis hasil racikan PANJUL
}

export const VillageAiAssistant: React.FC = () => {
  // Ambil data desa dan info user yang sedang login dari AppContext
  const { villageProfile, currentUser, services, officials, budget, umkm, addToast, navigateTo } = useApp();

  // --- STATE-STATE MANAJEMEN UI CHAT ---
  const [isOpen, setIsOpen] = useState(false);            // Buka / tutup jendela popup chat
  const [isSosOpen, setIsSosOpen] = useState(false);      // Buka / tutup modal tombol darurat SOS
  const [input, setInput] = useState('');                 // Teks yang sedang diketik di kolom input
  const [isLoading, setIsLoading] = useState(false);      // Status sedang menunggu jawaban dari server
  const [isListening, setIsListening] = useState(false);  // Status mikrofon sedang mendengarkan suara user
  const [copiedId, setCopiedId] = useState<string | null>(null);     // ID pesan yang baru saja disalin
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null); // ID pesan yang suaranya sedang berbunyi
  
  // Pilihan karakter suara untuk TTS (Default / Sadewi, Maple, Panjul, Bolang)
  const [voiceStyle, setVoiceStyle] = useState<'default' | 'maple' | 'panjul' | 'bolang'>('default');
  
  // Referensi ke elemen Audio HTML5 untuk memutar dan menghentikan suara
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Cek apakah pengguna saat ini adalah staf/aparatur desa yang punya hak akses khusus
  const isAdmin = currentUser?.role === 'admin_desa' || currentUser?.role === 'super_admin' || currentUser?.role === 'operator' || currentUser?.role === 'editor';

  // --- REKOMENDASI PERTANYAAN KILAT (QUICK PROMPTS) ---
  // Ditampilkan di carousel atas agar warga/admin tidak perlu mengetik panjang lebar
  const QUICK_PROMPTS = isAdmin ? [
    'Bagaimana cara melacak resi surat warga?',
    'Bagaimana cara ganti logo desa?',
    'Cara impor file GeoJSON BPN?',
    'Cara cetak Baliho APBDes 3x2m?',
    'Gimana cara verifikasi dokumen warga?'
  ] : [
    'Buatin surat keterangan (dibantu PANJUL)',
    'Bagaimana cara lacak status pengajuan surat?',
    'Apa saja syarat permohonan Surat Domisili & SKU?',
    'Berapa anggaran Dana Desa (APBDes) tahun ini?',
    `Siapa Kepala ${villageProfile.villageName || 'Desa'} saat ini?`,
    'Bagaimana cara lapor pengaduan warga?'
  ];

  // Kalimat salam pembuka yang ramah dan otomatis mengikuti identitas desa aktif
  const greetingMessage = isAdmin
    ? `Siap! Halo ${currentUser?.name || 'Admin'} (${villageProfile.villageName || 'Desa'}). Panjul siap membantu pengelolaan layanan SADEWA hari ini. Ada fitur atau data yang ingin ditanyakan?`
    : `Halo Warga ${villageProfile.villageName || 'Desa'}! 👋 Saya PANJUL, asisten digital desa Anda. Siap membantu informasi syarat surat, APBDes, UMKM, hingga pelacakan layanan. Ada yang bisa dibantu hari ini?`;

  /**
   * Generator Jawaban Cerdas Offline (Local Fallback)
   * Jika server API tidak bisa dihubungi, fungsi ini membaca kata kunci pertanyaan
   * dan menyusun jawaban akurat dari data desa aktif di memori browser.
   */
  const fallbackLocalAnswer = (question: string) => {
    const q = question.toLowerCase();
    const villageName = villageProfile?.villageName || 'Desa';

    // Panduan kerja khusus admin
    if (isAdmin && (q.includes('cara') || q.includes('ganti') || q.includes('error') || q.includes('cetak') || q.includes('impor'))) {
      return `Halo ${currentUser?.name || 'Admin'} ${villageName}! Ini panduan cepat pengelolaan sistem:
• **Ganti Logo/Profil**: Masuk ke menu **Setting & Identitas**, lalu unggah logo atau perbarui profil desa.
• **Impor GeoJSON**: Buka menu **WebGIS & Peta Desa**, lalu pilih tombol **Impor Peta GeoJSON**.
• **Cetak Baliho**: Buka menu **Transparansi APBDes**, lalu gunakan **Generator Baliho** ukuran 3x2m.
• **Kendala Data**: Periksa kembali format inputan Anda sebelum menyimpan.`;
    }

    // Informasi syarat pembuatan surat
    if (q.includes('syarat') || q.includes('bikin surat') || q.includes('buat surat') || q.includes('surat apa saja') || q.includes('layanan')) {
      const list = services.length > 0
        ? services.slice(0, 5).map(s => `• **${s.name}**: ${s.requirements.slice(0, 3).join(', ')} (Estimasi ${s.estimatedDays})`).join('\n')
        : '• Daftar lengkap layanan surat tersedia langsung di menu **Layanan Surat**.';
      return `Halo Warga ${villageName}! Pengajuan surat dapat dilakukan secara online lewat menu **Layanan Surat**. Berikut beberapa layanannya:

${list}

Setelah mengajukan, Anda akan mendapatkan **Nomor Resi** untuk memantau progres surat secara langsung.`;
    }

    // Informasi kepala desa dan perangkat
    if (q.includes('kepala desa') || q.includes('kades') || q.includes('perangkat') || q.includes('aparatur')) {
      const kades = officials.find(o => o.position.toLowerCase().includes('kepala desa')) || officials[0];
      const leaderName = kades?.name || villageProfile.kadesName || 'Kepala Desa';
      const leaderPos = kades?.position || 'Kepala Desa';
      return `Pemerintah ${villageName} saat ini dipimpin oleh **${leaderName}** (${leaderPos}). Daftar lengkap perangkat desa lainnya dapat dilihat di menu **Pemerintahan Desa**.`;
    }

    // Informasi jam operasional kantor desa
    if (q.includes('jam') || q.includes('buka') || q.includes('tutup') || q.includes('operasional') || q.includes('jadwal kantor')) {
      return `Jadwal pelayanan Kantor ${villageName}:
• **Senin – Jumat**: 08.00 – 15.00 waktu setempat
• **Sabtu & Minggu**: Tutup tatap muka, namun pengajuan surat melalui portal online tetap tersedia **24 Jam**.`;
    }

    // Informasi transparansi anggaran APBDes
    if (q.includes('anggaran') || q.includes('apbdes') || q.includes('dana desa') || q.includes('keuangan')) {
      return `Transparansi keuangan ${villageName} Tahun ${budget.year}:
• **Total Pendapatan**: Rp ${budget.totalIncome.toLocaleString('id-ID')}
• **Total Belanja Realisasi**: Rp ${budget.totalExpenditure.toLocaleString('id-ID')}

Rincian lengkap anggaran dapat dilihat langsung pada menu **Transparansi APBDes**.`;
    }

    // Informasi kontak dan darurat
    if (q.includes('kontak') || q.includes('telepon') || q.includes('wa') || q.includes('alamat') || q.includes('darurat') || q.includes('ambulans')) {
      return `Informasi kontak resmi ${villageName}:
• **Alamat**: ${villageProfile.addressStreet || '-'}
• **Email**: ${villageProfile.email || '-'}
• **Darurat**: Gunakan tombol **SOS Darurat** di pojok kanan bawah untuk akses cepat nomor siaga 24 Jam.`;
    }

    // Promosi produk UMKM warga
    if (q.includes('umkm') || q.includes('usaha') || q.includes('produk') || q.includes('kuliner') || q.includes('kerajinan')) {
      const umkmList = umkm.length > 0
        ? umkm.slice(0, 3).map(u => `• **${u.name}** (${u.category}): ${u.priceRange} - Kontak: ${u.phone}`).join('\n')
        : '• Daftar usaha dan produk warga tersedia di menu **UMKM Desa**.';
      return `Dukung ekonomi lokal ${villageName}! Berikut beberapa UMKM unggulan desa kita:
${umkmList}

Selengkapnya dapat dilihat di menu **UMKM Desa**.`;
    }

    // Cara pengaduan warga
    if (q.includes('lapor') || q.includes('aduan') || q.includes('keluhan') || q.includes('masalah')) {
      return `Anda dapat menyampaikan aspirasi atau laporan melalui menu **Pengaduan Warga**. Laporan dapat dikirim secara anonim, dan Anda akan memperoleh **Nomor Tiket** untuk memantau tindak lanjutnya.`;
    }

    return greetingMessage;
  };

  // Daftar seluruh pesan dalam obrolan saat ini
  const [messages, setMessages] = useState<Message[]>([]);

  // Tampilkan pesan pembuka pertama kali saat komponen dibuka atau saat role/desa berganti
  useEffect(() => {
    setMessages([
      {
        id: `msg-welcome-${currentUser?.id || 'public'}-${villageProfile.villageName || 'desa'}`,
        sender: 'ai',
        text: greetingMessage,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        isLive: true
      }
    ]);
  }, [currentUser?.id, villageProfile.villageName]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Gulir otomatis ke bagian pesan terbawah
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fokuskan kursor ke input saat jendela chat dibuka
  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages]);

  /**
   * Mengirim pertanyaan ke API AI Panjul
   * @param queryText Pertanyaan langsung (misal saat klik tombol contoh pertanyaan)
   */
  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input.trim();
    if (!textToSend || isLoading) return;

    const userMsgId = `user-${Date.now()}`;
    const userTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    // Masukkan pertanyaan pengguna ke daftar gelembung chat
    const newMessages: Message[] = [
      ...messages,
      { id: userMsgId, sender: 'user', text: textToSend, time: userTime }
    ];

    setMessages(newMessages);
    if (!queryText) setInput('');
    setIsLoading(true);

    try {
      // Bungkus 6 pesan terakhir sebagai konteks riwayat percakapan
      const historyPayload = newMessages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        content: m.text
      }));

      const userRole = currentUser?.role || 'warga';
      const userName = currentUser?.name || '';
      const roleTitle = currentUser?.roleTitle || '';
      const gender = currentUser?.gender;
      const birthDate = currentUser?.birthDate;
      
      // Panggil endpoint /api/ai/ask via service api
      const res = await api.askAi(textToSend, historyPayload, villageProfile, userRole, userName, roleTitle, gender, birthDate);
      const aiTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

      if (res.success && res.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: res.data!.answer,
            time: aiTime,
            isLive: res.data!.isAiLive,
            letterDraft: res.data!.letterDraft
          }
        ]);
      } else {
        // Jika server mengembalikan respon gagal, pakai generator jawaban lokal
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: fallbackLocalAnswer(textToSend),
            time: aiTime,
            isLive: false
          }
        ]);
      }
    } catch {
      // Jika terjadi error koneksi jaringan / internet putus, tangkap dan pakai fallback
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: fallbackLocalAnswer(textToSend),
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          isLive: false
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Mengaktifkan Perekaman Suara Mikrofon (Speech-to-Text via Web Speech API)
   * Menggunakan pengenal suara bahasa Indonesia ('id-ID').
   * Hasil ucapan warga langsung diubah jadi teks di kotak input.
   */
  const startVoiceInput = () => {
    // Periksa apakah browser mendukung Web Speech API
    if (!('webkitSpeechRecognition' in window) && !('speechRecognition' in window)) {
      addToast('warning', 'Browser Tidak Mendukung', 'Fitur input suara tidak didukung di browser ini. Gunakan Google Chrome atau Microsoft Edge.');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).speechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID'; // Bahasa Indonesia
    recognition.continuous = false; // Berhenti otomatis setelah satu kalimat selesai diucapkan
    recognition.interimResults = false; // Hanya ambil hasil final yang akurat

    // Saat mic mulai merekam
    recognition.onstart = () => {
      setIsListening(true);
      // Getar singkat di HP Android untuk memberi tahu pengguna mic sudah aktif
      if (typeof window !== 'undefined' && navigator.vibrate) navigator.vibrate(50);
    };

    // Saat ucapan suara berhasil diubah jadi teks
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript); // Pasang hasil ke kotak input
      setIsListening(false);
    };

    // Saat terjadi error perekaman
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
      if (event.error === 'aborted') return; // Abaikan jika dibatalkan secara normal
      addToast('error', 'Gagal Mendengar', 'Maaf, suara kurang jelas terdengar. Silakan coba lagi.');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  /**
   * Menyalin teks jawaban ke clipboard HP / Komputer
   */
  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000); // Tampilkan ikon centang selama 2 detik
  };

  /**
   * Memutar suara jawaban AI menggunakan layanan Gemini TTS (Text-to-Speech)
   * @param id ID pesan yang suaranya ingin didengarkan
   * @param text Teks jawaban yang akan dibacakan
   */
  const playVoice = async (id: string, text: string) => {
    // Jika tombol speaker pada pesan yang sama diklik lagi saat sedang bunyi, hentikan pemutaran
    if (isPlayingId === id) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlayingId(null);
      return;
    }

    // Hentikan suara sebelumnya jika ada yang masih berbunyi
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setIsPlayingId(id);
    try {
      // Bersihkan tanda markdown (*, _, #, bullet) agar tidak terbaca aneh oleh mesin suara
      const cleanText = text.replace(/[*_#]/g, '').replace(/•/g, ',').slice(0, 500);
      
      // Minta data audio base64 ke endpoint server /api/ai/speak
      const res = await api.textToSpeech(cleanText, voiceStyle);
      if (res.success && res.audio) {
        // Buat objek Audio dari data audio WAV base64
        const audio = new Audio(`data:audio/wav;base64,${res.audio}`);
        audioRef.current = audio;
        
        // Reset status playing jika audio sudah selesai berbunyi
        audio.onended = () => setIsPlayingId(null);
        audio.onerror = () => {
          setIsPlayingId(null);
          addToast('error', 'Gagal Memutar', 'Maaf bosku, audionya gak mau bunyi.');
        };
        await audio.play();
      } else {
        throw new Error(res.error);
      }
    } catch (err) {
      console.error('TTS Playback Error:', err);
      setIsPlayingId(null);
      addToast('error', 'Gagal Generate Suara', 'Koneksi ke layanan suara Panjul lagi batuk nih bos.');
    }
  };

  /**
   * Mengosongkan riwayat obrolan dan memulai percakapan baru dari awal
   */
  const handleResetChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'ai',
        text: `Percakapan telah direset bosku. Silakan ajukan pertanyaan seputar administrasi dan informasi ${villageProfile.villageName || 'Desa'}.`,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        isLive: true
      }
    ]);
  };

  const [isExpanded, setIsExpanded] = useState(false);
  const dockRef = useRef<HTMLElement | null>(null);

  // Tutup drawer bantuan saat pengguna mengetuk area luar di layar sentuh
  useEffect(() => {
    if (!isExpanded) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isExpanded]);

  return (
    <>
      {/* Floating Action Drawer: Emergency SOS & PANJUL Assistant (Docked on Right Edge) */}
      <aside
        ref={dockRef}
        aria-label="Menu Bantuan Cepat"
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        className={`fixed right-0 top-[68%] -translate-y-1/2 z-[120] flex items-stretch print:hidden rounded-l-2xl bg-slate-900/95 backdrop-blur-xl border border-r-0 border-white/15 shadow-[0_14px_38px_-8px_rgba(2,6,23,0.55)] ring-1 ring-inset ring-white/10 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none overflow-hidden ${
          isExpanded ? 'translate-x-0' : 'translate-x-[calc(100%-44px)]'
        }`}
      >
        {/* Integrated 44px Edge Handle Tab */}
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Sembunyikan menu bantuan' : 'Tampilkan menu bantuan'}
          title="Sentuh atau arahkan kursor untuk membuka menu bantuan"
          className="w-[44px] shrink-0 flex flex-col items-center justify-center gap-2.5 py-3.5 px-1 bg-gradient-to-b from-emerald-950/80 via-slate-900/90 to-rose-950/70 hover:from-emerald-900/80 hover:to-rose-900/70 border-r border-white/10 text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 transition-colors"
        >
          <ChevronLeft
            className={`w-4 h-4 text-emerald-300 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              isExpanded ? 'rotate-180 text-slate-300' : ''
            }`}
          />
          <span className="[writing-mode:vertical-rl] rotate-180 text-[11px] font-semibold tracking-wider text-slate-100 select-none whitespace-nowrap">
            Bantuan
          </span>
          <div className="flex flex-col items-center gap-1" aria-hidden="true">
            <span className="w-3.5 h-[2px] rounded-xs bg-rose-400/90" />
            <span className="w-3.5 h-[2px] rounded-xs bg-emerald-400/90" />
          </div>
        </button>

        {/* Action Cards Tray */}
        <div className="p-2.5 flex flex-col gap-2 min-w-[206px] bg-gradient-to-b from-slate-900/40 to-slate-950/60">
          {/* Floating Emergency SOS Button */}
          <button
            type="button"
            onClick={() => {
              setIsSosOpen(true);
              setIsExpanded(false);
            }}
            aria-label="Panggilan Darurat SOS"
            title="Kontak Cepat Siaga Darurat 24 Jam"
            className="group/sos min-h-[44px] w-full flex items-center gap-2.5 bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white px-3 py-2 rounded-xl shadow-md border border-rose-300/25 ring-1 ring-inset ring-white/15 transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
            id="btn-floating-sos"
          >
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <SosBeaconIcon className="w-5 h-5 text-white transition-transform duration-150 group-hover/sos:scale-110" />
            </div>
            <div className="text-left min-w-0">
              <span className="block text-xs font-bold tracking-wide text-white leading-tight">SOS Darurat</span>
              <span className="block text-[10px] text-rose-100/90 font-medium leading-tight">Kontak Siaga 24 Jam</span>
            </div>
          </button>

          {/* Floating PANJUL Launcher Button */}
          {!isOpen && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setIsExpanded(false);
              }}
              aria-label="Buka PANJUL"
              className="group/panjul min-h-[44px] w-full flex items-center gap-2.5 bg-gradient-to-br from-emerald-700 to-teal-800 hover:from-emerald-600 hover:to-teal-700 text-white px-3 py-2 rounded-xl shadow-md border border-emerald-300/25 ring-1 ring-inset ring-white/15 transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              id="btn-floating-panjul"
            >
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <PanjulCoreIcon className="w-5 h-5 text-white transition-transform duration-150 group-hover/panjul:scale-110" />
              </div>
              <div className="text-left min-w-0">
                <span className="block text-xs font-bold tracking-wide text-white leading-tight">Tanya PANJUL</span>
                <span className="block text-[10px] text-emerald-100/90 font-medium leading-tight">Asisten Layanan Desa</span>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Emergency SOS Modal */}
      <EmergencySosModal isOpen={isSosOpen} onClose={() => setIsSosOpen(false)} />

      {/* Interactive Chat Window Modal */}
      {isOpen && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-[130] w-full sm:w-[420px] sm:max-w-[calc(100vw-32px)] h-full sm:h-[620px] sm:max-h-[85vh] bg-white sm:rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200 print:hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 p-4 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-inner">
                <PanjulCoreIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm tracking-tight text-white">PANJUL</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/90">· Asisten AI</span>
                </div>
                <p className="text-[11px] text-emerald-100/85">
                  Pelayanan Digital {villageProfile.villageName || 'Desa'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleResetChat}
                title="Mulai percakapan baru"
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Tutup jendela chat"
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ChevronDown className="w-5 h-5 hidden sm:block" />
                <X className="w-5 h-5 sm:hidden" />
              </button>
            </div>
          </div>

          {/* Quick Questions Carousel */}
          <div className="bg-slate-50 border-b border-slate-200/70 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-600 uppercase shrink-0 flex items-center gap-1">
              <MessageSquare className="w-3 h-3 text-emerald-600" />
              Contoh:
            </span>
            {QUICK_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p)}
                disabled={isLoading}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 transition-colors whitespace-nowrap shadow-2xs font-medium"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
            {messages.map((m) => {
              const isAi = m.sender === 'ai';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} group`}
                >
                  <div
                    className={`relative max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      isAi
                        ? 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-xs'
                        : 'bg-emerald-700 text-white rounded-tr-xs'
                    }`}
                  >
                    <div className="whitespace-pre-line font-sans">
                      {m.text}
                    </div>

                    {isAi && m.letterDraft && (
                      <div className="mt-3 p-3 rounded-xl bg-emerald-50/90 border border-emerald-200 space-y-2.5 text-slate-800">
                        <div className="flex items-start gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                              Draf Formulir Siap
                            </span>
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {m.letterDraft.serviceName}
                            </p>
                          </div>
                        </div>

                        <div className="text-[11px] space-y-1 text-slate-700 bg-white/80 rounded-lg p-2 border border-emerald-100">
                          {m.letterDraft.citizenName && (
                            <p><span className="font-semibold text-slate-500">Nama:</span> {m.letterDraft.citizenName}</p>
                          )}
                          {m.letterDraft.citizenNik && (
                            <p><span className="font-semibold text-slate-500">NIK:</span> {m.letterDraft.citizenNik}</p>
                          )}
                          {m.letterDraft.addressDusun && (
                            <p><span className="font-semibold text-slate-500">Alamat:</span> {m.letterDraft.addressDusun}</p>
                          )}
                          {m.letterDraft.notes && (
                            <p><span className="font-semibold text-slate-500">Keperluan:</span> {m.letterDraft.notes}</p>
                          )}
                          <p className="text-[10px] text-emerald-800 pt-0.5 font-medium">
                            Tinggal upload KTP &amp; cek pratinjau draf sebelum klik Ajukan.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            navigateTo('layanan', {
                              serviceId: m.letterDraft!.serviceId,
                              letterDraft: m.letterDraft
                            });
                            setIsOpen(false);
                          }}
                          className="w-full py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        >
                          <span>Buka &amp; Isi Form Otomatis</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div
                      className={`mt-1.5 flex items-center justify-between gap-3 text-[10px] ${
                        isAi ? 'text-slate-600' : 'text-emerald-200'
                      }`}
                    >
                      <span className="font-mono">{m.time}</span>
                      {isAi && (
                        <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => playVoice(m.id, m.text)}
                            title={isPlayingId === m.id ? "Berhentikan suara" : "Dengarkan jawaban"}
                            className={`p-1 rounded transition-colors ${
                              isPlayingId === m.id 
                                ? 'bg-emerald-100 text-emerald-700 animate-pulse' 
                                : 'hover:bg-slate-100 text-slate-600 hover:text-slate-800'
                            }`}
                          >
                            {isPlayingId === m.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => copyText(m.id, m.text)}
                            title="Salin jawaban"
                            className="p-1 hover:bg-slate-100 rounded text-slate-600 hover:text-slate-800"
                          >
                            {copiedId === m.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start gap-2">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs px-3.5 py-2.5 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                    <span>Menghubungkan ke pangkalan data desa...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box Footer */}
          <div className="p-3 bg-white border-t border-slate-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Tanyakan syarat surat, profil desa, jadwal..."
                  disabled={isLoading}
                  className="w-full text-xs pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-slate-50 focus:bg-white transition-all text-slate-800 placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={startVoiceInput}
                  disabled={isLoading}
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                    isListening 
                      ? 'bg-rose-600 animate-pulse text-white shadow-lg' 
                      : 'bg-slate-200 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700'
                  }`}
                  title="Input Suara (Pencarian Suara)"
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Kirim Pesan"
                className="w-10 h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 disabled:hover:bg-emerald-700 text-white flex items-center justify-center shadow-md transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 px-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Suara:</span>
                <div className="flex gap-1">
                  {(['default', 'maple', 'panjul', 'bolang'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setVoiceStyle(s)}
                      className={`text-[9px] px-2 py-0.5 rounded-md border transition-all font-bold uppercase ${
                        voiceStyle === s 
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                      }`}
                    >
                      {s === 'default' ? 'Sadewi' : s === 'maple' ? 'Maple' : s === 'panjul' ? 'Panjul' : 'Bolang'}
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 italic">Official AI</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
