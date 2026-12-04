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
                'user_id' => $request->user()?->id,
                'user_role' => $request->user()?->role ?? 'public',
            ]);

            return response()->json($response->json() ?? [
                'message' => 'Layanan RAG memberikan respons yang tidak dapat dibaca.',
            ], $response->status());
        } catch (Throwable $exception) {
            Log::warning('RAG chat service is unavailable.', [
                'user_id' => $request->user()?->id,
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
            'categories' => [],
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
            $question['user_name'] = $actorNames[$question['user_id'] ?? null]
                ?? (($question['user_role'] ?? null) === 'public' ? 'Pengunjung' : 'Pengguna');
            return $question;
        })->values();

        return Inertia::render('Rag/SupervisorDashboard', [
            ...$overview,
            'serviceConfigured' => $configured,
            'serviceAvailable' => $available,
            'serviceError' => $error,
        ]);
    }

    public function personalizationDashboard(Request $request): Response
    {
        $this->authorizeSupervisor($request);
        $settings = [
            'enabled' => true,
            'tone' => 'formal',
            'warmth' => 'warm',
            'enthusiasm' => 'balanced',
            'emoji_frequency' => 'rare',
            'layout' => 'structured',
            'headings_lists' => 'balanced',
            'custom_instructions' => '',
            'abbreviations' => '',
        ];
        $available = false;
        $error = null;

        if ($this->serviceConfigured()) {
            try {
                $response = $this->ragClient()->get('/internal/admin/settings');
                if ($response->successful()) {
                    $settings = array_replace($settings, $response->json('settings') ?? []);
                    $available = true;
                } else {
                    $error = 'Layanan RAG merespons dengan status ' . $response->status() . '.';
                }
            } catch (Throwable $exception) {
                Log::warning('RAG personalization settings could not load.', [
                    'user_id' => $request->user()->id,
                    'exception' => $exception,
                ]);
                $error = 'Layanan RAG belum dapat dihubungi.';
            }
        }

        return Inertia::render('Rag/Personalization', [
            'settings' => $settings,
            'serviceConfigured' => $this->serviceConfigured(),
            'serviceAvailable' => $available,
            'serviceError' => $error,
        ]);
    }

    public function updatePersonalization(Request $request): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'tone' => ['required', 'in:formal,friendly,casual'],
            'warmth' => ['required', 'in:neutral,warm,very_warm'],
            'enthusiasm' => ['required', 'in:calm,balanced,enthusiastic'],
            'emoji_frequency' => ['required', 'in:never,rare,often'],
            'layout' => ['required', 'in:concise,structured,conversational'],
            'headings_lists' => ['required', 'in:minimal,balanced,frequent'],
            'custom_instructions' => ['nullable', 'string', 'max:6000'],
            'abbreviations' => ['nullable', 'string', 'max:12000'],
        ]);
        // Laravel converts empty textarea values to null, while the Python
        // settings schema expects strings for these optional text fields.
        $validated['custom_instructions'] = $validated['custom_instructions'] ?? '';
        $validated['abbreviations'] = $validated['abbreviations'] ?? '';

        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }

        try {
            $response = $this->ragClient()->put('/internal/admin/settings', $validated);
            if ($response->successful()) {
                return back()->with('success', 'Personalisasi EasyFisio AI Assistant berhasil disimpan.');
            }
            return back()->with('warning', $this->upstreamMessage($response, 'Pengaturan chatbot tidak dapat disimpan.'));
        } catch (Throwable $exception) {
            Log::warning('RAG personalization update failed.', [
                'user_id' => $request->user()->id,
                'exception' => $exception,
            ]);
            return back()->with('warning', 'Layanan RAG belum dapat dihubungi. Pengaturan belum disimpan.');
        }
    }

    public function categoriesDashboard(Request $request): Response
    {
        $this->authorizeSupervisor($request);
        $categories = [];
        $available = false;
        $error = null;
        if ($this->serviceConfigured()) {
            try {
                $response = $this->ragClient()->get('/internal/admin/categories');
                if ($response->successful()) {
                    $categories = $response->json('categories') ?? [];
                    $available = true;
                } else {
                    $error = 'Layanan RAG merespons dengan status ' . $response->status() . '.';
                }
            } catch (Throwable $exception) {
                Log::warning('RAG document categories could not load.', [
                    'user_id' => $request->user()->id,
                    'exception' => $exception,
                ]);
                $error = 'Layanan RAG belum dapat dihubungi.';
            }
        }

        return Inertia::render('Rag/Categories', [
            'categories' => $categories,
            'serviceConfigured' => $this->serviceConfigured(),
            'serviceAvailable' => $available,
            'serviceError' => $error,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);
        return $this->categoryRequest($request, 'post', '/internal/admin/categories', [
            'name' => trim($validated['name']),
            'description' => trim($validated['description'] ?? '') ?: null,
            'is_active' => true,
        ], 'Kategori dokumen berhasil ditambahkan.');
    }

    public function updateCategory(Request $request, int $categoryId): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if (isset($validated['name'])) {
            $validated['name'] = trim($validated['name']);
        }
        if (array_key_exists('description', $validated)) {
            $validated['description'] = trim($validated['description'] ?? '') ?: null;
        }
        return $this->categoryRequest($request, 'patch', '/internal/admin/categories/' . $categoryId, $validated, 'Kategori dokumen berhasil diperbarui.');
    }

    public function deleteCategory(Request $request, int $categoryId): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }
        try {
            $response = $this->ragClient()->delete('/internal/admin/categories/' . $categoryId);
            if ($response->successful()) {
                return back()->with('success', 'Kategori dihapus. Dokumen di dalamnya tetap tersimpan tanpa kategori.');
            }
            return back()->with('warning', $this->upstreamMessage($response, 'Kategori tidak dapat dihapus.'));
        } catch (Throwable $exception) {
            Log::warning('RAG category removal failed.', ['user_id' => $request->user()->id, 'exception' => $exception]);
            return back()->with('warning', 'Layanan RAG belum dapat dihubungi.');
        }
    }

    private function categoryRequest(Request $request, string $method, string $path, array $payload, string $success): RedirectResponse
    {
        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }
        try {
            $response = $this->ragClient()->{$method}($path, $payload);
            if ($response->successful()) {
                return back()->with('success', $success);
            }
            return back()->with('warning', $this->upstreamMessage($response, 'Kategori tidak dapat disimpan.'));
        } catch (Throwable $exception) {
            Log::warning('RAG category update failed.', ['user_id' => $request->user()->id, 'exception' => $exception]);
            return back()->with('warning', 'Layanan RAG belum dapat dihubungi.');
        }
    }

    public function uploadDocument(Request $request): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'file' => [
                'required', 'file', 'max:20480',
                'mimes:pdf,xlsx,xls,xlsm,csv,png,jpg,jpeg,webp,tif,tiff,bmp',
            ],
            'category_id' => ['nullable', 'integer', 'min:1'],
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
                ->post('/internal/admin/documents', array_filter([
                    'uploaded_by' => $request->user()->id,
                    'category_id' => $validated['category_id'] ?? null,
                ], fn ($value) => $value !== null));

            if ($response->status() === 409) {
                return back()->with('warning', $this->upstreamMessage($response, 'Dokumen yang sama sudah pernah diunggah.'));
            }

            if (! $response->successful()) {
                return back()->with('warning', $this->upstreamMessage($response, 'Dokumen tidak dapat diproses oleh layanan RAG.'));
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

    public function updateDocumentCategory(Request $request, int $documentId): RedirectResponse
    {
        $this->authorizeSupervisor($request);
        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', 'min:1'],
        ]);
        if (! $this->serviceConfigured()) {
            return back()->with('warning', 'Layanan RAG belum dikonfigurasi pada server.');
        }
        try {
            $response = $this->ragClient()->patch('/internal/admin/documents/' . $documentId . '/category', [
                'category_id' => isset($validated['category_id']) ? (int) $validated['category_id'] : null,
            ]);
            if ($response->successful()) {
                return back()->with('success', 'Kategori dokumen berhasil diperbarui.');
            }
            return back()->with('warning', $this->upstreamMessage($response, 'Kategori dokumen tidak dapat diperbarui.'));
        } catch (Throwable $exception) {
            Log::warning('RAG document category update failed.', [
                'user_id' => $request->user()->id,
                'document_id' => $documentId,
                'exception' => $exception,
            ]);
            return back()->with('warning', 'Layanan RAG belum dapat dihubungi.');
        }
    }

    private function authorizeSupervisor(Request $request): void
    {
        abort_unless(
            in_array($request->user()?->role, ['admin', 'supervisor'], true),
            403,
            'Hanya admin atau supervisor yang dapat mengakses pengelolaan chatbot.'
        );
    }

    private function upstreamMessage(\Illuminate\Http\Client\Response $response, string $fallback): string
    {
        $detail = $response->json('detail');
        if (is_string($detail) && trim($detail) !== '') {
            return trim($detail);
        }

        if (is_array($detail)) {
            $messages = collect($detail)->map(function ($item) {
                if (is_string($item)) {
                    return trim($item);
                }
                if (! is_array($item) || ! is_string($item['msg'] ?? null)) {
                    return null;
                }

                $location = is_array($item['loc'] ?? null)
                    ? collect($item['loc'])->filter(fn ($part) => is_string($part) && $part !== 'body')->implode('.')
                    : '';

                return ($location !== '' ? $location . ': ' : '') . $item['msg'];
            })->filter(fn ($message) => is_string($message) && trim($message) !== '')->implode(' ');

            if ($messages !== '') {
                return $messages;
            }
        }

        return $fallback;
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
