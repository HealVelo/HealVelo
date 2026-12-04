
<?php

use App\Http\Controllers\SettingsController;
use App\Models\UserSetting;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Models\Patient;
use App\Models\PhysioAssessment;
use App\Models\IcfReport;
use App\Models\ProgressEvaluation;
use App\Models\SpecialTest;
use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Requests\StoreAssessmentRequest;
use App\Http\Requests\StorePatientRequest;
use App\Services\AiPhysioService;
use Illuminate\Support\Facades\Storage;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\RagController;

/*
|--------------------------------------------------------------------------
| Web Routes - HealVelo PhysioKit & Clinical EHR
|--------------------------------------------------------------------------
*/

// Halaman publik EasyFisio; pengguna yang sudah masuk tetap diarahkan ke halaman awalnya.
Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route(UserSetting::forUser(auth()->user())->landing_page);
    }

    return Inertia::render('Welcome');
});

// ==========================================
// 1. GUEST ROUTES (AUTENTIKASI AKUN)
// ==========================================

Route::middleware('guest')->group(function () {

    Route::get('/login', [AuthController::class, 'showLogin'])
        ->name('login');

    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('login.attempt');

    Route::get('/register', [AuthController::class, 'showRegister'])
        ->name('register');

    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:10,1')
        ->name('register.store');

});

// Chatbot RAG tersedia untuk pengunjung publik dan pengguna yang sudah masuk.
Route::get('/rag/chat', fn () => redirect('/'))->name('rag.chat');
Route::post('/rag/chat/ask', [RagController::class, 'ask'])
    ->middleware('throttle:20,1')
    ->name('rag.chat.ask');

// ==========================================
// 2. AUTHENTICATED ROUTES (PORTAL KLINIS)
// ==========================================

