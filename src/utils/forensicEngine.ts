import type {
  EvidenceFile,
  EvidenceIndicator,
  IOCRecord,
  ScoreFactor,
  SeverityLevel,
  ThreatFinding,
} from '../types/forensics';

const KNOWN_MALICIOUS_IPS: Record<string, { category: string; severity: SeverityLevel; confidence: number }> = {
  '185.220.101.42': { category: 'Command & Control (C2 Exit Node)', severity: 'Critical', confidence: 97 },
  '45.155.205.91': { category: 'Automated Credential Brute-Force', severity: 'High', confidence: 91 },
  '194.26.135.74': { category: 'Exfiltration Staging Server', severity: 'Critical', confidence: 95 },
  '91.240.118.172': { category: 'Suspicious Scanner / Recon', severity: 'Medium', confidence: 82 },
  '103.149.28.19': { category: 'Malware Payload Host', severity: 'High', confidence: 89 },
};

const KNOWN_SUSPICIOUS_DOMAINS: Record<string, { category: string; severity: SeverityLevel; confidence: number }> = {
  'cdn-update-sync.xyz': { category: 'DGA / C2 Beacon Domain', severity: 'Critical', confidence: 96 },
  'auth-verify-portal.ru': { category: 'Credential Phishing Infrastructure', severity: 'High', confidence: 92 },
  'telemetry-edge-api.top': { category: 'Covert DNS Tunneling Endpoint', severity: 'High', confidence: 88 },
  'mirror-pkg-dl.club': { category: 'Unverified Dropper Mirror', severity: 'Medium', confidence: 79 },
};

