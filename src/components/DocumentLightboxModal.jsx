import React, { useState, useEffect } from 'react';
import { getImageUrl } from '../utils/formatters';
import { IconXCircle } from './Icons';

export const DocumentLightboxModal = ({ isOpen, onClose, fileUrl, title }) => {
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !fileUrl) return null;

  const isImage = /\.(jpe?g|png|gif|webp)$/i.test(fileUrl);
  const isPdf = /\.pdf$/i.test(fileUrl);
  const fullUrl = getImageUrl(fileUrl);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-slate-950/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      {/* Floating Card with ALL 4 BORDERS fully visible on screen */}
      <div
        className="relative max-w-[88vw] max-h-[85vh] bg-slate-900/95 border-2 border-purple-500/60 rounded-3xl shadow-[0_0_50px_rgba(168,85,247,0.35)] overflow-hidden flex flex-col items-center glass-panel transition-all duration-300 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="w-full flex items-center justify-between px-6 py-3 border-b border-slate-800/80 bg-slate-950/90 text-white flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 font-bold text-sm">
              👁️
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-wide truncate max-w-md">
                {title || 'Xem Trước File Minh Chứng'}
              </h3>
              <p className="text-[10px] text-slate-400 font-mono">
                {isImage ? 'Định dạng: Hình ảnh (Image)' : isPdf ? 'Định dạng: Tài liệu PDF' : 'Tệp đính kèm'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-600 text-slate-300 hover:text-white transition-all border border-slate-700 cursor-pointer flex items-center space-x-1.5 px-3 text-xs font-semibold"
            title="Đóng (Esc)"
          >
            <span>Đóng</span>
            <IconXCircle className="w-4 h-4" />
          </button>
        </div>

        {/* Content Viewer Body - Strictly Constrained to fit within border */}
        <div className="p-3 sm:p-4 flex-1 flex justify-center items-center overflow-auto bg-slate-950/80 w-full max-h-[58vh]">
          {isImage ? (
            <img
              src={fullUrl}
              alt="Preview"
              onClick={() => setIsZoomed(!isZoomed)}
              className={`object-contain rounded-2xl shadow-2xl transition-all duration-300 cursor-zoom-in ${
                isZoomed 
                  ? 'max-w-none max-h-none w-auto h-auto scale-105' 
                  : 'max-w-full max-h-[52vh] w-auto h-auto'
              }`}
              title="Click để Phóng to / Thu nhỏ"
            />
          ) : isPdf ? (
            <iframe
              src={fullUrl}
              title="PDF Preview"
              className="w-[75vw] max-w-4xl h-[52vh] rounded-2xl border border-slate-800"
            />
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              Không thể xem trực tiếp định dạng file này trong trình duyệt. Vui lòng bấm nút mở ở tab mới.
            </div>
          )}
        </div>

        {/* Action Controls Bar - Flex-shrink-0 so bottom border is always 100% visible */}
        <div className="w-full flex items-center justify-between px-6 py-3 border-t border-slate-800/80 bg-slate-950/90 text-xs font-semibold gap-4 flex-shrink-0">
          <div className="flex items-center space-x-2">
            {isImage && (
              <button
                type="button"
                onClick={() => setIsZoomed(!isZoomed)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 flex items-center space-x-1.5 transition-all cursor-pointer"
              >
                <span>{isZoomed ? '🔍 Thu nhỏ kích thước' : '🔍 Phóng to ảnh'}</span>
              </button>
            )}
            <a
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white font-bold flex items-center space-x-2 shadow-lg shadow-purple-600/30 transition-all"
            >
              <span>↗️ Mở tệp gốc / Tải về</span>
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition-all cursor-pointer"
          >
            Đóng Xem Trước
          </button>
        </div>
      </div>
    </div>
  );
};
