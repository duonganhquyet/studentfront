import React, { useState, useEffect, useMemo } from 'react';
import { IconSearch, IconRefresh, IconX } from './Icons';

/**
 * Bộ lọc danh sách dùng chung cho toàn bộ hệ thống.
 * - Hỗ trợ kết hợp nhiều điều kiện lọc cùng lúc: text, select, date, number.
 * - Có nút "Áp dụng bộ lọc" (hoặc nhấn Enter) và "Xóa bộ lọc".
 * - Tự động gom các điều kiện phụ vào khu vực "Lọc nâng cao" để giữ giao diện gọn gàng.
 */
export const FilterBar = ({
  fields = [],
  values = {},
  onApply,
  onReset,
  onDraftChange,
  sortOptions = [],
  sortValue = '',
  onSortChange,
  resultCount,
  totalCount,
  itemLabel = 'bản ghi',
  className = '',
  extraActions = null,
}) => {
  const [draft, setDraft] = useState(values);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setDraft(values);
  }, [values]);

  const primaryFields = useMemo(() => fields.filter((f) => !f.advanced), [fields]);
  const advancedFields = useMemo(() => fields.filter((f) => f.advanced), [fields]);

  const countActive = (obj, list) =>
    list.reduce((acc, f) => {
      const v = obj?.[f.key];
      if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'ALL' && v !== 'All') {
        return acc + 1;
      }
      return acc;
    }, 0);

  const activeTotalCount = useMemo(() => countActive(values, fields), [values, fields]);
  const activeAdvancedCount = useMemo(() => countActive(draft, advancedFields), [draft, advancedFields]);

  const isDirty = useMemo(() => {
    return fields.some((f) => String(draft?.[f.key] ?? '') !== String(values?.[f.key] ?? ''));
  }, [draft, values, fields]);

  const handleFieldChange = (key, val) => {
    const next = { ...draft, [key]: val };
    setDraft(next);
    if (onDraftChange) onDraftChange(next, key, val);
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (onApply) onApply(draft);
  };

  const handleClear = () => {
    const cleared = {};
    fields.forEach((f) => {
      cleared[f.key] = f.defaultValue ?? '';
    });
    setDraft(cleared);
    if (onDraftChange) onDraftChange(cleared, null, null);
    if (onReset) {
      onReset(cleared);
    } else if (onApply) {
      onApply(cleared);
    }
  };

  const renderField = (field) => {
    const val = draft?.[field.key] ?? '';
    const baseInput =
      'w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/15 transition-all';

    if (field.type === 'select') {
      return (
        <div key={field.key} className={`flex flex-col gap-1 ${field.colSpan || ''}`}>
          {field.label && (
            <label className="text-[11px] font-semibold text-slate-600 truncate">{field.label}</label>
          )}
          <select
            value={val}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            disabled={field.disabled}
            className={`${baseInput} cursor-pointer disabled:bg-slate-100 disabled:text-slate-400`}
          >
            {(field.options || []).map((opt) => (
              <option key={String(opt.value)} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (field.type === 'date') {
      return (
        <div key={field.key} className={`flex flex-col gap-1 ${field.colSpan || ''}`}>
          {field.label && (
            <label className="text-[11px] font-semibold text-slate-600 truncate">{field.label}</label>
          )}
          <input
            type="date"
            value={val}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            className={baseInput}
          />
        </div>
      );
    }

    if (field.type === 'number') {
      return (
        <div key={field.key} className={`flex flex-col gap-1 ${field.colSpan || ''}`}>
          {field.label && (
            <label className="text-[11px] font-semibold text-slate-600 truncate">{field.label}</label>
          )}
          <input
            type="number"
            value={val}
            min={field.min}
            max={field.max}
            step={field.step ?? 'any'}
            placeholder={field.placeholder || ''}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            className={baseInput}
          />
        </div>
      );
    }

    // Default: text search
    return (
      <div key={field.key} className={`flex flex-col gap-1 ${field.colSpan || ''}`}>
        {field.label && (
          <label className="text-[11px] font-semibold text-slate-600 truncate">{field.label}</label>
        )}
        <div className="relative">
          <IconSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={val}
            placeholder={field.placeholder || 'Nhập từ khóa tìm kiếm...'}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            className={`${baseInput} pl-8 pr-7`}
          />
          {val && (
            <button
              type="button"
              onClick={() => handleFieldChange(field.key, '')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Xóa từ khóa"
            >
              <IconX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-slate-50/90 border border-slate-200 rounded-xl p-3.5 space-y-3 ${className}`}
    >
      {/* Primary filter row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 items-end">
        {primaryFields.map(renderField)}

        {sortOptions.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-600 truncate">Sắp xếp</label>
            <select
              value={sortValue}
              onChange={(e) => onSortChange && onSortChange(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Advanced filter row (collapsible) */}
      {advancedFields.length > 0 && showAdvanced && (
        <div className="pt-2.5 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 items-end">
          {advancedFields.map(renderField)}
        </div>
      )}

      {/* Action footer bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {typeof resultCount === 'number' && (
            <span>
              Hiển thị{' '}
              <strong className="text-slate-800 academic-tabular">{resultCount.toLocaleString('vi-VN')}</strong>
              {typeof totalCount === 'number' && totalCount !== resultCount && (
                <>
                  {' '}/ <span className="academic-tabular">{totalCount.toLocaleString('vi-VN')}</span>
                </>
              )}{' '}
              {itemLabel}
            </span>
          )}
          {activeTotalCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] border border-blue-200 font-semibold">
              Đang lọc: {activeTotalCount} điều kiện
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {advancedFields.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {showAdvanced ? 'Ẩn lọc nâng cao' : 'Lọc nâng cao'}
              {activeAdvancedCount > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.2 rounded-full bg-[#1E3A8A] text-white text-[10px]">
                  {activeAdvancedCount}
                </span>
              )}
            </button>
          )}

          {extraActions}

          <button
            type="button"
            onClick={handleClear}
            disabled={activeTotalCount === 0 && !isDirty}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            <span>Xóa bộ lọc</span>
          </button>

          <button
            type="submit"
            className="h-8 px-3.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <IconSearch className="w-3.5 h-3.5" />
            <span>Áp dụng bộ lọc</span>
          </button>
        </div>
      </div>
    </form>
  );
};

export default FilterBar;
