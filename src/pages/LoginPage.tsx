import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, FileCheck2, Lock, ShieldCheck } from 'lucide-react';
import { CyberTriageLogo } from '../components/CyberTriageLogo';
import { useForensics } from '../context/ForensicContext';

const LOGIN_BACKDROP = '/src/assets/images/cyber_forensic_backdrop_1796306055597.jpg';

export const LoginPage: React.FC = () => {
  const { login, profile } = useForensics();
  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState('forensics-2026');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 320));
    const ok = login(email, password);
    if (!ok) {
      setErrorText('Please enter a valid email address and password (at least 4 characters).');
    }
    setIsSubmitting(false);
  };

  const fillDemoCredentials = () => {
    setEmail('e.vance@cybertriage-lab.org');
    setPassword('forensics-2026');
    setErrorText('');
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#040812] text-slate-100 flex items-center justify-center p-4 sm:p-8">
      {/* Background image with fallback gradient & contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#040812] via-[#09142b] to-[#040812]" />
      <img
        src={LOGIN_BACKDROP}
        alt="Digital forensic network topology background"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-35"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-tr from-[#040812]/95 via-[#071124]/75 to-[#040812]/90" />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Briefing Panel */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-cyan-500/15 bg-[#081021]/75 backdrop-blur-md p-8 sm:p-10">
          <div>
            <CyberTriageLogo />

            <h1 className="mt-8 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              Rapid Digital Forensic Triage &amp; Evidence Integrity
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Import suspect artifacts under read-only SHA-256 verification, correlate Indicators of
              Compromise automatically, and generate explainable risk assessments ready for incident
              escalation.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-800/80 pt-6">
            <div>
              <div className="flex items-center gap-2 text-cyan-400">
                <Lock className="h-4 w-4 shrink-0" />
                <span className="text-xs font-semibold">Chain of Custody</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Non-destructive SHA-256 hashing preserves original artifacts untouched.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-cyan-400">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="text-xs font-semibold">Explainable Risk</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Every threat score breaks down contributing rules, IOCs, and entropy.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-orange-400">
                <FileCheck2 className="h-4 w-4 shrink-0" />
                <span className="text-xs font-semibold">Structured Reports</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Export executive-ready PDF case briefings in one click.
              </p>
            </div>
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div className="lg:col-span-5 flex flex-col justify-center rounded-2xl border border-cyan-500/20 bg-[#0b152a]/85 backdrop-blur-xl p-8 sm:p-10 shadow-2xl">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Investigator Sign In</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Access your active CyberTriage forensic workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-300">
                Investigator Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="investigator@cybertriage-lab.org"
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-[#060c1a] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Use Demo Credentials
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter workspace password"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#060c1a] px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorText && (
              <p role="alert" className="text-xs font-medium text-orange-400">
                {errorText}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:from-cyan-400 hover:to-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60 transition-all cursor-pointer"
            >
              <span>{isSubmitting ? 'Authenticating Session…' : 'Sign In to Workspace'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-7 border-t border-slate-800/80 pt-5 text-xs text-slate-400 leading-relaxed">
            Authorized demonstration environment. Operates strictly on local sample or uploaded
            artifacts without accessing external devices.
          </div>
        </div>
      </div>
    </div>
  );
};
