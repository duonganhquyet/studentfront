import React from 'react';

export const StatCard = ({
  title,
  value,
  icon: Icon,
  subtitle,
  accentColor = 'border-l-[#1E3A8A]',
  iconBg = 'bg-blue-50 text-[#1E3A8A] border-blue-200',
}) => {
  return (
    <div
      className={`relative overflow-hidden bg-white p-5 rounded-xl border border-slate-200 border-l-4 ${accentColor} shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between group`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight academic-tabular">
            {typeof value === 'number' ? value.toLocaleString() : (value ?? 0)}
          </h3>
        </div>
        {Icon && (
          <div
            className={`p-3 rounded-xl border ${iconBg} shrink-0 group-hover:scale-105 transition-transform`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {subtitle && (
        <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center text-xs font-medium text-slate-500 group-hover:text-slate-700 transition-colors">
          <span>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
