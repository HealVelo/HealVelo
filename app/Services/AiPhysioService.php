<?php

namespace App\Services;

use App\Models\PhysioAssessment;
use Illuminate\Support\Arr;

/**
 * Local, explainable assessment model for the PhysioKit form.
 *
 * This is a rules baseline, not a trained machine-learning model. It extracts
 * evidence already recorded in the form and ranks it using the selected regio.
 */
class AiPhysioService
{
    public const MODEL_VERSION = 'physiokit-rules-1.0';

    private const PROFILES = [
        'cervical' => [
            'label' => 'Cervical / leher',
            'priority' => ['movement', 'range_of_motion', 'sensory', 'pain', 'special_test', 'strength', 'physical', 'history', 'vitals'],
        ],
        'shoulder' => [
            'label' => 'Shoulder / bahu',
            'priority' => ['pain', 'range_of_motion', 'movement', 'strength', 'special_test', 'sensory', 'physical', 'history', 'vitals'],
        ],
        'elbow' => [
            'label' => 'Elbow / siku',
            'priority' => ['pain', 'special_test', 'movement', 'range_of_motion', 'strength', 'sensory', 'physical', 'history', 'vitals'],
        ],
        'wrist_hand' => [
            'label' => 'Wrist & hand / pergelangan dan tangan',
            'priority' => ['pain', 'special_test', 'sensory', 'movement', 'range_of_motion', 'strength', 'physical', 'history', 'vitals'],
        ],
        'thoracal' => [
            'label' => 'Thoracal / punggung atas',
            'priority' => ['movement', 'range_of_motion', 'pain', 'sensory', 'strength', 'special_test', 'physical', 'history', 'vitals'],
        ],
        'lumbal' => [
            'label' => 'Lumbal / punggung bawah',
            'priority' => ['pain', 'movement', 'range_of_motion', 'sensory', 'strength', 'special_test', 'physical', 'history', 'vitals'],
        ],
        'hip' => [
            'label' => 'Hip / panggul',
            'priority' => ['movement', 'range_of_motion', 'strength', 'pain', 'special_test', 'sensory', 'physical', 'history', 'vitals'],
        ],
        'knee' => [
            'label' => 'Knee / lutut',
            'priority' => ['movement', 'range_of_motion', 'special_test', 'pain', 'strength', 'sensory', 'physical', 'history', 'vitals'],
        ],
        'ankle_foot' => [
            'label' => 'Ankle & foot',
            'priority' => ['movement', 'range_of_motion', 'special_test', 'pain', 'strength', 'sensory', 'physical', 'history', 'vitals'],
        ],
        // Keep older saved assessments readable.
        'ankle' => [
            'label' => 'Ankle & foot',
            'priority' => ['movement', 'range_of_motion', 'special_test', 'pain', 'strength', 'sensory', 'physical', 'history', 'vitals'],
        ],
        'pediatric_full_body' => [
            'label' => 'Pediatrik / seluruh tubuh',
            'priority' => ['tone', 'movement', 'function', 'range_of_motion', 'sensory', 'pain', 'strength', 'physical', 'history', 'vitals'],
        ],
    ];

    public function generateIcfAnalysis(PhysioAssessment $assessment): array
    {
        $assessment->loadMissing('patient');

        $regionKey = (string) ($assessment->selected_regio ?: 'unknown');
        $profile = self::PROFILES[$regionKey] ?? [
            'label' => ucfirst(str_replace('_', ' ', $regionKey)),
            'priority' => ['pain', 'movement', 'strength', 'special_test', 'sensory', 'function'],
        ];
        $findings = $this->collectFindings($assessment);
        $priority = array_flip($profile['priority']);

        usort($findings, static function (array $left, array $right) use ($priority): int {
            return ($priority[$left['domain']] ?? 99) <=> ($priority[$right['domain']] ?? 99);
        });

        $summary = $this->buildSummary($profile['label'], $assessment, $findings);
        $bodyFunctions = array_map(static fn (array $finding): array => [
            'name' => $finding['title'],
            'desc' => $finding['observation'],
        ], array_filter($findings, static fn (array $finding): bool => in_array($finding['domain'], [
            'pain', 'movement', 'range_of_motion', 'strength', 'special_test', 'sensory', 'tone',
        ], true)));

        $personalFactors = [];
        if ($assessment->patient?->age !== null) {
            $personalFactors[] = 'Usia pasien: ' . $assessment->patient->age . ' tahun.';
        }

        return [
            'clinical_summary' => $summary,
            'clinical_findings' => $findings,
            'model_version' => self::MODEL_VERSION,
            'model_explanation' => $this->explanation($profile['label'], $profile['priority']),
            // No anatomical diagnosis or ICF code is inferred from test results.
            'body_structure' => [],
            'body_function' => $bodyFunctions,
            'activities_participation' => [],
            'environmental_factors' => [],
            'personal_factors' => $personalFactors,
            'short_term_goals' => [],
            'long_term_goals' => [],
            'interventions_fitt' => [],
            'education' => 'Ringkasan ini hanya mengolah isian asesmen. Validasi temuan, diagnosis, tujuan, dan intervensi oleh fisioterapis yang bertanggung jawab.',
        ];
    }