Route::middleware([
    'auth',
    'throttle:60,1',
    'device.security',
])->group(function () {

    // ------------------------------------------
    // ACTION LOGOUT RESMI
    // ------------------------------------------

    Route::post('/logout', [AuthController::class, 'logout'])
        ->name('logout');

    // ------------------------------------------
    // DASHBOARD OVERVIEW
    // ------------------------------------------

    Route::get('/dashboard', function (Request $request) {
        $user = $request->user();
        $patientIds = Patient::accessibleBy($user)->pluck('id');

        $regioLabels = collect(config('physio_tests.regios', []))->mapWithKeys(
            fn ($cfg, $key) => [$key => $cfg['label'] ?? ucfirst(str_replace('_', ' ', (string) $key))]
        );

        $recentPatients = Patient::accessibleBy($user)
            ->with('latestAssessment')
            ->withCount('assessments')
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($p) {
                $words = preg_split('/\s+/', trim((string) $p->name)) ?: [];
                $initials = count($words) >= 2
                    ? strtoupper(substr($words[0], 0, 1) . substr($words[1], 0, 1))
                    : strtoupper(substr((string) $p->name, 0, 2));

                return [
                    'id'                => $p->id,
                    'initials'          => $initials ?: 'PX',
                    'name'              => $p->name,
                    'no_rm'             => $p->no_rm ?? '-',
                    'complaint'         => $p->medical_diagnosis
                        ?? $p->latestAssessment?->keluhan_utama
                        ?? 'Pemeriksaan Klinis',
                    'assessments_count' => (int) $p->assessments_count,
                    'created_at'        => $p->created_at?->format('Y-m-d') ?? '-',
                ];
            })
            ->values();

        $areaBreakdown = PhysioAssessment::whereIn('patient_id', $patientIds)
            ->selectRaw('selected_regio, count(*) as total')
            ->groupBy('selected_regio')
            ->orderByDesc('total')
            ->get()
            ->map(function ($row) use ($regioLabels) {
                $key = $row->selected_regio ?: 'lainnya';

                return [
                    'key'   => $key,
                    'name'  => $regioLabels[$key] ?? ucfirst(str_replace('_', ' ', (string) $key)),
                    'value' => (int) $row->total,
                ];
            })
            ->values();

        $startDate = now()->subDays(6)->startOfDay();
        $rawDaily = PhysioAssessment::whereIn('patient_id', $patientIds)
            ->where('created_at', '>=', $startDate)
            ->get(['created_at'])
            ->groupBy(fn ($a) => $a->created_at->format('Y-m-d'))
            ->map->count();

        $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        $weeklyActivity = collect(range(6, 0))->map(function ($daysAgo) use ($rawDaily, $dayNames) {
            $date = now()->subDays($daysAgo);

            return [
                'day'   => $dayNames[$date->dayOfWeek],
                'date'  => $date->format('d/m'),
                'value' => (int) ($rawDaily[$date->format('Y-m-d')] ?? 0),
            ];
        })->values();

        return Inertia::render('Dashboard', [
            'userName' => $user->name ?? 'Physio Pro',
            'userRole' => $user->role ?? 'mahasiswa',
            'stats'    => [
                'totalPatients'    => $patientIds->count(),
                'assessments'      => PhysioAssessment::whereIn('patient_id', $patientIds)->count(),
                'generatedReports' => IcfReport::whereIn('patient_id', $patientIds)->count(),
                'evaluations'      => ProgressEvaluation::whereIn('patient_id', $patientIds)->count(),
            ],
            'recentPatients' => $recentPatients,
            'areaBreakdown'  => $areaBreakdown,
            'weeklyActivity' => $weeklyActivity,
        ]);
    })->name('dashboard');

    // Dashboard pengelolaan chatbot dan basis pengetahuan untuk admin/supervisor.
    Route::prefix('supervisor/rag')->name('supervisor.rag.')->group(function () {
        Route::get('/', [RagController::class, 'supervisorDashboard'])->name('index');
        Route::get('/personalization', [RagController::class, 'personalizationDashboard'])->name('personalization');
        Route::put('/personalization', [RagController::class, 'updatePersonalization'])
            ->middleware('throttle:20,1')
            ->name('personalization.update');
        Route::get('/categories', [RagController::class, 'categoriesDashboard'])->name('categories');
        Route::post('/categories', [RagController::class, 'storeCategory'])
            ->middleware('throttle:20,1')
            ->name('categories.store');
        Route::patch('/categories/{categoryId}', [RagController::class, 'updateCategory'])->name('categories.update');
        Route::delete('/categories/{categoryId}', [RagController::class, 'deleteCategory'])->name('categories.destroy');
        Route::post('/documents', [RagController::class, 'uploadDocument'])
            ->middleware('throttle:10,1')
            ->name('documents.store');
        Route::patch('/documents/{documentId}/category', [RagController::class, 'updateDocumentCategory'])
            ->name('documents.category.update');
        Route::delete('/documents/{documentId}', [RagController::class, 'deleteDocument'])
            ->name('documents.destroy');
    });

    // ------------------------------------------
    // PATIENTS MODULE
    // ------------------------------------------

    // Generator Nomor Rekam Medis Otomatis

    Route::get('/api/patients/generate-rm', function () {

        $maxRm = Patient::whereNotNull('no_rm')
            ->pluck('no_rm')
            ->filter(fn ($rm) => ctype_digit((string) $rm))
            ->map(fn ($rm) => (int) $rm)
            ->max();

        $nextNumber = $maxRm ? ($maxRm + 1) : 10001;

        return response()->json([
            'no_rm' => (string) $nextNumber
        ]);

    })->name('patients.generate-rm');


    // Direktori Pasien Terdaftar

    Route::get('/patients', function (Request $request) {

        $search = trim((string) $request->query('search', ''));

        $paginated = Patient::accessibleBy($request->user())
            ->with('latestAssessment')
            ->when($search !== '', function ($query) use ($search) {

                $like = '%' . strtolower($search) . '%';

                $query->where(function ($q) use ($like) {

                    $q->whereRaw('LOWER(name) LIKE ?', [$like])

                        ->orWhereRaw(
                            "LOWER(COALESCE(no_rm, '')) LIKE ?",
                            [$like]
                        )

                        ->orWhereRaw(
                            "LOWER(COALESCE(medical_diagnosis, '')) LIKE ?",
                            [$like]
                        )

                        ->orWhereHas('latestAssessment', function ($aq) use ($like) {

                            $aq->whereRaw(
                                "LOWER(COALESCE(keluhan_utama, '')) LIKE ?",
                                [$like]
                            );

                        });

                });

            })
            ->latest()
            ->paginate(UserSetting::forUser(auth()->user())->per_page)
            ->withQueryString();

        $patientsData = collect($paginated->items())->map(function ($p) {

            $words = explode(' ', trim($p->name));

            $initials = count($words) >= 2
                ? strtoupper(
                    substr($words[0], 0, 1) .
                    substr($words[1], 0, 1)
                )
                : strtoupper(substr($p->name, 0, 2));

            return [
                'id'         => $p->id,
                'initials'   => $initials,
                'name'       => $p->name,
                'no_rm'      => $p->no_rm ?? '-',
                'age'        => $p->age,
                'gender'     => $p->gender,
                'complaint'  => $p->medical_diagnosis
                    ?? $p->latestAssessment?->keluhan_utama
                    ?? 'Pemeriksaan Klinis',
                'created_at' => $p->created_at->format('Y-m-d'),
            ];

        });

        return Inertia::render('Patients/Index', [
            'patients'      => $patientsData,
            'currentPage'   => $paginated->currentPage(),
            'totalPages'    => $paginated->lastPage(),
            'totalPatients' => $paginated->total(),
            'search'        => $search,
        ]);

    })->name('patients');


    // Simpan Pendaftaran Pasien Baru

    Route::post('/patients', function (StorePatientRequest $request) {

        $validated = $request->validated();

        if ($request->hasFile('clinical_attachment')) {

            $path = $request->file('clinical_attachment')
                ->store('clinical_attachments', 'local');

            $validated['clinical_attachment_path'] = $path;
        }

        unset($validated['clinical_attachment']);

        $validated['user_id'] = $request->user()?->id;

        Patient::create($validated);

        return redirect()
            ->route('patients')
            ->with('success', 'Pasien baru berhasil didaftarkan.');

    })->name('patients.store');


    // Detail Profil & Riwayat Pasien

    Route::get('/patients/{patient}', function (
        Request $request,
        Patient $patient
    ) {

        abort_unless(
            $patient->canBeAccessedBy($request->user()),
            403,
            'Anda tidak memiliki akses ke rekam medis pasien ini.'
        );

        $patient->load([
            'assessments' => fn ($q) => $q->latest(),
            'icfReports'  => fn ($q) => $q->latest(),
            'evaluations' => fn ($q) => $q->latest(),
        ]);

        return Inertia::render('Patients/Show', [
            'patient' => $patient
        ]);

    })->name('patients.show');


    // Streaming Berkas Penunjang Radiologi

    Route::get('/patients/{patient}/attachment', function (
        Request $request,
        Patient $patient
    ) {

        abort_unless(
            $patient->canBeAccessedBy($request->user()),
            403,
            'Anda tidak memiliki akses ke berkas lampiran pasien ini.'
        );

        if (!$patient->clinical_attachment_path) {
            abort(404, 'Berkas lampiran klinis tidak ditemukan di penyimpanan server.');
        }

        if (Storage::disk('local')->exists($patient->clinical_attachment_path)) {
            return Storage::disk('local')
                ->response($patient->clinical_attachment_path);
        }

        if (Storage::disk('public')->exists($patient->clinical_attachment_path)) {
            return Storage::disk('public')
                ->response($patient->clinical_attachment_path);
        }

        abort(404, 'Berkas lampiran klinis tidak ditemukan di penyimpanan server.');

    })->name('patients.attachment');


    // ------------------------------------------
    // PHYSIO KIT & CLINICAL ASSESSMENT MODULE
    // ------------------------------------------

    Route::get('/physio-kit', fn () =>
        Inertia::render('PhysioKit/Index')
    )->name('physio-kit');


    // Form Pemeriksaan Fisik Terstandar

    Route::get('/physio-kit/assessment', function (Request $request) {

        $patients = Patient::accessibleBy($request->user())
            ->select('id', 'name', 'no_rm', 'age')
            ->latest()
            ->limit(100)
            ->get();

        $areaMap = [
            'cervical_spine'      => 'cervical',
            'ankle'               => 'ankle_foot',
            'wrist'               => 'wrist_hand',
            'pediatric_full_body' => 'cervical',
        ];
        $rawArea = strtolower((string) $request->query('area', 'cervical'));
        $normalizedArea = $areaMap[$rawArea] ?? $rawArea;
        $allowedAreas = array_keys(config('physio_tests.regios', []));
        if (! in_array($normalizedArea, $allowedAreas, true)) {
            $normalizedArea = 'cervical';
        }

        $specialTestsCatalog = SpecialTest::orderBy('test_number')
            ->get([
                'id',
                'test_number',
                'regio_key',
                'regio_label',
                'suspected_condition',
                'name',
                'positive_criteria',
                'procedure',
                'is_red_flag',
            ]);

        return Inertia::render('PhysioKit/Assessment', [
            'area'                => $normalizedArea,
            'patient_id'          => $request->query('patient_id', ''),
            'patients'            => $patients,
            'specialTestsCatalog' => $specialTestsCatalog,
        ]);

    })->name('physio-kit.assessment');


    // Simpan Asesmen & Analisis AI (ICF)

    Route::post('/physio-kit/assessment', function (
        StoreAssessmentRequest $request,
        AiPhysioService $aiService
    ) {

        $assessment = PhysioAssessment::create($request->validated());

        try {

            $aiOutput = $aiService->generateIcfAnalysis($assessment);

            $icfReport = IcfReport::create([

                'patient_id' => $assessment->patient_id,
                'assessment_id' => $assessment->id,
                'clinical_summary' => $aiOutput['clinical_summary'] ?? null,
                'clinical_findings' => $aiOutput['clinical_findings'] ?? [],
                'model_version' => $aiOutput['model_version'] ?? null,
                'model_explanation' => $aiOutput['model_explanation'] ?? null,

                'body_structure' => $aiOutput['body_structure'] ?? [],
                'body_function' => $aiOutput['body_function'] ?? [],

                'activities_participation' =>
                    $aiOutput['activities_participation'] ?? [],

                'environmental_factors' =>
                    $aiOutput['environmental_factors'] ?? [],

                'personal_factors' =>
                    $aiOutput['personal_factors'] ?? [],

                'short_term_goals' =>
                    $aiOutput['short_term_goals'] ?? [],

                'long_term_goals' =>
                    $aiOutput['long_term_goals'] ?? [],

                'interventions_fitt' =>
                    $aiOutput['interventions_fitt'] ?? [],

                'education' => $aiOutput['education'] ?? null,

            ]);

            return redirect()
                ->route('physio-kit.treatment-plan', [
                    'report' => $icfReport->id
                ])
                ->with(
                    'success',
                    'Analisis model klinis selesai. Tinjau kembali temuan sebelum menetapkan diagnosis atau rencana terapi.'
                );

        } catch (\Throwable $e) {

            \Illuminate\Support\Facades\Log::error('Physio assessment analysis failed.', [
                'assessment_id' => $assessment->id,
                'exception' => $e,
            ]);

            return redirect()
                ->route('patients.show', $assessment->patient_id)
                ->with(
                    'warning',
                    'Assessment tersimpan, namun analisis model gagal. Silakan periksa log aplikasi atau coba kembali.'
                );

        }

    })->name('physio-kit.assessment.store');


    // Lembar Cetak & Pratinjau Laporan ICF Dinamis

    Route::get('/physio-kit/treatment-plan', function (Request $request) {

        $report = IcfReport::with([
            'patient.evaluations',
            'assessment'
        ])->findOrFail($request->query('report'));

        abort_unless(
            $report->patient &&
            $report->patient->canBeAccessedBy($request->user()),
            403,
            'Anda tidak memiliki akses ke laporan klinik ini.'
        );

        $user = auth()->user()
            ? auth()->user()->load('supervisor')
            : null;

        $supervisorsList = User::where('role', 'supervisor')
            ->select('id', 'name')
            ->orderBy('name')
            ->limit(100)
            ->get();

        $studentsList = ($user && $user->role === 'supervisor')
            ? $user->students()
                ->select('id', 'name')
                ->orderBy('name')
                ->limit(100)
                ->get()
            : collect();

        return Inertia::render('PhysioKit/TreatmentPlan', [

            'report' => $report,

            'currentUser' => $user ? [

                'id' => $user->id,
                'name' => $user->name,
                'nim' => $user->identifier_number ?? '',
                'role' => $user->role ?? 'mahasiswa',

                'supervisor' => [
                    'id' => $user->supervisor?->id ?? null,
                    'name' => $user->supervisor?->name ?? '',
                    'nik' => $user->supervisor?->identifier_number ?? '',
                ],

            ] : null,

            'availableSupervisors' => $supervisorsList,
            'availableStudents' => $studentsList,
            'currentDate' => now()->translatedFormat('d F Y'),

        ]);

    })->name('physio-kit.treatment-plan');


    // ------------------------------------------
    // PROGRESS TRACKING (EVALUATION) MODULE
    // ------------------------------------------

    Route::get('/progress-tracking', function (Request $request) {

        $patientId = $request->query('patient_id');

        $patients = Patient::accessibleBy($request->user())
            ->select('id', 'name', 'no_rm')
            ->latest()
            ->limit(100)
            ->get();

        $selectedPatient = null;
        $evaluations = [];

        if ($patientId) {

            $selectedPatient = Patient::accessibleBy($request->user())
                ->with('evaluations')
                ->findOrFail($patientId);

            $evaluations = $selectedPatient->evaluations;

        } elseif ($patients->isNotEmpty()) {

            $selectedPatient = Patient::accessibleBy($request->user())
                ->with('evaluations')
                ->find($patients->first()->id);

            $evaluations = $selectedPatient
                ? $selectedPatient->evaluations
                : [];

        }

        return Inertia::render('ProgressTracking/Index', [
            'patients' => $patients,
            'selectedPatient' => $selectedPatient,
            'evaluations' => $evaluations,
        ]);

    })->name('progress-tracking');


    Route::post('/progress-tracking', function (Request $request) {

        $validated = $request->validate([
            'patient_id'      => ['required', 'exists:patients,id'],
            'session_code'    => ['nullable', 'string', 'max:20'],
            'session_name'    => ['nullable', 'string', 'max:20'],
            'evaluation_date' => ['required', 'date', 'max:50'],
            'pain_nrs'        => ['required', 'array', 'max:20'],
            'mmt_records'     => ['nullable', 'array', 'max:100'],
            'lgs_records'     => ['nullable', 'array', 'max:100'],
            'gmfm_score'      => ['nullable', 'numeric', 'min:0', 'max:100'],
            'ashworth_score'  => ['nullable', 'string', 'max:50'],
            'clinical_notes'  => ['required', 'string', 'min:5', 'max:2000'],
        ], [
            'patient_id.required'     => 'Pasien wajib dipilih.',
            'evaluation_date.required'=> 'Tanggal evaluasi wajib diisi.',
            'evaluation_date.date'    => 'Format tanggal evaluasi tidak valid.',
            'clinical_notes.required' => 'Catatan klinis evaluasi wajib diisi.',
            'clinical_notes.min'      => 'Catatan klinis minimal 5 karakter.',
            'gmfm_score.min'          => 'Skor GMFM minimal 0%.',
            'gmfm_score.max'          => 'Skor GMFM maksimal 100%.',
        ]);

        $patient = Patient::findOrFail($validated['patient_id']);

        abort_unless(
            $patient->canBeAccessedBy($request->user()),
            403,
            'Anda tidak memiliki akses untuk mengevaluasi pasien ini.'
        );

        $sessionVal = $validated['session_name']
            ?? $validated['session_code']
            ?? 'T1';

        $validated['session_name'] = $sessionVal;

        unset($validated['session_code']);

        $rawDate = $request->input('evaluation_date');

        $validated['evaluation_date'] = !empty($rawDate)
            ? $rawDate
            : now()->format('Y-m-d');

        ProgressEvaluation::create($validated);

        return redirect()
            ->route('progress-tracking', [
                'patient_id' => $validated['patient_id']
            ])
            ->with(
                'success',
                'Sesi evaluasi berhasil disimpan.'
            );

    })->name('progress-tracking.store');


    // ------------------------------------------
    // UTILITY ROUTES
    // ------------------------------------------

    Route::get('/settings', [SettingsController::class, 'edit'])
        ->name('settings');

    Route::patch('/settings', [SettingsController::class, 'update'])
        ->name('settings.update');

    Route::delete('/settings/sessions', [
        SettingsController::class,
        'destroyOtherSessions'
    ])->name('settings.sessions.destroy-others');

    Route::delete('/settings/sessions/{session}', [
        SettingsController::class,
        'destroySession'
    ])
        ->where('session', '[a-f0-9]{64}')
        ->name('settings.sessions.destroy');


    // ------------------------------------------
    // PROFILE
    // ------------------------------------------

    Route::get('/profile', [ProfileController::class, 'edit'])
        ->name('profile');

    Route::patch('/profile', [ProfileController::class, 'update'])
        ->name('profile.update');

    Route::put('/profile/password', [
        ProfileController::class,
        'updatePassword'
    ])->name('profile.password');

    Route::delete('/profile', [ProfileController::class, 'destroy'])
        ->name('profile.destroy');

    Route::get('/profile/export', [ProfileController::class, 'export'])
        ->name('profile.export');

    Route::get('/profile/documents/{type}', [
        ProfileController::class,
        'document'
    ])
        ->whereIn('type', [
            'signature',
            'logo',
            'str',
            'student-card'
        ])
        ->name('profile.document');

});


// ==========================================
// 3. DEVICE MANAGEMENT (EASYFISIO)
// ==========================================
// Route ini sengaja berada di luar middleware device.security
// agar pengguna tetap bisa mengelola perangkat ketika
// batas perangkat sudah tercapai.

Route::middleware('auth')->group(function () {

    // Daftar perangkat milik pengguna
    Route::get('/pengaturan/perangkat', [
        DeviceController::class,
        'index'
    ])->name('devices.index');

    // Mengeluarkan / mencabut akses perangkat
    Route::delete('/pengaturan/perangkat/{id}', [
        DeviceController::class,
        'destroy'
    ])->name('devices.destroy');

});
