import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowUp, Bot, BookOpen, MessageCircle, Minus, Sparkles, X } from 'lucide-react';

const GREETING = 'Halo! Saya EasyFisio AI Assistant. Tanyakan informasi seputar fisioterapi dan materi yang tersedia di basis pengetahuan EasyFisio.';

function Sources({ sources = [] }) {
  if (!sources.length) return null;
  return (
    <div className="mt-3 border-t border-slate-200 pt-2.5">
      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
        <BookOpen size={12} aria-hidden="true" /> Referensi
      </p>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((source, index) => (
          <span key={source.chunk_id || `${source.filename}-${index}`} className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-[10px] leading-4 text-blue-900">
            {source.filename}{source.location ? ` · ${source.location}` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function RagChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: GREETING, sources: [] }]);
  const [question, setQuestion] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (open) scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages, processing]);

  const sendQuestion = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || processing) return;

    setQuestion('');
    setError('');
    setMessages((current) => [...current, { role: 'user', content: trimmed, sources: [] }]);
    setProcessing(true);
    try {
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
      const response = await axios.post('/rag/chat/ask', { question: trimmed }, {
        headers: csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {},
      });
      setMessages((current) => [...current, {
        role: 'assistant',
        content: response.data.answer || 'Belum ada jawaban yang dapat ditampilkan.',
        sources: response.data.sources || [],
      }]);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.detail || 'Chatbot belum dapat menjawab. Silakan coba lagi sebentar.');
      setQuestion(trimmed);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 z-[60] flex flex-col items-end gap-3 print:hidden sm:bottom-5 sm:right-5">
      {open && (
        <section aria-label="Percakapan EasyFisio AI Assistant" className="flex h-[min(70vh,34rem)] w-[calc(100vw-1.5rem)] max-w-[25rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:h-[min(72vh,38rem)] sm:w-[25rem]">
          <header className="flex items-center gap-3 bg-slate-950 px-4 py-3.5 text-white">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600"><Bot size={21} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">EasyFisio AI Assistant</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Asisten informasi fisioterapi</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup chatbot" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><Minus size={17} aria-hidden="true" /></button>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup jendela chatbot" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><X size={17} aria-hidden="true" /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <article className={`max-w-[88%] rounded-2xl px-3 py-2.5 ${message.role === 'user' ? 'rounded-br-md bg-blue-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'}`}>
                  {message.role === 'assistant' && <p className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-blue-700"><Sparkles size={11} aria-hidden="true" /> EasyFisio AI</p>}
                  <p className="whitespace-pre-wrap text-xs leading-5">{message.content}</p>
                  {message.role === 'assistant' && <Sources sources={message.sources} />}
                </article>
              </div>
            ))}
            {processing && <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-500">Sedang mencari informasi…</div>}
            <div ref={scrollRef} />
          </div>

          {error && <p role="alert" className="mx-3 mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] leading-4 text-rose-800">{error}</p>}
          <form onSubmit={sendQuestion} className="border-t border-slate-200 bg-white p-3">
            <div className="flex items-end gap-2 rounded-xl border border-slate-300 p-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
              <label htmlFor="easyfisio-widget-question" className="sr-only">Tulis pertanyaan</label>
              <textarea
                id="easyfisio-widget-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder="Tulis pertanyaan…"
                disabled={processing}
                className="max-h-24 min-h-10 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-xs leading-5 outline-none focus:ring-0 disabled:opacity-60"
              />
              <button type="submit" aria-label="Kirim pertanyaan" disabled={processing || question.trim().length < 3} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"><ArrowUp size={17} aria-hidden="true" /></button>
            </div>
            <p className="mt-2 text-center text-[9px] leading-4 text-slate-500">Informasi AI bukan pengganti pemeriksaan fisioterapis.</p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? 'Tutup EasyFisio AI Assistant' : 'Buka EasyFisio AI Assistant'}
        className="group flex h-14 items-center gap-2.5 rounded-full border border-blue-500 bg-blue-600 px-4 text-white shadow-xl shadow-blue-900/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
      >
        {open ? <X size={20} aria-hidden="true" /> : <MessageCircle size={20} aria-hidden="true" />}
        <span className="max-w-[11rem] text-left text-xs font-bold leading-4">EasyFisio AI Assistant</span>
      </button>
    </div>
  );
}
