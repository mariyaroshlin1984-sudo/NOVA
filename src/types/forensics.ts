export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type CaseStatus = 'Open' | 'In Triage' | 'Escalated' | 'Closed';

export type AnalysisStatus = 'Queued' | 'Analyzing' | 'Completed' | 'Flagged';

export type IOCType = 'IP Address' | 'Domain' | 'File Hash' | 'Command / Script';

export type FindingDisposition = 'Unreviewed' | 'Confirmed Threat' | 'Mitigated' | 'False Positive';

export type PageId =
  | 'dashboard'
  | 'upload'
  | 'analysis'
  | 'iocs'
  | 'prioritization'
  | 'reports'
  | 'cases'
  | 'settings';

export interface ScoreFactor {
  label: string;
  points: number;
  maxPoints: number;
  reason: string;
}

export interface EvidenceIndicator {
  id: string;
  lineNumber: number;
  snippet: string;
  ruleName: string;
  severity: SeverityLevel;
  category: string;
}

export interface EvidenceFile {
  id: string;
  caseId: string;
  name: string;
  size: number;
  mimeType: string;
  extension: string;
  sha256: string;
  magicSignature: string;
  encoding: string;
  entropy: number;
  originalModifiedAt: string;
  ingestedAt: string;
  writeProtected: boolean;
  analysisStatus: AnalysisStatus;
  analyzedAt?: string;
  previewText: string;
  extractedTimestamps: string[];
  indicators: EvidenceIndicator[];
  summaryNote: string;
}

export interface IOCRecord {
  id: string;
  caseId: string;
  evidenceId: string;
  evidenceName: string;
  type: IOCType;
  value: string;
  severity: SeverityLevel;
  confidence: number; // 0-100
  threatCategory: string;
  firstSeen: string;
  context: string;
  sourceLine?: number;
}

export interface ThreatFinding {
  id: string;
  caseId: string;
  evidenceId: string;
  evidenceName: string;
  title: string;
  description: string;
  severity: SeverityLevel;
  riskScore: number; // 0-100
  disposition: FindingDisposition;
  detectedAt: string;
  mitreTechnique: string;
  affectedAsset: string;
  relatedIOCs: string[];
  scoreFactors: ScoreFactor[];
  recommendation: string;
}

export interface InvestigationCase {
  id: string;
  title: string;
  leadInvestigator: string;
  status: CaseStatus;
  priority: SeverityLevel;
  targetEnvironment: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  caseId: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  severity: SeverityLevel | 'Info';
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  badgeId: string;
  organization: string;
}

export interface AppSettings {
  theme: 'dark-navy' | 'midnight' | 'light';
  notifyCriticalIOC: boolean;
  notifyHashMismatch: boolean;
  notifyAnalysisComplete: boolean;
  compactTables: boolean;
  autoRunTriageOnUpload: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}
