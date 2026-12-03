import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACTIVITY,
  INITIAL_CASES,
  INITIAL_EVIDENCE,
  INITIAL_FINDINGS,
  INITIAL_IOCS,
  INITIAL_SETTINGS,
  INITIAL_USER_PROFILE,
} from '../data/seedData';
import type {
  ActivityEvent,
  AppSettings,
  CaseStatus,
  EvidenceFile,
  FindingDisposition,
  InvestigationCase,
  IOCRecord,
  PageId,
  SeverityLevel,
  ThreatFinding,
  ToastMessage,
  UserProfile,
} from '../types/forensics';
import { analyzeEvidenceArtifact } from '../utils/forensicEngine';

const STORAGE_KEY = 'cybertriage_workspace_v1';
const AUTH_KEY = 'cybertriage_auth_v1';

interface PersistedState {
  cases: InvestigationCase[];
  evidence: EvidenceFile[];
  iocs: IOCRecord[];
  findings: ThreatFinding[];
  activity: ActivityEvent[];
  profile: UserProfile;
  settings: AppSettings;
  activeCaseId: string;
}

interface ForensicContextValue extends PersistedState {
  isAuthenticated: boolean;
  currentPage: PageId;
  setCurrentPage: (page: PageId) => void;
  setActiveCaseId: (caseId: string) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  createCase: (input: {
    title: string;
    leadInvestigator: string;
    priority: SeverityLevel;
    targetEnvironment: string;
    description: string;
  }) => InvestigationCase;
  updateCaseStatus: (caseId: string, status: CaseStatus) => void;
  addEvidenceFile: (file: EvidenceFile) => void;
  runForensicAnalysis: (evidenceId: string) => Promise<void>;
  updateFindingDisposition: (findingId: string, disposition: FindingDisposition) => void;
  updateProfile: (profile: UserProfile) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetDemoWorkspace: () => void;
}

const ForensicContext = createContext<ForensicContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.cases && parsed.evidence && parsed.iocs && parsed.findings) {
        return {
          cases: parsed.cases,
          evidence: parsed.evidence,
          iocs: parsed.iocs,
          findings: parsed.findings,
          activity: parsed.activity || INITIAL_ACTIVITY,
          profile: parsed.profile || INITIAL_USER_PROFILE,
          settings: { ...INITIAL_SETTINGS, ...(parsed.settings || {}) },
          activeCaseId: parsed.activeCaseId || parsed.cases[0]?.id || INITIAL_CASES[0].id,
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or malformed
  }

  return {
    cases: INITIAL_CASES,
    evidence: INITIAL_EVIDENCE,
    iocs: INITIAL_IOCS,
    findings: INITIAL_FINDINGS,
    activity: INITIAL_ACTIVITY,
    profile: INITIAL_USER_PROFILE,
    settings: INITIAL_SETTINGS,
    activeCaseId: INITIAL_CASES[0].id,
  };
}

