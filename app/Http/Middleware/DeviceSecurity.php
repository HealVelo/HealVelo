<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class DeviceSecurity
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return $next($request);
        }

        $deviceId = $request->cookie('ef_device_id');
        $newCookie = false;

        if (!$deviceId) {
            $deviceId = (string) Str::uuid();
            $newCookie = true;
        }

        $deviceHash = hash('sha256', $deviceId);
        $sessionId = $request->session()->getId();

        $result = DB::transaction(function () use (
            $user,
            $request,
            $deviceHash,
            $sessionId
        ) {
            // Lock user untuk mencegah dua login
            // memproses kuota secara bersamaan.
            $lockedUser = $user->newQuery()
                ->whereKey($user->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            // 1. Periksa perangkat.
            $device = DB::table('user_devices')
                ->where('user_id', $lockedUser->id)
                ->where('device_hash', $deviceHash)
                ->first();

            if ($device && !$device->is_active) {
                return ['status' => 'device_revoked'];
            }

            if (!$device) {
                $deviceCount = DB::table('user_devices')
                    ->where('user_id', $lockedUser->id)
                    ->where('is_active', true)
                    ->count();

                if ($deviceCount >= config('device.limit')) {
                    return ['status' => 'device_limit'];
                }

                $deviceIdDb = DB::table('user_devices')
                    ->insertGetId([
                        'user_id' => $lockedUser->id,
                        'device_hash' => $deviceHash,
                        'device_name' => $request->userAgent()
                            ? Str::limit($request->userAgent(), 190)
                            : 'Unknown device',
                        'user_agent' => $request->userAgent(),
                        'ip_address' => $request->ip(),
                        'is_active' => true,
                        'last_seen_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                $device = DB::table('user_devices')
                    ->where('id', $deviceIdDb)
                    ->first();
            } else {
                DB::table('user_devices')
                    ->where('id', $device->id)
                    ->update([
                        'last_seen_at' => now(),
                        'ip_address' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                        'updated_at' => now(),
                    ]);
            }

            // 2. Periksa apakah sesi pernah dicabut.
            $existingSession = DB::table('user_device_sessions')
                ->where('session_id', $sessionId)
                ->first();

            if ($existingSession && $existingSession->revoked_at) {
                return ['status' => 'session_revoked'];
            }

            // 3. Catat atau perbarui sesi aktif.
            DB::table('user_device_sessions')->updateOrInsert(
                [
                    'session_id' => $sessionId,
                ],
                [
                    'user_id' => $lockedUser->id,
                    'user_device_id' => $device->id,
                    'last_seen_at' => now(),
                    'updated_at' => now(),
                    'created_at' => $existingSession
                        ? $existingSession->created_at
                        : now(),
                    'revoked_at' => null,
                ]
            );

            // 4. Ambil sesi yang masih aktif.
            $activeSessions = DB::table('user_device_sessions')
                ->where('user_id', $lockedUser->id)
                ->whereNull('revoked_at')
                ->where(
                    'last_seen_at',
                    '>=',
                    now()->subMinutes(config('device.timeout'))
                )
                ->orderByDesc('last_seen_at')
                ->orderByDesc('id')
                ->get();

            // 5. Cabut sesi yang melebihi batas.
            $limit = max(1, config('device.concurrent_limit'));

            $excessSessions = $activeSessions->slice($limit);

            foreach ($excessSessions as $oldSession) {
                DB::table('user_device_sessions')
                    ->where('id', $oldSession->id)
                    ->update([
                        'revoked_at' => now(),
                        'updated_at' => now(),
                    ]);

                // Hapus sesi Laravel dari database.
                DB::table('sessions')
                    ->where('id', $oldSession->session_id)
                    ->delete();
            }

            // Pastikan sesi saat ini tidak ikut dicabut.
            $currentSession = DB::table('user_device_sessions')
                ->where('session_id', $sessionId)
                ->first();

            if (!$currentSession || $currentSession->revoked_at) {
                return ['status' => 'session_revoked'];
            }

            return ['status' => 'allowed'];
        }, 3);

        // 6. Tangani hasil pemeriksaan.
        if ($result['status'] === 'device_limit') {
            return response()->view(
                'errors.device-limit',
                [],
                403
            );
        }

        if (
            $result['status'] === 'device_revoked' ||
            $result['status'] === 'session_revoked'
        ) {
            Auth::logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('login')
                ->withErrors([
                    'email' => 'Sesi Anda telah berakhir. Silakan login kembali.',
                ]);
        }

        // 7. Buat cookie identitas perangkat.
        $response = $next($request);

        if ($newCookie) {
            $response->headers->setCookie(
                cookie(
                    'ef_device_id',
                    $deviceId,
                    60 * 24 * 365,
                    '/',
                    null,
                    $request->isSecure(),
                    true,
                    false,
                    'lax'
                )
            );
        }

        return $response;
    }
}
