import React, { useState, useEffect, useMemo } from 'react';
import { useForm, usePage, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import AccordionSection from '@/Components/AccordionSection';
import FormInput from '@/Components/FormInput';
import Button from '@/Components/Button';
import SearchableSelect from '@/Components/SearchableSelect';
import AssessmentModals from '@/Components/PhysioKit/AssessmentModals';
import MedicalHistoryField from '@/Components/PhysioKit/MedicalHistoryField';
import SpecialTestsSection from '@/Components/PhysioKit/SpecialTestsSection';
import { getRegioConfig } from '@/Components/PhysioKit/regioConfig';
import { validateRequired } from '@/utils/validation';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  MessageSquare,
  Check,
  AlertCircle,
  ClipboardCheck,
} from 'lucide-react';

const WORKFLOW_STEPS = [
  { id: 1, title: 'Data Subjektif' },
  { id: 2, title: 'Data Objektif' },
  { id: 3, title: 'Pengukuran (NRS, MMT, LGS)' },
  { id: 4, title: 'Special Tests' },
];

const SENSIBILITAS_OPTIONS = ['Normal', '1 (Ringan)', '2 (Sedang)', '3 (Berat)'];

const PRESET_RPD = [
  'Tidak ada riwayat penyakit',
  'Riwayat trauma / cedera sebelumnya',
  'Riwayat fraktur / patah tulang',
  'Riwayat operasi muskuloskeletal',
  'Keluhan serupa berulang',
];

const PRESET_PENYERTA = [
  'Tidak ada riwayat penyakit',
  'Hipertensi',
  'Diabetes Melitus',
  'Asam Urat / Hiperurisemia',
  'Penyakit Jantung / Kardiovaskular',
  'Asma / Gangguan Pernapasan',
];

const PRESET_PRIBADI_KELUARGA = [
  'Tidak ada riwayat penyakit',
  'Riwayat penyakit serupa dalam keluarga',
  'Riwayat hipertensi / diabetes keluarga',
  'Aktivitas kerja dengan beban repetitif / statis',
  'Rutin berolahraga / aktivitas fisik tinggi',
];

const END_FEEL_OPTIONS = ['Soft', 'Firm', 'Hard', 'Empty'];

