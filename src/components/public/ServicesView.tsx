import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  CheckCircle2,
  BadgeCheck,
  ClipboardList,
  Search,
  PenTool
} from 'lucide-react';
import { DocumentList } from './DocumentList';
import { LetterForm } from './LetterForm';
import { PrintPortal } from './PrintPortal';
import { VillageService } from '../../types';

type ActiveTabType = 'catalog' | 'apply' | 'track';

export const ServicesView: React.FC = () => {
  const { setSelectedServiceId, selectedServiceId, pendingLetterDraft } = useApp();
  const [activeTab, setActiveTab] = useState<ActiveTabType>(() =>
    pendingLetterDraft || selectedServiceId ? 'apply' : 'catalog'
  );
  const [trackCode, setTrackCode] = useState<string>('');

  useEffect(() => {
    if (pendingLetterDraft || selectedServiceId) {
      setActiveTab('apply');
    }
  }, [pendingLetterDraft, selectedServiceId]);

  const handleSelectServiceFromCatalog = (svc: VillageService) => {
    setSelectedServiceId(svc.id);
    setActiveTab('apply');
  };

  const handleTrackCodeFromForm = (code: string) => {
    setTrackCode(code);
    setActiveTab('track');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10 space-y-8" id="services-portal-view">
      {/* EDITORIAL BANNER: Layanan Surat Online Mandiri */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-[2rem] bg-slate-950 border border-emerald-500/20 dark:border-slate-800 shadow-2xl group mb-4"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_25%,_rgba(16,185,129,0.18),_transparent_52%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_75%,_rgba(245,158,11,0.10),_transparent_50%)]" />
        <div className="absolute -right-12 -bottom-12 opacity-10 text-emerald-400 transform rotate-12 pointer-events-none group-hover:scale-105 group-hover:rotate-6 transition-transform duration-700">
          <FileText className="w-64 h-64" />
        </div>

        <div className="relative p-7 sm:p-11 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex-1 space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-bold uppercase tracking-[0.18em]">
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pelayanan Administrasi Terpadu Desa (PATEN)</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight text-balance">
              Layanan <span className="text-emerald-400">Surat Online</span> Mandiri
            </h1>
            <p className="text-sm sm:text-base font-medium text-slate-300 max-w-2xl leading-relaxed">
              Ajukan permohonan surat keterangan desa secara online dari ponsel Anda dan pantau proses verifikasi dokumen secara real-time. Cepat, legal, dan transparan.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              {['Verifikasi Digital', 'Otentikasi QR Code', 'Bebas Pungli'].map((tag) => (
                <div key={tag} className="flex items-center gap-1.5 text-xs text-slate-200 font-semibold bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{tag}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Segmented Tab Controls */}
      <div className="flex justify-center p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl max-w-lg mx-auto border border-slate-200 dark:border-slate-800 shadow-sm">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
          id="tab-service-catalog"
        >
          <ClipboardList className="w-4 h-4" />
          <span>Katalog Layanan</span>
        </button>

        <button
          onClick={() => setActiveTab('apply')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
            activeTab === 'apply'
              ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
          id="tab-service-apply"
        >
          <PenTool className="w-4 h-4" />
          <span>Isi Formulir</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('track');
            setTrackCode('');
          }}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
            activeTab === 'track'
              ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
          id="tab-service-track"
        >
          <Search className="w-4 h-4" />
          <span>Lacak Resi</span>
        </button>
      </div>

      {/* Dynamic Tab Panel Content with Smooth Animation */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 25, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -25, scale: 0.98 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6"
        >
          {activeTab === 'catalog' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <DocumentList onSelectService={handleSelectServiceFromCatalog} />
            </motion.div>
          )}

          {activeTab === 'apply' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <LetterForm
                onBackToCatalog={() => setActiveTab('catalog')}
                onTrackCode={handleTrackCodeFromForm}
              />
            </motion.div>
          )}

          {activeTab === 'track' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <PrintPortal initialTrackingCode={trackCode} />
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
export default ServicesView;
