'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setToken } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('ws_token') : null;
    if (!token) { setChecking(false); return; }
    api.me()
      .then(() => router.replace('/dashboard'))
      .catch(() => { setToken(null); setChecking(false); });
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = mode === 'login'
        ? await api.login({ email, password })
        : await api.register({ name, email, password });
      setToken(res.token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grid-pattern">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col lg:flex-row">
        <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-16">
          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-medium text-brand-200">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
              AI-powered website studio
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build stunning websites with{' '}
              <span className="bg-gradient-to-r from-brand-400 to-sky-400 bg-clip-text text-transparent">WEBSTUDIO AI</span>
            </h1>
            <p className="mt-5 text-lg leading-8 text-slate-300">
              Plan, generate, and manage website projects from one premium workspace. Secure by design, powered by a pluggable AI engine.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { title: 'Secure workspace', desc: 'Auth, validation, and protected APIs.' },
                { title: 'AI generation', desc: 'Structured copy and layouts in seconds.' },
                { title: 'Project control', desc: 'Track drafts from idea to publish.' },
              ].map((f) => (
                <div key={f.title} className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4">
                  <div className="text-sm font-medium text-white">{f.title}</div>
                  <div className="mt-1 text-sm text-slate-400">{f.desc}</div>
                </div>
              ))}
            </div>
            <p className="mt-8 text-xs text-slate-500">
              Runs locally with a free built-in AI provider. No paid subscription required.
            </p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12 lg:px-16">
          <div className="card w-full max-w-md p-8">
            <div className="mb-6">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-ink-950 font-bold">W</div>
                <span className="text-lg font-semibold text-white">WEBSTUDIO AI</span>
              </div>
              <h2 className="mt-6 text-2xl font-semibold text-white">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {mode === 'login' ? 'Sign in to your workspace.' : 'Start building with AI in minutes.'}
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-1 border border-slate-800">
              <button
                onClick={() => setMode('login')}
                className={`rounded-md px-3 py-2 text-sm font-medium transition ${mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Sign in
              </button>
              <button
                onClick={() => setMode('register')}
                className={`rounded-md px-3 py-2 text-sm font-medium transition ${mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                Create account
              </button>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="label" htmlFor="name">Full name</label>
                  <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" required minLength={2} />
                </div>
              )}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} required minLength={mode === 'register' ? 8 : 1} />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              By continuing, you agree to use this workspace responsibly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
