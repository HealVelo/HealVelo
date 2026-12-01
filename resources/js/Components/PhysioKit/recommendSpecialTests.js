/**
 * Mesin rekomendasi Special Tests berbasis data input manual pasien (Step 1, 2, & 3)
 * serta gejala kunci terstruktur terhadap katalog master PostgreSQL (`special_tests`).
 */

const BASELINE_TEST_NAMES = {
  cervical: ['Cervical AROM', 'Spurling Test', 'Cervical Distraction Test'],
  shoulder: ['Painful Arc Test', 'Hawkins–Kennedy Test', 'Neer Impingement Sign', 'Passive Shoulder ROM'],
  elbow: ["Cozen's Test", 'Resisted Wrist Flexion Test', 'Elbow ROM Test'],
  wrist_hand: ["Phalen's Test", 'Finkelstein Test', 'Ulnar Fovea Sign'],
  hip: ['Passive Hip ROM', 'FADIR Test', 'FABER / Patrick Test', 'Trendelenburg Test'],
  knee: ['Lachman Test', 'McMurray Test', 'Valgus Stress Test at 30°', 'Patellar Compression / Grind Test'],
  ankle_foot: ['Anterior Drawer Test (Ankle)', 'Talar Tilt Test', 'Windlass Test', 'Weight-Bearing Lunge Test'],
};

/**
 * Menghapus klausa negasi (misal: "tidak ada kesemutan", "tanpa nyeri menjalar",
 * "parestesia disangkal", "spurling (-)") sebelum pencocokan kata kunci teks.
 */
