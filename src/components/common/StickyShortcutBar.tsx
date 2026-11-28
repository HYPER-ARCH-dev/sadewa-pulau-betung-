import React from 'react';
import { useApp } from '../../context/AppContext';
import { ViewType } from '../../types';
import { Building2, FileText, Baby, MessageSquarePlus, Coins, BarChart3 } from 'lucide-react';

export const StickyShortcutBar: React.FC = () => {
  const { currentView, navigateTo } = useApp();

  const navItems = [
    { id: 'beranda', label: 'Beranda', shortLabel: 'Beranda', icon: Building2 },
    { id: 'layanan', label: 'Surat Online', shortLabel: 'Surat', icon: FileText },
    { id: 'bansos', label: 'Cek Bansos', shortLabel: 'Bansos', icon: Coins, badge: 'NIK' },
    { id: 'posyandu', label: 'ePosyandu', shortLabel: 'Posyandu', icon: Baby, badge: 'KIA' },
    { id: 'pengaduan', label: 'Aspirasi', shortLabel: 'Aspirasi', icon: MessageSquarePlus },
    { id: 'transparansi', label: 'eTransparansi', shortLabel: 'APBDes', icon: BarChart3 },
  ];

  const mobileItems = navItems.slice(0, 5);

  return (
    <>
      {/* Desktop / Tablet Sticky Quick Access Bar */}
      <nav
        aria-label="Akses Cepat Desktop"
        className="hidden md:block sticky top-[106px] z-30 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md text-white border-b border-slate-800 shadow-md transition-all"
      >
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar scroll-smooth">
          <div className="flex items-center gap-2 min-w-max mx-auto">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Akses Cepat:
            </span>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id as ViewType)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer whitespace-nowrap border ${
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-black border-emerald-400 shadow-sm'
                      : 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700/80 font-semibold'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-emerald-400'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${isActive ? 'bg-slate-950 text-emerald-400' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Thumb-Friendly Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-8px_28px_rgba(15,23,42,0.08)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.45)] print:hidden"
      >
        <div className="grid grid-cols-5 items-stretch px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))]">
          {mobileItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id as ViewType)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all cursor-pointer active:scale-95 ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span
                  className={`w-9 h-6 rounded-full flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/80 ring-1 ring-emerald-500/30'
                      : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className={`text-[10px] leading-none truncate max-w-full ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
