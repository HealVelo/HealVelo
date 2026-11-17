import { useEffect, useId, useRef, useState } from 'react';
import { FileText, Upload } from 'lucide-react';

// Proyek ini tidak memakai Ziggy (route()), jadi URL ditulis langsung.
export const PROFILE_URL = {
  page: '/profile',
  password: '/profile/password',
  export: '/profile/export',
  document: (type) => `/profile/documents/${type}`,
};

export const inputClass =
  'h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 ' +
  'placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

const labelClass = 'text-xs font-semibold text-slate-600';

const TONES = {
  green: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  violet: 'bg-violet-100 text-violet-700',
  cyan: 'bg-cyan-100 text-cyan-700',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-slate-100 text-slate-600',
};

/** URL sementara untuk pratinjau file yang baru dipilih. */
export function useObjectUrl(file) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url;
}

export function initials(name = '') {
  return (
    String(name)
      .replace(/,.*$/, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || '?'
  );
}

export function Pill({ tone = 'gray', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Section({ title, description, badge, action, className = '', children }) {
  return (
    <section className={`flex flex-col gap-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm ${className}`}>
      {(title || badge || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          {badge}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function FieldGrid({ children }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

export function FieldWrap({ id, label, error, help, className = '', children }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {help && !error && <span className="text-xs text-slate-500">{help}</span>}
      {error && (
        <span role="alert" className="text-xs font-medium text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}

export function TextField({ label, error, help, className = '', ...props }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} help={help} className={className}>
      <input id={id} className={inputClass} aria-invalid={!!error} {...props} />
    </FieldWrap>
  );
}

export function SelectField({ label, error, help, className = '', options, placeholder = 'Pilih', ...props }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} help={help} className={className}>
      <select id={id} className={inputClass} aria-invalid={!!error} {...props}>
        <option value="">{placeholder}</option>
        {options.map((o) => {
          const value = typeof o === 'string' ? o : o.value;
          const text = typeof o === 'string' ? o : o.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </FieldWrap>
  );
}

export function TextAreaField({ label, error, help, className = '', ...props }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} error={error} help={help} className={className}>
      <textarea
        id={id}
        rows={3}
        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
        aria-invalid={!!error}
        {...props}
      />
    </FieldWrap>
  );
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-violet-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function ToggleRow({ title, description, ...toggleProps }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        {description && <div className="text-sm text-slate-500">{description}</div>}
      </div>
      <Toggle label={title} {...toggleProps} />
    </div>
  );
}

export function ChipGroup({ options, value, onChange }) {
  const toggle = (item) => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);

  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((item) => {
        const on = value.includes(item);
        return (
          <button
            key={item}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(item)}
            className={`h-10 rounded-full border px-4 text-sm transition-colors ${
              on
                ? 'border-violet-200 bg-violet-100 font-semibold text-violet-700'
                : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300'
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Kotak unggah file.
 * variant="row"  : STR, KTM (ikon + nama file + tombol ganti)
 * variant="tile" : tanda tangan, logo (kotak putus-putus dengan pratinjau)
 */
export function FileBox({
  label,
  hint,
  accept,
  file,
  existingUrl,
  existingName,
  onChange,
  error,
  variant = 'row',
  emptyText = 'Unggah file',
}) {
  const ref = useRef(null);
  const preview = useObjectUrl(variant === 'tile' ? file : null);

  const input = (
    <input
      ref={ref}
      type="file"
      accept={accept}
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => onChange(e.target.files?.[0] ?? null)}
    />
  );

  if (variant === 'tile') {
    const src = preview || existingUrl;
    return (
      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{label}</span>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex h-24 items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-sm font-semibold text-violet-600 transition hover:border-violet-400"
        >
          {src ? (
            <img src={src} alt={label} className="max-h-20 max-w-[80%] object-contain" />
          ) : (
            <>
              <Upload size={16} aria-hidden="true" />
              {emptyText}
            </>
          )}
        </button>
        {input}
        {error && (
          <span role="alert" className="text-xs font-medium text-red-600">
            {error}
          </span>
        )}
      </div>
    );
  }

  const name = file?.name ?? existingName;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
          <FileText size={22} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 basis-56">
          <div className="truncate text-sm font-semibold text-slate-900">{name ?? label}</div>
          <div className="text-xs text-slate-500">{hint}</div>
          {existingUrl && !file && (
            <a
              href={existingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-violet-600 underline"
            >
              Lihat dokumen
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {name ? 'Ganti dokumen' : 'Pilih file'}
        </button>
        {input}
      </div>
      {error && (
        <span role="alert" className="text-xs font-medium text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}