export default function Assessment({ area = 'cervical', patient_id = '', patients = [], specialTestsCatalog = [] }) {
  const regioConfig = useMemo(() => getRegioConfig(area), [area]);

  const [currentWorkflowStep, setCurrentWorkflowStep] = useState(1);
  const [activeNrsModal, setActiveNrsModal] = useState(null);
  const [clinicalCues, setClinicalCues] = useState([]);
  
  // State untuk Restore Draft & Modal Navigasi
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [missingModal, setMissingModal] = useState(null);

  // State Audit Form Keseluruhan (Check Form Button)
  const [showCheckFormModal, setShowCheckFormModal] = useState(false);

  // State "Touched": Peringatan aktif ketika user mencoba melangkah maju atau meninggalkan field wajib
  const [attemptedStep1, setAttemptedStep1] = useState(false);
  const [attemptedStep2, setAttemptedStep2] = useState(false);
  const [attemptedStep3, setAttemptedStep3] = useState(false);
  const [attemptedStep4, setAttemptedStep4] = useState(false);
  const [touched, setTouched] = useState({});
  const [clientErrors, setClientErrors] = useState({});

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: String(p.id),
        label: p.name,
        sublabel: `RM: ${p.no_rm || '-'} · ${p.age} th`,
      })),
    [patients]
  );

  const validateSingle = (field, val) => {
    switch (field) {
      case 'patient_id':
        return validateRequired(val, 'Pasien');
      case 'keluhan_utama':
        return validateRequired(val, 'Keluhan utama');
      case 'riwayat_penyakit_sekarang':
        return validateRequired(val, 'Riwayat penyakit sekarang');
      case 'riwayat_penyakit_dahulu':
        return validateRequired(val, 'Riwayat penyakit dahulu');
      case 'riwayat_penyakit_penyerta':
        return validateRequired(val, 'Riwayat penyakit penyerta');
      case 'riwayat_pribadi_keluarga':
        return validateRequired(val, 'Riwayat pribadi & keluarga');
      case 'vital_td':
        return !val || !String(val).includes('/') ? 'Tekanan darah wajib diisi (mis. 120/80).' : '';
      case 'vital_hr':
        return validateRequired(val, 'Denyut nadi');
      case 'vital_rr':
        return validateRequired(val, 'Pernapasan');
      case 'vital_temp':
        return validateRequired(val, 'Temperatur');
      case 'vital_tb':
        return validateRequired(val, 'Tinggi badan');
      case 'vital_bb':
        return validateRequired(val, 'Berat badan');
      case 'inspeksi_statis':
        return validateRequired(val, 'Inspeksi statis');
      case 'inspeksi_dinamis':
        return validateRequired(val, 'Inspeksi dinamis');
      case 'palpasi':
        return validateRequired(val, 'Palpasi');
      case 'perkusi':
        return validateRequired(val, 'Perkusi');
      default:
        return '';
    }
  };

  const handleRequiredFieldChange = (field, value) => {
    setData(field, value);
    if (touched[field] || clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: validateSingle(field, value) }));
    }
  };

  const handleRequiredFieldBlur = (field, valOverride) => {
    const val = valOverride !== undefined ? valOverride : data[field];
    setTouched((prev) => ({ ...prev, [field]: true }));
    setClientErrors((prev) => ({ ...prev, [field]: validateSingle(field, val) }));
  };

  const errFor = (field) => clientErrors[field] || errors[field] || '';

  const toggleClinicalCue = (cueId) => {
    setClinicalCues((prev) =>
      prev.includes(cueId) ? prev.filter((id) => id !== cueId) : [...prev, cueId]
    );
  };

  const { auth } = usePage().props;
  const currentUserId = auth?.user?.id || 'guest';
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const targetPatientId = patient_id || (urlParams ? urlParams.get('patient_id') || '' : '');
  const storageKey = `healvelo_assessment_draft_${currentUserId}_${targetPatientId || 'guest'}_${area}`;

  // ========================================================
  // INITIAL STATE FORM LENGKAP
  // ========================================================
  const { data, setData, post, processing, errors } = useForm({
    patient_id: targetPatientId,
    selected_regio: area,

    // DATA SUBJEKTIF
    keluhan_utama: '',
    riwayat_penyakit_sekarang: '',
    riwayat_penyakit_dahulu: '',
    riwayat_penyakit_penyerta: '',
    riwayat_pribadi_keluarga: '',

    anamnesis_sistem: {
      kepala_leher: '',
      kardiovaskuler: '',
      respirasi: '',
      gastrointestinalis: '',
      urogenital: '',
      muskuloskeletal: '',
      nervorum: '',
    },

    // 1.1 TANDA VITAL
    vital_sign: {
      td: '',
      hr: '',
      rr: '',
      temp: '',
      tb: '',
      bb: '',
    },

    // 1.2 - 1.4 PEMERIKSAAN FISIK
    inspeksi_statis: '',
    inspeksi_dinamis: '',
    palpasi: '',
    perkusi: '',

    // 1.6 GERAKAN DASAR
    gerak_aktif: regioConfig.movements.map((g) => ({ gerakan: g, rom_dex: '', nyeri_dex: '', rom_sin: '', nyeri_sin: '' })),
    gerak_pasif: regioConfig.movements.map((g) => ({ gerakan: g, rom_dex: '', nyeri_dex: '', endfeel_dex: '', rom_sin: '', nyeri_sin: '', endfeel_sin: '' })),
    gerak_isometrik: regioConfig.movements.map((g) => ({ gerakan: g, nyeri_dex: '', tahanan_dex: '', nyeri_sin: '', tahanan_sin: '' })),

    // 1.9.a NYERI NRS
    pain_nrs: {
      diam: { dex_val: '', dex_ket: '', sin_val: '', sin_ket: '' },
      tekan: { dex_val: '', dex_ket: '', sin_val: '', sin_ket: '' },
      gerak: { dex_val: '', dex_ket: '', sin_val: '', sin_ket: '' },
    },

    // 1.9.b MMT
    mmt_rows: regioConfig.movements.map((g) => ({ gerakan: g, dex_skor: '', sin_skor: '' })),

    // 1.9.c LGS
    lgs_data: {
      dextra: {
        ekstensi_fleksi: '',
        abduksi_adduksi: '',
        eksorotasi_endorotasi: '',
      },
      sinistra: {
        ekstensi_fleksi: '',
        abduksi_adduksi: '',
        eksorotasi_endorotasi: '',
      },
      normal: {
        ekstensi_fleksi: regioConfig.lgsPlanes.find((p) => p.key === 'ekstensi_fleksi')?.normal || '-',
        abduksi_adduksi: regioConfig.lgsPlanes.find((p) => p.key === 'abduksi_adduksi')?.normal || '-',
        eksorotasi_endorotasi: regioConfig.lgsPlanes.find((p) => p.key === 'eksorotasi_endorotasi')?.normal || '-',
      },
    },

    // SENSIBILITAS
    sensibilitas_records: {
      Visual: 'Normal',
      Auditory: 'Normal',
      Vestibular: 'Normal',
      Tactile: 'Normal',
      Proprioceptive: 'Normal',
    },

    // SPECIAL TESTS
    special_tests: [],
  });

  // ========================================================
  // AUTO-SAVE & RESTORE DRAFT
  // ========================================================
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        const hasContent = Boolean(
          parsed.keluhan_utama || 
          parsed.riwayat_penyakit_sekarang || 
          parsed.vital_sign?.td ||
          parsed.vital_sign?.hr
        );
        if (hasContent) {
          setShowRestoreModal(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, [storageKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const hasContent = Boolean(
        data.keluhan_utama ||
        data.riwayat_penyakit_sekarang ||
        data.vital_sign?.td ||
        data.vital_sign?.hr
      );
      if (hasContent) {
        localStorage.setItem(storageKey, JSON.stringify(data));
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [data, storageKey]);

  const handleRestoreDraft = () => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        Object.entries(parsed).forEach(([k, v]) => {
          setData(k, v);
        });
      }
    } catch (e) {
      console.error(e);
    }
    setShowRestoreModal(false);
  };

  // ========================================================
  // VALIDASI INPUT VITAL & FORMAT LGS STRIP
  // ========================================================
  const handleBloodPressureChange = (e) => {
    let raw = e.target.value.replace(/[^0-9]/g, '');
    if (!raw) {
      setData('vital_sign', { ...data.vital_sign, td: '' });
      if (touched.vital_td || clientErrors.vital_td) {
        setClientErrors((prev) => ({ ...prev, vital_td: validateSingle('vital_td', '') }));
      }
      return;
    }
    if (raw.length > 6) raw = raw.substring(0, 6);

    let formatted = raw;
    if (raw.length > 3) {
      const sys = Math.min(parseInt(raw.substring(0, 3), 10) || 0, 260);
      const dia = Math.min(parseInt(raw.substring(3), 10) || 0, 160);
      formatted = `${sys}/${dia}`;
    }
    setData('vital_sign', { ...data.vital_sign, td: formatted });
    if (touched.vital_td || clientErrors.vital_td) {
      setClientErrors((prev) => ({ ...prev, vital_td: validateSingle('vital_td', formatted) }));
    }
  };

  const handleHeartRateChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setData('vital_sign', { ...data.vital_sign, hr: '' });
      if (touched.vital_hr || clientErrors.vital_hr) {
        setClientErrors((prev) => ({ ...prev, vital_hr: validateSingle('vital_hr', '') }));
      }
      return;
    }
    let val = parseInt(raw, 10);
    if (isNaN(val)) return;
    if (val < 0) val = 0;
    if (val > 220) val = 220;
    const strVal = val.toString();
    setData('vital_sign', { ...data.vital_sign, hr: strVal });
    if (touched.vital_hr || clientErrors.vital_hr) {
      setClientErrors((prev) => ({ ...prev, vital_hr: '' }));
    }
  };

  const handleRespiratoryRateChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setData('vital_sign', { ...data.vital_sign, rr: '' });
      if (touched.vital_rr || clientErrors.vital_rr) {
        setClientErrors((prev) => ({ ...prev, vital_rr: validateSingle('vital_rr', '') }));
      }
      return;
    }
    let val = parseInt(raw, 10);
    if (isNaN(val)) return;
    if (val > 80) val = 80;
    const strVal = val.toString();
    setData('vital_sign', { ...data.vital_sign, rr: strVal });
    if (touched.vital_rr || clientErrors.vital_rr) {
      setClientErrors((prev) => ({ ...prev, vital_rr: '' }));
    }
  };

  const handleTemperatureChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setData('vital_sign', { ...data.vital_sign, temp: '' });
      if (touched.vital_temp || clientErrors.vital_temp) {
        setClientErrors((prev) => ({ ...prev, vital_temp: validateSingle('vital_temp', '') }));
      }
      return;
    }
    let val = parseFloat(raw);
    if (isNaN(val)) return;
    if (val > 43.0) val = 43.0;
    setData('vital_sign', { ...data.vital_sign, temp: raw });
    if (touched.vital_temp || clientErrors.vital_temp) {
      setClientErrors((prev) => ({ ...prev, vital_temp: '' }));
    }
  };

  const handleHeightChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setData('vital_sign', { ...data.vital_sign, tb: '' });
      if (touched.vital_tb || clientErrors.vital_tb) {
        setClientErrors((prev) => ({ ...prev, vital_tb: validateSingle('vital_tb', '') }));
      }
      return;
    }
    let val = parseInt(raw, 10);
    if (isNaN(val)) return;
    if (val > 250) val = 250;
    const strVal = val.toString();
    setData('vital_sign', { ...data.vital_sign, tb: strVal });
    if (touched.vital_tb || clientErrors.vital_tb) {
      setClientErrors((prev) => ({ ...prev, vital_tb: '' }));
    }
  };

  const handleWeightChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setData('vital_sign', { ...data.vital_sign, bb: '' });
      if (touched.vital_bb || clientErrors.vital_bb) {
        setClientErrors((prev) => ({ ...prev, vital_bb: validateSingle('vital_bb', '') }));
      }
      return;
    }
    let val = parseFloat(raw);
    if (isNaN(val)) return;
    if (val > 250) val = 250;
    setData('vital_sign', { ...data.vital_sign, bb: raw });
    if (touched.vital_bb || clientErrors.vital_bb) {
      setClientErrors((prev) => ({ ...prev, vital_bb: '' }));
    }
  };

  const handleLgsFormatChange = (side, field, rawValue) => {
    const cleanNumbers = rawValue.replace(/[^0-9]/g, '');
    let formatted = cleanNumbers;
    if (cleanNumbers.length > 5) {
      formatted = `${cleanNumbers.substring(0, 2)}-${cleanNumbers.substring(2, 3)}-${cleanNumbers.substring(3, 6)}`;
    } else if (cleanNumbers.length > 2) {
      formatted = `${cleanNumbers.substring(0, 1)}-${cleanNumbers.substring(1, 2)}-${cleanNumbers.substring(2, 5)}`;
    } else if (cleanNumbers.length > 1) {
      formatted = `${cleanNumbers.substring(0, 1)}-${cleanNumbers.substring(1)}`;
    }

    setData('lgs_data', {
      ...data.lgs_data,
      [side]: {
        ...data.lgs_data[side],
        [field]: formatted,
      },
    });
  };

  // ========================================================
  // AUDIT KELENGKAPAN FIELD (3 TAHAP STATUS BADGE)
  // ========================================================

  // 1. Data Subjektif
  const subjektifItems = useMemo(() => {
    const missing = [];
    if (!data.keluhan_utama?.trim()) missing.push({ id: 'target_keluhan_utama', label: '1. Keluhan Utama' });
    if (!data.riwayat_penyakit_sekarang?.trim()) missing.push({ id: 'target_riwayat_sekarang', label: '2. Riwayat Penyakit Sekarang' });
    if (!data.riwayat_penyakit_dahulu?.trim()) missing.push({ id: 'target_riwayat_dahulu', label: '3. Riwayat Penyakit Dahulu' });
    if (!data.riwayat_penyakit_penyerta?.trim()) missing.push({ id: 'target_riwayat_penyerta', label: '4. Riwayat Penyakit Penyerta' });
    if (!data.riwayat_pribadi_keluarga?.trim()) missing.push({ id: 'target_riwayat_pribadi', label: '5. Riwayat Pribadi & Keluarga' });

    const hasSistem = Object.values(data.anamnesis_sistem || {}).some((v) => v && v.trim().length > 0);
    if (!hasSistem) {
      missing.push({ id: 'target_anamnesis_sistem', label: '6. Anamnesis Sistemik (Minimal 1 sistem)' });
    }

    const isComplete = missing.length === 0;
    const filledCount = 6 - missing.length;

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (filledCount > 0 || attemptedStep1) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data, attemptedStep1]);

  // 2. Tanda Vital 1.1
  const vitalItems = useMemo(() => {
    const missing = [];
    if (!data.vital_sign.td?.includes('/')) missing.push({ id: 'target_vital_td', label: '1.1 Tekanan Darah (Sys/Dia)' });
    if (!data.vital_sign.hr) missing.push({ id: 'target_vital_hr', label: '1.1 Denyut Nadi (HR)' });
    if (!data.vital_sign.rr) missing.push({ id: 'target_vital_rr', label: '1.1 Pernapasan (RR)' });
    if (!data.vital_sign.temp) missing.push({ id: 'target_vital_temp', label: '1.1 Temperatur Suhu' });
    if (!data.vital_sign.tb) missing.push({ id: 'target_vital_tb', label: '1.1 Tinggi Badan' });
    if (!data.vital_sign.bb) missing.push({ id: 'target_vital_bb', label: '1.1 Berat Badan' });

    const isComplete = missing.length === 0;
    const filledCount = 6 - missing.length;

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (filledCount > 0 || attemptedStep2) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.vital_sign, attemptedStep2]);

  // 3. Pemeriksaan Fisik 1.2 - 1.4
  const fisikItems = useMemo(() => {
    const missing = [];
    if (!data.inspeksi_statis?.trim()) missing.push({ id: 'target_inspeksi_statis', label: '1.2 Inspeksi Statis' });
    if (!data.inspeksi_dinamis?.trim()) missing.push({ id: 'target_inspeksi_dinamis', label: '1.2 Inspeksi Dinamis' });
    if (!data.palpasi?.trim()) missing.push({ id: 'target_palpasi', label: '1.3 Palpasi' });
    if (!data.perkusi?.trim()) missing.push({ id: 'target_perkusi', label: '1.4 Perkusi' });

    const isComplete = missing.length === 0;
    const filledCount = 4 - missing.length;

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (filledCount > 0 || attemptedStep2) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.inspeksi_statis, data.inspeksi_dinamis, data.palpasi, data.perkusi, attemptedStep2]);

  // 4. Gerakan Dasar 1.6
  const gerakItems = useMemo(() => {
    const missing = [];
    const uncompletedAktif = data.gerak_aktif.filter((r) => !r.rom_dex || !r.nyeri_dex || !r.rom_sin || !r.nyeri_sin);
    if (uncompletedAktif.length > 0) {
      missing.push({ id: 'target_gerak_aktif', label: `1.6 a Gerak Aktif (${uncompletedAktif.length} regio belum lengkap)` });
    }

    const uncompletedPasif = data.gerak_pasif.filter((r) => !r.rom_dex || !r.nyeri_dex || !r.endfeel_dex || !r.rom_sin || !r.nyeri_sin || !r.endfeel_sin);
    if (uncompletedPasif.length > 0) {
      missing.push({ id: 'target_gerak_pasif', label: `1.6 b Gerak Pasif (${uncompletedPasif.length} regio belum lengkap)` });
    }

    const uncompletedIsometrik = data.gerak_isometrik.filter((r) => !r.nyeri_dex || !r.tahanan_dex || !r.nyeri_sin || !r.tahanan_sin);
    if (uncompletedIsometrik.length > 0) {
      missing.push({ id: 'target_gerak_isometrik', label: `1.6 c Gerak Isometrik (${uncompletedIsometrik.length} regio belum lengkap)` });
    }

    const isComplete = missing.length === 0;
    const hasAny = data.gerak_aktif.some((r) => r.rom_dex || r.nyeri_dex) ||
                   data.gerak_pasif.some((r) => r.rom_dex || r.endfeel_dex) ||
                   data.gerak_isometrik.some((r) => r.tahanan_dex);

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (hasAny || attemptedStep2) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.gerak_aktif, data.gerak_pasif, data.gerak_isometrik, attemptedStep2]);

  // 5. Nyeri NRS 1.9.a
  const nrsItems = useMemo(() => {
    const missing = [];
    ['diam', 'tekan', 'gerak'].forEach((k) => {
      if (data.pain_nrs[k].dex_val === '') missing.push({ id: `target_nrs_${k}`, label: `1.9 a Nyeri ${k} Dextra` });
      if (data.pain_nrs[k].sin_val === '') missing.push({ id: `target_nrs_${k}`, label: `1.9 a Nyeri ${k} Sinistra` });
    });

    const isComplete = missing.length === 0;
    const hasAny = ['diam', 'tekan', 'gerak'].some((k) => data.pain_nrs[k].dex_val !== '' || data.pain_nrs[k].sin_val !== '');

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (hasAny || attemptedStep3) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.pain_nrs, attemptedStep3]);

  // 6. MMT 1.9.b
  const mmtItems = useMemo(() => {
    const missing = [];
    const uncompletedMmt = data.mmt_rows.filter((r) => r.dex_skor === '' || r.sin_skor === '');
    if (uncompletedMmt.length > 0) {
      missing.push({ id: 'target_mmt_table', label: `1.9 b MMT (${uncompletedMmt.length} gerakan belum dinilai)` });
    }

    const isComplete = missing.length === 0;
    const hasAny = data.mmt_rows.some((r) => r.dex_skor !== '' || r.sin_skor !== '');

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (hasAny || attemptedStep3) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.mmt_rows, attemptedStep3]);

  // 7. LGS 1.9.c
  const lgsItems = useMemo(() => {
    const missing = [];
    regioConfig.lgsPlanes.forEach((plane) => {
      if (!data.lgs_data.dextra[plane.key]?.trim()) {
        missing.push({ id: 'target_lgs_table', label: `1.9 c LGS Dextra (${plane.label})` });
      }
      if (!data.lgs_data.sinistra[plane.key]?.trim()) {
        missing.push({ id: 'target_lgs_table', label: `1.9 c LGS Sinistra (${plane.label})` });
      }
    });

    const isComplete = missing.length === 0;
    const hasAny = regioConfig.lgsPlanes.some(
      (plane) => data.lgs_data.dextra[plane.key]?.trim() || data.lgs_data.sinistra[plane.key]?.trim()
    );

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (hasAny || attemptedStep3) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.lgs_data, regioConfig.lgsPlanes, attemptedStep3]);

  // 8. Special Tests (Step 4)
  const specialTestsItems = useMemo(() => {
    const missing = [];
    if (data.special_tests.length === 0) {
      missing.push({ id: 'target_special_tests', label: 'Special Tests (Pilih minimal 1 pemeriksaan spesifik)' });
    } else {
      data.special_tests.forEach((t) => {
        if (!t.result) missing.push({ id: 'target_special_tests', label: `Special Test: ${t.name}` });
      });
    }

    const isComplete = missing.length === 0;
    const hasAny = data.special_tests.length > 0 || data.special_tests.some((t) => Boolean(t.result));

    let status = 'empty';
    if (isComplete) {
      status = 'complete';
    } else if (hasAny || attemptedStep4) {
      status = 'partial';
    }

    return { isComplete, missing, status };
  }, [data.special_tests, attemptedStep4]);

  // Smart Navigation & Highlight Animasi
  const scrollToTargetElement = (elementId, targetStep) => {
    setCurrentWorkflowStep(targetStep);
    setMissingModal(null);
    setShowCheckFormModal(false);

    setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-blue-500', 'bg-blue-50/90', 'animate-pulse');
        const inputChild = el.querySelector('input, textarea, select');
        if (inputChild) inputChild.focus();
        setTimeout(() => {
          el.classList.remove('ring-4', 'ring-blue-500', 'bg-blue-50/90', 'animate-pulse');
        }, 2500);
      }
    }, 200);
  };

  const markStep1Errors = () => {
    const fields = ['patient_id', 'keluhan_utama', 'riwayat_penyakit_sekarang', 'riwayat_penyakit_dahulu', 'riwayat_penyakit_penyerta', 'riwayat_pribadi_keluarga'];
    const nextTouched = {};
    const nextErrors = {};
    fields.forEach((f) => {
      nextTouched[f] = true;
      nextErrors[f] = validateSingle(f, data[f]);
    });
    setTouched((p) => ({ ...p, ...nextTouched }));
    setClientErrors((p) => ({ ...p, ...nextErrors }));
  };

  const markStep2Errors = () => {
    const nextTouched = {
      vital_td: true, vital_hr: true, vital_rr: true, vital_temp: true, vital_tb: true, vital_bb: true,
      inspeksi_statis: true, inspeksi_dinamis: true, palpasi: true, perkusi: true,
    };
    const nextErrors = {
      vital_td: validateSingle('vital_td', data.vital_sign.td),
      vital_hr: validateSingle('vital_hr', data.vital_sign.hr),
      vital_rr: validateSingle('vital_rr', data.vital_sign.rr),
      vital_temp: validateSingle('vital_temp', data.vital_sign.temp),
      vital_tb: validateSingle('vital_tb', data.vital_sign.tb),
      vital_bb: validateSingle('vital_bb', data.vital_sign.bb),
      inspeksi_statis: validateSingle('inspeksi_statis', data.inspeksi_statis),
      inspeksi_dinamis: validateSingle('inspeksi_dinamis', data.inspeksi_dinamis),
      palpasi: validateSingle('palpasi', data.palpasi),
      perkusi: validateSingle('perkusi', data.perkusi),
    };
    setTouched((p) => ({ ...p, ...nextTouched }));
    setClientErrors((p) => ({ ...p, ...nextErrors }));
  };

  // Guard Validasi Navigasi Tab (4 Tahap Berurutan)
  const handleTabClick = (targetStep) => {
    if (targetStep === 1) {
      setCurrentWorkflowStep(1);
      return;
    }
    if (targetStep === 2) {
      setAttemptedStep1(true);
      markStep1Errors();
      if (!subjektifItems.isComplete || !data.patient_id) {
        setMissingModal({
          title: 'Lengkapi Data Subjektif Terlebih Dahulu',
          stepId: 1,
          items: !data.patient_id
            ? [{ id: 'target_patient_id', label: 'Pasien Terdaftar' }, ...subjektifItems.missing]
            : subjektifItems.missing,
        });
        return;
      }
      setCurrentWorkflowStep(2);
      return;
    }
    if (targetStep === 3 || targetStep === 4) {
      setAttemptedStep1(true);
      setAttemptedStep2(true);
      markStep1Errors();
      markStep2Errors();
      if (!subjektifItems.isComplete || !data.patient_id) {
        setCurrentWorkflowStep(1);
        setMissingModal({
          title: 'Lengkapi Data Subjektif Terlebih Dahulu',
          stepId: 1,
          items: !data.patient_id
            ? [{ id: 'target_patient_id', label: 'Pasien Terdaftar' }, ...subjektifItems.missing]
            : subjektifItems.missing,
        });
        return;
      }
      const combinedStep2 = [...vitalItems.missing, ...fisikItems.missing, ...gerakItems.missing];
      if (combinedStep2.length > 0) {
        setCurrentWorkflowStep(2);
        setMissingModal({
          title: 'Lengkapi Data Objektif & Gerakan Dasar 1.6',
          stepId: 2,
          items: combinedStep2,
        });
        return;
      }
      if (targetStep === 3) {
        setCurrentWorkflowStep(3);
        return;
      }

      setAttemptedStep3(true);
      const combinedStep3 = [...nrsItems.missing, ...mmtItems.missing, ...lgsItems.missing];
      if (combinedStep3.length > 0) {
        setCurrentWorkflowStep(3);
        setMissingModal({
          title: 'Lengkapi Pengukuran NRS, MMT & LGS Sebelum Special Tests',
          stepId: 3,
          items: combinedStep3,
        });
        return;
      }
      setCurrentWorkflowStep(4);
    }
  };

  const handleProceedStep2 = () => handleTabClick(2);
  const handleProceedStep3 = () => handleTabClick(3);
  const handleProceedStep4 = () => handleTabClick(4);

  // Kompilasi Seluruh Audit Formulir (Check Form)
  const allAudits = useMemo(() => {
    return [
      { step: 1, title: 'I. Data Subjektif', missing: subjektifItems.missing },
      { step: 2, title: 'II. 1.1 Tanda-Tanda Vital', missing: vitalItems.missing },
      { step: 2, title: 'II. 1.2-1.4 Pemeriksaan Fisik', missing: fisikItems.missing },
      { step: 2, title: 'II. 1.6 Gerakan Dasar (a, b, c)', missing: gerakItems.missing },
      { step: 3, title: 'III. 1.9.a Nyeri NRS', missing: nrsItems.missing },
      { step: 3, title: 'III. 1.9.b MMT Motorik', missing: mmtItems.missing },
      { step: 3, title: 'III. 1.9.c LGS / ROM Sendi', missing: lgsItems.missing },
      { step: 4, title: 'IV. Special Tests', missing: specialTestsItems.missing },
    ];
  }, [subjektifItems, vitalItems, fisikItems, gerakItems, nrsItems, mmtItems, lgsItems, specialTestsItems]);

  const totalMissingCount = useMemo(() => {
    return allAudits.reduce((acc, curr) => acc + curr.missing.length, 0);
  }, [allAudits]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setAttemptedStep1(true);
    setAttemptedStep2(true);
    setAttemptedStep3(true);
    setAttemptedStep4(true);

    if (totalMissingCount > 0) {
      setShowCheckFormModal(true);
      return;
    }

    post('/physio-kit/assessment', {
      onSuccess: () => {
        localStorage.removeItem(storageKey);
      },
    });
  };

  return (
    <AppLayout title={`Assessment - ${area.toUpperCase()}`}>
      <div className="mb-5 border-b border-slate-200 pb-4">
        <Link href="/patients" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Direktori Pasien</span>
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Asesmen Status Klinik Fisioterapi</h1>
      </div>

      {/* Navigasi Horizontal Berurutan */}
      <div className="mb-6 grid grid-cols-2 sm:flex border border-slate-200 bg-white rounded-md overflow-hidden">
        {WORKFLOW_STEPS.map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => handleTabClick(step.id)}
            className={`py-3 px-3 sm:flex-1 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-2 border-b sm:border-b-0 border-r border-slate-200 last:border-r-0 transition-colors ${
              currentWorkflowStep === step.id
                ? 'bg-blue-600 text-white'
                : currentWorkflowStep > step.id
                ? 'bg-blue-50 text-blue-800'
                : 'bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span
              className={`h-5 w-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold ${
                currentWorkflowStep === step.id ? 'bg-white text-blue-600' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {step.id}
            </span>
            <span className="truncate">{step.title}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-5xl mx-auto pb-16">
        
        {/* ========================================================================= */}
        {/* TAHAP 1: DATA SUBJEKTIF                                                   */}
        {/* ========================================================================= */}
        {currentWorkflowStep === 1 && (
          <div>
            <div id="target_patient_id" className="border border-slate-200 bg-white p-5 rounded-md mb-4">
              <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider mb-3 border-b border-slate-200 pb-2">
                Identitas Kasus
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SearchableSelect
                  label="Pasien Terdaftar"
                  required
                  options={patientOptions}
                  value={data.patient_id ? String(data.patient_id) : ''}
                  onChange={(val) => handleRequiredFieldChange('patient_id', val)}
                  onBlur={() => handleRequiredFieldBlur('patient_id')}
                  placeholder="Ketik nama atau No. RM pasien..."
                  error={errFor('patient_id')}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Regio Pemeriksaan</label>
                  <input
                    type="text"
                    value={data.selected_regio}
                    disabled
                    className="w-full h-10 border border-slate-200 bg-slate-100 rounded-md px-3 text-xs sm:text-sm font-mono uppercase text-slate-600"
                  />
                </div>
              </div>
            </div>

            <div className="relative">
              <AccordionSection
                number="A"
                title="Data Subjektif"
                defaultOpen={true}
                status={subjektifItems.status}
              >
                <div className="space-y-4">
                  {attemptedStep1 && !subjektifItems.isComplete && (
                    <button
                      type="button"
                      onClick={() => setMissingModal({
                        title: 'Data Subjektif Belum Lengkap',
                        stepId: 1,
                        items: subjektifItems.missing,
                      })}
                      className="w-full cursor-pointer bg-rose-50 border border-rose-200 text-rose-800 p-2.5 rounded-md flex items-center justify-between text-xs hover:bg-rose-100 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle size={15} className="text-rose-600 shrink-0" aria-hidden="true" />
                        <span>Ada {subjektifItems.missing.length} poin subjektif yang belum terisi.</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold underline text-[11px] shrink-0">
                        <span>Lihat</span>
                        <ArrowRight size={12} aria-hidden="true" />
                      </span>
                    </button>
                  )}

                  <div id="target_keluhan_utama">
                    <FormInput
                      label="1. Keluhan Utama"
                      name="keluhan_utama"
                      value={data.keluhan_utama}
                      onChange={(e) => handleRequiredFieldChange('keluhan_utama', e.target.value)}
                      onBlur={() => handleRequiredFieldBlur('keluhan_utama')}
                      placeholder="Lokasi keluhan dan sensasi nyeri yang dirasakan..."
                      required
                      error={errFor('keluhan_utama')}
                    />
                  </div>

                  <div id="target_riwayat_sekarang">
                    <FormInput
                      label="2. Riwayat Penyakit Sekarang (RPS)"
                      name="riwayat_penyakit_sekarang"
                      value={data.riwayat_penyakit_sekarang}
                      onChange={(e) => handleRequiredFieldChange('riwayat_penyakit_sekarang', e.target.value)}
                      onBlur={() => handleRequiredFieldBlur('riwayat_penyakit_sekarang')}
                      required
                      placeholder="Onset waktu, kronologi, pemicu keluhan..."
                      error={errFor('riwayat_penyakit_sekarang')}
                    />
                  </div>

                  {/* 3 - 5 RIWAYAT PENYAKIT */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-3">
                    <MedicalHistoryField
                      id="target_riwayat_dahulu"
                      label="3. Riwayat Penyakit Dahulu"
                      value={data.riwayat_penyakit_dahulu}
                      onChange={(val) => handleRequiredFieldChange('riwayat_penyakit_dahulu', val)}
                      onBlur={() => handleRequiredFieldBlur('riwayat_penyakit_dahulu')}
                      error={errFor('riwayat_penyakit_dahulu')}
                      presets={PRESET_RPD}
                      placeholder="Tuliskan riwayat trauma / operasi..."
                      required
                    />
                    <MedicalHistoryField
                      id="target_riwayat_penyerta"
                      label="4. Riwayat Penyakit Penyerta"
                      value={data.riwayat_penyakit_penyerta}
                      onChange={(val) => handleRequiredFieldChange('riwayat_penyakit_penyerta', val)}
                      onBlur={() => handleRequiredFieldBlur('riwayat_penyakit_penyerta')}
                      error={errFor('riwayat_penyakit_penyerta')}
                      presets={PRESET_PENYERTA}
                      placeholder="Tuliskan penyakit penyerta lainnya..."
                      required
                    />
                    <MedicalHistoryField
                      id="target_riwayat_pribadi"
                      label="5. Riwayat Pribadi & Keluarga"
                      value={data.riwayat_pribadi_keluarga}
                      onChange={(val) => handleRequiredFieldChange('riwayat_pribadi_keluarga', val)}
                      onBlur={() => handleRequiredFieldBlur('riwayat_pribadi_keluarga')}
                      error={errFor('riwayat_pribadi_keluarga')}
                      presets={PRESET_PRIBADI_KELUARGA}
                      placeholder="Aktivitas kerja, hobi, atau riwayat keluarga..."
                      required
                    />
                  </div>

                  {/* 6. ANAMNESIS SISTEM */}
                  <div id="target_anamnesis_sistem" className="border border-slate-200 rounded-xs overflow-hidden mt-4">
                    <div className="bg-slate-800 text-white px-4 py-2 flex items-center justify-between text-xs font-bold uppercase">
                      <span>6. Anamnesis Sistem Organ Tubuh <span className="text-red-400">*</span></span>
                      <span className="text-[10px] text-slate-300 font-normal">Wajib terisi minimal 1 sistem organ</span>
                    </div>
                    <table className="min-w-full divide-y divide-slate-200 text-xs">
                      <thead className="bg-slate-100 font-bold uppercase text-slate-700">
                        <tr>
                          <th className="px-4 py-2 text-left w-1/3">Sistem</th>
                          <th className="px-4 py-2 text-left">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {[
                          { key: 'kepala_leher', label: 'Kepala dan Leher' },
                          { key: 'kardiovaskuler', label: 'Kardiovaskuler' },
                          { key: 'respirasi', label: 'Respirasi' },
                          { key: 'gastrointestinalis', label: 'Gastrointestinalis' },
                          { key: 'urogenital', label: 'Urogenital' },
                          { key: 'muskuloskeletal', label: 'Muskuloskeletal' },
                          { key: 'nervorum', label: 'Nervorum' },
                        ].map((item, idx) => (
                          <tr key={item.key} className={idx % 2 === 0 ? 'bg-slate-50/60' : 'bg-white'}>
                            <td className="px-4 py-2 font-semibold text-slate-800">{item.label}</td>
                            <td className="px-4 py-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={data.anamnesis_sistem[item.key]}
                                  onChange={(e) =>
                                    setData('anamnesis_sistem', {
                                      ...data.anamnesis_sistem,
                                      [item.key]: e.target.value,
                                    })
                                  }
                                  placeholder="Ketik keluhan atau klik opsi normal..."
                                  className="flex-1 border border-slate-300 rounded-xs px-2.5 py-1 text-xs focus:border-cyan-600 outline-none bg-white"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setData('anamnesis_sistem', {
                                      ...data.anamnesis_sistem,
                                      [item.key]: 'Tidak dikeluhkan, dalam batas normal',
                                    })
                                  }
                                  className="px-2 py-1 text-[10px] font-semibold bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border border-cyan-200 rounded-xs whitespace-nowrap transition-colors"
                                >
                                  Normal
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* TANDA & GEJALA KUNCI TERSTRUKTUR (OPSIONAL) */}
                  {regioConfig.clinicalCues?.length > 0 && (
                    <div className="border border-cyan-200 bg-cyan-50/40 rounded-md p-3.5 mt-4 space-y-2">
                      <h4 className="text-[11px] font-bold uppercase text-cyan-950">
                        Tanda &amp; Gejala Kunci {regioConfig.label} (Opsional)
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {regioConfig.clinicalCues.map((cue) => {
                          const checked = clinicalCues.includes(cue.id);
                          return (
                            <label
                              key={cue.id}
                              className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xs border text-xs cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-cyan-600 text-white border-cyan-600 font-semibold'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleClinicalCue(cue.id)}
                                className="sr-only"
                              />
                              <span
                                className={`h-3.5 w-3.5 rounded-xs flex items-center justify-center border text-[10px] ${
                                  checked ? 'bg-white text-cyan-700 border-white' : 'border-slate-300 bg-white'
                                }`}
                              >
                                {checked && <Check size={10} strokeWidth={3} />}
                              </span>
                              <span>{cue.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </AccordionSection>
            </div>

            <div className="flex justify-end pt-3">
              <Button type="button" variant="primary" onClick={handleProceedStep2}>
                <span>Lanjut ke Data Objektif</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 2: DATA OBJEKTIF (TTV, FISIK, GERAKAN DASAR 1.6)                     */}
        {/* ========================================================================= */}
        {currentWorkflowStep === 2 && (
          <div>
            {/* SEKSI 1.1: TANDA-TANDA VITAL */}
            <div className="relative mb-4">
              <AccordionSection 
                number="1.1" 
                title="TANDA-TANDA VITAL" 
                defaultOpen={true} 
                status={vitalItems.status}
              >
                <div className="space-y-3">
                  {attemptedStep2 && !vitalItems.isComplete && (
                    <button
                      type="button"
                      onClick={() => setMissingModal({
                        title: 'Tanda-Tanda Vital Belum Lengkap (1.1)',
                        stepId: 2,
                        items: vitalItems.missing,
                      })}
                      className="w-full cursor-pointer bg-rose-50 border border-rose-200 text-rose-800 p-2.5 rounded-md flex items-center justify-between text-xs hover:bg-rose-100 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <AlertCircle size={15} className="text-rose-600 shrink-0" aria-hidden="true" />
                        <span>Ada {vitalItems.missing.length} parameter tanda vital yang belum terisi.</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold underline text-[11px] shrink-0">
                        <span>Lihat</span>
                        <ArrowRight size={12} aria-hidden="true" />
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    <div id="target_vital_td">
                      <FormInput
                        label="Tekanan Darah"
                        required
                        value={data.vital_sign.td}
                        onChange={handleBloodPressureChange}
                        onBlur={() => handleRequiredFieldBlur('vital_td', data.vital_sign.td)}
                        error={errFor('vital_td')}
                        placeholder="120/80"
                        suffix="mmHg"
                      />
                    </div>

                    <div id="target_vital_hr">
                      <FormInput
                        label="Denyut Nadi"
                        type="number"
                        min={0}
                        max={220}
                        required
                        value={data.vital_sign.hr}
                        onChange={handleHeartRateChange}
                        onBlur={() => handleRequiredFieldBlur('vital_hr', data.vital_sign.hr)}
                        error={errFor('vital_hr')}
                        placeholder="75"
                        suffix="bpm"
                      />
                    </div>

                    <div id="target_vital_rr">
                      <FormInput
                        label="Pernapasan"
                        type="number"
                        min={0}
                        max={80}
                        required
                        value={data.vital_sign.rr}
                        onChange={handleRespiratoryRateChange}
                        onBlur={() => handleRequiredFieldBlur('vital_rr', data.vital_sign.rr)}
                        error={errFor('vital_rr')}
                        placeholder="18"
                        suffix="/mnt"
                      />
                    </div>

                    <div id="target_vital_temp">
                      <FormInput
                        label="Temperatur"
                        type="number"
                        step="0.1"
                        min={0}
                        max={43}
                        required
                        value={data.vital_sign.temp}
                        onChange={handleTemperatureChange}
                        onBlur={() => handleRequiredFieldBlur('vital_temp', data.vital_sign.temp)}
                        error={errFor('vital_temp')}
                        placeholder="36.5"
                        suffix="°C"
                      />
                    </div>

                    <div id="target_vital_tb">
                      <FormInput
                        label="Tinggi Badan"
                        type="number"
                        min={0}
                        max={250}
                        required
                        value={data.vital_sign.tb}
                        onChange={handleHeightChange}
                        onBlur={() => handleRequiredFieldBlur('vital_tb', data.vital_sign.tb)}
                        error={errFor('vital_tb')}
                        placeholder="165"
                        suffix="cm"
                      />
                    </div>

                    <div id="target_vital_bb">
                      <FormInput
                        label="Berat Badan"
                        type="number"
                        min={0}
                        max={250}
                        required
                        value={data.vital_sign.bb}
                        onChange={handleWeightChange}
                        onBlur={() => handleRequiredFieldBlur('vital_bb', data.vital_sign.bb)}
                        error={errFor('vital_bb')}
                        placeholder="60"
                        suffix="kg"
                      />
                    </div>
                  </div>
                </div>
              </AccordionSection>
            </div>

            {/* SEKSI 1.2 - 1.4: PEMERIKSAAN FISIK */}
            <div className="relative mb-4">
              <AccordionSection 
                number="1.2 - 1.4" 
                title="Inspeksi, Palpasi & Perkusi" 
                defaultOpen={true} 
                status={fisikItems.status}
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div id="target_inspeksi_statis">
                      <FormInput
                        label="1.2. Inspeksi Statis"
                        required
                        value={data.inspeksi_statis}
                        onChange={(e) => handleRequiredFieldChange('inspeksi_statis', e.target.value)}
                        onBlur={() => handleRequiredFieldBlur('inspeksi_statis')}
                        error={errFor('inspeksi_statis')}
                        placeholder="Posture, deformitas, pembengkakan saat rileks..."
                      />
                    </div>
                    <div id="target_inspeksi_dinamis">
                      <FormInput
                        label="1.2. Inspeksi Dinamis"
                        required
                        value={data.inspeksi_dinamis}
                        onChange={(e) => handleRequiredFieldChange('inspeksi_dinamis', e.target.value)}
                        onBlur={() => handleRequiredFieldBlur('inspeksi_dinamis')}
                        error={errFor('inspeksi_dinamis')}
                        placeholder="Gait, pola jalan, koordinasi gerak..."
                      />
                    </div>
                    <div id="target_palpasi">
                      <FormInput
                        label="1.3. Palpasi"
                        required
                        value={data.palpasi}
                        onChange={(e) => handleRequiredFieldChange('palpasi', e.target.value)}
                        onBlur={() => handleRequiredFieldBlur('palpasi')}
                        error={errFor('palpasi')}
                        placeholder="Nyeri tekan, spasme, suhu lokal, tonus..."
                      />
                    </div>
                    <div id="target_perkusi">
                      <FormInput
                        label="1.4. Perkusi"
                        required
                        value={data.perkusi}
                        onChange={(e) => handleRequiredFieldChange('perkusi', e.target.value)}
                        onBlur={() => handleRequiredFieldBlur('perkusi')}
                        error={errFor('perkusi')}
                        placeholder="Refleks fisiologis (Biceps, Triceps, Patella, Achilles)..."
                      />
                    </div>
                  </div>
                </div>
              </AccordionSection>
            </div>

            {/* SEKSI 1.6 GERAKAN DASAR */}
            <div className="relative mb-4">
              <AccordionSection 
                number="1.6" 
                title="GERAKAN DASAR & INTEGRITAS SENDI" 
                defaultOpen={true} 
                status={gerakItems.status}
              >
                <div className="space-y-4">
                  
                  {/* a. Gerak Aktif */}
                  <div id="target_gerak_aktif" className="mb-6">
                    <h4 className="text-xs font-bold uppercase text-slate-800 mb-2 border-b border-slate-200 pb-1 flex items-center justify-between">
                      <span>a. Gerak Aktif <span className="text-red-500 font-bold">*</span></span>
                      <span className="text-[11px] font-normal text-slate-500">Pilih status ROM dan respon nyeri</span>
                    </h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xs">
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        <thead className="bg-slate-800 text-white font-bold uppercase">
                          <tr>
                            <th rowSpan="2" className="px-3 py-2 text-left w-1/3 border-r">Regio: Gerakan</th>
                            <th colSpan="2" className="px-3 py-1 text-center border-r bg-blue-700">Dextra</th>
                            <th colSpan="2" className="px-3 py-1 text-center bg-cyan-700">Sinistra</th>
                          </tr>
                          <tr className="border-t border-slate-700">
                            <th className="px-2 py-1 text-center">ROM</th>
                            <th className="px-2 py-1 text-center border-r">Nyeri</th>
                            <th className="px-2 py-1 text-center">ROM</th>
                            <th className="px-2 py-1 text-center">Nyeri</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {data.gerak_aktif.map((row, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="px-3 py-1.5 font-medium border-r text-slate-800">{row.gerakan}</td>
                              <td className="px-2 py-1">
                                <select
                                  value={row.rom_dex}
                                  onChange={(e) => {
                                    const list = [...data.gerak_aktif];
                                    list[i].rom_dex = e.target.value;
                                    setData('gerak_aktif', list);
                                  }}
                                  className="w-full border border-slate-300 rounded-xs py-1 px-1.5 text-xs bg-white outline-none focus:border-blue-600"
                                >
                                  <option value="">- ROM -</option>
                                  <option value="Full">Full</option>
                                  <option value="Terbatas">Terbatas</option>
                                  <option value="Hipermobilitas">Hipermobilitas</option>
                                </select>
                              </td>
                              <td className="px-2 py-1 border-r text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_aktif];
                                        list[i].nyeri_dex = sym;
                                        setData('gerak_aktif', list);
                                      }}
                                      className={`px-2 py-0.5 text-xs font-bold rounded-xs border ${
                                        row.nyeri_dex === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                      }`}
                                    >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-1">
                                <select
                                  value={row.rom_sin}
                                  onChange={(e) => {
                                    const list = [...data.gerak_aktif];
                                    list[i].rom_sin = e.target.value;
                                    setData('gerak_aktif', list);
                                  }}
                                  className="w-full border border-slate-300 rounded-xs py-1 px-1.5 text-xs bg-white outline-none focus:border-blue-600"
                                >
                                  <option value="">- ROM -</option>
                                  <option value="Full">Full</option>
                                  <option value="Terbatas">Terbatas</option>
                                  <option value="Hipermobilitas">Hipermobilitas</option>
                                </select>
                              </td>
                              <td className="px-2 py-1 text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_aktif];
                                        list[i].nyeri_sin = sym;
                                        setData('gerak_aktif', list);
                                      }}
                                      className={`px-2 py-0.5 text-xs font-bold rounded-xs border ${
                                        row.nyeri_sin === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                      }`}
                                    >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* b. Gerak Pasif */}
                  <div id="target_gerak_pasif" className="mb-6">
                    <h4 className="text-xs font-bold uppercase text-slate-800 mb-2 border-b border-slate-200 pb-1">
                      b. Gerak Pasif & End-Feel <span className="text-red-500 font-bold">*</span>
                    </h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xs">
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        <thead className="bg-slate-800 text-white font-bold uppercase">
                          <tr>
                            <th rowSpan="2" className="px-3 py-2 text-left w-1/4 border-r">Regio: Gerakan</th>
                            <th colSpan="3" className="px-3 py-1 text-center border-r bg-blue-700">Dextra</th>
                            <th colSpan="3" className="px-3 py-1 text-center bg-cyan-700">Sinistra</th>
                          </tr>
                          <tr className="border-t border-slate-700">
                            <th className="px-2 py-1 text-center">ROM</th>
                            <th className="px-2 py-1 text-center">Nyeri</th>
                            <th className="px-2 py-1 text-center border-r">End Feel</th>
                            <th className="px-2 py-1 text-center">ROM</th>
                            <th className="px-2 py-1 text-center">Nyeri</th>
                            <th className="px-2 py-1 text-center">End Feel</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {data.gerak_pasif.map((row, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="px-3 py-1.5 font-medium border-r text-slate-800">{row.gerakan}</td>
                              <td className="px-2 py-1">
                                <select
                                  value={row.rom_dex}
                                  onChange={(e) => {
                                    const list = [...data.gerak_pasif];
                                    list[i].rom_dex = e.target.value;
                                    setData('gerak_pasif', list);
                                  }}
                                  className="w-full border border-slate-300 rounded-xs py-1 px-1 text-xs bg-white outline-none focus:border-blue-600"
                                >
                                  <option value="">- ROM -</option>
                                  <option value="Full">Full</option>
                                  <option value="Terbatas">Terbatas</option>
                                </select>
                              </td>
                              <td className="px-2 py-1 text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_pasif];
                                        list[i].nyeri_dex = sym;
                                        setData('gerak_pasif', list);
                                      }}
                                      className={`px-1.5 py-0.5 text-xs font-bold rounded-xs border ${
                                        row.nyeri_dex === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300'
                                      }`}
                                    >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-1 border-r">
                                <SearchableSelect
                                  compact
                                  options={END_FEEL_OPTIONS}
                                  value={row.endfeel_dex}
                                  onChange={(val) => {
                                    const list = [...data.gerak_pasif];
                                    list[i].endfeel_dex = val;
                                    setData('gerak_pasif', list);
                                  }}
                                  placeholder="- End Feel -"
                                />
                              </td>
                              <td className="px-2 py-1">
                                <select
                                  value={row.rom_sin}
                                  onChange={(e) => {
                                    const list = [...data.gerak_pasif];
                                    list[i].rom_sin = e.target.value;
                                    setData('gerak_pasif', list);
                                  }}
                                  className="w-full border border-slate-300 rounded py-1 px-1 text-xs bg-white outline-none focus:border-blue-600"
                                >
                                  <option value="">- ROM -</option>
                                  <option value="Full">Full</option>
                                  <option value="Terbatas">Terbatas</option>
                                </select>
                              </td>
                              <td className="px-2 py-1 text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_pasif];
                                        list[i].nyeri_sin = sym;
                                        setData('gerak_pasif', list);
                                      }}
                                      className={`px-1.5 py-0.5 text-xs font-bold rounded border ${
                                        row.nyeri_sin === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300'
                                      }`}
                                >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-1">
                                <SearchableSelect
                                  compact
                                  options={END_FEEL_OPTIONS}
                                  value={row.endfeel_sin}
                                  onChange={(val) => {
                                    const list = [...data.gerak_pasif];
                                    list[i].endfeel_sin = val;
                                    setData('gerak_pasif', list);
                                  }}
                                  placeholder="- End Feel -"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* c. Gerak Isometrik */}
                  <div id="target_gerak_isometrik">
                    <h4 className="text-xs font-bold uppercase text-slate-800 mb-2 border-b border-slate-200 pb-1">
                      c. Gerak Isometrik Melawan Tahanan <span className="text-red-500 font-bold">*</span>
                    </h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xs">
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        <thead className="bg-slate-800 text-white font-bold uppercase">
                          <tr>
                            <th rowSpan="2" className="px-3 py-2 text-left w-1/3 border-r">Regio: Gerakan</th>
                            <th colSpan="2" className="px-3 py-1 text-center border-r bg-blue-700">Dextra</th>
                            <th colSpan="2" className="px-3 py-1 text-center bg-cyan-700">Sinistra</th>
                          </tr>
                          <tr className="border-t border-slate-700">
                            <th className="px-2 py-1 text-center">Nyeri</th>
                            <th className="px-2 py-1 text-center border-r">Tahanan</th>
                            <th className="px-2 py-1 text-center">Nyeri</th>
                            <th className="px-2 py-1 text-center">Tahanan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {data.gerak_isometrik.map((row, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="px-3 py-1.5 font-medium border-r text-slate-800">{row.gerakan}</td>
                              <td className="px-2 py-1 text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_isometrik];
                                        list[i].nyeri_dex = sym;
                                        setData('gerak_isometrik', list);
                                      }}
                                      className={`px-2 py-0.5 text-xs font-bold rounded-xs border ${
                                        row.nyeri_dex === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300'
                                      }`}
                                    >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-1 border-r">
                                <input
                                  type="text"
                                  value={row.tahanan_dex}
                                  onChange={(e) => {
                                    const list = [...data.gerak_isometrik];
                                    list[i].tahanan_dex = e.target.value;
                                    setData('gerak_isometrik', list);
                                  }}
                                  placeholder="Mampu / Tidak"
                                  className="w-full border border-slate-300 rounded-xs py-1 px-2 text-xs outline-none focus:border-cyan-600 bg-white"
                                />
                              </td>
                              <td className="px-2 py-1 text-center">
                                <div className="flex justify-center gap-1">
                                  {['+', '-'].map((sym) => (
                                    <button
                                      key={sym}
                                      type="button"
                                      onClick={() => {
                                        const list = [...data.gerak_isometrik];
                                        list[i].nyeri_sin = sym;
                                        setData('gerak_isometrik', list);
                                      }}
                                      className={`px-2 py-0.5 text-xs font-bold rounded-xs border ${
                                        row.nyeri_sin === sym
                                          ? sym === '+' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700'
                                          : 'bg-white text-slate-600 border-slate-300'
                                      }`}
                                    >
                                      {sym}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td className="px-2 py-1">
                                <input
                                  type="text"
                                  value={row.tahanan_sin}
                                  onChange={(e) => {
                                    const list = [...data.gerak_isometrik];
                                    list[i].tahanan_sin = e.target.value;
                                    setData('gerak_isometrik', list);
                                  }}
                                  placeholder="Mampu / Tidak"
                                  className="w-full border border-slate-300 rounded-xs py-1 px-2 text-xs outline-none focus:border-cyan-600 bg-white"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </AccordionSection>
            </div>

            <div className="flex justify-between pt-3">
              <Button type="button" variant="outline" onClick={() => setCurrentWorkflowStep(1)}>
                <ArrowLeft size={14} /> Kembali ke Subjektif
              </Button>
              <Button type="button" variant="primary" onClick={handleProceedStep3}>
                Lanjut ke Pengukuran & Uji Klinis <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 3: PENGUKURAN (NRS, MMT, LGS, SENSIBILITAS)                          */}
        {/* ========================================================================= */}
        {currentWorkflowStep === 3 && (
          <div>
            <AccordionSection number="1.9.a" title="Pemeriksaan Nyeri (NRS)" defaultOpen={true} status={nrsItems.status}>
              <div className="overflow-x-auto border border-slate-200 rounded-xs">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-800 text-white font-bold uppercase">
                    <tr>
                      <th rowSpan="2" className="px-4 py-2 text-left border-r w-1/4">NRS Nyeri</th>
                      <th colSpan="2" className="px-4 py-1 text-center border-r bg-blue-700">Dextra</th>
                      <th colSpan="2" className="px-4 py-1 text-center bg-cyan-700">Sinistra</th>
                    </tr>
                    <tr className="border-t border-slate-700">
                      <th className="px-2 py-1 text-center">Nilai (0 - 10)</th>
                      <th className="px-2 py-1 text-center border-r">Keterangan</th>
                      <th className="px-2 py-1 text-center">Nilai (0 - 10)</th>
                      <th className="px-2 py-1 text-center">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {[
                      { key: 'diam', label: 'Diam' },
                      { key: 'tekan', label: 'Tekan' },
                      { key: 'gerak', label: 'Gerak' },
                    ].map((row) => {
                      const hasDexKet = Boolean(data.pain_nrs[row.key].dex_ket?.trim());
                      const hasSinKet = Boolean(data.pain_nrs[row.key].sin_ket?.trim());

                      return (
                        <tr key={row.key} id={`target_nrs_${row.key}`} className="hover:bg-slate-50 transition-all">
                          <td className="px-4 py-2 font-bold text-slate-800 border-r">{row.label}</td>
                          <td className="px-2 py-1 text-center">
                            <input
                              type="number"
                              min="0"
                              max="10"
                              value={data.pain_nrs[row.key].dex_val}
                              onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                              onChange={(e) => {
                                let val = e.target.value === '' ? '' : Math.min(10, Math.max(0, parseInt(e.target.value, 10) || 0));
                                setData('pain_nrs', {
                                  ...data.pain_nrs,
                                  [row.key]: { ...data.pain_nrs[row.key], dex_val: val.toString() },
                                });
                              }}
                              placeholder="0"
                              className="w-16 text-center border border-slate-300 py-1 text-xs rounded-xs font-bold outline-none focus:border-cyan-600 bg-white"
                            />
                          </td>
                          <td className="px-2 py-1 border-r text-center">
                            <button
                              type="button"
                              onClick={() => setActiveNrsModal({ key: row.key, side: 'dex', label: `${row.label} Dextra` })}
                              className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xs font-semibold border transition-colors ${
                                hasDexKet
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {hasDexKet ? <Check size={12} /> : <MessageSquare size={12} />}
                              {hasDexKet ? 'Terisi' : 'Keterangan'}
                            </button>
                          </td>
                          <td className="px-2 py-1 text-center">
                            <input
                              type="number"
                              min="0"
                              max="10"
                              value={data.pain_nrs[row.key].sin_val}
                              onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                              onChange={(e) => {
                                let val = e.target.value === '' ? '' : Math.min(10, Math.max(0, parseInt(e.target.value, 10) || 0));
                                setData('pain_nrs', {
                                  ...data.pain_nrs,
                                  [row.key]: { ...data.pain_nrs[row.key], sin_val: val.toString() },
                                });
                              }}
                              placeholder="0"
                              className="w-16 text-center border border-slate-300 py-1 text-xs rounded-xs font-bold outline-none focus:border-cyan-600 bg-white"
                            />
                          </td>
                          <td className="px-2 py-1 text-center">
                            <button
                              type="button"
                              onClick={() => setActiveNrsModal({ key: row.key, side: 'sin', label: `${row.label} Sinistra` })}
                              className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xs font-semibold border transition-colors ${
                                hasSinKet
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {hasSinKet ? <Check size={12} /> : <MessageSquare size={12} />}
                              {hasSinKet ? 'Terisi' : 'Keterangan'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </AccordionSection>

            <AccordionSection number="1.9.b" title="MMT (Manual Muscle Testing)" defaultOpen={true} status={mmtItems.status}>
              <div id="target_mmt_table" className="overflow-x-auto border border-slate-200 rounded-xs transition-all">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-800 text-white font-bold uppercase">
                    <tr>
                      <th rowSpan="2" className="px-4 py-2 text-left border-r w-1/4">Regio</th>
                      <th rowSpan="2" className="px-4 py-2 text-left border-r w-1/3">Gerakan</th>
                      <th colSpan="2" className="px-4 py-1 text-center bg-blue-700">Skor (0 - 5)</th>
                    </tr>
                    <tr className="border-t border-slate-700">
                      <th className="px-2 py-1 text-center border-r">Dextra</th>
                      <th className="px-2 py-1 text-center">Sinistra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {data.mmt_rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {idx === 0 && (
                          <td rowSpan={data.mmt_rows.length} className="px-4 py-2 font-bold uppercase text-slate-700 border-r align-top bg-slate-50/70">
                            {regioConfig.label}
                          </td>
                        )}
                        <td className="px-4 py-1.5 font-semibold text-slate-800 border-r">{row.gerakan}</td>
                        <td className="px-2 py-1 border-r text-center">
                          <input
                            type="number"
                            min="0"
                            max="5"
                            value={row.dex_skor}
                            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                            onChange={(e) => {
                              let val = e.target.value === '' ? '' : Math.min(5, Math.max(0, parseInt(e.target.value, 10) || 0));
                              const updated = [...data.mmt_rows];
                              updated[idx].dex_skor = val.toString();
                              setData('mmt_rows', updated);
                            }}
                            placeholder="-"
                            className="w-16 text-center border border-slate-300 py-1 text-xs rounded-xs font-bold outline-none focus:border-cyan-600 bg-white"
                          />
                        </td>
                        <td className="px-2 py-1 text-center">
                          <input
                            type="number"
                            min="0"
                            max="5"
                            value={row.sin_skor}
                            onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                            onChange={(e) => {
                              let val = e.target.value === '' ? '' : Math.min(5, Math.max(0, parseInt(e.target.value, 10) || 0));
                              const updated = [...data.mmt_rows];
                              updated[idx].sin_skor = val.toString();
                              setData('mmt_rows', updated);
                            }}
                            placeholder="-"
                            className="w-16 text-center border border-slate-300 py-1 text-xs rounded-xs font-bold outline-none focus:border-cyan-600 bg-white"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AccordionSection>

            {/* 1.9.c LGS DENGAN AUTO-HYPHEN SESUAI REGIO */}
            <AccordionSection number="1.9.c" title="LGS (Lingkup Gerak Sendi / ROM)" defaultOpen={true} status={lgsItems.status}>
              <div id="target_lgs_table" className="overflow-x-auto border border-slate-200 rounded-xs transition-all">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-800 text-white font-bold uppercase">
                    <tr>
                      <th className="px-4 py-2 text-left w-1/4 border-r">Regio</th>
                      <th className="px-4 py-2 text-left w-1/3 border-r">Bidang Gerak</th>
                      <th className="px-4 py-2 text-center border-r bg-blue-700">Hasil ROM (Ketik angka saja, strip otomatis)</th>
                      <th className="px-4 py-2 text-center bg-cyan-700">ROM Normal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {/* DEXTRA */}
                    {regioConfig.lgsPlanes.map((plane, idx) => (
                      <tr key={`dex-${plane.key}`} className={idx === 0 ? 'border-t' : ''}>
                        {idx === 0 && (
                          <td
                            rowSpan={regioConfig.lgsPlanes.length}
                            className="px-4 py-2 font-bold uppercase text-slate-800 border-r align-top bg-blue-50/40"
                          >
                            {regioConfig.label} Dextra
                          </td>
                        )}
                        <td className="px-4 py-2 border-r font-medium">{plane.label}</td>
                        <td className="px-3 py-1.5 border-r text-center">
                          <input
                            type="text"
                            value={data.lgs_data.dextra[plane.key]}
                            onChange={(e) => handleLgsFormatChange('dextra', plane.key, e.target.value)}
                            placeholder={plane.placeholder}
                            className="w-full text-center border border-slate-300 rounded-xs py-1 text-xs font-mono outline-none focus:border-blue-600 bg-white font-bold"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-center font-mono text-slate-500 bg-slate-50">
                          {plane.normal}
                        </td>
                      </tr>
                    ))}

                    {/* SINISTRA */}
                    {regioConfig.lgsPlanes.map((plane, idx) => (
                      <tr key={`sin-${plane.key}`} className={idx === 0 ? 'border-t-2 border-slate-300' : ''}>
                        {idx === 0 && (
                          <td
                            rowSpan={regioConfig.lgsPlanes.length}
                            className="px-4 py-2 font-bold uppercase text-slate-800 border-r align-top bg-cyan-50/40"
                          >
                            {regioConfig.label} Sinistra
                          </td>
                        )}
                        <td className="px-4 py-2 border-r font-medium">{plane.label}</td>
                        <td className="px-3 py-1.5 border-r text-center">
                          <input
                            type="text"
                            value={data.lgs_data.sinistra[plane.key]}
                            onChange={(e) => handleLgsFormatChange('sinistra', plane.key, e.target.value)}
                            placeholder={plane.placeholder}
                            className="w-full text-center border border-slate-300 rounded-xs py-1 text-xs font-mono outline-none focus:border-blue-600 bg-white font-bold"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-center font-mono text-slate-500 bg-slate-50">
                          {plane.normal}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AccordionSection>

            {/* SENSIBILITAS */}
            <AccordionSection number="Sensibilitas" title="Pemeriksaan Sensori" defaultOpen={true}>
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {Object.keys(data.sensibilitas_records).map((sens) => (
                    <div key={sens} className="p-2.5 border border-slate-200 rounded-md bg-slate-50">
                      <SearchableSelect
                        label={sens}
                        compact
                        options={SENSIBILITAS_OPTIONS}
                        value={data.sensibilitas_records[sens]}
                        onChange={(val) =>
                          setData('sensibilitas_records', {
                            ...data.sensibilitas_records,
                            [sens]: val,
                          })
                        }
                        placeholder="Pilih tingkat..."
                      />
                    </div>
                  ))}
                </div>
              </div>
            </AccordionSection>

            <div className="flex justify-between pt-3">
              <Button type="button" variant="outline" onClick={() => setCurrentWorkflowStep(2)}>
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Kembali ke Data Objektif</span>
              </Button>
              <Button type="button" variant="primary" onClick={handleProceedStep4}>
                <span>Lanjut ke Special Tests</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAHAP 4: SPECIAL TESTS (REKOMENDASI OTOMATIS DARI SEMUA DATA MANUAL)      */}
        {/* ========================================================================= */}
        {currentWorkflowStep === 4 && (
          <div>
            <AccordionSection number="Special Tests" title="Pemeriksaan Spesifik" defaultOpen={true} status={specialTestsItems.status}>
              <SpecialTestsSection
                area={data.selected_regio || area}
                catalog={specialTestsCatalog}
                assessmentData={data}
                clinicalCues={clinicalCues}
                specialTests={data.special_tests}
                setSpecialTests={(list) => setData('special_tests', list)}
              />
            </AccordionSection>

            {/* ACTION BUTTONS: CHECK FORM & SUBMIT */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setCurrentWorkflowStep(3)}>
                <ArrowLeft size={14} /> Kembali ke Pengukuran
              </Button>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Button 
                  type="button" 
                  variant="secondary"
                  onClick={() => setShowCheckFormModal(true)}
                  className="flex-1 sm:flex-none border-blue-300 text-blue-800 bg-blue-50/70 hover:bg-blue-100"
                >
                  <ClipboardCheck size={14} />
                  Check Form ({totalMissingCount > 0 ? `${totalMissingCount} Kosong` : 'Lengkap'})
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={processing}
                  className="flex-1 sm:flex-none"
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{processing ? 'Menganalisis Model ICF...' : 'Simpan & Analisis AI (ICF)'}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

      </form>

      <AssessmentModals
        showCheckFormModal={showCheckFormModal}
        setShowCheckFormModal={setShowCheckFormModal}
        totalMissingCount={totalMissingCount}
        allAudits={allAudits}
        scrollToTargetElement={scrollToTargetElement}
        handleSubmit={handleSubmit}
        showRestoreModal={showRestoreModal}
        setShowRestoreModal={setShowRestoreModal}
        handleRestoreDraft={handleRestoreDraft}
        missingModal={missingModal}
        setMissingModal={setMissingModal}
        activeNrsModal={activeNrsModal}
        setActiveNrsModal={setActiveNrsModal}
        painNrs={data.pain_nrs}
        setData={setData}
      />

    </AppLayout>
  );
}