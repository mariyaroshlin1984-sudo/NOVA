import React, { useState } from 'react';
import { Bell, Moon, RotateCcw, Save, Sun, User } from 'lucide-react';
import { useForensics } from '../context/ForensicContext';
import type { AppSettings } from '../types/forensics';

export const SettingsPage: React.FC = () => {
  const { profile, updateProfile, settings, updateSettings, resetDemoWorkspace } = useForensics();
  const [formProfile, setFormProfile] = useState(profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(formProfile);
  };

  const toggleSetting = (key: keyof Pick<
    AppSettings,
    'notifyCriticalIOC' | 'notifyHashMismatch' | 'notifyAnalysisComplete' | 'autoRunTriageOnUpload'
  >) => {
    updateSettings({ [key]: !settings[key] });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Investigator Profile */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-4">
          <User className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Investigator Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Displayed on chain-of-custody logs and exported PDF forensic reports
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={formProfile.name}
              onChange={(e) => setFormProfile({ ...formProfile, name: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              required
              value={formProfile.email}
              onChange={(e) => setFormProfile({ ...formProfile, email: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Role / Title
            </label>
            <input
              id="prof-role"
              type="text"
              value={formProfile.role}
              onChange={(e) => setFormProfile({ ...formProfile, role: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-badge" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Investigator Badge ID
            </label>
            <input
              id="prof-badge"
              type="text"
              value={formProfile.badgeId}
              onChange={(e) => setFormProfile({ ...formProfile, badgeId: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 font-mono text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-org" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Organization / Unit
            </label>
            <input
              id="prof-org"
              type="text"
              value={formProfile.organization}
              onChange={(e) => setFormProfile({ ...formProfile, organization: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060d1c] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 transition-all cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      </section>

      {/* Theme Settings */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-4">
          <Moon className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Theme &amp; Workspace Appearance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select the interface contrast profile best suited for your triage environment
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(
            [
              {
                id: 'dark-navy',
                title: 'Dark Navy Forensic',
                desc: 'Default deep navy gradient with cyan & orange highlights.',
                icon: Moon,
              },
              {
                id: 'midnight',
                title: 'Midnight Obsidian',
                desc: 'Low-glare dark workspace optimized for extended log review.',
                icon: Moon,
              },
              {
                id: 'light',
                title: 'Crisp Light Mode',
                desc: 'High-brightness daylight theme for courtroom or presentation rooms.',
                icon: Sun,
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const selected = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSettings({ theme: opt.id })}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  {selected && (
                    <span className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  {opt.title}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notification & Automation Settings */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-4">
          <Bell className="h-4 w-4 text-orange-500" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Notification &amp; Triage Automation Preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Control real-time toast alerts and automatic evidence parsing
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
          {(
            [
              {
                key: 'notifyCriticalIOC',
                title: 'Critical IOC Alerts',
                desc: 'Display immediate alerts when automated triage detects Critical severity indicators.',
              },
              {
                key: 'notifyHashMismatch',
                title: 'Evidence Integrity Warnings',
                desc: 'Alert if SHA-256 verification detects unexpected digest mismatches.',
              },
              {
                key: 'notifyAnalysisComplete',
                title: 'Analysis Completion Notifications',
                desc: 'Notify when queued forensic artifact inspection finishes.',
              },
              {
                key: 'autoRunTriageOnUpload',
                title: 'Auto-Run Triage After Evidence Ingestion',
                desc: 'Automatically parse indicators and compute risk scores immediately after SHA-256 lock.',
              },
            ] as const
          ).map((item) => {
            const enabled = settings[item.key];
            return (
              <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleSetting(item.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    enabled ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Demo Data Management */}
      <section className="glass-panel rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Reset Local Demonstration Workspace
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Restore initial sample cases, evidence artifacts, IOCs, and risk findings stored in browser localStorage.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-orange-500/40 px-4 py-2 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-500/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Demo Data</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoWorkspace();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
