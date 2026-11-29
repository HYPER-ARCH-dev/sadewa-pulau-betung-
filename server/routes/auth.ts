// ============================================================================
// 🔑 RUTE API AUTENTIKASI PETUGAS & ADMIN DESA (/api/auth)
// ============================================================================
// Berkas ini menangani semua urusan masuk-keluar sistem:
// 1. POST /login: Verifikasi username/email & password, proteksi brute-force
//    (kunci akun 15 menit jika 5x gagal berturut-turut), generate token sesi.
// 2. GET /me: Mengambil profil data akun petugas yang sedang aktif login.
// 3. POST /logout: Mengakhiri sesi dan menaikkan tokenVersion agar token hangus.
// 4. POST /change-password: Mengganti password lama dengan salt & hash baru.
// ============================================================================

import { Router, Request, Response } from 'express';
import {
  getPrisma,
  getUserById,
  isDatabaseAvailableCached,
  isJsonFallbackAllowed,
  recordAuditLogDb
} from '../db/prisma-helpers';
import { getCurrentTenantContext } from '../db/tenantContext';
import { sanitizeDiagnosticMessage } from '../db/connection-diagnostic';
import { verifyPassword, createToken, hashPassword, generateSalt, authenticateToken, AuthenticatedRequest } from '../auth';

const router = Router();

// ============================================================================
// 🚪 1. ENDPOINT LOGIN: PINTU GERBANG UTAMA PORTAL ADMIN SADEWA
// ============================================================================
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const activeCtx = getCurrentTenantContext();

    // Validasi input: username dan password tidak boleh kosong
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Nama pengguna dan kata sandi wajib diisi dunsanak!' });
    }

    if (!(await isDatabaseAvailableCached())) {
      if (!isJsonFallbackAllowed()) {
        return res.status(503).json({
          success: false,
          error: 'Koneksi database portal desa sedang tidak tersedia. Mode offline dinonaktifkan pada arsitektur multi-tenant.'
        });
      }

      const { getDb, saveDb } = await import('../db/database');
      const db = getDb();
      const identifier = String(username).trim().toLowerCase();
      const user = (db.users || []).find(
        (u: any) => u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier
      );

      if (!user || user.isActive === false) {
        return res.status(401).json({ success: false, error: 'Kredensial tidak valid. Pengguna tidak ditemukan.' });
      }

      if (user.lockoutUntil && new Date(user.lockoutUntil).getTime() > Date.now()) {
        return res.status(403).json({ success: false, error: 'Akun terkunci sementara demi keamanan.' });
      }

      const isValid = verifyPassword(password, user.passwordHash, user.salt);
      if (!isValid) {
        return res.status(401).json({ success: false, error: 'Kata sandi salah.' });
      }

      user.lastLogin = new Date().toISOString();
      saveDb(db);

      const token = createToken(user as any);
      return res.json({
        success: true,
        message: `Selamat datang kembali, ${user.name}`,
        token,
        mustChangePassword: false,
        tenant: activeCtx?.tenantId
          ? { id: activeCtx.tenantId, slug: activeCtx.slug, name: activeCtx.tenantName }
          : null,
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          role: user.role,
          roleTitle: user.roleTitle
        }
      });
    }

    const prisma = getPrisma();
    const identifier = String(username).trim();

    // Cari user di database berdasarkan username ATAU email (sudah dibatasi ke tenant aktif oleh Prisma $extends).
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: identifier, mode: 'insensitive' } }
        ],
        isActive: true
      }
    });

    if (!user) {
      return res.status(401).json({ success: false, error: 'Kredensial tidak valid. Pengguna tidak ditemukan.' });
    }

    // Verifikasi ganda di level aplikasi: pastikan user.villageId tidak berasal dari desa lain
    if (activeCtx?.tenantId && user.villageId && user.villageId !== activeCtx.tenantId) {
      return res.status(403).json({
        success: false,
        error: 'Akun ini terdaftar pada portal desa lain dan tidak memiliki akses ke portal ini.'
      });
    }

    // --- PROTEKSI SERANGAN BRUTE-FORCE (PENEBAKAN KATA SANDI) ---
    if (user.lockoutUntil) {
      const lockoutTime = new Date(user.lockoutUntil).getTime();
      const now = Date.now();
      if (now < lockoutTime) {
        const remainingMinutes = Math.ceil((lockoutTime - now) / (1000 * 60));
        return res.status(403).json({
          success: false,
          error: `Akun terkunci sementara demi keamanan karena terlalu banyak percobaan masuk yang gagal. Silakan coba kembali dalam ${remainingMinutes} menit.`
        });
      }
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);

    if (!isValid) {
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: { increment: 1 } },
        select: { failedLoginCount: true, username: true, name: true, role: true }
      });

      const failedCount = updatedUser.failedLoginCount;
      const isLockout = failedCount >= 5;

      if (isLockout) {
        const lockoutDate = new Date(Date.now() + 15 * 60 * 1000);
        await prisma.user.update({
          where: { id: user.id },
          data: { lockoutUntil: lockoutDate }
        });

        recordAuditLogDb(
          user.id,
          user.name,
          user.role,
          'Blokir Login',
          'Keamanan',
          `Akun ${user.username} terkunci otomatis selama 15 menit akibat 5x gagal memasukkan kata sandi.`,
          req.ip || '127.0.0.1'
        );

        return res.status(403).json({
          success: false,
          error: 'Terlalu banyak percobaan gagal. Akun Anda dikunci selama 15 menit demi keamanan data desa.'
        });
      }

      return res.status(401).json({
        success: false,
        error: `Kata sandi salah. Percobaan ke-${failedCount} dari 5. Jika gagal 5 kali, akun akan dikunci.`
      });
    }

    const nowIso = new Date();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockoutUntil: null,
        lastLogin: nowIso
      }
    });

    const token = createToken(user as any);

    recordAuditLogDb(
      user.id,
      user.name,
      user.role,
      'Login Sistem',
      'Autentikasi',
      `Petugas ${user.name} (${user.roleTitle}) berhasil masuk ke dashboard admin.`,
      req.ip || '127.0.0.1'
    );

    return res.json({
      success: true,
      message: `Selamat datang kembali, ${user.name}`,
      token,
      mustChangePassword: user.mustChangePassword,
      tenant: activeCtx?.tenantId
        ? { id: activeCtx.tenantId, slug: activeCtx.slug, name: activeCtx.tenantName }
        : null,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        roleTitle: user.roleTitle,
        phone: user.phone,
        officialId: user.officialId,
        permissions: user.permissions,
        mustChangePassword: user.mustChangePassword,
        villageId: user.villageId || activeCtx?.tenantId || null,
        lastLogin: nowIso.toISOString()
      }
    });
  } catch (error: any) {
    console.warn('⚠️ [AUTH-LOGIN-ERROR]:', sanitizeDiagnosticMessage(error?.message || String(error)));
    return res.status(500).json({ success: false, error: 'Terjadi kesalahan sistem pada server autentikasi.' });
  }
});

