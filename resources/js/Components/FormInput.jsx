import React, { useId } from 'react';

export default function FormInput({
  id: externalId,
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error = null,
  min,
  max,
  step,
  placeholder = '',
  required = false,
  disabled = false,
  suffix = '',
  autoComplete,
  inputMode,
  maxLength,
  className = '',
}) {
  const generatedId = useId();
  const inputId = externalId || generatedId;

  const handleKeyDown = (e) => {
    if (type === 'number' && ['e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  };

  const handleChange = (e) => {
    let val = e.target.value;
    if (type === 'number' && val !== '') {
      let num = parseFloat(val);
      if (min !== undefined && num < min) num = min;
      if (max !== undefined && num > max) num = max;
      e.target.value = Number.isNaN(num) ? '' : num;
    }
    onChange?.(e);
  };

  const stateClass = error
    ? 'border-rose-500 bg-rose-50 text-slate-900 focus:border-rose-600 focus:ring-1 focus:ring-rose-600'
    : disabled
      ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
      : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700 mb-1">
          {label} {required && <span className="text-rose-600 font-bold">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={type}
          name={name}
          value={value ?? ''}
          onChange={handleChange}
          onBlur={onBlur}
          onKeyDown={handleKeyDown}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-required={required}
          className={`w-full h-10 border rounded-md text-xs sm:text-sm outline-none transition-colors ${stateClass} ${
            suffix ? 'pl-3 pr-11' : 'px-3'
          } ${type === 'number' ? '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none' : ''}`}
        />
        {suffix && (
          <span className="absolute right-3 text-xs font-semibold text-slate-400 pointer-events-none select-none">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <span role="alert" className="text-[11px] font-medium text-rose-600 mt-1 block">
          {error}
        </span>
      )}
    </div>
  );
}

export { FormInput };
