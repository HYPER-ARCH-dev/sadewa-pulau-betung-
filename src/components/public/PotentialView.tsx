import React from 'react';
import { useApp } from '../../context/AppContext';
import { Compass, ShoppingBag, CheckCircle2, ChevronRight } from "lucide-react";
import { ErrorBoundary } from '../common/ErrorBoundary';
import defaultHeroImgAsset from '../../assets/images/modern_village_portal_hero_1790274565982.jpg';

export const PotentialView: React.FC = () => {
  return (
    <ErrorBoundary>
      <PotentialViewContent />
    </ErrorBoundary>
  );
};

const PotentialViewContent: React.FC = () => {
  const { potentials, navigateTo, villageProfile } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tracking-wider uppercase">
            Kekayaan Alam & Ekonomi Produktif
          </span>
          <h1 className="font-serif text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1 text-balance">
            Potensi Unggulan {villageProfile.villageName || 'Desa'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Menelusuri keunggulan komoditas perkebunan rakyat, sumber daya hayati perairan sungai, dan kerajinan kriya tradisional warisan lokal.
          </p>
        </div>

        <button
          onClick={() => navigateTo('umkm')}
          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center space-x-2 self-start md:self-auto cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Katalog Produk UMKM Warga</span>
        </button>
      </div>

      {/* Potentials Detail Grid */}
      {potentials.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <Compass className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Data potensi desa belum tersedia</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Admin desa dapat menambahkan potensi unggulan melalui dashboard pengelolaan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {potentials.map((pot) => (
            <div
              key={pot.id}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:border-emerald-400 dark:hover:border-emerald-600 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="h-56 w-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                  <img
                    src={pot.imageUrl?.trim() ? pot.imageUrl : defaultHeroImgAsset}
                    alt={pot.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = defaultHeroImgAsset;
                    }}
                  />
                  <span className="absolute top-4 left-4 px-3 py-1 text-xs font-bold uppercase rounded-lg bg-emerald-950/85 text-white backdrop-blur">
                    {pot.category}
                  </span>
                  <div className="absolute bottom-4 right-4 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white border border-slate-200/70 dark:border-slate-700 px-3 py-1 rounded-xl text-xs font-bold shadow-md tabular-nums">
                    {pot.highlightStat}
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-4">
                  <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-400 transition-colors text-balance">
                    {pot.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pot.description}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                      Keunggulan & Prospek Pengembangan:
                    </span>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {(pot.keyOpportunities || []).map((opp, idx) => (
                        <li key={idx} className="flex items-start space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{opp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 pt-0">
                <button
                  onClick={() => navigateTo('umkm')}
                  className="w-full py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <span>Lihat Produk Olahan Terkait di UMKM Warga</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Investment & Development Notice */}
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 dark:bg-slate-900/90 border border-slate-800 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Kemitraan & Peluang Kerjasama
          </span>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-balance">
            Bermitra dengan BUMDes & Kelompok Tani {villageProfile.villageName || 'Desa'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Pemerintah {villageProfile.villageName || 'Desa'} membuka pintu sinergi bagi perguruan tinggi, koperasi pengolahan, dan pihak swasta untuk peningkatan nilai tambah komoditas lokal dan hilirisasi produk desa.
          </p>
        </div>
        <button
          onClick={() => navigateTo('kontak')}
          className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-colors whitespace-nowrap cursor-pointer"
        >
          Hubungi Tim Ekonomi Desa
        </button>
      </div>
    </div>
  );
};
