import React from 'react';
import { IconCheckCircle, IconXCircle, IconAlertTriangle } from './Icons';

export const Toast = ({ message, type = 'success', onClose }) => {
  if (!message) return null;

  const bgColors = {
    success: 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200',
    error: 'bg-rose-950/90 border-rose-500/50 text-rose-200',
    warning: 'bg-amber-950/90 border-amber-500/50 text-amber-200',
  };

  const Icons = {
    success: IconCheckCircle,
    error: IconXCircle,
    warning: IconAlertTriangle,
  };

  const IconComp = Icons[type] || IconCheckCircle;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in max-w-md">
      <div className={`flex items-center space-x-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl ${bgColors[type]}`}>
        <IconComp className="w-5 h-5 flex-shrink-0" />
        <span className="text-sm font-medium pr-2">{message}</span>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:opacity-75 transition-opacity ml-auto">
            <IconXCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
