import { useEffect, useMemo, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Database,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  Tags,
  SlidersHorizontal,
} from 'lucide-react';

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function FileIcon({ filename = '' }) {
  const extension = filename.split('.').pop()?.toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'tif', 'tiff', 'bmp'].includes(extension)) return <ImageIcon size={17} aria-hidden="true" />;
  if (['xls', 'xlsx', 'xlsm', 'csv'].includes(extension)) return <FileSpreadsheet size={17} aria-hidden="true" />;
  return <FileText size={17} aria-hidden="true" />;
}

function StatusBadge({ status }) {
  const styles = {
    ready: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    processing: 'border-blue-200 bg-blue-50 text-blue-800',
    queued: 'border-amber-200 bg-amber-50 text-amber-800',
    failed: 'border-rose-200 bg-rose-50 text-rose-800',
  };
  const labels = { ready: 'Siap digunakan', processing: 'Memproses', queued: 'Dalam antrean', failed: 'Gagal' };
  const Icon = status === 'ready' ? CheckCircle2 : status === 'processing' ? Loader2 : status === 'failed' ? AlertCircle : Clock3;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${styles[status] || 'border-slate-200 bg-slate-50 text-slate-600'}`}>
      <Icon size={12} className={status === 'processing' ? 'animate-spin' : ''} aria-hidden="true" />
      {labels[status] || status || 'Belum diketahui'}
    </span>
  );
}

export default function RagSupervisorDashboard({
  serviceConfigured = false,
  serviceAvailable = false,
  serviceError = null,
  stats = {},
  documents = [],
  categories = [],
  questions = [],
}) {
  const [query, setQuery] = useState('');
  const { data, setData, post, processing, progress, errors, reset } = useForm({ file: null, category_id: '' });
  const pendingDocuments = documents.some((document) => ['queued', 'processing'].includes(document.status));

  useEffect(() => {
    if (!serviceAvailable || !pendingDocuments) return undefined;
    const timer = window.setInterval(() => {
      router.reload({ only: ['stats', 'documents', 'categories', 'questions', 'serviceAvailable', 'serviceError'], preserveScroll: true, preserveState: true });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [serviceAvailable, pendingDocuments]);

  const filteredQuestions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return questions;
    return questions.filter((item) => `${item.user_name} ${item.question} ${item.answer}`.toLowerCase().includes(normalized));
  }, [questions, query]);

  const submitUpload = (event) => {
    event.preventDefault();
    if (!data.file || processing) return;
    post('/supervisor/rag/documents', {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => reset('file'),
    });
  };

  const removeDocument = (document) => {
    if (!window.confirm(`Hapus ${document.filename} beserta semua chunk dari basis pengetahuan?`)) return;
    router.delete(`/supervisor/rag/documents/${document.id}`, { preserveScroll: true });
  };

  const updateDocumentCategory = (documentId, categoryId) => {
    router.patch(`/supervisor/rag/documents/${documentId}/category`, { category_id: categoryId || null }, { preserveScroll: true });
  };

  const statCards = [
    { label: 'Dokumen', value: stats.documents ?? 0, icon: FileText, tone: 'bg-blue-600' },
    { label: 'Siap digunakan', value: stats.ready_documents ?? 0, icon: CheckCircle2, tone: 'bg-emerald-600' },
    { label: 'Chunk terindeks', value: stats.chunks ?? 0, icon: Database, tone: 'bg-cyan-700' },
    { label: 'Pertanyaan', value: stats.questions ?? 0, icon: Search, tone: 'bg-slate-800' },
  ];

  return (
    <AppLayout title="Dashboard RAG">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">Supervisor · Knowledge base</p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Dashboard RAG</h1>
            <p className="mt-1 text-xs text-slate-500">Kelola dokumen, kategori, personalisasi, dan pantau pertanyaan EasyFisio AI Assistant.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/supervisor/rag/categories" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"><Tags size={14} aria-hidden="true" /> Kategori</Link>
            <Link href="/supervisor/rag/personalization" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"><SlidersHorizontal size={14} aria-hidden="true" /> Personalisasi</Link>
            <button type="button" onClick={() => router.reload({ only: ['stats', 'documents', 'categories', 'questions', 'serviceAvailable', 'serviceError'], preserveScroll: true })} disabled={!serviceConfigured} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><RefreshCw size={14} aria-hidden="true" /> Muat ulang</button>
          </div>
        </div>

        {!serviceConfigured ? (
          <div role="alert" className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertCircle size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Layanan Python RAG belum dikonfigurasi.</p>
              <p className="mt-1 text-xs leading-5">Atur <code>RAG_SERVICE_URL</code> dan <code>RAG_SERVICE_TOKEN</code> pada konfigurasi Laravel. Token harus sama dengan <code>RAG_API_TOKEN</code> di layanan Python.</p>
            </div>
          </div>
        ) : !serviceAvailable ? (
          <div role="alert" className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950">
            <AlertCircle size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div><p className="font-bold">Dashboard RAG belum dapat memuat data.</p><p className="mt-1 text-xs">{serviceError || 'Periksa status service Python dan koneksi PostgreSQL.'}</p></div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between"><span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone} text-white`}><Icon size={17} aria-hidden="true" /></span></div>
              <p className="font-mono text-2xl font-bold text-slate-900">{value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><UploadCloud size={19} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-bold text-slate-900">Tambah dokumen pengetahuan</h2><p className="mt-1 text-xs leading-5 text-slate-500">PDF, Excel, CSV, atau gambar. Sistem mengekstrak teks dan mengindeksnya dalam chunk 500 token dengan overlap 80 token.</p></div>
          </div>
          <form onSubmit={submitUpload} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="rag-upload" className="mb-1.5 block text-xs font-semibold text-slate-700">Pilih berkas <span className="text-rose-600">*</span></label>
              <input
                id="rag-upload"
                type="file"
                accept=".pdf,.xlsx,.xls,.xlsm,.csv,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp"
                onChange={(event) => setData('file', event.target.files?.[0] || null)}
                disabled={!serviceAvailable || processing}
                className="block w-full rounded-lg border border-slate-300 bg-white text-xs text-slate-700 file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2.5 file:text-xs file:font-bold file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-50"
              />
              {errors.file && <p role="alert" className="mt-1 text-[11px] text-rose-600">{errors.file}</p>}
              <p className="mt-1 text-[10px] text-slate-500">Maksimum 20 MB. Gambar diproses dengan OCR Bahasa Indonesia dan Inggris.</p>
            </div>
            <div className="w-full sm:w-56">
              <label htmlFor="rag-category-upload" className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori dokumen</label>
              <select id="rag-category-upload" value={data.category_id} onChange={(event) => setData('category_id', event.target.value)} disabled={!serviceAvailable || processing} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-700 disabled:opacity-50">
                <option value="">Tanpa kategori</option>
                {categories.filter((category) => category.is_active).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <button
              type="submit"
              disabled={!serviceAvailable || !data.file || processing}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {processing ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <UploadCloud size={15} aria-hidden="true" />}
              {processing ? 'Mengunggah…' : 'Unggah & indeks'}
            </button>
          </form>
          {progress && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-blue-600 transition-all" style={{ width: `${progress.percentage}%` }} /></div>}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
            <div><h2 className="text-sm font-bold text-slate-900">Dokumen basis pengetahuan</h2><p className="mt-0.5 text-[11px] text-slate-500">Dokumen yang siap digunakan muncul dalam pencarian chatbot.</p></div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{documents.length} terbaru</span>
          </div>
          {documents.length ? (
            <div className="divide-y divide-slate-100">
              {documents.map((document) => (
                <div key={document.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><FileIcon filename={document.filename} /></span>
                    <div className="min-w-0">
                      <p className="break-all text-xs font-bold text-slate-900">{document.filename}</p>
                      <p className="mt-1 text-[10px] text-slate-500">{formatSize(document.file_size)} · {document.chunk_count || 0} chunk · Diunggah {formatDate(document.created_at)} · {document.uploader_name}</p>
                      <label className="mt-2 inline-flex items-center gap-2 text-[10px] font-semibold text-slate-600">
                        Kategori
                        <select value={document.category_id || ''} disabled={!serviceAvailable} onChange={(event) => updateDocumentCategory(document.id, event.target.value)} className="h-7 max-w-48 rounded-md border border-slate-300 bg-white px-2 text-[10px] font-medium text-slate-700 disabled:opacity-50">
                          <option value="">Tanpa kategori</option>
                          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.is_active ? '' : ' (nonaktif)'}</option>)}
                        </select>
                      </label>
                      {document.error_message && <p className="mt-1 text-[10px] text-rose-700">{document.error_message}</p>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <StatusBadge status={document.status} />
                    <button type="button" onClick={() => removeDocument(document)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label={`Hapus ${document.filename}`}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-10 text-center text-xs text-slate-500">Belum ada dokumen. Unggah referensi untuk mulai membangun basis pengetahuan.</div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><h2 className="text-sm font-bold text-slate-900">Pertanyaan chatbot</h2><p className="mt-0.5 text-[11px] text-slate-500">Memantau pertanyaan terbaru dari pengguna yang masuk.</p></div>
            <label className="relative block w-full sm:max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pertanyaan…" className="h-9 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          {filteredQuestions.length ? (
            <div className="divide-y divide-slate-100">
              {filteredQuestions.map((item) => (
                <article key={item.id} className="px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500">{item.user_name} · {item.user_role || 'pengguna'} · {formatDate(item.created_at)}</p>
                    <span className="text-[10px] text-slate-400">{item.latency_ms ? `${(item.latency_ms / 1000).toFixed(1)} dtk` : ''}</span>
                  </div>
                  <h3 className="mt-2 whitespace-pre-wrap text-xs font-bold leading-5 text-slate-900">{item.question}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{item.answer}</p>
                  {item.sources?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.sources.map((source) => <span key={source.chunk_id} className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-800">{source.filename}{source.location ? ` · ${source.location}` : ''}</span>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="px-4 py-10 text-center text-xs text-slate-500">{query ? 'Tidak ada pertanyaan yang cocok.' : 'Belum ada pertanyaan masuk.'}</div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
