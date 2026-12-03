import React from 'react';
import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import type { CaseStatus, SeverityLevel } from '../types/forensics';

export const SeverityBadge: React.FC<{ severity: SeverityLevel }> = ({ severity }) => {
  const styles: Record<SeverityLevel, { text: string; icon: React.ReactNode }> = {
    Critical: {
      text: 'text-orange-600 dark:text-orange-400',
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    High: {
      text: 'text-amber-600 dark:text-amber-400',
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Medium: {
      text: 'text-cyan-600 dark:text-cyan-400',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    Low: {
      text: 'text-slate-600 dark:text-slate-400',
      icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const current = styles[severity];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${current.text}`}>
      {current.icon}
      <span>{severity}</span>
    </span>
  );
};

export const StatusLabel: React.FC<{ status: CaseStatus }> = ({ status }) => {
  const map: Record<CaseStatus, string> = {
    Escalated: 'text-orange-600 dark:text-orange-400',
    'In Triage': 'text-cyan-600 dark:text-cyan-400',
    Open: 'text-sky-600 dark:text-sky-300',
    Closed: 'text-emerald-600 dark:text-emerald-400',
  };

  return (
    <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${map[status]}`}>
      {status}
    </span>
  );
};
