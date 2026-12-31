import React from 'react';
import Card from './Card';

/**
 * StatCard — Tarjeta KPI minimalista compartida para Inicio y Grupo.
 * Evita encabezados pesados y mantiene jerarquía clara: etiqueta corta, cifra y nota opcional.
 */
const StatCard = ({
  title,
  label,
  value,
  icon: Icon,
  subtitle,
  sublabel,
  trend,
  tooltip,
  onClick,
  className = '',
}) => {
  const heading = title ?? label;
  const note = subtitle ?? sublabel;
  const interactive = typeof onClick === 'function';

  return (
    <Card
      onClick={onClick}
      title={tooltip}
      className={`p-5 rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-150 ${
        interactive ? 'cursor-pointer hover:border-emerald-300 hover:shadow-md' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-600">{heading}</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          {trend ? (
            <p className="mt-1.5 text-xs font-medium text-emerald-700">
              {trend} este mes
            </p>
          ) : note ? (
            <p className="mt-1.5 text-xs text-slate-500 leading-snug">{note}</p>
          ) : null}
        </div>
        {Icon && (
          <div className="p-2 rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        )}
      </div>
    </Card>
  );
};

export default StatCard;
