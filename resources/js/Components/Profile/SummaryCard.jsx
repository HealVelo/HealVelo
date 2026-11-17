import { useRef } from 'react';
import { Camera, Check } from 'lucide-react';
import { Pill, initials, useObjectUrl } from './ui';

export default function SummaryCard({ data, setData, profile, clinician, student, completeness, stats, errors, isStudent }) {
  const avatarInput = useRef(null);
  const preview = useObjectUrl(data.avatar);
  const avatarSrc = preview || profile.avatar_url;

  const fullName = [data.name, isStudent ? null : data.title].filter(Boolean).join(', ');
  const subtitle = isStudent
    ? [data.study_program, data.university].filter(Boolean).join(', ') || 'Mahasiswa fisioterapi'
    : data.workplace || 'Fisioterapis klinis';

  let verifyBadge;
  if (isStudent) {
    verifyBadge = student?.campus_email_verified ? (
      <Pill tone="green">
        <Check size={13} strokeWidth={3} aria-hidden="true" />
        Email kampus terverifikasi
      </Pill>
    ) : (
      <Pill tone="amber">Email kampus belum terverifikasi</Pill>
    );
  } else {
    const status = clinician?.verification_status;
    verifyBadge =
      status === 'verified' ? (
        <Pill tone="green">
          <Check size={13} strokeWidth={3} aria-hidden="true" />
          STR terverifikasi
        </Pill>
      ) : status === 'rejected' ? (
        <Pill tone="red">STR ditolak</Pill>
      ) : (
        <Pill tone="amber">STR menunggu verifikasi</Pill>
      );
  }

  const done = student?.clinical_hours_done ?? 0;
  const target = student?.clinical_hours_target ?? 500;
  const hoursPercent = Math.min(100, Math.round((done / target) * 100));

  return (
    <section className="flex w-full shrink-0 flex-col gap-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:w-80">
      {/* Identitas */}
      <div className="flex flex-col items-center gap-3.5 text-center">
        <div className="relative h-24 w-24">
          {avatarSrc ? (
            <img src={avatarSrc} alt="Foto profil" className="h-24 w-24 rounded-full object-cover" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-linear-to-br from-violet-600 to-sky-500 text-3xl font-semibold text-white">
              {initials(data.name)}
            </div>
          )}
          <button
            type="button"
            aria-label="Ganti foto profil"
            onClick={() => avatarInput.current?.click()}
            className="absolute -bottom-0.5 -right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-white bg-slate-900 text-white"
          >
            <Camera size={15} aria-hidden="true" />
          </button>
          <input
            ref={avatarInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => setData('avatar', e.target.files?.[0] ?? null)}
          />
        </div>

        <div>
          <div className="text-xl font-semibold text-slate-900">{fullName || 'Nama belum diisi'}</div>
          <div className="mt-1 text-sm text-slate-500">{subtitle}</div>
        </div>

        {errors.avatar && <span className="text-xs font-medium text-red-600">{errors.avatar}</span>}

        <div className="flex flex-wrap justify-center gap-2">
          {isStudent ? <Pill tone="cyan">Mahasiswa fisioterapi</Pill> : <Pill tone="violet">Fisioterapis klinis</Pill>}
          {verifyBadge}
        </div>
      </div>

      {/* Kelengkapan */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-between text-sm font-semibold">
          <span className="text-slate-900">Kelengkapan profile</span>
          <span className="text-violet-600">{completeness.percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-linear-to-r from-violet-600 to-sky-500"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>
        <ul className="flex flex-col gap-2 text-sm text-slate-600">
          {completeness.items.map((item) => (
            <li key={item.label} className="flex items-center gap-2.5">
              {item.done ? (
                <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check size={11} strokeWidth={4} aria-hidden="true" />
                </span>
              ) : (
                <span className="inline-block h-[18px] w-[18px] rounded-full border-2 border-slate-300" />
              )}
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      {/* Jam praktik (mahasiswa) */}
      {isStudent && (
        <div className="flex flex-col gap-2.5 rounded-2xl bg-violet-50 p-4">
          <div className="flex justify-between text-sm font-semibold">
            <span className="text-slate-900">Jam praktik klinik</span>
            <span className="text-violet-600">
              {done} / {target} jam
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-violet-100">
            <div className="h-full rounded-full bg-violet-600" style={{ width: `${hoursPercent}%` }} />
          </div>
        </div>
      )}

      {/* Statistik sistem */}
      <div className="border-t border-slate-100 pt-5">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            [stats.patients, 'Pasien'],
            [stats.assessments, 'Asesmen'],
            [stats.reports, 'Laporan'],
          ].map(([value, label]) => (
            <div key={label} className="text-center">
              <div className="text-xl font-semibold text-slate-900">{value}</div>
              <div className="text-xs text-slate-500">{label}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-400">Total di seluruh sistem</p>
      </div>
    </section>
  );
}