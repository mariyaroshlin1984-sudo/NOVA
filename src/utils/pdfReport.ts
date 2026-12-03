import { jsPDF } from 'jspdf';
import type {
  EvidenceFile,
  InvestigationCase,
  IOCRecord,
  ThreatFinding,
  UserProfile,
} from '../types/forensics';
import { formatBytes, formatTimestampUTC } from './forensicEngine';

export function exportInvestigationPdfReport(params: {
  investigationCase: InvestigationCase;
  evidenceFiles: EvidenceFile[];
  iocs: IOCRecord[];
  findings: ThreatFinding[];
  investigator: UserProfile;
}): void {
  const { investigationCase, evidenceFiles, iocs, findings, investigator } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  // Top Header Banner
  doc.setFillColor(7, 16, 34);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFillColor(6, 182, 212);
  doc.rect(0, 86, pageWidth, 3, 'F');

  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CYBERTRIAGE DIGITAL FORENSIC REPORT', margin, 32);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(18);
  doc.text(`${investigationCase.id}: ${investigationCase.title}`, margin, 56);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Generated: ${formatTimestampUTC(new Date().toISOString())}  |  Lead: ${investigationCase.leadInvestigator}  |  Prepared by: ${investigator.name} (${investigator.badgeId})`,
    margin,
    74
  );

  y = 112;

  // Section 1: Case Information
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Case Overview & Scope', margin, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const metaPairs = [
    `Status: ${investigationCase.status}`,
    `Priority: ${investigationCase.priority}`,
    `Environment: ${investigationCase.targetEnvironment}`,
    `Created: ${formatTimestampUTC(investigationCase.createdAt)}`,
  ];
  doc.text(metaPairs.join('   •   '), margin, y);
  y += 16;

  const descLines = doc.splitTextToSize(investigationCase.description, contentWidth);
  doc.text(descLines, margin, y);
  y += descLines.length * 13 + 16;

  // Section 2: Evidence Summary & Chain of Custody
  ensureSpace(90);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`2. Evidence Inventory & SHA-256 Integrity (${evidenceFiles.length} Artifacts)`, margin, y);
  y += 16;

  if (evidenceFiles.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No evidence artifacts attached to this investigation case.', margin, y);
    y += 22;
  } else {
    evidenceFiles.forEach((ev, idx) => {
      ensureSpace(48);
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y - 10, contentWidth, 38, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${idx + 1}. ${ev.name} (${formatBytes(ev.size)} · ${ev.magicSignature} · ${ev.analysisStatus})`,
        margin + 8,
        y + 3
      );
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(`SHA-256: ${ev.sha256}`, margin + 8, y + 18);
      y += 46;
    });
  }

  // Section 3: Detected Indicators of Compromise
  ensureSpace(80);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`3. Detected Indicators of Compromise (${iocs.length} IOCs)`, margin, y);
  y += 16;

  if (iocs.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No Indicators of Compromise detected for this case.', margin, y);
    y += 22;
  } else {
    iocs.slice(0, 20).forEach((ioc) => {
      ensureSpace(30);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(`[${ioc.severity.toUpperCase()}] ${ioc.type}: `, margin, y);
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.text(ioc.value.slice(0, 68), margin + 125, y);
      y += 12;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Category: ${ioc.threatCategory} · Source: ${ioc.evidenceName} · Confidence: ${ioc.confidence}%`, margin + 8, y);
      y += 16;
    });
  }

  // Section 4: Prioritized Risk Assessment & Explainable Scoring
  ensureSpace(90);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`4. Prioritized Threat Findings & Explainable Risk Assessment (${findings.length})`, margin, y);
  y += 16;

  const sortedFindings = [...findings].sort((a, b) => b.riskScore - a.riskScore);
  if (sortedFindings.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No prioritized risk findings generated yet.', margin, y);
    y += 22;
  } else {
    sortedFindings.forEach((finding, idx) => {
      ensureSpace(95);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${idx + 1}. [${finding.severity} · Score ${finding.riskScore}/100] ${finding.title}`,
        margin,
        y
      );
      y += 14;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const bodyLines = doc.splitTextToSize(
        `${finding.description} (${finding.mitreTechnique} · Status: ${finding.disposition})`,
        contentWidth
      );
      doc.text(bodyLines, margin, y);
      y += bodyLines.length * 12 + 4;

      finding.scoreFactors.forEach((factor) => {
        ensureSpace(16);
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(`  + ${factor.points}/${factor.maxPoints} pts — ${factor.label}: ${factor.reason}`, margin, y);
        y += 12;
      });

      const recLines = doc.splitTextToSize(`Recommended Action: ${finding.recommendation}`, contentWidth);
      ensureSpace(recLines.length * 12 + 10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(14, 116, 144);
      doc.text(recLines, margin, y + 2);
      y += recLines.length * 12 + 14;
    });
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `CyberTriage Digital Forensic Platform · Read-Only Evidence Integrity Verified · Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 22
    );
  }

  doc.save(`${investigationCase.id}_CyberTriage_Report.pdf`);
}
