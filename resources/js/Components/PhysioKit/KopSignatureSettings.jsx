import React, { useMemo } from 'react';
import { Building2, Upload, Trash2 } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';

export default function KopSignatureSettings({
  kopType,
  setKopType,
  customKopImage,
  onUploadKop,
  onResetKop,
  availableSupervisors = [],
  supervisorMode,
  selectedSupervisorId,
  onSupervisorChange,
  supervisorName,
  setSupervisorName,
  supervisorNik,
  setSupervisorNik,
  includeStudent,
  setIncludeStudent,
  studentName,
  setStudentName,
  studentNim,
  setStudentNim,
}) {
  const supervisorOptions = useMemo(
    () => [
      ...availableSupervisors.map((sp) => ({
        value: String(sp.id),
        label: sp.name,
      })),
      { value: 'manual', label: '-- Tulis Manual --' },
    ],
    [availableSupervisors]
  );

  return (
    <div className="mb-6 border border-slate-200 bg-white p-5 rounded-md print:hidden max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
        <span className="text-xs font-bold uppercase text-slate-800 flex items-center gap-2">
          <Building2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
          <span>Pengaturan Kop &amp; Penandatangan</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Opsi Kop */}
        <div className="border border-slate-200 p-3.5 rounded-md bg-slate-50 space-y-2.5">
          <span className="block font-bold text-slate-800 text-[11px] uppercase">
            Model Kop Dokumen
          </span>

          <div className="flex flex-wrap items-center gap-3">
            {[
              ['ums', 'Format UMS'],
              ['none', 'Tanpa Kop'],
              ['custom', 'Kop Kustom'],
            ].map(([val, label]) => (
              <label key={val} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="kopOption"
                  value={val}
                  checked={kopType === val}
                  onChange={() => setKopType(val)}
                  className="text-blue-600 focus:ring-0"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {kopType === 'custom' && (
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-400 rounded-md cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <Upload size={13} aria-hidden="true" />
                  <span>Pilih Gambar</span>
                  <input type="file" accept="image/*" onChange={onUploadKop} className="hidden" />
                </label>
                {customKopImage && (
                  <button
                    type="button"
                    onClick={onResetKop}
                    className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-md border border-rose-200 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>Hapus Kop</span>
                  </button>
                )}
              </div>
              {customKopImage && (
                <div className="mt-2 border border-slate-200 bg-white p-1.5 rounded-md max-h-20 overflow-hidden">
                  <img src={customKopImage} alt="Preview Kop" className="h-16 w-full object-contain" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Opsi Penandatangan */}
        <div className="border border-slate-200 p-3.5 rounded-md bg-slate-50 space-y-2.5">
          <span className="block font-bold text-slate-800 text-[11px] uppercase">
            Penandatangan Dokumen
          </span>

          <SearchableSelect
            label="Fisioterapis / Pembimbing Klinis"
            compact
            options={supervisorOptions}
            value={supervisorMode === 'manual' ? 'manual' : String(selectedSupervisorId || '')}
            onChange={(val) => onSupervisorChange(val)}
            placeholder="Pilih atau ketik nama pembimbing..."
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              placeholder="Nama & Gelar..."
              className="w-full h-9 px-2.5 border border-slate-300 rounded-md text-xs bg-white focus:border-blue-600 outline-none"
            />
            <input
              type="text"
              value={supervisorNik}
              onChange={(e) => setSupervisorNik(e.target.value)}
              placeholder="NIP / SIPF..."
              className="w-full h-9 px-2.5 border border-slate-300 rounded-md text-xs font-mono bg-white focus:border-blue-600 outline-none"
            />
          </div>

          <div className="pt-2 border-t border-slate-200">
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold mb-1.5">
              <input
                type="checkbox"
                checked={includeStudent}
                onChange={(e) => setIncludeStudent(e.target.checked)}
                className="rounded text-blue-600 focus:ring-0"
              />
              <span>Sertakan Kolom Mahasiswa Praktikan</span>
            </label>
            {includeStudent && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Nama Mahasiswa..."
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md text-xs bg-white focus:border-blue-600 outline-none"
                />
                <input
                  type="text"
                  value={studentNim}
                  onChange={(e) => setStudentNim(e.target.value)}
                  placeholder="NIM..."
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-md text-xs font-mono bg-white focus:border-blue-600 outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
