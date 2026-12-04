<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class RagController extends Controller
{
    public function chat(): Response
    {
        return Inertia::render('Rag/Chat', [
            'serviceConfigured' => $this->serviceConfigured(),
        ]);
    }

    public function ask(Request $request)
    {
        $validated = $request->validate([
            'question' => ['required', 'string', 'min:3', 'max:2000'],
        ]);

        if (! $this->serviceConfigured()) {
            return response()->json([
                'message' => 'Layanan RAG belum dikonfigurasi pada server.',
            ], 503);
        }

        try {
            $response = $this->ragClient()->post('/v1/chat', [
                'question' => $validated['question'],
                'user_id' => $request->user()->id,
                'user_role' => $request->user()->role,
            ]);

            return response()->json($response->json() ?? [
                'message' => 'Layanan RAG memberikan respons yang tidak dapat dibaca.',
            ], $response->status());
        } catch (Throwable $exception) {
            Log::warning('RAG chat service is unavailable.', [
                'user_id' => $request->user()->id,
                'exception' => $exception,
            ]);

            return response()->json([
                'message' => 'Asisten sedang tidak dapat dihubungi. Silakan coba lagi sebentar.',
            ], 503);
        }
    }

    public function supervisorDashboard(Request $request): Response
    {
        $this->authorizeSupervisor($request);

        $configured = $this->serviceConfigured();
        $available = false;
        $error = null;
        $overview = [
            'stats' => ['documents' => 0, 'ready_documents' => 0, 'chunks' => 0, 'questions' => 0],
            'documents' => [],
            'questions' => [],
        ];

        if ($configured) {
            try {
                $response = $this->ragClient()->get('/internal/admin/overview');
                if ($response->successful()) {
                    $overview = array_replace_recursive($overview, $response->json() ?? []);
                    $available = true;
                } else {
                    $error = 'Layanan RAG merespons dengan status ' . $response->status() . '.';
                }
            } catch (Throwable $exception) {
                Log::warning('RAG dashboard could not load its service data.', [
                    'user_id' => $request->user()->id,
                    'exception' => $exception,
                ]);
                $error = 'Layanan RAG belum dapat dihubungi.';
            }
        }

        $actorIds = collect($overview['documents'])
            ->pluck('uploaded_by')
            ->merge(collect($overview['questions'])->pluck('user_id'))
            ->filter()
            ->unique()
            ->values();
        $actorNames = $actorIds->isEmpty()
            ? collect()
            : User::whereIn('id', $actorIds)->pluck('name', 'id');

        $overview['documents'] = collect($overview['documents'])->map(function (array $document) use ($actorNames) {
            $document['uploader_name'] = $actorNames[$document['uploaded_by'] ?? null] ?? 'Pengguna';
            return $document;
        })->values();

        $overview['questions'] = collect($overview['questions'])->map(function (array $question) use ($actorNames) {
            $question['user_name'] = $actorNames[$question['user_id'] ?? null] ?? 'Pengguna';
            return $question;
        })->values();

        return Inertia::render('Rag/SupervisorDashboard', [
            ...$overview,
            'serviceConfigured' => $configured,
            'serviceAvailable' => $available,
            'serviceError' => $error,
        ]);
    }

    public function uploadDocument(Request $request): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'file' => [
                'required', 'file', 'max:20480',
                'mimes:pdf,xlsx,xls,xlsm,csv,png,jpg,jpeg,webp,tif,tiff,bmp',
            ],
        ]);

        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }

        try {
            $file = $validated['file'];
            $response = $this->ragClient()
                ->attach(
                    'file',
                    file_get_contents($file->getRealPath()),
                    $file->getClientOriginalName(),
                    ['Content-Type' => $file->getMimeType() ?: 'application/octet-stream'],
                )
                ->post('/internal/admin/documents', [
                    'uploaded_by' => $request->user()->id,
                ]);

            if ($response->status() === 409) {
                return back()->with('warning', $response->json('detail', 'Dokumen yang sama sudah pernah diunggah.'));
            }

            if (! $response->successful()) {
                return back()->with('warning', $response->json('detail', 'Dokumen tidak dapat diproses oleh layanan RAG.'));
            }

            return back()->with('success', 'Dokumen diterima. Proses ekstraksi teks dan embedding berjalan di latar belakang.');
        } catch (Throwable $exception) {
            Log::warning('RAG document upload failed.', [
                'user_id' => $request->user()->id,
                'exception' => $exception,
            ]);

            return back()->with('warning', 'Layanan RAG belum dapat dihubungi. Dokumen belum diunggah.');
        }
    }

    public function deleteDocument(Request $request, int $documentId): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }

        try {
            $response = $this->ragClient()->delete('/internal/admin/documents/' . $documentId);
            if ($response->successful()) {
                return back()->with('success', 'Dokumen dan seluruh chunk vektornya telah dihapus.');
            }
            if ($response->status() === 404) {
                return back()->with('warning', 'Dokumen tidak ditemukan. Muat ulang dashboard RAG.');
            }
        } catch (Throwable $exception) {
            Log::warning('RAG document removal failed.', [
                'user_id' => $request->user()->id,
                'document_id' => $documentId,
                'exception' => $exception,
            ]);
        }

        return back()->with('warning', 'Dokumen tidak dapat dihapus karena layanan RAG belum dapat dihubungi.');
    }

    private function authorizeSupervisor(Request $request): void
    {
        abort_unless($request->user()?->role === 'supervisor', 403, 'Hanya supervisor yang dapat mengakses dashboard RAG.');
    }

    private function serviceConfigured(): bool
    {
        return filled(config('services.rag.url')) && filled(config('services.rag.token'));
    }

    private function ragClient(): PendingRequest
    {
        return Http::baseUrl(rtrim((string) config('services.rag.url'), '/'))
            ->withToken((string) config('services.rag.token'))
            ->acceptJson()
            ->connectTimeout(10)
            ->timeout((int) config('services.rag.timeout', 60));
    }
}
