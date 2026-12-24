import React from 'react';
import { ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';

export default function KpiCard({
  title,
  value,
  subtext,
  delta,
  icon: Icon,
  accent = 'red',
  tooltip,
}) {
  const accentStyles = {
    red: 'bg-red-50 text-red-600',
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  };

  const hasDelta = delta !== null && delta !== undefined && delta !== 0;
  const isPositive = delta > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </span>
          {tooltip && (
            <span title={tooltip} className="text-slate-400 hover:text-slate-600 cursor-help">
              <Info className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${accentStyles[accent] || accentStyles.red}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2.5">
        <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {value}
        </div>
        {hasDelta && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {isPositive ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5" />
            )}
            {isPositive ? `+${delta.toLocaleString()}` : delta.toLocaleString()}
          </span>
        )}
      </div>

      {subtext && <p className="mt-1.5 text-xs text-slate-500 truncate">{subtext}</p>}
    </div>
  );
}
