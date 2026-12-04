# HealVelo PhysioKit & Clinical EHR

Platform rekam medis elektronik fisioterapi muskuloskeletal dan pendukung keputusan klinis berbasis standar **ICF (International Classification of Functioning, Disability and Health)** dan form **Kepaniteraan Klinis II S1 Fisioterapi**.

![PHP](https://img.shields.io/badge/PHP-8.2%2B-777BB4?style=flat-square&logo=php&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Inertia.js](https://img.shields.io/badge/Inertia.js-3-9553E9?style=flat-square&logo=inertia&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38B2AC)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-316192?style=flat-square&logo=postgresql&logoColor=white)

---

## Arsitektur Alur Klinis

```mermaid
flowchart LR
    A["Registrasi & Pasien"] --> B["Pilih 7 Regio"]
    B --> C["Tahap 1: Subjektif & Gejala Kunci"]
    C --> D["Tahap 2: Objektif & Gerakan Dasar"]
    D --> E["Tahap 3: Pengukuran (NRS, MMT, LGS, Sensibilitas)"]
    E --> F["Tahap 4: 129 Special Tests (PostgreSQL)"]
    F --> G["Laporan Status Klinik ICF & FITT"]
    G --> H["Progress Tracking (T1 - Tn)"]
```

---

## Modul Utama

| Modul | Deskripsi | Highlight Implementasi |
| :--- | :--- | :--- |
| **Dashboard Overview** | Ringkasan operasional per akun praktisi | KPI real-time berbasis hak akses pengguna, grafik aktivitas 7 hari, distribusi kasus per regio, dan akses cepat pasien terbaru. |
| **Patients Directory & EHR** | Manajemen data pasien dan rekam medis | Generator No. RM berurutan, pencarian & paginasi adaptif, penyimpanan berkas penunjang privat (`local` disk), serta pembatasan akses per akun/pembimbing. |
| **PhysioKit Assessment (4 Tahap)** | Formulir pemeriksaan muskuloskeletal terstandar | 7 regio anatomis (*Cervical, Shoulder, Elbow, Wrist & Hand, Hip, Knee, Ankle & Foot*), gerak dasar/MMT/LGS dinamis per regio, End Feel 4 opsi, perkusi wajib, *auto-save draft* per user, dan audit kelengkapan form. |
| **Special Tests Engine** | Rekomendasi uji spesifik otomatis dari isian klinis | Katalog **129 master tes** tersimpan di tabel PostgreSQL `special_tests`, pencocokan keluhan sadar-penyangkalan (*negation-aware*), pemicu gejala terstruktur, dan ringkasan hasil Positif (+). |
| **ICF Treatment Plan** | Lembar status klinik siap cetak (*print-ready*) | Pemetaan 5 pilar ICF, dosis intervensi FITT, catatan terapis, kop dokumen dinamis per akun (UMS, Polos, atau Kustom), serta manajemen penandatangan pembimbing & praktikan. |
| **Progress Tracking** | Pemantauan evaluasi berkala pasien (`T1..Tn`) | Grafik tren interaktif skala nyeri **NRS** & opsional **GMFM (%)**, matriks komparasi antar sesi, dan pencatatan skala Ashworth. |
| **Account, Profile & Devices** | Pengaturan kredensial, sesi, dan kuota perangkat | Profile ringkas 3 tab selaras dengan Register, validasi real-time bertanda `*`, pembatasan perangkat aktif (`DeviceSecurity`), serta kontrol sesi login per perangkat. |

---

## Keamanan & Integritas Data

- **Tenant & Role Scoping:** Data pasien, asesmen, laporan ICF, evaluasi progres, serta statistik dashboard diisolasi menggunakan `Patient::accessibleBy()` (`mahasiswa` hanya mengakses pasien miliknya; `supervisor` mengakses pasien pribadi beserta mahasiswa bimbingannya).
- **Proteksi Data Sensitif (NIP/NIK/NIM):** Nomor induk disensor dari payload publik (`/register`), props global Inertia, maupun daftar praktisi lain di laporan; tampilan di Profile memakai masking default dengan tombol lihat dan mewajibkan konfirmasi kata sandi saat ini untuk perubahan.
- **Autentikasi & Kebijakan Sandi:** Endpoint `/login` dan `/register` dilindungi *rate limiting* (`throttle:10,1`), validasi ketat format input, dan kebijakan kata sandi kuat (minimal 8 karakter dengan huruf besar, huruf kecil, dan angka) baik saat registrasi maupun pembaruan sandi.
- **Device Security & Session Management:** Middleware `DeviceSecurity` membatasi kuota perangkat terdaftar (`DEVICE_LIMIT`) dan sesi bersamaan (`CONCURRENT_SESSION_LIMIT`), disertai pengelolaan sesi aktif serta halaman kelola perangkat `/pengaturan/perangkat`.
- **Atomic File Storage:** Lampiran medis pasien, TTD, logo klinik, STR, dan KTM disimpan di disk privat (`local`) dan disajikan lewat endpoint terotorisasi; pembaruan berkas menghapus file lama hanya setelah transaksi database berhasil.

---

## Teknologi

| Lapisan | Teknologi |
| :--- | :--- |
| **Backend** | PHP 8.2+, Laravel 12, PostgreSQL |
| **Frontend** | React 19, Inertia.js 3, Tailwind CSS 4, Vite 7 |
| **UI & Visualisasi** | Lucide React (`lucide-react`), Recharts (`recharts`), Single-field `SearchableSelect` |
| **Pengujian** | PHPUnit 11 (`DatabaseTransactions`) |

---

## Struktur Direktori

```text
app/
  Http/
    Controllers/       AuthController, ProfileController, SettingsController, DeviceController
    Middleware/        DeviceSecurity, HandleInertiaRequests
    Requests/          StoreAssessmentRequest, StorePatientRequest, UpdateProfileRequest
  Models/              User, Patient, PhysioAssessment, IcfReport, ProgressEvaluation, SpecialTest, Profile, UserSetting
config/
  device.php           Konfigurasi batas perangkat, sesi bersamaan, dan timeout sesi
  physio_tests.php     Referensi 7 regio muskuloskeletal
database/
  migrations/          Skema users, patients, assessments, icf_reports, profiles, user_devices, special_tests
  seeders/             DatabaseSeeder, SpecialTestSeeder (129 data master Special Tests)
resources/
  js/
    Components/        Navbar, FormInput, Button, SearchableSelect, PhysioKit/*, Profile/*
    Layouts/           AppLayout
    Pages/             Auth/*, Dashboard, Patients/*, PhysioKit/*, ProgressTracking/*, Profile, Settings
    utils/             validation.js (validasi klien real-time)
  views/               app.blade.php, devices/index.blade.php, errors/device-limit.blade.php
routes/
  web.php              Routing autentikasi, klinis, pengaturan, dan manajemen perangkat
tests/
  Feature/             ExampleTest.php (auth, tenant isolation, 129 special tests, privasi NIP/NIK)
```

---

## Instalasi & Menjalankan Lokal

### 1. Prasyarat
- PHP >= 8.2 dengan ekstensi `pdo_pgsql` aktif
- Composer & Node.js (>= 20)
- PostgreSQL aktif

### 2. Setup Proyek

```bash
git clone https://github.com/HealVelo/HealVelo.git
cd HealVelo

composer install
npm install
```

Salin file konfigurasi `.env` dan buat application key:

```bash
cp .env.example .env
php artisan key:generate
```

Sesuaikan koneksi PostgreSQL, sesi database, dan batasan perangkat di `.env`:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=healvelo_db
DB_USERNAME=postgres
DB_PASSWORD=

SESSION_DRIVER=database
FILESYSTEM_DISK=local

DEVICE_LIMIT=2
CONCURRENT_SESSION_LIMIT=1
DEVICE_SESSION_TIMEOUT=120
```

### 3. Migrasi Database & Seeding Katalog Special Tests

```bash
php artisan migrate
php artisan db:seed --class=SpecialTestSeeder
php artisan storage:link
```

Untuk lingkungan pengembangan yang membutuhkan data contoh awal lengkap (hanya berjalan non-production):

```bash
php artisan db:seed
```

### 4. Jalankan Development Server atau Build Produksi

```bash
# Mode pengembangan (menjalankan Laravel server, queue, log, dan Vite secara bersamaan)
composer dev
```

Atau jalankan terpisah / build produksi:

```bash
php artisan serve
npm run dev      # pengembangan
npm run build    # kompilasi produksi
```

### 5. Chatbot RAG (Python)

Layanan Python untuk chatbot EasyFisio, pemrosesan dokumen, embedding E5 multilingual, pencarian pgvector, serta dashboard RAG supervisor dijelaskan di [python/README.md](python/README.md). Layanan ini dijalankan sebagai service terpisah dan berkomunikasi dengan Laravel melalui private network dan token server.

---

## Pengujian

Pastikan konfigurasi database uji siap pada environment lokal/PostgreSQL sebelum menjalankan suite PHPUnit dan build aset:

```bash
php artisan test
npm run build
```
