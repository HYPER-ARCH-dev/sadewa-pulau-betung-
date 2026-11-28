import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UmkmItem } from '../../types';
import { api } from '../../services/api';
import { openExternalLink } from '../../utils/externalNavigation';
import {
  Phone,
  Search,
  CheckCircle2,
  Store,
  Loader2,
  MessageCircle,
  X
} from 'lucide-react';

const UMKM_CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Semua Produk' },
  { id: 'kuliner', label: 'Kuliner & Olahan' },
  { id: 'kerajinan', label: 'Kriya & Anyaman' },
  { id: 'hasil_tani', label: 'Hasil Tani & Alam' },
  { id: 'jasa', label: 'Jasa & Layanan' },
  { id: 'fashion', label: 'Fashion & Busana' }
];

export const UmkmView: React.FC = () => {
  const { umkm, addToast, villageProfile } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Register UMKM form states
  const [regName, setRegName] = useState('');
  const [regOwner, setRegOwner] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCategory, setRegCategory] = useState<UmkmItem['category']>('kuliner');
  const [regPriceRange, setRegPriceRange] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regDesc, setRegDesc] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedPreview, setSubmittedPreview] = useState<{ name: string; ownerName: string; phone: string } | null>(null);

  const villageName = villageProfile?.villageName || 'Desa';

  const filtered = umkm.filter((item) => {
    const matchesCat =
      selectedCat === 'all' ||
      item.category === selectedCat ||
      (item.category || '').toLowerCase().includes(selectedCat.toLowerCase());
    const q = search.toLowerCase();
    const matchesSearch =
      (item.name || '').toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q) ||
      (item.ownerName || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleBuyWhatsapp = (product: UmkmItem) => {
    const rawPhone = product.phone || product.whatsappContact || '';
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    if (!cleanPhone) {
      addToast(
        'warning',
        'Nomor WhatsApp Belum Tersedia',
        `Kontak WhatsApp untuk "${product.name}" belum dilengkapi oleh pelaku UMKM.`
      );
      return;
    }
    const formattedPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const message = encodeURIComponent(
      `Halo ${product.ownerName}, saya melihat produk "${product.name}" di Portal Resmi ${villageName}. Apakah stok produk masih tersedia? Terima kasih.`
    );
    openExternalLink(`https://wa.me/${formattedPhone}?text=${message}`);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const res = await api.registerPublicUmkm({
      name: regName.trim(),
      ownerName: regOwner.trim(),
      phone: regPhone.trim(),
      category: regCategory,
      description: regDesc.trim(),
      priceRange: regPriceRange.trim() || undefined,
      location: regLocation.trim() || undefined
    });
    setIsSubmitting(false);

    if (!res.success) {
      addToast('error', 'Pendaftaran Belum Terkirim', res.error || 'Mohon periksa kembali data usaha Anda.');
      return;
    }

    setSubmittedPreview({
      name: regName.trim(),
      ownerName: regOwner.trim(),
      phone: regPhone.trim()
    });
    addToast(
      'success',
      'Pendaftaran UMKM Diterima',
      `Terima kasih Ibu/Bapak ${regOwner.trim()}. Usulan usaha "${regName.trim()}" tersimpan dan menunggu verifikasi operator desa.`
    );
    setRegName('');
    setRegOwner('');
    setRegPhone('');
    setRegPriceRange('');
    setRegLocation('');
    setRegDesc('');
  };

  const handleNotifyAdminWa = () => {
    if (!submittedPreview) return;
    const adminPhoneRaw = villageProfile?.whatsappCenter || villageProfile?.phone || '6282281990112';
    const cleanAdmin = adminPhoneRaw.replace(/\D/g, '');
    const waTarget = cleanAdmin.startsWith('0') ? '62' + cleanAdmin.slice(1) : cleanAdmin;
    const msg = encodeURIComponent(
      `Halo Admin ${villageName}, saya ${submittedPreview.ownerName} (${submittedPreview.phone}) baru saja mendaftarkan UMKM "${submittedPreview.name}" melalui Portal Desa. Mohon dibantu verifikasinya. Terima kasih.`
    );
    openExternalLink(`https://wa.me/${waTarget}?text=${msg}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tracking-wider uppercase">
            Etalase Produk Warga
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Katalog UMKM {villageName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Dukung perekonomian keluarga desa dengan berbelanja langsung dari petani, perajin, dan pelaku usaha mikro terverifikasi di {villageName} tanpa perantara.
          </p>
        </div>

        <button
          onClick={() => {
            setSubmittedPreview(null);
            setShowRegisterModal(true);
          }}
          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center space-x-2 self-start md:self-auto cursor-pointer transition-colors"
        >
          <Store className="w-4 h-4" />
          <span>Daftarkan Usaha Saya</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {UMKM_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedCat === cat.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Cari produk atau pengrajin..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* UMKM Products Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <Store className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-700 dark:text-slate-200 font-bold text-sm">Belum ada produk UMKM pada kategori ini</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
            Coba pilih kategori lain atau daftarkan usaha Anda secara gratis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((item) => {
            const isVerified = item.verified ?? item.isVerified;
            const displayPrice = item.priceRange || item.price || 'Hubungi Penjual';
            const fallbackImg = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80';
            const catLabel = UMKM_CATEGORIES.find((c) => c.id === item.category)?.label || item.category || 'UMKM';
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="h-48 w-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                    <img
                      src={item.imageUrl?.trim() ? item.imageUrl : fallbackImg}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== fallbackImg) {
                          e.currentTarget.src = fallbackImg;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-slate-900/80 text-white backdrop-blur">
                      {catLabel.split(' ')[0]}
                    </span>
                    {isVerified && (
                      <span className="absolute bottom-3 left-3 px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500 text-slate-950 flex items-center space-x-1 shadow">
                        <CheckCircle2 className="w-3 h-3 text-slate-950" />
                        <span>Warga Terverifikasi</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug line-clamp-1">
                        {item.name}
                      </h3>
                      <div className="font-bold text-emerald-800 dark:text-emerald-400 text-sm mt-1 tabular-nums">{displayPrice}</div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                      <div>Pelaku Usaha: <strong className="text-slate-900 dark:text-white">{item.ownerName}</strong></div>
                      <div className="text-slate-400 dark:text-slate-500">Wilayah: {item.addressDusun || item.location || `Wilayah ${villageName}`}</div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <button
                    onClick={() => handleBuyWhatsapp(item)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Pesan via WhatsApp</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Pendaftaran UMKM */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={() => setShowRegisterModal(false)}
          />

          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10 p-6 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Form Pendaftaran UMKM Warga</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Promosikan produk kerajinan atau olahan kuliner Anda secara gratis di portal {villageName}.
                </p>
              </div>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedPreview ? (
              <div className="py-4 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">Pengajuan Usaha Tersimpan!</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Usaha <strong className="text-slate-900 dark:text-white">"{submittedPreview.name}"</strong> masuk antrean verifikasi operator {villageName} sebelum ditayangkan di etalase publik.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleNotifyAdminWa}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Konfirmasi ke WA Admin Desa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Nama Usaha / Produk *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    placeholder="Contoh: Kemplang Ikan Gabus Ibu Salma"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Nama Pemilik Usaha *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Nama lengkap sesuai KTP"
                      value={regOwner}
                      onChange={(e) => setRegOwner(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kategori Usaha *</label>
                    <select
                      value={regCategory}
                      onChange={(e) => setRegCategory(e.target.value as UmkmItem['category'])}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="kuliner">Kuliner & Makanan Olahan</option>
                      <option value="kerajinan">Kriya & Anyaman Tradisional</option>
                      <option value="hasil_tani">Hasil Tani, Madu & Perkebunan</option>
                      <option value="jasa">Jasa & Keterampilan</option>
                      <option value="fashion">Fashion & Konveksi</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Nomor WhatsApp Aktif *</label>
                    <input
                      type="tel"
                      required
                      placeholder="08xxxxxxxxxx"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kisaran Harga</label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="Contoh: Rp 15.000 - Rp 50.000"
                      value={regPriceRange}
                      onChange={(e) => setRegPriceRange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Alamat Dusun / Lokasi Usaha</label>
                  <input
                    type="text"
                    maxLength={150}
                    placeholder="Contoh: RT 02 Dusun I"
                    value={regLocation}
                    onChange={(e) => setRegLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Rincian Singkat Produk *</label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    maxLength={1500}
                    placeholder="Bahan dasar, keunggulan, atau varian produk yang dijual..."
                    value={regDesc}
                    onChange={(e) => setRegDesc(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isSubmitting ? 'Mengirim...' : 'Kirim Usulan Usaha'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
