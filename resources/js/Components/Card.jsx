import React from 'react';

export default function Card({
  title,
  subtitle,
  children,
  className = '',
  headerAction = null,
}) {
  return (
    <div className={`border border-slate-200 bg-white rounded-md overflow-hidden ${className}`}>
      {(title || headerAction) && (
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate">
                {title}
              </h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export { Card };
