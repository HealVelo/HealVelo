import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardCheck,
  ClipboardList,
  HeartPulse,
  LockKeyhole,
  ScanLine,
  Sparkles,
  Stethoscope,
  UserRoundCheck,
} from 'lucide-react';

const features = [
  {
    icon: ClipboardCheck,
    number: '01',
    title: 'Asesmen lebih terstruktur',
    description:
      'Catat anamnesis, pemeriksaan fisik, pengukuran, dan special test dalam satu alur pemeriksaan.',
  },
  {
    icon: ScanLine,
    number: '02',
    title: 'Rekomendasi special test',
    description:
      'Dapatkan saran tes yang relevan dengan regio dan temuan yang dimasukkan sebagai bahan pemeriksaan.',
  },
  {
    icon: ClipboardList,
    number: '03',
    title: 'Ringkasan klinis berbantuan AI',
    description:
      'Ubah data asesmen menjadi ringkasan temuan yang lebih mudah ditinjau dan didokumentasikan.',
  },
];

const steps = [
  {
    number: '1',
    title: 'Pilih pasien dan regio',
    description: 'Mulai pemeriksaan dari data pasien dan area tubuh yang akan dinilai.',
  },
  {
    number: '2',
    title: 'Lengkapi temuan klinis',
    description: 'Masukkan keluhan, pemeriksaan, pengukuran, serta hasil tes sesuai kebutuhan.',
  },
  {
    number: '3',
    title: 'Tinjau ringkasan',
    description: 'Gunakan analisis sebagai pendukung dokumentasi dan validasi klinis Anda.',
  },
];

function BrandMark({ light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-900/10">
        <Activity size={22} strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-950'}`}>
        Easy<span className={light ? 'text-cyan-300' : 'text-blue-600'}>Fisio</span>
      </span>
    </span>
  );
}

function ClinicalPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[570px] pb-8 sm:pb-10">
      <div className="absolute -right-3 top-8 h-24 w-24 rounded-full border border-cyan-300/30 sm:-right-6 sm:h-32 sm:w-32" />
      <div className="absolute -bottom-1 left-4 h-20 w-20 rounded-full border border-blue-300/40 sm:left-0 sm:h-28 sm:w-28" />

      <div className="relative overflow-hidden rounded-[28px] bg-slate-950 p-5 text-white shadow-2xl shadow-slate-900/20 sm:p-7">
        <div className="absolute inset-y-0 right-0 w-[48%] bg-slate-900" />
        <div className="relative flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
              <Stethoscope size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold">Ringkasan asesmen</p>
              <p className="text-[11px] text-slate-400">Pratinjau dokumentasi klinis</p>
            </div>
          </div>
          <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-200">
            Berbantuan AI
          </span>
        </div>

        <div className="relative grid min-h-[320px] grid-cols-[1fr_0.92fr] gap-2 pt-5 sm:min-h-[365px] sm:gap-4 sm:pt-7">
          <div className="flex flex-col justify-between py-1">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">Regio pemeriksaan</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Cervical</h2>
              <p className="mt-2 max-w-[210px] text-xs leading-5 text-slate-400 sm:text-sm">
                Temuan dirangkum dari data yang dicatat pemeriksa.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-200">Gerak leher</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[68%] rounded-full bg-cyan-300" />
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/20 text-blue-200">
                  <HeartPulse size={15} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-semibold text-slate-200">Temuan tersusun</span>
                <Check size={14} className="ml-auto text-cyan-300" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
            <div className="absolute inset-0" aria-hidden="true">
              <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/10" />
              <div className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/10" />
              <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/10" />
            </div>
            <svg className="relative h-[230px] w-full max-w-[230px] sm:h-[280px]" viewBox="0 0 240 300" fill="none" role="img" aria-label="Ilustrasi anatomi leher dan bahu">
              <path d="M102 36c0-16 8-25 18-25s18 9 18 25v17c0 12 11 20 25 25l28 11c12 5 19 16 19 29v22c0 7-6 12-12 12h-17v99c0 10-8 18-18 18H77c-10 0-18-8-18-18v-99H42c-7 0-12-5-12-12v-22c0-13 7-24 19-29l28-11c14-5 25-13 25-25V36Z" stroke="#5EEAD4" strokeOpacity=".72" strokeWidth="2.4" />
              <path d="M102 53c11 9 25 9 36 0M91 89c18 10 40 10 58 0M81 109c25 11 53 11 78 0M73 134c30 9 64 9 94 0M78 159c26 8 58 8 84 0M78 184c26 8 58 8 84 0M78 209c26 8 58 8 84 0" stroke="#93C5FD" strokeOpacity=".62" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M120 55v177M90 95l-20 42m80-42 20 42" stroke="#38BDF8" strokeOpacity=".62" strokeWidth="2" strokeLinecap="round" />
              <circle cx="120" cy="69" r="6" fill="#F8FAFC" stroke="#22D3EE" strokeWidth="3" />
              <circle cx="78" cy="116" r="5" fill="#F8FAFC" stroke="#60A5FA" strokeWidth="3" />
              <circle cx="162" cy="116" r="5" fill="#F8FAFC" stroke="#60A5FA" strokeWidth="3" />
              <path d="M127 69h43m-92 47H38m129 0h34" stroke="#67E8F9" strokeOpacity=".7" strokeWidth="1.4" strokeDasharray="3 4" />
              <circle cx="174" cy="69" r="3" fill="#67E8F9" />
              <circle cx="35" cy="116" r="3" fill="#93C5FD" />
              <circle cx="204" cy="116" r="3" fill="#93C5FD" />
            </svg>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-2 text-[9px] text-slate-300 sm:text-[10px]">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Titik temuan</span>
              <span>Ilustrasi klinis</span>
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-2 border-t border-white/10 pt-4 text-[10px] leading-4 text-slate-400 sm:text-[11px]">
          <LockKeyhole size={13} className="shrink-0 text-cyan-300" aria-hidden="true" />
          Analisis membantu dokumentasi; keputusan klinis tetap pada fisioterapis.
        </div>
      </div>

      <div className="absolute -bottom-1 -left-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-slate-900/10 sm:-left-8 sm:p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Sparkles size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold text-slate-900">Alur lebih terarah</p>
          <p className="mt-0.5 text-[10px] text-slate-500">Dari asesmen ke ringkasan</p>
        </div>
      </div>
    </div>
  );
}

