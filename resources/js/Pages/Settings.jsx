import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Monitor, Smartphone } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Pill, Section, SelectField, TextAreaField, TextField, ToggleRow } from '@/Components/Profile/ui';
import { validateRequired } from '@/utils/validation';

const SETTINGS_URL = {
  page: '/settings',
  sessions: '/settings/sessions',
  devices: '/pengaturan/perangkat',
};

const ghostButton =
  'inline-flex h-9 items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 ' +
  'hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

const STATUS_MESSAGES = {
  'settings-updated': 'Pengaturan tersimpan.',
  'sessions-revoked': 'Semua perangkat lain sudah dikeluarkan.',
  'session-revoked': 'Perangkat tersebut sudah dikeluarkan.',
};

function SessionsSection({ sessions, supported }) {
  const [open, setOpen] = useState(false);
  const [clientPwdError, setClientPwdError] = useState('');
  const form = useForm({ password: '' });

  const others = sessions.filter((s) => !s.current);

  const revokeOthers = (e) => {
    e.preventDefault();
    const err = validateRequired(form.data.password, 'Kata sandi konfirmasi');
    if (err) {
      setClientPwdError(err);
      return;
    }

    form.delete(SETTINGS_URL.sessions, {
      preserveScroll: true,
      errorBag: 'logoutOthers',
      onSuccess: () => {
        form.reset();
        setClientPwdError('');
        setOpen(false);
      },
    });
  };

  const revokeOne = (key) => {
    if (!window.confirm('Keluarkan perangkat ini?')) return;
    router.delete(`${SETTINGS_URL.sessions}/${key}`, { preserveScroll: true });
  };

  const pwdError = clientPwdError || form.errors.password;

  return (
    <Section
      title="Keamanan & Sesi"
      action={
        <a href={SETTINGS_URL.devices} className={ghostButton}>
          Kelola Perangkat Terdaftar
        </a>
      }
    >
      {!supported ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Daftar sesi membutuhkan driver sesi database aktif.
        </div>
      ) : (
        <>
          <ul className="flex flex-col">
            {sessions.map((s) => {
              const Icon = s.mobile ? Smartphone : Monitor;
              return (
                <li
                  key={s.key}
                  className="flex flex-wrap items-center gap-3 border-t border-slate-100 py-3.5 first:border-t-0 first:pt-0"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">{s.device}</div>
                    <div className="text-[11px] text-slate-500">
                      {s.ip ?? 'IP tidak diketahui'} &middot; {s.current ? 'Aktif sekarang' : s.last_active}
                    </div>
                  </div>
                  {s.current ? (
                    <Pill tone="green">Perangkat ini</Pill>
                  ) : (
                    <button type="button" className={ghostButton} onClick={() => revokeOne(s.key)}>
                      Keluarkan
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {others.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">{others.length} perangkat lain sedang masuk.</span>
                <button
                  type="button"
                  className={ghostButton}
                  onClick={() => {
                    setOpen((v) => !v);
                    setClientPwdError('');
                    form.clearErrors();
                  }}
                >
                  {open ? 'Batal' : 'Keluar Semua Perangkat Lain'}
                </button>
              </div>

              {open && (
                <form
                  onSubmit={revokeOthers}
                  noValidate
                  className="flex flex-wrap items-end gap-3 rounded-md border border-slate-200 bg-slate-50 p-4"
                >
                  <TextField
                    className="min-w-56 flex-1 basis-64"
                    label="Kata sandi konfirmasi"
                    required
                    type="password"
                    autoComplete="current-password"
                    value={form.data.password}
                    onChange={(e) => {
                      form.setData('password', e.target.value);
                      form.clearErrors('password');
                      setClientPwdError('');
                    }}
                    onBlur={() => setClientPwdError(validateRequired(form.data.password, 'Kata sandi konfirmasi'))}
                    error={pwdError}
                  />
                  <button
                    type="submit"
                    disabled={form.processing}
                    className="h-10 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {form.processing ? 'Memproses...' : 'Keluarkan Semua'}
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </Section>
  );
}

function SettingsForm({ settings, options, sessions, sessionsSupported, isStudent, status }) {
  const form = useForm({
    report_paper_size: settings.report_paper_size ?? 'A4',
    report_show_logo: !!settings.report_show_logo,
    report_show_signature: !!settings.report_show_signature,
    report_footer: settings.report_footer ?? '',
    per_page: String(settings.per_page ?? 10),
    landing_page: settings.landing_page ?? 'dashboard',
    notify_report_ready: !!settings.notify_report_ready,
    notify_evaluation_due: !!settings.notify_evaluation_due,
    notify_new_student: !!settings.notify_new_student,
    notify_via_email: !!settings.notify_via_email,
  });

  const { data, setData, errors } = form;
  const hasErrors = Object.keys(errors).length > 0;

  const save = () => {
    form.patch(SETTINGS_URL.page, {
      preserveScroll: true,
      onSuccess: () => form.setDefaults(),
    });
  };

  const cancel = () => {
    form.reset();
    form.clearErrors();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Pengaturan</h1>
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
            onClick={save}
            disabled={!form.isDirty || form.processing}
            className="h-9 rounded-md bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {form.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </div>

      {STATUS_MESSAGES[status] && !hasErrors && (
        <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          {STATUS_MESSAGES[status]}
        </div>
      )}
      {hasErrors && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          Ada isian yang belum valid. Periksa kolom yang ditandai merah.
        </div>
      )}

      {/* 1. Default Laporan PDF */}
      <Section title="Default Laporan PDF">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Ukuran kertas"
            required
            value={data.report_paper_size}
            onChange={(e) => setData('report_paper_size', e.target.value)}
            error={errors.report_paper_size}
            placeholder="Pilih ukuran"
            options={options.paper_sizes}
          />
          <div className="hidden sm:block" />
          <TextAreaField
            className="sm:col-span-2"
            label="Catatan kaki laporan"
            value={data.report_footer}
            onChange={(e) => setData('report_footer', e.target.value)}
            error={errors.report_footer}
            maxLength={200}
            help={`${data.report_footer.length}/200 karakter`}
          />
        </div>
        <div className="flex flex-col gap-3.5 border-t border-slate-100 pt-4">
          <ToggleRow
            title="Tampilkan logo klinik"
            checked={data.report_show_logo}
            onChange={(v) => setData('report_show_logo', v)}
          />
          <ToggleRow
            title="Tampilkan tanda tangan"
            checked={data.report_show_signature}
            onChange={(v) => setData('report_show_signature', v)}
          />
        </div>
      </Section>

      {/* 2. Tampilan Daftar */}
      <Section title="Tampilan & Navigasi">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Baris per halaman (Patients)"
            required
            value={data.per_page}
            onChange={(e) => setData('per_page', e.target.value)}
            error={errors.per_page}
            placeholder="Pilih jumlah"
            options={options.per_page.map((n) => ({ value: String(n), label: `${n} baris` }))}
          />
          <SelectField
            label="Halaman pertama setelah login"
            required
            value={data.landing_page}
            onChange={(e) => setData('landing_page', e.target.value)}
            error={errors.landing_page}
            placeholder="Pilih halaman..."
            options={options.landing_pages}
          />
        </div>
      </Section>

      {/* 3. Notifikasi */}
      <Section title="Notifikasi">
        <div className="flex flex-col gap-3.5">
          <ToggleRow
            title="Laporan ICF siap"
            checked={data.notify_report_ready}
            onChange={(v) => setData('notify_report_ready', v)}
          />
          <div className="border-t border-slate-100 pt-3.5">
            <ToggleRow
              title="Pengingat evaluasi pasien"
              checked={data.notify_evaluation_due}
              onChange={(v) => setData('notify_evaluation_due', v)}
            />
          </div>
          <div className="border-t border-slate-100 pt-3.5">
            <ToggleRow
              title={isStudent ? 'Tinjauan pembimbing' : 'Mahasiswa bimbingan baru'}
              checked={data.notify_new_student}
              onChange={(v) => setData('notify_new_student', v)}
            />
          </div>
          <div className="border-t border-slate-100 pt-3.5">
            <ToggleRow
              title="Kirim salinan lewat email"
              checked={data.notify_via_email}
              onChange={(v) => setData('notify_via_email', v)}
            />
          </div>
        </div>
      </Section>

      {/* 4. Keamanan dan Sesi */}
      <SessionsSection sessions={sessions} supported={sessionsSupported} />
    </div>
  );
}

export default function Settings(props) {
  return (
    <AppLayout title="Settings">
      <SettingsForm {...props} />
    </AppLayout>
  );
}
