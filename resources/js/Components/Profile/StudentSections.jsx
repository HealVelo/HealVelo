import { FieldGrid, FileBox, PROFILE_URL, Section, SelectField, TextField } from './ui';

export function AcademicSection({ data, onFieldChange, onFieldBlur, getError, student, options }) {
  return (
    <Section title="Data Akademik & Stase">
      <FieldGrid>
        <TextField
          label="Universitas"
          value={data.university}
          onChange={(e) => onFieldChange('university', e.target.value)}
          onBlur={() => onFieldBlur('university')}
          error={getError('university')}
        />
        <SelectField
          label="Program studi"
          value={data.study_program}
          onChange={(e) => onFieldChange('study_program', e.target.value)}
          onBlur={() => onFieldBlur('study_program')}
          error={getError('study_program')}
          options={options.study_programs || []}
          placeholder="Pilih program studi..."
        />
        <TextField
          label="Tahun angkatan"
          type="number"
          inputMode="numeric"
          value={data.enrollment_year}
          onChange={(e) => onFieldChange('enrollment_year', e.target.value)}
          onBlur={() => onFieldBlur('enrollment_year')}
          error={getError('enrollment_year')}
          placeholder="2022"
        />
        <TextField
          label="Stase saat ini"
          value={data.current_rotation}
          onChange={(e) => onFieldChange('current_rotation', e.target.value)}
          onBlur={() => onFieldBlur('current_rotation')}
          error={getError('current_rotation')}
          placeholder="mis. Muskuloskeletal"
        />
        <TextField
          className="sm:col-span-2"
          label="Lahan praktik"
          value={data.practice_site}
          onChange={(e) => onFieldChange('practice_site', e.target.value)}
          onBlur={() => onFieldBlur('practice_site')}
          error={getError('practice_site')}
          placeholder="Nama rumah sakit / klinik"
        />
      </FieldGrid>

      <FileBox
        label="Kartu Tanda Mahasiswa (KTM)"
        hint="PDF, JPG, atau PNG (maks. 2 MB)"
        accept=".pdf,image/png,image/jpeg"
        file={data.student_card}
        existingName={student?.has_student_card ? 'KTM tersimpan' : undefined}
        existingUrl={student?.has_student_card ? PROFILE_URL.document('student-card') : undefined}
        onChange={(file) => onFieldChange('student_card', file)}
        error={getError('student_card')}
      />
    </Section>
  );
}
