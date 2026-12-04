/**
 * Tiện ích chuẩn hóa & lọc dữ liệu phía Client (dành cho các danh sách tải gọn từ API).
 */

export const normalizeText = (value) =>
  String(value ?? '')
    .toLowerCase()
    .trim();

export const matchesKeyword = (fields, keyword) => {
  const kw = normalizeText(keyword);
  if (!kw) return true;
  return fields.some((f) => normalizeText(f).includes(kw));
};

export const matchesDateRange = (dateValue, fromDate, toDate) => {
  if (!fromDate && !toDate) return true;
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;

  if (fromDate) {
    const start = new Date(`${fromDate}T00:00:00`);
    if (d < start) return false;
  }
  if (toDate) {
    const end = new Date(`${toDate}T23:59:59.999`);
    if (d > end) return false;
  }
  return true;
};

export const matchesNumberRange = (numValue, minStr, maxStr) => {
  const hasMin = minStr !== '' && minStr !== null && minStr !== undefined;
  const hasMax = maxStr !== '' && maxStr !== null && maxStr !== undefined;
  if (!hasMin && !hasMax) return true;
  if (numValue === null || numValue === undefined || numValue === '') return false;
  const num = Number(numValue);
  if (Number.isNaN(num)) return false;
  if (hasMin && num < Number(minStr)) return false;
  if (hasMax && num > Number(maxStr)) return false;
  return true;
};

export const sortItems = (items, sortValue, accessors) => {
  if (!sortValue || !accessors) return items;
  const [field, dir = 'asc'] = sortValue.split(':');
  const getter = accessors[field];
  if (!getter) return items;

  const mult = dir === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const va = getter(a);
    const vb = getter(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;

    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * mult;
    }
    if (va instanceof Date && vb instanceof Date) {
      return (va.getTime() - vb.getTime()) * mult;
    }
    return String(va).localeCompare(String(vb), 'vi', { numeric: true, sensitivity: 'base' }) * mult;
  });
};