export function stripNegatedClauses(rawText = '') {
  if (!rawText) return '';

  return String(rawText)
    .toLowerCase()
    .replace(
      /\b(?:tidak\s+(?:ada|ditemukan|mengalami|terasa|terdapat|pernah|menunjukkan|didapatkan|dijumpai|nampak|tampak)?|tak\s+(?:ada|terasa)?|tanpa|bukan|negatif|nihil)\b[^.,;\n]*?(?=$|[.,;\n]|\b(?:tetapi|namun|tapi|hanya|melainkan|sedangkan)\b)/gi,
      ' '
    )
    .replace(/[a-z0-9\s/-]{1,50}?\b(?:disangkal|nihil)\b/gi, ' ')
    .replace(/[a-z0-9\s/-]{1,40}?\(\s*-\s*\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const REGIO_CUE_RULES = {
  cervical: [
    {
      match: { conditions: ['Cervical Radiculopathy'] },
      cueIds: ['cerv_radicular'],
      cue: ({ text, signals }) =>
        /(menjalar|kesemutan|baal|kebas|parestesia|radik|lengan|jari|terbakar)/.test(text) ||
        signals.hasAbnormalNervorum,
      reason: 'Keluhan menjalar / kesemutan pada ekstremitas atas',
      weight: 4,
    },
    {
      match: { conditions: ['Suspected Cervical Myelopathy'] },
      cueIds: ['cerv_myelopathy'],
      cue: ({ text }) =>
        /(hiperrefleks|klonus|clonus|spastik|sempoyongan|keseimbangan|bilateral|mielopati|babinski|hoffmann)/.test(text),
      reason: 'Indikasi gejala saraf pusat / hiperrefleksia',
      weight: 5,
    },
    {
      match: { conditions: ['Upper Cervical Dysfunction (C1–C2)'] },
      cueIds: ['cerv_headache'],
      cue: ({ text, signals }) =>
        /(sakit kepala|pusing|vertigo|migrain|oksipital|servikogenik)/.test(text) ||
        signals.movementIssue(/(rotasi)/),
      reason: 'Keluhan kepala servikogenik / keterbatasan rotasi leher',
      weight: 3,
    },
    {
      match: { conditions: ['Deep Neck Flexor Dysfunction'] },
      cueIds: ['cerv_postural_fatigue'],
      cue: ({ text, signals }) =>
        /(lelah|tunduk|postur|forward head|laptop|komputer)/.test(text) ||
        signals.hasIsometricWeakness ||
        signals.hasMuscleWeakness,
      reason: 'Kelelahan postural / kelemahan fleksor leher',
      weight: 3,
    },
    {
      match: { conditions: ['Cervical Proprioceptive Dysfunction'] },
      cue: ({ text }) => /(whiplash|kecelakaan|tabrakan|reposisi|pusing saat menoleh)/.test(text),
      reason: 'Riwayat trauma / gangguan propriosepsi kepala',
      weight: 3,
    },
    {
      match: { conditions: ['Mechanical Neck Pain / Cervical Mobility Dysfunction'] },
      cueIds: ['cerv_stiff_rotation'],
      cue: ({ text, signals }) =>
        /(kaku|tegang|pegal|nyeri leher|terbatas)/.test(text) ||
        signals.movementIssue(/(fleksi|ekstensi|laterofleksi|rotasi)/) ||
        signals.hasActiveLimited ||
        signals.hasPassiveLimited,
      reason: 'Keterbatasan gerak / kekakuan leher mekanik',
      weight: 2,
    },
  ],

  shoulder: [
    {
      match: { conditions: ['Subacromial Pain Syndrome'] },
      cueIds: ['shl_overhead_pain'],
      cue: ({ text, signals }) =>
        /(angkat|atas kepala|sisir|baju|impingement|bursa|painful arc)/.test(text) ||
        signals.movementIssue(/(abduksi|fleksi)/),
      reason: 'Nyeri saat elevasi / abduksi lengan',
      weight: 4,
    },
    {
      match: { conditions: ['Supraspinatus Tendinopathy'] },
      cueIds: ['shl_overhead_pain'],
      cue: ({ text, signals }) =>
        /(supraspinatus|angkat samping)/.test(text) || signals.isometricIssue(/(abduksi)/),
      reason: 'Gangguan / nyeri tahanan gerak abduksi',
      weight: 3,
    },
    {
      match: { conditions: ['Rotator Cuff Tear', 'Posterior Rotator Cuff Tear'] },
      cueIds: ['shl_weakness_tear'],
      cue: ({ text, signals }) =>
        /(robek|tear|drop|lemah berat)/.test(text) ||
        signals.hasMuscleWeakness ||
        signals.hasEmptyEndFeel,
      reason: 'Kelemahan motorik signifikan / curiga robekan otot',
      weight: 4,
    },
    {
      match: { conditions: ['Infraspinatus Tendinopathy / Dysfunction'] },
      cue: ({ text, signals }) =>
        /(eksorotasi|rotasi eksternal|menggosok punggung)/.test(text) ||
        signals.isometricIssue(/(eksorotasi)/),
      reason: 'Nyeri / kelemahan gerak eksorotasi',
      weight: 3,
    },
    {
      match: { conditions: ['Subscapularis Tendinopathy / Dysfunction'] },
      cue: ({ text, signals }) =>
        /(endorotasi|rotasi internal|saku belakang)/.test(text) ||
        signals.isometricIssue(/(endorotasi)/),
      reason: 'Nyeri / kelemahan gerak endorotasi',
      weight: 3,
    },
    {
      match: { conditions: ['Long Head of Biceps Tendinopathy'] },
      cueIds: ['shl_anterior_biceps'],
      cue: ({ text }) => /(depan bahu|biseps|biceps|bicipital|alur)/.test(text),
      reason: 'Keluhan nyeri bahu anterior / tendon biseps',
      weight: 3,
    },
    {
      match: { conditions: ['SLAP Lesion'] },
      cue: ({ text }) => /(klik|bunyi|lempar|dalam sendi|slap|labrum)/.test(text),
      reason: 'Sensasi klik dalam sendi / aktivitas melempar',
      weight: 3,
    },
    {
      match: { conditions: ['Anterior Shoulder Instability', 'Posterior Shoulder Instability'] },
      cueIds: ['shl_instability'],
      cue: ({ text, signals }) =>
        /(lepas|geser|dislokasi|instabil|goyah)/.test(text) || signals.hasHypermobile,
      reason: 'Indikasi instabilitas / hipermobilitas sendi bahu',
      weight: 4,
    },
    {
      match: { conditions: ['Acromioclavicular (AC) Joint Injury'] },
      cueIds: ['shl_ac_joint'],
      cue: ({ text }) => /(klavikula|ac joint|akromioklavikula|puncak bahu|silang dada)/.test(text),
      reason: 'Keluhan lokal sendi akromioklavikularis',
      weight: 3,
    },
    {
      match: { conditions: ['Frozen Shoulder (Adhesive Capsulitis)'] },
      cueIds: ['shl_stiff_capsular'],
      cue: ({ text, signals }) =>
        /(beku|frozen|kapsul|kaku menyeluruh)/.test(text) ||
        (signals.hasPassiveLimited && signals.hasFirmOrHardEndFeel),
      reason: 'Keterbatasan gerak pasif & End Feel Firm/Hard',
      weight: 4,
    },
    {
      match: { conditions: ['Scapular Dyskinesis'] },
      cue: ({ text }) => /(skapula|belikat|winging|asimetri|bahu miring)/.test(text),
      reason: 'Temuan asimetri / gangguan kontrol skapula',
      weight: 3,
    },
  ],

  elbow: [
    {
      match: { conditions: ['Tennis Elbow (Lateral Elbow Tendinopathy)'] },
      cueIds: ['elb_lateral_pain'],
      cue: ({ text, signals }) =>
        /(luar siku|lateral|tenis|tennis|memeras|mengetik|epikondilus lateral)/.test(text) ||
        signals.isometricIssue(/(ekstensi)/),
      reason: 'Keluhan sisi lateral siku / tahanan ekstensi',
      weight: 4,
    },
    {
      match: { conditions: ['Golfer’s Elbow (Medial Elbow Tendinopathy)'] },
      cueIds: ['elb_medial_pain'],
      cue: ({ text, signals }) =>
        /(dalam siku|medial|golfer|epikondilus medial)/.test(text) ||
        signals.isometricIssue(/(fleksi|pronasi)/),
      reason: 'Keluhan sisi medial siku / tahanan fleksi-pronasi',
      weight: 4,
    },
    {
      match: { conditions: ['Cubital Tunnel Syndrome / Ulnar Neuropathy'] },
      cueIds: ['elb_ulnar_tingling'],
      cue: ({ text, signals }) =>
        /(kesemutan|kebas|baal|kelingking|jari manis|ulnar|cubital)/.test(text) ||
        signals.hasAbnormalNervorum,
      reason: 'Gejala kesemutan / gangguan saraf jalur ulnar',
      weight: 4,
    },
    {
      match: { conditions: ['Radial Tunnel Syndrome'] },
      cue: ({ text, signals }) =>
        /(radial tunnel|lengan bawah)/.test(text) || signals.isometricIssue(/(supinasi)/),
      reason: 'Nyeri area radial lengan bawah / tahanan supinasi',
      weight: 3,
    },
    {
      match: { conditions: ['Ulnar Collateral Ligament (UCL) Injury of the Elbow', 'Lateral Collateral Ligament (LCL) Injury of the Elbow'] },
      cueIds: ['elb_instability'],
      cue: ({ text, signals }) =>
        /(ligamen|goyah|instabil|keseleo|valgus|varus)/.test(text) || signals.hasHypermobile,
      reason: 'Indikasi ketidakstabilan ligamen siku',
      weight: 3,
    },
    {
      match: { conditions: ['Distal Biceps Tendon Rupture'] },
      cueIds: ['elb_biceps_rupture'],
      cue: ({ text, signals }) =>
        /(putus|ruptur|robek|letupan|biseps|biceps)/.test(text) ||
        (signals.hasIsometricWeakness && signals.hasEmptyEndFeel),
      reason: 'Curiga ruptur tendon biseps distal (Red Flag)',
      weight: 5,
    },
    {
      match: { conditions: ['Elbow Mobility Dysfunction'] },
      cue: ({ text, signals }) =>
        /(kaku|terbatas|kontraktur)/.test(text) ||
        (signals.hasPassiveLimited && signals.hasFirmOrHardEndFeel),
      reason: 'Keterbatasan gerak pasif / End Feel Firm/Hard',
      weight: 2,
    },
  ],

  wrist_hand: [
    {
      match: { conditions: ['Carpal Tunnel Syndrome'] },
      cueIds: ['wrh_median_tingling'],
      cue: ({ text, signals }) =>
        /(kesemutan|kebas|baal|carpal|malam|mengetik|telunjuk|median)/.test(text) ||
        signals.hasAbnormalNervorum,
      reason: 'Gejala parestesia jalur nervus medianus',
      weight: 4,
    },
    {
      match: { conditions: ['De Quervain’s Tenosynovitis'] },
      cueIds: ['wrh_radial_thumb'],
      cue: ({ text, signals }) =>
        /(ibu jari|jempol|menggendong|de quervain|stiloideus)/.test(text) ||
        signals.movementIssue(/(deviasi radial|deviasi ulnar)/),
      reason: 'Nyeri sisi radial / pangkal ibu jari',
      weight: 4,
    },
    {
      match: { conditions: ['Triangular Fibrocartilage Complex (TFCC) Injury', 'Guyon’s Canal Syndrome'] },
      cueIds: ['wrh_ulnar_wrist'],
      cue: ({ text, signals }) =>
        /(sisi kelingking|ulnar|tfcc|memutar|menumpu|guyon)/.test(text) ||
        signals.movementIssue(/(deviasi ulnar)/),
      reason: 'Keluhan sisi ulnar pergelangan tangan',
      weight: 3,
    },
    {
      match: { conditions: ['Suspected Scaphoid Fracture'] },
      cueIds: ['wrh_scaphoid_trauma'],
      cue: ({ text, signals }) =>
        /(jatuh|menumpu|snuffbox|fraktur|patah)/.test(text) ||
        (signals.hasEmptyEndFeel && signals.hasHighPain),
      reason: 'Riwayat jatuh menumpu / nyeri akut (Red Flag Skafoid)',
      weight: 5,
    },
    {
      match: { conditions: ['Thumb CMC Osteoarthritis'] },
      cue: ({ text, signals }) =>
        /(pangkal jempol|krepitasi|toples|mencubit|kunci)/.test(text) || signals.hasFirmOrHardEndFeel,
      reason: 'Krepitasi / nyeri basis ibu jari',
      weight: 3,
    },
    {
      match: { conditions: ['Trigger Finger (Stenosing Tenosynovitis)'] },
      cueIds: ['wrh_trigger_locking'],
      cue: ({ text }) => /(terkunci|macet|klik|bunyi|trigger|jari kaku)/.test(text),
      reason: 'Gejala jari tersangkut / clicking saat bergerak',
      weight: 4,
    },
    {
      match: { conditions: ['Wrist Extensor Tendinopathy', 'Wrist Flexor Tendinopathy'] },
      cue: ({ signals }) =>
        signals.isometricIssue(/(palmarfleksi|dorsofleksi|fleksi|ekstensi)/) || signals.hasIsometricPain,
      reason: 'Nyeri pada tahanan isometrik pergelangan tangan',
      weight: 2,
    },
    {
      match: { conditions: ['Scapholunate Ligament Injury', 'Finger Collateral Ligament Injury'] },
      cue: ({ text, signals }) =>
        /(ligamen|keseleo|terkilir|goyah|clunk)/.test(text) || signals.hasHypermobile,
      reason: 'Indikasi cedera ligamen / instabilitas pergelangan-jari',
      weight: 3,
    },
  ],

  hip: [
    {
      match: { conditions: ['Hip Osteoarthritis'] },
      cue: ({ text, signals }) =>
        /(kaku|osteoartritis|oa|krepitasi|kaus kaki|sepatu)/.test(text) ||
        (signals.hasPassiveLimited && signals.hasFirmOrHardEndFeel),
      reason: 'Keterbatasan gerak pasif panggul & End Feel Firm/Hard',
      weight: 4,
    },
    {
      match: { conditions: ['Intra-articular Hip Pathology', 'Femoroacetabular Impingement (FAI) Syndrome'] },
      cueIds: ['hip_groin_pain'],
      cue: ({ text, signals }) =>
        /(selangkangan|groin|lipat paha|bersila|klik|impingement)/.test(text) ||
        signals.movementIssue(/(fleksi|endorotasi|eksorotasi)/),
      reason: 'Nyeri selangkangan / keterbatasan fleksi-rotasi panggul',
      weight: 4,
    },
    {
      match: { conditions: ['Greater Trochanteric Pain Syndrome (GTPS)', 'Gluteal Tendinopathy'] },
      cueIds: ['hip_lateral_gtps'],
      cue: ({ text, signals }) =>
        /(samping panggul|lateral|trokanter|tidur miring|tangga)/.test(text) ||
        signals.isometricIssue(/(abduksi)/),
      reason: 'Nyeri lateral panggul / tahanan abduksi',
      weight: 4,
    },
    {
      match: { conditions: ['Hip Abductor Weakness'] },
      cueIds: ['hip_abductor_weak'],
      cue: ({ text, signals }) =>
        /(pincang|goyang|trendelenburg|lemah)/.test(text) ||
        signals.hasMuscleWeakness ||
        signals.hasIsometricWeakness,
      reason: 'Kelemahan otot panggul / gangguan pola jalan',
      weight: 3,
    },
    {
      match: { conditions: ['Iliopsoas-Related Groin Pain'] },
      cue: ({ text, signals }) =>
        /(iliopsoas|tanjakan)/.test(text) || signals.isometricIssue(/(fleksi)/),
      reason: 'Nyeri / tahanan gerak fleksi panggul',
      weight: 3,
    },
    {
      match: { conditions: ['Hip Flexor Muscle Shortness', 'Rectus Femoris Muscle Shortness', 'Hamstring Muscle Shortness'] },
      cueIds: ['hip_shortness'],
      cue: ({ text, signals }) =>
        /(pendek|tegang|kencang|hamstring|membungkuk)/.test(text) || signals.hasPassiveLimited,
      reason: 'Indikasi pemendekan otot / keterbatasan gerak pasif',
      weight: 3,
    },
    {
      match: { conditions: ['Sacroiliac Joint (SIJ)-Related Pain'] },
      cueIds: ['hip_sij_pain'],
      cue: ({ text }) => /(bokong|pantat|sakroiliaka|sij|duduk lama|pinggang)/.test(text),
      reason: 'Nyeri area bokong / sendi sakroiliaka',
      weight: 4,
    },
    {
      match: { conditions: ['Suspected Hip Fracture'] },
      cueIds: ['hip_fracture_trauma'],
      cue: ({ text, signals }) =>
        /(jatuh|kecelakaan|fraktur|patah|tidak bisa berdiri|menumpu)/.test(text) ||
        (signals.hasEmptyEndFeel && signals.hasHighPain),
      reason: 'Riwayat trauma akut / tidak mampu menumpu (Red Flag)',
      weight: 5,
    },
  ],

  knee: [
    {
      match: { conditions: ['Anterior Cruciate Ligament (ACL) Injury', 'Posterior Cruciate Ligament (PCL) Injury'] },
      cueIds: ['kne_giving_way'],
      cue: ({ text, signals }) =>
        /(goyah|lepas|terpelintir|olahraga|bola|futsal|basket|acl|pcl|ligamen)/.test(text) ||
        signals.hasHypermobile,
      reason: 'Keluhan lutut goyah / trauma putar olahraga',
      weight: 4,
    },
    {
      match: { conditions: ['Medial Collateral Ligament (MCL) Injury', 'MCL / Medial Knee Structure Injury', 'Lateral Collateral Ligament (LCL) Injury'] },
      cue: ({ text }) => /(sisi dalam|medial lutut|sisi luar lutut|terbentur|mcl|lcl)/.test(text),
      reason: 'Nyeri / cedera sisi medial atau lateral lutut',
      weight: 3,
    },
    {
      match: { conditions: ['Meniscal Tear'] },
      cueIds: ['kne_clicking_locking'],
      cue: ({ text }) => /(klik|bunyi|terkunci|garis sendi|jongkok|meniskus)/.test(text),
      reason: 'Sensasi klik / terkunci pada garis sendi lutut',
      weight: 4,
    },
    {
      match: { conditions: ['Patellofemoral Pain Syndrome (PFPS)', 'Patellar Instability', 'Jumper’s Knee (Patellar Tendinopathy)', 'Quadriceps Tendinopathy'] },
      cueIds: ['kne_anterior_stairs'],
      cue: ({ text, signals }) =>
        /(depan lutut|tempurung|patela|tangga|duduk lama|lompat|quadriceps)/.test(text) ||
        signals.isometricIssue(/(ekstensi)/),
      reason: 'Nyeri depan lutut / aktivitas tangga & tahanan ekstensi',
      weight: 3,
    },
    {
      match: { conditions: ['Knee Joint Effusion', 'Suspected Baker’s Cyst / Popliteal Swelling'] },
      cueIds: ['kne_effusion'],
      cue: ({ text }) => /(bengkak|cairan|efusi|belakang lutut|poplitea|benjolan)/.test(text),
      reason: 'Pembengkakan / curiga efusi sendi lutut',
      weight: 4,
    },
    {
      match: { conditions: ['Knee Osteoarthritis'] },
      cueIds: ['kne_stiffness_crepitus'],
      cue: ({ text, signals }) =>
        /(krepitasi|gemeretak|kaku pagi|osteoartritis|oa)/.test(text) ||
        (signals.hasPassiveLimited && signals.hasFirmOrHardEndFeel),
      reason: 'Kaku sendi / End Feel Firm-Hard / krepitasi',
      weight: 3,
    },
    {
      match: { conditions: ['Iliotibial Band Syndrome (ITBS)', 'Lateral Thigh Soft-Tissue Tightness'] },
      cue: ({ text }) => /(lari|sepeda|itb|samping paha|epikondilus lateral)/.test(text),
      reason: 'Nyeri lateral lutut saat lari / bersepeda',
      weight: 3,
    },
    {
      match: { conditions: ['Suspected Knee Fracture'] },
      cueIds: ['kne_fracture_trauma'],
      cue: ({ text, signals }) =>
        /(fraktur|patah|kecelakaan|jatuh keras|menumpu)/.test(text) ||
        (signals.hasEmptyEndFeel && signals.hasHighPain),
      reason: 'Indikasi trauma akut / tidak mampu menumpu (Red Flag)',
      weight: 5,
    },
  ],

  ankle_foot: [
    {
      match: { conditions: ['Anterior Talofibular Ligament (ATFL) Injury', 'Calcaneofibular Ligament (CFL) Injury', 'Functional Ankle Instability'] },
      cueIds: ['ank_sprain_lateral'],
      cue: ({ text, signals }) =>
        /(terkilir|keseleo|sisi luar|mata kaki luar|goyah|berulang)/.test(text) ||
        signals.movementIssue(/(inversi)/) ||
        signals.hasHypermobile,
      reason: 'Riwayat terkilir inversi / instabilitas lateral kaki',
      weight: 4,
    },
    {
      match: { conditions: ['Deltoid Ligament Injury', 'High Ankle Sprain (Syndesmotic Injury)'] },
      cueIds: ['ank_medial_high'],
      cue: ({ text, signals }) =>
        /(sisi dalam|medial kaki|di atas mata kaki|syndesmosis)/.test(text) ||
        signals.movementIssue(/(eversi)/),
      reason: 'Nyeri pergelangan sisi medial / di atas maleolus',
      weight: 3,
    },
    {
      match: { conditions: ['Suspected Achilles Tendon Rupture'] },
      cueIds: ['ank_achilles_rupture'],
      cue: ({ text, signals }) =>
        /(putus|ruptur|letupan|pop|tidak bisa jinjit)/.test(text) &&
        (/(achilles|betis|tumit)/.test(text) || signals.hasMuscleWeakness || signals.hasEmptyEndFeel),
      reason: 'Curiga ruptur tendon Achilles (Red Flag)',
      weight: 5,
    },
    {
      match: { conditions: ['Achilles Tendinopathy'] },
      cueIds: ['ank_achilles_pain'],
      cue: ({ text, signals }) =>
        /(achilles|belakang tumit|betis|jinjit|kaku pagi)/.test(text) ||
        signals.isometricIssue(/(plantarfleksi)/),
      reason: 'Nyeri area tendon Achilles / tahanan plantarfleksi',
      weight: 3,
    },
    {
      match: { conditions: ['Plantar Fasciitis / Plantar Fasciopathy'] },
      cueIds: ['ank_plantar_morning'],
      cue: ({ text }) => /(tumit|telapak kaki|bangun tidur|langkah pertama|plantar)/.test(text),
      reason: 'Nyeri tumit/telapak pada langkah pertama pagi',
      weight: 4,
    },
    {
      match: { conditions: ['Tarsal Tunnel Syndrome', 'Morton’s Neuroma'] },
      cue: ({ text, signals }) =>
        /(kesemutan|kebas|terbakar|jari kaki|sepatu sempit|tarsal|morton)/.test(text) ||
        signals.hasAbnormalNervorum,
      reason: 'Keluhan kesemutan / terbakar pada telapak atau jari kaki',
      weight: 4,
    },
    {
      match: { conditions: ['Posterior Tibial Tendon Dysfunction (PTTD)', 'Peroneal Tendinopathy'] },
      cue: ({ text, signals }) =>
        /(arkus|flatfoot|telapak datar|peroneal)/.test(text) ||
        signals.isometricIssue(/(inversi|eversi)/) ||
        signals.hasMuscleWeakness,
      reason: 'Kelemahan / nyeri tahanan inversi-eversi kaki',
      weight: 3,
    },
    {
      match: { conditions: ['Ankle Dorsiflexion Restriction', 'First Metatarsophalangeal (MTP) Joint Dysfunction'] },
      cue: ({ text, signals }) =>
        /(kaku|jongkok|jempol kaki)/.test(text) ||
        (signals.movementIssue(/(dorsofleksi)/) && signals.hasFirmOrHardEndFeel),
      reason: 'Restriksi dorsofleksi / End Feel Firm-Hard',
      weight: 2,
    },
    {
      match: { conditions: ['Suspected Ankle Fracture', 'Suspected Midfoot Fracture', 'Suspected Lisfranc Injury'] },
      cueIds: ['ank_fracture_trauma'],
      cue: ({ text, signals }) =>
        /(fraktur|patah|jatuh keras|4 langkah|midfoot)/.test(text) ||
        (signals.hasEmptyEndFeel && signals.hasHighPain),
      reason: 'Indikasi trauma akut / gagal menumpu (Red Flag)',
      weight: 5,
    },
  ],
};

function buildObjectiveSignals(data = {}) {
  const gerakAktif = Array.isArray(data.gerak_aktif) ? data.gerak_aktif : [];
  const gerakPasif = Array.isArray(data.gerak_pasif) ? data.gerak_pasif : [];
  const gerakIsometrik = Array.isArray(data.gerak_isometrik) ? data.gerak_isometrik : [];
  const mmtRows = Array.isArray(data.mmt_rows) ? data.mmt_rows : [];
  const painNrs = data.pain_nrs || {};

  const hasActiveLimited = gerakAktif.some((r) => r.rom_dex === 'Terbatas' || r.rom_sin === 'Terbatas');
  const hasHypermobile = gerakAktif.some((r) => r.rom_dex === 'Hipermobilitas' || r.rom_sin === 'Hipermobilitas');
  const hasActivePain = gerakAktif.some((r) => r.nyeri_dex === '+' || r.nyeri_sin === '+');

  const hasPassiveLimited = gerakPasif.some((r) => r.rom_dex === 'Terbatas' || r.rom_sin === 'Terbatas');
  const hasPassivePain = gerakPasif.some((r) => r.nyeri_dex === '+' || r.nyeri_sin === '+');
  const hasFirmOrHardEndFeel = gerakPasif.some(
    (r) => ['Firm', 'Hard'].includes(r.endfeel_dex) || ['Firm', 'Hard'].includes(r.endfeel_sin)
  );
  const hasEmptyEndFeel = gerakPasif.some((r) => r.endfeel_dex === 'Empty' || r.endfeel_sin === 'Empty');

  const isWeakResistance = (val) => /(tidak|lemah|menurun|kurang|gagal)/i.test(String(val || ''));
  const hasIsometricPain = gerakIsometrik.some((r) => r.nyeri_dex === '+' || r.nyeri_sin === '+');
  const hasIsometricWeakness = gerakIsometrik.some(
    (r) => isWeakResistance(r.tahanan_dex) || isWeakResistance(r.tahanan_sin)
  );

  const hasMuscleWeakness = mmtRows.some(
    (r) => (r.dex_skor !== '' && Number(r.dex_skor) <= 3) || (r.sin_skor !== '' && Number(r.sin_skor) <= 3)
  );

  const hasHighPain = ['diam', 'tekan', 'gerak'].some(
    (k) => Number(painNrs[k]?.dex_val || 0) >= 6 || Number(painNrs[k]?.sin_val || 0) >= 6
  );

  const nervorumText = stripNegatedClauses(String(data.anamnesis_sistem?.nervorum || ''));
  const hasAbnormalNervorum = Boolean(
    nervorumText && !/(normal|tidak dikeluhkan)/.test(nervorumText)
  );

  const movementIssue = (regex) =>
    gerakAktif.concat(gerakPasif).some(
      (r) =>
        regex.test((r.gerakan || '').toLowerCase()) &&
        (r.nyeri_dex === '+' || r.nyeri_sin === '+' || r.rom_dex === 'Terbatas' || r.rom_sin === 'Terbatas')
    );

  const isometricIssue = (regex) =>
    gerakIsometrik.some(
      (r) =>
        regex.test((r.gerakan || '').toLowerCase()) &&
        (r.nyeri_dex === '+' || r.nyeri_sin === '+' || isWeakResistance(r.tahanan_dex) || isWeakResistance(r.tahanan_sin))
    );

  return {
    hasActiveLimited,
    hasHypermobile,
    hasActivePain,
    hasPassiveLimited,
    hasPassivePain,
    hasFirmOrHardEndFeel,
    hasEmptyEndFeel,
    hasIsometricPain,
    hasIsometricWeakness,
    hasMuscleWeakness,
    hasHighPain,
    hasAbnormalNervorum,
    movementIssue,
    isometricIssue,
  };
}

/**
 * Mengambil maksimal 6 tes secara seimbang agar mencakup dugaan utama sekaligus dugaan banding
 * (bukan 6 tes dari 1 kondisi yang sama).
 */
function selectBalancedTests(scoredEntries) {
  if (scoredEntries.length === 0) return [];

  const buckets = new Map();
  scoredEntries.forEach((entry) => {
    const cond = entry.test.suspected_condition || 'Lainnya';
    if (!buckets.has(cond)) {
      buckets.set(cond, {
        condition: cond,
        maxScore: entry.score,
        hasRedFlag: Boolean(entry.test.is_red_flag),
        tests: [],
      });
    }
    const bucket = buckets.get(cond);
    bucket.maxScore = Math.max(bucket.maxScore, entry.score);
    if (entry.test.is_red_flag) bucket.hasRedFlag = true;
    bucket.tests.push(entry);
  });

  buckets.forEach((bucket) => {
    bucket.tests.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.test.test_number - b.test.test_number;
    });
  });

  const sortedBuckets = [...buckets.values()].sort((a, b) => {
    if (a.hasRedFlag !== b.hasRedFlag) return a.hasRedFlag ? -1 : 1;
    if (b.maxScore !== a.maxScore) return b.maxScore - a.maxScore;
    return a.tests[0].test.test_number - b.tests[0].test.test_number;
  });

  const redFlagBuckets = sortedBuckets.filter((b) => b.hasRedFlag);
  const regularBuckets = sortedBuckets.filter((b) => !b.hasRedFlag);

  const selected = [];
  const usedNumbers = new Set();

  const pushFromBucket = (bucket, limit) => {
    let added = 0;
    for (const item of bucket.tests) {
      if (selected.length >= 6 || added >= limit) break;
      if (usedNumbers.has(item.test.test_number)) continue;
      usedNumbers.add(item.test.test_number);
      selected.push(item);
      added++;
    }
  };

  // 1. Prioritaskan tes Red Flag maksimal 2 item bila terpicu
  if (redFlagBuckets.length > 0) {
    let rfSlots = 2;
    for (const rfBucket of redFlagBuckets) {
      if (rfSlots <= 0) break;
      const before = selected.length;
      pushFromBucket(rfBucket, rfSlots);
      rfSlots -= selected.length - before;
    }
  }

  // 2. Seimbangkan dugaan non-red-flag untuk differential diversity
  if (regularBuckets.length === 1) {
    pushFromBucket(regularBuckets[0], 4);
  } else if (regularBuckets.length >= 2) {
    const caps = [3, 2, 2, 1];
    regularBuckets.forEach((bucket, idx) => {
      const cap = caps[idx] ?? 1;
      pushFromBucket(bucket, cap);
    });
  }

  return selected.map((entry) => ({
    ...entry.test,
    reasons: entry.reasons,
  }));
}

export function recommendSpecialTests(area = 'cervical', catalog = [], assessmentData = {}, clinicalCues = []) {
  const regioTests = catalog.filter((item) => item.regio_key === area);
  if (regioTests.length === 0) {
    return { mode: 'empty', recommended: [], triggerSummary: [] };
  }

  const cueSet = new Set(Array.isArray(clinicalCues) ? clinicalCues : []);
  const sistemParts = Object.values(assessmentData.anamnesis_sistem || {})
    .filter((v) => v && !/tidak dikeluhkan|dalam batas normal/i.test(v));

  const cleanedText = [
    assessmentData.keluhan_utama,
    assessmentData.riwayat_penyakit_sekarang,
    assessmentData.inspeksi_statis,
    assessmentData.inspeksi_dinamis,
    assessmentData.palpasi,
    assessmentData.perkusi,
    ...sistemParts,
  ]
    .map((part) => stripNegatedClauses(part))
    .filter(Boolean)
    .join(' . ');

  const signals = buildObjectiveSignals(assessmentData);
  const rules = REGIO_CUE_RULES[area] || [];
  const scoredTests = new Map();
  const activeReasons = new Set();

  rules.forEach((rule) => {
    const matchedCueCheckbox = Boolean(rule.cueIds?.some((id) => cueSet.has(id)));
    const matchedHeuristic = Boolean(rule.cue({ text: cleanedText, signals }));

    if (!matchedCueCheckbox && !matchedHeuristic) return;

    const reasonLabel = matchedCueCheckbox ? `Gejala kunci dipilih: ${rule.reason}` : rule.reason;
    activeReasons.add(reasonLabel);

    const ruleScore = rule.weight + (matchedCueCheckbox ? 5 : 0);

    regioTests.forEach((test) => {
      const condMatch = rule.match.conditions?.includes(test.suspected_condition);
      const nameMatch = rule.match.names?.includes(test.name);
      if (!condMatch && !nameMatch) return;

      const existing = scoredTests.get(test.test_number) || {
        test,
        score: 0,
        reasons: [],
      };
      existing.score += ruleScore + (test.is_red_flag ? 1 : 0);
      if (!existing.reasons.includes(reasonLabel)) {
        existing.reasons.push(reasonLabel);
      }
      scoredTests.set(test.test_number, existing);
    });
  });

  if (scoredTests.size > 0) {
    return {
      mode: 'matched',
      recommended: selectBalancedTests([...scoredTests.values()]),
      triggerSummary: [...activeReasons],
    };
  }

  const baselineNames = BASELINE_TEST_NAMES[area] || [];
  const baseline = regioTests.filter((t) => baselineNames.includes(t.name)).slice(0, 4);
  const fallbackList = (baseline.length > 0 ? baseline : regioTests.slice(0, 4)).map((t) => ({
    ...t,
    reasons: ['Skrining dasar regio (isian spesifik belum mendetail)'],
  }));

  return {
    mode: 'baseline',
    recommended: fallbackList,
    triggerSummary: ['Skrining dasar regio berdasarkan area yang dipilih'],
  };
}
