import React, { useState, useEffect, useMemo } from 'react';
import { useForm, router, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Button from '@/Components/Button';
import FormInput from '@/Components/FormInput';
import SearchableSelect from '@/Components/SearchableSelect';
import {
  UserPlus,
  Search,
  Stethoscope,
  X,
  Upload,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { validateAge, validateFile, validateName, validateRequired } from '@/utils/validation';

const BODY_REGIONS = [
  { key: 'cervical', label: 'Cervical / Leher', code: 'CER-01' },
  { key: 'shoulder', label: 'Shoulder / Bahu', code: 'SHL-02' },
  { key: 'elbow', label: 'Elbow / Siku', code: 'ELB-03' },
  { key: 'wrist_hand', label: 'Wrist & Hand', code: 'WRH-04' },
  { key: 'hip', label: 'Hip / Panggul', code: 'HIP-05' },
  { key: 'knee', label: 'Knee / Lutut', code: 'KNE-06' },
  { key: 'ankle_foot', label: 'Ankle & Foot', code: 'ANK-07' },
];

const RELIGIONS = ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'];

export default function PatientIndex({
  patients = [],
  currentPage = 1,
  totalPages = 1,
  totalPatients = 0,
  search = '',
}) {
  const [searchTerm, setSearchTerm] = useState(search || '');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedPatientForAssessment, setSelectedPatientForAssessment] = useState(null);
  const [selectedRegionKey, setSelectedRegionKey] = useState('');
  const [isGeneratingRm, setIsGeneratingRm] = useState(false);
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  useEffect(() => {
    if (searchTerm === (search || '')) return undefined;
    const timer = setTimeout(() => {
      router.get(
        '/patients',
        searchTerm.trim() ? { search: searchTerm.trim() } : {},
        { preserveState: true, preserveScroll: true, replace: true }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, search]);

  const handlePageChange = (targetPage) => {
    if (targetPage < 1 || targetPage > totalPages || targetPage === currentPage) return;
    const params = { page: targetPage };
    if (searchTerm.trim()) params.search = searchTerm.trim();
    router.get('/patients', params, { preserveState: true, preserveScroll: true });
  };

  const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
    name: '',
    no_rm: '',
    age: '',
    gender: 'Laki-Laki',
    occupation: '',
    religion: 'Islam',
    address: '',
    medical_diagnosis: '',
    clinical_notes: '',
    general_treatment: '',
    doctor_referral: '',
    clinical_attachment: null,
  });

  const validateField = (field, value) => {
    switch (field) {
      case 'name':
        return validateName(value);
      case 'age':
        return validateAge(value);
      case 'gender':
        return validateRequired(value, 'Jenis kelamin');
      case 'occupation':
        return validateRequired(value, 'Pekerjaan');
      case 'clinical_attachment':
        return validateFile(value, {
          maxMb: 5,
          acceptMimes: ['application/pdf', 'image/png', 'image/jpeg'],
          label: 'Berkas penunjang',
        });
      default:
        return '';
    }
  };

  const handleFieldChange = (field, value) => {
    setData(field, value);
    clearErrors(field);
    if (field === 'clinical_attachment' || touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({ ...prev, [field]: validateField(field, data[field]) }));
  };

  const errFor = (field) => clientErrors[field] || errors[field] || '';

  const handleGenerateRm = async () => {
    setIsGeneratingRm(true);
    try {
      const res = await fetch('/api/patients/generate-rm');
      const json = await res.json();
      if (json.no_rm) {
        setData('no_rm', json.no_rm);
        clearErrors('no_rm');
      }
    } catch (err) {
      // Abaikan kegagalan jaringan sementara
    } finally {
      setIsGeneratingRm(false);
    }
  };

  const handleCreatePatientSubmit = (e) => {
    e.preventDefault();
    const fields = ['name', 'age', 'gender', 'occupation', 'clinical_attachment'];
    const nextErrors = {};
    const nextTouched = {};

    fields.forEach((f) => {
      nextTouched[f] = true;
      nextErrors[f] = validateField(f, data[f]);
    });

    setTouched((prev) => ({ ...prev, ...nextTouched }));
    setClientErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    post('/patients', {
      forceFormData: true,
      onSuccess: () => {
        setIsCreateModalOpen(false);
        setTouched({});
        setClientErrors({});
        reset();
      },
    });
  };

  const handleProceedToAssessment = () => {
    if (!selectedPatientForAssessment || !selectedRegionKey) return;
    router.visit(`/physio-kit/assessment?area=${selectedRegionKey}&patient_id=${selectedPatientForAssessment.id}`);
  };

  const filteredPatients = useMemo(
    () =>
      patients.filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.no_rm?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.complaint?.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [patients, searchTerm]
  );

  return (
    <AppLayout title="Direktori Pasien">
      {/* Header Halaman */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Direktori Pasien</h1>
          <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-mono font-semibold text-slate-700">
            {totalPatients} Pasien
          </span>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setClientErrors({});
            setTouched({});
            setIsCreateModalOpen(true);
          }}
        >
          <UserPlus size={15} aria-hidden="true" />
          <span>Tambah Pasien</span>
        </Button>
      </div>

      {/* Filter Pencarian */}
      <div className="mb-4 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 h-10 max-w-md focus-within:border-blue-600 focus-within:ring-1 focus-within:ring-blue-600">
        <Search size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari nama pasien, No RM, atau keluhan..."
          className="w-full text-xs sm:text-sm text-slate-900 bg-transparent outline-none"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            aria-label="Reset pencarian"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Tabel Data Pasien */}
      <div className="border border-slate-200 bg-white rounded-md overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-900 text-white uppercase font-semibold tracking-wider text-[11px]">
            <tr>
              <th className="px-4 py-3">Pasien</th>
              <th className="px-4 py-3">No. RM</th>
              <th className="px-4 py-3 hidden sm:table-cell">Umur / Gender</th>
              <th className="px-4 py-3 hidden md:table-cell">Keluhan / Diagnosis</th>
              <th className="px-4 py-3 hidden lg:table-cell">Registrasi</th>
              <th className="px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
            {filteredPatients.length > 0 ? (
              filteredPatients.map((patient, idx) => (
                <tr
                  key={patient.id}
                  onClick={() => router.visit(`/patients/${patient.id}`)}
                  className={`cursor-pointer transition-colors ${
                    idx % 2 === 0 ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/50 hover:bg-slate-100/70'
                  }`}
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs">
                        {patient.initials || 'PX'}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/patients/${patient.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-slate-900 block hover:text-blue-600 transition-colors"
                        >
                          {patient.name}
                        </Link>
                        <span className="text-[11px] text-slate-400 sm:hidden">
                          {patient.age} th &middot; {patient.gender || '-'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-slate-700">
                    {patient.no_rm}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600 hidden sm:table-cell">
                    {patient.age} th / {patient.gender || '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap hidden md:table-cell">
                    <span className="inline-block max-w-xs truncate font-medium text-slate-800">
                      {patient.complaint}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500 font-mono text-[11px] hidden lg:table-cell">
                    {patient.created_at}
                  </td>
                  <td
                    className="px-4 py-3 whitespace-nowrap text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPatientForAssessment(patient);
                        setSelectedRegionKey('');
                      }}
                      className="inline-flex h-8 items-center justify-center gap-1.5 font-semibold text-white text-[11px] bg-blue-600 hover:bg-blue-700 px-3 rounded-md transition-colors"
                    >
                      <Stethoscope size={13} aria-hidden="true" />
                      <span>Assessment</span>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-10 text-center text-slate-400">
                  {searchTerm ? 'Tidak ada data pasien yang cocok.' : 'Belum ada data pasien tersimpan.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>
          Halaman <strong className="text-slate-800">{currentPage}</strong> dari {totalPages || 1}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="inline-flex h-8 items-center gap-1 px-2.5 border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-md font-semibold text-slate-700"
            >
              <ChevronLeft size={13} aria-hidden="true" />
              <span>Seb.</span>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => handlePageChange(pageNum)}
                className={`h-8 min-w-8 px-2 rounded-md font-mono font-bold text-xs transition-colors ${
                  pageNum === currentPage
                    ? 'bg-blue-600 text-white border border-blue-600'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="inline-flex h-8 items-center gap-1 px-2.5 border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-md font-semibold text-slate-700"
            >
              <span>Ber.</span>
              <ChevronRight size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* MODAL 1: TAMBAH PASIEN BARU */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-md max-w-2xl w-full my-8 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <UserPlus size={16} aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">Pendaftaran Pasien Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreatePatientSubmit} noValidate className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
                  I. Keterangan Umum Penderita
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <FormInput
                    label="Nama Lengkap"
                    required
                    value={data.name}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    onBlur={() => handleFieldBlur('name')}
                    placeholder="Nama lengkap pasien"
                    error={errFor('name')}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nomor Rekam Medis (No RM)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={data.no_rm}
                        onChange={(e) => {
                          setData('no_rm', e.target.value);
                          clearErrors('no_rm');
                        }}
                        placeholder="Contoh: 10871"
                        className={`w-full h-10 border rounded-md px-3 text-xs sm:text-sm font-mono outline-none ${
                          errors.no_rm
                            ? 'border-rose-500 bg-rose-50 text-slate-900'
                            : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleGenerateRm}
                        disabled={isGeneratingRm}
                        className="inline-flex h-10 items-center gap-1.5 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md text-xs font-semibold text-slate-700 whitespace-nowrap"
                      >
                        <RefreshCw size={13} className={isGeneratingRm ? 'animate-spin' : ''} aria-hidden="true" />
                        <span>Auto</span>
                      </button>
                    </div>
                    {errors.no_rm && (
                      <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                        {errors.no_rm}
                      </span>
                    )}
                  </div>

                  <FormInput
                    label="Umur (Tahun)"
                    type="number"
                    min={0}
                    max={120}
                    required
                    value={data.age}
                    onChange={(e) => handleFieldChange('age', e.target.value)}
                    onBlur={() => handleFieldBlur('age')}
                    placeholder="0 - 120"
                    error={errFor('age')}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jenis Kelamin <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <select
                        value={data.gender}
                        onChange={(e) => handleFieldChange('gender', e.target.value)}
                        className="w-full h-10 appearance-none border border-slate-300 rounded-md pl-3 pr-8 text-xs sm:text-sm bg-white text-slate-900 focus:border-blue-600 outline-none cursor-pointer"
                      >
                        <option value="Laki-Laki">Laki-Laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                      <span className="pointer-events-none absolute right-2.5 flex h-5 w-5 items-center justify-center text-slate-400">
                        <ChevronDown size={14} aria-hidden="true" />
                      </span>
                    </div>
                    {errFor('gender') && (
                      <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                        {errFor('gender')}
                      </span>
                    )}
                  </div>

                  <FormInput
                    label="Pekerjaan"
                    required
                    value={data.occupation}
                    onChange={(e) => handleFieldChange('occupation', e.target.value)}
                    onBlur={() => handleFieldBlur('occupation')}
                    placeholder="Contoh: Pegawai Swasta"
                    error={errFor('occupation')}
                  />

                  <SearchableSelect
                    label="Agama"
                    options={RELIGIONS}
                    value={data.religion}
                    onChange={(val) => handleFieldChange('religion', val)}
                    placeholder="Pilih atau ketik agama..."
                  />

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Alamat Lengkap
                    </label>
                    <textarea
                      rows="2"
                      value={data.address}
                      onChange={(e) => setData('address', e.target.value)}
                      placeholder="Alamat tempat tinggal pasien"
                      className="w-full border border-slate-300 rounded-md p-2.5 text-xs sm:text-sm focus:border-blue-600 outline-none bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
                  II. Data Medis Rumah Sakit
                </h4>
                <div className="space-y-3">
                  <FormInput
                    label="Diagnosis Medis"
                    value={data.medical_diagnosis}
                    onChange={(e) => setData('medical_diagnosis', e.target.value)}
                    placeholder="Diagnosis dokter rujukan"
                  />

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Klinis (Radiologi / Lab / MRI)
                    </label>
                    <textarea
                      rows="2"
                      value={data.clinical_notes}
                      onChange={(e) => setData('clinical_notes', e.target.value)}
                      placeholder="Catatan hasil pembacaan dokter atau pemeriksaan penunjang"
                      className="w-full border border-slate-300 rounded-md p-2.5 text-xs sm:text-sm focus:border-blue-600 outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Berkas Penunjang (PDF / Gambar, maks. 5 MB)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer inline-flex h-9 items-center gap-1.5 px-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md text-slate-700 text-xs font-semibold">
                        <Upload size={14} aria-hidden="true" />
                        <span>Pilih File</span>
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg,image/jpg"
                          onChange={(e) => handleFieldChange('clinical_attachment', e.target.files?.[0] ?? null)}
                          className="hidden"
                        />
                      </label>
                      <span className="text-xs text-slate-500 truncate">
                        {data.clinical_attachment ? data.clinical_attachment.name : 'Tidak ada berkas dipilih'}
                      </span>
                    </div>
                    {errFor('clinical_attachment') && (
                      <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                        {errFor('clinical_attachment')}
                      </span>
                    )}
                  </div>

                  <FormInput
                    label="Terapi Umum"
                    value={data.general_treatment}
                    onChange={(e) => setData('general_treatment', e.target.value)}
                    placeholder="Medikamentosa atau terapi umum"
                  />

                  <FormInput
                    label="Rujukan Fisioterapi Dokter"
                    value={data.doctor_referral}
                    onChange={(e) => setData('doctor_referral', e.target.value)}
                    placeholder="Instruksi rujukan spesifik"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" variant="primary" disabled={processing}>
                  {processing ? 'Menyimpan...' : 'Simpan Data Pasien'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PILIH REGIO ASSESSMENT (7 REGIO EXCEL) */}
      {selectedPatientForAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-xl w-full p-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Regio: <span className="text-blue-600">{selectedPatientForAssessment.name}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatientForAssessment(null)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
              {BODY_REGIONS.map((reg) => {
                const isSelected = selectedRegionKey === reg.key;
                return (
                  <button
                    key={reg.key}
                    type="button"
                    onClick={() => setSelectedRegionKey(reg.key)}
                    className={`p-3 text-left border rounded-md transition-colors flex flex-col justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400">{reg.code}</span>
                      {isSelected && <CheckCircle2 size={14} className="text-blue-600 shrink-0" aria-hidden="true" />}
                    </div>
                    <strong className="text-xs text-slate-900 block mt-1.5 leading-snug">{reg.label}</strong>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-xs text-slate-500">
                {selectedRegionKey ? `Regio: ${selectedRegionKey.toUpperCase()}` : 'Pilih satu regio'}
              </span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setSelectedPatientForAssessment(null)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={!selectedRegionKey}
                  onClick={handleProceedToAssessment}
                >
                  <span>Buka Assessment</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
