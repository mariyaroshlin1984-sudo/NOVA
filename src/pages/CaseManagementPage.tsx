import React, { useMemo, useState } from 'react';
import { Briefcase, FileText, Plus, Search, X } from 'lucide-react';
import { SeverityBadge, StatusLabel } from '../components/SeverityLabel';
import { useForensics } from '../context/ForensicContext';
import type { CaseStatus, SeverityLevel } from '../types/forensics';
import { formatTimestampUTC } from '../utils/forensicEngine';

export const CaseManagementPage: React.FC = () => {
  const {
    cases,
    activeCaseId,
    setActiveCaseId,
    evidence,
    iocs,
    createCase,
    updateCaseStatus,
    setCurrentPage,
    profile,
  } = useForensics();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CaseStatus>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newLead, setNewLead] = useState(profile.name);
  const [newPriority, setNewPriority] = useState<SeverityLevel>('High');
  const [newEnv, setNewEnv] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.id.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.leadInvestigator.toLowerCase().includes(q) &&
        !c.targetEnvironment.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cases, statusFilter, search]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createCase({
      title: newTitle,
      leadInvestigator: newLead,
      priority: newPriority,
      targetEnvironment: newEnv,
      description: newDesc,
    });
    setNewTitle('');
    setNewEnv('');
    setNewDesc('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="glass-panel rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 dark:bg-slate-900/80 p-1 border border-slate-300/60 dark:border-slate-800">
          {(['All', 'Open', 'In Triage', 'Escalated', 'Closed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case ID, title, host…"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Investigation Case</span>
          </button>
        </div>
      </div>

      {/* Cases Table */}
      <section className="glass-panel rounded-xl p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 pr-4">Case ID</th>
                <th className="py-3 px-3">Investigation Title &amp; Scope</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Artifacts / IOCs</th>
                <th className="py-3 px-3">Updated</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    <Briefcase className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                    No cases found matching your search or status filter.
                  </td>
                </tr>
              ) : (
                filteredCases.map((c) => {
                  const evCount = evidence.filter((e) => e.caseId === c.id).length;
                  const iocCount = iocs.filter((i) => i.caseId === c.id).length;
                  const isActive = activeCaseId === c.id;
                  return (
                    <tr
                      key={c.id}
                      className={`transition-colors ${
                        isActive
                          ? 'bg-cyan-500/5'
                          : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <td className="py-3.5 pr-4 font-mono font-semibold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                        {c.id}
                      </td>
                      <td className="py-3.5 px-3 max-w-md">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {c.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {c.targetEnvironment} · Lead: {c.leadInvestigator}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <SeverityBadge severity={c.priority} />
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Update status for ${c.id}`}
                          value={c.status}
                          onChange={(e) => updateCaseStatus(c.id, e.target.value as CaseStatus)}
                          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081226] px-2 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-cyan-400 focus:outline-none"
                        >
                          <option value="Open">Open</option>
                          <option value="In Triage">In Triage</option>
                          <option value="Escalated">Escalated</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <span className="sr-only">
                          <StatusLabel status={c.status} />
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {evCount} files · {iocCount} IOCs
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatTimestampUTC(c.updatedAt)}
                      </td>
                      <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCaseId(c.id);
                              setCurrentPage('upload');
                            }}
                            className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            {isActive ? 'Active · Upload' : 'Set Active'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCaseId(c.id);
                              setCurrentPage('reports');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Report</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create New Case Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Create New Investigation Case
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="case-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Case Title
                </label>
                <input
                  id="case-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Cloud IAM Token Abuse Triage"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="case-lead" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Lead Investigator
                  </label>
                  <input
                    id="case-lead"
                    type="text"
                    required
                    value={newLead}
                    onChange={(e) => setNewLead(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="case-priority" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Initial Priority
                  </label>
                  <select
                    id="case-priority"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as SeverityLevel)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="case-env" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target Host / Environment
                </label>
                <input
                  id="case-env"
                  type="text"
                  value={newEnv}
                  onChange={(e) => setNewEnv(e.target.value)}
                  placeholder="e.g. app-prod-04 · Ubuntu 24.04"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="case-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Investigation Scope &amp; Summary
                </label>
                <textarea
                  id="case-desc"
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Outline initial incident indicators and triage scope..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 cursor-pointer"
                >
                  Create Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
