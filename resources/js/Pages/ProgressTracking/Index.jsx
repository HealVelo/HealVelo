import React, { useState, useMemo } from 'react';
import { useForm, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Button from '@/Components/Button';
import SearchableSelect from '@/Components/SearchableSelect';
import { Search, TrendingUp, Plus, User, ChevronRight, X } from 'lucide-react';
import { validateMinLength, validateRequired } from '@/utils/validation';

const GERAKAN_DEFAULT = ['Fleksi', 'Ekstensi', 'Abduksi', 'Adduksi', 'Eksorotasi', 'Endorotasi'];

const ASHWORTH_OPTIONS = [
  { value: 'Grade 0 (Normal)', label: 'Grade 0 (Tonus Normal)' },
  { value: 'Grade 1 (Ringan)', label: 'Grade 1 (Tahanan Ringan Akhir ROM)' },
  { value: 'Grade 1+ (Ringan-Sedang)', label: 'Grade 1+ (Tahanan Ringan < 50% ROM)' },
  { value: 'Grade 2 (Sedang)', label: 'Grade 2 (Tonus Meningkat Nyata)' },
  { value: 'Grade 3 (Berat)', label: 'Grade 3 (Tonus Berat, Gerak Sulit)' },
  { value: 'Grade 4 (Kaku Rigid)', label: 'Grade 4 (Kaku Rigid Ekstensi/Fleksi)' },
];

export default function ProgressTrackingIndex({ patients = [], selectedPatient = null, evaluations = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const hasGmfmData = useMemo(
    () => (evaluations || []).some((ev) => ev.gmfm_score !== null && ev.gmfm_score !== '' && Number(ev.gmfm_score) > 0),
    [evaluations]
  );
  const [activeMetricTab, setActiveMetricTab] = useState(() => (hasGmfmData ? 'gmfm' : 'nrs'));
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const todayStr = new Date().toISOString().substring(0, 10);
  const patientRegisteredDate = selectedPatient?.created_at
    ? selectedPatient.created_at.substring(0, 10)
    : '2020-01-01';

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: String(p.id),
        label: p.name,
        sublabel: `RM: ${p.no_rm || '-'}`,
      })),
    [patients]
  );

  const filteredPatients = useMemo(
    () =>
      patients.filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.no_rm?.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [patients, searchTerm]
  );

  const nextSessionNumber = (evaluations?.length || 0) + 1;
  const nextSessionCode = `T${nextSessionNumber}`;

  const { data, setData, processing, errors, reset, clearErrors } = useForm({
    patient_id: selectedPatient?.id || '',
    session_code: nextSessionCode,
    evaluation_date: todayStr,
    pain_nrs: { diam: 0, tekan: 0, gerak: 0 },
    mmt_records: GERAKAN_DEFAULT.map((g) => ({ gerakan: g, dex: 5, sin: 5 })),
    lgs_records: { ekstensi_fleksi: 'S: 0-0-130', abduksi_adduksi: 'F: 130-0-30' },
    gmfm_score: '',
    ashworth_score: 'Grade 0 (Normal)',
    clinical_notes: '',
  });

  const validateField = (field, value) => {
    switch (field) {
      case 'session_code':
        return validateRequired(value, 'Kode sesi');
      case 'evaluation_date':
        return validateRequired(value, 'Tanggal evaluasi');
      case 'gmfm_score': {
        if (value === '' || value === null || value === undefined) return '';
        const num = Number(value);
        return Number.isNaN(num) || num < 0 || num > 100
          ? 'Skor GMFM harus di antara 0 sampai 100%.'
          : '';
      }
      case 'clinical_notes':
        return validateMinLength(value, 5, 'Catatan klinis');
      default:
        return '';
    }
  };

  const handleFieldChange = (field, value) => {
    setData(field, value);
    clearErrors(field);
    if (touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({ ...prev, [field]: validateField(field, data[field]) }));
  };

  const errFor = (field) => clientErrors[field] || errors[field] || '';

  const handleNrsChange = (field, rawValue) => {
    if (rawValue === '') {
      setData('pain_nrs', { ...data.pain_nrs, [field]: '' });
      return;
    }
    let val = parseInt(rawValue, 10);
    if (Number.isNaN(val)) val = 0;
    if (val < 0) val = 0;
    if (val > 10) val = 10;
    clearErrors(`pain_nrs.${field}`);
    setData('pain_nrs', { ...data.pain_nrs, [field]: val });
  };

  const handleGmfmChange = (rawValue) => {
    if (rawValue === '') {
      handleFieldChange('gmfm_score', '');
      return;
    }
    let val = parseFloat(rawValue);
    if (Number.isNaN(val)) val = 0;
    if (val < 0) val = 0;
    if (val > 100) val = 100;
    handleFieldChange('gmfm_score', val);
  };

  const handleSelectPatient = (id) => {
    if (!id) return;
    router.visit(`/progress-tracking?patient_id=${id}`, { preserveState: true });
  };

  const handleSaveEvaluation = (e) => {
    e.preventDefault();
    const nextErrors = {
      session_code: validateField('session_code', data.session_code),
      evaluation_date: validateField('evaluation_date', data.evaluation_date),
      gmfm_score: validateField('gmfm_score', data.gmfm_score),
      clinical_notes: validateField('clinical_notes', data.clinical_notes),
    };
    setTouched({
      session_code: true,
      evaluation_date: true,
      gmfm_score: true,
      clinical_notes: true,
    });
    setClientErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    const payload = {
      ...data,
      patient_id: selectedPatient?.id || data.patient_id,
      session_name: data.session_code || nextSessionCode,
      evaluation_date: data.evaluation_date || todayStr,
    };

    router.post('/progress-tracking', payload, {
      onSuccess: () => {
        setIsModalOpen(false);
        setTouched({});
        setClientErrors({});
        reset();
      },
    });
  };

  const timelineData = useMemo(() => {
    if (evaluations && evaluations.length > 0) {
      return evaluations.map((ev) => ({
        session: ev.session_name || ev.session_code || 'T1',
        date: ev.evaluation_date ? String(ev.evaluation_date).substring(0, 10) : todayStr,
        gmfm: ev.gmfm_score !== null && ev.gmfm_score !== '' ? Number(ev.gmfm_score) : null,
        pain: Number(ev.pain_nrs?.gerak) || 0,
        ashworth: ev.ashworth_score || 'Grade 0',
        notes: ev.clinical_notes || '',
      }));
    }
    return [];
  }, [evaluations, todayStr]);

  const chartWidth = 560;
  const chartHeight = 160;
  const padLeft = 40;
  const padRight = 30;
  const padTop = 20;
  const padBottom = 30;

  const chartPoints = useMemo(() => {
    return timelineData.map((item, idx) => {
      const x = padLeft + (idx * (chartWidth - padLeft - padRight)) / (timelineData.length - 1 || 1);
      const val = activeMetricTab === 'gmfm' ? (item.gmfm ?? 0) : item.pain;
      const minVal = 0;
      const maxVal = activeMetricTab === 'gmfm' ? 100 : 10;
      const boundedVal = Math.min(Math.max(val, minVal), maxVal);
      const y =
        chartHeight -
        padBottom -
        ((boundedVal - minVal) / (maxVal - minVal)) * (chartHeight - padTop - padBottom);
      return { x, y, val, item };
    });
  }, [timelineData, activeMetricTab]);

  const lineD = chartPoints.reduce((acc, p, idx) => `${acc} ${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');

  return (
    <AppLayout title="Progress Tracking">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header Ringkas */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
              <TrendingUp size={18} aria-hidden="true" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Progress Tracking</h1>
          </div>

          {selectedPatient && (
            <Button
              variant="primary"
              onClick={() => {
                setClientErrors({});
                setTouched({});
                setIsModalOpen(true);
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Catat Evaluasi ({nextSessionCode})</span>
            </Button>
          )}
        </div>

        {/* Picker Cepat di Mobile */}
        {patients.length > 0 && (
          <div className="lg:hidden">
            <SearchableSelect
              label="Pilih pasien"
              options={patientOptions}
              value={selectedPatient?.id ? String(selectedPatient.id) : ''}
              onChange={(val) => handleSelectPatient(val)}
              placeholder="Ketik nama atau No. RM pasien..."
            />
          </div>
        )}

        {/* Layout Split Master-Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Sidebar Pasien Desktop */}
          <div className="hidden lg:block lg:col-span-4 bg-white border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Daftar Pasien</h2>
              <span className="text-[11px] font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-semibold">
                {patients.length}
              </span>
            </div>

            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama atau No. RM..."
                className="w-full h-9 pl-9 pr-8 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:border-blue-600 outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Reset pencarian"
                  className="absolute right-2 flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
              {filteredPatients.length > 0 ? (
                filteredPatients.map((p) => {
                  const isSelected = selectedPatient?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPatient(p.id)}
                      className={`w-full text-left p-3 rounded-md transition-colors flex items-center justify-between border ${
                        isSelected
                          ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-9 w-9 rounded-md font-bold flex items-center justify-center text-xs shrink-0 ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <strong className={`block text-xs truncate ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                            {p.name}
                          </strong>
                          <span className="text-[11px] font-mono text-slate-500 block">
                            RM: {p.no_rm || '-'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={15}
                        className={`shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-300'}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">Pasien tidak ditemukan.</div>
              )}
            </div>
          </div>

          {/* Detail Tracking */}
          <div className="lg:col-span-8 space-y-5">
            {selectedPatient ? (
              <>
                {/* Banner Profil Pasien (Solid Slate-900) */}
                <div className="bg-slate-900 text-white p-5 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider bg-blue-600 text-white px-2 py-0.5 rounded">
                        Pasien Aktif
                      </span>
                      <span className="text-xs text-slate-400 font-mono">RM: {selectedPatient.no_rm || '-'}</span>
                    </div>
                    <h2 className="text-lg font-bold">{selectedPatient.name}</h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {selectedPatient.gender} &middot; {selectedPatient.age} Tahun
                    </p>
                  </div>
                  <div className="text-left sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Diagnosis Rujukan</span>
                    <strong className="text-xs text-white block max-w-xs truncate">
                      {selectedPatient.medical_diagnosis || 'Belum ada diagnosis'}
                    </strong>
                  </div>
                </div>

                {timelineData.length > 0 ? (
                  <>
                    {/* Grafik */}
                    <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                          Grafik Perkembangan Terapi
                        </h3>

                        <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs self-start">
                          <button
                            type="button"
                            onClick={() => setActiveMetricTab('nrs')}
                            className={`px-3 py-1 font-semibold rounded transition-colors ${
                              activeMetricTab === 'nrs' ? 'bg-white text-blue-600' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Skala Nyeri (NRS)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveMetricTab('gmfm')}
                            className={`px-3 py-1 font-semibold rounded transition-colors ${
                              activeMetricTab === 'gmfm' ? 'bg-white text-blue-600' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            GMFM (%)
                          </button>
                        </div>
                      </div>

                      <div className="w-full h-52 bg-slate-50 border border-slate-200 rounded-md pt-2 overflow-hidden">
                        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full">
                          {[0.2, 0.45, 0.7].map((r, i) => (
                            <line
                              key={i}
                              x1={padLeft}
                              y1={chartHeight * r}
                              x2={chartWidth - padRight}
                              y2={chartHeight * r}
                              stroke="#E2E8F0"
                              strokeDasharray="3 3"
                            />
                          ))}
                          <path
                            d={lineD}
                            fill="none"
                            stroke={activeMetricTab === 'gmfm' ? '#2563EB' : '#E11D48'}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {chartPoints.map((pt, idx) => (
                            <g key={idx}>
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r="4.5"
                                fill="#FFFFFF"
                                stroke={activeMetricTab === 'gmfm' ? '#2563EB' : '#E11D48'}
                                strokeWidth="2.5"
                              />
                              <text
                                x={pt.x}
                                y={pt.y - 8}
                                textAnchor="middle"
                                className="text-[10px] font-mono font-bold fill-slate-800"
                              >
                                {pt.val}
                                {activeMetricTab === 'gmfm' ? '%' : ''}
                              </text>
                              <text
                                x={pt.x}
                                y={chartHeight - 8}
                                textAnchor="middle"
                                className="text-[9px] font-mono font-bold fill-slate-500"
                              >
                                {pt.item.session}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                        {timelineData.map((d, index) => (
                          <div key={index} className="border border-slate-200 bg-white p-3 rounded-md text-center">
                            <span className="text-[10px] font-mono font-bold text-blue-600 block truncate">
                              {d.session} ({d.date.substring(5)})
                            </span>
                            <strong className="text-sm font-bold text-slate-900 block my-0.5">
                              {activeMetricTab === 'gmfm'
                                ? d.gmfm !== null
                                  ? `${d.gmfm}%`
                                  : '-'
                                : `Nyeri: ${d.pain}/10`}
                            </strong>
                            <span className="text-[10px] text-slate-500 block font-mono truncate" title={d.ashworth}>
                              {d.ashworth}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tabel Komparasi */}
                    <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Matriks Komparasi Sesi
                      </h3>
                      <div className="overflow-x-auto border border-slate-200 rounded-md">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-slate-900 text-white font-semibold uppercase text-[10px]">
                            <tr>
                              <th className="px-4 py-2.5 text-left w-1/4 border-r border-slate-700">Parameter</th>
                              {timelineData.map((d, idx) => (
                                <th key={idx} className="px-4 py-2.5 text-center border-r border-slate-700 last:border-r-0">
                                  {d.session} ({d.date.substring(5)})
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 bg-white">
                            <tr>
                              <td className="px-4 py-2.5 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200">
                                Nyeri Gerak (NRS)
                              </td>
                              {timelineData.map((d, i) => (
                                <td key={i} className="px-4 py-2.5 text-center font-mono font-bold text-rose-600 border-r border-slate-200 last:border-r-0">
                                  {d.pain} / 10
                                </td>
                              ))}
                            </tr>
                            {timelineData.some((d) => d.gmfm !== null) && (
                              <tr>
                                <td className="px-4 py-2.5 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200">
                                  GMFM Motorik
                                </td>
                                {timelineData.map((d, i) => (
                                  <td key={i} className="px-4 py-2.5 text-center font-mono font-bold text-blue-600 border-r border-slate-200 last:border-r-0">
                                    {d.gmfm !== null ? `${d.gmfm}%` : '-'}
                                  </td>
                                ))}
                              </tr>
                            )}
                            <tr>
                              <td className="px-4 py-2.5 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200">
                                Skala Ashworth
                              </td>
                              {timelineData.map((d, i) => (
                                <td key={i} className="px-4 py-2.5 text-center font-mono text-slate-800 border-r border-slate-200 last:border-r-0">
                                  {d.ashworth}
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td className="px-4 py-2.5 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200">
                                Catatan Terapis
                              </td>
                              {timelineData.map((d, i) => (
                                <td key={i} className="px-4 py-2.5 text-slate-600 text-[11px] border-r border-slate-200 last:border-r-0">
                                  {d.notes || '-'}
                                </td>
                              ))}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="bg-white border border-dashed border-slate-300 rounded-md p-10 text-center space-y-3">
                    <TrendingUp size={28} className="mx-auto text-slate-300" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-800">Belum Ada Sesi Evaluasi</h3>
                    <Button
                      variant="primary"
                      onClick={() => {
                        setClientErrors({});
                        setTouched({});
                        setIsModalOpen(true);
                      }}
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>Catat Evaluasi ({nextSessionCode})</span>
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white border border-slate-200 rounded-md p-12 text-center">
                <User size={32} className="mx-auto text-slate-300 mb-2" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-700">Belum Ada Pasien Dipilih</h3>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL INPUT SESI EVALUASI BARU */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-xl w-full my-8 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                Tambah Evaluasi ({data.session_code}) &middot; {selectedPatient?.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} noValidate className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-md">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Sesi <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    value={data.session_code}
                    onChange={(e) => handleFieldChange('session_code', e.target.value)}
                    onBlur={() => handleFieldBlur('session_code')}
                    placeholder="Contoh: T1"
                    className={`w-full h-10 border rounded-md px-3 text-xs font-mono font-bold outline-none ${
                      errFor('session_code')
                        ? 'border-rose-500 bg-rose-50'
                        : 'border-slate-300 bg-white focus:border-blue-600'
                    }`}
                  />
                  {errFor('session_code') && (
                    <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                      {errFor('session_code')}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Evaluasi <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <input
                    type="date"
                    min={patientRegisteredDate}
                    max={todayStr}
                    value={data.evaluation_date || todayStr}
                    onChange={(e) => handleFieldChange('evaluation_date', e.target.value)}
                    onBlur={() => handleFieldBlur('evaluation_date')}
                    className={`w-full h-10 border rounded-md px-3 text-xs outline-none ${
                      errFor('evaluation_date')
                        ? 'border-rose-500 bg-rose-50'
                        : 'border-slate-300 bg-white focus:border-blue-600'
                    }`}
                  />
                  {errFor('evaluation_date') && (
                    <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                      {errFor('evaluation_date')}
                    </span>
                  )}
                </div>
              </div>

              {/* Skala Nyeri NRS */}
              <div className="border border-slate-200 p-3.5 rounded-md bg-slate-50">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2.5">
                  <span className="font-bold text-slate-800 text-xs">
                    Skala Nyeri NRS (0–10) <span className="text-rose-600 font-bold">*</span>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ['diam', 'Diam'],
                    ['tekan', 'Tekan'],
                    ['gerak', 'Gerak'],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[11px] text-slate-600 font-semibold mb-1">{label}</label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        value={data.pain_nrs[key]}
                        onChange={(e) => handleNrsChange(key, e.target.value)}
                        className="w-full h-10 border border-slate-300 bg-white rounded-md p-2 text-center font-mono font-bold text-xs focus:border-blue-600 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* GMFM Opsional & Ashworth */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-slate-200 p-3.5 rounded-md bg-slate-50">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Skor GMFM (%) <span className="font-normal text-slate-400">(opsional)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    placeholder="0 - 100"
                    value={data.gmfm_score}
                    onChange={(e) => handleGmfmChange(e.target.value)}
                    onBlur={() => handleFieldBlur('gmfm_score')}
                    className={`w-full h-10 border rounded-md px-3 text-xs font-mono font-bold outline-none ${
                      errFor('gmfm_score')
                        ? 'border-rose-500 bg-rose-50'
                        : 'border-slate-300 bg-white focus:border-blue-600'
                    }`}
                  />
                  {errFor('gmfm_score') && (
                    <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                      {errFor('gmfm_score')}
                    </span>
                  )}
                </div>

                <SearchableSelect
                  label="Skala Ashworth"
                  options={ASHWORTH_OPTIONS}
                  value={data.ashworth_score}
                  onChange={(val) => setData('ashworth_score', val)}
                  placeholder="Pilih tingkat tonus..."
                />
              </div>

              {/* Catatan Klinis */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Klinis Evaluasi <span className="text-rose-600 font-bold">*</span>
                </label>
                <textarea
                  rows="3"
                  value={data.clinical_notes}
                  onChange={(e) => handleFieldChange('clinical_notes', e.target.value)}
                  onBlur={() => handleFieldBlur('clinical_notes')}
                  placeholder="Respon pasien, perkembangan mobilitas, atau anjuran latihan..."
                  className={`w-full border rounded-md p-2.5 text-xs sm:text-sm outline-none ${
                    errFor('clinical_notes')
                      ? 'border-rose-500 bg-rose-50'
                      : 'border-slate-300 bg-white focus:border-blue-600'
                  }`}
                />
                {errFor('clinical_notes') && (
                  <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                    {errFor('clinical_notes')}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" variant="primary" disabled={processing}>
                  {processing ? 'Menyimpan...' : 'Simpan Evaluasi'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
