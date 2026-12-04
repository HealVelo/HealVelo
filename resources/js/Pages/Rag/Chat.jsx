import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import AppLayout from '@/Layouts/AppLayout';
import { AlertCircle, ArrowUp, BookOpen, Bot, MessageCircle, Sparkles, UserRound } from 'lucide-react';

function SourceList({ sources = [] }) {
  if (!sources.length) return null;

  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
        <BookOpen size={13} aria-hidden="true" /> Sumber referensi
      </p>
      <div className="flex flex-wrap gap-2">
        {sources.map((source) => (
          <span key={source.chunk_id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
            <span className="font-semibold text-slate-800">{source.filename}</span>
            {source.location ? ` · ${source.location}` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function RagChat({ serviceConfigured = false }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Halo, saya asisten referensi EasyFisio. Tanyakan hal yang ingin Anda cari dari dokumen pengetahuan yang telah diunggah supervisor.',
      sources: [],
    },
  ]);
  const [question, setQuestion] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, processing]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || processing || !serviceConfigured) return;

    setError('');
    setQuestion('');
    setMessages((current) => [...current, { role: 'user', content: trimmed, sources: [] }]);
    setProcessing(true);

    try {
      const response = await axios.post('/rag/chat/ask', { question: trimmed });
      setMessages((current) => [...current, {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources || [],
      }]);
    } catch (requestError) {
      const message = requestError.response?.data?.message
        || requestError.response?.data?.detail
        || 'Pertanyaan belum dapat diproses. Silakan coba lagi.';
      setError(message);
      setQuestion(trimmed);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AppLayout title="Asisten RAG">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">
              <Sparkles size={13} aria-hidden="true" /> Pencarian referensi klinis
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Asisten EasyFisio</h1>
            <p className="mt-1 text-xs text-slate-500">Jawaban dicari dari dokumen yang sudah diunggah ke basis pengetahuan.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-[11px] font-semibold text-cyan-900">
            <MessageCircle size={15} aria-hidden="true" /> Retrieval Augmented Generation
          </div>
        </div>

        {!serviceConfigured && (
          <div role="status" className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>Layanan Python RAG belum terhubung. Tanyakan administrator untuk mengatur <code>RAG_SERVICE_URL</code> dan <code>RAG_SERVICE_TOKEN</code> di konfigurasi server.</p>
          </div>
        )}

        <section aria-label="Percakapan dengan asisten" className="flex min-h-[65vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><Bot size={19} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-bold text-slate-900">EasyFisio Knowledge Assistant</p>
              <p className="text-[11px] text-slate-500">Berbasis dokumen · Bahasa Indonesia</p>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${message.role === 'user' ? 'bg-slate-200 text-slate-700' : 'bg-blue-50 text-blue-700'}`}>
                  {message.role === 'user' ? <UserRound size={16} aria-hidden="true" /> : <Bot size={16} aria-hidden="true" />}
                </span>
                <div className={`max-w-[88%] rounded-2xl p-3.5 sm:max-w-[78%] sm:p-4 ${message.role === 'user' ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800'}`}>
                  <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                  {message.role === 'assistant' && <SourceList sources={message.sources} />}
                </div>
              </div>
            ))}
            {processing && (
              <div className="flex gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Bot size={16} aria-hidden="true" /></span>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">Mencari referensi yang relevan…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && <p role="alert" className="mx-4 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 sm:mx-6">{error}</p>}

          <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-3 sm:p-4">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
              <label htmlFor="rag-question" className="sr-only">Tulis pertanyaan</label>
              <textarea
                id="rag-question"
                rows={2}
                maxLength={2000}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={serviceConfigured ? 'Tulis pertanyaan tentang materi referensi…' : 'Layanan RAG belum dikonfigurasi'}
                disabled={!serviceConfigured || processing}
                className="max-h-36 min-h-11 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-0 disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!serviceConfigured || processing || question.trim().length < 3}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                aria-label="Kirim pertanyaan"
              >
                <ArrowUp size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] leading-4 text-slate-500">Jawaban membantu mencari informasi. Validasi konten kesehatan dan keputusan klinis dengan fisioterapis.</p>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}
