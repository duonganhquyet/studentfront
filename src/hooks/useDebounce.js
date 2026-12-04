import { useState, useEffect } from 'react';

/**
 * Trì hoãn cập nhật giá trị tìm kiếm để tránh gửi API liên tục trên từng phím gõ.
 */
export const useDebounce = (value, delay = 350) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
