import React from 'react';
import { IconChevronLeft, IconChevronRight } from './Icons';

export const Pagination = ({ currentPage = 1, totalPages = 1, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-slate-900/60 border-t border-slate-800 rounded-b-2xl">
      <div className="text-xs text-slate-400">
        Trang <span className="font-semibold text-white">{currentPage}</span> / <span className="font-semibold text-white">{totalPages}</span>
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <IconChevronLeft className="w-4 h-4" />
        </button>

        <span className="px-3 py-1 text-xs font-medium rounded-lg bg-indigo-600/30 border border-indigo-500/50 text-indigo-300">
          {currentPage}
        </span>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <IconChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