    private function collectFindings(PhysioAssessment $assessment): array
    {
        $findings = [];
        $historyEvidence = $this->collectHistoryEvidence($assessment);
        if ($historyEvidence !== []) {
            $findings[] = $this->finding(
                'history',
                'Anamnesis dan riwayat',
                'Catatan subjektif dirangkum sebagai konteks pemeriksaan tanpa menetapkan hubungan sebab-akibat.',
                $historyEvidence,
                'observasi'
            );
        }

        $physicalEvidence = $this->collectPhysicalEvidence($assessment);
        if ($physicalEvidence !== []) {
            $findings[] = $this->finding(
                'physical',
                'Pemeriksaan fisik umum',
                'Catatan inspeksi, palpasi, dan perkusi dirangkum sesuai isian pemeriksa.',
                $physicalEvidence,
                'observasi'
            );
        }

        $pain = $this->collectPainScores($assessment->pain_nrs ?? []);

        if ($pain !== []) {
            $highest = collect($pain)->sortByDesc('score')->first();
            $findings[] = $this->finding(
                'pain',
                'Nyeri (NRS)',
                'Skor tertinggi yang tercatat: ' . $highest['score'] . '/10 (' . $highest['condition'] . ', ' . $highest['side'] . ').',
                collect($pain)->map(fn (array $item): string => $item['condition'] . ' ' . $item['side'] . ': ' . $item['score'] . '/10')->all(),
                $highest['score'] > 0 ? 'pola' : 'observasi'
            );
        }

        $movementEvidence = $this->collectMovementEvidence($assessment);
        if ($movementEvidence !== []) {
            $findings[] = $this->finding(
                'movement',
                'Gerak aktif/pasif',
                'Temuan gerak yang diisi atau ditandai pada formulir dirangkum sebagai bukti pemeriksaan.',
                $movementEvidence,
                'pola'
            );
        }

        $romEvidence = $this->collectRomEvidence($assessment->lgs_data ?? []);
        if ($romEvidence !== []) {
            $findings[] = $this->finding(
                'range_of_motion',
                'LGS / ROM',
                'Nilai ROM kanan dan kiri dirangkum sesuai isian; model tidak menerapkan rentang normal baku karena acuan harus sesuai regio dan pemeriksa.',
                $romEvidence,
                'observasi'
            );
        }

        $mmtEvidence = $this->collectMmtEvidence($assessment->mmt_rows ?? []);
        if ($mmtEvidence !== []) {
            $findings[] = $this->finding(
                'strength',
                'Skor MMT',
                'Terdapat skor MMT di bawah 5 pada data yang diisi; model hanya melaporkan skor tersebut.',
                $mmtEvidence,
                'pola'
            );
        }

        $testEvidence = $this->collectPositiveTests($assessment->special_tests ?? []);
        if ($testEvidence !== []) {
            $findings[] = $this->finding(
                'special_test',
                'Special tests',
                'Tes berikut ditandai positif pada formulir. Hasil tidak digunakan sendiri untuk menetapkan diagnosis.',
                $testEvidence,
                'observasi'
            );
        }

        $sensoryEvidence = $this->collectSensoryEvidence($assessment->sensibilitas_records ?? []);
        if ($sensoryEvidence !== []) {
            $findings[] = $this->finding(
                'sensory',
                'Pemeriksaan sensori',
                'Ada catatan sensori yang diisi selain Normal; pilihan kosong diperlakukan sebagai belum diperiksa.',
                $sensoryEvidence,
                'observasi'
            );
        }

        $toneEvidence = $this->collectToneEvidence($assessment->special_tests ?? [], $assessment->gerak_pasif ?? []);
        if ($toneEvidence !== []) {
            $findings[] = $this->finding(
                'tone',
                'Tonus / respons neurologis',
                'Nama tes atau catatan end-feel terkait tonus tercatat pada pemeriksaan.',
                $toneEvidence,
                'observasi'
            );
        }

        if ($assessment->selected_regio === 'pediatric_full_body' && ($assessment->gmfcs_level || $assessment->gmfm_total !== null)) {
            $functionEvidence = [];
            if ($assessment->gmfcs_level) {
                $functionEvidence[] = 'GMFCS: ' . $assessment->gmfcs_level;
            }
            if ($assessment->gmfm_total !== null) {
                $functionEvidence[] = 'GMFM: ' . $assessment->gmfm_total . '%';
            }
            $findings[] = $this->finding(
                'function',
                'Pengukuran fungsi pediatrik',
                'Skor dicatat sebagai baseline; interpretasi perubahan memerlukan evaluasi berulang.',
                $functionEvidence,
                'observasi'
            );
        }

        $vitalEvidence = $this->collectVitalEvidence($assessment->vital_sign ?? []);
        if ($vitalEvidence !== []) {
            $findings[] = $this->finding(
                'vitals',
                'Tanda vital',
                'Nilai disalin sebagai data pemeriksaan dan tidak ditafsirkan dengan ambang umum karena konteks usia dan klinis diperlukan.',
                $vitalEvidence,
                'observasi'
            );
        }

        return $findings;
    }

