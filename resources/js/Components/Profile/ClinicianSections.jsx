import { useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { ChipGroup, FieldGrid, FileBox, PROFILE_URL, Pill, Section, SelectField, TextField, ToggleRow } from './ui';

/* ------------------------------------------------------------------ */
/* Legalitas praktik                                                   */
/* ------------------------------------------------------------------ */

export function LegalSection({ data, setData, errors, clinician }) {
  const status = clinician?.verification_status;
  const badge =
    status === 'verified' ? (
      <Pill tone="green">Terverifikasi</Pill>
    ) : status === 'rejected' ? (
      <Pill tone="red">Ditolak, unggah ulang dokumen</Pill>
    ) : (
      <Pill tone="amber">Menunggu verifikasi</Pill>
    );

  return (
    <Section title="Legalitas praktik" description="Dipakai untuk verifikasi dan dicetak pada laporan resmi." badge={badge}>
      <FieldGrid>
        <TextField
          label="Nomor STR"
          value={data.str_number}
          onChange={(e) => setData('str_number', e.target.value)}
          error={errors.str_number}
          help="Surat Tanda Registrasi Fisioterapis"
        />
        <TextField
          label="Masa berlaku STR"
          type="date"
          value={data.str_expires_at}
          onChange={(e) => setData('str_expires_at', e.target.value)}
          error={errors.str_expires_at}
        />
        <TextField
          label="Nomor SIP"
          value={data.sip_number}
          onChange={(e) => setData('sip_number', e.target.value)}
          error={errors.sip_number}
          help="Surat Izin Praktik di tempat utama"
        />
        <TextField
          label="Lokasi SIP"
          value={data.sip_location}
          onChange={(e) => setData('sip_location', e.target.value)}
          error={errors.sip_location}
        />
      </FieldGrid>

      <FileBox
        label="Dokumen STR"
        hint="PDF atau JPG, maksimal 2 MB"
        accept=".pdf,image/png,image/jpeg"
        file={data.str_document}
        existingName={clinician?.has_str_document ? 'Dokumen STR tersimpan' : undefined}
        existingUrl={clinician?.has_str_document ? PROFILE_URL.document('str') : undefined}
        onChange={(file) => setData('str_document', file)}
        error={errors.str_document}
      />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Profile klinis                                                      */
/* ------------------------------------------------------------------ */

export function ClinicalSection({ data, setData, errors, options }) {
  return (
    <Section title="Profile klinis" description="Latar belakang pendidikan dan tempat Anda berpraktik.">
      <FieldGrid>
        <SelectField
          label="Pendidikan terakhir"
          value={data.education_level}
          onChange={(e) => setData('education_level', e.target.value)}
          error={errors.education_level}
          options={options.education_levels}
        />
        <TextField
          label="Institusi lulusan"
          value={data.education_institution}
          onChange={(e) => setData('education_institution', e.target.value)}
          error={errors.education_institution}
        />
        <TextField
          label="Tahun lulus"
          type="number"
          inputMode="numeric"
          value={data.graduation_year}
          onChange={(e) => setData('graduation_year', e.target.value)}
          error={errors.graduation_year}
        />
        <TextField
          label="Pengalaman klinis (tahun)"
          type="number"
          inputMode="numeric"
          min="0"
          value={data.experience_years}
          onChange={(e) => setData('experience_years', e.target.value)}
          error={errors.experience_years}
        />
        <TextField
          label="Tempat praktik utama"
          value={data.workplace}
          onChange={(e) => setData('workplace', e.target.value)}
          error={errors.workplace}
        />
        <TextField
          label="Peran"
          value={data.position}
          onChange={(e) => setData('position', e.target.value)}
          error={errors.position}
        />
      </FieldGrid>

      <div className="flex flex-col gap-2.5">
        <div className="text-xs font-semibold text-slate-600">Bidang keahlian (pilih lebih dari satu)</div>
        <ChipGroup options={options.specialties} value={data.specialties} onChange={(v) => setData('specialties', v)} />
        {errors.specialties && <span className="text-xs font-medium text-red-600">{errors.specialties}</span>}
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Sertifikasi dan pelatihan                                           */
/* ------------------------------------------------------------------ */

function certStatus(expiresAt) {
  if (!expiresAt) return <Pill tone="gray">Tanpa masa berlaku</Pill>;

  const now = new Date();
  const end = new Date(expiresAt);
  const months = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth());

  if (end < now) return <Pill tone="red">Kedaluwarsa</Pill>;
  if (months <= 6) return <Pill tone="amber">Berakhir {Math.max(months, 1)} bulan lagi</Pill>;
  return <Pill tone="green">Aktif sampai {end.getFullYear()}</Pill>;
}

const emptyCert = { name: '', issuer: '', year: '', expires_at: '' };

export function CertificationsSection({ data, setData, errors }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(emptyCert);

  const add = () => {
    if (!draft.name.trim()) return;
    setData('certifications', [...data.certifications, { id: null, ...draft }]);
    setDraft(emptyCert);
    setAdding(false);
  };

  const remove = (index) =>
    setData(
      'certifications',
      data.certifications.filter((_, i) => i !== index),
    );

  return (
    <Section
      title="Sertifikasi dan pelatihan"
      description="Kursus, workshop, dan sertifikat keahlian."
      action={
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="h-10 rounded-xl bg-violet-100 px-4 text-sm font-semibold text-violet-700 hover:bg-violet-200/70"
        >
          {adding ? 'Tutup' : '+ Tambah sertifikat'}
        </button>
      }
    >
      {adding && (
        <div className="flex flex-col gap-4 rounded-2xl bg-violet-50 p-4">
          <FieldGrid>
            <TextField
              label="Nama sertifikat"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <TextField
              label="Penyelenggara"
              value={draft.issuer}
              onChange={(e) => setDraft({ ...draft, issuer: e.target.value })}
            />
            <TextField
              label="Tahun"
              type="number"
              inputMode="numeric"
              value={draft.year}
              onChange={(e) => setDraft({ ...draft, year: e.target.value })}
            />
            <TextField
              label="Berlaku sampai (opsional)"
              type="date"
              value={draft.expires_at}
              onChange={(e) => setDraft({ ...draft, expires_at: e.target.value })}
            />
          </FieldGrid>
          <div>
            <button
              type="button"
              onClick={add}
              className="h-10 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Tambahkan ke daftar
            </button>
          </div>
        </div>
      )}

      {data.certifications.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
          <FileText size={18} aria-hidden="true" />
          Belum ada sertifikat. Tambahkan kursus atau pelatihan yang pernah Anda ikuti.
        </div>
      ) : (
        <ul className="flex flex-col">
          {data.certifications.map((cert, index) => (
            <li
              key={cert.id ?? `new-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-4"
            >
              <div className="min-w-0 flex-1 basis-60">
                <div className="text-sm font-semibold text-slate-900">{cert.name}</div>
                <div className="text-sm text-slate-500">{[cert.issuer, cert.year].filter(Boolean).join(', ')}</div>
                {errors[`certifications.${index}.name`] && (
                  <div className="text-xs font-medium text-red-600">{errors[`certifications.${index}.name`]}</div>
                )}
              </div>
              {certStatus(cert.expires_at)}
              <button
                type="button"
                aria-label={`Hapus ${cert.name}`}
                onClick={() => remove(index)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Identitas pada laporan PDF                                          */
/* ------------------------------------------------------------------ */

export function ReportIdentitySection({ data, setData, errors, profile }) {
  const version = encodeURIComponent(profile.updated_at ?? '');

  return (
    <Section title="Identitas pada laporan PDF" description="Dipakai otomatis di hasil akhir Physio Kit.">
      <FieldGrid>
        <TextField
          label="Nama tercetak"
          value={data.report_name}
          onChange={(e) => setData('report_name', e.target.value)}
          error={errors.report_name}
        />
        <TextField
          label="Nama klinik"
          value={data.clinic_name}
          onChange={(e) => setData('clinic_name', e.target.value)}
          error={errors.clinic_name}
        />
        <TextField
          className="sm:col-span-2"
          label="Alamat klinik"
          value={data.clinic_address}
          onChange={(e) => setData('clinic_address', e.target.value)}
          error={errors.clinic_address}
        />
        <FileBox
          variant="tile"
          label="Tanda tangan"
          accept="image/png"
          emptyText="Unggah PNG transparan"
          file={data.signature}
          existingUrl={profile.has_signature ? `${PROFILE_URL.document('signature')}?v=${version}` : undefined}
          onChange={(f) => setData('signature', f)}
          error={errors.signature}
        />
        <FileBox
          variant="tile"
          label="Logo klinik"
          accept="image/png,image/jpeg,image/webp"
          emptyText="Unggah logo"
          file={data.logo}
          existingUrl={profile.has_logo ? `${PROFILE_URL.document('logo')}?v=${version}` : undefined}
          onChange={(f) => setData('logo', f)}
          error={errors.logo}
        />
      </FieldGrid>

      <ToggleRow
        title="Cetak nomor STR di laporan"
        description="Nomor tampil di bawah tanda tangan."
        checked={data.show_str_on_report}
        onChange={(v) => setData('show_str_on_report', v)}
      />
    </Section>
  );
}