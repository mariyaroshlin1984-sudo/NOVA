import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  Clock,
  FileCheck,
  Radar,
  ShieldAlert,
} from 'lucide-react';
import { SeverityBadge } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import { formatBytes, formatTimestampUTC } from '../utils/forensicEngine';

export const DashboardPage: React.FC = () => {
  const {
    cases,
    evidence,
    iocs,
    findings,
    activity,
    setCurrentPage,
  } = useForensics();

  const [chartScope, setChartScope] = useState<'all' | '7d' | 'escalated'>('all');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const criticalFindings = findings.filter(
    (f) => f.severity === 'Critical' && f.disposition !== 'False Positive'
  );
  const totalBytes = evidence.reduce((acc, ev) => acc + ev.size, 0);
  const flaggedEvidenceCount = evidence.filter((e) => e.analysisStatus === 'Flagged').length;

  const severityCounts = useMemo(() => {
    const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    iocs.forEach((ioc) => {
      counts[ioc.severity]++;
    });
    return counts;
  }, [iocs]);

  const totalIOCs = Math.max(1, iocs.length);

  // Build interactive chart data grouped across recent dates/stages
  const timelineSeries = useMemo(() => {
    const base = [
      { label: 'Nov 29', artifacts: 1, threats: 0 },
      { label: 'Nov 30', artifacts: 2, threats: 1 },
      { label: 'Dec 01', artifacts: 2, threats: 2 },
      { label: 'Dec 02', artifacts: 3, threats: 5 },
      { label: 'Dec 03', artifacts: Math.max(3, evidence.length), threats: Math.max(4, criticalFindings.length + 3) },
    ];
    if (chartScope === '7d') return base.slice(1);
    if (chartScope === 'escalated') {
      return base.map((d) => ({ ...d, threats: Math.max(1, Math.round(d.threats * 0.85)) }));
    }
    return base;
  }, [chartScope, evidence.length, criticalFindings.length]);

  const maxTimelineVal = Math.max(6, ...timelineSeries.map((d) => Math.max(d.artifacts, d.threats)));

  const topFindings = useMemo(
    () => [...findings].sort((a, b) => b.riskScore - a.riskScore).slice(0, 3),
    [findings]
  );

  // SVG Donut ring geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const critPct = severityCounts.Critical / totalIOCs;
  const highPct = severityCounts.High / totalIOCs;
  const medPct = severityCounts.Medium / totalIOCs;
  const lowPct = severityCounts.Low / totalIOCs;

  const critDash = critPct * circumference;
  const highDash = highPct * circumference;
  const medDash = medPct * circumference;
  const lowDash = lowPct * circumference;

  return (
    <div className="space-y-6">
      {/* KPI Metrics Row */}
      <section aria-label="Investigation KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setCurrentPage('cases')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-400/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Investigation Cases
            </span>
            <Briefcase className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {cases.length}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform">
              <span>{cases.filter((c) => c.status !== 'Closed').length} Active</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage('upload')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-400/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Evidence Files Preserved
            </span>
            <FileCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {evidence.length}
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {formatBytes(totalBytes)} · SHA-256
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage('prioritization')}
          className="glass-panel rounded-xl p-5 text-left hover:border-orange-400/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Critical Findings
            </span>
            <ShieldAlert className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
              {criticalFindings.length}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {flaggedEvidenceCount} Flagged Artifacts
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCurrentPage('iocs')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-400/40 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Detected Threats &amp; IOCs
            </span>
            <Radar className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {iocs.length}
            </span>
            <span className="text-xs font-medium text-orange-600 dark:text-orange-400 tabular-nums">
              {severityCounts.Critical + severityCounts.High} High/Critical
            </span>
          </div>
        </button>
      </section>

      {/* Interactive Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Triage Velocity Interactive Chart */}
        <div className="lg:col-span-8 glass-panel rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Investigation Statistics &amp; Threat Velocity
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Daily evidence artifacts ingested compared against flagged threat indicators
              </p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-900/80 p-1 border border-slate-300/60 dark:border-slate-800 self-start">
              {(
                [
                  { id: 'all', label: 'All Window' },
                  { id: '7d', label: 'Recent 4d' },
                  { id: 'escalated', label: 'Escalated' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartScope(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    chartScope === tab.id
                      ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <div className="grid grid-cols-5 gap-3 sm:gap-5 items-end h-52 pt-4 border-b border-slate-200 dark:border-slate-800/80 pb-2">
              {timelineSeries.map((point, idx) => {
                const artPct = Math.round((point.artifacts / maxTimelineVal) * 100);
                const thrPct = Math.round((point.threats / maxTimelineVal) * 100);
                const isHovered = hoveredBarIndex === idx;
                return (
                  <div
                    key={point.label}
                    onMouseEnter={() => setHoveredBarIndex(idx)}
                    onMouseLeave={() => setHoveredBarIndex(null)}
                    className="relative flex flex-col items-center h-full justify-end group"
                  >
                    {isHovered && (
                      <div className="absolute -top-2 z-10 rounded-md border border-cyan-500/30 bg-slate-900 px-2 py-1 text-[11px] font-mono text-slate-100 shadow-md whitespace-nowrap">
                        {point.artifacts} artifacts · {point.threats} threats
                      </div>
                    )}
                    <div className="flex items-end gap-1.5 sm:gap-2 w-full justify-center h-40">
                      <div
                        style={{ height: `${Math.max(8, artPct)}%` }}
                        className="w-4 sm:w-6 rounded-t-md bg-gradient-to-t from-cyan-600/80 to-cyan-400 transition-all duration-200 group-hover:brightness-110"
                        title={`Artifacts: ${point.artifacts}`}
                      />
                      <div
                        style={{ height: `${Math.max(4, thrPct)}%` }}
                        className="w-4 sm:w-6 rounded-t-md bg-gradient-to-t from-orange-600/80 to-orange-400 transition-all duration-200 group-hover:brightness-110"
                        title={`Threats: ${point.threats}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-5 gap-3 sm:gap-5 mt-2">
              {timelineSeries.map((point) => (
                <div
                  key={point.label}
                  className="text-center font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums"
                >
                  {point.label}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-cyan-400" />
              <span>Evidence Artifacts</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-orange-400" />
              <span>Detected Threats</span>
            </div>
          </div>
        </div>

        {/* IOC Severity Breakdown Ring */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              IOC Severity Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Categorized across {iocs.length} extracted indicators
            </p>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div className="relative h-36 w-36">
              <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="rgba(148,163,184,0.16)"
                  strokeWidth="14"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="14"
                  strokeDasharray={`${critDash} ${circumference}`}
                  strokeDashoffset={0}
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="14"
                  strokeDasharray={`${highDash} ${circumference}`}
                  strokeDashoffset={-critDash}
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="14"
                  strokeDasharray={`${medDash} ${circumference}`}
                  strokeDashoffset={-(critDash + highDash)}
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="14"
                  strokeDasharray={`${lowDash} ${circumference}`}
                  strokeDashoffset={-(critDash + highDash + medDash)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {iocs.length}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Total IOCs</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            {(
              [
                { label: 'Critical', count: severityCounts.Critical, barColor: 'bg-orange-500' },
                { label: 'High', count: severityCounts.High, barColor: 'bg-amber-500' },
                { label: 'Medium', count: severityCounts.Medium, barColor: 'bg-cyan-400' },
                { label: 'Low', count: severityCounts.Low, barColor: 'bg-slate-500' },
              ] as const
            ).map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2 w-2 rounded-xs shrink-0 ${row.barColor}`} />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{row.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-900 dark:text-slate-100 font-semibold tabular-nums">
                    {row.count}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 w-9 text-right tabular-nums">
                    {Math.round((row.count / totalIOCs) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Priority Findings & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel rounded-xl p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Top Prioritized Findings
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Ranked by composite risk score and explainable triage factors
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPage('prioritization')}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              View All Scores
            </button>
          </div>

          <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800/80">
            {topFindings.map((finding) => (
              <div key={finding.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <SeverityBadge severity={finding.severity} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{finding.caseId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{finding.affectedAsset}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {finding.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {finding.description}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                    {finding.riskScore}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Risk / 100</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel rounded-xl p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recent Investigation Activity
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Chain-of-custody and automated triage log
              </p>
            </div>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>

          <div className="mt-5 space-y-4">
            {activity.slice(0, 5).map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800/70 pb-3 last:border-b-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {ev.action}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-mono text-cyan-600 dark:text-cyan-400">{ev.caseId}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ev.detail}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-500 tabular-nums">
                  {formatTimestampUTC(ev.timestamp).slice(11, 19)} UTC
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
