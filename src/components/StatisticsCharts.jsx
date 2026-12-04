import React, { useState } from 'react';

const DEFAULT_PALETTE = [
  '#1E3A8A', // Heritage Navy
  '#059669', // Emerald
  '#D97706', // Amber
  '#DC2626', // Rose/Red
  '#2563EB', // Royal Blue
  '#7C3AED', // Violet
  '#0891B2', // Cyan
  '#64748B', // Slate
];

/**
 * Biểu đồ tròn (Donut Chart) trực quan bằng SVG với chú thích và tương tác hover.
 */
export const DonutChartCard = ({
  title,
  subtitle,
  data = [], // [{ label, value, color? }]
  centerLabel = 'Tổng',
  emptyText = 'Chưa có dữ liệu thống kê',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  const radius = 64;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = data.map((item, idx) => {
    const value = Number(item.value) || 0;
    const percent = total > 0 ? value / total : 0;
    const dashArray = `${percent * circumference} ${circumference}`;
    const dashOffset = -cumulativePercent * circumference;
    cumulativePercent += percent;
    return {
      ...item,
      value,
      percent,
      color: item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
      dashArray,
      dashOffset,
    };
  });

  const activeItem = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400">{emptyText}</div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* SVG Donut */}
          <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              {segments.map((seg, idx) =>
                seg.value > 0 ? (
                  <circle
                    key={seg.label}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredIdx === idx ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                ) : null
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-2xl font-extrabold text-slate-900 academic-tabular">
                {(activeItem ? activeItem.value : total).toLocaleString('vi-VN')}
              </span>
              <span className="text-[11px] font-medium text-slate-500 truncate max-w-[100px]">
                {activeItem ? activeItem.label : centerLabel}
              </span>
              {activeItem && (
                <span className="text-[10px] font-bold text-[#1E3A8A] academic-tabular">
                  {(activeItem.percent * 100).toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 w-full space-y-2">
            {segments.map((seg, idx) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-default ${
                  hoveredIdx === idx ? 'bg-slate-100' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-slate-700 font-medium truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-2 academic-tabular">
                  <span className="font-bold text-slate-900">{seg.value.toLocaleString('vi-VN')}</span>
                  <span className="text-[11px] text-slate-400 w-11 text-right">
                    {(seg.percent * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Biểu đồ cột ngang / dọc trực quan với chú thích và thanh tiến độ rõ ràng.
 */
export const BarChartCard = ({
  title,
  subtitle,
  data = [], // [{ label, value, color?, sublabel? }]
  orientation = 'vertical', // 'vertical' | 'horizontal'
  valueSuffix = '',
  emptyText = 'Chưa có dữ liệu thống kê',
}) => {
  const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {data.length === 0 || maxVal === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400">{emptyText}</div>
      ) : orientation === 'horizontal' ? (
        <div className="space-y-3">
          {data.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = maxVal > 0 ? Math.max((val / maxVal) * 100, val > 0 ? 3 : 0) : 0;
            const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 truncate pr-2" title={item.label}>
                    {item.label}
                  </span>
                  <span className="font-bold text-slate-900 academic-tabular shrink-0">
                    {val.toLocaleString('vi-VN')}
                    {valueSuffix}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pt-2">
          <div className="flex items-end justify-between gap-2 h-48 border-b border-slate-200 pb-2 px-1">
            {data.map((item, idx) => {
              const val = Number(item.value) || 0;
              const pct = maxVal > 0 ? Math.max((val / maxVal) * 100, val > 0 ? 6 : 0) : 0;
              const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
              return (
                <div
                  key={item.label}
                  className="flex-1 flex flex-col items-center justify-end h-full group min-w-0"
                  title={`${item.label}: ${val.toLocaleString('vi-VN')}${valueSuffix}`}
                >
                  <span className="text-[11px] font-bold text-slate-700 academic-tabular mb-1">
                    {val > 0 ? `${val.toLocaleString('vi-VN')}${valueSuffix}` : '0'}
                  </span>
                  <div className="w-full max-w-[40px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-500 group-hover:opacity-85"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-start justify-between gap-2 pt-2 px-1">
            {data.map((item) => (
              <div key={item.label} className="flex-1 text-center min-w-0">
                <span className="text-[11px] font-semibold text-slate-600 block truncate" title={item.label}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Biểu đồ xu hướng theo thời gian (Multi-series grouped bars + interactive tooltip).
 */
export const TrendChartCard = ({
  title,
  subtitle,
  data = [], // [{ label, series1, series2, series3 }]
  seriesConfig = [
    { key: 'series1', label: 'Dữ liệu 1', color: '#1E3A8A' },
    { key: 'series2', label: 'Dữ liệu 2', color: '#D97706' },
    { key: 'series3', label: 'Dữ liệu 3', color: '#059669' },
  ],
  emptyText = 'Chưa có dữ liệu phát sinh trong khoảng thời gian này',
}) => {
  const [activeIdx, setActiveIdx] = useState(null);

  const maxVal = Math.max(
    ...data.flatMap((d) => seriesConfig.map((s) => Number(d[s.key]) || 0)),
    0
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {seriesConfig.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {data.length === 0 || maxVal === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">{emptyText}</div>
      ) : (
        <div className="relative">
          <div className="flex items-end justify-between gap-2 sm:gap-3 h-52 border-b border-slate-200 pb-2 px-1">
            {data.map((point, idx) => (
              <div
                key={point.label}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className={`flex-1 h-full flex items-end justify-center gap-1 rounded-t-lg px-1 transition-colors relative ${
                  activeIdx === idx ? 'bg-slate-50' : ''
                }`}
              >
                {/* Hover tooltip */}
                {activeIdx === idx && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-10 bg-slate-900 text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                    <div className="font-bold text-blue-200 mb-0.5">{point.label}</div>
                    {seriesConfig.map((s) => (
                      <div key={s.key} className="flex items-center justify-between gap-3">
                        <span className="text-slate-300">{s.label}:</span>
                        <span className="font-bold academic-tabular">
                          {(Number(point[s.key]) || 0).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {seriesConfig.map((s) => {
                  const val = Number(point[s.key]) || 0;
                  const pct = maxVal > 0 ? Math.max((val / maxVal) * 100, val > 0 ? 5 : 0) : 0;
                  return (
                    <div key={s.key} className="flex-1 max-w-[18px] h-full flex items-end">
                      <div
                        className="w-full rounded-t-sm transition-all duration-500"
                        style={{ height: `${pct}%`, backgroundColor: s.color }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 sm:gap-3 pt-2 px-1">
            {data.map((point) => (
              <div key={point.label} className="flex-1 text-center min-w-0">
                <span className="text-[11px] font-semibold text-slate-600 block truncate">
                  {point.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
