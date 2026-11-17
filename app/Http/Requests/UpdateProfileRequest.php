<?php

namespace App\Http\Requests;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // Tipe profile mengikuti users.role, bukan input dari browser.
        $isStudent = $this->user()->role === 'mahasiswa';
        $isClinician = ! $isStudent;
        $thisYear = now()->year;

        return [
            // Umum
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'string', 'lowercase', 'email', 'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],
            // NIM (mahasiswa) / NIK-NIP (supervisor), disimpan di users.identifier_number
            'identifier_number' => [
                Rule::requiredIf($isStudent), 'nullable', 'string', 'max:50',
                Rule::unique(User::class, 'identifier_number')->ignore($this->user()->id),
            ],
            'title' => ['nullable', 'string', 'max:60'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]{8,30}$/'],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'city' => ['nullable', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:500'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],

            // Preferensi
            'locale' => ['required', Rule::in(['id', 'en'])],
            'timezone' => ['required', 'timezone'],
            'remind_notifications' => ['boolean'],

            // Identitas laporan PDF
            'report_name' => ['nullable', 'string', 'max:150'],
            'clinic_name' => ['nullable', 'string', 'max:150'],
            'clinic_address' => ['nullable', 'string', 'max:255'],
            'signature' => ['nullable', 'image', 'mimes:png', 'max:1024'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'show_str_on_report' => ['boolean'],

            // Fisioterapis klinis / supervisor
            'str_number' => [Rule::requiredIf($isClinician), 'nullable', 'string', 'max:50'],
            'str_expires_at' => [Rule::requiredIf($isClinician), 'nullable', 'date'],
            'str_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:2048'],
            'sip_number' => ['nullable', 'string', 'max:60'],
            'sip_location' => ['nullable', 'string', 'max:150'],
            'education_level' => ['nullable', Rule::in(Profile::EDUCATION_LEVELS)],
            'education_institution' => ['nullable', 'string', 'max:150'],
            'graduation_year' => ['nullable', 'integer', 'between:1970,'.$thisYear],
            'experience_years' => ['nullable', 'integer', 'between:0,60'],
            'workplace' => ['nullable', 'string', 'max:150'],
            'position' => ['nullable', 'string', 'max:100'],
            'specialties' => ['nullable', 'array'],
            'specialties.*' => ['string', Rule::in(Profile::SPECIALTIES)],

            'certifications' => ['nullable', 'array', 'max:30'],
            'certifications.*.id' => ['nullable', 'integer'],
            'certifications.*.name' => ['required', 'string', 'max:150'],
            'certifications.*.issuer' => ['nullable', 'string', 'max:150'],
            'certifications.*.year' => ['nullable', 'integer', 'between:1990,'.($thisYear + 1)],
            'certifications.*.expires_at' => ['nullable', 'date'],

            // Mahasiswa
            'university' => [Rule::requiredIf($isStudent), 'nullable', 'string', 'max:150'],
            'study_program' => [Rule::requiredIf($isStudent), 'nullable', Rule::in(Profile::STUDY_PROGRAMS)],
            'enrollment_year' => ['nullable', 'integer', 'between:2000,'.$thisYear],
            'campus_email' => ['nullable', 'email', 'max:255'],
            'academic_status' => ['nullable', 'string', 'max:80'],
            'student_card' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:2048'],
            'current_rotation' => ['nullable', 'string', 'max:150'],
            'practice_site' => ['nullable', 'string', 'max:150'],
            'rotation_start' => ['nullable', 'date'],
            'rotation_end' => ['nullable', 'date', 'after_or_equal:rotation_start'],
            'interests' => ['nullable', 'array'],
            'interests.*' => ['string', Rule::in(Profile::SPECIALTIES)],
            'supervisor_email' => ['nullable', 'email', 'max:255'],
            'require_supervisor_approval' => ['boolean'],
        ];
    }

    public function attributes(): array
    {
        return [
            'name' => 'nama lengkap',
            'identifier_number' => 'NIM/NIK',
            'phone' => 'nomor WhatsApp',
            'birth_date' => 'tanggal lahir',
            'city' => 'kota domisili',
            'str_number' => 'nomor STR',
            'str_expires_at' => 'masa berlaku STR',
            'str_document' => 'dokumen STR',
            'sip_number' => 'nomor SIP',
            'university' => 'universitas',
            'study_program' => 'program studi',
            'enrollment_year' => 'tahun angkatan',
            'campus_email' => 'email kampus',
            'student_card' => 'KTM',
            'supervisor_email' => 'email pembimbing',
            'rotation_end' => 'akhir periode',
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'unique' => ':attribute sudah digunakan akun lain.',
            'phone.regex' => 'Format nomor WhatsApp tidak valid.',
            'rotation_end.after_or_equal' => 'Akhir periode tidak boleh sebelum tanggal mulai.',
            'image' => ':attribute harus berupa gambar.',
            'max.file' => ':attribute maksimal :max KB.',
        ];
    }
}