    private function collectHistoryEvidence(PhysioAssessment $assessment): array
    {
        $evidence = [];
        foreach ([
            'keluhan_utama' => 'Keluhan utama',
            'riwayat_penyakit_sekarang' => 'Riwayat penyakit sekarang',
            'riwayat_penyakit_dahulu' => 'Riwayat penyakit dahulu',
            'riwayat_penyakit_penyerta' => 'Riwayat penyakit penyerta',
            'riwayat_pribadi_keluarga' => 'Riwayat pribadi/keluarga',
            'riwayat_prenatal' => 'Riwayat prenatal',
            'riwayat_natal' => 'Riwayat natal',
            'riwayat_postnatal' => 'Riwayat postnatal',
        ] as $field => $label) {
            $value = trim((string) ($assessment->{$field} ?? ''));
            if ($value !== '') {
                $evidence[] = $label . ': ' . $value;
            }
        }

        foreach (($assessment->anamnesis_sistem ?? []) as $system => $value) {
            $value = trim((string) $value);
            if ($value !== '') {
                $evidence[] = 'Anamnesis sistem ' . str_replace('_', ' ', (string) $system) . ': ' . $value;
            }
        }

        return $evidence;
    }

    private function collectPhysicalEvidence(PhysioAssessment $assessment): array
    {
        $evidence = [];
        foreach ([
            'inspeksi_statis' => 'Inspeksi statis',
            'inspeksi_dinamis' => 'Inspeksi dinamis',
            'palpasi' => 'Palpasi',
            'perkusi' => 'Perkusi',
        ] as $field => $label) {
            $value = trim((string) ($assessment->{$field} ?? ''));
            if ($value !== '') {
                $evidence[] = $label . ': ' . $value;
            }
        }

        return $evidence;
    }

    private function collectPainScores(array $painData): array
    {
        $scores = [];
        $conditions = ['diam' => 'diam', 'tekan' => 'tekan', 'gerak' => 'gerak'];
        $sides = ['dex' => 'dextra', 'sin' => 'sinistra'];

        foreach ($conditions as $key => $label) {
            foreach ($sides as $sideKey => $sideLabel) {
                $raw = Arr::get($painData, $key . '.' . $sideKey . '_val');
                if ($raw === null || $raw === '' || ! is_numeric($raw)) {
                    continue;
                }

                $scores[] = [
                    'score' => (float) $raw,
                    'condition' => $label,
                    'side' => $sideLabel,
                ];
            }
        }

        return $scores;
    }

    private function collectMovementEvidence(PhysioAssessment $assessment): array
    {
        $evidence = [];
        foreach (['gerak_aktif' => 'Aktif', 'gerak_pasif' => 'Pasif'] as $field => $label) {
            foreach ($assessment->{$field} ?? [] as $row) {
                $movement = trim((string) ($row['gerakan'] ?? 'Gerakan'));
                foreach (['rom_dex' => 'dextra', 'rom_sin' => 'sinistra', 'nyeri_dex' => 'nyeri dextra', 'nyeri_sin' => 'nyeri sinistra'] as $key => $side) {
                    $value = trim((string) ($row[$key] ?? ''));
                    $hasPositiveMarker = in_array($value, ['+', 'positif', 'positive'], true);
                    if ($value !== '' && ($hasPositiveMarker || preg_match('/terbatas|restricted|nyeri|painful|limited|positif|positive/i', $value))) {
                        $evidence[] = $label . ' ' . $movement . ' (' . $side . '): ' . $value;
                    }
                }
            }
        }

        return array_values(array_unique($evidence));
    }

