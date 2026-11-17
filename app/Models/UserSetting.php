<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSetting extends Model
{
    public const PAPER_SIZES = ['A4', 'A5', 'Letter'];

    public const PER_PAGE = [10, 20, 50];

    // Kunci = nama route yang sudah ada di routes/web.php
    public const LANDING_PAGES = [
        'dashboard' => 'Dashboard',
        'patients' => 'Patients',
        'physio-kit' => 'Physio Kit',
        'progress-tracking' => 'Progress Tracking',
    ];

    protected $fillable = [
        'report_paper_size', 'report_show_logo', 'report_show_signature', 'report_footer',
        'per_page', 'landing_page',
        'notify_report_ready', 'notify_evaluation_due', 'notify_new_student', 'notify_via_email',
    ];

    // Nilai awal untuk baris yang baru dibuat (sama dengan default di migrasi).
    protected $attributes = [
        'report_paper_size' => 'A4',
        'report_show_logo' => true,
        'report_show_signature' => true,
        'per_page' => 10,
        'landing_page' => 'dashboard',
        'notify_report_ready' => true,
        'notify_evaluation_due' => true,
        'notify_new_student' => true,
        'notify_via_email' => true,
    ];

    protected $casts = [
        'report_show_logo' => 'boolean',
        'report_show_signature' => 'boolean',
        'per_page' => 'integer',
        'notify_report_ready' => 'boolean',
        'notify_evaluation_due' => 'boolean',
        'notify_new_student' => 'boolean',
        'notify_via_email' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Ambil pengaturan pengguna; dibuat otomatis (nilai default) bila belum ada. */
    public static function forUser(User $user): self
    {
        return $user->settings()->firstOrCreate([]);
    }
}