// ============================================================================
// 👤 2. ENDPOINT PROFIL PENGGUNA AKTIF (/api/auth/me)
// ============================================================================
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({ success: false, error: 'Sesi tidak valid.' });
    }

    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Pengguna tidak ditemukan.' });
    }

    const activeCtx = getCurrentTenantContext();
    return res.json({
      success: true,
      tenant: activeCtx?.tenantId
        ? { id: activeCtx.tenantId, slug: activeCtx.slug, name: activeCtx.tenantName }
        : null,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        roleTitle: user.roleTitle,
        phone: user.phone,
        officialId: user.officialId,
        permissions: user.permissions,
        mustChangePassword: user.mustChangePassword,
        villageId: user.villageId || activeCtx?.tenantId || null,
        lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null
      }
    });
  } catch (error: any) {
    console.warn('⚠️ [AUTH-ME-ERROR]:', sanitizeDiagnosticMessage(error?.message || String(error)));
    return res.status(500).json({ success: false, error: 'Gagal memuat profil pengguna.' });
  }
});

// ============================================================================
// 🚪 3. ENDPOINT LOGOUT PETUGAS (/api/auth/logout)
// ============================================================================
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  if (req.user) {
    // Naikkan nilai tokenVersion di database agar token lama tidak bisa dipakai lagi (Revocation)
    try {
      if (!(await isDatabaseAvailableCached())) {
        if (isJsonFallbackAllowed()) {
          const { getDb, saveDb } = await import('../db/database');
          const db = getDb();
          const idx = (db.users || []).findIndex((u) => u.id === req.user!.userId);
          if (idx >= 0) {
            db.users[idx].tokenVersion = (typeof db.users[idx].tokenVersion === 'number' ? db.users[idx].tokenVersion : 1) + 1;
            saveDb(db);
          }
        }
      } else {
        await getPrisma().user.update({
          where: { id: req.user.userId },
          data: { tokenVersion: { increment: 1 } }
        });
      }
    } catch (err: any) {
      console.warn('⚠️ Gagal menaikkan tokenVersion saat logout:', sanitizeDiagnosticMessage(err?.message || String(err)));
    }

    // Catat log aktivitas logout
    recordAuditLogDb(
      req.user.userId,
      req.user.name,
      req.user.role,
      'Logout Sistem',
      'Autentikasi',
      `Petugas ${req.user.name} mengakhiri sesi dashboard.`,
      req.ip || '127.0.0.1'
    );
  }
  return res.json({ success: true, message: 'Berhasil keluar dari sistem.' });
});

