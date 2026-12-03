import React from 'react';

interface CyberTriageLogoProps {
  compact?: boolean;
}

export const CyberTriageLogo: React.FC<CyberTriageLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/20 via-slate-900 to-orange-500/20 border border-cyan-400/35 shadow-sm">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 5.8V11.6C4.5 16.55 7.7 21.05 12 22.3C16.3 21.05 19.5 16.55 19.5 11.6V5.8L12 2.5Z"
            stroke="#22D3EE"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11.5" r="3.2" stroke="#F97316" strokeWidth="1.6" />
          <path d="M12 6.8V8.3M12 14.7V16.2M7.3 11.5H8.8M15.2 11.5H16.7" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
          Cyber<span className="text-cyan-600 dark:text-cyan-400">Triage</span>
        </span>
      )}
    </div>
  );
};
