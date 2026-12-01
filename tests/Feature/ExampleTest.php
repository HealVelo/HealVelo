<?php

namespace Tests\Feature;

use App\Models\IcfReport;
use App\Models\Patient;
use App\Models\PhysioAssessment;
use App\Models\SpecialTest;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use DatabaseTransactions;

    public function test_root_redirects_to_dashboard_and_guests_redirect_to_login(): void
    {
        $this->get('/')->assertRedirect('/dashboard');
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_user_can_register_and_login_with_local_domain_email(): void
    {
        $supervisor = User::create([
            'name'              => 'Supervisor Uji',
            'email'             => 'supervisor.reg@kampus.local',
            'identifier_number' => '1980010188',
            'role'              => 'supervisor',
            'password'          => Hash::make('Password123'),
        ]);

        $response = $this->post('/register', [
            'name'                  => 'Mahasiswa Uji',
            'email'                 => 'mahasiswa.uji@kampus.local',
            'identifier_number'     => 'J120269901',
            'role'                  => 'mahasiswa',
            'supervisor_id'         => $supervisor->id,
            'password'              => 'Password123',
            'password_confirmation' => 'Password123',
        ]);

        $response->assertRedirect('/dashboard');
        $this->assertAuthenticated();
    }

    public function test_patient_creation_rm_generation_and_tenant_authorization(): void
    {
        $supervisor = User::create([
            'name'              => 'Supervisor Klinis',
            'email'             => 'supervisor.uji@kampus.local',
            'identifier_number' => '1980010199',
            'role'              => 'supervisor',
            'password'          => Hash::make('Password123'),
        ]);

        $studentA = User::create([
            'name'              => 'Mahasiswa A',
            'email'             => 'student.a@kampus.local',
            'identifier_number' => 'J120269902',
            'role'              => 'mahasiswa',
            'supervisor_id'     => $supervisor->id,
            'password'          => Hash::make('Password123'),
        ]);

        $studentB = User::create([
            'name'              => 'Mahasiswa B',
            'email'             => 'student.b@kampus.local',
            'identifier_number' => 'J120269903',
            'role'              => 'mahasiswa',
            'password'          => Hash::make('Password123'),
        ]);

        // Student A generates RM and creates a patient
        $rmResponse = $this->actingAs($studentA)
            ->withCredentials()
            ->withCookie('ef_device_id', 'test-device-student-a')
            ->getJson('/api/patients/generate-rm');
        $rmResponse->assertOk()->assertJsonStructure(['no_rm']);
        $generatedRm = $rmResponse->json('no_rm');

        $createResponse = $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-student-a')
            ->post('/patients', [
                'no_rm'             => $generatedRm,
                'name'              => 'Tn. Budi Santoso',
                'age'               => 45,
                'gender'            => 'Laki-Laki',
                'occupation'        => 'Pegawai Swasta',
                'medical_diagnosis' => 'Frozen Shoulder Dextra',
            ]);

        $patient = Patient::where('no_rm', $generatedRm)->firstOrFail();
        $createResponse->assertRedirect('/patients');
        $this->assertSame($studentA->id, $patient->user_id);

        // Next RM increments by 1
        $this->actingAs($studentA)
            ->withCredentials()
            ->withCookie('ef_device_id', 'test-device-student-a')
            ->getJson('/api/patients/generate-rm')
            ->assertOk()
            ->assertJson(['no_rm' => (string) (((int) $generatedRm) + 1)]);

        // Mahasiswa A (pembuat) dan Supervisor pembimbingnya dapat melihat pasien
        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-student-a')
            ->get("/patients/{$patient->id}")
            ->assertOk();
        $this->actingAs($supervisor)->get("/patients/{$patient->id}")->assertOk();

        // Mahasiswa B (yang tidak mendata pasien ini) ditolak 403 Forbidden
        $this->actingAs($studentB)->get("/patients/{$patient->id}")->assertForbidden();

        // Mahasiswa A dapat menyimpan sesi evaluasi berkala
        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-student-a')
            ->post('/progress-tracking', [
                'patient_id'      => $patient->id,
                'session_name'    => 'T1',
                'evaluation_date' => '2026-09-15',
                'pain_nrs'        => ['diam' => 2, 'tekan' => 4, 'gerak' => 6],
                'clinical_notes'  => 'Evaluasi awal: nyeri gerak berkurang setelah intervensi.',
            ])->assertRedirect();

        $this->assertDatabaseHas('progress_evaluations', [
            'patient_id'   => $patient->id,
            'session_name' => 'T1',
        ]);
    }

    public function test_security_controls_for_supervisor_binding_and_date_validation(): void
    {
        $supervisor = User::create([
            'name'              => 'Supervisor Keamanan',
            'email'             => 'supervisor.sec@kampus.local',
            'identifier_number' => '1980010991',
            'role'              => 'supervisor',
            'password'          => Hash::make('Password123'),
        ]);

        $studentPeer = User::create([
            'name'              => 'Mahasiswa Peer',
            'email'             => 'peer.sec@kampus.local',
            'identifier_number' => 'J120269911',
            'role'              => 'mahasiswa',
            'supervisor_id'     => $supervisor->id,
            'password'          => Hash::make('Password123'),
        ]);

        // 1. Registrasi mahasiswa gagal jika supervisor_id merujuk ke akun ber-role mahasiswa
        $invalidReg = $this->post('/register', [
            'name'                  => 'Mahasiswa Baru',
            'email'                 => 'baru.sec@kampus.local',
            'identifier_number'     => 'J120269912',
            'role'                  => 'mahasiswa',
            'supervisor_id'         => $studentPeer->id,
            'password'              => 'Password123',
            'password_confirmation' => 'Password123',
        ]);
        $invalidReg->assertSessionHasErrors(['supervisor_id']);

        // 2. Pasien mahasiswa hanya dapat diakses oleh dirinya sendiri dan pembimbingnya
        $studentPatient = Patient::create([
            'user_id'           => $studentPeer->id,
            'no_rm'             => '99991',
            'name'              => 'Pasien Mahasiswa Peer',
            'age'               => 30,
            'gender'            => 'Perempuan',
            'occupation'        => 'Swasta',
            'medical_diagnosis' => 'Low Back Pain',
        ]);

        $this->actingAs($studentPeer)->get("/patients/{$studentPatient->id}")->assertOk();
        $this->actingAs($supervisor)->get("/patients/{$studentPatient->id}")->assertOk();

        // 3. Input evaluation_date tidak valid ditolak dengan error validasi (bukan 500 Carbon exception)
        $badDateResponse = $this->actingAs($studentPeer)->post('/progress-tracking', [
            'patient_id'      => $studentPatient->id,
            'session_name'    => 'T1',
            'evaluation_date' => 'bukan-tanggal-valid',
            'pain_nrs'        => ['diam' => 1, 'tekan' => 2, 'gerak' => 3],
            'clinical_notes'  => 'Catatan klinis uji tanggal tidak valid.',
        ]);
        $badDateResponse->assertSessionHasErrors(['evaluation_date']);
    }

    public function test_physio_kit_assessment_props_and_perkusi_required_validation(): void
    {
        $user = User::create([
            'name'              => 'Praktikan Asesmen',
            'email'             => 'assesmen.uji@kampus.local',
            'identifier_number' => 'J120269920',
            'role'              => 'mahasiswa',
            'password'          => Hash::make('Password123'),
        ]);

        // 0. Pastikan tabel PostgreSQL special_tests berisi tepat 129 master tes dan procedure masih null
        $this->assertSame(129, SpecialTest::count());
        $this->assertSame(0, SpecialTest::whereNotNull('procedure')->count());

        // 1. Halaman asesmen memuat 129 katalog tes klinis dari PostgreSQL & menormalisasi area
        $response = $this->actingAs($user)
            ->withCookie('ef_device_id', 'test-device-assessment')
            ->get('/physio-kit/assessment?area=shoulder');

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('PhysioKit/Assessment')
            ->where('area', 'shoulder')
            ->has('specialTestsCatalog', 129)
            ->where('specialTestsCatalog.0.procedure', null)
            ->where('specialTestsCatalog.0.positive_criteria', fn ($val) => is_string($val) && strlen($val) > 0)
        );

        // 2. Alias regio lama (pediatric_full_body) dinormalisasi ke cervical
        $legacyResponse = $this->actingAs($user)
            ->withCookie('ef_device_id', 'test-device-assessment')
            ->get('/physio-kit/assessment?area=pediatric_full_body');

        $legacyResponse->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('PhysioKit/Assessment')
            ->where('area', 'cervical')
        );

        // 3. Aturan StoreAssessmentRequest mewajibkan kolom perkusi
        $requestRules = (new \App\Http\Requests\StoreAssessmentRequest())->rules();
        $requestMessages = (new \App\Http\Requests\StoreAssessmentRequest())->messages();
        $patient = Patient::create([
            'user_id'           => $user->id,
            'no_rm'             => '99995',
            'name'              => 'Pasien Uji Perkusi',
            'age'               => 28,
            'gender'            => 'Laki-Laki',
            'occupation'        => 'Swasta',
            'medical_diagnosis' => 'Shoulder Impingement',
        ]);

        $validator = \Illuminate\Support\Facades\Validator::make([
            'patient_id'     => $patient->id,
            'selected_regio' => 'shoulder',
            'keluhan_utama'  => 'Nyeri bahu saat mengangkat lengan',
            'perkusi'        => '',
        ], $requestRules, $requestMessages);

        $this->assertTrue($validator->fails());
        $this->assertArrayHasKey('perkusi', $validator->errors()->toArray());
    }

    public function test_identifier_privacy_profile_alignment_dashboard_scoping_and_devices_page(): void
    {
        $supervisorA = User::create([
            'name'              => 'Supervisor Privat A',
            'email'             => 'spv.priv.a@kampus.local',
            'identifier_number' => '197108252005012099',
            'role'              => 'supervisor',
            'password'          => Hash::make('Password123'),
        ]);

        $supervisorB = User::create([
            'name'              => 'Supervisor Privat B',
            'email'             => 'spv.priv.b@kampus.local',
            'identifier_number' => '197501012008012088',
            'role'              => 'supervisor',
            'password'          => Hash::make('Password123'),
        ]);

        $studentA = User::create([
            'name'              => 'Mahasiswa Privat A',
            'email'             => 'mhs.priv.a@kampus.local',
            'identifier_number' => 'J120269951',
            'role'              => 'mahasiswa',
            'supervisor_id'     => $supervisorA->id,
            'password'          => Hash::make('Password123'),
        ]);

        $studentB = User::create([
            'name'              => 'Mahasiswa Privat B',
            'email'             => 'mhs.priv.b@kampus.local',
            'identifier_number' => 'J120269952',
            'role'              => 'mahasiswa',
            'supervisor_id'     => $supervisorB->id,
            'password'          => Hash::make('Password123'),
        ]);

        // 1. GET /register tidak membocorkan identifier_number supervisor ke publik
        $this->get('/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Auth/Register')
                ->where('supervisors.0', fn ($s) => isset($s['id'], $s['name']) && ! array_key_exists('identifier_number', (array) $s))
            );

        // 2. POST /register menolak duplikat identifier_number
        $this->post('/register', [
            'name'                  => 'Mahasiswa Duplikat',
            'email'                 => 'mhs.dup@kampus.local',
            'role'                  => 'mahasiswa',
            'identifier_number'     => 'J120269951',
            'supervisor_id'         => $supervisorA->id,
            'password'              => 'Password123',
            'password_confirmation' => 'Password123',
        ])->assertSessionHasErrors(['identifier_number']);

        // 3. PATCH /profile: ubah NIM wajib kata sandi konfirmasi; tanpa ubah NIM tidak perlu sandi, supervisor tetap terjaga, field opsional boleh kosong
        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->patch('/profile', [
                'name'              => 'Mahasiswa Privat A',
                'email'             => 'mhs.priv.a@kampus.local',
                'identifier_number' => 'J120269999',
                'supervisor_id'     => $supervisorA->id,
            ])
            ->assertSessionHasErrors(['identifier_password']);

        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->patch('/profile', [
                'name'              => 'Mahasiswa Privat A Update',
                'email'             => 'mhs.priv.a@kampus.local',
                'identifier_number' => 'J120269951',
                'supervisor_id'     => $supervisorA->id,
            ])
            ->assertRedirect('/profile');

        $studentA->refresh();
        $this->assertSame('Mahasiswa Privat A Update', $studentA->name);
        $this->assertSame($supervisorA->id, $studentA->supervisor_id);

        // Ubah NIM berhasil bila kata sandi saat ini benar
        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->patch('/profile', [
                'name'                => 'Mahasiswa Privat A Update',
                'email'               => 'mhs.priv.a@kampus.local',
                'identifier_number'   => 'J120269959',
                'identifier_password' => 'Password123',
                'supervisor_id'       => $supervisorA->id,
            ])
            ->assertRedirect('/profile');

        $this->assertSame('J120269959', $studentA->fresh()->identifier_number);

        // 4. PUT /profile/password menolak kata sandi lemah (harus mixedCase + numbers)
        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->put('/profile/password', [
                'current_password'      => 'Password123',
                'password'              => 'lemahbanget',
                'password_confirmation' => 'lemahbanget',
            ])
            ->assertSessionHasErrors(['password'], null, 'updatePassword');

        // 5. Scoping statistik Dashboard & Profile serta proteksi NIP di TreatmentPlan
        $patientA = Patient::create([
            'user_id'           => $studentA->id,
            'no_rm'             => '99996',
            'name'              => 'Pasien Privat A',
            'age'               => 35,
            'gender'            => 'Laki-Laki',
            'occupation'        => 'Swasta',
            'medical_diagnosis' => 'Neck Pain',
        ]);

        Patient::create([
            'user_id'           => $studentB->id,
            'no_rm'             => '99997',
            'name'              => 'Pasien Privat B',
            'age'               => 40,
            'gender'            => 'Perempuan',
            'occupation'        => 'Guru',
            'medical_diagnosis' => 'Knee OA',
        ]);

        $assessmentA = PhysioAssessment::create([
            'patient_id'     => $patientA->id,
            'selected_regio' => 'cervical',
            'keluhan_utama'  => 'Nyeri leher kanan',
            'perkusi'        => 'Refleks fisiologis normal',
        ]);

        $reportA = IcfReport::create([
            'patient_id'    => $patientA->id,
            'assessment_id' => $assessmentA->id,
        ]);

        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('stats.totalPatients', 1)
                ->where('stats.assessments', 1)
                ->where('stats.generatedReports', 1)
                ->has('recentPatients', 1)
            );

        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->get('/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Profile')
                ->where('stats.patients', 1)
                ->where('user.identifier_masked', 'J120••9959')
            );

        $this->actingAs($studentA)
            ->withCookie('ef_device_id', 'test-device-priv-a')
            ->get("/physio-kit/treatment-plan?report={$reportA->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('PhysioKit/TreatmentPlan')
                ->where('availableSupervisors.0', fn ($s) => ! array_key_exists('identifier_number', (array) $s))
                ->has('availableStudents', 0)
            );

        // 6. Halaman kelola perangkat merender 200 OK tanpa error Blade
        $this->actingAs($studentA)
            ->get('/pengaturan/perangkat')
            ->assertOk();
    }
}
