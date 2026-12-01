import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';
import { FieldGrid, Section, TextField } from './ui';

export default function PersonalSection({
  data,
  onFieldChange,
  onFieldBlur,
  getError,
  isStudent,
  supervisors = [],
  initialIdentifier = '',
  maskedIdentifier = '',
}) {
  const [revealId, setRevealId] = useState(false);
  const [editingId, setEditingId] = useState(
    () => Boolean(getError('identifier_number') || getError('identifier_password'))
  );

  const idLabel = isStudent ? 'NIM' : 'NIP / NIK';
  const idChanged =
    String(data.identifier_number || '').trim() !== String(initialIdentifier || '').trim();

  const supervisorOptions = supervisors.map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  const handleToggleEditId = () => {
    if (editingId) {
      setEditingId(false);
      onFieldChange('identifier_number', initialIdentifier);
      onFieldChange('identifier_password', '');
    } else {
      setEditingId(true);
    }
  };

  return (
    <Section title="Identitas & Kontak">
      <FieldGrid>
        <TextField
          label="Nama lengkap"
          required
          value={data.name}
          onChange={(e) => onFieldChange('name', e.target.value)}
          onBlur={() => onFieldBlur('name')}
          error={getError('name')}
          autoComplete="name"
        />

        <TextField
          label="Email"
          required
          type="email"
          value={data.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          onBlur={() => onFieldBlur('email')}
          error={getError('email')}
          autoComplete="email"
        />

        {/* NIM / NIP Terproteksi (Masking + Konfirmasi Kata Sandi Saat Diubah) */}
        <div className="flex flex-col gap-1 sm:col-span-2">
          <div className="flex items-center justify-between">
            <label htmlFor="profile-identifier" className="text-xs font-semibold text-slate-700">
              {idLabel} <span className="text-rose-600 font-bold">*</span>
            </label>
            <button
              type="button"
              onClick={handleToggleEditId}
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              {editingId ? 'Batal ubah' : `Ubah ${idLabel}`}
            </button>
          </div>

          {!editingId ? (
            <div className="flex h-10 items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate font-mono text-xs sm:text-sm font-semibold text-slate-800">
                  {revealId ? (data.identifier_number || '-') : (maskedIdentifier || '-')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRevealId((v) => !v)}
                aria-label={revealId ? `Sembunyikan ${idLabel}` : `Lihat ${idLabel}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-800"
              >
                {revealId ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
              <div>
                <input
                  id="profile-identifier"
                  type="text"
                  value={data.identifier_number}
                  onChange={(e) => onFieldChange('identifier_number', e.target.value)}
                  onBlur={() => onFieldBlur('identifier_number')}
                  aria-invalid={Boolean(getError('identifier_number'))}
                  className={`h-10 w-full rounded-md border px-3 font-mono text-xs sm:text-sm outline-none transition-colors ${
                    getError('identifier_number')
                      ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                      : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                  }`}
                />
                {getError('identifier_number') && (
                  <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                    {getError('identifier_number')}
                  </span>
                )}
              </div>

              {idChanged && (
                <div>
                  <label htmlFor="profile-identifier-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata sandi saat ini untuk konfirmasi <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <Lock size={14} className="pointer-events-none absolute left-3 text-slate-400" aria-hidden="true" />
                    <input
                      id="profile-identifier-password"
                      type="password"
                      value={data.identifier_password}
                      onChange={(e) => onFieldChange('identifier_password', e.target.value)}
                      onBlur={() => onFieldBlur('identifier_password')}
                      placeholder="Masukkan kata sandi akun Anda"
                      autoComplete="current-password"
                      aria-invalid={Boolean(getError('identifier_password'))}
                      className={`h-10 w-full rounded-md border pl-9 pr-3 text-xs sm:text-sm outline-none transition-colors ${
                        getError('identifier_password')
                          ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                          : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
                      }`}
                    />
                  </div>
                  {getError('identifier_password') && (
                    <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
                      {getError('identifier_password')}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {!editingId && getError('identifier_number') && (
            <span role="alert" className="text-[11px] font-medium text-rose-600">
              {getError('identifier_number')}
            </span>
          )}
        </div>

        {isStudent ? (
          <SearchableSelect
            label="Dosen pembimbing klinis"
            required
            className="sm:col-span-2"
            options={supervisorOptions}
            value={data.supervisor_id}
            onChange={(val) => onFieldChange('supervisor_id', val)}
            onBlur={() => onFieldBlur('supervisor_id')}
            placeholder="Ketik nama pembimbing..."
            error={getError('supervisor_id')}
          />
        ) : (
          <TextField
            label="Gelar"
            value={data.title}
            onChange={(e) => onFieldChange('title', e.target.value)}
            onBlur={() => onFieldBlur('title')}
            error={getError('title')}
            placeholder="mis. S.Tr.Ftr / Ftr"
          />
        )}

        <TextField
          label="Nomor WhatsApp"
          value={data.phone}
          onChange={(e) => onFieldChange('phone', e.target.value)}
          onBlur={() => onFieldBlur('phone')}
          error={getError('phone')}
          inputMode="tel"
          placeholder="+62 812 3456 7890"
        />

        <TextField
          label="Kota domisili"
          value={data.city}
          onChange={(e) => onFieldChange('city', e.target.value)}
          onBlur={() => onFieldBlur('city')}
          error={getError('city')}
        />
      </FieldGrid>
    </Section>
  );
}
