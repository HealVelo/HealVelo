<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Kelola Perangkat - HealVelo</title>
    <style>
        *, *::before, *::after { box-sizing: border-box; }
        body {
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #f8fafc;
            color: #0f172a;
            margin: 0;
            padding: 24px 16px;
        }
        .container { max-width: 720px; margin: 0 auto; }
        .header {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 16px;
            margin-bottom: 20px;
        }
        h1 { font-size: 20px; font-weight: 700; margin: 0; }
        .meta { font-size: 13px; color: #475569; margin: 4px 0 0; }
        .actions { display: flex; gap: 8px; flex-wrap: wrap; }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 8px 14px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #334155;
        }
        .btn:hover { background: #f1f5f9; }
        .btn-primary { background: #2563eb; border-color: #2563eb; color: #ffffff; }
        .btn-primary:hover { background: #1d4ed8; }
        .btn-danger { background: #dc2626; border-color: #dc2626; color: #ffffff; }
        .btn-danger:hover { background: #b91c1c; }
        .alert {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            color: #065f46;
            padding: 12px 16px;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 16px;
        }
        .card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 16px;
            margin-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .device-info { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
        .icon-box {
            width: 40px;
            height: 40px;
            border-radius: 6px;
            background: #eff6ff;
            color: #2563eb;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .device-name { font-size: 14px; font-weight: 600; color: #0f172a; margin: 0 0 2px; word-break: break-word; }
        .device-meta { font-size: 12px; color: #64748b; margin: 0; }
        .empty {
            background: #ffffff;
            border: 1px dashed #cbd5e1;
            border-radius: 6px;
            padding: 32px 16px;
            text-align: center;
            font-size: 13px;
            color: #64748b;
        }
    </style>
</head>
<body>
<div class="container">
    <div class="header">
        <div>
            <h1>Perangkat Terdaftar</h1>
            <p class="meta">Terdaftar {{ $devices->count() }} dari batas {{ $limit }} perangkat aktif.</p>
        </div>
        <div class="actions">
            <a href="{{ route('dashboard') }}" class="btn btn-primary">Buka Dashboard</a>
            <a href="{{ route('settings') }}" class="btn">Pengaturan</a>
        </div>
    </div>

    @if(session('success'))
        <div class="alert" role="status">{{ session('success') }}</div>
    @endif

    @forelse($devices as $device)
        <div class="card">
            <div class="device-info">
                <div class="icon-box" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="20" height="14" x="2" y="3" rx="2"/>
                        <line x1="8" x2="16" y1="21" y2="21"/>
                        <line x1="12" x2="12" y1="17" y2="21"/>
                    </svg>
                </div>
                <div>
                    <p class="device-name">{{ \Illuminate\Support\Str::limit($device->device_name ?? 'Perangkat Tidak Dikenal', 80) }}</p>
                    <p class="device-meta">
                        IP: {{ $device->ip_address ?? '-' }} &middot;
                        Aktif terakhir: {{ $device->last_seen_at ? \Illuminate\Support\Carbon::parse($device->last_seen_at)->locale('id')->diffForHumans() : '-' }}
                    </p>
                </div>
            </div>
            <form action="{{ route('devices.destroy', $device->id) }}" method="POST" onsubmit="return confirm('Keluarkan perangkat ini dari akun Anda?')">
                @csrf
                @method('DELETE')
                <button type="submit" class="btn btn-danger">Keluarkan</button>
            </form>
        </div>
    @empty
        <div class="empty">Belum ada perangkat aktif tercatat pada akun ini.</div>
    @endforelse
</div>
</body>
</html>
