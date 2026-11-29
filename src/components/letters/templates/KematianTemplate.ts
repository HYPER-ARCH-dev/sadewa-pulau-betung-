import { ServiceRequest } from '../../../types';
import { LetterTemplateDetails, LetterVillageContext } from '../types';
import { sanitizeText, getCleanPurpose } from '../sanitizer';
import { DEFAULT_LETTER_VILLAGE_CONTEXT } from '../villageContext';

/**
 * 8. Template Surat Keterangan Kematian
 * Kode Klasifikasi: 474.3 (Pencatatan Kematian)
 * Keyword: OFFICIAL_LETTER, KEMATIAN_TEMPLATE
 */
export function buildKematianTemplate(
  request: ServiceRequest,
  defaultDate: string,
  vCtx?: LetterVillageContext
): LetterTemplateDetails {
  const ctx = vCtx || DEFAULT_LETTER_VILLAGE_CONTEXT;
  const fd = (request.formData || {}) as Record<string, any>;

  const deceasedName = sanitizeText(fd.deceased_name || fd.nama_almarhum || fd.namaAlmarhum, '');
  const deceasedNik = sanitizeText(fd.deceased_nik || fd.nik_almarhum || fd.nikAlmarhum, '');
  const deceasedGender = sanitizeText(fd.deceased_gender || fd.jenis_kelamin_almarhum || fd.jenisKelaminAlmarhum, '');
  const deceasedAge = sanitizeText(fd.deceased_age || fd.umur_almarhum || fd.umurAlmarhum, '');
  const reporterRelation = sanitizeText(fd.reporter_relation || fd.hubungan_pemohon || fd.hubunganPemohon, '');
  const deathDate = sanitizeText(fd.death_date || fd.event_date || fd.tanggalMeninggal, defaultDate);
  const deathLoc = sanitizeText(fd.death_place || fd.location_event || fd.death_location || fd.tempatMeninggal, ctx.villageName);
  const deathCause = sanitizeText(fd.death_cause || fd.penyebabMeninggal, '');
  const burialPlace = sanitizeText(fd.burial_place || fd.tempatPemakaman, '');

  const extraFields: { label: string; value: string }[] = [];
  if (deceasedName) extraFields.push({ label: 'Nama Lengkap Almarhum/ah', value: deceasedName });
  if (deceasedNik) extraFields.push({ label: 'NIK Almarhum/ah', value: deceasedNik });
  if (deceasedGender) extraFields.push({ label: 'Jenis Kelamin', value: deceasedGender });
  if (deceasedAge) extraFields.push({ label: 'Umur Saat Meninggal', value: `${deceasedAge} Tahun` });
  if (reporterRelation) extraFields.push({ label: 'Hubungan Pelapor', value: reporterRelation });
  extraFields.push({ label: 'Tanggal & Waktu Meninggal', value: deathDate });
  extraFields.push({ label: 'Tempat Meninggal Dunia', value: deathLoc });
  if (deathCause) extraFields.push({ label: 'Penyebab Meninggal', value: deathCause });
  if (burialPlace) extraFields.push({ label: 'Tempat Pemakaman / TPU', value: burialPlace });

  return {
    title: 'SURAT KETERANGAN KEMATIAN',
    statement: `Kepala ${ctx.villageName} menerangkan dengan sebenarnya bahwa berdasarkan laporan keluarga/ahli waris dan data registrasi kependudukan desa, telah berpulang ke rahmatullah warga ${ctx.villageName} dengan rincian keterangan kematian sebagaimana tercantum di bawah ini guna pencatatan akta kematian resmi.`,
    extraFields,
    purpose: getCleanPurpose(request, `Pengurusan pencatatan akta kematian di ${ctx.dukcapilName} dan administrasi ahli waris.`)
  };
}

