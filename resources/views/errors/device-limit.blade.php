<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Batas Perangkat Tercapai - HealVelo</title>
    <style>
        *, *::before, *::after { box-sizing: border-box; }
        body {
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #f8fafc;
            color: #0f172a;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 16px;
        }
        .card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            padding: 32px 24px;
            border-radius: 6px;
            text-align: center;
            max-width: 420px;
            width: 100%;
        }
        .icon-wrap {
            width: 48px;
            height: 48px;
            border-radius: 8px;
            background: #fef2f2;
            color: #dc2626;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 16px;
        }
        h2 { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
        p { font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 24px; }
        a.cta {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 10px 18px;
            background: #2563eb;
            color: #ffffff;
            text-decoration: none;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
        }
        a.cta:hover { background: #1d4ed8; }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon-wrap" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
                <path d="M12 8v4"/>
                <path d="M12 16h.01"/>
            </svg>
        </div>
        <h2>Batas Perangkat Tercapai</h2>
        <p>Akun Anda mencapai batas maksimal perangkat aktif. Keluarkan salah satu perangkat lain untuk melanjutkan.</p>
        <a href="{{ route('devices.index') }}" class="cta">Kelola Perangkat</a>
    </div>
</body>
</html>
