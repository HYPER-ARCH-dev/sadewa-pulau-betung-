import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { Users, User, UserPlus, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { AnimatedCounter } from '../common/AnimatedCounter';

interface DashboardStatsProps {
  totalPopulation?: number;
  maleCount?: number;
  femaleCount?: number;
  totalFamilies?: number;
  ageData?: { name: string; value: number }[];
  villageName?: string;
  compactHeader?: boolean;
  isLiveMasterData?: boolean;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  totalPopulation = 0,
  maleCount = 0,
  femaleCount = 0,
  totalFamilies = 0,
  ageData = [],
  villageName = 'Desa',
  compactHeader = false,
  isLiveMasterData = false
}) => {
  const genderData = [
    { name: 'Laki-laki', value: maleCount, color: '#0369a1' },
    { name: 'Perempuan', value: femaleCount, color: '#be185d' }
  ];

  const cardTransition = (delay: number) => ({
    duration: 0.35,
    delay,
    ease: [0.22, 1, 0.36, 1] as const,
  });

  return (
    <section className={compactHeader ? 'space-y-6' : 'py-8 space-y-8'}>
      {!compactHeader ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6"
        >
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Statistik Kependudukan
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Visualisasi data demografi {villageName} berdasarkan integrasi pangkalan data desa terpadu.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/60 backdrop-blur-sm px-3 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-800 shadow-2xs">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Update: {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</span>
          </div>
        </motion.div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            Data agregat demografi <strong className="text-slate-700 dark:text-slate-200">{villageName}</strong> sesuai prinsip perlindungan data pribadi.
          </p>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200/70 dark:border-emerald-800/70">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{isLiveMasterData ? 'Sinkron Master Data' : 'Rekap Profil'} • {new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}</span>
          </span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.04)}
          whileHover={{ y: -3 }}
          className="civic-card p-6 group relative overflow-hidden"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="civic-badge-label mb-1">Total Penduduk</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedCounter value={totalPopulation} />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Jiwa Terdata</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.1)}
          whileHover={{ y: -3 }}
          className="civic-card p-6 group relative overflow-hidden"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="civic-badge-label mb-1">Laki-laki</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedCounter value={maleCount} />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium tabular-nums">
                {totalPopulation > 0 ? ((maleCount / totalPopulation) * 100).toFixed(1) : '0'}% Rasio
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <User className="w-5 h-5" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.16)}
          whileHover={{ y: -3 }}
          className="civic-card p-6 group relative overflow-hidden"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="civic-badge-label mb-1">Perempuan</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedCounter value={femaleCount} />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium tabular-nums">
                {totalPopulation > 0 ? ((femaleCount / totalPopulation) * 100).toFixed(1) : '0'}% Rasio
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-pink-50 dark:bg-pink-950/70 text-pink-600 dark:text-pink-400 border border-pink-100 dark:border-pink-800/60 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <User className="w-5 h-5" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.22)}
          whileHover={{ y: -3 }}
          className="civic-card p-6 group relative overflow-hidden"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="civic-badge-label mb-1">Total Keluarga</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedCounter value={totalFamilies} />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Kepala Keluarga (KK)</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/60 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gender Ratio Donut */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.24)}
          className="civic-card p-6 flex flex-col h-[380px]"
        >
          <div className="mb-4">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-1.5 h-5 bg-emerald-600 rounded-full" />
              <span>Rasio Jenis Kelamin</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Perbandingan komposisi penduduk laki-laki dan perempuan.</p>
          </div>

          <div className="flex-1 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={genderData}
                  cx="50%"
                  cy="50%"
                  innerRadius={75}
                  outerRadius={105}
                  paddingAngle={6}
                  dataKey="value"
                  animationDuration={1100}
                  animationEasing="ease-out"
                >
                  {genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(value: any) => [`${Number(value).toLocaleString('id-ID')} Jiwa`, 'Jumlah']}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #334155',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.25)',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}
                  itemStyle={{ color: '#f8fafc' }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] civic-badge-label">Komposisi</span>
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {totalPopulation > 0
                  ? `${((maleCount / totalPopulation) * 100).toFixed(0)}% : ${((femaleCount / totalPopulation) * 100).toFixed(0)}%`
                  : 'N/A'}
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-8 mt-3">
            {genderData.map((g) => (
              <div key={g.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: g.color }} />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                  {g.name} ({g.value.toLocaleString('id-ID')})
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Age Group Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition(0.3)}
          className="civic-card p-6 flex flex-col h-[380px]"
        >
          <div className="mb-4">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-1.5 h-5 bg-emerald-600 rounded-full" />
              <span>Kelompok Usia Penduduk</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Distribusi jumlah penduduk berdasarkan rentang usia (Jiwa).</p>
          </div>

          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" strokeOpacity={0.35} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                />
                <RechartsTooltip
                  cursor={{ fill: 'rgba(16, 185, 129, 0.08)', radius: 8 }}
                  formatter={(value: any) => [`${Number(value).toLocaleString('id-ID')} Jiwa`, 'Jumlah']}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #334155',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.25)',
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Bar
                  dataKey="value"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  barSize={30}
                  animationDuration={1100}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
