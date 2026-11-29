import fs from 'fs';
import path from 'path';
import { STORAGE_PATHS } from '../config/storageRegistry';
import { getControlPlanePrisma, isDatabaseAvailableCached } from '../db/prisma-helpers';
import { getDb, saveDb } from '../db/database';

export interface PlatformBrandingConfig {
  sadewaLogoUrl: string;
  sadewaIconUrl: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

const PLATFORM_BRANDING_FILE = path.join(STORAGE_PATHS.DATA_DIR, 'platform-branding.json');

function ensureDataDir() {
  try {
    if (!fs.existsSync(STORAGE_PATHS.DATA_DIR)) {
      fs.mkdirSync(STORAGE_PATHS.DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('⚠️ [PlatformBranding] Gagal menyiapkan direktori data:', err);
  }
}

export function isValidBrandingAssetUrl(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2_500_000) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml|x-icon);base64,/i.test(trimmed)
  );
}

function readManifestFromDisk(): PlatformBrandingConfig | null {
  try {
    if (!fs.existsSync(PLATFORM_BRANDING_FILE)) return null;
    const raw = fs.readFileSync(PLATFORM_BRANDING_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      sadewaLogoUrl: typeof parsed?.sadewaLogoUrl === 'string' ? parsed.sadewaLogoUrl.trim() : '',
      sadewaIconUrl: typeof parsed?.sadewaIconUrl === 'string' ? parsed.sadewaIconUrl.trim() : '',
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
      updatedBy: typeof parsed?.updatedBy === 'string' ? parsed.updatedBy : null
    };
  } catch {
    return null;
  }
}

export function getPlatformBrandingSync(): PlatformBrandingConfig {
  const manifest = readManifestFromDisk();
  if (manifest) {
    return manifest;
  }

  // Migrasi otomatis satu arah jika sebelumnya pernah tersimpan di local fallback DB
  try {
    const fallbackProfile = getDb().villageProfile;
    return {
      sadewaLogoUrl: typeof fallbackProfile?.sadewaLogoUrl === 'string' ? fallbackProfile.sadewaLogoUrl.trim() : '',
      sadewaIconUrl: typeof fallbackProfile?.sadewaIconUrl === 'string' ? fallbackProfile.sadewaIconUrl.trim() : '',
      updatedAt: null,
      updatedBy: null
    };
  } catch {
    return {
      sadewaLogoUrl: '',
      sadewaIconUrl: '',
      updatedAt: null,
      updatedBy: null
    };
  }
}

export async function getPlatformBranding(): Promise<PlatformBrandingConfig> {
  const manifest = readManifestFromDisk();
  if (manifest) {
    return manifest;
  }

  // Jika manifest belum pernah dibuat, coba baca dari DB eksisting agar aset lama tetap terbawa
  try {
    if (await isDatabaseAvailableCached()) {
      const prisma = getControlPlanePrisma() as any;
      const existing = await prisma.villageProfile.findFirst({
        where: {
          OR: [
            { sadewaLogoUrl: { not: null } },
            { sadewaIconUrl: { not: null } }
          ]
        },
        orderBy: { lastUpdated: 'desc' },
        select: { sadewaLogoUrl: true, sadewaIconUrl: true, lastUpdated: true }
      });

      if (existing?.sadewaLogoUrl || existing?.sadewaIconUrl) {
        return {
          sadewaLogoUrl: (existing.sadewaLogoUrl || '').trim(),
          sadewaIconUrl: (existing.sadewaIconUrl || '').trim(),
          updatedAt: existing.lastUpdated ? new Date(existing.lastUpdated).toISOString() : null,
          updatedBy: null
        };
      }
    }
  } catch {
    // Abaikan jika tabel/koneksi belum siap
  }

  return getPlatformBrandingSync();
}

export async function updatePlatformBranding(
  patch: { sadewaLogoUrl?: string | null; sadewaIconUrl?: string | null },
  actorName: string
): Promise<PlatformBrandingConfig> {
  const current = await getPlatformBranding();

  const nextLogo =
    patch.sadewaLogoUrl !== undefined
      ? (patch.sadewaLogoUrl || '').trim()
      : current.sadewaLogoUrl;
  const nextIcon =
    patch.sadewaIconUrl !== undefined
      ? (patch.sadewaIconUrl || '').trim()
      : current.sadewaIconUrl;

  if (!isValidBrandingAssetUrl(nextLogo) || !isValidBrandingAssetUrl(nextIcon)) {
    throw new Error('Format URL atau gambar logo platform tidak valid.');
  }

  const nextConfig: PlatformBrandingConfig = {
    sadewaLogoUrl: nextLogo,
    sadewaIconUrl: nextIcon,
    updatedAt: new Date().toISOString(),
    updatedBy: actorName
  };

  ensureDataDir();
  fs.writeFileSync(PLATFORM_BRANDING_FILE, JSON.stringify(nextConfig, null, 2), 'utf-8');

  // Sinkronkan ke fallback JSON lokal agar mode offline tetap konsisten
  try {
    const db = getDb();
    if (db.villageProfile) {
      db.villageProfile.sadewaLogoUrl = nextLogo;
      db.villageProfile.sadewaIconUrl = nextIcon;
      saveDb(db);
    }
  } catch {
    // Non-fatal
  }

  // Sinkronkan ke DB PostgreSQL jika tersedia
  try {
    if (await isDatabaseAvailableCached()) {
      const prisma = getControlPlanePrisma() as any;
      await prisma.villageProfile.updateMany({
        data: {
          sadewaLogoUrl: nextLogo || null,
          sadewaIconUrl: nextIcon || null
        }
      });
    }
  } catch (err) {
    console.warn('⚠️ [PlatformBranding] Gagal menyinkronkan branding ke VillageProfile DB:', err);
  }

  return nextConfig;
}

export function overlayPlatformBranding<T extends Record<string, any> | null | undefined>(
  profile: T,
  branding?: PlatformBrandingConfig
): T {
  if (!profile) return profile;
  const activeBranding = branding || readManifestFromDisk();
  if (!activeBranding) return profile;

  // Jika manifest Platform sudah pernah diatur oleh Owner/Dev, nilai dari Platform adalah sumber kebenaran tunggal
  return {
    ...profile,
    sadewaLogoUrl: activeBranding.sadewaLogoUrl || '',
    sadewaIconUrl: activeBranding.sadewaIconUrl || ''
  };
}
