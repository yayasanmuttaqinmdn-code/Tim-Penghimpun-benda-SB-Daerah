import React from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Database, 
  FileSpreadsheet, 
  RefreshCw,
  FolderOpen,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Users,
  Settings,
  Receipt,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PondokLogo from './PondokLogo';

interface SidebarNavProps {
  currentTab: string;
  onChangeTab: (tab: string) => void;
  syncStatus: 'synced' | 'pending' | 'offline';
  totalCount: number;
  isOpen: boolean; // Mobile open state OR Desktop visible state
  setIsOpen: (isOpen: boolean) => void;
  isCollapsed: boolean; // Desktop collapsed state (icon-only rail)
  setIsCollapsed: (isCollapsed: boolean) => void;
  userRole?: 'admin' | 'viewer';
  onSwitchToAdmin?: () => void;
  onSwitchToViewer?: () => void;
}

export default function SidebarNav({
  currentTab,
  onChangeTab,
  totalCount,
  isOpen,
  setIsOpen,
  isCollapsed,
  setIsCollapsed,
  userRole = 'viewer',
  onSwitchToAdmin,
  onSwitchToViewer
}: SidebarNavProps) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'input', label: 'Input Aset', icon: PlusCircle },
    { id: 'database', label: 'Lihat & Cari', icon: Database },
    { id: 'sppt-pbb', label: 'SPPT PBB', icon: Receipt },
    { id: 'baliknama', label: 'Balik Nama', icon: RefreshCw },
    { id: 'pinjamberkas', label: 'Pinjam Berkas', icon: FolderOpen },
    { id: 'export', label: 'Ekspor', icon: FileSpreadsheet },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  const handleTabClick = (tabId: string) => {
    onChangeTab(tabId);
    // Auto-close on mobile when tab is clicked
    if (window.innerWidth < 1024) {
      setIsOpen(false);
    }
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between bg-slate-950/74 dark:bg-slate-900 backdrop-blur-xl text-white select-none transition-colors duration-200">
      {/* UPPER PART */}
      <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden pt-4 px-3 space-y-4">
        {/* Header & Logo */}
        <div className="flex items-center justify-between pb-3 border-b border-white/15 dark:border-slate-800 min-h-[48px]">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-8 h-8 flex-shrink-0 bg-gradient-to-br from-amber-400 to-amber-600 dark:bg-none dark:bg-slate-100 rounded-lg flex items-center justify-center font-black text-md shadow-md text-slate-950 dark:text-sky-900 ring-1 ring-amber-200/50 dark:ring-0">
              T
            </div>
            <div className="leading-tight">
              <h2 className="text-[11px] font-black tracking-wide text-white uppercase">TIM BENDA SB</h2>
              <p className="text-[8px] text-amber-400 dark:text-sky-400 font-black tracking-wider leading-none mt-0.5 uppercase">DAERAH MADIUN</p>
            </div>
          </div>

          {/* Mobile close button (X) */}
          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-white/10 dark:hover:bg-slate-800 rounded-lg text-slate-300 hover:text-amber-400 dark:text-sky-200 dark:hover:text-white transition-all cursor-pointer lg:hidden"
            title="Tutup Menu"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Navigation Items list */}
        <nav className="space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`relative w-full flex items-center py-2.5 px-3 rounded-xl transition-all duration-150 cursor-pointer text-left focus:outline-none ${
                  isActive 
                    ? 'bg-gradient-to-r from-amber-500/95 to-amber-600/85 dark:bg-none dark:bg-sky-600 text-slate-950 dark:text-white font-black shadow-[0_6px_20px_-6px_rgba(245,158,11,0.55)] border border-amber-300/60 dark:border-r-4 dark:border-y-0 dark:border-l-0 dark:border-sky-400' 
                    : 'text-slate-300 hover:bg-white/10 dark:hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 flex-shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                
                <span className="text-xs tracking-wide whitespace-nowrap ml-3 font-semibold">
                  {tab.label}
                </span>
                
                {/* Badge count for database records */}
                {tab.id === 'database' && totalCount > 0 && (
                  <span className="absolute right-3 bg-rose-600 text-white font-extrabold text-[9px] rounded-full h-4 min-w-[18px] px-1 flex items-center justify-center border border-slate-900 dark:border-slate-800 shadow-xs">
                    {totalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* LOWER PART / FOOTER SECTION */}
      <div className="p-3 border-t border-white/15 dark:border-slate-800 bg-black/25 dark:bg-slate-950/60 space-y-2.5">
        {/* Role Status and Quick Switch */}
        {userRole === 'admin' ? (
          <div className="p-2 rounded-xl bg-white/10 dark:bg-slate-900/80 border border-white/15 dark:border-slate-800 flex items-center justify-between gap-1.5 shadow-2xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-2 h-2 rounded-full shrink-0 bg-amber-400 animate-pulse" />
              <div className="truncate">
                <span className="block text-[9px] font-black uppercase text-amber-300 dark:text-slate-400 leading-none">
                  Mode Admin
                </span>
                <span className="text-[8px] text-slate-300 dark:text-slate-500 font-medium">
                  Akses Penuh
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onSwitchToViewer}
              className="px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer shrink-0"
              title="Kembali ke Mode Tamu"
            >
              Keluar
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center py-0.5">
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="w-full py-2 px-3 bg-white/10 dark:bg-sky-950/70 hover:bg-amber-500 hover:text-slate-950 text-amber-400 dark:text-amber-300 rounded-xl transition-all cursor-pointer border border-white/15 dark:border-slate-800 shadow-xs flex items-center justify-center gap-2 active:scale-95"
              title="Mode Terkunci (Mode Tamu) — Klik untuk Buka dengan PIN Admin"
            >
              <Lock className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        <div className="space-y-1 w-full">
          <div className="flex items-center justify-between text-[10px] text-slate-300 dark:text-sky-400 leading-tight">
            <span className="font-semibold">Sistem Status</span>
            <span className="font-mono text-[9px] bg-white/10 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-white/15 dark:border-slate-700 text-amber-300 dark:text-white font-bold">v2.0</span>
          </div>
          <p className="text-[9px] text-slate-400 leading-normal font-medium">
            Sistem Informasi Manajemen data aset Daerah Madiun
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. MOBILE BACKDROP & DRAWER */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-55 w-64 shadow-2xl lg:hidden flex flex-col border-r border-white/15 dark:border-r-4 dark:border-sky-950"
            >
              {navContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* 2. DESKTOP PERMANENT / TOGGLEABLE IN-FLOW SIDEBAR (NEVER OVERLAPS CONTENT) */}
      <aside
        className={`hidden lg:flex flex-col flex-shrink-0 h-screen transition-all duration-250 ease-in-out border-r border-white/15 dark:border-r-4 dark:border-slate-800 shadow-[6px_0_32px_-12px_rgba(2,6,23,0.5)] dark:shadow-none z-20 ${
          isOpen ? 'w-64' : 'w-0 overflow-hidden border-r-0'
        }`}
      >
        <div className="w-64 h-full flex flex-col">
          {navContent}
        </div>
      </aside>
    </>
  );
}