export default function Welcome() {
  return (
    <div className="min-h-screen overflow-hidden bg-white font-sans text-slate-900">
      <Head>
        <title>Asesmen Fisioterapi Berbantuan AI</title>
        <meta name="description" content="Platform dokumentasi asesmen fisioterapi dengan rekomendasi special test dan ringkasan klinis berbantuan AI." />
      </Head>

      <header className="relative z-20 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <a href="#beranda" aria-label="EasyFisio, ke beranda"><BrandMark /></a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Navigasi utama">
            <a href="#fitur" className="text-sm font-semibold text-slate-600 transition-colors hover:text-blue-700">Fitur</a>
            <a href="#cara-kerja" className="text-sm font-semibold text-slate-600 transition-colors hover:text-blue-700">Cara kerja</a>
            <a href="#pendekatan-ai" className="text-sm font-semibold text-slate-600 transition-colors hover:text-blue-700">AI klinis</a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link href="/login" className="rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100 sm:px-4">Masuk</Link>
            <Link href="/register" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm shadow-blue-900/15 transition-colors hover:bg-blue-700 sm:px-4">
              <span className="hidden sm:inline">Buat akun</span><span className="sm:hidden">Daftar</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section id="beranda" className="relative border-b border-slate-200 bg-[#f5f9ff]">
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[34%] border-l border-blue-100 bg-[#edf5ff] xl:block" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-8 lg:px-10 lg:py-24">
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-800 shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white"><Activity size={12} aria-hidden="true" /></span>
                Platform asesmen fisioterapi modern
              </div>
              <h1 className="max-w-[650px] text-[2.75rem] font-extrabold leading-[1.06] tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-[4.35rem]">
                Pemeriksaan lebih terarah. <span className="text-blue-700">Dokumentasi lebih bermakna.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                EasyFisio membantu fisioterapis menyusun asesmen muskuloskeletal, memilih pemeriksaan yang relevan, dan merangkum temuan klinis dengan bantuan AI.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/login" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/15 transition-all hover:-translate-y-0.5 hover:bg-blue-700">
                  Masuk ke EasyFisio <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a href="#fitur" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700">
                  Kenali fiturnya <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-2"><Check size={15} className="text-emerald-600" aria-hidden="true" /> Alur asesmen terstruktur</span>
                <span className="flex items-center gap-2"><Check size={15} className="text-emerald-600" aria-hidden="true" /> Ditinjau oleh tenaga klinis</span>
              </div>
            </div>

            <div className="relative lg:pl-5">
              <ClinicalPreview />
            </div>
          </div>
          <div className="relative mx-auto flex max-w-7xl items-center justify-between border-t border-slate-200 px-5 py-4 text-xs text-slate-500 sm:px-8 lg:px-10">
            <span>Dirancang untuk mendukung alur kerja fisioterapi.</span>
            <a href="#fitur" className="hidden items-center gap-1 font-semibold text-blue-700 sm:flex">Jelajahi EasyFisio <ArrowDown size={14} aria-hidden="true" /></a>
          </div>
        </section>

        <section id="fitur" className="scroll-mt-8 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-700">Satu alur klinis</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Dari pemeriksaan sampai ringkasan, lebih terhubung.</h2>
              <p className="mt-4 text-base leading-7 text-slate-600">Fokus pada pasien dan temuan klinis. EasyFisio membantu merapikan langkah dokumentasi di belakangnya.</p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {features.map(({ icon: Icon, number, title, description }) => (
                <article key={number} className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/[0.05] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-600 group-hover:text-white"><Icon size={21} strokeWidth={1.9} aria-hidden="true" /></span>
                    <span className="text-xs font-bold tracking-[0.16em] text-slate-300">{number}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold tracking-tight text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="scroll-mt-8 border-y border-slate-200 bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-20 lg:px-10">
            <div className="max-w-lg">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-700">Cara kerja</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Sederhana untuk digunakan. Tetap di bawah kendali Anda.</h2>
              <p className="mt-4 text-base leading-7 text-slate-600">Setiap saran bertolak dari informasi pemeriksaan yang Anda masukkan. Anda tetap menilai, mengoreksi, dan menentukan tindak lanjut klinis.</p>
              <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-900">Mulai pemeriksaan <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>

            <div className="space-y-3">
              {steps.map((step, index) => (
                <div key={step.number} className="relative flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:gap-5 sm:p-6">
                  <div className="flex flex-col items-center">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-sm font-extrabold text-blue-700">{step.number}</span>
                    {index < steps.length - 1 && <span className="mt-2 h-full w-px bg-slate-200" />}
                  </div>
                  <div className="pb-1">
                    <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-600">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pendekatan-ai" className="scroll-mt-8 bg-white py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-20 lg:px-10">
            <div className="relative overflow-hidden rounded-[28px] bg-blue-700 p-7 text-white sm:p-10">
              <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full border border-white/15" />
              <div className="absolute -right-1 top-0 h-36 w-36 rounded-full border border-white/10" />
              <div className="relative">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10"><Sparkles size={23} aria-hidden="true" /></span>
                <p className="mt-7 text-xs font-extrabold uppercase tracking-[0.2em] text-blue-100">AI sebagai pendamping</p>
                <h2 className="mt-3 max-w-lg text-3xl font-extrabold tracking-tight sm:text-4xl">Teknologi membantu merangkum. Keahlian klinis tetap memimpin.</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-blue-50/90 sm:text-base">EasyFisio menyusun saran dan ringkasan dari data asesmen yang dicatat. Hasilnya menjadi bahan tinjauan, bukan pengganti pemeriksaan atau keputusan fisioterapis.</p>
                <div className="mt-7 flex flex-wrap gap-2">
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">Berbasis data asesmen</span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">Dapat ditinjau klinisi</span>
                </div>
              </div>
            </div>

            <div className="max-w-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-800"><UserRoundCheck size={22} aria-hidden="true" /></div>
              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Dibuat untuk alur kerja fisioterapi.</h2>
              <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">Kelola pasien, lakukan asesmen muskuloskeletal per regio, tinjau perkembangan, dan simpan dokumentasi klinis dalam satu ruang kerja.</p>
              <ul className="mt-6 space-y-3">
                {[
                  'Data pasien dan pemeriksaan dalam satu tempat',
                  'Katalog special test yang mendukung skrining',
                  'Ringkasan klinis untuk ditinjau sebelum tindak lanjut',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-slate-700"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><Check size={13} strokeWidth={2.7} aria-hidden="true" /></span>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[28px] border border-slate-800 bg-slate-950 p-7 text-white sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-12">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-300">Mulai di EasyFisio</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Siap menyusun asesmen yang lebih terarah?</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">Masuk untuk melanjutkan ke ruang kerja fisioterapi Anda.</p>
            </div>
            <Link href="/login" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-50">Masuk ke akun <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <BrandMark />
          <p className="text-xs leading-5 text-slate-500">© {new Date().getFullYear()} EasyFisio. Mendukung dokumentasi fisioterapi yang terarah.</p>
          <Link href="/login" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-700">Masuk <ArrowRight size={13} aria-hidden="true" /></Link>
        </div>
      </footer>
    </div>
  );
}
