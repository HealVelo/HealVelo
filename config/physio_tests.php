<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Konfigurasi 7 Regio Fisioterapi Muskuloskeletal
    |--------------------------------------------------------------------------
    | Master 129 Special Tests kini tersimpan di tabel PostgreSQL `special_tests`
    | (lihat App\Models\SpecialTest dan Database\Seeders\SpecialTestSeeder).
    */
    'regios' => [
        'cervical' => [
            'key' => 'cervical',
            'excel_regio' => 'Cervical',
            'label' => 'Cervical / Leher',
            'code' => 'CER-01',
            'desc' => 'Radikulopati, nyeri leher mekanik, disfungsi C1–C2',
        ],
        'shoulder' => [
            'key' => 'shoulder',
            'excel_regio' => 'Shoulder',
            'label' => 'Shoulder / Bahu',
            'code' => 'SHL-02',
            'desc' => 'Subacromial impingement, rotator cuff, frozen shoulder, SLAP',
        ],
        'elbow' => [
            'key' => 'elbow',
            'excel_regio' => 'Elbow',
            'label' => 'Elbow / Siku',
            'code' => 'ELB-03',
            'desc' => 'Tennis/Golfer elbow, cubital tunnel, cedera UCL/LCL',
        ],
        'wrist_hand' => [
            'key' => 'wrist_hand',
            'excel_regio' => 'Wrist/Hand',
            'label' => 'Wrist & Hand / Pergelangan & Tangan',
            'code' => 'WRH-04',
            'desc' => 'Carpal tunnel, De Quervain, TFCC, trigger finger',
        ],
        'hip' => [
            'key' => 'hip',
            'excel_regio' => 'Hip',
            'label' => 'Hip / Panggul',
            'code' => 'HIP-05',
            'desc' => 'OA panggul, FAI, GTPS, pemendekan otot, nyeri SIJ',
        ],
        'knee' => [
            'key' => 'knee',
            'excel_regio' => 'Knee',
            'label' => 'Knee / Lutut',
            'code' => 'KNE-06',
            'desc' => 'ACL/PCL/MCL/LCL, meniskus, PFPS, OA lutut, ITBS',
        ],
        'ankle_foot' => [
            'key' => 'ankle_foot',
            'excel_regio' => 'Ankle/Foot',
            'label' => 'Ankle & Foot / Kaki',
            'code' => 'ANK-07',
            'desc' => 'Sprain ATFL/CFL, Achilles, plantar fasciitis, instabilitas',
        ],
    ],
];
