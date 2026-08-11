import React from 'react';
import { getStudentStatusBadge, getReviewStatusBadge } from '../utils/formatters';

export const StudentStatusBadge = ({ status }) => {
  const badge = getStudentStatusBadge(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${badge.color}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse" />
      {badge.label}
    </span>
  );
};

export const ReviewStatusBadge = ({ status }) => {
  const badge = getReviewStatusBadge(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${badge.color}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {badge.label}
    </span>
  );
};

export const ActiveBadge = ({ isActive }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
        isActive
          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {isActive ? 'Hoạt động' : 'Tạm khóa'}
    </span>
  );
};
