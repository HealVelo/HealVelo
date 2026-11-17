
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Batas Perangkat Tercapai - EasyFisio</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background: #f4f7fb;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
        }

        .card {
            background: white;
            padding: 35px;
            border-radius: 16px;
            text-align: center;
            max-width: 420px;
            box-shadow: 0 5px 25px rgba(0,0,0,.07);
        }

        h2 { color: #172554; }

        p { color: #64748b; line-height: 1.6; }

        a {
            display: inline-block;
            padding: 12px 20px;
            background: #2563eb;
            color: white;
            text-decoration: none;
            border-radius: 8px;
        }
    </style>
</head>
<body>
    <div class="card">
        <h2>Batas Perangkat Tercapai</h2>

        <p>
            Akun EasyFisio Anda telah mencapai
            batas maksimal perangkat terdaftar.
            Silakan keluarkan perangkat lain
            sebelum menggunakan perangkat ini.
        </p>

        <a href="{{ route('devices.index') }}">
            Kelola Perangkat
        </a>
    </div>
</body>
</html>
