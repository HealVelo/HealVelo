import React, { useState, useEffect, useRef, useMemo } from 'react';
import SearchableSelect from '@/Components/SearchableSelect';

const CUSTOM_OPTION = '__lainnya__';

export default function MedicalHistoryField({
  id,
  label,
  value = '',
  onChange,
  onBlur,
  error = '',
  presets = [],
  placeholder = 'Tuliskan detail riwayat penyakit...',
  required = true,
}) {
  const normalizedValue = typeof value === 'string' ? value : '';
  const [isCustomMode, setIsCustomMode] = useState(() =>
    Boolean(normalizedValue.trim() && !presets.includes(normalizedValue))
  );
  const customInputRef = useRef(null);

  useEffect(() => {
    if (!normalizedValue.trim()) {
      return;
    }
    if (presets.includes(normalizedValue)) {
      setIsCustomMode(false);
    } else {
      setIsCustomMode(true);
    }
  }, [normalizedValue, presets]);

  const selectValue = isCustomMode
    ? CUSTOM_OPTION
    : presets.includes(normalizedValue)
      ? normalizedValue
      : '';

  const options = useMemo(
    () => [
      ...presets.map((option) => ({ value: option, label: option })),
      { value: CUSTOM_OPTION, label: 'Lainnya (Isi manual)...' },
    ],
    [presets]
  );

  const handleSelectChange = (selected) => {
    if (selected === CUSTOM_OPTION) {
      setIsCustomMode(true);
      if (presets.includes(normalizedValue)) {
        onChange('');
      }
      setTimeout(() => customInputRef.current?.focus(), 0);
      return;
    }

    setIsCustomMode(false);
    onChange(selected);
  };

  return (
    <div id={id} className="space-y-2">
      <SearchableSelect
        label={label}
        required={required}
        options={options}
        value={selectValue}
        onChange={handleSelectChange}
        onBlur={() => {
          if (!isCustomMode) onBlur?.();
        }}
        placeholder="Pilih atau ketik riwayat..."
        error={!isCustomMode ? error : ''}
      />

      {isCustomMode && (
        <div>
          <input
            ref={customInputRef}
            type="text"
            value={normalizedValue}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            className={`w-full h-10 border rounded-md px-3 text-xs sm:text-sm outline-none transition-colors ${
              error
                ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
                : 'border-blue-500 bg-blue-50/40 text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600'
            }`}
          />
          {error && (
            <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
              {error}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
