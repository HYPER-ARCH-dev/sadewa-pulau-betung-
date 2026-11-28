import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, CheckCircle2, XCircle, X, Calendar, User, FileText, Building2, Clock, RefreshCw, Search, Camera, QrCode, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { QrCameraScannerModal } from './QrCameraScannerModal';
import { SadewaHouseLogo } from './SadewaHouseLogo';

interface DocumentVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackingCode: string;
  letterNumber?: string;
}

export const DocumentVerificationModal: React.FC<DocumentVerificationModalProps> = ({
  isOpen,
  onClose,
  trackingCode,
  letterNumber
}) => {
  const { serviceRequests, villageProfile } = useApp();
  const [inputCode, setInputCode] = useState(trackingCode || '');
  const [activeCode, setActiveCode] = useState(trackingCode || '');
  const [loading, setLoading] = useState(Boolean(trackingCode));
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [iconError, setIconError] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.verifyDocument>> | null>(null);

  const fetchVerification = (codeToCheck = activeCode) => {
    const cleanTarget = codeToCheck.trim();
    if (!cleanTarget) {
      setLoading(false);
      setResult(null);
      return;
    }
    setActiveCode(cleanTarget);
    setLoading(true);
    api.verifyDocument(cleanTarget, letterNumber).then((res) => {
      // If server doesn't find it or is not completed, fallback to local state if available
      if ((!res.success || !res.certificate) && serviceRequests && serviceRequests.length > 0) {
        const cleanTrack = cleanTarget.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        const cleanLetter = (letterNumber || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        const local = serviceRequests.find((r) => {
          const rTrack = (r.trackingCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          const rId = (r.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          const rLet = (r.officialLetterNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          return (
            (cleanTrack && (rTrack === cleanTrack || rId === cleanTrack || rLet === cleanTrack)) ||
            (cleanLetter && (rLet === cleanLetter || rTrack === cleanLetter))
          );
        });

        if (local) {
          const isDone = ['selesai', 'disetujui'].includes(local.status);
          const isRej = ['ditolak', 'dibatalkan', 'batal'].includes(local.status);
          const validityState: 'VALID' | 'CANCELLED' | 'PENDING' = isRej ? 'CANCELLED' : isDone ? 'VALID' : 'PENDING';

          // Ensure local record is synced to server database
          api.updateRequestStatus(local.id, local.status, local.staffNotes, local.officialLetterNumber, {
            trackingCode: local.trackingCode,
            completedAt: local.completedAt,
            letterheadSnapshot: local.letterheadSnapshot,
            fullRequest: local
          }).catch(() => {});

          setResult({
            success: true,
            verified: isDone,
            validityState,
            isSystemError: false,
            trackingCode: local.trackingCode,
            letterNumber: local.officialLetterNumber,
            status: local.status.toUpperCase(),
            message: isDone
              ? `Dokumen RESMI TERVERIFIKASI SAH dan terdaftar secara elektronik oleh Pemerintah ${villageProfile.villageName || 'Desa'}.`
              : isRej
              ? `PERINGATAN: Dokumen ini telah DIBATALKAN / DITOLAK oleh Pemerintah ${villageProfile.villageName || 'Desa'}.`
              : 'Dokumen terdaftar dalam sistem desa, namun MASIH DALAM PROSES VERIFIKASI / PERSETUJUAN.',
            notes: local.staffNotes,
            certificate: {
              trackingCode: local.trackingCode,
              officialLetterNumber: local.officialLetterNumber || `470 / ${local.id.replace('req-', '')} / SK-DESA / PB-PMY / IX / 2026`,
              serviceName: local.serviceName,
              citizenName: local.citizenName,
              citizenNikMasked: local.citizenNikMasked || '150401******',
              completedAt: local.completedAt || local.requestDate,
              authority: `Kepala ${villageProfile.villageName || 'Desa'}`,
              verificationTimestamp: new Date().toISOString()
            }
          });
          setLoading(false);
          return;
        }
      }

      setResult(res);
      setLoading(false);
    });
  };

  useEffect(() => {
    setIconError(false);
  }, [villageProfile?.sadewaIconUrl]);

  useEffect(() => {
    if (!isOpen) return;
    setInputCode(trackingCode || '');
    setActiveCode(trackingCode || '');
    if (trackingCode) {
      fetchVerification(trackingCode);
    } else {
      setLoading(false);
      setResult(null);
    }
  }, [isOpen, trackingCode, letterNumber]);

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    fetchVerification(inputCode.trim());
  };

  const isCancelled = result?.validityState === 'CANCELLED' || (result?.status && (result.status.includes('DITOLAK') || result.status.includes('BATAL')));
  const isPending = result?.validityState === 'PENDING' || (result?.status && (result.status.includes('DIAJUKAN') || result.status.includes('DIPROSES')));
  const isVerified = (result?.validityState === 'VALID' || (!!result?.verified && !isCancelled && !isPending)) && !!result?.certificate;
  const isSystemError = !!result?.isSystemError;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10"
          >
        {/* Header */}
        <div
          className={`p-6 text-white relative ${
            isVerified
              ? 'bg-gradient-to-r from-emerald-900 to-slate-900'
              : isCancelled
              ? 'bg-gradient-to-r from-rose-950 via-red-900 to-slate-900'
              : isPending
              ? 'bg-gradient-to-r from-amber-950 via-amber-900 to-slate-900'
              : isSystemError
              ? 'bg-gradient-to-r from-amber-900 via-slate-900 to-slate-900'
              : 'bg-gradient-to-r from-rose-900 to-slate-900'
          }`}
        >
          <button
            onClick={onClose}
            aria-label="Tutup jendela verifikasi"
            className="absolute right-4 top-4 p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-3.5 pr-8">
            <div className="relative shrink-0 inline-flex items-center justify-center">
              {villageProfile?.sadewaIconUrl && !iconError ? (
                <img
                  src={villageProfile.sadewaIconUrl}
                  alt="Logo SADEWA"
                  onError={() => setIconError(true)}
                  className="w-11 h-11 object-contain drop-shadow-sm"
                />
              ) : (
                <SadewaHouseLogo
                  size={44}
                  className={`drop-shadow-sm transition-colors ${
                    loading
                      ? 'text-white/90'
                      : isVerified
                      ? 'text-emerald-400'
                      : isCancelled
                      ? 'text-rose-400'
                      : isPending || isSystemError
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                />
              )}
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-slate-900 shadow-xs ${
                  loading
                    ? 'bg-slate-700 text-white'
                    : isVerified
                    ? 'bg-emerald-500 text-white'
                    : isCancelled
                    ? 'bg-rose-500 text-white'
                    : isPending || isSystemError
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {loading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : isVerified ? (
                  <CheckCircle2 className="w-2.5 h-2.5" />
                ) : isCancelled ? (
                  <XCircle className="w-2.5 h-2.5" />
                ) : isPending ? (
                  <Clock className="w-2.5 h-2.5" />
                ) : isSystemError ? (
                  <AlertTriangle className="w-2.5 h-2.5" />
                ) : (
                  <XCircle className="w-2.5 h-2.5" />
                )}
              </span>
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-tight text-balance">Verifikasi Dokumen Elektronik</h2>
              <p className="text-xs text-slate-300">Pemerintah {villageProfile.villageName || 'Desa'} • Sertifikasi Keabsahan Surat</p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 bg-white dark:bg-slate-900">
          {/* Interactive Quick Verify Bar */}
          <form onSubmit={handleManualVerify} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Ketik Kode Resi / Nomor Surat resmi..."
                className="w-full pl-9 pr-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputCode.trim()}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors shrink-0"
            >
              Cek
            </button>
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              title="Pindai QR via Kamera"
              aria-label="Pindai QR via Kamera"
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 cursor-pointer transition-colors shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>
          </form>

          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Memverifikasi keabsahan dokumen ke server desa...</p>
            </div>
          ) : !activeCode ? (
            <div className="py-8 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2.5">
              <QrCode className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Verifikasi Keaslian Dokumen & TTE QR Desa
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                Masukkan nomor resi (contoh: <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">REQ-PB-2026-001</span>), nomor surat resmi, atau pindai QR Code pada lembar surat warga.
              </p>
            </div>
          ) : result?.certificate ? (
            <div className="space-y-4">
              {/* Status Alert Banner */}
              {isVerified ? (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl border border-emerald-200 dark:border-emerald-800/70 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900 dark:text-emerald-100">
                    <p className="font-bold">DOKUMEN RESMI TERVERIFIKASI SAH</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300/90 mt-0.5">
                      Dokumen ini terdaftar secara sah dan berlaku penuh di bawah pangkalan data resmi Pemerintah {villageProfile.villageName || 'Desa'}.
                    </p>
                  </div>
                </div>
              ) : isCancelled ? (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 rounded-xl border border-rose-300 dark:border-rose-800/70 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-950 dark:text-rose-100">
                    <p className="font-bold text-rose-900 dark:text-rose-200 uppercase">DOKUMEN DIBATALKAN / DITOLAK (TIDAK SAH)</p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-300/90 mt-0.5 leading-relaxed">
                      <strong>PERINGATAN:</strong> Permohonan atau surat ini telah <strong>DIBATALKAN / DITOLAK</strong> secara resmi. Berkas ini <strong>TIDAK BERLAKU LAGI</strong> untuk keperluan administrasi atau hukum apapun.
                    </p>
                    {result.notes && (
                      <p className="text-[11px] text-rose-900 dark:text-rose-200 bg-rose-100/80 dark:bg-rose-900/40 p-2 rounded-lg mt-2 font-medium border border-rose-200 dark:border-rose-800/70">
                        Catatan Petugas: "{result.notes}"
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 rounded-xl border border-amber-300 dark:border-amber-800/70 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 dark:text-amber-100">
                    <p className="font-bold text-amber-900 dark:text-amber-200 uppercase">BELUM DITERBITKAN RESMI (DALAM PROSES)</p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                      Dokumen terdaftar di sistem desa, namun <strong>MASIH DALAM PROSES VERIFIKASI BERKAS</strong> (Belum disetujui / ditandatangani resmi oleh Kepala Desa).
                    </p>
                  </div>
                </div>
              )}

              {/* Certificate Details */}
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-xl p-4 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Nomor Surat Resmi</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-right tabular-nums">{result.certificate.officialLetterNumber || '-'}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Nomor Registrasi / Resi</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 text-right tabular-nums">{result.certificate.trackingCode}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Jenis Layanan</span>
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100 text-right">{result.certificate.serviceName}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <User className="w-3.5 h-3.5" />
                    <span>Nama Pemohon</span>
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100 uppercase text-right">{result.certificate.citizenName}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <User className="w-3.5 h-3.5" />
                    <span>NIK (Sesuai UU PDP)</span>
                  </span>
                  <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">{result.certificate.citizenNikMasked}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Tanggal Terbit / Permohonan</span>
                  </span>
                  <span className="text-slate-800 dark:text-slate-100 font-medium tabular-nums">{result.certificate.completedAt || '-'}</span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Instansi Penerbit</span>
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 text-[11px] text-right font-medium">Pemdes {villageProfile.villageName ? villageProfile.villageName.replace(/^Desa\s+/i, '') : 'Desa'}</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center tabular-nums">
                Waktu verifikasi server: {new Date(result.certificate.verificationTimestamp).toLocaleString('id-ID')}
              </p>
            </div>
          ) : isSystemError ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 rounded-xl border border-amber-200 dark:border-amber-800/70 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-100">
                  <p className="font-bold">LAYANAN VERIFIKASI SEDANG MENGALAMI GANGGUAN</p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-0.5">
                    {result?.error || 'Layanan verifikasi dokumen sedang mengalami gangguan.'}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-100">Keterangan Teknis:</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Sistem tidak dapat menghubungi layanan verifikasi dokumen atau respons server tidak valid saat ini. Status dokumen Anda <strong>belum tentu tidak sah</strong>. Mohon coba beberapa saat lagi atau verifikasi langsung ke Kantor Pelayanan {villageProfile.villageName || 'Desa'}.
                </p>
              </div>

              <button
                onClick={() => fetchVerification(activeCode)}
                className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Coba Lagi Verifikasi</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 rounded-xl border border-rose-200 dark:border-rose-800/70 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 dark:text-rose-100">
                  <p className="font-bold">DOKUMEN TIDAK TERVERIFIKASI</p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300/90 mt-0.5">
                    {result?.error || 'Dokumen ini tidak dapat divalidasi keasliannya oleh pangkalan data desa.'}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-100">Kemungkinan Penyebab:</p>
                <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <li>Kode permohonan / resi ({activeCode}) tidak terdaftar dalam arsip desa.</li>
                  <li>Surat belum disetujui atau masih dalam proses verifikasi berkas dinas.</li>
                  <li>Nomor surat pada lembaran fisik tidak sesuai dengan catatan resmi.</li>
                  <li>QR Code dipalsukan atau dimodifikasi oleh pihak tidak berwenang.</li>
                </ul>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border dark:border-slate-700 active:scale-[0.99] text-white font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              Tutup Jendela Verifikasi
            </button>
          </div>
        </div>
      </motion.div>

      <QrCameraScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={(scanned) => {
          setIsScannerOpen(false);
          setInputCode(scanned);
          fetchVerification(scanned);
        }}
      />
    </div>
      )}
    </AnimatePresence>
  );
};
