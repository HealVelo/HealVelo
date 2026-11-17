<?php

namespace App\Http\Controllers;

use App\Models\UserSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    /** Halaman Settings: GET /settings */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $settings = UserSetting::forUser($user);

        return Inertia::render('Settings', [
            'settings' => $settings->only([
                'report_paper_size', 'report_show_logo', 'report_show_signature', 'report_footer',
                'per_page', 'landing_page',
                'notify_report_ready', 'notify_evaluation_due', 'notify_new_student', 'notify_via_email',
            ]),
            'options' => [
                'paper_sizes' => UserSetting::PAPER_SIZES,
                'per_page' => UserSetting::PER_PAGE,
                'landing_pages' => collect(UserSetting::LANDING_PAGES)
                    ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                    ->values(),
            ],
            'isStudent' => $user->role === 'mahasiswa',
            'sessionsSupported' => $this->usesDatabaseSessions(),
            'sessions' => $this->sessions($request),
            'status' => session('status'),
        ]);
    }

    /** Simpan pengaturan: PATCH /settings */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'report_paper_size' => ['required', Rule::in(UserSetting::PAPER_SIZES)],
            'report_show_logo' => ['boolean'],
            'report_show_signature' => ['boolean'],
            'report_footer' => ['nullable', 'string', 'max:200'],
            'per_page' => ['required', 'integer', Rule::in(UserSetting::PER_PAGE)],
            'landing_page' => ['required', Rule::in(array_keys(UserSetting::LANDING_PAGES))],
            'notify_report_ready' => ['boolean'],
            'notify_evaluation_due' => ['boolean'],
            'notify_new_student' => ['boolean'],
            'notify_via_email' => ['boolean'],
        ], [
            'report_footer.max' => 'Catatan kaki maksimal 200 karakter.',
        ]);

        UserSetting::forUser($request->user())->update($validated);

        return back()->with('status', 'settings-updated');
    }

    /** Keluarkan semua perangkat lain: DELETE /settings/sessions */
    public function destroyOtherSessions(Request $request): RedirectResponse
    {
        $request->validateWithBag('logoutOthers', [
            'password' => ['required', 'current_password'],
        ], [
            'password.required' => 'Kata sandi wajib diisi.',
            'password.current_password' => 'Kata sandi tidak sesuai.',
        ]);

        abort_unless($this->usesDatabaseSessions(), 400);

        DB::table($this->sessionTable())
            ->where('user_id', $request->user()->id)
            ->where('id', '!=', $request->session()->getId())
            ->delete();

        return back()->with('status', 'sessions-revoked');
    }

    /** Keluarkan satu perangkat: DELETE /settings/sessions/{session} (hash, bukan ID asli). */
    public function destroySession(Request $request, string $session): RedirectResponse
    {
        abort_unless($this->usesDatabaseSessions(), 400);

        $row = DB::table($this->sessionTable())
            ->where('user_id', $request->user()->id)
            ->get(['id'])
            ->first(fn ($s) => hash_equals(hash('sha256', $s->id), $session));

        abort_unless($row, 404);

        // Sesi yang sedang dipakai tidak boleh dihapus dari sini (pakai Logout).
        abort_if($row->id === $request->session()->getId(), 422);

        DB::table($this->sessionTable())->where('id', $row->id)->delete();

        return back()->with('status', 'session-revoked');
    }

    // ------------------------------------------------------------------
    // Helper
    // ------------------------------------------------------------------

    private function usesDatabaseSessions(): bool
    {
        return config('session.driver') === 'database';
    }

    private function sessionTable(): string
    {
        return config('session.table', 'sessions');
    }

    /** Daftar perangkat yang sedang login. ID asli sesi tidak dikirim ke browser. */
    private function sessions(Request $request): array
    {
        if (! $this->usesDatabaseSessions()) {
            return [];
        }

        $currentId = $request->session()->getId();

        return DB::table($this->sessionTable())
            ->where('user_id', $request->user()->id)
            ->orderByDesc('last_activity')
            ->get()
            ->map(fn ($s) => [
                'key' => hash('sha256', $s->id),
                'ip' => $s->ip_address,
                'device' => $this->describeAgent((string) $s->user_agent),
                'mobile' => (bool) preg_match('/Android|iPhone|iPad|Mobile/i', (string) $s->user_agent),
                'last_active' => Carbon::createFromTimestamp($s->last_activity)->locale('id')->diffForHumans(),
                'current' => $s->id === $currentId,
            ])
            ->all();
    }

    private function describeAgent(string $ua): string
    {
        $browser = match (true) {
            str_contains($ua, 'Edg/') => 'Edge',
            str_contains($ua, 'OPR/') => 'Opera',
            str_contains($ua, 'Firefox/') => 'Firefox',
            str_contains($ua, 'Chrome/') => 'Chrome',
            str_contains($ua, 'Safari/') => 'Safari',
            default => 'Browser',
        };

        // Urutan penting: Android memuat "Linux", iPhone/iPad memuat "Mac OS".
        $os = match (true) {
            str_contains($ua, 'Windows') => 'Windows',
            str_contains($ua, 'Android') => 'Android',
            str_contains($ua, 'iPhone'), str_contains($ua, 'iPad') => 'iOS',
            str_contains($ua, 'Mac OS') => 'macOS',
            str_contains($ua, 'Linux') => 'Linux',
            default => 'perangkat tidak dikenal',
        };

        return "$browser di $os";
    }
}