'use client';

import { useState, useEffect } from 'react';
import { authenticateWithGoogle, authenticateWithEmail, AuthMode, UserRole, WORKER_ACCESS_CODE } from '@/lib/db';
import {
  signInWithFirebaseGooglePopup,
} from '@/lib/firebase-auth';
import { isFirebaseConfigured } from '@/lib/firebase';

interface AuthPageProps {
  onAuthSuccess: () => void | Promise<void>;
}

interface CitizenFormState {
  error: string;
  loading: boolean;
  mode: AuthMode;
}

interface WorkerFormState {
  email: string;
  password: string;
  name: string;
  pinCode: string;
  error: string;
  loading: boolean;
  mode: AuthMode;
}

/* ─── Animated background particles ────────────────────────────────────── */

function FloatingParticles() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Gradient orbs */}
      <div
        className="absolute rounded-full blur-3xl opacity-20"
        style={{
          width: '600px', height: '600px',
          background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)',
          top: '-10%', right: '-5%',
          animation: 'float-orb 20s ease-in-out infinite',
        }}
      />
      <div
        className="absolute rounded-full blur-3xl opacity-15"
        style={{
          width: '500px', height: '500px',
          background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)',
          bottom: '-15%', left: '-8%',
          animation: 'float-orb 25s ease-in-out infinite reverse',
        }}
      />
      <div
        className="absolute rounded-full blur-3xl opacity-10"
        style={{
          width: '400px', height: '400px',
          background: 'radial-gradient(circle, #06b6d4 0%, transparent 70%)',
          top: '40%', left: '50%',
          animation: 'float-orb 18s ease-in-out infinite 5s',
        }}
      />
      {/* Floating dots */}
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            width: `${3 + (i % 4) * 2}px`,
            height: `${3 + (i % 4) * 2}px`,
            background: ['#818cf8', '#fbbf24', '#34d399', '#f472b6', '#60a5fa'][i % 5],
            opacity: 0.3 + (i % 3) * 0.1,
            left: `${8 + (i * 7.5) % 85}%`,
            top: `${10 + (i * 11.3) % 75}%`,
            animation: `float-dot ${4 + (i % 3) * 2}s ease-in-out infinite ${i * 0.5}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ─── Spinner ──────────────────────────────────────────────────────────── */

function Spinner() {
  return (
    <svg className="mr-2 inline h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.37 0 0 5.37 0 12h4Z" />
    </svg>
  );
}

/* ─── Citizen Panel (Google only) ───────────────────────────────────────── */

function CitizenPanel({
  form,
  onModeChange,
  onGoogle,
  googleEnabled,
}: {
  form: CitizenFormState;
  onModeChange: (mode: AuthMode) => void;
  onGoogle: () => void;
  googleEnabled: boolean;
}) {
  return (
    <section
      className="group relative overflow-hidden rounded-3xl border shadow-2xl transition-all duration-500 hover:shadow-amber-500/10"
      style={{
        borderColor: 'rgba(251, 191, 36, 0.15)',
        background: 'linear-gradient(135deg, rgba(15,23,42,0.95), rgba(30,41,59,0.9))',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Header glow bar */}
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: 'linear-gradient(90deg, #f59e0b, #ef4444, #f59e0b)' }} />

      {/* Decorative corner accent */}
      <div
        className="absolute right-0 top-0 h-32 w-32 opacity-20 transition-opacity duration-500 group-hover:opacity-30"
        style={{ background: 'radial-gradient(circle at top right, #f59e0b, transparent 70%)' }}
      />

      <div className="relative px-7 pb-7 pt-8">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl shadow-lg"
                style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
              >
                <span className="text-lg">🏙️</span>
              </div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.35em]"
                style={{ color: 'rgba(251,191,36,0.7)' }}
              >
                Public Section
              </p>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Citizen Access</h2>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.85)' }}>
              Report issues, upvote problems, and track community updates.
            </p>
          </div>
          <div
            className="flex-shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider"
            style={{
              background: form.mode === 'signin'
                ? 'rgba(251,191,36,0.12)' : 'rgba(52,211,153,0.12)',
              color: form.mode === 'signin' ? '#fbbf24' : '#34d399',
              border: `1px solid ${form.mode === 'signin' ? 'rgba(251,191,36,0.2)' : 'rgba(52,211,153,0.2)'}`,
            }}
          >
            {form.mode === 'signin' ? '🔓 Sign in' : '✨ New'}
          </div>
        </div>

        {/* Mode toggle */}
        <div
          className="mb-5 grid grid-cols-2 gap-1 rounded-2xl p-1"
          style={{ background: 'rgba(30,41,59,0.8)' }}
        >
          {(['signin', 'signup'] as AuthMode[]).map(mode => (
            <button
              key={mode}
              type="button"
              onClick={() => onModeChange(mode)}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300"
              style={{
                background: form.mode === mode
                  ? 'linear-gradient(135deg, rgba(251,191,36,0.15), rgba(239,68,68,0.1))'
                  : 'transparent',
                color: form.mode === mode ? '#fbbf24' : 'rgba(148,163,184,0.6)',
                boxShadow: form.mode === mode ? '0 2px 12px rgba(251,191,36,0.1)' : 'none',
              }}
            >
              {mode === 'signin' ? '🔑 Sign in' : '📝 Sign up'}
            </button>
          ))}
        </div>

        {/* Info card */}
        <div
          className="mb-5 rounded-2xl p-4"
          style={{
            background: 'rgba(30,41,59,0.6)',
            border: '1px solid rgba(148,163,184,0.08)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
              style={{ background: 'rgba(251,191,36,0.1)' }}
            >
              <span className="text-base">🌐</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Google Account</p>
              <p className="text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>
                Use your Google account to {form.mode === 'signin' ? 'sign in' : 'create your citizen account'}.
              </p>
            </div>
          </div>
        </div>

        {/* Error */}
        {form.error && (
          <div
            className="mb-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
            style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.2)',
              color: '#fca5a5',
            }}
          >
            <span>⚠️</span>
            {form.error}
          </div>
        )}

        {/* Google button */}
        <button
          type="button"
          onClick={onGoogle}
          disabled={form.loading || !googleEnabled}
          className="flex w-full items-center justify-center gap-3 rounded-2xl px-4 py-4 text-sm font-bold transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#e2e8f0',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }}
          onMouseEnter={e => {
            if (!form.loading && googleEnabled) {
              (e.target as HTMLElement).style.background = 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))';
              (e.target as HTMLElement).style.borderColor = 'rgba(251,191,36,0.3)';
              (e.target as HTMLElement).style.boxShadow = '0 8px 30px rgba(251,191,36,0.1)';
            }
          }}
          onMouseLeave={e => {
            (e.target as HTMLElement).style.background = 'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))';
            (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)';
            (e.target as HTMLElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
          }}
        >
          {form.loading ? (
            <>
              <Spinner />
              Connecting to Google...
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              {form.mode === 'signin' ? 'Sign in with Google' : 'Sign up with Google'}
            </>
          )}
        </button>

        {!googleEnabled && (
          <p className="mt-3 text-center text-xs" style={{ color: 'rgba(251,191,36,0.6)' }}>
            Add your Firebase keys to <code className="rounded bg-white/5 px-1.5 py-0.5 text-[10px]">.env.local</code> and follow <code className="rounded bg-white/5 px-1.5 py-0.5 text-[10px]">FIREBASE_SETUP.md</code> to enable Google sign-in.
          </p>
        )}
      </div>
    </section>
  );
}

/* ─── Worker Panel (Email/Password + Pin) ───────────────────────────────── */

function WorkerPanel({
  form,
  onModeChange,
  onFieldChange,
  onSubmit,
}: {
  form: WorkerFormState;
  onModeChange: (mode: AuthMode) => void;
  onFieldChange: (patch: Partial<WorkerFormState>) => void;
  onSubmit: () => void;
}) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !form.loading) {
      onSubmit();
    }
  };

  const inputBaseStyle: React.CSSProperties = {
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid rgba(99,102,241,0.15)',
    color: '#e2e8f0',
    outline: 'none',
    transition: 'all 0.3s ease',
  };

  return (
    <section
      className="group relative overflow-hidden rounded-3xl border shadow-2xl transition-all duration-500 hover:shadow-indigo-500/10"
      style={{
        borderColor: 'rgba(99,102,241,0.15)',
        background: 'linear-gradient(135deg, rgba(15,23,42,0.95), rgba(30,41,59,0.9))',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Header glow bar */}
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: 'linear-gradient(90deg, #6366f1, #06b6d4, #6366f1)' }} />

      {/* Decorative corner accent */}
      <div
        className="absolute right-0 top-0 h-32 w-32 opacity-20 transition-opacity duration-500 group-hover:opacity-30"
        style={{ background: 'radial-gradient(circle at top right, #6366f1, transparent 70%)' }}
      />

      <div className="relative px-7 pb-7 pt-8">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl shadow-lg"
                style={{ background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}
              >
                <span className="text-lg">🛠️</span>
              </div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.35em]"
                style={{ color: 'rgba(99,102,241,0.7)' }}
              >
                Protected Section
              </p>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Worker Access</h2>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.85)' }}>
              Resolve issues, earn points, and manage your token rewards.
            </p>
          </div>
          <div
            className="flex-shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider"
            style={{
              background: form.mode === 'signin'
                ? 'rgba(99,102,241,0.12)' : 'rgba(6,182,212,0.12)',
              color: form.mode === 'signin' ? '#818cf8' : '#22d3ee',
              border: `1px solid ${form.mode === 'signin' ? 'rgba(99,102,241,0.2)' : 'rgba(6,182,212,0.2)'}`,
            }}
          >
            {form.mode === 'signin' ? '🔓 Sign in' : '✨ New'}
          </div>
        </div>

        {/* Mode toggle */}
        <div
          className="mb-5 grid grid-cols-2 gap-1 rounded-2xl p-1"
          style={{ background: 'rgba(30,41,59,0.8)' }}
        >
          {(['signin', 'signup'] as AuthMode[]).map(mode => (
            <button
              key={mode}
              type="button"
              onClick={() => onModeChange(mode)}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300"
              style={{
                background: form.mode === mode
                  ? 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.1))'
                  : 'transparent',
                color: form.mode === mode ? '#818cf8' : 'rgba(148,163,184,0.6)',
                boxShadow: form.mode === mode ? '0 2px 12px rgba(99,102,241,0.1)' : 'none',
              }}
            >
              {mode === 'signin' ? '🔑 Sign in' : '📝 Sign up'}
            </button>
          ))}
        </div>

        {/* Form fields */}
        <div className="space-y-4" onKeyDown={handleKeyDown}>
          {form.mode === 'signup' && (
            <div className="space-y-1.5">
              <label
                className="block text-[10px] font-bold uppercase tracking-[0.25em]"
                style={{ color: 'rgba(148,163,184,0.6)' }}
              >
                Full Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={e => onFieldChange({ name: e.target.value })}
                placeholder="Enter your full name"
                required
                className="w-full rounded-xl px-4 py-3.5 text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500/30"
                style={inputBaseStyle}
                onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(99,102,241,0.15)'; }}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              className="block text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ color: 'rgba(148,163,184,0.6)' }}
            >
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={e => onFieldChange({ email: e.target.value })}
              placeholder="worker@example.com"
              required
              className="w-full rounded-xl px-4 py-3.5 text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500/30"
              style={inputBaseStyle}
              onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(99,102,241,0.15)'; }}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ color: 'rgba(148,163,184,0.6)' }}
            >
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={e => onFieldChange({ password: e.target.value })}
              placeholder="Enter your password"
              required
              className="w-full rounded-xl px-4 py-3.5 text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500/30"
              style={inputBaseStyle}
              onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(99,102,241,0.15)'; }}
            />
          </div>

          <div className="space-y-1.5">
            <label
              className="block text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ color: 'rgba(148,163,184,0.6)' }}
            >
              Worker Pin Code
            </label>
            <input
              type="password"
              value={form.pinCode}
              onChange={e => onFieldChange({ pinCode: e.target.value })}
              placeholder="Enter 4-digit worker pin"
              required
              maxLength={4}
              className="w-full rounded-xl px-4 py-3.5 text-sm font-mono tracking-[0.5em] placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500/30"
              style={inputBaseStyle}
              onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(99,102,241,0.15)'; }}
            />
            <p className="flex items-center gap-1.5 text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[8px]" style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>🔒</span>
              Only authorized workers with the correct pin can access this section.
            </p>
          </div>

          {/* Error */}
          {form.error && (
            <div
              className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
              style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: '#fca5a5',
              }}
            >
              <span>⚠️</span>
              {form.error}
            </div>
          )}

          {/* Submit button */}
          <button
            type="button"
            onClick={onSubmit}
            disabled={form.loading}
            className="w-full rounded-2xl px-4 py-4 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
            }}
            onMouseEnter={e => {
              if (!form.loading) {
                (e.target as HTMLElement).style.boxShadow = '0 8px 30px rgba(99,102,241,0.4)';
                (e.target as HTMLElement).style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={e => {
              (e.target as HTMLElement).style.boxShadow = '0 4px 20px rgba(99,102,241,0.3)';
              (e.target as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            {form.loading ? (
              <>
                <Spinner />
                {form.mode === 'signin' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              <>
                {form.mode === 'signin' ? '🔑 Sign in as Worker' : '📋 Create Worker Account'}
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ─── Main Auth Page ─────────────────────────────────────────────────────── */

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [citizenForm, setCitizenForm] = useState<CitizenFormState>({
    error: '',
    loading: false,
    mode: 'signin',
  });

  const [workerForm, setWorkerForm] = useState<WorkerFormState>({
    email: '',
    password: '',
    name: '',
    pinCode: '',
    error: '',
    loading: false,
    mode: 'signin',
  });

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCitizen = (patch: Partial<CitizenFormState>) =>
    setCitizenForm(prev => ({ ...prev, ...patch }));

  const updateWorker = (patch: Partial<WorkerFormState>) =>
    setWorkerForm(prev => ({ ...prev, ...patch }));

  /* ── Citizen: Google popup auth ─── */

  const handleCitizenGoogle = async () => {
    updateCitizen({ error: '', loading: true });

    try {
      if (!isFirebaseConfigured()) {
        throw new Error('Firebase is not configured yet.');
      }

      const profile = await signInWithFirebaseGooglePopup();

      await authenticateWithGoogle(
        {
          googleId: profile.uid,
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
        },
        'user',
        citizenForm.mode,
      );

      updateCitizen({ loading: false });
      await onAuthSuccess();
    } catch (error) {
      updateCitizen({
        error: error instanceof Error ? error.message : 'Google login failed.',
        loading: false,
      });
    }
  };

  /* ── Worker: Email/Password auth ─── */

  const handleWorkerSubmit = async () => {
    updateWorker({ error: '', loading: true });

    try {
      await authenticateWithEmail(
        workerForm.email,
        workerForm.password,
        workerForm.name,
        'worker',
        workerForm.mode,
        workerForm.pinCode,
      );

      updateWorker({ loading: false });
      await onAuthSuccess();
    } catch (error) {
      updateWorker({
        error: error instanceof Error ? error.message : 'Login failed.',
        loading: false,
      });
    }
  };

  const firebaseEnabled = isFirebaseConfigured();

  return (
    <div
      className="relative min-h-screen overflow-hidden px-4 py-10 text-white"
      style={{
        background: 'linear-gradient(135deg, #0a0e1a 0%, #0f172a 30%, #131c33 60%, #0e1525 100%)',
      }}
    >
      {/* Animated background */}
      {mounted && <FloatingParticles />}

      {/* Grid pattern overlay */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: `linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Hero Header */}
        <div className="mb-12 text-center" style={{ animation: 'fade-in-up 0.8s ease-out' }}>
          {/* Logo */}
          <div className="mb-6 inline-flex items-center justify-center">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-2xl"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #f59e0b)',
                boxShadow: '0 8px 40px rgba(99,102,241,0.3)',
              }}
            >
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-10 w-10">
                <rect x="6" y="12" width="10" height="16" rx="2" fill="white" opacity="0.9" />
                <rect x="20" y="8" width="10" height="20" rx="2" fill="white" opacity="0.9" />
                <rect x="8" y="15" width="3" height="3" rx="0.5" fill="#6366f1" />
                <rect x="22" y="11" width="3" height="3" rx="0.5" fill="#f59e0b" />
                <rect x="22" y="18" width="3" height="3" rx="0.5" fill="#6366f1" />
                <rect x="3" y="28" width="30" height="2" rx="1" fill="white" opacity="0.4" />
              </svg>
            </div>
          </div>

          <div
            className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full px-5 py-2"
            style={{
              background: 'rgba(99,102,241,0.08)',
              border: '1px solid rgba(99,102,241,0.15)',
            }}
          >
            <div className="h-1.5 w-1.5 rounded-full" style={{ background: '#34d399', boxShadow: '0 0 8px #34d399' }} />
            <span className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: 'rgba(148,163,184,0.8)' }}>
              Community Portal
            </span>
          </div>

          <h1
            className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl"
            style={{
              background: 'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 50%, #e2e8f0 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Community Portal
          </h1>

          <p
            className="mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
            style={{ color: 'rgba(148,163,184,0.7)' }}
          >
            Citizens sign in with Google • Workers sign in with email, password, and pin code
          </p>

          {/* Stats pills */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {[
              { label: 'Secure Auth', icon: '🔐' },
              { label: 'Real-time Updates', icon: '⚡' },
              { label: 'Community Driven', icon: '🤝' },
            ].map(stat => (
              <div
                key={stat.label}
                className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium"
                style={{
                  background: 'rgba(30,41,59,0.6)',
                  border: '1px solid rgba(148,163,184,0.08)',
                  color: 'rgba(148,163,184,0.7)',
                }}
              >
                <span>{stat.icon}</span>
                {stat.label}
              </div>
            ))}
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid gap-8 lg:grid-cols-2" style={{ animation: 'fade-in-up 0.8s ease-out 0.2s both' }}>
          <CitizenPanel
            form={citizenForm}
            onModeChange={mode => setCitizenForm({ error: '', loading: false, mode })}
            onGoogle={() => void handleCitizenGoogle()}
            googleEnabled={firebaseEnabled}
          />

          <WorkerPanel
            form={workerForm}
            onModeChange={mode =>
              setWorkerForm(prev => ({ ...prev, error: '', mode }))
            }
            onFieldChange={updateWorker}
            onSubmit={() => void handleWorkerSubmit()}
          />
        </div>

        {/* Footer */}
        <p
          className="mt-10 text-center text-xs"
          style={{ color: 'rgba(148,163,184,0.35)' }}
        >
          © {new Date().getFullYear()} Community Portal • Built for better communities
        </p>
      </div>

      {/* Style tag for animations */}
      <style jsx>{`
        @keyframes float-orb {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -20px) scale(1.05); }
          66% { transform: translate(-20px, 15px) scale(0.95); }
        }
        @keyframes float-dot {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.3; }
          50% { transform: translateY(-15px) scale(1.3); opacity: 0.6; }
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
