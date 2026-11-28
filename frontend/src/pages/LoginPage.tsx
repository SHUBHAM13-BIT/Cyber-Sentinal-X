import React, { useState } from 'react';
import { ShieldCheck, Lock, User as UserIcon, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DecryptedText } from '../components/reactbits/DecryptedText';
import { GlassPanel } from '../components/ui/GlassPanel';
import { CyberGridBackground } from '../components/reactbits/CyberGridBackground';

const IS_DEV = import.meta.env.DEV;

export function LoginPage() {
  const { login, register } = useAuth();
  const initialMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mode') === 'register'
      ? 'register'
      : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState(IS_DEV && initialMode === 'login' ? 'analyst' : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(IS_DEV && initialMode === 'login' ? 'SentinelX!2026' : '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
    if (nextMode === 'register' && username === 'analyst') {
      setUsername('');
      setPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(email, username, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070B14] p-4">
      <CyberGridBackground />
      <GlassPanel className="w-full max-w-md p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00D4FF]/40 bg-[#00D4FF]/10 text-[#00D4FF] shadow-[0_0_30px_rgba(0,212,255,0.2)]">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-wider text-white">
            <DecryptedText text="CYBER SENTINEL X" />
          </h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-[#00D4FF]">
            3D Cyber Intelligence Command Center
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-lg border border-slate-800 bg-[#0D1424] p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mode === 'login' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`rounded-md py-1.5 text-xs font-medium transition ${
              mode === 'register' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Register Analyst
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@organization.com"
                  className="w-full rounded-lg border border-slate-800 bg-[#0D1424] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#00D4FF]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Username</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="analyst"
                className="w-full rounded-lg border border-slate-800 bg-[#0D1424] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#00D4FF]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-800 bg-[#0D1424] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#00D4FF]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#00D4FF] py-2.5 text-sm font-semibold text-[#070B14] transition hover:bg-[#38BDF8] disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : mode === 'login' ? 'Access SOC Platform' : 'Create Analyst Account'}
          </button>
        </form>

        {mode === 'login' && (
          <p className="mt-4 text-center font-mono text-[11px] text-slate-500">
            {IS_DEV ? (
              <>
                Local dev credentials prefilled (<span className="text-slate-300">analyst</span>)
              </>
            ) : (
              <>
                First-time setup? Switch to <span className="text-slate-300">Register Analyst</span> to create your account.
              </>
            )}
          </p>
        )}
      </GlassPanel>
    </div>
  );
}
