import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  FileSearch,
  Loader2,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { SeverityBadge } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import { formatBytes, formatTimestampUTC } from '../utils/forensicEngine';

export const ForensicAnalysisPage: React.FC = () => {
  const { evidence, cases, runForensicAnalysis, setCurrentPage } = useForensics();
  const [selectedId, setSelectedId] = useState<string>(evidence[0]?.id || '');
  const [caseFilter, setCaseFilter] = useState<string>('ALL');

  const filteredEvidence = useMemo(() => {
    if (caseFilter === 'ALL') return evidence;
    return evidence.filter((e) => e.caseId === caseFilter);
  }, [evidence, caseFilter]);

  const activeEvidence =
    filteredEvidence.find((e) => e.id === selectedId) || filteredEvidence[0] || null;

  return (
    <div className="space-y-6">
      {/* Top Filter & Batch Action Strip */}
      <div className="glass-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Automated Artifact Inspection &amp; Metadata Triage
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Inspect file magic headers, Shannon entropy, timeline timestamps, and suspicious rule matches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            aria-label="Filter artifacts by case"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            <option value="ALL">All Cases ({evidence.length})</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>

          {activeEvidence && (
            <button
              type="button"
              disabled={activeEvidence.analysisStatus === 'Analyzing'}
              onClick={() => void runForensicAnalysis(activeEvidence.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 disabled:opacity-60 transition-all whitespace-nowrap cursor-pointer"
            >
              {activeEvidence.analysisStatus === 'Analyzing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {activeEvidence.analysisStatus === 'Analyzing'
                  ? 'Running Triage…'
                  : 'Re-Run Automated Triage'}
              </span>
            </button>
          )}
        </div>
      </div>

      {filteredEvidence.length === 0 ? (
        <div className="glass-panel rounded-xl p-12 text-center">
          <FileSearch className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
            No evidence artifacts in this case
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Import forensic files or sample logs to begin automated artifact triage.
          </p>
          <button
            type="button"
            onClick={() => setCurrentPage('upload')}
            className="mt-4 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
          >
            Import Evidence
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Artifact Selector List */}
          <div className="lg:col-span-4 glass-panel rounded-xl divide-y divide-slate-200/80 dark:divide-slate-800/80 overflow-hidden">
            {filteredEvidence.map((item) => {
              const isSelected = activeEvidence?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/10'
                      : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${
                        item.analysisStatus === 'Flagged'
                          ? 'text-orange-600 dark:text-orange-400'
                          : item.analysisStatus === 'Analyzing'
                            ? 'text-cyan-500'
                            : item.analysisStatus === 'Completed'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500'
                      }`}
                    >
                      {item.analysisStatus === 'Analyzing' && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      {item.analysisStatus === 'Flagged' && <AlertOctagon className="h-3 w-3" />}
                      {item.analysisStatus === 'Completed' && <CheckCircle2 className="h-3 w-3" />}
                      <span>{item.analysisStatus}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{item.caseId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatBytes(item.size)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.indicators.length} indicators</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detailed Forensic Metadata & Indicator Inspector */}
          {activeEvidence && (
            <div className="lg:col-span-8 space-y-6">
              <div className="glass-panel rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="font-mono text-base font-bold text-slate-900 dark:text-white">
                      {activeEvidence.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {activeEvidence.summaryNote}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Read-Only Protected</span>
                  </div>
                </div>

                {/* Metadata Grid */}
                <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Magic Header / Format</dt>
                    <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                      {activeEvidence.magicSignature}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">MIME Type &amp; Encoding</dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                      {activeEvidence.mimeType} · {activeEvidence.encoding}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Shannon Entropy</dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {activeEvidence.entropy} bits/byte
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Source Modified UTC</dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatTimestampUTC(activeEvidence.originalModifiedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Vault Ingested UTC</dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatTimestampUTC(activeEvidence.ingestedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">File Size</dt>
                    <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatBytes(activeEvidence.size)} ({activeEvidence.size} B)
                    </dd>
                  </div>
                  <div className="sm:col-span-2 md:col-span-3">
                    <dt className="text-slate-500 dark:text-slate-400">SHA-256 Cryptographic Digest</dt>
                    <dd className="mt-1 font-mono text-[11px] break-all text-cyan-700 dark:text-cyan-300 bg-slate-100 dark:bg-[#060d1c] rounded-md px-3 py-2 border border-slate-200 dark:border-slate-800">
                      {activeEvidence.sha256}
                    </dd>
                  </div>
                </dl>

                {/* Extracted Timestamps */}
                {activeEvidence.extractedTimestamps.length > 0 && (
                  <div className="mt-5 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-cyan-500" />
                      <span>Extracted Artifact Timestamps ({activeEvidence.extractedTimestamps.length})</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                      {activeEvidence.extractedTimestamps.slice(0, 6).map((ts) => (
                        <span key={ts}>{ts}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Suspicious Indicators Found */}
              <div className="glass-panel rounded-xl p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Suspicious Indicators ({activeEvidence.indicators.length})
                </h3>
                {activeEvidence.indicators.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    No suspicious patterns triggered during automated rule evaluation.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-200/80 dark:divide-slate-800/80">
                    {activeEvidence.indicators.map((ind) => (
                      <div key={ind.id} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <SeverityBadge severity={ind.severity} />
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {ind.ruleName}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            Line {ind.lineNumber} · {ind.category}
                          </span>
                        </div>
                        <pre className="mt-2 overflow-x-auto rounded-md bg-slate-100 dark:bg-[#050b18] px-3 py-2 font-mono text-[11px] text-slate-800 dark:text-cyan-200 border border-slate-200 dark:border-slate-800/80">
                          {ind.snippet}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Raw Read-Only Artifact Preview */}
              <div className="glass-panel rounded-xl p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Read-Only Artifact Preview
                </h3>
                <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-200 leading-relaxed border border-slate-800">
                  {activeEvidence.previewText}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
