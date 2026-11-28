import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { GalleryItem } from '../../types';
import { Image, Video, Calendar, X, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';

const FALLBACK_GALLERY_IMG = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80';

export const GalleryView: React.FC = () => {
  const { gallery, villageProfile } = useApp();
  const [selectedType, setSelectedType] = useState<'all' | 'image' | 'video'>('all');
  const [activeMedia, setActiveMedia] = useState<GalleryItem | null>(null);

  const villageName = villageProfile?.villageName || 'Desa';
  const filtered =
    selectedType === 'all' ? gallery : gallery.filter((item) => item.type === selectedType);

  const activeIndex = activeMedia ? filtered.findIndex((item) => item.id === activeMedia.id) : -1;

  const handlePrev = useCallback(() => {
    if (filtered.length === 0 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + filtered.length) % filtered.length;
    setActiveMedia(filtered[prevIdx]);
  }, [filtered, activeIndex]);

  const handleNext = useCallback(() => {
    if (filtered.length === 0 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % filtered.length;
    setActiveMedia(filtered[nextIdx]);
  }, [filtered, activeIndex]);

  useEffect(() => {
    if (!activeMedia) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMedia(null);
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMedia, handlePrev, handleNext]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tracking-wider uppercase">
            Arsip Visual Desa
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Galeri Dokumentasi Kegiatan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Rekam jejak kebersamaan masyarakat, pembangunan infrastruktur, tradisi budaya, serta dinamika kehidupan warga {villageName}.
          </p>
        </div>

        {/* Filter Type */}
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedType('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedType === 'all'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Semua ({gallery.length})
          </button>
          <button
            onClick={() => setSelectedType('image')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedType === 'image'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Foto
          </button>
          <button
            onClick={() => setSelectedType('video')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedType === 'video'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Video
          </button>
        </div>
      </div>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <Image className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-700 dark:text-slate-200 font-bold text-sm">Belum ada dokumentasi pada kategori ini</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
            Silakan pilih filter Semua untuk melihat seluruh arsip visual desa.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setActiveMedia(item)}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div className="h-56 w-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                <img
                  src={item.url?.trim() ? item.url : FALLBACK_GALLERY_IMG}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_GALLERY_IMG) {
                      e.currentTarget.src = FALLBACK_GALLERY_IMG;
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg bg-slate-950/80 text-white backdrop-blur flex items-center space-x-1">
                  {item.type === 'video' ? <Video className="w-3 h-3" /> : <Image className="w-3 h-3" />}
                  <span>{item.category}</span>
                </span>
                <span className="absolute bottom-3 right-3 p-2 rounded-full bg-slate-950/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="p-5 space-y-2">
                <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center space-x-1 tabular-nums">
                  <Calendar className="w-3 h-3" />
                  <span>{item.date}</span>
                </span>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Media Lightbox Modal with Prev/Next & Keyboard Esc */}
      {activeMedia && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm transition-opacity"
            onClick={() => setActiveMedia(null)}
          />

          <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="absolute top-4 left-4 z-20 px-3 py-1 rounded-full bg-slate-900/70 text-white text-[11px] font-bold tabular-nums backdrop-blur-xs">
              {activeIndex + 1} / {filtered.length}
            </div>

            <button
              onClick={() => setActiveMedia(null)}
              aria-label="Tutup lightbox"
              className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative max-h-[65vh] w-full bg-slate-950 flex items-center justify-center overflow-hidden">
              <img
                src={activeMedia.url?.trim() ? activeMedia.url : FALLBACK_GALLERY_IMG}
                alt={activeMedia.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (e.currentTarget.src !== FALLBACK_GALLERY_IMG) {
                    e.currentTarget.src = FALLBACK_GALLERY_IMG;
                  }
                }}
                className="max-h-[65vh] w-auto object-contain"
              />

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 transition-colors cursor-pointer shadow-lg"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 transition-colors cursor-pointer shadow-lg"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-2 bg-white dark:bg-slate-900">
              <div className="flex items-center space-x-2 text-xs text-slate-400 dark:text-slate-500">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold uppercase text-[10px]">
                  {activeMedia.category}
                </span>
                <span>•</span>
                <span className="tabular-nums">{activeMedia.date}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{activeMedia.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeMedia.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
