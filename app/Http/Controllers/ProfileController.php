<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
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
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfileController extends Controller
{
    private const STUDENT_ROLE = 'mahasiswa';

    /** Halaman Profile: GET /profile */
    public function edit(Request $request): Response
    {
        $user = $request->user()->load('supervisor:id,name');
        $isStudent = $this->isStudent($user);

        $profile = $this->profileFor($user);
        $profile->load(['clinician', 'student']);

        $clinician = $profile->clinician;
        $student = $profile->student;

        $supervisors = $isStudent
            ? User::where('role', 'supervisor')
                ->where('id', '!=', $user->id)
                ->select('id', 'name')
                ->orderBy('name')
                ->get()
            : [];

        return Inertia::render('Profile', [
            'user' => [
                'name'              => $user->name,
                'email'             => $user->email,
                'identifier_number' => $user->identifier_number ?? '',
                'identifier_masked' => User::maskIdentifier($user->identifier_number),
                'role'              => $user->role,
                'supervisor_id'     => $user->supervisor_id ? (string) $user->supervisor_id : '',
            ],
            'profile' => array_merge($profile->withoutRelations()->toArray(), [
                'avatar_url'    => $profile->avatar_path ? asset('storage/' . $profile->avatar_path) : null,
                'has_signature' => filled($profile->signature_path),
                'has_logo'      => filled($profile->logo_path),
            ]),
            'clinician' => $clinician ? array_merge(
                Arr::only($clinician->toArray(), [
                    'str_number',
                    'str_expires_at',
                    'sip_number',
                    'education_level',
                    'workplace',
                ]),
                ['has_str_document' => filled($clinician->str_document_path)]
            ) : null,
            'student' => $student ? array_merge(
                Arr::only($student->toArray(), [
                    'university',
                    'study_program',
                    'enrollment_year',
                    'current_rotation',
                    'practice_site',
                ]),
                ['has_student_card' => filled($student->student_card_path)]
            ) : null,
            'supervisors' => $supervisors,
            'completeness' => $profile->completeness($user),
            'stats' => $this->stats($user),
            'options' => [
                'education_levels' => Profile::EDUCATION_LEVELS,
                'study_programs'   => Profile::STUDY_PROGRAMS,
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

        $dir = "profiles/{$user->id}";
        $newFiles = [];
        $oldFilesToDelete = [];

        $stageFile = function (?UploadedFile $file, ?string $oldPath, string $disk, string $subdir) use (&$newFiles, &$oldFilesToDelete): ?string {
            if (! $file) {
                return $oldPath;
            }
            $stored = $file->store($subdir, $disk);
            $newFiles[] = [$disk, $stored];
            if ($oldPath) {
                $oldFilesToDelete[] = [$disk, $oldPath];
            }

            return $stored;
        };

        try {
            DB::transaction(function () use ($request, $user, $data, $isStudent, $dir, $stageFile) {
                // 1. Akun inti (tabel users)
                $user->name = $data['name'];
                $user->email = $data['email'];
                $user->identifier_number = $data['identifier_number'];
                if ($isStudent && filled($data['supervisor_id'] ?? null)) {
                    $user->supervisor_id = (int) $data['supervisor_id'];
                }
                $user->save();

                // 2. Profile umum & lampiran gambar
                $profile = $this->profileFor($user);
                $profile->fill(Arr::only($data, [
                    'title',
                    'phone',
                    'city',
                    'report_name',
                    'clinic_name',
                    'clinic_address',
                    'show_str_on_report',
                ]));

                $profile->avatar_path = $stageFile($request->file('avatar'), $profile->avatar_path, 'public', "$dir/avatar");
                $profile->signature_path = $stageFile($request->file('signature'), $profile->signature_path, 'local', "$dir/signature");
                $profile->logo_path = $stageFile($request->file('logo'), $profile->logo_path, 'local', "$dir/logo");
                $profile->save();

                // 3. Data sesuai peran
                if ($isStudent) {
                    $academic = $profile->student()->firstOrNew([]);
                    $academic->fill(Arr::only($data, [
                        'university',
                        'study_program',
                        'enrollment_year',
                        'current_rotation',
                        'practice_site',
                    ]));
                    $academic->student_card_path = $stageFile(
                        $request->file('student_card'),
                        $academic->student_card_path,
                        'local',
                        "$dir/student-card"
                    );
                    $academic->save();
                } else {
                    $credential = $profile->clinician()->firstOrNew([]);
                    $credential->fill(Arr::only($data, [
                        'str_number',
                        'str_expires_at',
                        'sip_number',
                        'education_level',
                        'workplace',
                    ]));
                    $credential->str_document_path = $stageFile(
                        $request->file('str_document'),
                        $credential->str_document_path,
                        'local',
                        "$dir/str"
                    );
                    $credential->save();
                }
            });
        } catch (\Throwable $e) {
            foreach ($newFiles as [$disk, $path]) {
                Storage::disk($disk)->delete($path);
            }
            throw $e;
        }

        // Hapus berkas lama hanya setelah DB commit berhasil
        foreach ($oldFilesToDelete as [$disk, $path]) {
            Storage::disk($disk)->delete($path);
        }

        return redirect()->route('profile')->with('status', 'profile-updated');
    }

    /** Ganti kata sandi: PUT /profile/password */
    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validateWithBag('updatePassword', [
            'current_password' => ['required', 'current_password'],
            'password' => [
                'required',
                'confirmed',
                Password::min(8)
                    ->letters()
                    ->mixedCase()
                    ->numbers(),
            ],
        ], [
            'current_password.required'         => 'Kata sandi saat ini wajib diisi.',
            'current_password.current_password' => 'Kata sandi saat ini tidak sesuai.',
            'password.required'                 => 'Kata sandi baru wajib diisi.',
            'password.confirmed'                => 'Konfirmasi kata sandi baru tidak cocok.',
            'password.min'                      => 'Kata sandi baru minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.',
        ]);

        $user = $request->user();
        $user->update(['password' => Hash::make($validated['password'])]);

        $request->session()->regenerate();

        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }

        return back()->with('status', 'password-updated');
    }

    /** Hapus akun: DELETE /profile */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate(['password' => ['required', 'current_password']], [
            'password.required'         => 'Kata sandi wajib diisi untuk konfirmasi.',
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
            'signature'    => $profile->signature_path,
            'logo'         => $profile->logo_path,
            'str'          => $profile->clinician?->str_document_path,
            'student-card' => $profile->student?->student_card_path,
            default        => null,
        };

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }

    /** Unduh salinan data profile (JSON): GET /profile/export */
    public function export(Request $request): JsonResponse
    {
        $user = $request->user()->load(['profile.clinician', 'profile.student']);

        return response()->json(
            [
                'exported_at' => now()->toIso8601String(),
                'account'     => $user->only(['name', 'email', 'identifier_number', 'role']),
                'profile'     => $user->profile?->toArray(),
            ],
            200,
            ['Content-Disposition' => 'attachment; filename="data-profile-' . $user->id . '.json"'],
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

    /** Angka di kartu ringkasan: khusus data milik pengguna & bimbingannya. */
    private function stats(User $user): array
    {
        $patientIds = Patient::accessibleBy($user)->pluck('id');

        return [
            'patients'    => $patientIds->count(),
            'assessments' => PhysioAssessment::whereIn('patient_id', $patientIds)->count(),
            'reports'     => IcfReport::whereIn('patient_id', $patientIds)->count(),
        ];
    }
}
