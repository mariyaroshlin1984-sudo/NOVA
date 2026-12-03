import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { ForensicProvider, useForensics } from './context/ForensicContext';
import { CaseManagementPage } from './pages/CaseManagementPage';
import { DashboardPage } from './pages/DashboardPage';
import { EvidenceUploadPage } from './pages/EvidenceUploadPage';
import { ForensicAnalysisPage } from './pages/ForensicAnalysisPage';
import { InvestigationReportPage } from './pages/InvestigationReportPage';
import { IOCDetectionPage } from './pages/IOCDetectionPage';
import { LoginPage } from './pages/LoginPage';
import { SettingsPage } from './pages/SettingsPage';
import { ThreatPrioritizationPage } from './pages/ThreatPrioritizationPage';

const WorkspaceRouter: React.FC = () => {
  const { isAuthenticated, currentPage } = useForensics();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'upload':
        return <EvidenceUploadPage />;
      case 'analysis':
        return <ForensicAnalysisPage />;
      case 'iocs':
        return <IOCDetectionPage />;
      case 'prioritization':
        return <ThreatPrioritizationPage />;
      case 'reports':
        return <InvestigationReportPage />;
      case 'cases':
        return <CaseManagementPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPage}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export default function App() {
  return (
    <ForensicProvider>
      <WorkspaceRouter />
      <ToastContainer />
    </ForensicProvider>
  );
}
