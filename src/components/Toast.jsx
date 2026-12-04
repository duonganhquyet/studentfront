import React, { useEffect } from 'react';
import { IconCheckCircle, IconXCircle, IconAlertTriangle, IconClock } from './Icons';

export const Toast = ({ message, type = 'success', onClose, duration = 4500 }) => {
  useEffect(() => {
    if (!message || !onClose || !duration) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  const variants = {
    success: {
      container: 'bg-white border-emerald-300 border-l-4 border-l-emerald-600 text-slate-900',
      iconWrap: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      title: 'Thao tác thành công',
      titleColor: 'text-emerald-800',
      Icon: IconCheckCircle,
    },
    error: {
      container: 'bg-white border-rose-300 border-l-4 border-l-rose-600 text-slate-900',
      iconWrap: 'bg-rose-50 text-rose-600 border-rose-200',
      title: 'Cảnh báo lỗi hệ thống',
      titleColor: 'text-rose-800',
      Icon: IconXCircle,
    },
    warning: {
      container: 'bg-white border-amber-300 border-l-4 border-l-amber-500 text-slate-900',
      iconWrap: 'bg-amber-50 text-amber-600 border-amber-200',
      title: 'Lưu ý vận hành',
      titleColor: 'text-amber-800',
      Icon: IconAlertTriangle,
    },
    info: {
      container: 'bg-white border-blue-300 border-l-4 border-l-blue-600 text-slate-900',
      iconWrap: 'bg-blue-50 text-blue-600 border-blue-200',
      title: 'Đang xử lý tác vụ',
      titleColor: 'text-blue-800',
      Icon: IconClock,
    },
  };

  const current = variants[type] || variants.success;
  const IconComp = current.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-5 right-5 z-[9999] animate-fade-in max-w-md w-[calc(100vw-2.5rem)] sm:w-auto"
    >
      <div
        className={`flex items-start gap-3 px-4 py-3.5 rounded-xl border shadow-xl shadow-slate-900/10 ${current.container}`}
      >
        <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${current.iconWrap}`}>
          <IconComp className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0 pr-2">
          <p className={`text-[11px] font-bold uppercase tracking-wider ${current.titleColor}`}>
            {current.title}
          </p>
          <p className="text-xs font-medium text-slate-700 mt-0.5 leading-relaxed break-words">
            {message}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            title="Đóng thông báo"
          >
            <IconXCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
