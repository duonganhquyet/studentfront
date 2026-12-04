import React from 'react';
import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
} from './Icons';

export const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  totalCount,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  onPageChange,
  onPageSizeChange,
  className = '',
  itemLabel = 'kết quả',
}) => {
  // If there are no items or only 1 page without items, return null when totalCount is 0
  if (totalCount === 0) return null;
  if (totalPages <= 1 && totalCount === undefined) return null;

  // Safe page bounds
  const computedFromCount = (totalCount !== undefined && totalCount !== null && pageSize > 0)
    ? Math.ceil(totalCount / pageSize)
    : 1;
  const validTotalPages = Math.max(1, totalPages || 1, computedFromCount);
  const validCurrentPage = Math.max(1, Math.min(currentPage || 1, validTotalPages));

  // Compute item count range
  const hasCount = totalCount !== undefined && totalCount !== null;
  const from = hasCount ? (totalCount === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1) : null;
  const to = hasCount ? Math.min(validCurrentPage * pageSize, totalCount) : null;

  // Build pagination numbers with ellipsis (...)
  const getPageNumbers = () => {
    if (validTotalPages <= 7) {
      return Array.from({ length: validTotalPages }, (_, i) => i + 1);
    }
    if (validCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', validTotalPages];
    }
    if (validCurrentPage >= validTotalPages - 3) {
      return [
        1,
        '...',
        validTotalPages - 4,
        validTotalPages - 3,
        validTotalPages - 2,
        validTotalPages - 1,
        validTotalPages,
      ];
    }
    return [1, '...', validCurrentPage - 1, validCurrentPage, validCurrentPage + 1, '...', validTotalPages];
  };

  const pageNumbers = getPageNumbers();

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 w-full py-3 px-4 bg-white border-t border-border select-none text-xs ${className}`}
    >
      {/* Left side: Results summary & Page size selector */}
      <div className="flex flex-wrap items-center gap-3 text-ink-muted">
        {hasCount ? (
          <div>
            Hiển thị{' '}
            <span className="font-semibold text-ink">
              {from} - {to}
            </span>{' '}
            trên{' '}
            <span className="font-semibold text-ink">
              {totalCount.toLocaleString()}
            </span>{' '}
            {itemLabel}
          </div>
        ) : (
          <div>
            Trang{' '}
            <span className="font-semibold text-ink">{validCurrentPage}</span> /{' '}
            <span className="font-semibold text-ink">{validTotalPages}</span>
          </div>
        )}

        {onPageSizeChange && (
          <div className="flex items-center space-x-1.5 border-l border-border pl-3">
            <span className="text-ink-muted">Hiển thị:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 px-2 bg-paper border border-border rounded-md text-ink text-xs font-medium focus:outline-none focus:border-brand cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / trang
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right side: Page navigation buttons */}
      {validTotalPages > 1 && (
        <div className="flex items-center space-x-1">
          {/* First page button */}
          <button
            onClick={() => onPageChange(1)}
            disabled={validCurrentPage <= 1}
            title="Trang đầu"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-white text-ink-muted hover:text-brand hover:border-brand/40 hover:bg-brand-light/30 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-ink-muted disabled:hover:border-border transition-colors cursor-pointer"
          >
            <IconChevronsLeft className="w-4 h-4" />
          </button>

          {/* Previous page button */}
          <button
            onClick={() => onPageChange(validCurrentPage - 1)}
            disabled={validCurrentPage <= 1}
            title="Trang trước"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-white text-ink-muted hover:text-brand hover:border-brand/40 hover:bg-brand-light/30 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-ink-muted disabled:hover:border-border transition-colors cursor-pointer"
          >
            <IconChevronLeft className="w-4 h-4" />
          </button>

          {/* Page numbers */}
          {pageNumbers.map((p, idx) => {
            if (p === '...') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="w-8 h-8 flex items-center justify-center text-ink-muted font-medium"
                >
                  ...
                </span>
              );
            }

            const isActive = p === validCurrentPage;
            return (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                className={`min-w-[32px] h-8 px-2 flex items-center justify-center rounded-lg font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-brand text-white shadow-sm font-bold'
                    : 'border border-border bg-white text-ink-muted hover:text-brand hover:border-brand/40 hover:bg-brand-light/30'
                }`}
              >
                {p}
              </button>
            );
          })}

          {/* Next page button */}
          <button
            onClick={() => onPageChange(validCurrentPage + 1)}
            disabled={validCurrentPage >= validTotalPages}
            title="Trang sau"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-white text-ink-muted hover:text-brand hover:border-brand/40 hover:bg-brand-light/30 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-ink-muted disabled:hover:border-border transition-colors cursor-pointer"
          >
            <IconChevronRight className="w-4 h-4" />
          </button>

          {/* Last page button */}
          <button
            onClick={() => onPageChange(validTotalPages)}
            disabled={validCurrentPage >= validTotalPages}
            title="Trang cuối"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-white text-ink-muted hover:text-brand hover:border-brand/40 hover:bg-brand-light/30 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-ink-muted disabled:hover:border-border transition-colors cursor-pointer"
          >
            <IconChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
