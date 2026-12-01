import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Button from '@/Components/Button';
import {
  ArrowLeft,
  Stethoscope,
  TrendingUp,
  FileText,
  Download,
  Calendar,
  ChevronRight,
  User,
  Hospital,
  X,
  CheckCircle2,
} from 'lucide-react';

const REGIO_OPTIONS = [
  { id: 'cervical', title: 'Cervical / Leher', badge: 'Spine' },
  { id: 'shoulder', title: 'Shoulder / Bahu', badge: 'Ekstremitas Atas' },
  { id: 'elbow', title: 'Elbow / Siku', badge: 'Ekstremitas Atas' },
  { id: 'wrist_hand', title: 'Wrist & Hand', badge: 'Ekstremitas Atas' },
  { id: 'hip', title: 'Hip / Panggul', badge: 'Ekstremitas Bawah' },
  { id: 'knee', title: 'Knee / Lutut', badge: 'Ekstremitas Bawah' },
  { id: 'ankle_foot', title: 'Ankle & Foot', badge: 'Ekstremitas Bawah' },
];

export default function PatientShow({ patient }) {
  const [isRegioModalOpen, setIsRegioModalOpen] = useState(false);
  const [selectedRegio, setSelectedRegio] = useState('cervical');

  const registeredDateStr = patient.created_at ? patient.created_at.substring(0, 10) : '-';

  const handleStartAssessment = () => {
    setIsRegioModalOpen(false);
    router.visit(`/physio-kit/assessment?area=${selectedRegio}&patient_id=${patient.id}`);
  };

  return (
    <AppLayout title={`Rekam Medis - ${patient.name}`}>
      <div className="max-w-6xl mx-auto space-y-5 pb-12">
        {/* TOP BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <Link
              href="/patients"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1 transition-colors"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Kembali ke Direktori Pasien</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Rekam Medis Pasien</h1>
              <span className="text-[11px] font-mono text-slate-500">{registeredDateStr}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/progress-tracking?patient_id=${patient.id}`}>
              <Button variant="outline">
                <TrendingUp size={14} className="text-blue-600" aria-hidden="true" />
                <span>Progress Tracking</span>
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setIsRegioModalOpen(true)}>
              <Stethoscope size={14} aria-hidden="true" />
              <span>Assessment Baru</span>
            </Button>
          </div>
        </div>

        {/* HERO CARD */}
        <div className="bg-white border border-slate-200 rounded-md p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-md bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
              {patient.name.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{patient.name}</h2>
                <span className="text-[11px] font-mono font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                  RM: {patient.no_rm || '-'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {patient.gender} &middot; {patient.age} Tahun &middot; {patient.occupation || '-'}
              </p>
            </div>
          </div>

          <div className="text-left md:text-right border-t md:border-t-0 pt-2 md:pt-0 w-full md:w-auto">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Diagnosis Medis Rujukan</span>
            <strong className="text-xs text-slate-900 font-semibold block max-w-sm truncate">
              {patient.medical_diagnosis || 'Belum ada diagnosis rujukan'}
            </strong>
          </div>
        </div>

        {/* DATA PASIEN & MEDIS RS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
            <h3 className="font-bold uppercase tracking-wider text-slate-900 text-xs border-b border-slate-100 pb-2.5 flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-blue-50 text-blue-600">
                <User size={14} aria-hidden="true" />
              </span>
              <span>I. Keterangan Umum</span>
            </h3>

            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                <span className="text-slate-500">Nama Lengkap</span>
                <strong className="text-slate-900 text-right">{patient.name}</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                <span className="text-slate-500">No. RM</span>
                <strong className="font-mono text-slate-900">{patient.no_rm || '-'}</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                <span className="text-slate-500">Umur / Gender</span>
                <span>{patient.age} Tahun / {patient.gender}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                <span className="text-slate-500">Pekerjaan</span>
                <span>{patient.occupation || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-1">Alamat</span>
                <p className="p-2.5 bg-slate-50 rounded border border-slate-200 leading-relaxed text-slate-800">
                  {patient.address || '-'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-5 space-y-3">
            <h3 className="font-bold uppercase tracking-wider text-slate-900 text-xs border-b border-slate-100 pb-2.5 flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-blue-50 text-blue-600">
                <Hospital size={14} aria-hidden="true" />
              </span>
              <span>II. Data Medis Rumah Sakit</span>
            </h3>

            <div className="space-y-3 text-xs text-slate-700">
              <div>
                <span className="text-slate-500 uppercase font-bold text-[10px] block mb-1">Diagnosis Medis</span>
                <p className="p-2.5 bg-blue-50 border border-blue-200 rounded font-semibold text-blue-900">
                  {patient.medical_diagnosis || 'Belum ada diagnosis rujukan'}
                </p>
              </div>

              <div>
                <span className="text-slate-500 uppercase font-bold text-[10px] block mb-1">Catatan Klinis</span>
                <p className="p-2.5 bg-slate-50 border border-slate-200 rounded leading-relaxed text-slate-800">
                  {patient.clinical_notes || 'Tidak ada catatan penunjang.'}
                </p>
              </div>

              {patient.clinical_attachment_path && (
                <div>
                  <span className="text-slate-500 uppercase font-bold text-[10px] block mb-1">Berkas Lampiran</span>
                  <a
                    href={`/patients/${patient.id}/attachment`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 font-semibold rounded-md transition-colors"
                  >
                    <Download size={13} aria-hidden="true" />
                    <span>Lihat / Unduh Berkas</span>
                  </a>
                </div>
              )}

              <div>
                <span className="text-slate-500 uppercase font-bold text-[10px] block mb-1">Rujukan & Terapi Umum</span>
                <p className="p-2.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  {patient.doctor_referral || patient.general_treatment || '-'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* DAFTAR LAPORAN STATUS KLINIK ICF */}
        <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-blue-50 text-blue-600">
                <FileText size={14} aria-hidden="true" />
              </span>
              <span>Laporan Status Klinik ICF ({patient.icf_reports?.length || 0})</span>
            </h3>
          </div>

          <div className="space-y-2.5">
            {patient.icf_reports && patient.icf_reports.length > 0 ? (
              patient.icf_reports.map((report) => (
                <div
                  key={report.id}
                  className="border border-slate-200 hover:border-blue-300 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 font-mono font-bold text-xs rounded shrink-0">
                      #{report.id}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">
                        Laporan Status Klinik Fisioterapi
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 font-mono">
                        <Calendar size={12} aria-hidden="true" />
                        <span>
                          {new Date(report.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/physio-kit/treatment-plan?report=${report.id}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold transition-colors self-end sm:self-auto"
                  >
                    <span>Buka Dokumen</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              ))
            ) : (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-md">
                <FileText size={26} className="mx-auto text-slate-300 mb-2" aria-hidden="true" />
                <p className="text-xs text-slate-500 mb-3">Belum ada laporan status klinik ICF.</p>
                <Button variant="primary" onClick={() => setIsRegioModalOpen(true)}>
                  Mulai Asesmen Pertama
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL PILIH REGIO */}
      {isRegioModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-xl w-full my-8 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <Stethoscope size={16} aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Regio: <span className="text-blue-600">{patient.name}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRegioModalOpen(false)}
                aria-label="Tutup modal"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[65vh] overflow-y-auto">
              {REGIO_OPTIONS.map((regio) => {
                const isSelected = selectedRegio === regio.id;
                return (
                  <button
                    key={regio.id}
                    type="button"
                    onClick={() => setSelectedRegio(regio.id)}
                    className={`p-3 rounded-md border text-left transition-colors flex flex-col justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {regio.badge}
                      </span>
                      {isSelected && <CheckCircle2 size={15} className="text-blue-600 shrink-0" aria-hidden="true" />}
                    </div>
                    <strong className="text-xs text-slate-900">{regio.title}</strong>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setIsRegioModalOpen(false)}>
                Batal
              </Button>
              <Button type="button" variant="primary" onClick={handleStartAssessment}>
                <span>Buka Formulir</span>
                <ChevronRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
