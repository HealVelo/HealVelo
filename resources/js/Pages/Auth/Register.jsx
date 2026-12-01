import React, { useState, useMemo } from 'react';
import { useForm, Head, Link } from '@inertiajs/react';
import { Activity, Eye, EyeOff, Check, ChevronDown } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';
import {
  validateEmail,
  validateIdentifier,
  validateName,
  validatePassword,
  validatePasswordConfirm,
  validateRequired,
} from '@/utils/validation';

export default function Register({ supervisors = [] }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const { data, setData, post, processing, errors, clearErrors } = useForm({
    name: '',
    email: '',
    role: 'mahasiswa',
    identifier_number: '',
    supervisor_id: supervisors[0]?.id ? String(supervisors[0].id) : '',
    password: '',
    password_confirmation: '',
  });

  const supervisorOptions = useMemo(
    () => supervisors.map((s) => ({ value: String(s.id), label: s.name })),
    [supervisors]
  );

  const rules = useMemo(() => {
    const pwd = data.password || '';
    return {
      hasMinLength: pwd.length >= 8,
      hasUpper: /[A-Z]/.test(pwd),
      hasLower: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      isMatching: pwd.length > 0 && pwd === data.password_confirmation,
    };
  }, [data.password, data.password_confirmation]);

  const validateField = (field, value, currentData = data) => {
    const roleLabel = currentData.role === 'mahasiswa' ? 'NIM' : 'NIP / NIK';
    switch (field) {
      case 'name':
        return validateName(value);
      case 'identifier_number':
        return validateIdentifier(value, roleLabel);
      case 'supervisor_id':
        return currentData.role === 'mahasiswa'
          ? validateRequired(value, 'Dosen pembimbing klinis')
          : '';
      case 'email':
        return validateEmail(value);
      case 'password':
        return validatePassword(value);
      case 'password_confirmation':
        return validatePasswordConfirm(currentData.password, value);
      default:
        return '';
    }
  };

  const handleChange = (field, value) => {
    const nextData = { ...data, [field]: value };
    setData(field, value);
    clearErrors(field);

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

    if (field === 'role') {
      setClientErrors((prev) => ({
        ...prev,
        identifier_number:
          touched.identifier_number || prev.identifier_number
            ? validateIdentifier(nextData.identifier_number, value === 'mahasiswa' ? 'NIM' : 'NIP / NIK')
            : '',
        supervisor_id: value === 'mahasiswa' ? prev.supervisor_id : '',
      }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({
      ...prev,
      [field]: validateField(field, data[field]),
    }));
  };

  const errFor = (field) => clientErrors[field] || errors[field] || '';

  const handleSubmit = (e) => {
    e.preventDefault();

    const nextErrors = {
      name: validateField('name', data.name),
      identifier_number: validateField('identifier_number', data.identifier_number),
      supervisor_id: validateField('supervisor_id', data.supervisor_id),
      email: validateField('email', data.email),
      password: validateField('password', data.password),
      password_confirmation: validateField('password_confirmation', data.password_confirmation),
    };

    setTouched({
      name: true,
      identifier_number: true,
      supervisor_id: true,
      email: true,
      password: true,
      password_confirmation: true,
    });
    setClientErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    post('/register');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <Head title="Daftar Akun - HealVelo" />

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-md p-6">
        <div className="mb-5 pb-4 border-b border-slate-200 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
            <Activity size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">Daftar Akun</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Nama Lengkap */}
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap <span className="text-rose-600 font-bold">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              value={data.name}
              onChange={(e) => handleChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              placeholder="Nama lengkap & gelar"
              autoComplete="name"
              aria-invalid={Boolean(errFor('name'))}
              className={`w-full h-10 px-3 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                errFor('name')
                  ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                  : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
              }`}
            />
            {errFor('name') && (
              <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                {errFor('name')}
              </span>
            )}
          </div>

          {/* Peran & NIM/NIP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-role" className="block text-xs font-semibold text-slate-700 mb-1">
                Peran <span className="text-rose-600 font-bold">*</span>
              </label>
              <div className="relative flex items-center">
                <select
                  id="reg-role"
                  value={data.role}
                  onChange={(e) => handleChange('role', e.target.value)}
                  className="w-full h-10 appearance-none pl-3 pr-8 text-xs sm:text-sm border border-slate-300 rounded-md outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white cursor-pointer"
                >
                  <option value="mahasiswa">Mahasiswa</option>
                  <option value="supervisor">Dosen / CI</option>
                </select>
                <span className="pointer-events-none absolute right-2.5 flex h-5 w-5 items-center justify-center text-slate-400">
                  <ChevronDown size={15} aria-hidden="true" />
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="reg-identifier" className="block text-xs font-semibold text-slate-700 mb-1">
                {data.role === 'mahasiswa' ? 'NIM' : 'NIP / NIK'}{' '}
                <span className="text-rose-600 font-bold">*</span>
              </label>
              <input
                id="reg-identifier"
                type="text"
                value={data.identifier_number}
                onChange={(e) => handleChange('identifier_number', e.target.value)}
                onBlur={() => handleBlur('identifier_number')}
                placeholder={data.role === 'mahasiswa' ? 'J120220...' : '198703...'}
                aria-invalid={Boolean(errFor('identifier_number'))}
                className={`w-full h-10 px-3 text-xs sm:text-sm font-mono border rounded-md outline-none transition-colors ${
                  errFor('identifier_number')
                    ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                }`}
              />
              {errFor('identifier_number') && (
                <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                  {errFor('identifier_number')}
                </span>
              )}
            </div>
          </div>

          {/* Dosen Pembimbing Klinis (Mahasiswa) */}
          {data.role === 'mahasiswa' && (
            <SearchableSelect
              id="reg-supervisor"
              label="Dosen Pembimbing Klinis"
              required
              options={supervisorOptions}
              value={data.supervisor_id}
              onChange={(val) => handleChange('supervisor_id', val)}
              onBlur={() => handleBlur('supervisor_id')}
              placeholder="Ketik nama pembimbing..."
              error={errFor('supervisor_id')}
            />
          )}

          {/* Email */}
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email <span className="text-rose-600 font-bold">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              value={data.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              placeholder="nama@student.ums.ac.id"
              autoComplete="email"
              aria-invalid={Boolean(errFor('email'))}
              className={`w-full h-10 px-3 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                errFor('email')
                  ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                  : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
              }`}
            />
            {errFor('email') && (
              <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                {errFor('email')}
              </span>
            )}
          </div>

          {/* Kata Sandi & Konfirmasi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi <span className="text-rose-600 font-bold">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={data.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="Min. 8 karakter"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errFor('password'))}
                  className={`w-full h-10 pl-3 pr-10 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                    errFor('password')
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
                  {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
              {errFor('password') && (
                <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                  {errFor('password')}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="reg-password-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
                Ulangi Sandi <span className="text-rose-600 font-bold">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="reg-password-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={data.password_confirmation}
                  onChange={(e) => handleChange('password_confirmation', e.target.value)}
                  onBlur={() => handleBlur('password_confirmation')}
                  placeholder="Ulangi kata sandi"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errFor('password_confirmation'))}
                  className={`w-full h-10 pl-3 pr-10 text-xs sm:text-sm border rounded-md outline-none transition-colors ${
                    errFor('password_confirmation')
                      ? 'border-rose-500 bg-rose-50 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                      : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:text-slate-700"
                  tabIndex={-1}
                  aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi' : 'Lihat konfirmasi'}
                >
                  {showConfirmPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
              {errFor('password_confirmation') && (
                <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                  {errFor('password_confirmation')}
                </span>
              )}
            </div>
          </div>

          {/* Checklist Syarat Sandi */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1.5 text-[11px]">
            <span className="font-semibold text-slate-600 block">Syarat Kata Sandi</span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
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
                  <Check size={13} className={`shrink-0 ${met ? 'text-emerald-600' : 'text-slate-300'}`} aria-hidden="true" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            {data.password_confirmation && (
              <div
                className={`pt-1.5 border-t border-slate-200 flex items-center gap-1.5 ${
                  rules.isMatching ? 'text-emerald-700 font-medium' : 'text-rose-600'
                }`}
              >
                <Check
                  size={13}
                  className={`shrink-0 ${rules.isMatching ? 'text-emerald-600' : 'text-rose-500'}`}
                  aria-hidden="true"
                />
                <span>{rules.isMatching ? 'Konfirmasi kata sandi cocok' : 'Konfirmasi belum sesuai'}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-50"
          >
            {processing ? 'Mendaftarkan...' : 'Daftar'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
          Sudah punya akun?{' '}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
