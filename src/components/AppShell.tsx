import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  FileSearch,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Radar,
  Settings,
  ShieldAlert,
  UploadCloud,
  X,
} from 'lucide-react';
import { CyberTriageLogo } from './CyberTriageLogo';
import { useForensics } from '../context/ForensicContext';
import type { PageId } from '../types/forensics';

const AVATAR_SRC = '/src/assets/images/investigator_avatar_1796306056211.jpg';

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Evidence Upload', icon: UploadCloud },
  { id: 'analysis', label: 'Forensic Analysis', icon: FileSearch },
  { id: 'iocs', label: 'IOC Detection', icon: Radar },
  { id: 'prioritization', label: 'Threat Prioritization', icon: ShieldAlert },
  { id: 'reports', label: 'Investigation Report', icon: FileText },
  { id: 'cases', label: 'Case Management', icon: Briefcase },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentPage,
    setCurrentPage,
    cases,
    activeCaseId,
    setActiveCaseId,
    profile,
    logout,
    findings,
  } = useForensics();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === currentPage) || NAV_ITEMS[0];
  const criticalCount = findings.filter((f) => f.severity === 'Critical' && f.disposition !== 'False Positive').length;

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 py-2">
          <CyberTriageLogo />
        </div>

        <nav aria-label="Primary navigation" className="mt-6 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-600 dark:text-cyan-400' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'prioritization' && criticalCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400 tabular-nums">
                    {criticalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 dark:border-slate-800/80 pt-4">
        <div className="flex items-center gap-3 px-2">
          <div className="relative h-9 w-9 rounded-full overflow-hidden border border-cyan-500/30 bg-slate-800 shrink-0">
            <img
              src={AVATAR_SRC}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {profile.name}
            </p>
            <p className="truncate text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {profile.badgeId}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="forensic-canvas min-h-screen text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-[#070f20]/90 backdrop-blur-xl sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full bg-white dark:bg-[#070f20] border-r border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#060d1c]/85 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
                CyberTriage
              </span>
              <span className="hidden sm:inline text-slate-400 dark:text-slate-600">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <label htmlFor="active-case-select" className="sr-only">
                Active Case
              </label>
              <select
                id="active-case-select"
                value={activeCaseId}
                onChange={(e) => setActiveCaseId(e.target.value)}
                className="max-w-[240px] truncate rounded-lg border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0b152a] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate(currentPage === 'upload' ? 'cases' : 'upload')}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              <span>{currentPage === 'upload' ? 'Manage Cases' : 'Import Evidence'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
