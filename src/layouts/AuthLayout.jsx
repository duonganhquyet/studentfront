import React from 'react';
import { Outlet } from 'react-router-dom';
import { IconShield } from '../components/Icons';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100 font-sans relative overflow-hidden">
      {/* Dynamic Background Effects */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl animate-pulse-glow" />
      
      <div className="relative z-10 w-full max-w-md">
        {/* Logo & Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-teal-400 shadow-xl shadow-indigo-500/20 mb-4">
            <IconShield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Hệ Thống Quản Lý Học Vụ</h1>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-semibold">Multi-School Academic Portal</p>
        </div>

        {/* Auth Box Container */}
        <div className="glass-panel p-8 rounded-3xl shadow-2xl border border-slate-800">
          <Outlet />
        </div>

        <div className="mt-8 text-center text-xs text-slate-500 font-mono">
          © 2026 Student Academic Management System
        </div>
      </div>
    </div>
  );
};
