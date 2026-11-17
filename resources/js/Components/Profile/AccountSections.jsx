import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { PROFILE_URL, Section, SelectField, TextField, ToggleRow, inputClass } from './ui';

const ghostButton =
  'inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 ' +
  'hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

/* ------------------------------------------------------------------ */
/* Keamanan akun                                                       */
/* ------------------------------------------------------------------ */

export function SecurityCard({ status }) {
  const [open, setOpen] = useState(false);
  const form = useForm({ current_password: '', password: '', password_confirmation: '' });

  const submit = (e) => {
    e.preventDefault();
    form.put(PROFILE_URL.password, {
      preserveScroll: true,
      errorBag: 'updatePassword',
      onSuccess: () => {
        form.reset();
        setOpen(false);
      },
    });
  };

  return (
    <Section title="Keamanan akun" className="min-w-0 flex-1 basis-72">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">Kata sandi</div>
          <div className="text-sm text-slate-500">Ubah secara berkala</div>
        </div>
        <button type="button" className={ghostButton} onClick={() => setOpen((v) => !v)}>
          {open ? 'Batal' : 'Ubah'}
        </button>
      </div>

      {status === 'password-updated' && !open && (
        <div role="status" className="rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-700">
          Kata sandi berhasil diubah.
        </div>
      )}

      {open && (
        <form onSubmit={submit} className="flex flex-col gap-3.5 rounded-2xl bg-violet-50 p-4">
          <TextField
            label="Kata sandi saat ini"
            type="password"
            autoComplete="current-password"
            value={form.data.current_password}
            onChange={(e) => form.setData('current_password', e.target.value)}
            error={form.errors.current_password}
          />
          <TextField
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            value={form.data.password}
            onChange={(e) => form.setData('password', e.target.value)}
            error={form.errors.password}
          />
          <TextField
            label="Ulangi kata sandi baru"
            type="password"
            autoComplete="new-password"
            value={form.data.password_confirmation}
            onChange={(e) => form.setData('password_confirmation', e.target.value)}
            error={form.errors.password_confirmation}
          />
          <div>
            <button
              type="submit"
              disabled={form.processing}
              className="h-10 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              Simpan kata sandi
            </button>
          </div>
        </form>
      )}

      {/* Belum diimplementasikan: ditampilkan nonaktif agar tata letak sesuai desain. */}
      <div className="border-t border-slate-100 pt-4">
        <ToggleRow title="Verifikasi dua langkah" description="Segera hadir" checked={false} disabled onChange={() => {}} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <div className="text-sm font-semibold text-slate-900">Sesi aktif</div>
          <div className="text-sm text-slate-500">Segera hadir</div>
        </div>
        <button type="button" className={ghostButton} disabled>
          Kelola
        </button>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Preferensi                                                          */
/* ------------------------------------------------------------------ */

export function PreferencesCard({ data, setData, errors, isStudent }) {
  return (
    <Section title="Preferensi" className="min-w-0 flex-1 basis-72">
      <SelectField
        label="Bahasa antarmuka"
        value={data.locale}
        onChange={(e) => setData('locale', e.target.value)}
        error={errors.locale}
        placeholder="Pilih bahasa"
        options={[
          { value: 'id', label: 'Indonesia' },
          { value: 'en', label: 'English' },
        ]}
      />
      <SelectField
        label="Zona waktu"
        value={data.timezone}
        onChange={(e) => setData('timezone', e.target.value)}
        error={errors.timezone}
        placeholder="Pilih zona waktu"
        options={[
          { value: 'Asia/Jakarta', label: 'WIB (UTC+7)' },
          { value: 'Asia/Makassar', label: 'WITA (UTC+8)' },
          { value: 'Asia/Jayapura', label: 'WIT (UTC+9)' },
        ]}
      />
      <div className="border-t border-slate-100 pt-4">
        <ToggleRow
          title={isStudent ? 'Pengingat logbook' : 'Pengingat kontrol pasien'}
          description={isStudent ? 'Notifikasi tiap akhir shift' : 'Email sehari sebelum jadwal'}
          checked={data.remind_notifications}
          onChange={(v) => setData('remind_notifications', v)}
        />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Hapus akun                                                          */
/* ------------------------------------------------------------------ */

export function DangerZone() {
  const [confirming, setConfirming] = useState(false);
  const form = useForm({ password: '' });

  const destroy = (e) => {
    e.preventDefault();
    form.delete(PROFILE_URL.page, {
      preserveScroll: true,
      onFinish: () => form.reset('password'),
    });
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72">
          <div className="text-sm font-semibold text-red-700">Hapus akun</div>
          <div className="mt-1 text-sm text-slate-600">
            Data profile akan dihapus permanen. Unduh salinan data Anda lebih dulu.
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a href={PROFILE_URL.export} className={ghostButton}>
            Unduh data saya
          </a>
          <button
            type="button"
            onClick={() => setConfirming((v) => !v)}
            className="h-10 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
          >
            Hapus akun
          </button>
        </div>
      </div>

      {confirming && (
        <form onSubmit={destroy} className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-56 flex-1 basis-64 flex-col gap-1.5">
            <label htmlFor="delete-password" className="text-xs font-semibold text-slate-600">
              Masukkan kata sandi untuk konfirmasi
            </label>
            <input
              id="delete-password"
              type="password"
              className={inputClass}
              value={form.data.password}
              onChange={(e) => form.setData('password', e.target.value)}
              autoComplete="current-password"
            />
            {form.errors.password && (
              <span role="alert" className="text-xs font-medium text-red-600">
                {form.errors.password}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={form.processing}
            className="h-11 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            Hapus permanen
          </button>
        </form>
      )}
    </section>
  );
}