    private function collectMmtEvidence(array $rows): array
    {
        $evidence = [];
        foreach ($rows as $row) {
            foreach (['dex_skor' => 'dextra', 'sin_skor' => 'sinistra'] as $key => $side) {
                $score = $row[$key] ?? null;
                if ($score !== '' && is_numeric($score) && (float) $score < 5) {
                    $evidence[] = trim((string) ($row['gerakan'] ?? 'Gerakan')) . ' ' . $side . ': ' . $score . '/5';
                }
            }
        }

        return $evidence;
    }

    private function collectRomEvidence(array $lgsData): array
    {
        $labels = [
            'ekstensi_fleksi' => 'Ekstensi/fleksi',
            'abduksi_adduksi' => 'Abduksi/adduksi',
            'eksorotasi_endorotasi' => 'Rotasi',
        ];
        $evidence = [];
        foreach ($labels as $key => $label) {
            $right = trim((string) Arr::get($lgsData, 'dextra.' . $key, ''));
            $left = trim((string) Arr::get($lgsData, 'sinistra.' . $key, ''));
            if ($right !== '' || $left !== '') {
                $evidence[] = $label . ' — dextra: ' . ($right !== '' ? $right : 'belum diisi')
                    . '; sinistra: ' . ($left !== '' ? $left : 'belum diisi');
            }
        }

        return $evidence;
    }

    private function collectVitalEvidence(array $vitalSigns): array
    {
        $labels = [
            'td' => 'Tekanan darah',
            'hr' => 'HR',
            'rr' => 'RR',
            'temp' => 'Suhu',
            'tb' => 'Tinggi badan',
            'bb' => 'Berat badan',
        ];
        $evidence = [];
        foreach ($labels as $key => $label) {
            $value = trim((string) ($vitalSigns[$key] ?? ''));
            if ($value !== '') {
                $unit = in_array($key, ['temp'], true) ? ' °C' : (in_array($key, ['tb', 'bb'], true) ? ($key === 'tb' ? ' cm' : ' kg') : '');
                $evidence[] = $label . ': ' . $value . $unit;
            }
        }

        return $evidence;
    }

    private function collectPositiveTests(array $tests): array
    {
        $evidence = [];
        foreach ($tests as $test) {
            $name = trim((string) ($test['name'] ?? ''));
            $result = trim((string) ($test['result'] ?? ''));
            if ($name !== '' && preg_match('/positif|positive|\(\s*\+\s*\)/i', $result)) {
                $notes = trim((string) ($test['notes'] ?? ''));
                $redFlag = ! empty($test['is_red_flag']) ? ' [tes red flag]' : '';
                $evidence[] = $name . ': ' . $result . $redFlag . ($notes !== '' ? ' — ' . $notes : '');
            }
        }

        return $evidence;
    }

    private function collectSensoryEvidence(array $records): array
    {
        $evidence = [];
        foreach ($records as $name => $value) {
            $value = trim((string) $value);
            if ($value !== '' && ! preg_match('/^normal$/i', $value)) {
                $evidence[] = $name . ': ' . $value;
            }
        }

        return $evidence;
    }

    private function collectToneEvidence(array $tests, array $passiveRows): array
    {
        $evidence = [];
        foreach ($tests as $test) {
            $name = trim((string) ($test['name'] ?? ''));
            $result = trim((string) ($test['result'] ?? ''));
            if ($name !== '' && preg_match('/ashworth|clonus|tonus|tone/i', $name)) {
                $evidence[] = $name . ($result !== '' ? ': ' . $result : '');
            }
        }
        foreach ($passiveRows as $row) {
            foreach (['endfeel_dex' => 'dextra', 'endfeel_sin' => 'sinistra'] as $key => $side) {
                $value = trim((string) ($row[$key] ?? ''));
                if ($value !== '' && preg_match('/spastic|catch|clonus|tonus/i', $value)) {
                    $evidence[] = trim((string) ($row['gerakan'] ?? 'Gerakan')) . ' ' . $side . ': ' . $value;
                }
            }
        }

        return array_values(array_unique($evidence));
    }