const SUSPICIOUS_PATTERNS: Array<{
  regex: RegExp;
  ruleName: string;
  severity: SeverityLevel;
  category: string;
  mitre: string;
  basePoints: number;
  reason: string;
}> = [
  {
    regex: /(powershell(?:\.exe)?.*(?:-enc|-encodedcommand|bypass|hidden)|Invoke-Expression|IEX\s*\()/i,
    ruleName: 'Obfuscated PowerShell Execution',
    severity: 'Critical',
    category: 'Execution & Evasion',
    mitre: 'T1059.001 — PowerShell',
    basePoints: 34,
    reason: 'Encoded or hidden PowerShell invocation bypasses standard execution policies.',
  },
  {
    regex: /(mimikatz|sekurlsa|lsass\.dmp|procdump.*lsass|SAM\\Domains)/i,
    ruleName: 'Credential Dumping Artifact',
    severity: 'Critical',
    category: 'Credential Access',
    mitre: 'T1003.001 — LSASS Memory',
    basePoints: 38,
    reason: 'Direct reference to credential extraction tooling or LSASS memory dump.',
  },
  {
    regex: /(certutil\s+-urlcache|bitsadmin\s+\/transfer|curl\s+.*http|wget\s+.*http)/i,
    ruleName: 'Ingress Tool Transfer Command',
    severity: 'High',
    category: 'Command & Control',
    mitre: 'T1105 — Ingress Tool Transfer',
    basePoints: 26,
    reason: 'Living-off-the-land utility used to fetch remote payloads.',
  },
  {
    regex: /(Failed password for|authentication failure|Invalid user|4625\s+An account failed to log on)/i,
    ruleName: 'Repeated Authentication Failure',
    severity: 'Medium',
    category: 'Credential Access',
    mitre: 'T1110 — Brute Force',
    basePoints: 18,
    reason: 'Repeated failed authentication events suggest credential guessing or spraying.',
  },
  {
    regex: /(CurrentVersion\\Run|schtasks\s+\/create|crontab\s+-e|systemctl\s+enable)/i,
    ruleName: 'Persistence Mechanism Modification',
    severity: 'High',
    category: 'Persistence',
    mitre: 'T1547 / T1053 — Scheduled Execution',
    basePoints: 24,
    reason: 'Registry run-key or scheduled task creation establishes reboot persistence.',
  },
  {
    regex: /(base64_decode|eval\(|fromCharCode|XOR|0x4d5a)/i,
    ruleName: 'Payload Decoding / Obfuscation Marker',
    severity: 'High',
    category: 'Defense Evasion',
    mitre: 'T1027 — Obfuscated Files or Information',
    basePoints: 22,
    reason: 'Runtime decoding or MZ header embedding indicates staged payload delivery.',
  },
];

export async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeSha256FromText(text: string): Promise<string> {
  const encoder = new TextEncoder();
  return computeSha256(encoder.encode(text).buffer);
}

export function computeShannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const counts = new Array<number>(256).fill(0);
  const sampleLen = Math.min(bytes.length, 65536);
  for (let i = 0; i < sampleLen; i++) {
    counts[bytes[i]]++;
  }
  let entropy = 0;
  for (let i = 0; i < 256; i++) {
    if (counts[i] === 0) continue;
    const p = counts[i] / sampleLen;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

export function detectMagicSignature(bytes: Uint8Array, fileName: string): string {
  if (bytes.length >= 4) {
    const hex4 = Array.from(bytes.slice(0, 4))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');
    if (hex4.startsWith('4D 5A')) return 'MZ (PE Executable · 4D 5A)';
    if (hex4.startsWith('7F 45 4C 46')) return 'ELF Binary (7F 45 4C 46)';
    if (hex4.startsWith('25 50 44 46')) return 'PDF Document (25 50 44 46)';
    if (hex4.startsWith('50 4B 03 04')) return 'ZIP / OOXML Archive (50 4B 03 04)';
    if (hex4.startsWith('89 50 4E 47')) return 'PNG Image (89 50 4E 47)';
    if (hex4.startsWith('D4 C3 B2 A1') || hex4.startsWith('A1 B2 C3 D4')) return 'PCAP Capture Header';
    if (hex4.startsWith('53 51 4C 69')) return 'SQLite 3 Database';
  }
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (['log', 'txt', 'csv', 'json', 'ps1', 'sh', 'xml', 'eml'].includes(ext)) {
    return 'UTF-8 / ASCII Structured Text';
  }
  return 'Unclassified Raw Stream';
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function formatTimestampUTC(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function buildAsciiHexPreview(bytes: Uint8Array, textFallback?: string): string {
  if (textFallback && textFallback.trim().length > 0) {
    return textFallback.slice(0, 6000);
  }
  const slice = bytes.slice(0, 256);
  const lines: string[] = [];
  for (let offset = 0; offset < slice.length; offset += 16) {
    const chunk = slice.slice(offset, offset + 16);
    const hex = Array.from(chunk)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ')
      .padEnd(47, ' ');
    const ascii = Array.from(chunk)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
      .join('');
    lines.push(`${offset.toString(16).padStart(6, '0')}  ${hex}  |${ascii}|`);
  }
  return lines.join('\n');
}

function highestSeverity(a: SeverityLevel, b: SeverityLevel): SeverityLevel {
  const rank: Record<SeverityLevel, number> = { Low: 1, Medium: 2, High: 3, Critical: 4 };
  return rank[a] >= rank[b] ? a : b;
}

export interface TriageAnalysisOutput {
  indicators: EvidenceIndicator[];
  extractedTimestamps: string[];
  iocs: IOCRecord[];
  findings: ThreatFinding[];
  summaryNote: string;
  finalStatus: 'Completed' | 'Flagged';
}

export function analyzeEvidenceArtifact(evidence: EvidenceFile): TriageAnalysisOutput {
  const text = evidence.previewText || '';
  const lines = text.split(/\r?\n/);
  const nowIso = new Date().toISOString();

  const indicators: EvidenceIndicator[] = [];
  const iocs: IOCRecord[] = [];
  const seenIOCValues = new Set<string>();
  const timestampSet = new Set<string>();

  const isoTimeRegex = /\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b/g;
  const syslogTimeRegex = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}\s+\d{2}:\d{2}:\d{2}\b/g;
  const ipv4Regex = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
  const domainRegex = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:xyz|ru|top|club|tk|io|net|org|com|info)\b/gi;
  const sha256Regex = /\b[a-fA-F0-9]{64}\b/g;

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    // Timestamps
    const isoMatches = line.match(isoTimeRegex);
    isoMatches?.forEach((t) => timestampSet.add(t));
    const sysMatches = line.match(syslogTimeRegex);
    sysMatches?.forEach((t) => timestampSet.add(t));

    // IPv4 extraction
    const ipMatches = line.match(ipv4Regex) || [];
    ipMatches.forEach((ip) => {
      // Ignore loopback & RFC1918 private ranges unless suspicious
      const isPrivate =
        ip.startsWith('10.') ||
        ip.startsWith('127.') ||
        ip.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip) ||
        ip === '0.0.0.0' ||
        ip === '255.255.255.255';
      if (isPrivate) return;

      const known = KNOWN_MALICIOUS_IPS[ip];
      const sev: SeverityLevel = known ? known.severity : 'Medium';
      const category = known ? known.category : 'External Network Endpoint';
      const confidence = known ? known.confidence : 71;

      if (!seenIOCValues.has(ip)) {
        seenIOCValues.add(ip);
        iocs.push({
          id: `ioc-${evidence.id}-ip-${iocs.length + 1}`,
          caseId: evidence.caseId,
          evidenceId: evidence.id,
          evidenceName: evidence.name,
          type: 'IP Address',
          value: ip,
          severity: sev,
          confidence,
          threatCategory: category,
          firstSeen: isoMatches?.[0] || evidence.ingestedAt,
          context: line.trim().slice(0, 160),
          sourceLine: lineNum,
        });
      }

      if (known) {
        indicators.push({
          id: `ind-${evidence.id}-${indicators.length + 1}`,
          lineNumber: lineNum,
          snippet: line.trim().slice(0, 140),
          ruleName: `Known Threat IP (${ip})`,
          severity: known.severity,
          category: known.category,
        });
      }
    });

    // Domain extraction
    const domainMatches = line.match(domainRegex) || [];
    domainMatches.forEach((rawDom) => {
      const dom = rawDom.toLowerCase();
      if (dom.endsWith('.local') || dom === 'localhost.localdomain') return;
      const known = KNOWN_SUSPICIOUS_DOMAINS[dom];
      const isSuspiciousTld = /\.(xyz|ru|top|club|tk)$/.test(dom);
      if (!known && !isSuspiciousTld) return;

      const sev: SeverityLevel = known ? known.severity : 'Medium';
      const category = known ? known.category : 'High-Risk TLD Domain Reference';
      const confidence = known ? known.confidence : 68;

      if (!seenIOCValues.has(dom)) {
        seenIOCValues.add(dom);
        iocs.push({
          id: `ioc-${evidence.id}-dom-${iocs.length + 1}`,
          caseId: evidence.caseId,
          evidenceId: evidence.id,
          evidenceName: evidence.name,
          type: 'Domain',
          value: dom,
          severity: sev,
          confidence,
          threatCategory: category,
          firstSeen: isoMatches?.[0] || evidence.ingestedAt,
          context: line.trim().slice(0, 160),
          sourceLine: lineNum,
        });
      }

      indicators.push({
        id: `ind-${evidence.id}-${indicators.length + 1}`,
        lineNumber: lineNum,
        snippet: line.trim().slice(0, 140),
        ruleName: `Suspicious Domain (${dom})`,
        severity: sev,
        category,
      });
    });

    // SHA-256 hashes inside artifact
    const hashMatches = line.match(sha256Regex) || [];
    hashMatches.forEach((hashVal) => {
      const lower = hashVal.toLowerCase();
      if (!seenIOCValues.has(lower)) {
        seenIOCValues.add(lower);
        iocs.push({
          id: `ioc-${evidence.id}-hash-${iocs.length + 1}`,
          caseId: evidence.caseId,
          evidenceId: evidence.id,
          evidenceName: evidence.name,
          type: 'File Hash',
          value: lower,
          severity: 'High',
          confidence: 88,
          threatCategory: 'Artifact Embedded Payload Digest',
          firstSeen: isoMatches?.[0] || evidence.ingestedAt,
          context: line.trim().slice(0, 160),
          sourceLine: lineNum,
        });
      }
    });

    // Pattern matching
    SUSPICIOUS_PATTERNS.forEach((pat) => {
      if (pat.regex.test(line)) {
        indicators.push({
          id: `ind-${evidence.id}-${indicators.length + 1}`,
          lineNumber: lineNum,
          snippet: line.trim().slice(0, 140),
          ruleName: pat.ruleName,
          severity: pat.severity,
          category: pat.category,
        });

        const cmdKey = `${pat.ruleName}:${lineNum}`;
        if (!seenIOCValues.has(cmdKey) && pat.severity !== 'Medium') {
          seenIOCValues.add(cmdKey);
          iocs.push({
            id: `ioc-${evidence.id}-cmd-${iocs.length + 1}`,
            caseId: evidence.caseId,
            evidenceId: evidence.id,
            evidenceName: evidence.name,
            type: 'Command / Script',
            value: line.trim().slice(0, 95),
            severity: pat.severity,
            confidence: 86,
            threatCategory: pat.category,
            firstSeen: isoMatches?.[0] || evidence.ingestedAt,
            context: `Matched rule: ${pat.ruleName} (${pat.mitre})`,
            sourceLine: lineNum,
          });
        }
      }
    });
  });

  // Always record the evidence file's own SHA-256 as a verified artifact hash if suspicious indicators were found
  if (indicators.length > 0 && !seenIOCValues.has(evidence.sha256)) {
    seenIOCValues.add(evidence.sha256);
    iocs.push({
      id: `ioc-${evidence.id}-evhash`,
      caseId: evidence.caseId,
      evidenceId: evidence.id,
      evidenceName: evidence.name,
      type: 'File Hash',
      value: evidence.sha256,
      severity: indicators.some((i) => i.severity === 'Critical') ? 'High' : 'Medium',
      confidence: 99,
      threatCategory: 'Flagged Evidence SHA-256 Digest',
      firstSeen: evidence.ingestedAt,
      context: `Immutable SHA-256 digest of ${evidence.name}`,
    });
  }

  // Generate explainable findings from grouped indicators & IOCs
  const findings: ThreatFinding[] = [];
  const criticalIndicators = indicators.filter((i) => i.severity === 'Critical');
  const highIndicators = indicators.filter((i) => i.severity === 'High');
  const mediumIndicators = indicators.filter((i) => i.severity === 'Medium');

  if (criticalIndicators.length > 0 || highIndicators.length > 0) {
    const topSeverity = criticalIndicators.length > 0 ? 'Critical' : 'High';
    const factors: ScoreFactor[] = [];

    if (criticalIndicators.length > 0) {
      factors.push({
        label: 'Critical Indicator Signature',
        points: 35,
        maxPoints: 35,
        reason: `${criticalIndicators.length} critical-tier rule match(es) detected in ${evidence.name}.`,
      });
    } else {
      factors.push({
        label: 'High-Risk Behavior Pattern',
        points: 26,
        maxPoints: 35,
        reason: `${highIndicators.length} high-severity indicator(s) observed in artifact payload.`,
      });
    }

    const externalIOCs = iocs.filter((i) => i.type === 'IP Address' || i.type === 'Domain');
    if (externalIOCs.length > 0) {
      const pts = Math.min(25, 12 + externalIOCs.length * 5);
      factors.push({
        label: 'External C2 / IOC Correlation',
        points: pts,
        maxPoints: 25,
        reason: `Correlated ${externalIOCs.length} external network IOC(s): ${externalIOCs
          .slice(0, 2)
          .map((x) => x.value)
          .join(', ')}.`,
      });
    } else {
      factors.push({
        label: 'Local Artifact Scope',
        points: 10,
        maxPoints: 25,
        reason: 'Suspicious activity appears host-scoped without confirmed external C2 beacons.',
      });
    }

    const entropyPoints = evidence.entropy >= 6.5 ? 20 : evidence.entropy >= 5.0 ? 14 : 8;
    factors.push({
      label: 'Artifact Entropy & Obfuscation',
      points: entropyPoints,
      maxPoints: 20,
      reason: `Measured Shannon entropy is ${evidence.entropy} bits/byte (${
        evidence.entropy >= 6.5 ? 'high packing/obfuscation likelihood' : 'structured log or script payload'
      }).`,
    });

    const multiSignalPoints = indicators.length >= 4 ? 16 : indicators.length >= 2 ? 12 : 6;
    factors.push({
      label: 'Multi-Stage Indicator Density',
      points: multiSignalPoints,
      maxPoints: 20,
      reason: `${indicators.length} distinct forensic indicator events clustered within the same artifact.`,
    });

    const totalScore = Math.min(
      99,
      factors.reduce((acc, f) => acc + f.points, 0)
    );

    const primaryRule = (criticalIndicators[0] || highIndicators[0]).ruleName;
    findings.push({
      id: `fnd-${evidence.id}-primary`,
      caseId: evidence.caseId,
      evidenceId: evidence.id,
      evidenceName: evidence.name,
      title: `${primaryRule} in ${evidence.name}`,
      description: `Automated triage flagged ${indicators.length} suspicious indicator(s) and extracted ${iocs.length} IOC(s) while preserving original artifact integrity.`,
      severity: totalScore >= 85 ? 'Critical' : topSeverity,
      riskScore: totalScore,
      disposition: 'Unreviewed',
      detectedAt: nowIso,
      mitreTechnique: criticalIndicators.length > 0 ? 'T1059 / T1071 — Execution & C2' : 'T1105 — Ingress Tool Transfer',
      affectedAsset: evidence.name,
      relatedIOCs: iocs.slice(0, 4).map((i) => i.value),
      scoreFactors: factors,
      recommendation:
        'Isolate source host from segmented VLAN, block listed external IPs/domains at perimeter firewall, and preserve volatile memory before remediation.',
    });
  } else if (mediumIndicators.length > 0 || iocs.length > 0) {
    const factors: ScoreFactor[] = [
      {
        label: 'Anomaly Signal Strength',
        points: 22,
        maxPoints: 35,
        reason: `${mediumIndicators.length} anomalous auth or network patterns recorded.`,
      },
      {
        label: 'External IOC Exposure',
        points: iocs.length > 0 ? 15 : 5,
        maxPoints: 25,
        reason: `${iocs.length} external indicator(s) extracted for baseline correlation.`,
      },
      {
        label: 'Artifact Entropy',
        points: evidence.entropy >= 6.0 ? 14 : 8,
        maxPoints: 20,
        reason: `Entropy measured at ${evidence.entropy} bits/byte.`,
      },
      {
        label: 'Repeat Frequency',
        points: Math.min(16, mediumIndicators.length * 4 + 4),
        maxPoints: 20,
        reason: 'Low-to-moderate recurrence across parsed artifact lines.',
      },
    ];
    const totalScore = Math.min(74, factors.reduce((acc, f) => acc + f.points, 0));
    findings.push({
      id: `fnd-${evidence.id}-anomaly`,
      caseId: evidence.caseId,
      evidenceId: evidence.id,
      evidenceName: evidence.name,
      title: `Anomalous Activity Detected in ${evidence.name}`,
      description: `Triage parser identified ${mediumIndicators.length} medium-priority warning indicator(s) requiring analyst verification.`,
      severity: totalScore >= 55 ? 'Medium' : 'Low',
      riskScore: totalScore,
      disposition: 'Unreviewed',
      detectedAt: nowIso,
      mitreTechnique: 'T1110 / T1078 — Valid Accounts & Brute Force',
      affectedAsset: evidence.name,
      relatedIOCs: iocs.slice(0, 3).map((i) => i.value),
      scoreFactors: factors,
      recommendation: 'Verify source IP ownership, enforce MFA challenge logs, and monitor for follow-on lateral movement.',
    });
  }

  let overallSev: SeverityLevel = 'Low';
  indicators.forEach((ind) => {
    overallSev = highestSeverity(overallSev, ind.severity);
  });

  const finalStatus = indicators.length > 0 || iocs.length > 0 ? 'Flagged' : 'Completed';
  const summaryNote =
    indicators.length > 0
      ? `Detected ${indicators.length} suspicious indicator(s) and ${iocs.length} IOC(s). Peak severity: ${overallSev}.`
      : `Artifact parsed cleanly with ${timestampSet.size} extracted timestamp(s) and zero malicious signatures.`;

  return {
    indicators,
    extractedTimestamps: Array.from(timestampSet).slice(0, 12),
    iocs,
    findings,
    summaryNote,
    finalStatus,
  };
}
