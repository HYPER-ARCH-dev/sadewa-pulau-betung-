import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ServiceRequest } from '../../types';
import {
  Search,
  Camera,
  CheckCircle2,
  Download,
  Printer,
  FileText,
  ShieldCheck,
  BadgeCheck,
  XCircle,
  Clock
} from 'lucide-react';
import { ServiceStatusBadge } from '../common/StatusBadge';
import { OfficialLetterPrintModal } from '../letters/OfficialLetterPrintModal';
import { QrCameraScannerModal } from '../common/QrCameraScannerModal';

interface PrintPortalProps {
  initialTrackingCode?: string;
}

export const PrintPortal: React.FC<PrintPortalProps> = ({ initialTrackingCode = '' }) => {
  const { serviceRequests, villageProfile, addToast } = useApp();
  const [trackInput, setTrackInput] = useState(initialTrackingCode);
  const [trackedItem, setTrackedItem] = useState<ServiceRequest | null>(null);
  const [trackAttempted, setTrackAttempted] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);

  useEffect(() => {
    if (initialTrackingCode) {
      setTrackInput(initialTrackingCode);
      performTrackingSearch(initialTrackingCode);
    }
  }, [initialTrackingCode, serviceRequests]);

  const performTrackingSearch = (code: string) => {
    const trimmedCode = code.trim().toUpperCase();
    const found = serviceRequests.find((r) => r.trackingCode.toUpperCase() === trimmedCode);
    setTrackedItem(found || null);
    setTrackAttempted(true);
  };

  const handleSearchTracking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInput.trim()) {
      addToast('warning', 'Input Kosong', 'Harap masukkan nomor resi terlebih dahulu.');
      return;
    }
    performTrackingSearch(trackInput);
  };

  const getStepperState = (status: string) => {
    const isRejected = ['ditolak', 'dibatalkan', 'batal'].includes(status);
    const isRevision = status === 'perlu_perbaikan';
    const currentIndex =
      status === 'selesai'
        ? 3
        : status === 'disetujui'
        ? 2
        : ['diverifikasi', 'diproses'].includes(status)
        ? 1
        : 0;
    return { isRejected, isRevision, currentIndex };
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Pelacakan Status Permohonan</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ketik nomor resi yang Anda dapatkan saat mengajukan surat (misal: REQ-PB-2026-001).
          </p>
        </div>

        <form onSubmit={handleSearchTracking} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="REQ-PB-2026-XXX"
            value={trackInput}
            onChange={(e) => setTrackInput(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-mono text-sm tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-xs hover:bg-emerald-800 transition-all duration-200 active:scale-95 hover:shadow-md cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Search className="w-4 h-4" />
            <span>Lacak</span>
          </button>
          <button
            type="button"
            onClick={() => setIsQrScannerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800"
          >
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>Pindai QR Kamera</span>
          </button>
        </form>

        {/* Tracking Result Details */}
        {trackAttempted && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            {!trackedItem ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 text-center">
                Permohonan dengan kode <strong className="font-mono">{trackInput}</strong> tidak ditemukan di database. Pastikan tidak ada salah ketik.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header Info */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="font-mono text-xs text-emerald-800 dark:text-emerald-400 font-bold block">
                      {trackedItem.trackingCode}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {trackedItem.serviceName}
                    </h3>
                  </div>
                  <ServiceStatusBadge status={trackedItem.status} />
                </div>

                {/* Connected Visual Progress Stepper */}
                {(() => {
                  const { isRejected, isRevision, currentIndex } = getStepperState(trackedItem.status);
                  const steps = [
                    { label: 'Diajukan', icon: FileText },
                    { label: 'Verifikasi', icon: ShieldCheck },
                    { label: 'TTD Kades', icon: BadgeCheck },
                    { label: 'Selesai', icon: CheckCircle2 }
                  ];

                  return (
                    <div className="p-5 bg-white dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Alur Pemrosesan Surat
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {isRejected ? 'Ditolak / Batal' : isRevision ? 'Perlu Perbaikan' : `Tahap ${currentIndex + 1} / 4`}
                        </span>
                      </div>

                      {isRejected ? (
                        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-3 text-xs text-rose-800 dark:text-rose-200">
                          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                          <span>Permohonan ini tidak dilanjutkan / dibatalkan. Silakan periksa catatan petugas di bawah ini.</span>
                        </div>
                      ) : isRevision ? (
                        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-3 text-xs text-amber-800 dark:text-amber-200">
                          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                          <span>Berkas perlu perbaikan atau kelengkapan tambahan sebelum dapat disahkan.</span>
                        </div>
                      ) : (
                        <div className="relative pt-1">
                          {/* Connector Line Background */}
                          <div className="absolute top-5 left-[12.5%] right-[12.5%] h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 transition-all duration-500"
                              style={{ width: `${(currentIndex / 3) * 100}%` }}
                            />
                          </div>

                          <div className="relative grid grid-cols-4 gap-2 text-center">
                            {steps.map((step, idx) => {
                              const StepIcon = step.icon;
                              const isDone = idx < currentIndex || (idx === 3 && currentIndex === 3);
                              const isActive = idx === currentIndex && !isDone;
                              return (
                                <div key={step.label} className="flex flex-col items-center gap-2">
                                  <div
                                    className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all z-10 ${
                                      isDone
                                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                                        : isActive
                                        ? 'bg-white dark:bg-slate-900 border-emerald-600 text-emerald-600 dark:text-emerald-400 ring-4 ring-emerald-500/20'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                                    }`}
                                  >
                                    <StepIcon className="w-4 h-4" />
                                  </div>
                                  <span
                                    className={`text-[10px] sm:text-xs font-bold leading-tight ${
                                      isDone || isActive
                                        ? 'text-slate-900 dark:text-white'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {idx + 1}. {step.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Meta Data */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-400 block text-[11px]">Nama Pemohon:</span>
                    <strong className="text-slate-900 dark:text-white">{trackedItem.citizenName}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-400 block text-[11px]">NIK Terdaftar:</span>
                    <strong className="font-mono text-slate-900 dark:text-white">{trackedItem.citizenNikMasked}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-400 block text-[11px]">Dusun / Domisili:</span>
                    <strong className="text-slate-900 dark:text-white">{trackedItem.addressDusun}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/60">
                    <span className="text-slate-400 block text-[11px]">Tanggal Pengajuan:</span>
                    <strong className="text-slate-900 dark:text-white">{trackedItem.requestDate}</strong>
                  </div>
                </div>

                {trackedItem.staffNotes && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <span className="font-bold block">Pemberitahuan dari Petugas Desa:</span>
                    <p className="text-amber-800 dark:text-amber-300">{trackedItem.staffNotes}</p>
                    {trackedItem.processedBy && (
                      <div className="text-[11px] text-amber-700/80 dark:text-amber-400/80 pt-1 border-t border-amber-200/50 dark:border-amber-800/50">
                        Diproses oleh: {trackedItem.processedBy}
                      </div>
                    )}
                  </div>
                )}

                {(trackedItem.status === 'selesai' || trackedItem.status === 'disetujui') && (
                  <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs space-y-4 shadow-xs">
                    <div className="flex items-start space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <strong className="block text-sm text-emerald-950 dark:text-white font-bold">Surat Resmi Disetujui &amp; Siap Diunduh!</strong>
                        <p className="text-emerald-800 dark:text-emerald-300 text-[11px] mt-0.5">
                          Dokumen telah disahkan dengan Nomor Registrasi: <span className="font-mono font-bold text-emerald-950 dark:text-white">{trackedItem.officialLetterNumber || 'Telah Teregistrasi di Buku Arsip'}</span> dan dilengkapi TTE QR Code resmi.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-emerald-200 dark:border-emerald-800/60 text-slate-700 dark:text-slate-300 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Arsip digital ini sah dan berkekuatan hukum dengan cap &amp; QR Code desa.</span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 italic">Dapat diunduh mandiri atau cetak langsung</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        onClick={() => setIsPrintModalOpen(true)}
                        className="py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
                        id="btn-download-letter-citizen"
                      >
                        <Download className="w-4 h-4" />
                        <span>Unduh / Simpan PDF</span>
                      </button>
                      <button
                        onClick={() => setIsPrintModalOpen(true)}
                        className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
                        id="btn-print-letter-citizen"
                      >
                        <Printer className="w-4 h-4 text-emerald-400" />
                        <span>Buka Format Cetak A4</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Official Letter Print Modal inside PrintPortal */}
      {trackedItem && (
        <OfficialLetterPrintModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          request={trackedItem}
        />
      )}

      {/* Camera QR Code Scanner Modal */}
      <QrCameraScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        onScanSuccess={async (scannedCode) => {
          setIsQrScannerOpen(false);
          setTrackInput(scannedCode);
          performTrackingSearch(scannedCode);
        }}
      />
    </div>
  );
};
