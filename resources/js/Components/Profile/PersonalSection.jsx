import { FieldGrid, Section, TextAreaField, TextField } from './ui';

export default function PersonalSection({ data, setData, errors, isStudent }) {
  return (
    <Section
      title="Informasi pribadi"
      description={
        isStudent
          ? 'Nama ini tampil di dashboard dan di kasus yang Anda tangani.'
          : 'Nama dan gelar ini muncul di dashboard dan laporan.'
      }
    >
      <FieldGrid>
        <TextField
          label="Nama lengkap"
          value={data.name}
          onChange={(e) => setData('name', e.target.value)}
          error={errors.name}
          autoComplete="name"
          required
        />
        {isStudent ? (
          <TextField
            label="NIM"
            value={data.identifier_number}
            onChange={(e) => setData('identifier_number', e.target.value)}
            error={errors.identifier_number}
            help="Dipakai juga di lembar Treatment Plan"
            required
          />
        ) : (
          <TextField
            label="Gelar"
            value={data.title}
            onChange={(e) => setData('title', e.target.value)}
            error={errors.title}
            placeholder="mis. S.Tr.Ftr"
          />
        )}
        <TextField
          label={isStudent ? 'Email pribadi' : 'Email'}
          type="email"
          value={data.email}
          onChange={(e) => setData('email', e.target.value)}
          error={errors.email}
          autoComplete="email"
          required
        />
        {!isStudent && (
          <TextField
            label="NIK/NIP"
            value={data.identifier_number}
            onChange={(e) => setData('identifier_number', e.target.value)}
            error={errors.identifier_number}
            help="Dipakai juga di lembar Treatment Plan"
          />
        )}
        <TextField
          label="Nomor WhatsApp"
          value={data.phone}
          onChange={(e) => setData('phone', e.target.value)}
          error={errors.phone}
          inputMode="tel"
          placeholder="+62 812 3456 7890"
        />
        <TextField
          label="Tanggal lahir"
          type="date"
          value={data.birth_date}
          onChange={(e) => setData('birth_date', e.target.value)}
          error={errors.birth_date}
        />
        <TextField
          label="Kota domisili"
          value={data.city}
          onChange={(e) => setData('city', e.target.value)}
          error={errors.city}
        />
        {!isStudent && (
          <TextAreaField
            className="sm:col-span-2"
            label="Bio singkat"
            value={data.bio}
            onChange={(e) => setData('bio', e.target.value)}
            error={errors.bio}
            maxLength={500}
            help={`${data.bio.length}/500 karakter`}
          />
        )}
      </FieldGrid>
    </Section>
  );
}