import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

import SummaryCard from '@/Components/Profile/SummaryCard';
import PersonalSection from '@/Components/Profile/PersonalSection';
import {
  CertificationsSection,
  ClinicalSection,
  LegalSection,
  ReportIdentitySection,
} from '@/Components/Profile/ClinicianSections';
import { AcademicSection, RotationSection } from '@/Components/Profile/StudentSections';
import { DangerZone, PreferencesCard, SecurityCard } from '@/Components/Profile/AccountSections';
import { PROFILE_URL } from '@/Components/Profile/ui';

const str = (v) => v ?? '';

function ProfileForm({
  user,
  profile,
  clinician,
  student,
  certifications,
  supervision,
  completeness,
  stats,
  options,
  status,
  onSaved,
}) {
  // Tipe profil mengikuti users.role (mahasiswa atau supervisor), diatur di server.
  const isStudent = profile.role_type === 'student';

  const form = useForm({
    // Umum
    name: str(user.name),
    email: str(user.email),
    identifier_number: str(user.identifier_number), // NIM (mahasiswa) / NIK-NIP (supervisor)
    title: str(profile.title),
    phone: str(profile.phone),
    birth_date: str(profile.birth_date),
    city: str(profile.city),
    bio: str(profile.bio),
    avatar: null,

    // Preferensi
    locale: profile.locale ?? 'id',
    timezone: profile.timezone ?? 'Asia/Jakarta',
    remind_notifications: !!profile.remind_notifications,

    // Identitas laporan PDF
    report_name: str(profile.report_name),
    clinic_name: str(profile.clinic_name),
    clinic_address: str(profile.clinic_address),
    signature: null,
    logo: null,
    show_str_on_report: profile.show_str_on_report ?? true,

    // Fisioterapis klinis / supervisor
    str_number: str(clinician?.str_number),
    str_expires_at: str(clinician?.str_expires_at),
    str_document: null,
    sip_number: str(clinician?.sip_number),
    sip_location: str(clinician?.sip_location),
    education_level: str(clinician?.education_level),
    education_institution: str(clinician?.education_institution),
    graduation_year: str(clinician?.graduation_year),
    experience_years: str(clinician?.experience_years),
    workplace: str(clinician?.workplace),
    position: str(clinician?.position),
    specialties: clinician?.specialties ?? [],
    certifications: certifications.map((c) => ({
      id: c.id,
      name: str(c.name),
      issuer: str(c.issuer),
      year: str(c.year),
      expires_at: str(c.expires_at),
    })),

    // Mahasiswa
    university: str(student?.university),
    study_program: str(student?.study_program),
    enrollment_year: str(student?.enrollment_year),
    campus_email: str(student?.campus_email),
    academic_status: student?.academic_status ?? 'Mahasiswa aktif',
    student_card: null,
    current_rotation: str(student?.current_rotation),
    practice_site: str(student?.practice_site),
    rotation_start: str(student?.rotation_start),
    rotation_end: str(student?.rotation_end),
    interests: student?.interests ?? [],
    supervisor_email: str(supervision?.email),
    require_supervisor_approval: student?.require_supervisor_approval ?? true,
  });

  const { data, setData, errors } = form;
  const hasErrors = Object.keys(errors).length > 0;

  const submit = () => {
    // File dikirim multipart; Laravel membaca PATCH lewat _method.
    form.transform((d) => ({
      ...d,
      _method: 'patch',
      remind_notifications: d.remind_notifications ? 1 : 0,
      show_str_on_report: d.show_str_on_report ? 1 : 0,
      require_supervisor_approval: d.require_supervisor_approval ? 1 : 0,
    }));

    form.post(PROFILE_URL.page, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: onSaved,
    });
  };

  const cancel = () => {
    form.reset();
    form.clearErrors();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Profile Saya</h1>
          <p className="text-sm text-slate-500">
            {isStudent
              ? 'Lengkapi data akademik dan stase agar pembimbing dapat memantau kasus Anda.'
              : 'Kelola identitas, kredensial, dan data yang tampil di laporan pasien.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={cancel}
            disabled={!form.isDirty || form.processing}
            className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Batalkan
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={form.processing}
            className="h-11 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
          >
            {form.processing ? 'Menyimpan...' : 'Simpan perubahan'}
          </button>
        </div>
      </div>

      {/* Umpan balik */}
      {status === 'profile-updated' && !hasErrors && (
        <div role="status" className="rounded-xl bg-emerald-100 px-5 py-3 text-sm font-semibold text-emerald-700">
          Perubahan profile tersimpan.
        </div>
      )}
      {hasErrors && (
        <div role="alert" className="rounded-xl bg-red-100 px-5 py-3 text-sm font-semibold text-red-700">
          Ada isian yang perlu diperbaiki. Periksa kolom yang ditandai merah.
        </div>
      )}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <SummaryCard
          data={data}
          setData={setData}
          profile={profile}
          clinician={clinician}
          student={student}
          completeness={completeness}
          stats={stats}
          errors={errors}
          isStudent={isStudent}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <PersonalSection data={data} setData={setData} errors={errors} isStudent={isStudent} />

          {isStudent ? (
            <>
              <AcademicSection data={data} setData={setData} errors={errors} student={student} options={options} />
              <RotationSection
                data={data}
                setData={setData}
                errors={errors}
                supervision={supervision}
                options={options}
              />
            </>
          ) : (
            <>
              <LegalSection data={data} setData={setData} errors={errors} clinician={clinician} />
              <ClinicalSection data={data} setData={setData} errors={errors} options={options} />
              <CertificationsSection data={data} setData={setData} errors={errors} />
              <ReportIdentitySection data={data} setData={setData} errors={errors} profile={profile} />
            </>
          )}

          <div className="flex flex-wrap items-stretch gap-6">
            <SecurityCard status={status} />
            <PreferencesCard data={data} setData={setData} errors={errors} isStudent={isStudent} />
          </div>

          <DangerZone />
        </div>
      </div>
    </div>
  );
}

export default function Profile(props) {
  // Setelah berhasil menyimpan, form dibuat ulang dari data terbaru server
  // (file yang dipilih dikosongkan, status "belum disimpan" direset).
  const [version, setVersion] = useState(0);

  return (
    <AppLayout title="Profile">
      <ProfileForm key={version} {...props} onSaved={() => setVersion((v) => v + 1)} />
    </AppLayout>
  );
}