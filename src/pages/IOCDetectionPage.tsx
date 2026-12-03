import React, { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { SeverityBadge } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import type { IOCType, SeverityLevel } from '../types/forensics';
import { formatTimestampUTC } from '../utils/forensicEngine';

export const IOCDetectionPage: React.FC = () => {
  const { iocs, pushToast } = useForensics();
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | IOCType>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredIOCs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return iocs.filter((ioc) => {
      if (severityFilter !== 'All' && ioc.severity !== severityFilter) return false;
      if (typeFilter !== 'All' && ioc.type !== typeFilter) return false;
      if (
        q &&
        !ioc.value.toLowerCase().includes(q) &&
        !ioc.threatCategory.toLowerCase().includes(q) &&
        !ioc.evidenceName.toLowerCase().includes(q) &&
        !ioc.caseId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [iocs, severityFilter, typeFilter, query]);

  const countsBySeverity = useMemo(() => {
    const map: Record<SeverityLevel, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    iocs.forEach((i) => {
      map[i.severity]++;
    });
    return map;
  }, [iocs]);

  const copyValue = async (id: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(id);
      pushToast({
        type: 'info',
        title: 'IOC Copied',
        message: `${val.slice(0, 42)} copied to clipboard.`,
      });
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Severity Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(['Critical', 'High', 'Medium', 'Low'] as SeverityLevel[]).map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSeverityFilter((prev) => (prev === sev ? 'All' : sev))}
            className={`glass-panel rounded-xl p-4 text-left transition-colors cursor-pointer ${
              severityFilter === sev ? 'border-cyan-400/60 bg-cyan-500/10' : ''
            }`}
          >
            <SeverityBadge severity={sev} />
            <div className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {countsBySeverity[sev]}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {severityFilter === sev ? 'Active filter (click to clear)' : 'Click to filter'}
            </p>
          </button>
        ))}
      </section>

      {/* Filter & Search Bar */}
      <section className="glass-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 dark:bg-slate-900/80 p-1 border border-slate-300/60 dark:border-slate-800">
            {(['All', 'IP Address', 'Domain', 'File Hash', 'Command / Script'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === tp
                    ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tp}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search IP, domain, hash, or case ID…"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* IOC Data Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-4">Severity</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Indicator Value</th>
                <th className="py-3 px-3">Classification</th>
                <th className="py-3 px-3">Source Artifact</th>
                <th className="py-3 px-3 text-right">Confidence</th>
                <th className="py-3 pl-3 text-right">First Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
              {filteredIOCs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No Indicators of Compromise match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredIOCs.map((ioc) => (
                  <tr
                    key={ioc.id}
                    className="hover:bg-slate-100/60 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <SeverityBadge severity={ioc.severity} />
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap font-medium">
                      {ioc.type}
                    </td>
                    <td className="py-3 px-3 max-w-[280px]">
                      <div className="flex items-center gap-1.5">
                        <code className="truncate font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                          {ioc.value}
                        </code>
                        <button
                          type="button"
                          onClick={() => void copyValue(ioc.id, ioc.value)}
                          aria-label={`Copy ${ioc.value}`}
                          className="rounded p-1 text-slate-400 hover:text-cyan-400 shrink-0 cursor-pointer"
                        >
                          {copiedId === ioc.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {ioc.context}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                      {ioc.threatCategory}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        {ioc.evidenceName}
                      </span>
                      <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                        ({ioc.caseId})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {ioc.confidence}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatTimestampUTC(ioc.firstSeen)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
