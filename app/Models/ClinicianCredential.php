<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClinicianCredential extends Model
{
    protected $fillable = [
        'str_number', 'str_expires_at', 'str_document_path', 'verification_status', 'verified_at',
        'sip_number', 'sip_location',
        'education_level', 'education_institution', 'graduation_year', 'experience_years',
        'workplace', 'position', 'specialties',
    ];

    protected $hidden = ['str_document_path'];

    protected $casts = [
        'str_expires_at' => 'date:Y-m-d',
        'verified_at' => 'datetime',
        'specialties' => 'array',
    ];

    public function profile(): BelongsTo
    {
        return $this->belongsTo(Profile::class);
    }
}