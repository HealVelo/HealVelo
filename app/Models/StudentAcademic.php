<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentAcademic extends Model
{
    protected $fillable = [
        'university', 'study_program', 'enrollment_year',
        'campus_email', 'campus_email_verified_at', 'academic_status', 'student_card_path',
        'current_rotation', 'practice_site', 'rotation_start', 'rotation_end',
        'clinical_hours_done', 'clinical_hours_target',
        'interests', 'require_supervisor_approval',
    ];

    protected $hidden = ['student_card_path'];

    protected $casts = [
        'campus_email_verified_at' => 'datetime',
        'rotation_start' => 'date:Y-m-d',
        'rotation_end' => 'date:Y-m-d',
        'interests' => 'array',
        'require_supervisor_approval' => 'boolean',
    ];

    public function profile(): BelongsTo
    {
        return $this->belongsTo(Profile::class);
    }
}