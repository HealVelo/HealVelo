import React from 'react';
import { ClipboardCheck, X, CheckCircle2, RotateCcw, AlertCircle, ArrowRight } from 'lucide-react';
import Button from '@/Components/Button';

export default function AssessmentModals({
  showCheckFormModal,
  setShowCheckFormModal,
  totalMissingCount,
  allAudits,
  scrollToTargetElement,
  handleSubmit,
  showRestoreModal,
  setShowRestoreModal,
  handleRestoreDraft,
  missingModal,
  setMissingModal,
  activeNrsModal,
  setActiveNrsModal,
  painNrs,
  setData,
}) {
  return (
    <>
      {/* MODAL CHECK FORM LENGKAP */}
      {showCheckFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-md max-w-lg w-full p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <ClipboardCheck size={16} aria-hidden="true" />
                </span>
                <span>Audit Kelengkapan Formulir</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckFormModal(false)}
                aria-label="Tutup"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="my-4">
              {totalMissingCount === 0 ? (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-emerald-800 text-xs flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Seluruh kolom wajib dari Tahap 1 hingga Tahap 4 sudah lengkap.</span>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Ditemukan <strong className="text-rose-600 font-bold">{totalMissingCount} kolom</strong> yang belum diisi:
                </p>
              )}
            </div>

            {totalMissingCount > 0 && (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1 text-xs">
                {allAudits.map(
                  (group, gIdx) =>
                    group.missing.length > 0 && (
                      <div key={gIdx} className="border border-slate-200 rounded-md p-3 bg-slate-50 space-y-1.5">
                        <span className="font-bold text-[11px] text-slate-700 block uppercase tracking-wider">
                          {group.title} ({group.missing.length})
                        </span>
                        <div className="space-y-1">
                          {group.missing.map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => scrollToTargetElement(item.id, group.step)}
                              className="w-full text-left p-2 rounded-md bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 flex items-center justify-between transition-colors text-[11px]"
                            >
                              <span className="text-slate-800 font-medium">{item.label}</span>
                              <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 font-bold shrink-0">
                                <span>Lengkapi</span>
                                <ArrowRight size={12} aria-hidden="true" />
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                )}
              </div>
            )}

            <div className="mt-5 pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCheckFormModal(false)}>
                Tutup
              </Button>
              {totalMissingCount === 0 && (
                <Button
                  variant="primary"
                  onClick={(e) => {
                    setShowCheckFormModal(false);
                    handleSubmit(e);
                  }}
                >
                  Simpan &amp; Analisis Sekarang
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING RESTORE DRAFT MODAL */}
      {showRestoreModal && (
        <div className="fixed bottom-20 md:bottom-5 right-4 z-50 max-w-sm bg-white border border-blue-300 rounded-md p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-blue-700 font-bold text-xs">
              <RotateCcw size={15} className="shrink-0" aria-hidden="true" />
              <span>Draf Asesmen Ditemukan</span>
            </div>
            <button
              type="button"
              onClick={() => setShowRestoreModal(false)}
              aria-label="Tutup"
              className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:text-slate-700"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <p className="text-[11px] text-slate-600 mt-1.5">
            Ada draf asesmen sebelumnya yang belum tersimpan.
          </p>
          <div className="flex items-center justify-end gap-2 mt-3">
            <button
              type="button"
              onClick={() => setShowRestoreModal(false)}
              className="px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
            >
              Abaikan
            </button>
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-semibold transition-colors"
            >
              Pulihkan Draf
            </button>
          </div>
        </div>
      )}

      {/* MODAL POP-UP MISSING FIELDS */}
      {missingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-md max-w-md w-full p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-xs uppercase">
                <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                <span>{missingModal.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setMissingModal(null)}
                aria-label="Tutup"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 mt-3">
              {missingModal.items.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToTargetElement(item.id, missingModal.stepId)}
                  className="w-full text-left p-2.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 flex items-center justify-between text-xs transition-colors"
                >
                  <span className="font-semibold text-slate-800">{item.label}</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 font-bold shrink-0">
                    <span>Isi</span>
                    <ArrowRight size={12} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-right">
              <Button variant="outline" onClick={() => setMissingModal(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KETERANGAN NYERI NRS */}
      {activeNrsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-md w-full p-5">
            <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 mb-3">
              <h3 className="text-xs font-bold uppercase text-slate-900">
                Deskripsi Nyeri: {activeNrsModal.label}
              </h3>
              <button
                type="button"
                onClick={() => setActiveNrsModal(null)}
                aria-label="Tutup"
                className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <textarea
              rows="3"
              value={painNrs[activeNrsModal.key][`${activeNrsModal.side}_ket`]}
              onChange={(e) =>
                setData('pain_nrs', {
                  ...painNrs,
                  [activeNrsModal.key]: {
                    ...painNrs[activeNrsModal.key],
                    [`${activeNrsModal.side}_ket`]: e.target.value,
                  },
                })
              }
              placeholder="Deskripsikan sensasi nyeri..."
              className="w-full border border-slate-300 rounded-md p-2.5 text-xs focus:border-blue-600 outline-none bg-white"
            />
            <div className="flex justify-end gap-2 mt-4">
              <Button type="button" variant="primary" onClick={() => setActiveNrsModal(null)}>
                Simpan Deskripsi
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
