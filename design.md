# UI/UX Design Guidelines — Shift & Video Data Tracker

## 1. Prinsip Desain
- **Mobile-First & One-Handed:** Aplikasi utama digunakan di HP saat jeda *take* video. Semua tombol aksi utama dan input harus mudah dijangkau ibu jari (tinggi minimal `44px`–`48px`).
- **App-Like Container:** Di layar laptop/desktop, bungkus konten utama dengan `max-w-md mx-auto min-h-screen` agar proporsi tetap rapi seperti aplikasi mobile.
- **Zero Friction:** Minimalkan jumlah klik. Form input *take* harus langsung terlihat di halaman utama tanpa perlu buka *modal/popup* baru.

---

## 2. Tema & Palet Warna (Dark Mode Default)
Menggunakan *Dark Mode* agar nyaman di mata saat shift kerja panjang (3–6+ jam) dan membuat indikator progres serta peringatan SOP terlihat sangat kontras.

- **Background Utama:** `bg-zinc-950` (`#09090b`)
- **Card / Surface:** `bg-zinc-900` (`#18181b`) dengan border tipis `border-zinc-800`
- **Teks Utama:** `text-zinc-50`
- **Teks Sekunder / Label:** `text-zinc-400`
- **Primary Action (Tombol Simpan / Mulai):** `bg-blue-600 hover:bg-blue-500 text-white`
- **Success / Target Tercapai:** `text-emerald-400` / `bg-emerald-500`
- **Warning / Pelanggaran SOP (< 1 mnt atau > 15 mnt):** `text-rose-400` / `bg-rose-500/10 border-rose-500/50`

---

## 3. Tipografi & Angka
- **Font:** `Inter` atau `Geist Sans` (bawaan Next.js).
- **Angka Durasi & Timer:** Wajib gunakan `tabular-nums` (atau font monospace) agar angka tidak bergeser saat berubah secara *real-time*.
- **Hierarki:**
  - Total Durasi Terkumpul: Besar & tebal (`text-3xl font-bold`).
  - Label Form & Meta: Kecil & jelas (`text-xs uppercase tracking-wider text-zinc-400`).

---

## 4. Komponen & Tata Letak Halaman

### A. Halaman Utama (`/`)
Urutan dari atas ke bawah:
1. **Header Ringkas:** Tanggal hari ini + info shift aktif (misal: `Shift 6 Jam • Target 180 mnt`) + tombol kecil untuk ubah/buat shift.
2. **Card Progress Bar:**
   - Menampilkan `Total Terkumpul / Target` (contoh: `45m 20s / 180m`).
   - *Progress bar* visual (berubah menjadi hijau emerald saat mencapai 100%).
   - Info ringkas di bawah bar: **Sisa Target** dan **Total Take**.
3. **Card Quick Input:**
   - Input **Nama Task** (teks penuh).
   - Input **Menit** dan **Detik** berdampingan (`grid-cols-2`, gunakan `inputMode="numeric"` agar langsung muncul *numpad* di HP).
   - Pesan error merah langsung muncul di bawah input jika total durasi `< 60 detik` atau `> 900 detik`.
   - Tombol **+ Tambah Take** lebar penuh (`w-full`).
4. **Daftar Log Take (Shift Aktif):**
   - Urutan terbaru di paling atas.
   - Tiap baris menampilkan: Nama Task, Durasi (`mm:ss`), jam pencatatan, serta ikon tombol **Edit** dan **Hapus**.

### B. Halaman History (`/history`)
- Daftar kartu per tanggal (terbaru di atas).
- Tiap kartu menampilkan: Tanggal, Badge Status (`Tercapai` hijau / `Belum` kuning-abu), Total Durasi vs Target, dan Jumlah Take.
- Kartu bisa diklik (*accordion / expandable*) untuk melihat daftar rincian *task* dan durasi masing-masing *take* pada tanggal tersebut.

### C. Navigasi Bawah (Bottom Navigation)
- Posisi `fixed bottom-0` di dalam container `max-w-md`.
- Berisi 2 menu utama dengan ikon `lucide-react`: **Tracker** (`/`) dan **History** (`/history`).
- Tambahkan `pb-24` pada konten utama agar elemen paling bawah tidak tertutup navigasi.