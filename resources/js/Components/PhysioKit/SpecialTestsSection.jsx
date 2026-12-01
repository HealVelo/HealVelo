import React, { useState, useMemo, useEffect, useRef } from 'react';
import Button from '@/Components/Button';
import { recommendSpecialTests } from '@/Components/PhysioKit/recommendSpecialTests';
import {
  Search,
  Plus,
  Trash2,
  Check,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';

function toSelectedItem(catalogItem, reasons = []) {
  return {
    test_number: catalogItem.test_number,
    name: catalogItem.name,
    suspected_condition: catalogItem.suspected_condition || '',
    positive_criteria: catalogItem.positive_criteria || '',
    procedure: catalogItem.procedure || null,
    is_red_flag: Boolean(catalogItem.is_red_flag),
    reasons,
    result: '',
    notes: '',
  };
}

export default function SpecialTestsSection({
  area = 'cervical',
  catalog = [],
  assessmentData = {},
  clinicalCues = [],
  specialTests = [],
  setSpecialTests,
}) {
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customTestInput, setCustomTestInput] = useState('');
  const hasAutoPopulatedRef = useRef(false);
  const lastAreaRef = useRef(area);

  useEffect(() => {
    if (lastAreaRef.current !== area) {
      hasAutoPopulatedRef.current = false;
      lastAreaRef.current = area;
    }
  }, [area]);

  const regioCatalog = useMemo(
    () => catalog.filter((item) => item.regio_key === area),
    [catalog, area]
  );

  const catalogByNumber = useMemo(() => {
    const map = {};
    catalog.forEach((item) => {
      if (item.test_number) map[Number(item.test_number)] = item;
    });
    return map;
  }, [catalog]);

  const catalogByName = useMemo(() => {
    const map = {};
    catalog.forEach((item) => {
      const key = (item.name || '').toLowerCase();
      if (key && !map[key]) map[key] = item;
    });
    return map;
  }, [catalog]);

  const recommendation = useMemo(
    () => recommendSpecialTests(area, catalog, assessmentData, clinicalCues),
    [area, catalog, assessmentData, clinicalCues]
  );

  // Otomatis isi Special Tests saat form belum punya daftar tes pilihan
  useEffect(() => {
    if (
      !hasAutoPopulatedRef.current &&
      specialTests.length === 0 &&
      recommendation.recommended.length > 0
    ) {
      hasAutoPopulatedRef.current = true;
      setSpecialTests(
        recommendation.recommended.map((item) =>
          toSelectedItem(item, item.reasons || [])
        )
      );
    }
  }, [specialTests.length, recommendation.recommended, setSpecialTests]);

  const handleRefreshRecommendations = () => {
    const assessed = specialTests.filter((t) => Boolean(t.result));
    const assessedKeys = new Set(
      assessed.map((t) => t.test_number || (t.name || '').toLowerCase())
    );

    const freshRecs = recommendation.recommended
      .filter((item) => !assessedKeys.has(item.test_number) && !assessedKeys.has((item.name || '').toLowerCase()))
      .map((item) => toSelectedItem(item, item.reasons || []));

    setSpecialTests([...assessed, ...freshRecs]);
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = regioCatalog.length > 0 ? regioCatalog : catalog;
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.suspected_condition || '').toLowerCase().includes(q) ||
        (item.positive_criteria || '').toLowerCase().includes(q)
    );
  }, [regioCatalog, catalog, searchQuery]);

  const isSelected = (catalogItem) => {
    return specialTests.some(
      (t) =>
        (catalogItem.test_number &&
          t.test_number &&
          Number(t.test_number) === Number(catalogItem.test_number)) ||
        (t.name || '').toLowerCase() === (catalogItem.name || '').toLowerCase()
    );
  };

  const handleToggleCatalogItem = (catalogItem) => {
    if (isSelected(catalogItem)) {
      setSpecialTests(
        specialTests.filter(
          (t) =>
            !(
              (catalogItem.test_number &&
                t.test_number &&
                Number(t.test_number) === Number(catalogItem.test_number)) ||
              (t.name || '').toLowerCase() === (catalogItem.name || '').toLowerCase()
            )
        )
      );
      return;
    }
    setSpecialTests([...specialTests, toSelectedItem(catalogItem, ['Ditambahkan dari daftar tes regio'])]);
  };

  const handleAddCustomTest = () => {
    const trimmed = customTestInput.trim();
    if (!trimmed) return;

    const matched =
      regioCatalog.find((c) => c.name.toLowerCase() === trimmed.toLowerCase()) ||
      catalogByName[trimmed.toLowerCase()];

    if (matched && isSelected(matched)) {
      setCustomTestInput('');
      return;
    }

    setSpecialTests([
      ...specialTests,
      matched
        ? toSelectedItem(matched, ['Ditambahkan manual'])
        : {
            test_number: null,
            name: trimmed,
            suspected_condition: '',
            positive_criteria: '',
            procedure: null,
            is_red_flag: false,
            reasons: ['Uji tambahan manual'],
            result: '',
            notes: '',
          },
    ]);
    setCustomTestInput('');
  };

  const handleResultChange = (index, nextResult) => {
    const updated = [...specialTests];
    updated[index] = { ...updated[index], result: nextResult };
    setSpecialTests(updated);
  };

  const handleNotesChange = (index, notesVal) => {
    const updated = [...specialTests];
    updated[index] = { ...updated[index], notes: notesVal };
    setSpecialTests(updated);
  };

  const handleRemoveTest = (index) => {
    setSpecialTests(specialTests.filter((_, i) => i !== index));
  };

  const positiveTests = useMemo(
    () => specialTests.filter((t) => t.result === 'Positif'),
    [specialTests]
  );

  return (
    <div id="target_special_tests" className="space-y-4 transition-all">
      {/* HEADER REKOMENDASI OTOMATIS DARI INPUT MANUAL */}
      <div className="border border-cyan-200 bg-cyan-50/60 rounded-xs p-3.5 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase text-cyan-950 flex items-center gap-1.5">
              <Sparkles size={14} className="text-cyan-600" />
              Rekomendasi Special Test Otomatis (Dari Isian Manual)
            </h4>
            <p className="text-[11px] text-cyan-900/80 mt-0.5">
              {recommendation.mode === 'matched'
                ? 'Daftar tes berikut dipilih otomatis berdasarkan keluhan, inspeksi, palpasi, gerakan dasar, dan tanda klinis yang Anda isi.'
                : 'Menampilkan tes skrining dasar regio ini. Lengkapi keluhan/gerakan dasar lalu klik Perbarui Rekomendasi bila diperlukan.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefreshRecommendations}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold bg-white text-cyan-800 border border-cyan-300 rounded-xs hover:bg-cyan-100 transition-colors self-start sm:self-center"
          >
            <RefreshCw size={12} /> Perbarui Rekomendasi dari Data Input
          </button>
        </div>

        {recommendation.triggerSummary.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold uppercase text-cyan-800">Pemicu dari input:</span>
            {recommendation.triggerSummary.map((reason) => (
              <span
                key={reason}
                className="text-[10px] px-2 py-0.5 rounded-xs bg-white border border-cyan-200 text-cyan-900 font-medium"
              >
                {reason}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* DAFTAR SPECIAL TESTS YANG HARUS DIISI HASILNYA (+ / -) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1">
          <h4 className="text-xs font-bold uppercase text-slate-800">
            Pemeriksaan Spesifik untuk Pasien ({specialTests.length} Tes) <span className="text-red-500 font-bold">*</span>
          </h4>
          <span className="text-[11px] text-slate-500">Pilih Positif (+) atau Negatif (-)</span>
        </div>

        {specialTests.length === 0 ? (
          <div className="p-5 text-center border border-dashed border-amber-300 bg-amber-50/40 rounded-xs text-xs text-slate-600 space-y-2">
            <p>Belum ada pemeriksaan spesifik dalam daftar.</p>
            <Button type="button" variant="secondary" onClick={handleRefreshRecommendations}>
              <RefreshCw size={13} /> Muat Rekomendasi Otomatis
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {specialTests.map((test, index) => {
              const dbEntry =
                (test.test_number && catalogByNumber[Number(test.test_number)]) ||
                catalogByName[(test.name || '').toLowerCase()] ||
                {};
              const positiveCriteria = test.positive_criteria || dbEntry.positive_criteria || '';
              const procedureText = test.procedure ?? dbEntry.procedure ?? null;
              const isRedFlag = Boolean(test.is_red_flag ?? dbEntry.is_red_flag);
              const reasons = Array.isArray(test.reasons) ? test.reasons : [];

              return (
                <div
                  key={`${test.test_number || 'custom'}-${test.name}-${index}`}
                  className={`border rounded-xs p-3.5 bg-white shadow-2xs transition-colors ${
                    test.result === 'Positif'
                      ? 'border-red-300 bg-red-50/20'
                      : test.result === 'Negatif'
                        ? 'border-slate-300'
                        : 'border-amber-300 bg-amber-50/10'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{test.name}</span>
                        {isRedFlag && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-xs bg-rose-100 text-rose-800 border border-rose-300 font-bold inline-flex items-center gap-1">
                            <AlertTriangle size={10} /> Red Flag
                          </span>
                        )}
                      </div>
                      {reasons.length > 0 && (
                        <p className="text-[10px] text-cyan-800 font-medium">
                          Alasan rekomendasi: {reasons.join(' • ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResultChange(index, 'Negatif')}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-xs border transition-colors ${
                          test.result === 'Negatif'
                            ? 'bg-slate-700 text-white border-slate-700'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Negatif (-)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResultChange(index, 'Positif')}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-xs border transition-colors ${
                          test.result === 'Positif'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Positif (+)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTest(index)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        title="Hapus tes"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Tampilkan prosedur hanya bila tersedia dari database (`procedure` tidak null) */}
                  {procedureText && (
                    <div className="mt-2 text-[11px] bg-slate-50 border border-slate-200 p-2 rounded-xs">
                      <span className="font-bold text-slate-800">Prosedur: </span>
                      <span className="text-slate-700">{procedureText}</span>
                    </div>
                  )}

                  {positiveCriteria && (
                    <div className="mt-2 text-[11px] bg-slate-50 border border-slate-200 p-2 rounded-xs">
                      <span className="font-bold text-rose-700">Hasil Positif Jika: </span>
                      <span className="text-slate-700">{positiveCriteria}</span>
                    </div>
                  )}

                  <div className="mt-2">
                    <input
                      type="text"
                      value={test.notes || ''}
                      onChange={(e) => handleNotesChange(index, e.target.value)}
                      placeholder="Catatan hasil pemeriksaan spesifik pada pasien (opsional)..."
                      className="w-full border border-slate-200 rounded-xs px-2.5 py-1 text-[11px] bg-white focus:border-cyan-600 outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PANEL OPSIONAL: LIHAT SEMUA TES REGIO / TAMBAH MANUAL */}
      <div className="border border-slate-200 rounded-xs bg-slate-50">
        <button
          type="button"
          onClick={() => setIsCatalogOpen(!isCatalogOpen)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <span>Lihat Semua Tes Regio ({regioCatalog.length}) / Tambah Tes Manual</span>
          {isCatalogOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {isCatalogOpen && (
          <div className="p-3.5 border-t border-slate-200 space-y-3 bg-white">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tes lain di regio ini..."
                className="w-full border border-slate-300 rounded-xs pl-8 pr-2.5 py-1.5 text-xs bg-white focus:border-cyan-600 outline-none"
              />
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-xs">
              {filteredCatalog.map((item) => {
                const selected = isSelected(item);
                return (
                  <div
                    key={item.test_number}
                    className={`p-2.5 flex items-center justify-between gap-2 text-xs ${
                      selected ? 'bg-cyan-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">{item.name}</span>
                      {item.positive_criteria && (
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          Positif jika: {item.positive_criteria}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCatalogItem(item)}
                      className={`shrink-0 px-2.5 py-1 text-[11px] font-bold rounded-xs border inline-flex items-center gap-1 ${
                        selected
                          ? 'bg-cyan-600 text-white border-cyan-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check size={12} /> Terpilih
                        </>
                      ) : (
                        <>
                          <Plus size={12} /> Tambah
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customTestInput}
                onChange={(e) => setCustomTestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTest();
                  }
                }}
                placeholder="Tambah nama uji spesifik manual lainnya..."
                className="flex-1 border border-slate-300 rounded-xs px-3 py-1.5 text-xs focus:border-cyan-600 outline-none bg-white"
              />
              <Button type="button" variant="secondary" onClick={handleAddCustomTest}>
                <Plus size={14} /> Tambah Manual
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* RINGKASAN HASIL POSITIF (+) BERSIH (TANPA DUGAAN OTOMATIS / ANGKA RASIO) */}
      {positiveTests.length > 0 && (
        <div className="border border-rose-200 bg-rose-50/40 rounded-xs p-3.5 space-y-2">
          <h4 className="text-xs font-bold uppercase text-rose-950">
            Hasil Pemeriksaan Spesifik Positif ({positiveTests.length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {positiveTests.map((t, idx) => (
              <span
                key={`${t.name}-${idx}`}
                className="px-2 py-0.5 bg-red-600 text-white text-[11px] font-semibold rounded-xs"
              >
                + {t.name}
              </span>
            ))}
          </div>
          {positiveTests.some((t) => t.notes?.trim()) && (
            <ul className="text-[11px] text-slate-700 space-y-0.5 pt-1">
              {positiveTests
                .filter((t) => t.notes?.trim())
                .map((t, idx) => (
                  <li key={`${t.name}-note-${idx}`}>
                    <strong>{t.name}:</strong> {t.notes}
                  </li>
                ))}
            </ul>
          )}
          <p className="text-[10px] text-slate-600 flex items-center gap-1.5 pt-1 border-t border-rose-200/70">
            <Info size={12} className="text-rose-600 shrink-0" />
            Daftar hasil positif (+) ini akan menjadi bahan analisis pada modul AI Diagnosis.
          </p>
        </div>
      )}
    </div>
  );
}
