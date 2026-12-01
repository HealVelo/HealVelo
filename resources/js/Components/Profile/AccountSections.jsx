import { useMemo, useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import { Check, Eye, EyeOff, Shield, Trash2 } from 'lucide-react';
import { PROFILE_URL, Section, TextField, inputBaseClass, inputStateClass } from './ui';
import {
  validatePassword,
  validatePasswordConfirm,
  validateRequired,
} from '@/utils/validation';

const ghostButton =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 ' +
  'hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

/* ------------------------------------------------------------------ */
/* Keamanan Akun                                                       */
/* ------------------------------------------------------------------ */

export function SecurityCard({ status }) {
  const [open, setOpen] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const form = useForm({
    current_password: '',
    password: '',
    password_confirmation: '',
  });

  const rules = useMemo(() => {
    const pwd = form.data.password || '';
    return {
      hasMinLength: pwd.length >= 8,
      hasUpper: /[A-Z]/.test(pwd),
      hasLower: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      isMatching: pwd.length > 0 && pwd === form.data.password_confirmation,
    };
  }, [form.data.password, form.data.password_confirmation]);

  const validateField = (field, value, allData = form.data) => {
    if (field === 'current_password') return validateRequired(value, 'Kata sandi saat ini');
    if (field === 'password') return validatePassword(value, 'Kata sandi baru');
    if (field === 'password_confirmation') return validatePasswordConfirm(allData.password, value);
    return '';
  };

  const handleChange = (field, value) => {
    const nextData = { ...form.data, [field]: value };
    form.setData(field, value);
    form.clearErrors(field);

    if (touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value, nextData),
      }));
    }

    if (field === 'password' && (touched.password_confirmation || clientErrors.password_confirmation)) {
      setClientErrors((prev) => ({
        ...prev,
        password_confirmation: validatePasswordConfirm(value, nextData.password_confirmation),
      }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({
      ...prev,
      [field]: validateField(field, form.data[field]),
    }));
  };

  const errFor = (field) => clientErrors[field] || form.errors[field] || '';

  const submit = (e) => {
    e.preventDefault();
    const nextErrors = {
      current_password: validateField('current_password', form.data.current_password),
      password: validateField('password', form.data.password),
      password_confirmation: validateField('password_confirmation', form.data.password_confirmation),
    };
    setTouched({ current_password: true, password: true, password_confirmation: true });
    setClientErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    form.put(PROFILE_URL.password, {
      preserveScroll: true,
      errorBag: 'updatePassword',
      onSuccess: () => {
        form.reset();
        setTouched({});
        setClientErrors({});
        setOpen(false);
      },
    });
  };

  return (
    <Section title="Keamanan Akun">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
            <Shield size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-slate-900">Kata sandi</div>
            <div className="text-[11px] text-slate-500">Perbarui kata sandi secara berkala</div>
          </div>
        </div>
        <button
          type="button"
          className={ghostButton}
          onClick={() => {
            setOpen((v) => !v);
            form.clearErrors();
            setClientErrors({});
          }}
        >
          {open ? 'Batal' : 'Ubah'}
        </button>
      </div>

      {status === 'password-updated' && !open && (
        <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
          Kata sandi berhasil diperbarui.
        </div>
      )}

      {open && (
        <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 rounded-md border border-slate-200 bg-slate-50 p-4">
          <TextField
            label="Kata sandi saat ini"
            required
            type={showPwd ? 'text' : 'password'}
            autoComplete="current-password"
            value={form.data.current_password}
            onChange={(e) => handleChange('current_password', e.target.value)}
            onBlur={() => handleBlur('current_password')}
            error={errFor('current_password')}
          />

          <TextField
            label="Kata sandi baru"
            required
            type={showPwd ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.data.password}
            onChange={(e) => handleChange('password', e.target.value)}
            onBlur={() => handleBlur('password')}
            error={errFor('password')}
          />

          <TextField
            label="Ulangi kata sandi baru"
            required
            type={showPwd ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.data.password_confirmation}
            onChange={(e) => handleChange('password_confirmation', e.target.value)}
            onBlur={() => handleBlur('password_confirmation')}
            error={errFor('password_confirmation')}
          />

          <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
            {[
              [rules.hasMinLength, 'Min. 8 karakter'],
              [rules.hasUpper, 'Huruf besar (A-Z)'],
              [rules.hasLower, 'Huruf kecil (a-z)'],
              [rules.hasNumber, 'Angka (0-9)'],
            ].map(([met, label]) => (
              <div
                key={label}
                className={`flex items-center gap-1.5 ${met ? 'text-emerald-700 font-medium' : 'text-slate-400'}`}
              >
                <Check size={12} className={`shrink-0 ${met ? 'text-emerald-600' : 'text-slate-300'}`} aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showPwd ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              <span>{showPwd ? 'Sembunyikan sandi' : 'Lihat sandi'}</span>
            </button>

            <button
              type="submit"
              disabled={form.processing}
              className="h-9 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {form.processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-semibold text-slate-900">Sesi & Perangkat Aktif</div>
          <div className="text-[11px] text-slate-500">Lihat dan keluarkan perangkat lain</div>
        </div>
        <Link href="/settings" className={ghostButton}>
          Kelola
        </Link>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Ekspor & Hapus Akun                                                 */
/* ------------------------------------------------------------------ */

export function DangerZone() {
  const [confirming, setConfirming] = useState(false);
  const [clientError, setClientError] = useState('');
  const form = useForm({ password: '' });

  const destroy = (e) => {
    e.preventDefault();
    const err = validateRequired(form.data.password, 'Kata sandi konfirmasi');
    if (err) {
      setClientError(err);
      return;
    }

    form.delete(PROFILE_URL.page, {
      preserveScroll: true,
      onFinish: () => form.reset('password'),
    });
  };

  const pwdError = clientError || form.errors.password;

  return (
    <section className="flex flex-col gap-4 rounded-md border border-rose-200 bg-rose-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="text-sm font-bold text-rose-800">Ekspor & Hapus Akun</div>
          <div className="mt-0.5 text-xs text-slate-600">
            Unduh salinan data profile atau hapus akun secara permanen.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={PROFILE_URL.export} className={ghostButton}>
            Unduh Data Saya
          </a>
          <button
            type="button"
            onClick={() => {
              setConfirming((v) => !v);
              setClientError('');
              form.clearErrors();
            }}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Hapus Akun</span>
          </button>
        </div>
      </div>

      {confirming && (
        <form onSubmit={destroy} noValidate className="flex flex-wrap items-end gap-3 border-t border-rose-200 pt-3">
          <div className="flex min-w-56 flex-1 basis-64 flex-col gap-1">
            <label htmlFor="delete-password" className="text-xs font-semibold text-slate-700">
              Kata sandi konfirmasi <span className="text-rose-600 font-bold">*</span>
            </label>
            <input
              id="delete-password"
              type="password"
              className={`${inputBaseClass} ${inputStateClass(Boolean(pwdError))}`}
              value={form.data.password}
              onChange={(e) => {
                form.setData('password', e.target.value);
                form.clearErrors('password');
                setClientError('');
              }}
              onBlur={() => setClientError(validateRequired(form.data.password, 'Kata sandi konfirmasi'))}
              autoComplete="current-password"
            />
            {pwdError && (
              <span role="alert" className="text-[11px] font-medium text-rose-600">
                {pwdError}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={form.processing}
            className="h-10 rounded-md bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            Hapus Permanen
          </button>
        </form>
      )}
    </section>
  );
}
