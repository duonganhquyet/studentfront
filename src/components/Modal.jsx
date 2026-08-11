import React, { useEffect } from 'react';
import { IconXCircle } from './Icons';

export const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-slate-950/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      {/* Floating Card with ALL 4 BORDERS fully visible on screen */}
      <div
        className={`relative w-full ${maxWidth} max-h-[85vh] bg-slate-900/95 border-2 border-slate-700/80 rounded-3xl shadow-2xl shadow-slate-950/90 overflow-hidden flex flex-col my-auto glass-panel transition-all duration-300`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header - Fixed top */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/90 flex-shrink-0">
          <h3 className="text-base font-bold text-white tracking-wide truncate max-w-xl">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
            title="Đóng (Esc)"
          >
            <IconXCircle className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Content Body - Scrollable inside border without pushing modal off screen */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-200 min-h-0">
          {children}
        </div>
      </div>
    </div>
  );
};
