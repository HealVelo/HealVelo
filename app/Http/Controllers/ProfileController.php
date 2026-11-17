<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Models\Certification;
use App\Models\IcfReport;
use App\Models\Patient;
use App\Models\PhysioAssessment;
use App\Models\Profile;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfileController extends Controller
{
    private const STUDENT_ROLE = 'mahasiswa';

    /** Halaman Profile: GET /profile */
    public function edit(Request $request): Response
    {
        $user = $request->user()->load('supervisor:id,name,email');

        $profile = $this->profileFor($user);
        $profile->load(['clinician', 'student', 'certifications']);

        $clinician = $profile->clinician;
        $student = $profile->student;

        return Inertia::render('Profile', [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'identifier_number' => $user->identifier_number,
            ],
            'profile' => array_merge($profile->withoutRelations()->toArray(), [
                'avatar_url' => $profile->avatar_path ? asset('storage/'.$profile->avatar_path) : null,
                'has_signature' => filled($profile->signature_path),
                'has_logo' => filled($profile->logo_path),
            ]),
            'clinician' => $clinician ? array_merge($clinician->toArray(), [
                'has_str_document' => filled($clinician->str_document_path),
            ]) : null,
            'student' => $student ? array_merge($student->toArray(), [
                'has_student_card' => filled($student->student_card_path),
                'campus_email_verified' => $student->campus_email_verified_at !== null,
            ]) : null,
            'certifications' => $profile->certifications
                ->map(fn (Certification $c) => Arr::only($c->toArray(), ['id', 'name', 'issuer', 'year', 'expires_at']))
                ->values(),
            'supervision' => $user->supervisor ? [
                'name' => $user->supervisor->name,
                'email' => $user->supervisor->email,
            ] : null,
            'completeness' => $profile->completeness($user),
            'stats' => $this->stats(),
            'options' => [
                'specialties' => Profile::SPECIALTIES,
                'education_levels' => Profile::EDUCATION_LEVELS,
                'study_programs' => Profile::STUDY_PROGRAMS,
            ],
            'status' => session('status'),
        ]);
    }

    /** Simpan perubahan: POST /profile dengan _method=patch (multipart). */
    public function update(UpdateProfileRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validated();
        $isStudent = $this->isStudent($user);

        // Cek pembimbing lebih dulu supaya tidak ada perubahan setengah jalan bila gagal.
        $supervisorId = null;
        if ($isStudent && filled($data['supervisor_email'] ?? null)) {
            $supervisorId = $this->findSupervisor($user, $data['supervisor_email'])->id;
        }

        DB::transaction(function () use ($request, $user, $data, $isStudent, $supervisorId) {
            // 1. Akun (tabel users)
            $user->name = $data['name'];
            $user->email = $data['email'];
            $user->identifier_number = $data['identifier_number'] ?? null;
            if ($isStudent) {
                $user->supervisor_id = $supervisorId;
            }
            $user->save();

            // 2. Profile umum + file
            $profile = $this->profileFor($user);
            $profile->fill(Arr::only($data, [
                'title', 'phone', 'birth_date', 'city', 'bio',
                'report_name', 'clinic_name', 'clinic_address', 'show_str_on_report',
                'locale', 'timezone', 'remind_notifications',
            ]));

            $dir = "profiles/{$user->id}";
            $profile->avatar_path = $this->replaceFile($request->file('avatar'), $profile->avatar_path, 'public', "$dir/avatar");
            $profile->signature_path = $this->replaceFile($request->file('signature'), $profile->signature_path, 'local', "$dir/signature");
            $profile->logo_path = $this->replaceFile($request->file('logo'), $profile->logo_path, 'local', "$dir/logo");
            $profile->save();

            // 3. Data sesuai tipe pengguna
            if ($isStudent) {
                $this->saveStudent($request, $profile, $data, $dir);
            } else {
                $this->saveClinician($request, $profile, $data, $dir);
                $this->syncCertifications($profile, $data['certifications'] ?? []);
            }
        });

        return redirect()->route('profile')->with('status', 'profile-updated');
    }

    /** Ganti kata sandi: PUT /profile/password */
    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validateWithBag('updatePassword', [
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::min(8), 'confirmed'],
        ], [
            'current_password.current_password' => 'Kata sandi saat ini tidak sesuai.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
            'password.min' => 'Kata sandi baru minimal 8 karakter.',
        ]);

        $request->user()->update(['password' => Hash::make($validated['password'])]);

        return back()->with('status', 'password-updated');
    }

    /** Hapus akun: DELETE /profile */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate(['password' => ['required', 'current_password']], [
            'password.current_password' => 'Kata sandi tidak sesuai.',
        ]);

        $user = $request->user();

        try {
            DB::transaction(fn () => $user->delete());
        } catch (QueryException) {
            return back()->withErrors([
                'password' => 'Akun tidak dapat dihapus karena masih terhubung dengan data lain (mahasiswa bimbingan atau data klinis). Hubungi admin.',
            ]);
        }

        Storage::disk('local')->deleteDirectory("profiles/{$user->id}");
        Storage::disk('public')->deleteDirectory("profiles/{$user->id}");

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }

    /** Dokumen privat milik pengguna sendiri: STR, KTM, tanda tangan, logo. */
    public function document(Request $request, string $type): StreamedResponse
    {
        $profile = $request->user()->profile;
        abort_unless($profile, 404);

        $path = match ($type) {
            'signature' => $profile->signature_path,
            'logo' => $profile->logo_path,
            'str' => $profile->clinician?->str_document_path,
            'student-card' => $profile->student?->student_card_path,
            default => null,
        };

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }

    /** Unduh salinan data profile (JSON): GET /profile/export */
    public function export(Request $request): JsonResponse
    {
        $user = $request->user()->load(['profile.clinician', 'profile.student', 'profile.certifications']);

        return response()->json(
            [
                'exported_at' => now()->toIso8601String(),
                'account' => $user->only(['name', 'email', 'identifier_number', 'role']),
                'profile' => $user->profile?->toArray(),
            ],
            200,
            ['Content-Disposition' => 'attachment; filename="data-profile-'.$user->id.'.json"'],
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE
        );
    }

    // ------------------------------------------------------------------
    // Helper
    // ------------------------------------------------------------------

    private function isStudent(User $user): bool
    {
        return $user->role === self::STUDENT_ROLE;
    }

    /** Ambil (atau buat) profile; tipenya selalu mengikuti users.role. */
    private function profileFor(User $user): Profile
    {
        $type = $this->isStudent($user) ? Profile::ROLE_STUDENT : Profile::ROLE_CLINICIAN;

        $profile = $user->profile()->firstOrCreate([], ['role_type' => $type]);

        if ($profile->role_type !== $type) {
            $profile->update(['role_type' => $type]);
        }

        return $profile;
    }

    private function saveClinician(Request $request, Profile $profile, array $data, string $dir): void
    {
        $credential = $profile->clinician()->firstOrNew([]);

        $credential->fill(Arr::only($data, [
            'str_number', 'str_expires_at', 'sip_number', 'sip_location',
            'education_level', 'education_institution', 'graduation_year', 'experience_years',
            'workplace', 'position',
        ]));
        $credential->specialties = $data['specialties'] ?? [];

        $newDocument = $request->file('str_document');
        $credential->str_document_path = $this->replaceFile(
            $newDocument, $credential->str_document_path, 'local', "$dir/str"
        );

        // Nomor STR atau dokumennya berubah: verifikasi ulang oleh admin.
        if ($credential->isDirty('str_number') || $newDocument) {
            $credential->verification_status = 'pending';
            $credential->verified_at = null;
        }

        $credential->save();
    }

    private function saveStudent(Request $request, Profile $profile, array $data, string $dir): void
    {
        $academic = $profile->student()->firstOrNew([]);

        $academic->fill(Arr::only($data, [
            'university', 'study_program', 'enrollment_year',
            'campus_email', 'academic_status',
            'current_rotation', 'practice_site', 'rotation_start', 'rotation_end',
            'require_supervisor_approval',
        ]));
        $academic->interests = $data['interests'] ?? [];

        if ($academic->isDirty('campus_email')) {
            $academic->campus_email_verified_at = null;
        }

        $academic->student_card_path = $this->replaceFile(
            $request->file('student_card'), $academic->student_card_path, 'local', "$dir/student-card"
        );

        $academic->save();
    }

    private function syncCertifications(Profile $profile, array $rows): void
    {
        $keepIds = [];

        foreach ($rows as $row) {
            $attributes = Arr::only($row, ['name', 'issuer', 'year', 'expires_at']);

            // id dari browser hanya dipakai bila memang milik profile ini.
            $certification = filled($row['id'] ?? null)
                ? $profile->certifications()->find($row['id'])
                : null;

            if ($certification) {
                $certification->update($attributes);
            } else {
                $certification = $profile->certifications()->create($attributes);
            }

            $keepIds[] = $certification->id;
        }

        $profile->certifications()->whereNotIn('id', $keepIds)->delete();
    }

    /** Pembimbing harus akun dengan role supervisor. */
    private function findSupervisor(User $student, string $email): User
    {
        $supervisor = User::whereRaw('lower(email) = ?', [mb_strtolower($email)])
            ->where('role', 'supervisor')
            ->where('id', '!=', $student->id)
            ->first();

        if (! $supervisor) {
            throw ValidationException::withMessages([
                'supervisor_email' => 'Email tersebut tidak ditemukan sebagai akun supervisor.',
            ]);
        }

        return $supervisor;
    }

    /** Simpan file baru dan hapus yang lama; tanpa file baru, path lama dipertahankan. */
    private function replaceFile(?UploadedFile $file, ?string $oldPath, string $disk, string $directory): ?string
    {
        if (! $file) {
            return $oldPath;
        }

        if ($oldPath) {
            Storage::disk($disk)->delete($oldPath);
        }

        return $file->store($directory, $disk);
    }

    /** Angka di kartu ringkasan: total seluruh sistem (sama seperti Dashboard). */
    private function stats(): array
    {
        return [
            'patients' => Patient::count(),
            'assessments' => PhysioAssessment::count(),
            'reports' => IcfReport::count(),
        ];
    }
}