import React, { useMemo, useState } from 'react';
import { ArrowDownUp, CheckCircle2, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { SeverityBadge } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import type { FindingDisposition, SeverityLevel } from '../types/forensics';
import { formatTimestampUTC } from '../utils/forensicEngine';

export const ThreatPrioritizationPage: React.FC = () => {
  const { findings, updateFindingDisposition } = useForensics();
  const [sortOrder, setSortOrder] = useState<'score-desc' | 'score-asc' | 'recent'>('score-desc');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [expandedId, setExpandedId] = useState<string | null>(findings[0]?.id || null);

  const sortedFindings = useMemo(() => {
    const filtered =
      severityFilter === 'All'
        ? findings
        : findings.filter((f) => f.severity === severityFilter);

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'score-desc') return b.riskScore - a.riskScore;
      if (sortOrder === 'score-asc') return a.riskScore - b.riskScore;
      return new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime();
    });
  }, [findings, severityFilter, sortOrder]);

  return (
    <div className="space-y-6">
      {/* Scoring Methodology & Controls */}
      <div className="glass-panel rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Explainable Risk Scoring &amp; Triage Queue
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Findings are prioritized on a 0–100 scale combining execution signature, IOC reputation,
            entropy, and persistence signals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-900/80 p-1 border border-slate-300/60 dark:border-slate-800">
            {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  severityFilter === sev
                    ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ArrowDownUp className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Sort prioritized findings"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="score-desc">Risk Score (High to Low)</option>
              <option value="score-asc">Risk Score (Low to High)</option>
              <option value="recent">Most Recently Detected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Findings List */}
      <div className="space-y-4">
        {sortedFindings.length === 0 ? (
          <div className="glass-panel rounded-xl p-10 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              No findings match this severity filter
            </p>
          </div>
        ) : (
          sortedFindings.map((finding) => {
            const isExpanded = expandedId === finding.id;
            const scoreColor =
              finding.riskScore >= 85
                ? 'text-orange-600 dark:text-orange-400'
                : finding.riskScore >= 65
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-cyan-600 dark:text-cyan-400';

            return (
              <article key={finding.id} className="glass-panel rounded-xl overflow-hidden">
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                      <SeverityBadge severity={finding.severity} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-cyan-600 dark:text-cyan-400">{finding.caseId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{finding.mitreTechnique}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTimestampUTC(finding.detectedAt)}</span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {finding.title}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {finding.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-5 shrink-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800 pt-4 lg:pt-0">
                    <div>
                      <label htmlFor={`disp-${finding.id}`} className="sr-only">
                        Disposition
                      </label>
                      <select
                        id={`disp-${finding.id}`}
                        value={finding.disposition}
                        onChange={(e) =>
                          updateFindingDisposition(finding.id, e.target.value as FindingDisposition)
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="Unreviewed">Unreviewed</option>
                        <option value="Confirmed Threat">Confirmed Threat</option>
                        <option value="Mitigated">Mitigated</option>
                        <option value="False Positive">False Positive</option>
                      </select>
                    </div>

                    <div className="text-right">
                      <div className={`font-mono text-2xl font-bold tabular-nums ${scoreColor}`}>
                        {finding.riskScore}
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          /100
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Risk Score</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : finding.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'Hide Rationale' : 'Explain Score'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Explainable Score Breakdown */}
                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800/90 bg-slate-100/50 dark:bg-[#060d1c]/75 p-5 sm:p-6 space-y-5">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Explainable Risk Score Factor Breakdown
                      </h4>
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {finding.scoreFactors.map((factor) => {
                          const pct = Math.round((factor.points / factor.maxPoints) * 100);
                          return (
                            <div
                              key={factor.label}
                              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#091326] p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  {factor.label}
                                </span>
                                <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                                  +{factor.points}/{factor.maxPoints} pts
                                </span>
                              </div>
                              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className="h-full bg-gradient-to-r from-cyan-500 to-orange-500"
                                />
                              </div>
                              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {factor.reason}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                      <div className="flex items-start gap-2.5 text-xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            Recommended Containment:{' '}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {finding.recommendation}
                          </span>
                        </div>
                      </div>
                      {finding.relatedIOCs.length > 0 && (
                        <div className="font-mono text-[11px] text-cyan-700 dark:text-cyan-300 shrink-0">
                          IOCs: {finding.relatedIOCs.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
