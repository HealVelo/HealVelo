import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';

function normalizeOptions(options) {
  return (options || []).map((opt) => {
    if (typeof opt === 'string' || typeof opt === 'number') {
      return { value: String(opt), label: String(opt), sublabel: '' };
    }
    return {
      value: opt?.value === undefined || opt?.value === null ? '' : String(opt.value),
      label: opt?.label ?? String(opt?.value ?? ''),
      sublabel: opt?.sublabel ?? '',
    };
  });
}

export default function SearchableSelect({
  id: externalId,
  label = '',
  options = [],
  value = '',
  onChange,
  onBlur,
  placeholder = 'Pilih atau ketik untuk mencari...',
  required = false,
  error = '',
  disabled = false,
  allowClear = false,
  compact = false,
  help = '',
  className = '',
}) {
  const generatedId = useId();
  const inputId = externalId || generatedId;
  const listboxId = `${inputId}-listbox`;

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const menuRef = useRef(null);

  const normalized = useMemo(() => normalizeOptions(options), [options]);
  const stringValue = value === null || value === undefined ? '' : String(value);

  const selectedOption = useMemo(
    () => normalized.find((opt) => opt.value === stringValue) || null,
    [normalized, stringValue]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState(null);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [normalized, query]);

  const updateMenuPosition = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 210 && rect.top > 220;
    const minWidth = compact ? Math.max(rect.width, 160) : rect.width;

    setMenuStyle({
      position: 'fixed',
      left: Math.min(rect.left, window.innerWidth - minWidth - 8),
      width: minWidth,
      top: openUp ? 'auto' : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : 'auto',
      zIndex: 9999,
    });
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    updateMenuPosition();

    const handleScrollOrResize = () => updateMenuPosition();
    const handleClickOutside = (e) => {
      if (
        wrapperRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsOpen(false);
      setQuery('');
      onBlur?.();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, compact]);

  const openDropdown = () => {
    if (disabled) return;
    setIsOpen(true);
    setQuery('');
    const currentIdx = normalized.findIndex((opt) => opt.value === stringValue);
    setHighlightIndex(currentIdx >= 0 ? currentIdx : 0);
  };

  const selectOption = (opt) => {
    setIsOpen(false);
    setQuery('');
    onChange?.(opt.value);
    inputRef.current?.blur();
  };

  const handleClear = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuery('');
    onChange?.('');
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
      if (e.key !== 'Enter') {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightIndex]) {
        selectOption(filteredOptions[highlightIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setQuery('');
    } else if (e.key === 'Tab') {
      setIsOpen(false);
      setQuery('');
    }
  };

  const displayValue = isOpen ? query : selectedOption ? selectedOption.label : '';
  const activePlaceholder = isOpen && selectedOption ? selectedOption.label : placeholder;

  const sizeClass = compact
    ? 'h-8 pl-2 pr-7 text-xs rounded'
    : 'h-10 pl-3 pr-8 text-xs sm:text-sm rounded-md';

  const stateClass = error
    ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
    : disabled
      ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
      : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
          {label} {required && <span className="text-rose-600 font-bold">*</span>}
        </label>
      )}

      <div ref={wrapperRef} className="relative flex items-center">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          aria-required={required}
          disabled={disabled}
          value={displayValue}
          placeholder={activePlaceholder}
          onFocus={openDropdown}
          onClick={() => {
            if (!isOpen) openDropdown();
          }}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setQuery(e.target.value);
            setHighlightIndex(0);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setTimeout(() => {
              if (
                document.activeElement !== inputRef.current &&
                !menuRef.current?.contains(document.activeElement)
              ) {
                setIsOpen(false);
                setQuery('');
                onBlur?.();
              }
            }, 120);
          }}
          autoComplete="off"
          className={`w-full border outline-none transition-colors truncate ${sizeClass} ${stateClass}`}
        />

        <div className="absolute right-2 flex items-center gap-1">
          {allowClear && stringValue !== '' && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Hapus pilihan"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Buka daftar pilihan"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setQuery('');
              } else {
                inputRef.current?.focus();
                openDropdown();
              }
            }}
            className="flex h-5 w-5 items-center justify-center text-slate-400 hover:text-slate-700"
          >
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`}
            />
          </button>
        </div>
      </div>

      {help && !error && <span className="text-[11px] text-slate-500">{help}</span>}
      {error && (
        <span role="alert" className="text-[11px] font-medium text-rose-600">
          {error}
        </span>
      )}

      {isOpen &&
        menuStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={menuStyle}
            className="max-h-56 overflow-y-auto rounded-md border border-slate-300 bg-white py-1 shadow-lg text-xs"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-center text-slate-400">
                Tidak ada pilihan yang cocok
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === stringValue;
                const isHighlighted = idx === highlightIndex;

                return (
                  <li
                    key={`${opt.value}-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => selectOption(opt)}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 font-semibold text-blue-700'
                        : isHighlighted
                          ? 'bg-slate-100 text-slate-900'
                          : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block truncate text-[11px] font-normal text-slate-400">
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check size={14} className="shrink-0 text-blue-600" aria-hidden="true" />
                    )}
                  </li>
                );
              })
            )}
          </ul>,
          document.body
        )}
    </div>
  );
}
