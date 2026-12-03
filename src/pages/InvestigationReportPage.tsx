import React, { useMemo, useState } from 'react';
import { Download, FileCode2, FileText, ShieldCheck } from 'lucide-react';
import { SeverityBadge, StatusLabel } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import { formatBytes, formatTimestampUTC } from '../utils/forensicEngine';
import { exportInvestigationPdfReport } from '../utils/pdfReport';

export const InvestigationReportPage: React.FC = () => {
  const {
    cases,
    activeCaseId,
    evidence,
    iocs,
    findings,
    profile,
    pushToast,
  } = useForensics();

  const [selectedCaseId, setSelectedCaseId] = useState(activeCaseId);
  const [isExporting, setIsExporting] = useState(false);

  const selectedCase = cases.find((c) => c.id === selectedCaseId) || cases[0];

  const caseEvidence = useMemo(
    () => evidence.filter((e) => e.caseId === selectedCase?.id),
    [evidence, selectedCase?.id]
  );
  const caseIOCs = useMemo(
    () => iocs.filter((i) => i.caseId === selectedCase?.id),
    [iocs, selectedCase?.id]
  );
  const caseFindings = useMemo(
    () =>
      findings
        .filter((f) => f.caseId === selectedCase?.id)
        .sort((a, b) => b.riskScore - a.riskScore),
    [findings, selectedCase?.id]
  );

  const peakRisk = caseFindings[0]?.riskScore ?? 0;

  const handleDownloadPdf = async () => {
    if (!selectedCase) return;
    setIsExporting(true);
    await new Promise((r) => setTimeout(r, 250));
    try {
      exportInvestigationPdfReport({
        investigationCase: selectedCase,
        evidenceFiles: caseEvidence,
        iocs: caseIOCs,
        findings: caseFindings,
        investigator: profile,
      });
      pushToast({
        type: 'success',
        title: 'PDF Report Downloaded',
        message: `${selectedCase.id}_CyberTriage_Report.pdf saved cleanly.`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Export Failed',
        message: 'Unable to generate PDF document in this browser session.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadJson = () => {
    if (!selectedCase) return;
    const payload = {
      generatedAt: new Date().toISOString(),
      investigator: profile,
      case: selectedCase,
      evidence: caseEvidence.map(({ previewText: _p, ...rest }) => rest),
      iocs: caseIOCs,
      findings: caseFindings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedCase.id}_CyberTriage_Bundle.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      type: 'success',
      title: 'JSON Evidence Bundle Exported',
      message: `Structured triage summary saved for ${selectedCase.id}.`,
    });
  };

  if (!selectedCase) {
    return (
      <div className="glass-panel rounded-xl p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-400" />
        <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
          No investigation cases available to report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Report Toolbar */}
      <div className="glass-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Structured Forensic Investigation Report
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Executive case briefing with immutable SHA-256 evidence records, IOCs, and explainable risk scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select Case for Investigation Report"
            value={selectedCase.id}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="h-4 w-4" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>{isExporting ? 'Generating PDF…' : 'Download PDF Report'}</span>
          </button>
        </div>
      </div>

      {/* Report Document Canvas */}
      <article className="glass-panel rounded-xl p-6 sm:p-8 space-y-8">
        {/* Document Header */}
        <header className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              {selectedCase.id} · Digital Forensic Triage Dossier
            </p>
            <h3 className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {selectedCase.title}
            </h3>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedCase.description}
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <div className="font-mono text-3xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
              {peakRisk}/100
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Peak Case Risk Score</div>
          </div>
        </header>

        {/* Section 1: Case Metadata */}
        <section>
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            01. Case Information &amp; Chain of Custody
          </h4>
          <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#060d1c]/70 p-4 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Lead Investigator</dt>
              <dd className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                {selectedCase.leadInvestigator}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Case Status &amp; Priority</dt>
              <dd className="mt-1 flex items-center gap-2">
                <StatusLabel status={selectedCase.status} />
                <span aria-hidden="true">·</span>
                <SeverityBadge severity={selectedCase.priority} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Target Environment</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                {selectedCase.targetEnvironment}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Created UTC</dt>
              <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                {formatTimestampUTC(selectedCase.createdAt)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Section 2: Evidence Summary */}
        <section>
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              02. Evidence Summary ({caseEvidence.length} Artifacts)
            </h4>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Original Evidence Unmodified</span>
            </span>
          </div>

          {caseEvidence.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No evidence artifacts currently linked to {selectedCase.id}.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">File Name</th>
                    <th className="py-2.5 px-3">Format</th>
                    <th className="py-2.5 px-3 text-right">Size</th>
                    <th className="py-2.5 px-3">SHA-256 Digest</th>
                    <th className="py-2.5 pl-3 text-right">Analysis Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {caseEvidence.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {ev.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {ev.magicSignature}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatBytes(ev.size)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-cyan-700 dark:text-cyan-300 break-all">
                        {ev.sha256}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-semibold">{ev.analysisStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 3: Analysis Results & Detected IOCs */}
        <section>
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            03. Detected Indicators of Compromise ({caseIOCs.length} IOCs)
          </h4>
          {caseIOCs.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No malicious Indicators of Compromise recorded for this case.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-200/70 dark:divide-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-lg">
              {caseIOCs.map((ioc) => (
                <div
                  key={ioc.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <SeverityBadge severity={ioc.severity} />
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {ioc.type}
                      </span>
                      <code className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 break-all">
                        {ioc.value}
                      </code>
                    </div>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">{ioc.threatCategory}</p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                    {ioc.confidence}% confidence
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Risk Assessment & Findings */}
        <section>
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            04. Risk Assessment &amp; Containment Recommendations ({caseFindings.length})
          </h4>
          {caseFindings.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No elevated threat findings documented for this investigation.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {caseFindings.map((finding) => (
                <div
                  key={finding.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-[#060d1c]/70 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <SeverityBadge severity={finding.severity} />
                      <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {finding.title}
                      </h5>
                    </div>
                    <span className="font-mono text-sm font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                      Score: {finding.riskScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{finding.description}</p>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {finding.scoreFactors.map((sf) => (
                      <li key={sf.label}>
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                          +{sf.points} pts
                        </span>{' '}
                        · {sf.label}: {sf.reason}
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-slate-200 dark:border-slate-800 pt-2 text-xs text-slate-800 dark:text-slate-200">
                    <span className="font-semibold">Action: </span>
                    {finding.recommendation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Prepared by {profile.name} ({profile.role} · {profile.badgeId})
          </span>
          <span className="font-mono">{profile.organization}</span>
        </footer>
      </article>
    </div>
  );
};
