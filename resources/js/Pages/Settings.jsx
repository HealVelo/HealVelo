import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Monitor, Smartphone } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { Pill, Section, SelectField, TextAreaField, TextField, ToggleRow } from '@/Components/Profile/ui';

// Proyek ini tidak memakai Ziggy (route()), jadi URL ditulis langsung.
const SETTINGS_URL = {
  page: '/settings',
  sessions: '/settings/sessions',
};

const ghostButton =
  'inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 ' +
  'hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

const STATUS_MESSAGES = {
  'settings-updated': 'Pengaturan tersimpan.',
  'sessions-revoked': 'Semua perangkat lain sudah dikeluarkan.',
  'session-revoked': 'Perangkat tersebut sudah dikeluarkan.',
};

/* ------------------------------------------------------------------ */
/* Perangkat yang sedang login                                         */
/* ------------------------------------------------------------------ */

function SessionsSection({ sessions, supported }) {
  const [open, setOpen] = useState(false);
  const form = useForm({ password: '' });

  const others = sessions.filter((s) => !s.current);

  const revokeOthers = (e) => {
    e.preventDefault();
    form.delete(SETTINGS_URL.sessions, {
      preserveScroll: true,
      errorBag: 'logoutOthers',
      onSuccess: () => {
        form.reset();
        setOpen(false);
      },
    });
  };

  const revokeOne = (key) => {
    if (!window.confirm('Keluarkan perangkat ini?')) return;
    router.delete(`${SETTINGS_URL.sessions}/${key}`, { preserveScroll: true });
  };

  return (
    <Section
      title="Keamanan dan sesi"
      description="Perangkat yang sedang masuk ke akun Anda. Keluarkan perangkat yang tidak Anda kenali."
    >
      {!supported ? (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-700">
          Daftar perangkat membutuhkan <code className="font-semibold">SESSION_DRIVER=database</code> di file{' '}
          <code className="font-semibold">.env</code>. Setelah diubah, jalankan{' '}
          <code className="font-semibold">php artisan config:clear</code> lalu login ulang.
        </div>
      ) : (
        <>
          <ul className="flex flex-col">
            {sessions.map((s) => {
              const Icon = s.mobile ? Smartphone : Monitor;
              return (
                <li
                  key={s.key}
                  className="flex flex-wrap items-center gap-4 border-t border-slate-100 py-4 first:border-t-0 first:pt-0"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="text-sm font-semibold text-slate-900">{s.device}</div>
                    <div className="text-xs text-slate-500">
                      {s.ip ?? 'IP tidak diketahui'} &middot; {s.current ? 'aktif sekarang' : s.last_active}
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
            <div className="flex flex-col gap-4 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-slate-600">
                  {others.length} perangkat lain sedang masuk.
                </div>
                <button type="button" className={ghostButton} onClick={() => setOpen((v) => !v)}>
                  {open ? 'Batal' : 'Keluar dari semua perangkat lain'}
                </button>
              </div>

              {open && (
                <form onSubmit={revokeOthers} className="flex flex-wrap items-end gap-3 rounded-2xl bg-violet-50 p-4">
                  <TextField
                    className="min-w-56 flex-1 basis-64"
                    label="Masukkan kata sandi untuk konfirmasi"
                    type="password"
                    autoComplete="current-password"
                    value={form.data.password}
                    onChange={(e) => form.setData('password', e.target.value)}
                    error={form.errors.password}
                  />
                  <button
                    type="submit"
                    disabled={form.processing}
                    className="h-11 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                  >
                    Keluarkan semua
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

/* ------------------------------------------------------------------ */
/* Halaman Settings                                                    */
/* ------------------------------------------------------------------ */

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
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Pengaturan</h1>
          <p className="text-sm text-slate-500">Atur default laporan, tampilan daftar, notifikasi, dan keamanan akun.</p>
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
            onClick={save}
            disabled={!form.isDirty || form.processing}
            className="h-11 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
          >
            {form.processing ? 'Menyimpan...' : 'Simpan pengaturan'}
          </button>
        </div>
      </div>

      {/* Umpan balik */}
      {STATUS_MESSAGES[status] && !hasErrors && (
        <div role="status" className="rounded-xl bg-emerald-100 px-5 py-3 text-sm font-semibold text-emerald-700">
          {STATUS_MESSAGES[status]}
        </div>
      )}
      {hasErrors && (
        <div role="alert" className="rounded-xl bg-red-100 px-5 py-3 text-sm font-semibold text-red-700">
          Ada isian yang perlu diperbaiki. Periksa kolom yang ditandai merah.
        </div>
      )}

      {/* 1. Default laporan PDF */}
      <Section
        title="Default laporan PDF"
        description="Dipakai di lembar Treatment Plan. Nama, STR, dan tanda tangan diatur di menu Profile."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Ukuran kertas"
            value={data.report_paper_size}
            onChange={(e) => setData('report_paper_size', e.target.value)}
            error={errors.report_paper_size}
            placeholder="Pilih ukuran"
            options={options.paper_sizes}
          />
          <div className="hidden sm:block" />
          <TextAreaField
            className="sm:col-span-2"
            label="Catatan kaki laporan (opsional)"
            value={data.report_footer}
            onChange={(e) => setData('report_footer', e.target.value)}
            error={errors.report_footer}
            maxLength={200}
            help={`${data.report_footer.length}/200 karakter. Contoh: Laporan ini bersifat rahasia.`}
          />
        </div>
        <div className="flex flex-col gap-4 border-t border-slate-100 pt-5">
          <ToggleRow
            title="Tampilkan logo klinik"
            description="Logo diunggah di Profile (khusus supervisor)."
            checked={data.report_show_logo}
            onChange={(v) => setData('report_show_logo', v)}
          />
          <ToggleRow
            title="Tampilkan tanda tangan"
            description="Tanda tangan diunggah di Profile (khusus supervisor)."
            checked={data.report_show_signature}
            onChange={(v) => setData('report_show_signature', v)}
          />
        </div>
      </Section>

      {/* 2. Tampilan daftar */}
      <Section title="Tampilan daftar" description="Berlaku untuk akun Anda di semua perangkat.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Baris per halaman (daftar Patients)"
            value={data.per_page}
            onChange={(e) => setData('per_page', e.target.value)}
            error={errors.per_page}
            placeholder="Pilih jumlah"
            options={options.per_page.map((n) => ({ value: String(n), label: `${n} baris` }))}
          />
          <SelectField
            label="Halaman pertama setelah login"
            value={data.landing_page}
            onChange={(e) => setData('landing_page', e.target.value)}
            error={errors.landing_page}
            placeholder="Pilih halaman"
            options={options.landing_pages}
          />
        </div>
      </Section>

      {/* 3. Notifikasi */}
      <Section
        title="Notifikasi"
        description="Pilih kejadian yang ingin Anda terima. Pilihan tersimpan sekarang; pengiriman notifikasi akan mengikuti saat fiturnya dihubungkan."
      >
        <div className="flex flex-col gap-4">
          <ToggleRow
            title="Laporan siap"
            description="Saat analisis ICF dan Treatment Plan selesai dibuat."
            checked={data.notify_report_ready}
            onChange={(v) => setData('notify_report_ready', v)}
          />
          <div className="border-t border-slate-100 pt-4">
            <ToggleRow
              title="Pengingat evaluasi"
              description="Saat sesi evaluasi progres pasien sudah waktunya."
              checked={data.notify_evaluation_due}
              onChange={(v) => setData('notify_evaluation_due', v)}
            />
          </div>
          <div className="border-t border-slate-100 pt-4">
            <ToggleRow
              title={isStudent ? 'Tinjauan dari pembimbing' : 'Mahasiswa bimbingan baru'}
              description={
                isStudent
                  ? 'Saat pembimbing menyetujui atau memberi catatan pada laporan Anda.'
                  : 'Saat mahasiswa menautkan akun ke Anda atau mengirim laporan untuk ditinjau.'
              }
              checked={data.notify_new_student}
              onChange={(v) => setData('notify_new_student', v)}
            />
          </div>
          <div className="border-t border-slate-100 pt-4">
            <ToggleRow
              title="Kirim juga lewat email"
              description="Salinan notifikasi dikirim ke email akun Anda."
              checked={data.notify_via_email}
              onChange={(v) => setData('notify_via_email', v)}
            />
          </div>
        </div>
      </Section>

      {/* 4. Keamanan dan sesi (form sendiri, terpisah dari tombol Simpan) */}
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