export const ForensicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist workspace state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  // Apply theme class to document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-midnight');
    if (state.settings.theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      if (state.settings.theme === 'midnight') {
        root.classList.add('theme-midnight');
      }
    }
  }, [state.settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4600);
    },
    [dismissToast]
  );

  const login = useCallback(
    (email: string, password: string): boolean => {
      const cleanEmail = email.trim();
      if (!cleanEmail.includes('@') || password.trim().length < 4) {
        pushToast({
          type: 'error',
          title: 'Authentication Rejected',
          message: 'Enter a valid investigator email and password (minimum 4 characters).',
        });
        return false;
      }

      try {
        localStorage.setItem(AUTH_KEY, 'true');
      } catch {
        // ignore
      }

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          email: cleanEmail,
        },
      }));
      setIsAuthenticated(true);
      setCurrentPage('dashboard');
      pushToast({
        type: 'success',
        title: 'Session Authenticated',
        message: 'Investigator workspace unlocked with read-only evidence preservation active.',
      });
      return true;
    },
    [pushToast]
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    pushToast({
      type: 'info',
      title: 'Signed Out',
      message: 'Investigation session closed cleanly.',
    });
  }, [pushToast]);

  const setActiveCaseId = useCallback((caseId: string) => {
    setState((prev) => ({ ...prev, activeCaseId: caseId }));
  }, []);

  const createCase = useCallback(
    (input: {
      title: string;
      leadInvestigator: string;
      priority: SeverityLevel;
      targetEnvironment: string;
      description: string;
    }): InvestigationCase => {
      const now = new Date().toISOString();
      const nextNum = 85 + state.cases.length;
      const newCase: InvestigationCase = {
        id: `CT-2026-0${nextNum}`,
        title: input.title.trim(),
        leadInvestigator: input.leadInvestigator.trim() || state.profile.name,
        status: 'Open',
        priority: input.priority,
        targetEnvironment: input.targetEnvironment.trim() || 'Unspecified Endpoint',
        description: input.description.trim() || 'New digital forensic triage investigation.',
        createdAt: now,
        updatedAt: now,
      };

      const act: ActivityEvent = {
        id: `act-${Date.now()}`,
        caseId: newCase.id,
        timestamp: now,
        actor: state.profile.name,
        action: 'Case Created',
        detail: `Opened ${newCase.id}: ${newCase.title}`,
        severity: newCase.priority,
      };

      setState((prev) => ({
        ...prev,
        cases: [newCase, ...prev.cases],
        activeCaseId: newCase.id,
        activity: [act, ...prev.activity],
      }));

      pushToast({
        type: 'success',
        title: `Case ${newCase.id} Created`,
        message: 'Set as active investigation case.',
      });

      return newCase;
    },
    [pushToast, state.cases.length, state.profile.name]
  );

  const updateCaseStatus = useCallback(
    (caseId: string, status: CaseStatus) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.cases.find((c) => c.id === caseId);
        const act: ActivityEvent = {
          id: `act-${Date.now()}`,
          caseId,
          timestamp: now,
          actor: prev.profile.name,
          action: 'Status Updated',
          detail: `${caseId} (${target?.title || 'Case'}) moved to ${status}.`,
          severity: status === 'Escalated' ? 'Critical' : 'Info',
        };
        return {
          ...prev,
          cases: prev.cases.map((c) => (c.id === caseId ? { ...c, status, updatedAt: now } : c)),
          activity: [act, ...prev.activity],
        };
      });
      pushToast({
        type: 'success',
        title: 'Case Status Updated',
        message: `${caseId} marked as ${status}.`,
      });
    },
    [pushToast]
  );

  const runForensicAnalysis = useCallback(
    async (evidenceId: string) => {
      setState((prev) => ({
        ...prev,
        evidence: prev.evidence.map((ev) =>
          ev.id === evidenceId ? { ...ev, analysisStatus: 'Analyzing' } : ev
        ),
      }));

      // Realistic non-blocking triage stage animation delay
      await new Promise((resolve) => setTimeout(resolve, 750));

      setState((prev) => {
        const target = prev.evidence.find((e) => e.id === evidenceId);
        if (!target) return prev;

        const output = analyzeEvidenceArtifact(target);
        const now = new Date().toISOString();

        const updatedEvidence: EvidenceFile = {
          ...target,
          analysisStatus: output.finalStatus,
          analyzedAt: now,
          indicators: output.indicators,
          extractedTimestamps:
            output.extractedTimestamps.length > 0
              ? output.extractedTimestamps
              : target.extractedTimestamps,
          summaryNote: output.summaryNote,
        };

        // Replace any prior IOCs/Findings tied specifically to this evidenceId to remain idempotent
        const remainingIOCs = prev.iocs.filter((i) => i.evidenceId !== evidenceId);
        const remainingFindings = prev.findings.filter((f) => f.evidenceId !== evidenceId);

        const act: ActivityEvent = {
          id: `act-${Date.now()}`,
          caseId: target.caseId,
          timestamp: now,
          actor: 'Automated Triage Engine',
          action: output.finalStatus === 'Flagged' ? 'Threats Flagged' : 'Analysis Completed',
          detail: `${target.name}: ${output.summaryNote}`,
          severity: output.findings.some((f) => f.severity === 'Critical')
            ? 'Critical'
            : output.indicators.length > 0
              ? 'High'
              : 'Info',
        };

        if (prev.settings.notifyAnalysisComplete) {
          const hasCritical = output.findings.some((f) => f.severity === 'Critical');
          if (hasCritical && prev.settings.notifyCriticalIOC) {
            pushToast({
              type: 'warning',
              title: 'Critical Indicators Detected',
              message: `${target.name} flagged ${output.iocs.length} IOCs with high triage priority.`,
            });
          } else {
            pushToast({
              type: 'success',
              title: 'Triage Analysis Complete',
              message: `${target.name}: ${output.summaryNote}`,
            });
          }
        }

        return {
          ...prev,
          evidence: prev.evidence.map((ev) => (ev.id === evidenceId ? updatedEvidence : ev)),
          iocs: [...output.iocs, ...remainingIOCs],
          findings: [...output.findings, ...remainingFindings],
          activity: [act, ...prev.activity],
        };
      });
    },
    [pushToast]
  );

  const addEvidenceFile = useCallback(
    (file: EvidenceFile) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const act: ActivityEvent = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          caseId: file.caseId,
          timestamp: now,
          actor: prev.profile.name,
          action: 'Evidence Preserved',
          detail: `Ingested ${file.name} (${file.sha256.slice(0, 12)}…) under read-only lock.`,
          severity: 'Info',
        };
        return {
          ...prev,
          evidence: [file, ...prev.evidence],
          cases: prev.cases.map((c) => (c.id === file.caseId ? { ...c, updatedAt: now } : c)),
          activity: [act, ...prev.activity],
        };
      });

      if (state.settings.autoRunTriageOnUpload) {
        void runForensicAnalysis(file.id);
      }
    },
    [runForensicAnalysis, state.settings.autoRunTriageOnUpload]
  );

  const updateFindingDisposition = useCallback(
    (findingId: string, disposition: FindingDisposition) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.findings.find((f) => f.id === findingId);
        const act: ActivityEvent = {
          id: `act-${Date.now()}`,
          caseId: target?.caseId || prev.activeCaseId,
          timestamp: now,
          actor: prev.profile.name,
          action: 'Finding Triaged',
          detail: `Marked "${target?.title || findingId}" as ${disposition}.`,
          severity: disposition === 'Confirmed Threat' ? 'High' : 'Info',
        };
        return {
          ...prev,
          findings: prev.findings.map((f) => (f.id === findingId ? { ...f, disposition } : f)),
          activity: [act, ...prev.activity],
        };
      });
      pushToast({
        type: 'success',
        title: 'Disposition Saved',
        message: `Finding marked as ${disposition}.`,
      });
    },
    [pushToast]
  );

  const updateProfile = useCallback(
    (profile: UserProfile) => {
      setState((prev) => ({ ...prev, profile }));
      pushToast({
        type: 'success',
        title: 'Investigator Profile Saved',
        message: 'Credentials and badge metadata updated.',
      });
    },
    [pushToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
      pushToast({
        type: 'success',
        title: 'Preferences Updated',
        message: 'Workspace configuration saved locally.',
      });
    },
    [pushToast]
  );

  const resetDemoWorkspace = useCallback(() => {
    const fresh: PersistedState = {
      cases: INITIAL_CASES,
      evidence: INITIAL_EVIDENCE,
      iocs: INITIAL_IOCS,
      findings: INITIAL_FINDINGS,
      activity: INITIAL_ACTIVITY,
      profile: INITIAL_USER_PROFILE,
      settings: INITIAL_SETTINGS,
      activeCaseId: INITIAL_CASES[0].id,
    };
    setState(fresh);
    pushToast({
      type: 'info',
      title: 'Demo Dataset Restored',
      message: 'All sample forensic cases, hashes, and IOCs reset to baseline.',
    });
  }, [pushToast]);

  const value = useMemo<ForensicContextValue>(
    () => ({
      ...state,
      isAuthenticated,
      currentPage,
      setCurrentPage,
      setActiveCaseId,
      toasts,
      pushToast,
      dismissToast,
      login,
      logout,
      createCase,
      updateCaseStatus,
      addEvidenceFile,
      runForensicAnalysis,
      updateFindingDisposition,
      updateProfile,
      updateSettings,
      resetDemoWorkspace,
    }),
    [
      state,
      isAuthenticated,
      currentPage,
      setActiveCaseId,
      toasts,
      pushToast,
      dismissToast,
      login,
      logout,
      createCase,
      updateCaseStatus,
      addEvidenceFile,
      runForensicAnalysis,
      updateFindingDisposition,
      updateProfile,
      updateSettings,
      resetDemoWorkspace,
    ]
  );

  return <ForensicContext.Provider value={value}>{children}</ForensicContext.Provider>;
};

export function useForensics(): ForensicContextValue {
  const ctx = useContext(ForensicContext);
  if (!ctx) throw new Error('useForensics must be used inside ForensicProvider');
  return ctx;
}
