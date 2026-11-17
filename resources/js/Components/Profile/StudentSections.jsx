import { ChipGroup, FieldGrid, FileBox, PROFILE_URL, Pill, Section, SelectField, TextField, ToggleRow, initials } from './ui';

/* ------------------------------------------------------------------ */
/* Data akademik                                                       */
/* ------------------------------------------------------------------ */

export function AcademicSection({ data, setData, errors, student, options }) {
  return (
    <Section
      title="Data akademik"
      description="Dipakai untuk verifikasi status mahasiswa aktif."
      badge={<Pill tone="green">{data.academic_status || 'Mahasiswa aktif'}</Pill>}
    >
      <FieldGrid>
        <TextField
          label="Universitas"
          value={data.university}
          onChange={(e) => setData('university', e.target.value)}
          error={errors.university}
          required
        />
        <SelectField
          label="Program studi"
          value={data.study_program}
          onChange={(e) => setData('study_program', e.target.value)}
          error={errors.study_program}
          options={options.study_programs}
        />
        <TextField
          label="Tahun angkatan"
          type="number"
          inputMode="numeric"
          value={data.enrollment_year}
          onChange={(e) => setData('enrollment_year', e.target.value)}
          error={errors.enrollment_year}
        />
        <TextField
          label="Email kampus"
          type="email"
          value={data.campus_email}
          onChange={(e) => setData('campus_email', e.target.value)}
          error={errors.campus_email}
          help="Dipakai untuk verifikasi status mahasiswa"
        />
        <TextField
          className="sm:col-span-2"
          label="Status"
          value={data.academic_status}
          onChange={(e) => setData('academic_status', e.target.value)}
          error={errors.academic_status}
          placeholder="mis. Mahasiswa aktif, semester 9"
        />
      </FieldGrid>

      <FileBox
        label="Kartu tanda mahasiswa (KTM)"
        hint="JPG atau PDF, maksimal 2 MB"
        accept=".pdf,image/png,image/jpeg"
        file={data.student_card}
        existingName={student?.has_student_card ? 'KTM tersimpan' : undefined}
        existingUrl={student?.has_student_card ? PROFILE_URL.document('student-card') : undefined}
        onChange={(file) => setData('student_card', file)}
        error={errors.student_card}
      />
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Praktik klinik dan pembimbing                                       */
/* ------------------------------------------------------------------ */

export function RotationSection({ data, setData, errors, supervision, options }) {
  return (
    <Section
      title="Praktik klinik dan pembimbing"
      description="Stase yang sedang berjalan. Pembimbing dapat meninjau asesmen dan laporan Anda."
    >
      <FieldGrid>
        <TextField
          label="Stase saat ini"
          value={data.current_rotation}
          onChange={(e) => setData('current_rotation', e.target.value)}
          error={errors.current_rotation}
        />
        <TextField
          label="Lahan praktik"
          value={data.practice_site}
          onChange={(e) => setData('practice_site', e.target.value)}
          error={errors.practice_site}
        />
        <TextField
          label="Mulai"
          type="date"
          value={data.rotation_start}
          onChange={(e) => setData('rotation_start', e.target.value)}
          error={errors.rotation_start}
        />
        <TextField
          label="Selesai"
          type="date"
          value={data.rotation_end}
          onChange={(e) => setData('rotation_end', e.target.value)}
          error={errors.rotation_end}
        />
        <TextField
          className="sm:col-span-2"
          label="Email pembimbing klinis"
          type="email"
          value={data.supervisor_email}
          onChange={(e) => setData('supervisor_email', e.target.value)}
          error={errors.supervisor_email}
          help="Harus akun supervisor yang sudah terdaftar. Kosongkan untuk memutus tautan."
        />
      </FieldGrid>

      {supervision && (
        <div className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-violet-50 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-br from-violet-600 to-sky-500 text-sm font-semibold text-white">
            {initials(supervision.name)}
          </div>
          <div className="min-w-0 flex-1 basis-56">
            <div className="text-sm font-semibold text-slate-900">{supervision.name}</div>
            <div className="text-xs text-slate-500">Pembimbing klinis</div>
          </div>
          <Pill tone="green">Terhubung</Pill>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <div className="text-xs font-semibold text-slate-600">Minat bidang (pilih lebih dari satu)</div>
        <ChipGroup options={options.specialties} value={data.interests} onChange={(v) => setData('interests', v)} />
      </div>

      <ToggleRow
        title="Laporan perlu disetujui pembimbing"
        description="PDF hasil Physio Kit diberi status draf sampai disetujui."
        checked={data.require_supervisor_approval}
        onChange={(v) => setData('require_supervisor_approval', v)}
      />
    </Section>
  );
}