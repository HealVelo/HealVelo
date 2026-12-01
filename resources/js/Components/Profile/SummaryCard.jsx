import { useRef } from 'react';
import { Camera, Check } from 'lucide-react';
import { Pill, initials, useObjectUrl } from './ui';

export default function SummaryCard({ data, profile, completeness, stats, errorAvatar, onAvatarChange, isStudent }) {
  const avatarInput = useRef(null);
  const preview = useObjectUrl(data.avatar);
  const avatarSrc = preview || profile.avatar_url;

  const fullName = [data.name, isStudent ? null : data.title].filter(Boolean).join(', ');
  const subtitle = isStudent
    ? [data.study_program, data.university].filter(Boolean).join(', ') || 'Mahasiswa Fisioterapi'
    : data.workplace || 'Fisioterapis Klinis';

  return (
    <section className="flex w-full shrink-0 flex-col gap-5 rounded-md border border-slate-200 bg-white p-5 lg:w-76">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative h-20 w-20">
          {avatarSrc ? (
            <img src={avatarSrc} alt="Foto profil" className="h-20 w-20 rounded-full object-cover border border-slate-200" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-2xl font-bold text-white">
              {initials(data.name)}
            </div>
          )}
          <button
            type="button"
            aria-label="Ganti foto profil"
            onClick={() => avatarInput.current?.click()}
            className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white hover:bg-slate-800"
          >
            <Camera size={14} aria-hidden="true" />
          </button>
          <input
            ref={avatarInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => onAvatarChange?.(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="min-w-0 max-w-full">
          <div className="truncate text-base font-bold text-slate-900">{fullName || 'Nama belum diisi'}</div>
          <div className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</div>
        </div>

        {errorAvatar && (
          <span role="alert" className="text-[11px] font-medium text-rose-600">
            {errorAvatar}
          </span>
        )}

        <div className="flex flex-wrap justify-center gap-1.5">
          {isStudent ? <Pill tone="cyan">Mahasiswa</Pill> : <Pill tone="blue">Supervisor / Klinisi</Pill>}
        </div>
      </div>

      {/* Kelengkapan Profile */}
      <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-slate-900">Kelengkapan Profile</span>
          <span className="font-mono text-blue-600">{completeness.percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>
        <ul className="flex flex-col gap-1.5 text-xs text-slate-600">
          {completeness.items.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              {item.done ? (
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check size={10} strokeWidth={3.5} aria-hidden="true" />
                </span>
              ) : (
                <span className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-slate-300" />
              )}
              <span className="truncate">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Statistik Akun Pengguna */}
      <div className="border-t border-slate-100 pt-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            [stats.patients ?? 0, 'Pasien'],
            [stats.assessments ?? 0, 'Asesmen'],
            [stats.reports ?? 0, 'Laporan'],
          ].map(([value, label]) => (
            <div key={label} className="rounded bg-slate-50 py-2 text-center">
              <div className="text-base font-bold font-mono text-slate-900">{value}</div>
              <div className="text-[11px] text-slate-500">{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400">Ringkasan data Anda</p>
      </div>
    </section>
  );
}
