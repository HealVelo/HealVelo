import { FieldGrid, FileBox, PROFILE_URL, Section, SelectField, TextField, ToggleRow } from './ui';

export function ClinicianSection({ data, onFieldChange, onFieldBlur, getError, clinician, options }) {
  return (
    <Section title="Kredensial Praktik">
      <FieldGrid>
        <TextField
          label="Nomor STR"
          value={data.str_number}
          onChange={(e) => onFieldChange('str_number', e.target.value)}
          onBlur={() => onFieldBlur('str_number')}
          error={getError('str_number')}
        />
        <TextField
          label="Masa berlaku STR"
          type="date"
          value={data.str_expires_at}
          onChange={(e) => onFieldChange('str_expires_at', e.target.value)}
          onBlur={() => onFieldBlur('str_expires_at')}
          error={getError('str_expires_at')}
        />
        <TextField
          label="Nomor SIP"
          value={data.sip_number}
          onChange={(e) => onFieldChange('sip_number', e.target.value)}
          onBlur={() => onFieldBlur('sip_number')}
          error={getError('sip_number')}
        />
        <SelectField
          label="Pendidikan terakhir"
          value={data.education_level}
          onChange={(e) => onFieldChange('education_level', e.target.value)}
          onBlur={() => onFieldBlur('education_level')}
          error={getError('education_level')}
          options={options.education_levels || []}
          placeholder="Pilih pendidikan..."
        />
        <TextField
          className="sm:col-span-2"
          label="Tempat praktik utama"
          value={data.workplace}
          onChange={(e) => onFieldChange('workplace', e.target.value)}
          onBlur={() => onFieldBlur('workplace')}
          error={getError('workplace')}
        />
      </FieldGrid>

      <FileBox
        label="Dokumen STR"
        hint="PDF, JPG, atau PNG (maks. 2 MB)"
        accept=".pdf,image/png,image/jpeg"
        file={data.str_document}
        existingName={clinician?.has_str_document ? 'Dokumen STR tersimpan' : undefined}
        existingUrl={clinician?.has_str_document ? PROFILE_URL.document('str') : undefined}
        onChange={(file) => onFieldChange('str_document', file)}
        error={getError('str_document')}
      />
    </Section>
  );
}

export function ReportIdentitySection({ data, onFieldChange, onFieldBlur, getError, profile }) {
  const version = encodeURIComponent(profile.updated_at ?? '');

  return (
    <Section title="Identitas Laporan PDF">
      <FieldGrid>
        <TextField
          label="Nama tercetak"
          value={data.report_name}
          onChange={(e) => onFieldChange('report_name', e.target.value)}
          onBlur={() => onFieldBlur('report_name')}
          error={getError('report_name')}
        />
        <TextField
          label="Nama klinik"
          value={data.clinic_name}
          onChange={(e) => onFieldChange('clinic_name', e.target.value)}
          onBlur={() => onFieldBlur('clinic_name')}
          error={getError('clinic_name')}
        />
        <TextField
          className="sm:col-span-2"
          label="Alamat klinik"
          value={data.clinic_address}
          onChange={(e) => onFieldChange('clinic_address', e.target.value)}
          onBlur={() => onFieldBlur('clinic_address')}
          error={getError('clinic_address')}
        />
        <FileBox
          variant="tile"
          label="Tanda tangan (PNG)"
          accept="image/png"
          emptyText="Unggah PNG (maks. 1 MB)"
          file={data.signature}
          existingUrl={profile.has_signature ? `${PROFILE_URL.document('signature')}?v=${version}` : undefined}
          onChange={(file) => onFieldChange('signature', file)}
          error={getError('signature')}
        />
        <FileBox
          variant="tile"
          label="Logo klinik"
          accept="image/png,image/jpeg,image/webp"
          emptyText="Unggah logo (maks. 2 MB)"
          file={data.logo}
          existingUrl={profile.has_logo ? `${PROFILE_URL.document('logo')}?v=${version}` : undefined}
          onChange={(file) => onFieldChange('logo', file)}
          error={getError('logo')}
        />
      </FieldGrid>

      <ToggleRow
        title="Cetak nomor STR di laporan"
        checked={data.show_str_on_report}
        onChange={(v) => onFieldChange('show_str_on_report', v)}
      />
    </Section>
  );
}
