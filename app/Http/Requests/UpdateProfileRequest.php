<?php

namespace App\Http\Requests;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name'              => strip_tags(trim((string) $this->input('name', ''))),
            'email'             => Str::lower(trim((string) $this->input('email', ''))),
            'identifier_number' => trim((string) $this->input('identifier_number', '')),
            'title'             => $this->filled('title') ? strip_tags(trim((string) $this->input('title'))) : null,
            'phone'             => $this->filled('phone') ? trim((string) $this->input('phone')) : null,
            'city'              => $this->filled('city') ? strip_tags(trim((string) $this->input('city'))) : null,
        ]);
    }

    public function rules(): array
    {
        $user = $this->user();
        $isStudent = $user->role === 'mahasiswa';
        $thisYear = now()->year;
        $identifierChanged = $this->input('identifier_number') !== trim((string) ($user->identifier_number ?? ''));

        return [
            // Akun inti (sama dengan Register)
            'name' => ['required', 'string', 'min:3', 'max:100', 'regex:/^[a-zA-Z\s.,\'-]+$/'],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($user->id),
            ],
            'identifier_number' => [
                'required',
                'string',
                'min:5',
                'max:30',
                'regex:/^[0-9a-zA-Z\/-]+$/',
                Rule::unique(User::class, 'identifier_number')->ignore($user->id),
            ],
            'identifier_password' => $identifierChanged
                ? ['required', 'current_password']
                : ['nullable', 'string'],
            'supervisor_id' => [
                Rule::requiredIf($isStudent),
                'nullable',
                Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'supervisor')),
            ],

            // Kontak & foto
            'title' => ['nullable', 'string', 'max:60'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]{8,30}$/'],
            'city'  => ['nullable', 'string', 'max:100'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],

            // Identitas laporan PDF (opsional)
            'report_name'       => ['nullable', 'string', 'max:150'],
            'clinic_name'       => ['nullable', 'string', 'max:150'],
            'clinic_address'    => ['nullable', 'string', 'max:255'],
            'signature'         => ['nullable', 'image', 'mimes:png', 'max:1024'],
            'logo'              => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'show_str_on_report' => ['boolean'],

            // Kredensial klinisi / supervisor (opsional)
            'str_number'       => ['nullable', 'string', 'max:50'],
            'str_expires_at'   => ['nullable', 'date'],
            'str_document'     => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:2048'],
            'sip_number'       => ['nullable', 'string', 'max:60'],
            'education_level'  => ['nullable', Rule::in(Profile::EDUCATION_LEVELS)],
            'workplace'        => ['nullable', 'string', 'max:150'],

            // Akademik & stase mahasiswa (opsional)
            'university'       => ['nullable', 'string', 'max:150'],
            'study_program'    => ['nullable', Rule::in(Profile::STUDY_PROGRAMS)],
            'enrollment_year'  => ['nullable', 'integer', 'between:2000,'.$thisYear],
            'student_card'     => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:2048'],
            'current_rotation' => ['nullable', 'string', 'max:150'],
            'practice_site'    => ['nullable', 'string', 'max:150'],
        ];
    }

    public function attributes(): array
    {
        return [
            'name'                => 'Nama lengkap',
            'email'               => 'Email',
            'identifier_number'   => 'NIM/NIP',
            'identifier_password' => 'Kata sandi konfirmasi',
            'supervisor_id'       => 'Pembimbing klinis',
            'phone'               => 'Nomor WhatsApp',
            'city'                => 'Kota domisili',
            'avatar'              => 'Foto profil',
            'str_number'          => 'Nomor STR',
            'str_expires_at'      => 'Masa berlaku STR',
            'str_document'        => 'Dokumen STR',
            'sip_number'          => 'Nomor SIP',
            'education_level'     => 'Pendidikan terakhir',
            'university'          => 'Universitas',
            'study_program'       => 'Program studi',
            'enrollment_year'     => 'Tahun angkatan',
            'student_card'        => 'KTM',
            'signature'           => 'Tanda tangan',
            'logo'                => 'Logo klinik',
        ];
    }

    public function messages(): array
    {
        return [
            'required'                               => ':attribute wajib diisi.',
            'email'                                  => 'Format :attribute tidak valid.',
            'unique'                                 => ':attribute sudah digunakan akun lain.',
            'min'                                    => ':attribute minimal :min karakter.',
            'max'                                    => ':attribute maksimal :max karakter.',
            'max.file'                               => ':attribute maksimal :max KB.',
            'name.regex'                             => 'Nama hanya boleh menggunakan huruf dan tanda baca gelar.',
            'identifier_number.regex'                => 'Format NIM/NIP hanya boleh berisi huruf, angka, garis miring (/), atau tanda hubung (-).',
            'identifier_password.required'           => 'Masukkan kata sandi saat ini untuk mengubah NIM/NIP.',
            'identifier_password.current_password'   => 'Kata sandi konfirmasi tidak sesuai.',
            'supervisor_id.required'                 => 'Mahasiswa wajib memilih pembimbing klinis.',
            'supervisor_id.exists'                   => 'Pembimbing klinis yang dipilih tidak valid.',
            'phone.regex'                            => 'Format nomor WhatsApp tidak valid (8–30 digit/simbol telepon).',
            'enrollment_year.between'                => 'Tahun angkatan tidak valid.',
            'enrollment_year.integer'                => 'Tahun angkatan harus berupa angka.',
            'image'                                  => ':attribute harus berupa berkas gambar.',
            'mimes'                                  => 'Format berkas :attribute tidak didukung.',
        ];
    }
}
