import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { AlertCircle, Bot, FileText, Loader2, Plus, Save, Tags, Trash2 } from 'lucide-react';

export default function RagCategories({ categories = [], serviceConfigured = false, serviceAvailable = false, serviceError = null }) {
  const { data, setData, post, processing, errors, reset } = useForm({ name: '', description: '' });
  const [drafts, setDrafts] = useState({});

  const createCategory = (event) => {
    event.preventDefault();
    post('/supervisor/rag/categories', { preserveScroll: true, onSuccess: () => reset() });
  };

  const setDraft = (category, field, value) => {
    setDrafts((current) => ({
      ...current,
      [category.id]: { name: category.name, description: category.description || '', ...current[category.id], [field]: value },
    }));
  };

  const saveCategory = (category) => {
    const draft = drafts[category.id] || { name: category.name, description: category.description || '' };
    router.patch(`/supervisor/rag/categories/${category.id}`, draft, {
      preserveScroll: true,
      onSuccess: () => setDrafts((current) => { const next = { ...current }; delete next[category.id]; return next; }),
    });
  };

  const toggleCategory = (category) => {
    router.patch(`/supervisor/rag/categories/${category.id}`, { is_active: !category.is_active }, { preserveScroll: true });
  };

  const removeCategory = (category) => {
    const warning = category.document_count
      ? `Hapus kategori “${category.name}”? ${category.document_count} dokumen tetap tersimpan dan menjadi tanpa kategori.`
      : `Hapus kategori “${category.name}”?`;
    if (window.confirm(warning)) router.delete(`/supervisor/rag/categories/${category.id}`, { preserveScroll: true });
  };

  return (
    <AppLayout title="Kategori Dokumen RAG">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-teal-700"><Bot size={15} aria-hidden="true" /> Pengelolaan knowledge base</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Kategori Dokumen</h1>
            <p className="mt-1 text-sm text-slate-600">Kelompokkan referensi agar pengelolaan dan peninjauan sumber chatbot lebih mudah.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/supervisor/rag" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"><FileText size={14} aria-hidden="true" /> Dokumen</Link>
            <Link href="/supervisor/rag/personalization" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"><Bot size={14} aria-hidden="true" /> Personalisasi</Link>
          </div>
        </header>

        {!serviceConfigured || !serviceAvailable ? (
          <div role="alert" className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{!serviceConfigured ? 'Konfigurasikan RAG_SERVICE_URL dan RAG_SERVICE_TOKEN untuk mengelola kategori.' : serviceError || 'Layanan Python RAG belum dapat dihubungi.'}</p>
          </div>
        ) : null}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800"><Plus size={19} aria-hidden="true" /></span>
            <div><h2 className="text-lg font-bold text-slate-950">Tambah kategori</h2><p className="mt-1 text-sm text-slate-500">Kategori aktif tersedia saat mengunggah atau mengatur dokumen.</p></div>
          </div>
          <form onSubmit={createCategory} className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
            <div>
              <label htmlFor="new-category-name" className="mb-1.5 block text-xs font-semibold text-slate-700">Nama kategori</label>
              <input id="new-category-name" value={data.name} onChange={(event) => setData('name', event.target.value)} maxLength={120} required placeholder="Contoh: Anatomi dan biomekanika" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
              {errors.name && <p role="alert" className="mt-1 text-xs text-rose-700">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="new-category-description" className="mb-1.5 block text-xs font-semibold text-slate-700">Deskripsi <span className="font-normal text-slate-400">(opsional)</span></label>
              <input id="new-category-description" value={data.description} onChange={(event) => setData('description', event.target.value)} maxLength={500} placeholder="Penjelasan singkat isi kategori" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100" />
              {errors.description && <p role="alert" className="mt-1 text-xs text-rose-700">{errors.description}</p>}
            </div>
            <button type="submit" disabled={!serviceAvailable || processing || data.name.trim().length < 2} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300">
              {processing ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />} Tambah kategori
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div><h2 className="flex items-center gap-2 text-base font-bold text-slate-950"><Tags size={17} className="text-teal-700" aria-hidden="true" /> Kategori tersimpan</h2><p className="mt-1 text-xs text-slate-500">Kategori nonaktif tetap tersimpan tetapi dokumennya tidak dipakai saat pencarian chatbot.</p></div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{categories.length}</span>
          </div>
          {categories.length ? (
            <div className="divide-y divide-slate-100">
              {categories.map((category) => {
                const draft = drafts[category.id] || { name: category.name, description: category.description || '' };
                const changed = draft.name !== category.name || draft.description !== (category.description || '');
                return (
                  <article key={category.id} className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-[11px] font-semibold text-slate-600">Nama kategori<input value={draft.name} onChange={(event) => setDraft(category, 'name', event.target.value)} disabled={!serviceAvailable} maxLength={120} className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100" /></label>
                      <label className="text-[11px] font-semibold text-slate-600">Deskripsi<input value={draft.description} onChange={(event) => setDraft(category, 'description', event.target.value)} disabled={!serviceAvailable} maxLength={500} placeholder="Belum ada deskripsi" className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100" /></label>
                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><FileText size={13} aria-hidden="true" /> {category.document_count || 0} dokumen ditetapkan</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <button type="button" onClick={() => toggleCategory(category)} disabled={!serviceAvailable} className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[11px] font-bold ${category.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-100 text-slate-600'} disabled:opacity-50`}><span className={`h-2 w-2 rounded-full ${category.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />{category.is_active ? 'Aktif' : 'Nonaktif'}</button>
                      {changed && <button type="button" onClick={() => saveCategory(category)} disabled={!serviceAvailable} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-[11px] font-bold text-white hover:bg-teal-800 disabled:opacity-50"><Save size={13} aria-hidden="true" /> Simpan</button>}
                      <button type="button" onClick={() => removeCategory(category)} disabled={!serviceAvailable} aria-label={`Hapus kategori ${category.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"><Trash2 size={15} aria-hidden="true" /></button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-12 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Tags size={20} aria-hidden="true" /></span><p className="mt-3 text-sm font-semibold text-slate-700">Belum ada kategori dokumen</p><p className="mt-1 text-xs text-slate-500">Tambahkan kategori di atas untuk mengelompokkan dokumen RAG.</p></div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
