<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'identifier_number',
        'role',
        'supervisor_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // Relasi ke Dosen Pembimbing Klinis (Supervisor)
    public function supervisor()
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    // Relasi mahasiswa bimbingan (jika user adalah supervisor)
    public function students()
    {
        return $this->hasMany(User::class, 'supervisor_id');
    }

        public function profile(): HasOne
    {
        return $this->hasOne(Profile::class);
    }

    public function settings(): HasOne
    {
        return $this->hasOne(UserSetting::class);
    }

    /** Sensor NIM/NIP menjadi format ter-mask (mis. 1971••••••••••2001). */
    public static function maskIdentifier(?string $value): string
    {
        $clean = trim((string) $value);
        $len = mb_strlen($clean);

        if ($len === 0) {
            return '';
        }

        if ($len <= 4) {
            return str_repeat('•', $len);
        }

        if ($len <= 9) {
            return mb_substr($clean, 0, 2) . str_repeat('•', $len - 4) . mb_substr($clean, -2);
        }

        return mb_substr($clean, 0, 4) . str_repeat('•', $len - 8) . mb_substr($clean, -4);
    }
}