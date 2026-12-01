import React, { useState } from 'react';
import { useForm, Head, Link } from '@inertiajs/react';
import { Activity, Eye, EyeOff } from 'lucide-react';
import { validateEmail, validateRequired } from '@/utils/validation';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const { data, setData, post, processing, errors, clearErrors } = useForm({
    email: '',
    password: '',
    remember: false,
  });

  const validateField = (field, value) => {
    if (field === 'email') return validateEmail(value);
    if (field === 'password') return validateRequired(value, 'Kata sandi');
    return '';
  };

  const handleChange = (field, value) => {
    setData(field, value);
    clearErrors(field);
    if (touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({ ...prev, [field]: validateField(field, data[field]) }));
  };

  const emailError = clientErrors.email || errors.email;
  const passwordError = clientErrors.password || errors.password;

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {
      email: validateField('email', data.email),
      password: validateField('password', data.password),
    };
    setTouched({ email: true, password: true });
    setClientErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      return;
    }

    post('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <Head title="Masuk - HealVelo" />

      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-md p-6">
        <div className="mb-5 pb-4 border-b border-slate-200 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
            <Activity size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">Masuk Akun</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email <span className="text-rose-600 font-bold">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              value={data.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              placeholder="nama@student.ums.ac.id"
              autoComplete="email"
              autoFocus
              aria-invalid={Boolean(emailError)}
              className={`w-full h-10 px-3 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                emailError
                  ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                  : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
              }`}
            />
            {emailError && (
              <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                {emailError}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi <span className="text-rose-600 font-bold">*</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={data.password}
                onChange={(e) => handleChange('password', e.target.value)}
                onBlur={() => handleBlur('password')}
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                aria-invalid={Boolean(passwordError)}
                className={`w-full h-10 pl-3 pr-10 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                  passwordError
                    ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:text-slate-700"
                tabIndex={-1}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
            {passwordError && (
              <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                {passwordError}
              </span>
            )}
          </div>

          <div className="flex items-center pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600">
              <input
                type="checkbox"
                checked={data.remember}
                onChange={(e) => setData('remember', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Ingat sesi saya</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-50"
          >
            {processing ? 'Memverifikasi...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
          Belum punya akun?{' '}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Daftar
          </Link>
        </div>
      </div>
    </div>
  );
}
