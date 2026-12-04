import { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { AlertCircle, Bot, Check, FileText, Save, Tags } from 'lucide-react';

const INITIAL = {
  enabled: true,
  tone: 'formal',
  warmth: 'warm',
  enthusiasm: 'balanced',
  emoji_frequency: 'rare',
  layout: 'structured',
  headings_lists: 'balanced',
  custom_instructions: '',
  abbreviations: '',
};

const CHOICES = {
  tone: [['formal', 'Formal'], ['friendly', 'Ramah'], ['casual', 'Santai']],
  warmth: [['neutral', 'Netral'], ['warm', 'Lebih hangat'], ['very_warm', 'Sangat suportif']],
  enthusiasm: [['calm', 'Tenang'], ['balanced', 'Seimbang'], ['enthusiastic', 'Lebih antusias']],
  emoji_frequency: [['never', 'Tidak pernah'], ['rare', 'Jarang'], ['often', 'Lebih sering']],
  layout: [['concise', 'Ringkas'], ['structured', 'Terstruktur'], ['conversational', 'Percakapan alami']],
  headings_lists: [['minimal', 'Minimal'], ['balanced', 'Seimbang'], ['frequent', 'Lebih banyak']],
};

function SelectSetting({ label, value, options, onChange, disabled }) {
  return (
    <label className="flex flex-col gap-2 border-b border-slate-100 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:text-slate-400 sm:w-56">
        {options.map(([option, name]) => <option key={option} value={option}>{name}</option>)}
      </select>
    </label>
  );
}

function FieldError({ children }) {
  return children ? <p role="alert" className="mt-1.5 text-xs text-rose-700">{children}</p> : null;
}

export default function RagPersonalization({ settings = INITIAL, serviceConfigured = false, serviceAvailable = false, serviceError = null }) {
  const { data, setData, put, processing, errors } = useForm({ ...INITIAL, ...settings });
  const [saved, setSaved] = useState(false);
  const customEnabled = data.enabled;

  const submit = (event) => {
    event.preventDefault();
    setSaved(false);
    put('/supervisor/rag/personalization', { preserveScroll: true, onSuccess: () => setSaved(true) });
  };

  return (
    <AppLayout title="Personalisasi Chatbot">
      <form onSubmit={submit} className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-teal-700"><Bot size={15} aria-hidden="true" /> Berlaku untuk seluruh pengguna chatbot</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Personalisasi Chatbot</h1>
            <p className="mt-1 text-sm text-slate-600">Atur gaya, nada, dan instruksi yang dipakai EasyFisio AI Assistant saat menjawab.</p>
          </div>
          <button type="submit" disabled={!serviceAvailable || processing} className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300">
            {saved ? <Check size={17} aria-hidden="true" /> : <Save size={17} aria-hidden="true" />}
            {processing ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan'}
          </button>
        </header>

        {!serviceConfigured || !serviceAvailable ? (
          <div role="alert" className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{!serviceConfigured ? 'Konfigurasikan RAG_SERVICE_URL dan RAG_SERVICE_TOKEN agar pengaturan dapat disimpan.' : serviceError || 'Layanan Python RAG belum dapat dihubungi.'}</p>
          </div>
        ) : null}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-950">Aktifkan personalisasi</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Jika dimatikan, chatbot memakai perilaku bawaan tanpa pilihan gaya, instruksi khusus, dan singkatan di bawah.</p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-3">
            <input type="checkbox" checked={Boolean(data.enabled)} onChange={(event) => setData('enabled', event.target.checked)} className="peer sr-only" />
            <span className="relative h-7 w-12 rounded-full bg-slate-300 transition peer-checked:bg-teal-700 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-700" />
            <span className="text-sm font-semibold text-slate-800">{data.enabled ? 'Aktif' : 'Nonaktif'}</span>
          </label>
        </section>

        <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 ${!customEnabled ? 'opacity-65' : ''}`}>
          <div className="mb-2">
            <h2 className="text-lg font-bold text-slate-950">Gaya jawaban</h2>
            <p className="mt-1 text-sm text-slate-500">Preferensi ini mengatur cara jawaban disampaikan, bukan fakta atau isi referensi.</p>
          </div>
          <SelectSetting label="Gaya dan nada dasar" value={data.tone} options={CHOICES.tone} disabled={!customEnabled} onChange={(value) => setData('tone', value)} />
          <SelectSetting label="Kehangatan" value={data.warmth} options={CHOICES.warmth} disabled={!customEnabled} onChange={(value) => setData('warmth', value)} />
          <SelectSetting label="Antusiasme" value={data.enthusiasm} options={CHOICES.enthusiasm} disabled={!customEnabled} onChange={(value) => setData('enthusiasm', value)} />
          <SelectSetting label="Emoji" value={data.emoji_frequency} options={CHOICES.emoji_frequency} disabled={!customEnabled} onChange={(value) => setData('emoji_frequency', value)} />
          <SelectSetting label="Tata letak jawaban" value={data.layout} options={CHOICES.layout} disabled={!customEnabled} onChange={(value) => setData('layout', value)} />
          <SelectSetting label="Judul dan daftar" value={data.headings_lists} options={CHOICES.headings_lists} disabled={!customEnabled} onChange={(value) => setData('headings_lists', value)} />
        </section>

        <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 ${!customEnabled ? 'opacity-65' : ''}`}>
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><FileText size={19} aria-hidden="true" /></span>
            <div><h2 className="text-lg font-bold text-slate-950">Instruksi khusus</h2><p className="mt-1 text-sm leading-6 text-slate-500">Berikan petunjuk tambahan kepada chatbot untuk semua percakapan. Instruksi ini tetap tunduk pada aturan keselamatan fisioterapi dan isi sumber.</p></div>
          </div>
          <textarea value={data.custom_instructions} onChange={(event) => setData('custom_instructions', event.target.value)} disabled={!customEnabled} maxLength={6000} rows={12} placeholder={'Contoh:\n- Jawab dalam bahasa Indonesia yang jelas.\n- Jika referensi tidak cukup, jelaskan informasi apa yang belum tersedia.'} className="w-full resize-y rounded-xl border border-slate-300 p-4 text-sm leading-6 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100" />
          <div className="mt-1 flex justify-between text-[11px] text-slate-500"><FieldError>{errors.custom_instructions}</FieldError><span>{data.custom_instructions.length}/6000</span></div>
        </section>

        <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 ${!customEnabled ? 'opacity-65' : ''}`}>
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800"><Tags size={19} aria-hidden="true" /></span>
            <div><h2 className="text-lg font-bold text-slate-950">Singkatan pertanyaan</h2><p className="mt-1 text-sm leading-6 text-slate-500">Pemetaan ini dipakai untuk membantu pencarian dokumen. Tulis satu pasangan per baris dengan format <code className="rounded bg-slate-100 px-1">singkatan = kata lengkap</code>.</p></div>
          </div>
          <textarea value={data.abbreviations} onChange={(event) => setData('abbreviations', event.target.value)} disabled={!customEnabled} maxLength={12000} rows={12} placeholder={'bsk = besok\nskrg = sekarang\nnyeri = rasa sakit'} className="w-full resize-y rounded-xl border border-slate-300 p-4 font-mono text-sm leading-6 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100" />
          <div className="mt-1 flex justify-end text-[11px] text-slate-500">{data.abbreviations.length}/12000</div>
          <FieldError>{errors.abbreviations}</FieldError>
        </section>

        <footer className="flex flex-wrap justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex gap-2">
            <Link href="/supervisor/rag" className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">Dokumen</Link>
            <Link href="/supervisor/rag/categories" className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">Kategori</Link>
          </div>
          <button type="submit" disabled={!serviceAvailable || processing} className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-5 text-xs font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"><Save size={15} aria-hidden="true" />{processing ? 'Menyimpan…' : 'Simpan personalisasi'}</button>
        </footer>
      </form>
    </AppLayout>
  );
}