// ============================================================================
// 🔒 4. ENDPOINT GANTI KATA SANDI (/api/auth/change-password)
// ============================================================================
router.post('/change-password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Kata sandi saat ini dan kata sandi baru harus diisi.' });
    }

    // Batasan minimal keamanan panjang password
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'Kata sandi baru minimal 6 karakter demi keamanan akun dinas.' });
    }

    const user = await getUserById(req.user?.userId || '');
    if (!user) {
      return res.status(404).json({ success: false, error: 'Pengguna tidak ditemukan.' });
    }

    // Verifikasi apakah kata sandi lama benar
    const isValid = verifyPassword(currentPassword, user.passwordHash, user.salt);
    if (!isValid) {
      return res.status(400).json({ success: false, error: 'Kata sandi saat ini tidak sesuai.' });
    }

    // Buat salt baru dan hash baru untuk password baru
    const newSalt = generateSalt();
    const newHash = hashPassword(newPassword, newSalt);

    let updatedUser: any;
    if (!(await isDatabaseAvailableCached())) {
      if (!isJsonFallbackAllowed()) {
        return res.status(503).json({
          success: false,
          error: 'Koneksi database portal desa sedang tidak tersedia. Kata sandi tidak dapat diperbarui.'
        });
      }
      const { getDb, saveDb } = await import('../db/database');
      const db = getDb();
      const idx = (db.users || []).findIndex((u) => u.id === user.id);
      if (idx < 0) {
        return res.status(404).json({ success: false, error: 'Pengguna tidak ditemukan.' });
      }
      db.users[idx] = {
        ...db.users[idx],
        salt: newSalt,
        passwordHash: newHash,
        failedLoginCount: 0,
        lockoutUntil: null,
        tokenVersion: (typeof db.users[idx].tokenVersion === 'number' ? db.users[idx].tokenVersion : 1) + 1
      };
      saveDb(db);
      updatedUser = db.users[idx];
    } else {
      // Simpan kata sandi baru dan cabut token lama (tokenVersion + 1)
      updatedUser = await getPrisma().user.update({
        where: { id: user.id },
        data: {
          salt: newSalt,
          passwordHash: newHash,
          mustChangePassword: false, // Hilangkan kewajiban ganti password
          failedLoginCount: 0,
          lockoutUntil: null,
          tokenVersion: { increment: 1 } // Matikan semua sesi login lama di perangkat lain
        }
      });
    }

    const newToken = createToken(updatedUser as any);

    recordAuditLogDb(
      user.id,
      user.name,
      user.role,
      'Ubah Kata Sandi',
      'Autentikasi',
      `Pengguna ${user.name} memperbarui kata sandi akun dinas.`,
      req.ip || '127.0.0.1'
    );

    return res.json({ success: true, message: 'Kata sandi berhasil diperbarui.', token: newToken });
  } catch (error: any) {
    console.warn('⚠️ [AUTH-CHANGE-PASSWORD-ERROR]:', sanitizeDiagnosticMessage(error?.message || String(error)));
    return res.status(500).json({ success: false, error: 'Gagal memperbarui kata sandi.' });
  }
});

export default router;
