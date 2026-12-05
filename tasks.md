# Development Checklist — Shift & Video Data Tracker

> **Aturan Eksekusi untuk AI (Antigravity):**  
> Kerjakan satu Phase saja setiap kali diminta. Pastikan tidak ada error TypeScript/build sebelum mencentang `[x]` tugas yang selesai. Selalu rujuk `PRD.md` dan `DESIGN.md`.

---

## Phase 1: Project Setup & Koneksi Supabase
- [x] Inisialisasi project Next.js (App Router, TypeScript, Tailwind CSS).
- [x] Install dependencies: `@supabase/supabase-js` dan `lucide-react`.
- [x] Buat file `.env.local` dengan placeholder `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- [x] Buat helper client Supabase di `lib/supabase.ts`.
- [x] Buat tipe data TypeScript (`Shift`, `VideoTake`) di `types/database.ts` sesuai skema tabel di `PRD.md`.
- [x] Setup layout dasar (`app/layout.tsx`) dengan tema Dark Mode (`bg-zinc-950 text-zinc-50`) dan container `max-w-md mx-auto`.

## Phase 2: Shift Setup & Quick Input (Core CRUD)
- [x] Buat logika fetch shift aktif hari ini dari tabel `shifts`.
- [x] Buat komponen **Shift Setup** (jika belum ada shift hari ini, atau ingin ubah durasi shift: preset tombol cepat `4 Jam`, `6 Jam`, `8 Jam`, plus input custom).
- [x] Buat komponen **Quick Input Form** (Nama Task, Menit, Detik dengan `inputMode="numeric"`).
- [x] Terapkan validasi SOP ketat sebelum submit: durasi harus antara `60` sampai `900` detik (1–15 menit). Tampilkan pesan error yang jelas jika melanggar.
- [x] Sambungkan form submit agar menyimpan data ke tabel `video_takes` di Supabase.

## Phase 3: Live Dashboard & Kelola Log Take
- [x] Buat komponen **Progress Card** yang menghitung real-time: total durasi (`mm:ss`), persentase progress bar, sisa waktu menuju target, dan jumlah take.
- [x] Buat komponen **Active Take List** di bawah form input (urutan terbaru di atas).
- [x] Tambahkan fitur **Hapus Take** (dengan konfirmasi singkat) yang langsung menghapus data di Supabase dan memperbarui progress bar.
- [x] Tambahkan fitur **Edit Take** (inline atau modal ringkas) untuk mengubah nama task/durasi dengan validasi SOP yang sama.

## Phase 4: Halaman History & Bottom Navigation
- [x] Buat komponen **Bottom Navigation** (`Tracker` & `History`) yang fixed di bawah layar.
- [x] Buat halaman `/history` yang mengambil seluruh data `shifts` beserta relasi `video_takes` dari Supabase.
- [x] Tampilkan ringkasan per tanggal (Total Durasi vs Target, Badge Status Tercapai/Belum, Jumlah Take).
- [x] Buat fitur *expand/collapse* pada tiap kartu tanggal untuk melihat rincian daftar task dan durasinya.

## Phase 5: Polish UI & Setup PWA
- [x] Tambahkan *loading state* (skeleton/spinner) saat fetch dan simpan data agar UX terasa responsif.
- [x] Tambahkan file `public/manifest.json` dan metadata PWA di `app/layout.tsx` agar bisa di-install (*Add to Home Screen*) di Android/iOS.
- [x] Jalankan `npm run build` untuk memastikan tidak ada error build sebelum deploy ke Vercel.