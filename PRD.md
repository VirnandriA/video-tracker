# Product Requirement Document (PRD) — v1.0
**Nama Proyek:** Shift & Video Data Tracker  
**Platform:** Web App (Mobile-First PWA)  
**Target Pengguna:** Personal (Single-user, tanpa login untuk MVP)  
**Status:** Final MVP  

---

## 1. Latar Belakang & Tujuan
Membangun aplikasi web pencatat (*tracker*) yang cepat, ringan, dan akurat untuk memantau progres pengambilan data video harian sesuai SOP. Aplikasi ini menghitung akumulasi durasi video secara *real-time* terhadap target shift serta menyimpan riwayat (*history*) pekerjaan dan daftar *task* di *cloud* agar dapat diakses lintas perangkat (HP dan laptop).

---

## 2. Aturan Bisnis & SOP (Business Rules)
1. **Rasio Target Video:**  
   Setiap 2 jam kerja harus menghasilkan 1 jam video.  
   - **Rumus:** `Target Video (menit) = Durasi Shift (jam) × 30`  
   - **Contoh:** Shift 6 jam = target 180 menit (3 jam video).
2. **Validasi Durasi per Take:**  
   - Minimal: **1 menit (60 detik)**  
   - Maksimal: **15 menit (900 detik)**  
   - Input di luar rentang ini harus memunculkan peringatan SOP sebelum disimpan.
3. **Presisi Penyimpanan Waktu:**  
   Durasi dicatat dalam format menit dan detik, namun disimpan di database sebagai total detik (`duration_seconds`) untuk menjaga akurasi perhitungan.

---

## 3. Ruang Lingkup Fitur (MVP)

### 3.1. Shift Setup
- Membuat atau memilih shift aktif berdasarkan tanggal (default: hari ini).
- Input durasi kerja (contoh: 4 jam, 6 jam, 8 jam, atau custom).
- Sistem otomatis menghitung dan menampilkan target durasi video.

### 3.2. Live Dashboard (Shift Aktif)
- Menampilkan total durasi video yang sudah terkumpul pada shift aktif.
- Menampilkan sisa waktu menuju target.
- Visualisasi *progress bar* (persentase capaian target).
- Menampilkan total jumlah *take* pada shift berjalan.

### 3.3. Quick Input (Catat Take Video)
- Form ringkas dengan input:
  - **Nama Task** (teks)
  - **Durasi** (input Menit & Detik)
- Validasi otomatis sesuai SOP (1–15 menit).
- Begitu disubmit, total durasi dan *progress bar* langsung ter-update secara *real-time*.

### 3.4. Log Shift Aktif
- Menampilkan daftar seluruh *take* yang sudah dicatat pada shift berjalan (urutan terbaru di atas).
- Fitur **Edit** untuk memperbaiki salah input nama *task* atau durasi.
- Fitur **Hapus** untuk menghapus *take* yang batal/tidak valid.

### 3.5. Halaman History & Rekap (`/history`)
- Navigasi bawah (*bottom navigation*) untuk berpindah antara Dashboard dan History di layar HP.
- Daftar riwayat shift yang dikelompokkan berdasarkan tanggal.
- Ringkasan per tanggal: Total Durasi Video vs Target, Status (Tercapai / Belum Tercapai), dan Jumlah *Take*.
- Detail *expandable* atau halaman detail untuk melihat daftar *task* apa saja yang dikerjakan pada tanggal tersebut.

---

## 4. Arsitektur Data (Database Schema - Supabase / PostgreSQL)
*Catatan: RLS (Row Level Security) dinonaktifkan untuk tahap MVP personal tanpa autentikasi.*

### Tabel `shifts`
- `id` (UUID, Primary Key)
- `shift_date` (DATE, default: `CURRENT_DATE`)
- `work_hours` (NUMERIC(4,2), durasi kerja dalam jam)
- `target_minutes` (NUMERIC(6,2), generated: `work_hours * 30`)
- `created_at` (TIMESTAMPTZ)

### Tabel `video_takes`
- `id` (UUID, Primary Key)
- `shift_id` (UUID, Foreign Key -> `shifts.id`, ON DELETE CASCADE)
- `task_name` (TEXT)
- `duration_seconds` (INTEGER, CHECK `>= 60 AND <= 900`)
- `created_at` (TIMESTAMPTZ)

---

## 5. Kebutuhan Non-Fungsional & Tech Stack
- **Mobile-First UX:** Dirancang agar nyaman dioperasikan dengan satu tangan di HP; proses input 1 *take* maksimal memakan waktu < 5 detik.
- **Cloud Sync:** Data tersimpan di Supabase sehingga aman dari *clear cache* dan sinkron otomatis antara HP dan laptop.
- **PWA Ready:** Mendukung fitur *Add to Home Screen* di Android/iOS (`manifest.json`).
- **Tech Stack:**
  - **Frontend:** Next.js (App Router, TypeScript) + Tailwind CSS + `lucide-react`
  - **Database & BaaS:** Supabase (`@supabase/supabase-js`)
  - **Hosting:** Vercel

---

## 6. Rencana Pengembangan Lanjutan (Post-MVP / Opsional)
- Autentikasi / Login (Supabase Auth) atau layar PIN sederhana.
- Status kualitas per *take* (misal: Lolos SOP / Perlu Retake) dan catatan tambahan.
- Fitur Export History ke CSV / Excel untuk keperluan laporan.