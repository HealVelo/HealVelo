import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FileText, Upload } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';

export const PROFILE_URL = {
  page: '/profile',
  password: '/profile/password',
  export: '/profile/export',
  document: (type) => `/profile/documents/${type}`,
};

export const inputBaseClass =
  'h-10 w-full rounded-md border px-3 text-xs sm:text-sm outline-none transition-colors disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

export const inputStateClass = (hasError) =>
  hasError
    ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
    : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

export const inputClass = `${inputBaseClass} ${inputStateClass(false)}`;

const labelClass = 'text-xs font-semibold text-slate-700';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border border-amber-200',
  blue: 'bg-blue-50 text-blue-700 border border-blue-200',
  cyan: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
  red: 'bg-rose-50 text-rose-700 border border-rose-200',
  gray: 'bg-slate-100 text-slate-600 border border-slate-200',
};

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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONES[tone] || TONES.gray} ${className}`}
    >
      {children}
    </span>
  );
}

export function Section({ title, badge, action, className = '', children }) {
  return (
    <section className={`flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-5 ${className}`}>
      {(title || badge || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          {title && <h2 className="text-sm font-bold text-slate-900">{title}</h2>}
          <div className="flex items-center gap-2">
            {badge}
            {action}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export function FieldGrid({ children }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

export function FieldWrap({ id, label, required = false, error, help, className = '', children }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className={labelClass}>
        {label} {required && <span className="text-rose-600 font-bold">*</span>}
      </label>
      {children}
      {help && !error && <span className="text-[11px] text-slate-500">{help}</span>}
      {error && (
        <span role="alert" className="text-[11px] font-medium text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}

export function TextField({ label, required = false, error, help, className = '', ...props }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} required={required} error={error} help={help} className={className}>
      <input
        id={id}
        required={required}
        className={`${inputBaseClass} ${inputStateClass(Boolean(error))}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </FieldWrap>
  );
}

export function SelectField({
  label,
  required = false,
  error,
  help,
  className = '',
  options = [],
  placeholder = 'Pilih',
  value,
  onChange,
  onBlur,
  ...props
}) {
  const id = useId();

  if (options.length > 3) {
    return (
      <SearchableSelect
        id={id}
        label={label}
        required={required}
        error={error}
        help={help}
        className={className}
        options={options}
        value={value}
        placeholder={placeholder}
        onChange={(nextVal) => onChange?.({ target: { value: nextVal } })}
        onBlur={onBlur}
      />
    );
  }

  return (
    <FieldWrap id={id} label={label} required={required} error={error} help={help} className={className}>
      <div className="relative flex items-center">
        <select
          id={id}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          className={`${inputBaseClass} ${inputStateClass(Boolean(error))} appearance-none pr-8 cursor-pointer`}
          aria-invalid={Boolean(error)}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => {
            const val = typeof o === 'string' ? o : o.value;
            const text = typeof o === 'string' ? o : o.label;
            return (
              <option key={val} value={val}>
                {text}
              </option>
            );
          })}
        </select>
        <span className="pointer-events-none absolute right-2.5 flex h-5 w-5 items-center justify-center text-slate-400">
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      </div>
    </FieldWrap>
  );
}

export function TextAreaField({ label, required = false, error, help, className = '', ...props }) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} required={required} error={error} help={help} className={className}>
      <textarea
        id={id}
        rows={3}
        required={required}
        className={`w-full resize-y rounded-md border px-3 py-2 text-xs sm:text-sm outline-none transition-colors ${inputStateClass(Boolean(error))}`}
        aria-invalid={Boolean(error)}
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
        checked ? 'bg-blue-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function ToggleRow({ title, description, ...toggleProps }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-semibold text-slate-900">{title}</div>
        {description && <div className="text-[11px] text-slate-500">{description}</div>}
      </div>
      <Toggle label={title} {...toggleProps} />
    </div>
  );
}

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
      <div className="flex flex-col gap-1">
        <span className={labelClass}>{label}</span>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={`flex h-24 items-center justify-center gap-2 overflow-hidden rounded-md border-2 border-dashed bg-slate-50 text-xs font-semibold text-blue-600 transition hover:border-blue-500 ${
            error ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
          }`}
        >
          {src ? (
            <img src={src} alt={label} className="max-h-20 max-w-[85%] object-contain" />
          ) : (
            <span className="flex items-center gap-2">
              <Upload size={15} aria-hidden="true" />
              <span>{emptyText}</span>
            </span>
          )}
        </button>
        {input}
        {error && (
          <span role="alert" className="text-[11px] font-medium text-rose-600">
            {error}
          </span>
        )}
      </div>
    );
  }

  const name = file?.name ?? existingName;

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex flex-wrap items-center gap-3 rounded-md border border-dashed bg-slate-50 px-4 py-3 ${
          error ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
          <FileText size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className="truncate text-xs sm:text-sm font-semibold text-slate-900">{name ?? label}</div>
          {hint && <div className="text-[11px] text-slate-500">{hint}</div>}
          {existingUrl && !file && (
            <a
              href={existingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              Lihat dokumen
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          {name ? 'Ganti' : 'Pilih File'}
        </button>
        {input}
      </div>
      {error && (
        <span role="alert" className="text-[11px] font-medium text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}
