<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DeviceController extends Controller
{
    public function index(Request $request)
    {
        $devices = DB::table('user_devices')
            ->where('user_id', $request->user()->id)
            ->where('is_active', true)
            ->orderByDesc('last_seen_at')
            ->get();

        return view('devices.index', [
            'devices' => $devices,
            'limit' => config('device.limit'),
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $userId = $request->user()->id;

        DB::transaction(function () use ($userId, $id) {

            $device = DB::table('user_devices')
                ->where('user_id', $userId)
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            abort_unless($device, 404);

            // Ambil seluruh sesi perangkat.
            $sessions = DB::table('user_device_sessions')
                ->where('user_device_id', $device->id)
                ->whereNull('revoked_at')
                ->get();

            // Cabut seluruh sesi perangkat.
            DB::table('user_device_sessions')
                ->where('user_device_id', $device->id)
                ->whereNull('revoked_at')
                ->update([
                    'revoked_at' => now(),
                    'updated_at' => now(),
                ]);

            // Hapus sesi dari database Laravel.
            foreach ($sessions as $session) {
                DB::table('sessions')
                    ->where('id', $session->session_id)
                    ->delete();
            }

            // Nonaktifkan perangkat.
            DB::table('user_devices')
                ->where('id', $device->id)
                ->update([
                    'is_active' => false,
                    'updated_at' => now(),
                ]);
        });

        return back()->with(
            'success',
            'Perangkat berhasil dikeluarkan.'
        );
    }
}
