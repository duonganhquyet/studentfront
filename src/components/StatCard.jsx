import React from 'react';

export const StatCard = ({ title, value, icon: Icon, subtitle, gradient = 'from-indigo-500/20 to-purple-500/20', borderColor = 'border-indigo-500/30' }) => {
  return (
    <div className={`relative overflow-hidden glass-card p-6 rounded-2xl border ${borderColor} flex flex-col justify-between group`}>
      <div className={`absolute -right-6 -bottom-6 w-32 h-32 bg-gradient-to-br ${gradient} rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500`} />
      
      <div className="flex items-center justify-between z-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <h3 className="text-3xl font-bold text-white mt-2 tracking-tight">{value ?? 0}</h3>
        </div>
        {Icon && (
          <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/50 text-indigo-400 shadow-inner group-hover:scale-110 transition-transform">
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>

      {subtitle && (
        <div className="mt-4 pt-3 border-t border-slate-700/40 z-10 flex items-center text-xs text-slate-400">
          <span>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
