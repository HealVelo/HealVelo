import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { ChevronRight, Activity, CheckCircle2 } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Pemilihan Regio' },
  { id: 2, title: 'Pemeriksaan Klinis' },
  { id: 3, title: 'Analisis & Rencana Terapi' },
];

const BODY_AREAS = [
  { key: 'cervical', label: 'Cervical / Leher', code: 'CER-01', desc: 'Radikulopati, nyeri leher mekanik, disfungsi C1–C2' },
  { key: 'shoulder', label: 'Shoulder / Bahu', code: 'SHL-02', desc: 'Subacromial impingement, rotator cuff, frozen shoulder, SLAP' },
  { key: 'elbow', label: 'Elbow / Siku', code: 'ELB-03', desc: 'Tennis/Golfer elbow, cubital tunnel, cedera UCL/LCL' },
  { key: 'wrist_hand', label: 'Wrist & Hand / Tangan', code: 'WRH-04', desc: 'Carpal tunnel, De Quervain, TFCC, trigger finger' },
  { key: 'hip', label: 'Hip / Panggul', code: 'HIP-05', desc: 'OA panggul, FAI, GTPS, pemendekan otot, nyeri SIJ' },
  { key: 'knee', label: 'Knee / Lutut', code: 'KNE-06', desc: 'ACL/PCL/MCL/LCL, meniskus, PFPS, OA lutut, ITBS' },
  { key: 'ankle_foot', label: 'Ankle & Foot / Kaki', code: 'ANK-07', desc: 'Sprain ATFL/CFL, Achilles, plantar fasciitis, instabilitas' },
];

export default function PhysioKitIndex() {
  const [selectedArea, setSelectedArea] = useState(null);
  const currentStep = 1;

  const handleNextStep = () => {
    if (!selectedArea) return;
    router.visit(`/physio-kit/assessment?area=${selectedArea}`);
  };

  return (
    <AppLayout title="Physio Kit">
      <div className="mb-5 border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Physio Kit Assessment</h1>
      </div>

      <div className="mb-6 flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        {STEPS.map((step, index) => (
          <div key={step.id} className="flex flex-1 items-center">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  step.id === currentStep ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step.id}
              </span>
              <p
                className={`text-xs font-bold tracking-wide uppercase ${
                  step.id === currentStep ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {step.title}
              </p>
            </div>
            {index < STEPS.length - 1 && (
              <ChevronRight size={16} className="mx-4 hidden shrink-0 text-slate-300 sm:block" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>

      <div className="mb-6">
        <label className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-600">
          Pilih Regio Pemeriksaan <span className="text-rose-600 font-bold">*</span>
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BODY_AREAS.map(({ key, label, code, desc }) => {
            const isSelected = selectedArea === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedArea(key)}
                className={`flex flex-col justify-between rounded-md border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-semibold text-slate-400">{code}</span>
                    {isSelected && <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />}
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900">{label}</h3>
                  <p className="mt-1 text-xs text-slate-500">{desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className={isSelected ? 'font-semibold text-blue-700' : 'text-slate-400'}>
                    {isSelected ? 'Terpilih' : 'Pilih regio'}
                  </span>
                  <Activity size={13} className={isSelected ? 'text-blue-600' : 'text-slate-300'} aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <span className="text-xs text-slate-500">
          {selectedArea ? `Regio aktif: ${selectedArea.toUpperCase()}` : 'Pilih regio sebelum melanjutkan.'}
        </span>
        <button
          type="button"
          onClick={handleNextStep}
          disabled={!selectedArea}
          className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 text-xs font-semibold transition-colors ${
            selectedArea ? 'bg-blue-600 text-white hover:bg-blue-700' : 'cursor-not-allowed bg-slate-200 text-slate-400'
          }`}
        >
          <span>Lanjut ke Pemeriksaan</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </AppLayout>
  );
}
