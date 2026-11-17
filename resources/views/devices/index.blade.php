
@extends('layouts.app')

@section('content')

<div class="container">

    <h3>Perangkat Saya</h3>

    <p>
        Perangkat terdaftar:
        {{ $devices->count() }} / {{ $limit }}
    </p>

    @if(session('success'))
        <div class="alert alert-success">
            {{ session('success') }}
        </div>
    @endif

    @foreach($devices as $device)

        <div class="card mb-3 p-3">

            <h5>
                {{ $device->device_name ?? 'Perangkat Tidak Dikenal' }}
            </h5>

            <p>
                IP: {{ $device->ip_address }}
            </p>

            <p>
                Terakhir aktif:
                {{ $device->last_seen_at ?? '-' }}
            </p>

            <form
                action="{{ route('devices.destroy', $device->id) }}"
                method="POST"
                onsubmit="return confirm('Keluarkan perangkat ini?')"
            >
                @csrf
                @method('DELETE')

                <button type="submit"
                        class="btn btn-danger btn-sm">
                    Keluarkan Perangkat
                </button>
            </form>

        </div>

    @endforeach

</div>

@endsection
