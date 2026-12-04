import React from 'react';
import { getStudentStatusBadge, getReviewStatusBadge } from '../utils/formatters';

export const StudentStatusBadge = ({ status }) => {
  const badge = getStudentStatusBadge(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.color}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {badge.label}
    </span>
  );
};

export const ReviewStatusBadge = ({ status }) => {
  const badge = getReviewStatusBadge(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.color}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {badge.label}
    </span>
  );
};

export const ActiveBadge = ({ isActive }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
        isActive
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isActive ? 'bg-emerald-600' : 'bg-rose-600'}`} />
      {isActive ? 'Đang hoạt động' : 'Tạm khóa'}
    </span>
  );
};