    private function finding(string $domain, string $title, string $observation, array $evidence, string $type): array
    {
        return [
            'domain' => $domain,
            'type' => $type,
            'title' => $title,
            'observation' => $observation,
            'evidence' => array_values($evidence),
        ];
    }

    private function buildSummary(string $regionLabel, PhysioAssessment $assessment, array $findings): string
    {
        $parts = ['Analisis lokal untuk asesmen ' . $regionLabel . '.'];
        if ($assessment->keluhan_utama) {
            $parts[] = 'Keluhan utama yang dicatat: ' . trim((string) $assessment->keluhan_utama) . '.';
        }
        if ($findings !== []) {
            $domains = array_column($findings, 'domain');
            $patternDomains = array_column(array_filter($findings, static fn (array $finding): bool => $finding['type'] === 'pola'), 'domain');
            $patterns = [];
            $hasPositiveRedFlag = collect($findings)
                ->flatMap(static fn (array $finding): array => $finding['evidence'])
                ->contains(static fn (string $evidence): bool => str_contains($evidence, '[tes red flag]'));
            if ($hasPositiveRedFlag) {
                $parts[] = 'Perhatian klinis: tes yang ditandai red flag tercatat positif; temuan perlu ditinjau langsung dan ditindaklanjuti sesuai protokol klinis.';
            }
            if (in_array('pain', $patternDomains, true) && in_array('movement', $patternDomains, true)) {
                $patterns[] = 'Skor nyeri dan catatan nyeri atau keterbatasan gerak sama-sama muncul; hubungan keduanya perlu dikonfirmasi saat pemeriksaan fungsi.';
            }
            if (in_array('strength', $patternDomains, true) && (in_array('movement', $patternDomains, true) || in_array('range_of_motion', $domains, true))) {
                $patterns[] = 'Skor MMT di bawah 5 tercatat bersama catatan gerak atau ROM; periksa apakah keduanya berkaitan dengan aktivitas yang dikeluhkan.';
            }
            if (in_array('tone', $domains, true) && in_array('function', $domains, true)) {
                $patterns[] = 'Catatan tonus atau respons neurologis tersedia bersama ukuran fungsi pediatrik; tinjau keduanya dalam konteks perkembangan dan evaluasi berulang.';
            }

            if ($patterns !== []) {
                $parts[] = 'Kesimpulan pola awal: ' . implode(' ', $patterns);
            } else {
                $main = $findings[0];
                $parts[] = 'Fokus kesimpulan awal: ' . $main['title'] . ' — ' . $main['observation'];
            }
            if (count($findings) > 1) {
                $parts[] = 'Temuan lain yang tercatat: ' . implode('; ', array_map(
                    static fn (array $finding): string => $finding['title'] . ' — ' . $finding['observation'],
                    array_slice($findings, 1)
                ));
            }
        } else {
            $parts[] = 'Aturan model tidak menandai pola dari data terstruktur yang tersedia; hal ini tidak berarti hasil pemeriksaan normal.';
        }
        $parts[] = 'Ringkasan ini bukan diagnosis. Fisioterapis perlu memeriksa kembali data sumber dan mengonfirmasi interpretasinya.';

        return implode(' ', $parts);
    }

    private function explanation(string $regionLabel, array $priority): string
    {
        $labels = [
            'pain' => 'nyeri',
            'movement' => 'gerak',
            'range_of_motion' => 'LGS/ROM',
            'strength' => 'skor MMT',
            'special_test' => 'special tests',
            'sensory' => 'sensori',
            'tone' => 'tonus',
            'function' => 'pengukuran fungsi',
            'vitals' => 'tanda vital',
            'physical' => 'pemeriksaan fisik umum',
            'history' => 'anamnesis dan riwayat',
        ];
        $orderedFeatures = array_map(static fn (string $key): string => $labels[$key] ?? $key, $priority);

        return 'Model aturan lokal ' . self::MODEL_VERSION . ' membaca isian tanpa mengirim data keluar dari aplikasi. Profil ' . $regionLabel . ' mengurutkan bukti berdasarkan: ' . implode(', ', $orderedFeatures) . '. Model tidak dilatih dari data pasien, tidak menghasilkan diagnosis atau probabilitas klinis, dan tidak menetapkan kode maupun qualifier ICF.';
    }
}
