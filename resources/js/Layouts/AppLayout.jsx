import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

function displayMessage(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item : item?.msg || item?.message))
      .filter((item) => typeof item === 'string' && item.trim())
      .join(' ');
  }
  if (value && typeof value === 'object') {
    return value.message || value.msg || 'Terjadi kesalahan saat memproses permintaan.';
  }
  return null;
}

export default function AppLayout({ title, children }) {
  const { flash } = usePage().props;
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
  }, [flash?.success, flash?.warning, flash?.error]);

  const activeMessage = !dismissed ? displayMessage(flash?.success || flash?.warning || flash?.error) : null;
  const isWarning = Boolean(flash?.warning || flash?.error);

  return (
    <div className="app-glass-canvas min-h-screen text-slate-900 flex flex-col md:flex-row font-sans selection:bg-blue-600 selection:text-white">
      <Head title={title ? `${title} - HealVelo` : 'HealVelo'} />

      <div className="print:hidden shrink-0">
        <Navbar />
      </div>

      <main className="flex-1 min-w-0 w-full px-4 sm:px-6 lg:px-8 py-5 pb-24 md:py-6 md:pb-10 print:p-0 print:m-0 print:overflow-visible">
        {activeMessage && (
          <div
            role={isWarning ? 'alert' : 'status'}
            className={`mb-5 flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs font-medium print:hidden ${
              isWarning
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                {isWarning ? (
                  <AlertTriangle size={16} className="text-amber-600" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={16} className="text-emerald-600" aria-hidden="true" />
                )}
              </span>
              <span className="truncate">{activeMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white/60 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}
