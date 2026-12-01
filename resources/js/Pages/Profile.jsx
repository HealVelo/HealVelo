import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import SummaryCard from '@/Components/Profile/SummaryCard';
import PersonalSection from '@/Components/Profile/PersonalSection';
import { ClinicianSection, ReportIdentitySection } from '@/Components/Profile/ClinicianSections';
import { AcademicSection } from '@/Components/Profile/StudentSections';
import { DangerZone, SecurityCard } from '@/Components/Profile/AccountSections';
import { PROFILE_URL } from '@/Components/Profile/ui';
import {
  validateEmail,
  validateEnrollmentYear,
  validateFile,
  validateIdentifier,
  validateName,
  validatePhone,
  validateRequired,
} from '@/utils/validation';

const str = (v) => v ?? '';

const FILE_RULES = {
  avatar: { maxMb: 2, acceptMimes: ['image/jpeg', 'image/png', 'image/webp'], label: 'Foto profil' },
  signature: { maxMb: 1, acceptMimes: ['image/png'], label: 'Tanda tangan' },
  logo: { maxMb: 2, acceptMimes: ['image/jpeg', 'image/png', 'image/webp'], label: 'Logo klinik' },
  str_document: { maxMb: 2, acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'], label: 'Dokumen STR' },
  student_card: { maxMb: 2, acceptMimes: ['application/pdf', 'image/jpeg', 'image/png'], label: 'KTM' },
};

function ProfileForm({
  user,
  profile,
  clinician,
  student,
  supervisors = [],
  completeness,
  stats,
  options,
  status,
  onSaved,
}) {
  const isStudent = profile.role_type === 'student';
  const initialIdentifier = str(user.identifier_number);

  const [activeTab, setActiveTab] = useState('identitas');
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const form = useForm({
    // Akun inti & kontak
    name: str(user.name),
    email: str(user.email),
    identifier_number: initialIdentifier,
    identifier_password: '',
    supervisor_id: str(user.supervisor_id),
    title: str(profile.title),
    phone: str(profile.phone),
    city: str(profile.city),
    avatar: null,

    // Mahasiswa (opsional)
    university: str(student?.university),
    study_program: str(student?.study_program),
    enrollment_year: str(student?.enrollment_year),
    current_rotation: str(student?.current_rotation),
    practice_site: str(student?.practice_site),
    student_card: null,

    // Supervisor / Klinisi & Laporan PDF (opsional)
    str_number: str(clinician?.str_number),
    str_expires_at: str(clinician?.str_expires_at),
    sip_number: str(clinician?.sip_number),
    education_level: str(clinician?.education_level),
    workplace: str(clinician?.workplace),
    str_document: null,
    report_name: str(profile.report_name),
    clinic_name: str(profile.clinic_name),
    clinic_address: str(profile.clinic_address),
    signature: null,
    logo: null,
    show_str_on_report: profile.show_str_on_report ?? true,
  });

  const { data, setData, errors, clearErrors } = form;

  const validateField = (field, value, currentData = data) => {
    const idLabel = isStudent ? 'NIM' : 'NIP / NIK';
    switch (field) {
      case 'name':
        return validateName(value);
      case 'email':
        return validateEmail(value);
      case 'identifier_number':
        return validateIdentifier(value, idLabel);
      case 'identifier_password': {
        const changed = String(currentData.identifier_number || '').trim() !== initialIdentifier.trim();
        return changed ? validateRequired(value, 'Kata sandi konfirmasi') : '';
      }
      case 'supervisor_id':
        return isStudent ? validateRequired(value, 'Pembimbing klinis') : '';
      case 'phone':
        return validatePhone(value);
      case 'enrollment_year':
        return validateEnrollmentYear(value);
      case 'avatar':
      case 'signature':
      case 'logo':
      case 'str_document':
      case 'student_card':
        return validateFile(value, FILE_RULES[field]);
      default:
        return '';
    }
  };

  const handleFieldChange = (field, value) => {
    const nextData = { ...data, [field]: value };
    setData(field, value);
    clearErrors(field);

    if (FILE_RULES[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value, nextData) }));
      return;
    }

    if (touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value, nextData) }));
    }

    if (field === 'identifier_number') {
      const changed = String(value || '').trim() !== initialIdentifier.trim();
      setClientErrors((prev) => ({
        ...prev,
        identifier_password:
          changed && (touched.identifier_password || prev.identifier_password)
            ? validateRequired(nextData.identifier_password, 'Kata sandi konfirmasi')
            : '',
      }));
    }
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({ ...prev, [field]: validateField(field, data[field]) }));
  };

  const getError = (field) => clientErrors[field] || errors[field] || '';

  const mergedErrors = { ...errors };
  Object.entries(clientErrors).forEach(([k, v]) => {
    if (v) mergedErrors[k] = v;
  });
  const hasErrors = Object.values(mergedErrors).some(Boolean);

  const tab1Fields = ['name', 'email', 'identifier_number', 'identifier_password', 'supervisor_id', 'title', 'phone', 'city', 'avatar'];
  const tab2Fields = [
    'university', 'study_program', 'enrollment_year', 'current_rotation', 'practice_site', 'student_card',
    'str_number', 'str_expires_at', 'sip_number', 'education_level', 'workplace', 'str_document',
    'report_name', 'clinic_name', 'clinic_address', 'signature', 'logo',
  ];
  const tabHasError = {
    identitas: tab1Fields.some((f) => Boolean(mergedErrors[f])),
    peran: tab2Fields.some((f) => Boolean(mergedErrors[f])),
  };

  const submit = () => {
    const fieldsToCheck = ['name', 'email', 'identifier_number', 'identifier_password', 'supervisor_id', 'phone', 'enrollment_year', 'avatar', 'signature', 'logo', 'str_document', 'student_card'];
    const nextErrors = {};
    const nextTouched = {};

    fieldsToCheck.forEach((f) => {
      nextTouched[f] = true;
      nextErrors[f] = validateField(f, data[f]);
    });

    setTouched((prev) => ({ ...prev, ...nextTouched }));
    setClientErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      if (tab1Fields.some((f) => Boolean(nextErrors[f]))) {
        setActiveTab('identitas');
      } else if (tab2Fields.some((f) => Boolean(nextErrors[f]))) {
        setActiveTab('peran');
      }
      return;
    }

    form.transform((d) => ({
      ...d,
      _method: 'patch',
      show_str_on_report: d.show_str_on_report ? 1 : 0,
    }));

    form.post(PROFILE_URL.page, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: onSaved,
      onError: (serverErr) => {
        if (tab1Fields.some((f) => Boolean(serverErr[f]))) {
          setActiveTab('identitas');
        } else if (tab2Fields.some((f) => Boolean(serverErr[f]))) {
          setActiveTab('peran');
        }
      },
    });
  };

  const cancel = () => {
    form.reset();
    form.clearErrors();
    setClientErrors({});
    setTouched({});
  };

  const tabs = [
    { id: 'identitas', label: 'Identitas & Kontak', hasError: tabHasError.identitas },
    { id: 'peran', label: isStudent ? 'Akademik & Stase' : 'Kredensial & Laporan', hasError: tabHasError.peran },
    { id: 'keamanan', label: 'Keamanan Akun', hasError: false },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Profile Saya</h1>
        {activeTab !== 'keamanan' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={!form.isDirty || form.processing}
              className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Batalkan
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={form.processing}
              className="h-9 rounded-md bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {form.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        )}
      </div>

      {/* Feedback */}
      {status === 'profile-updated' && !hasErrors && (
        <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          Perubahan profile berhasil disimpan.
        </div>
      )}
      {hasErrors && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          Ada isian yang belum valid. Periksa kolom yang ditandai merah.
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <SummaryCard
          data={data}
          profile={profile}
          completeness={completeness}
          stats={stats}
          errorAvatar={getError('avatar')}
          onAvatarChange={(file) => handleFieldChange('avatar', file)}
          isStudent={isStudent}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {/* Tab Switcher Ringkas */}
          <div className="flex flex-wrap gap-1.5 rounded-md border border-slate-200 bg-white p-1.5" role="tablist">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.hasError && (
                    <span
                      className={`h-2 w-2 rounded-full ${active ? 'bg-white' : 'bg-rose-500'}`}
                      aria-label="Ada error pada tab ini"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'identitas' && (
            <PersonalSection
              data={data}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
              getError={getError}
              isStudent={isStudent}
              supervisors={supervisors}
              initialIdentifier={initialIdentifier}
              maskedIdentifier={user.identifier_masked}
            />
          )}

          {activeTab === 'peran' && (
            isStudent ? (
              <AcademicSection
                data={data}
                onFieldChange={handleFieldChange}
                onFieldBlur={handleFieldBlur}
                getError={getError}
                student={student}
                options={options}
              />
            ) : (
              <>
                <ClinicianSection
                  data={data}
                  onFieldChange={handleFieldChange}
                  onFieldBlur={handleFieldBlur}
                  getError={getError}
                  clinician={clinician}
                  options={options}
                />
                <ReportIdentitySection
                  data={data}
                  onFieldChange={handleFieldChange}
                  onFieldBlur={handleFieldBlur}
                  getError={getError}
                  profile={profile}
                />
              </>
            )
          )}

          {activeTab === 'keamanan' && (
            <>
              <SecurityCard status={status} />
              <DangerZone />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Profile(props) {
  const [version, setVersion] = useState(0);

  return (
    <AppLayout title="Profile">
      <ProfileForm key={version} {...props} onSaved={() => setVersion((v) => v + 1)} />
    </AppLayout>
  );
}
