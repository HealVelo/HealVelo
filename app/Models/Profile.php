<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Profile extends Model
{
    public const ROLE_CLINICIAN = 'clinician';
    public const ROLE_STUDENT = 'student';

    public const SPECIALTIES = [
        'Muskuloskeletal', 'Pasca operasi', 'Olahraga', 'Neurologi',
        'Geriatri', 'Pediatri', 'Kardiorespirasi',
    ];

    public const EDUCATION_LEVELS = [
        'D3 Fisioterapi', 'D4 Fisioterapi (S.Tr.Ftr)', 'S1 Fisioterapi + Profesi (Ftr)', 'S2 Fisioterapi',
    ];

    public const STUDY_PROGRAMS = [
        'D3 Fisioterapi', 'D4 Fisioterapi', 'S1 Fisioterapi', 'Profesi Fisioterapi',
    ];

    protected $fillable = [
        'role_type', 'title', 'phone', 'birth_date', 'city', 'bio',
        'avatar_path', 'report_name', 'clinic_name', 'clinic_address',
        'signature_path', 'logo_path', 'show_str_on_report',
        'locale', 'timezone', 'remind_notifications',
    ];

    // Path file tidak dikirim ke browser; dokumen diakses lewat route yang diotorisasi.
    protected $hidden = ['avatar_path', 'signature_path', 'logo_path'];

    protected $casts = [
        'birth_date' => 'date:Y-m-d',
        'show_str_on_report' => 'boolean',
        'remind_notifications' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function clinician(): HasOne
    {
        return $this->hasOne(ClinicianCredential::class);
    }

    public function student(): HasOne
    {
        return $this->hasOne(StudentAcademic::class);
    }

    public function certifications(): HasMany
    {
        return $this->hasMany(Certification::class)->orderByDesc('year');
    }

    public function isStudent(): bool
    {
        return $this->role_type === self::ROLE_STUDENT;
    }

    /**
     * Kelengkapan profile ringkas: identitas akun & kontak + kelengkapan khusus peran.
     */
    public function completeness(User $user): array
    {
        $items = [
            'Akun & pembimbing' => filled($user->name) && filled($user->identifier_number) && ($this->isStudent() ? filled($user->supervisor_id) : true),
            'Kontak & domisili' => filled($this->phone) && filled($this->city),
        ];

        if ($this->isStudent()) {
            $s = $this->student;
            $items['Data akademik & stase'] = filled($s?->university) && filled($s?->study_program) && filled($s?->current_rotation);

            $extra = [
                filled($this->avatar_path),
                filled($s?->student_card_path),
                filled($s?->practice_site),
            ];
        } else {
            $c = $this->clinician;
            $items['Kredensial STR & TTD laporan'] = filled($c?->str_number) && filled($this->signature_path);

            $extra = [
                filled($this->avatar_path),
                filled($c?->sip_number),
                filled($this->clinic_name),
            ];
        }

        $all = array_merge(array_values($items), $extra);
        $percent = (int) round(count(array_filter($all)) / count($all) * 100);

        return [
            'percent' => $percent,
            'items' => collect($items)
                ->map(fn ($done, $label) => ['label' => $label, 'done' => (bool) $done])
                ->values()
                ->all(),
        ];
    }
}