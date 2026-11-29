import React, { useState } from 'react';
import { VillageService } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  FileText,
  Search,
  CheckCircle2,
  ChevronRight,
  Clock,
  Briefcase,
  FileCheck2,
  Scale,
  Landmark,
  HeartHandshake,
  Truck,
  Users,
  ShieldCheck,
  Heart,
  UserCheck,
  Wallet,
  Baby,
  Building2,
  Building,
  Home,
  UserX
} from 'lucide-react';

/**
 * Pemetaan icon resmi Lucide untuk masing-masing jenis layanan surat SADEWA
 */
export function getServiceIconMeta(name: string = '', id: string = '') {
  const q = (name + ' ' + id).toLowerCase();
  if (q.includes('usaha') || q.includes('sku')) {
    return { Icon: Briefcase, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/60', border: 'border-amber-200 dark:border-amber-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700', topBar: 'bg-amber-500' };
  }
  if (q.includes('beda') || q.includes('identitas')) {
    return { Icon: FileCheck2, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/60', border: 'border-blue-200 dark:border-blue-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700', topBar: 'bg-blue-500' };
  }
  if (q.includes('waris')) {
    return { Icon: Scale, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/60', border: 'border-purple-200 dark:border-purple-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700', topBar: 'bg-purple-500' };
  }
  if (q.includes('sporadik') || q.includes('tanah')) {
    return { Icon: Landmark, color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/60', border: 'border-emerald-200 dark:border-emerald-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700', topBar: 'bg-emerald-600' };
  }
  if (q.includes('belum menikah') || q.includes('belum nikah') || q.includes('belum kawin') || q.includes('lajang')) {
    return { Icon: UserCheck, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-950/60', border: 'border-teal-200 dark:border-teal-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700', topBar: 'bg-teal-500' };
  }
  if (q.includes('nikah') || q.includes('kua') || q.includes('n1')) {
    return { Icon: HeartHandshake, color: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/60', border: 'border-rose-200 dark:border-rose-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700', topBar: 'bg-rose-500' };
  }
  if (q.includes('pindah')) {
    return { Icon: Truck, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/60', border: 'border-indigo-200 dark:border-indigo-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700', topBar: 'bg-indigo-500' };
  }
  if (q.includes('janda') || q.includes('duda')) {
    return { Icon: Users, color: 'text-pink-600 dark:text-pink-400', bg: 'bg-pink-50 dark:bg-pink-950/60', border: 'border-pink-200 dark:border-pink-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-pink-300 dark:hover:border-pink-700', topBar: 'bg-pink-500' };
  }
  if (q.includes('hilang') || q.includes('kehilangan')) {
    return { Icon: Search, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/60', border: 'border-orange-200 dark:border-orange-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700', topBar: 'bg-orange-500' };
  }
  if (q.includes('skck') || q.includes('polisi')) {
    return { Icon: ShieldCheck, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/60', border: 'border-emerald-200 dark:border-emerald-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700', topBar: 'bg-emerald-600' };
  }
  if (q.includes('tidak mampu') || q.includes('sktm')) {
    return { Icon: Heart, color: 'text-red-500 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/60', border: 'border-red-200 dark:border-red-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-700', topBar: 'bg-red-500' };
  }
  if (q.includes('penghasilan') || q.includes('gaji')) {
    return { Icon: Wallet, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/60', border: 'border-emerald-200 dark:border-emerald-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700', topBar: 'bg-emerald-600' };
  }
  if (q.includes('lahir') || q.includes('kelahiran')) {
    return { Icon: Baby, color: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-950/60', border: 'border-cyan-200 dark:border-cyan-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-cyan-300 dark:hover:border-cyan-700', topBar: 'bg-cyan-500' };
  }
  if (q.includes('rumah') || q.includes('kpr')) {
    return { Icon: Building2, color: 'text-stone-600 dark:text-stone-400', bg: 'bg-stone-50 dark:bg-stone-900/70', border: 'border-stone-200 dark:border-stone-700', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-stone-300 dark:hover:border-stone-600', topBar: 'bg-stone-500' };
  }
  if (q.includes('mati') || q.includes('kematian') || q.includes('meninggal')) {
    return { Icon: UserX, color: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-800', border: 'border-slate-300 dark:border-slate-700', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600', topBar: 'bg-slate-700' };
  }
  if (q.includes('camat') || q.includes('kecamatan')) {
    return { Icon: Building, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/60', border: 'border-indigo-200 dark:border-indigo-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700', topBar: 'bg-indigo-600' };
  }
  if (q.includes('disdukcapil') || q.includes('adduk') || q.includes('capil')) {
    return { Icon: FileCheck2, color: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-950/60', border: 'border-cyan-200 dark:border-cyan-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-cyan-300 dark:hover:border-cyan-700', topBar: 'bg-cyan-600' };
  }
  if (q.includes('dinsos') || q.includes('dinas sosial') || q.includes('dtks')) {
    return { Icon: HeartHandshake, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/60', border: 'border-rose-200 dark:border-rose-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700', topBar: 'bg-rose-600' };
  }
  if (q.includes('provinsi') || q.includes('hibah') || q.includes('usulan')) {
    return { Icon: Landmark, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/60', border: 'border-violet-200 dark:border-violet-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700', topBar: 'bg-violet-600' };
  }
  if (q.includes('domisili')) {
    return { Icon: Home, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-950/60', border: 'border-sky-200 dark:border-sky-800/50', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700', topBar: 'bg-sky-500' };
  }
  return { Icon: FileText, color: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-800', border: 'border-slate-200 dark:border-slate-700', cardBg: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700', topBar: 'bg-emerald-600' };
}

function getServiceDomainCategory(svc: VillageService): string {
  const q = `${svc.id} ${svc.name} ${svc.shortName || ''}`.toLowerCase();
  if (
    q.includes('usaha') ||
    q.includes('sku') ||
    q.includes('sporadik') ||
    (q.includes('tanah') && !q.includes('rumah')) ||
    q.includes('waris')
  ) {
    return 'usaha';
  }
  if (
    q.includes('tidak mampu') ||
    q.includes('sktm') ||
    q.includes('penghasilan') ||
    q.includes('dinsos') ||
    q.includes('dtks') ||
    q.includes('bpjs') ||
    q.includes('rumah') ||
    q.includes('kpr')
  ) {
    return 'sosial';
  }
  if (
    q.includes('skck') ||
    q.includes('polisi') ||
    q.includes('hilang') ||
    q.includes('kehilangan') ||
    q.includes('camat') ||
    q.includes('provinsi')
  ) {
    return 'umum';
  }
  return 'kependudukan';
}

interface DocumentListProps {
  onSelectService: (svc: VillageService) => void;
}

export const DocumentList: React.FC<DocumentListProps> = ({ onSelectService }) => {
  const { services } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredServices = services.filter((svc) => {
    const matchesSearch =
      svc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      svc.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (selectedCategory === 'all') return matchesSearch;
    return (
      (svc.category === selectedCategory || getServiceDomainCategory(svc) === selectedCategory) &&
      matchesSearch
    );
  });

  return (
    <div className="space-y-6">
      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'Semua Kategori' },
            { id: 'kependudukan', label: 'Kependudukan & Nikah' },
            { id: 'usaha', label: 'Usaha & Niaga' },
            { id: 'sosial', label: 'Sosial & Bantuan' },
            { id: 'umum', label: 'Umum & Kepolisian' }
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === c.id
                  ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Cari jenis surat / layanan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Service Cards Grid */}
      {filteredServices.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Layanan tidak ditemukan</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Coba ubah kata kunci pencarian atau pilih kategori semua layanan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((svc) => {
            const { Icon: SvcIcon, color: iconColor, bg: iconBg, cardBg, topBar } = getServiceIconMeta(svc.name, svc.id);
            return (
              <div
                key={svc.id}
                className={`rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between relative overflow-hidden group ${cardBg}`}
              >
                <div className={`absolute top-0 left-0 right-0 h-1.5 opacity-90 ${topBar}`} />
                
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}>
                      <SvcIcon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center space-x-1.5">
                      {['srv-6', 'srv-7', 'srv-8', 'srv-9', 'srv-nikah-bundle', 'srv-kematian', 'srv-rec-camat', 'srv-rec-disdukcapil', 'srv-rec-dinsos', 'srv-rec-provinsi'].includes(svc.id) && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
                          Baru
                        </span>
                      )}
                      <span className="px-2.5 py-1 text-xs font-bold uppercase rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs">
                        {svc.cost}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif font-bold text-base text-slate-900 dark:text-white leading-snug text-balance">{svc.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{svc.description}</p>
                  </div>

                  {/* Requirements List */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                      Persyaratan Utama:
                    </span>
                    <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                      {svc.requirements.slice(0, 3).map((req, idx) => (
                        <li key={idx} className="flex items-start space-x-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span className="line-clamp-1">{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Est: {svc.estimatedDays}</span>
                  </span>
                  <button
                    onClick={() => onSelectService(svc)}
                    className={`w-full sm:w-auto px-5 py-2.5 ${topBar} hover:brightness-95 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center space-x-1.5 cursor-pointer`}
                  >
                    <span>Ajukan Surat</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
