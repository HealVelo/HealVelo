/**
 * Konfigurasi anatomi gerakan dasar (1.6), MMT (1.9.b), bidang LGS normal (1.9.c),
 * serta daftar tanda & gejala kunci (clinicalCues) untuk 7 regio muskuloskeletal.
 */

export const REGIO_CONFIG = {
  cervical: {
    key: 'cervical',
    label: 'Cervical',
    movements: ['Fleksi', 'Ekstensi', 'Laterofleksi', 'Rotasi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Ekstensi / Fleksi (Sagital)', placeholder: '45-0-45', normal: 'S: 45-0-45' },
      { key: 'abduksi_adduksi', label: 'Laterofleksi Kanan / Kiri (Frontal)', placeholder: '45-0-45', normal: 'F: 45-0-45' },
      { key: 'eksorotasi_endorotasi', label: 'Rotasi Kanan / Kiri (Transversal)', placeholder: '60-0-60', normal: 'R: 60-0-60' },
    ],
    clinicalCues: [
      { id: 'cerv_radicular', label: 'Nyeri / kesemutan menjalar ke lengan' },
      { id: 'cerv_headache', label: 'Sakit kepala servikogenik / leher atas' },
      { id: 'cerv_stiff_rotation', label: 'Kaku / keterbatasan gerak rotasi leher' },
      { id: 'cerv_postural_fatigue', label: 'Leher mudah lelah / posisi kerja menunduk' },
      { id: 'cerv_myelopathy', label: 'Gangguan keseimbangan / kelemahan tangan bilateral (Red Flag)' },
    ],
  },

  shoulder: {
    key: 'shoulder',
    label: 'Shoulder',
    movements: ['Fleksi', 'Ekstensi', 'Abduksi', 'Adduksi', 'Eksorotasi', 'Endorotasi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Ekstensi / Fleksi (Sagital)', placeholder: '45-0-180', normal: 'S: 45-0-180' },
      { key: 'abduksi_adduksi', label: 'Abduksi / Adduksi (Frontal)', placeholder: '180-0-45', normal: 'F: 180-0-45' },
      { key: 'eksorotasi_endorotasi', label: 'Eksorotasi / Endorotasi (Rotasi)', placeholder: '90-0-80', normal: 'R: 90-0-80' },
    ],
    clinicalCues: [
      { id: 'shl_overhead_pain', label: 'Nyeri saat mengangkat lengan ke atas / menyisir' },
      { id: 'shl_stiff_capsular', label: 'Bahu kaku menyeluruh (terutama rotasi eksternal)' },
      { id: 'shl_anterior_biceps', label: 'Nyeri bahu depan / alur biseps saat mengangkat barang' },
      { id: 'shl_instability', label: 'Sensasi bahu akan lepas / riwayat dislokasi' },
      { id: 'shl_ac_joint', label: 'Nyeri lokal tepat di puncak bahu (sendi AC)' },
      { id: 'shl_weakness_tear', label: 'Kelemahan berat / tidak mampu menahan lengan turun' },
    ],
  },

  elbow: {
    key: 'elbow',
    label: 'Elbow',
    movements: ['Fleksi', 'Ekstensi', 'Pronasi', 'Supinasi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Ekstensi / Fleksi (Sagital)', placeholder: '0-0-145', normal: 'S: 0-0-145' },
      { key: 'eksorotasi_endorotasi', label: 'Supinasi / Pronasi (Rotasi)', placeholder: '85-0-80', normal: 'R: 85-0-80' },
    ],
    clinicalCues: [
      { id: 'elb_lateral_pain', label: 'Nyeri siku sisi luar saat memeras / ekstensi pergelangan' },
      { id: 'elb_medial_pain', label: 'Nyeri siku sisi dalam saat menarik / pronasi' },
      { id: 'elb_ulnar_tingling', label: 'Kesemutan menjalar ke jari manis & kelingking' },
      { id: 'elb_instability', label: 'Siku terasa goyah / tidak stabil pasca cedera' },
      { id: 'elb_biceps_rupture', label: 'Bunyi letupan & lemah tajam fleksi-supinasi (Red Flag)' },
    ],
  },

  wrist_hand: {
    key: 'wrist_hand',
    label: 'Wrist / Hand',
    movements: ['Palmarfleksi (Fleksi)', 'Dorsofleksi (Ekstensi)', 'Deviasi Radial', 'Deviasi Ulnar'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Dorsofleksi / Palmarfleksi (Sagital)', placeholder: '70-0-80', normal: 'S: 70-0-80' },
      { key: 'abduksi_adduksi', label: 'Deviasi Radial / Ulnar (Frontal)', placeholder: '20-0-35', normal: 'F: 20-0-35' },
    ],
    clinicalCues: [
      { id: 'wrh_median_tingling', label: 'Kesemutan ibu jari, telunjuk & jari tengah' },
      { id: 'wrh_radial_thumb', label: 'Nyeri sisi pangkal ibu jari saat menggendong / deviasi ulnar' },
      { id: 'wrh_ulnar_wrist', label: 'Nyeri sisi kelingking saat memutar / menumpu tangan' },
      { id: 'wrh_trigger_locking', label: 'Jari tersangkut / berbunyi klik saat digerakkan' },
      { id: 'wrh_scaphoid_trauma', label: 'Riwayat jatuh menumpu & nyeri tekan snuffbox (Red Flag)' },
    ],
  },

  hip: {
    key: 'hip',
    label: 'Hip',
    movements: ['Fleksi', 'Ekstensi', 'Abduksi', 'Adduksi', 'Eksorotasi', 'Endorotasi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Ekstensi / Fleksi (Sagital)', placeholder: '20-0-120', normal: 'S: 20-0-120' },
      { key: 'abduksi_adduksi', label: 'Abduksi / Adduksi (Frontal)', placeholder: '45-0-30', normal: 'F: 45-0-30' },
      { key: 'eksorotasi_endorotasi', label: 'Eksorotasi / Endorotasi (Rotasi)', placeholder: '45-0-40', normal: 'R: 45-0-40' },
    ],
    clinicalCues: [
      { id: 'hip_groin_pain', label: 'Nyeri selangkangan / lipat paha dalam' },
      { id: 'hip_lateral_gtps', label: 'Nyeri panggul samping saat tidur miring / naik tangga' },
      { id: 'hip_abductor_weak', label: 'Panggul goyang / jalan pincang saat bertumpu satu kaki' },
      { id: 'hip_shortness', label: 'Otot fleksor / hamstring terasa pendek & kaku' },
      { id: 'hip_sij_pain', label: 'Nyeri bokong unilateral / area sendi sakroiliaka (SIJ)' },
      { id: 'hip_fracture_trauma', label: 'Riwayat jatuh & tidak mampu menumpu berat badan (Red Flag)' },
    ],
  },

  knee: {
    key: 'knee',
    label: 'Knee',
    movements: ['Fleksi', 'Ekstensi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Ekstensi / Fleksi (Sagital)', placeholder: '0-0-135', normal: 'S: 0-0-135' },
    ],
    clinicalCues: [
      { id: 'kne_giving_way', label: 'Lutut goyah / terasa lepas saat memutar arah' },
      { id: 'kne_clicking_locking', label: 'Nyeri garis sendi disertai bunyi klik / terkunci' },
      { id: 'kne_anterior_stairs', label: 'Nyeri depan tempurung saat turun tangga / duduk lama' },
      { id: 'kne_effusion', label: 'Pembengkakan sendi lutut / benjolan belakang lutut' },
      { id: 'kne_stiffness_crepitus', label: 'Lutut kaku & terasa krepitasi saat digerakkan' },
      { id: 'kne_fracture_trauma', label: 'Trauma akut & gagal fleksi 90° / menumpu 4 langkah (Red Flag)' },
    ],
  },

  ankle_foot: {
    key: 'ankle_foot',
    label: 'Ankle / Foot',
    movements: ['Dorsofleksi', 'Plantarfleksi', 'Inversi', 'Eversi'],
    lgsPlanes: [
      { key: 'ekstensi_fleksi', label: 'Dorsofleksi / Plantarfleksi (Sagital)', placeholder: '20-0-50', normal: 'S: 20-0-50' },
      { key: 'abduksi_adduksi', label: 'Inversi / Eversi (Frontal)', placeholder: '35-0-15', normal: 'F: 35-0-15' },
    ],
    clinicalCues: [
      { id: 'ank_sprain_lateral', label: 'Riwayat terkilir inversi / pergelangan luar tidak stabil' },
      { id: 'ank_medial_high', label: 'Nyeri pergelangan sisi dalam atau di atas mata kaki' },
      { id: 'ank_plantar_morning', label: 'Nyeri tumit/telapak saat langkah pertama pagi hari' },
      { id: 'ank_achilles_pain', label: 'Nyeri atau kaku pada tendon Achilles saat jinjit' },
      { id: 'ank_achilles_rupture', label: 'Bunyi letupan betis & tidak bisa jinjit (Red Flag)' },
      { id: 'ank_fracture_trauma', label: 'Trauma akut & tidak mampu menumpu 4 langkah (Red Flag)' },
    ],
  },
};

export function getRegioConfig(area) {
  return REGIO_CONFIG[area] || REGIO_CONFIG.cervical;
}
