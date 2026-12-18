'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setToken, type User, type Project, type GenerationOutput, type Deployment } from '@/lib/api';

const emptyForm = { name: '', description: '', industry: '', style: '' };

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Create a high-converting landing page with a clear hero, services, testimonials, and contact section.');
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState<GenerationOutput | null>(null);
  const [providerInfo, setProviderInfo] = useState<{ name: string; configured: boolean; active: boolean }[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [deploying, setDeploying] = useState<'preview' | 'publish' | null>(null);

  const selected = useMemo(() => projects.find((p) => p.id === selectedId) || null, [projects, selectedId]);

  async function loadAll() {
    try {
      setLoading(true);
      const [meRes, projRes] = await Promise.all([api.me(), api.listProjects()]);
      setUser(meRes.user);
      setProjects(projRes.projects);
      if (!selectedId && projRes.projects.length > 0) setSelectedId(projRes.projects[0].id);
      api.getProviders().then((r) => setProviderInfo(r.providers)).catch(() => {});
      api.listDeployments().then((r) => setDeployments(r.deployments)).catch(() => {});
    } catch (err: any) {
      if (err.status === 401) {
        setToken(null);
        router.replace('/');
        return;
      }
      setError(err.message || 'Failed to load workspace');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const res = await api.createProject({
        name: form.name,
        description: form.description || undefined,
        industry: form.industry || undefined,
        style: form.style || undefined,
      });
      setProjects((prev) => [res.project, ...prev]);
      setSelectedId(res.project.id);
      setForm(emptyForm);
      setNotice('Project created.');
    } catch (err: any) {
      setError(err.message || 'Could not create project');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this project? This cannot be undone.')) return;
    setError(null);
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (selectedId === id) { setSelectedId(null); setOutput(null); }
      setNotice('Project deleted.');
    } catch (err: any) {
      setError(err.message || 'Could not delete project');
    }
  }

  async function handleGenerate() {
    if (!selected) return;
    setError(null);
    setNotice(null);
    setGenerating(true);
    try {
      const res = await api.generate({ projectId: selected.id, prompt });
      setOutput(res.generation.output);
      setProjects((prev) => prev.map((p) => p.id === selected.id ? { ...p, status: 'GENERATED', updatedAt: new Date().toISOString() } : p));
      setNotice(`Generated with ${res.generation.provider} provider.`);
    } catch (err: any) {
      setError(err.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeploy(kind: 'preview' | 'publish') {
    if (!selected) return;
    setError(null);
    setNotice(null);
    setDeploying(kind);
    try {
      const res = kind === 'preview'
        ? await api.createPreview({ projectId: selected.id })
        : await api.publish({ projectId: selected.id });
      setDeployments((prev) => [res.deployment, ...prev]);
      if (kind === 'publish') {
        setProjects((prev) => prev.map((p) => p.id === selected.id ? { ...p, status: 'PUBLISHED' } : p));
      }
      setNotice(kind === 'preview' ? 'Preview deployment created.' : 'Project published to Vercel.');
    } catch (err: any) {
      setError(err.message || 'Deployment failed');
    } finally {
      setDeploying(null);
    }
  }

  function logout() {
    setToken(null);
    router.replace('/');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">Loading your workspace...</div>
    );
  }

  const activeProvider = providerInfo.find((p) => p.active);

  return (
    <div className="min-h-screen bg-grid-pattern">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-ink-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-ink-950 font-bold">W</div>
            <div>
              <div className="text-sm font-semibold text-white">WEBSTUDIO AI</div>
              <div className="text-[11px] text-slate-400">Workspace</div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-sm text-slate-200">{user?.name}</div>
              <div className="text-[11px] text-slate-500">{user?.email}</div>
            </div>
            <button onClick={logout} className="btn-secondary px-3 py-2 text-xs">Sign out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
        {notice && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{notice}</div>}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <div className="text-xs uppercase tracking-wide text-slate-400">Projects</div>
            <div className="mt-2 text-3xl font-semibold text-white">{projects.length}</div>
            <div className="mt-1 text-sm text-slate-400">in your workspace</div>
          </div>
          <div className="card p-5">
            <div className="text-xs uppercase tracking-wide text-slate-400">AI Provider</div>
            <div className="mt-2 text-2xl font-semibold text-white capitalize">{activeProvider?.name || 'local'}</div>
            <div className="mt-1 text-sm text-slate-400">{activeProvider?.configured ? 'Configured and ready' : 'Not configured'}</div>
          </div>
          <div className="card p-5">
            <div className="text-xs uppercase tracking-wide text-slate-400">Status</div>
            <div className="mt-2 text-2xl font-semibold text-emerald-300">Online</div>
            <div className="mt-1 text-sm text-slate-400">Backend connected</div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-6">
            <div className="card p-5">
              <h2 className="text-base font-semibold text-white">New project</h2>
              <p className="mt-1 text-sm text-slate-400">Define the basics. You can generate content next.</p>
              <form onSubmit={handleCreate} className="mt-4 space-y-3">
                <div>
                  <label className="label">Project name</label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Landing Page" required minLength={2} />
                </div>
                <div>
                  <label className="label">Industry <span className="text-slate-500">(optional)</span></label>
                  <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="SaaS, Restaurant, Agency..." />
                </div>
                <div>
                  <label className="label">Style <span className="text-slate-500">(optional)</span></label>
                  <input className="input" value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} placeholder="Modern, minimal, playful..." />
                </div>
                <div>
                  <label className="label">Description <span className="text-slate-500">(optional)</span></label>
                  <textarea className="input min-h-[84px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this website for?" />
                </div>
                <button type="submit" className="btn-primary w-full" disabled={creating}>{creating ? 'Creating...' : 'Create project'}</button>
              </form>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Your projects</h2>
                <span className="text-xs text-slate-500">{projects.length}</span>
              </div>
              <div className="mt-4 space-y-2 max-h-[420px] overflow-auto pr-1">
                {projects.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-400">
                    No projects yet. Create your first one.
                  </div>
                )}
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setSelectedId(p.id); setOutput(null); setNotice(null); }}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition ${selectedId === p.id ? 'border-brand-500/60 bg-brand-500/10' : 'border-slate-800 bg-slate-950/30 hover:border-slate-700'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-white">{p.name}</div>
                        <div className="mt-0.5 text-xs text-slate-400">{p.industry || 'General'} · {p.style || 'Default style'}</div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${p.status === 'GENERATED' ? 'bg-emerald-500/15 text-emerald-300' : p.status === 'PUBLISHED' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-700/50 text-slate-300'}`}>
                        {p.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="card p-6">
              {!selected ? (
                <div className="py-16 text-center">
                  <div className="text-lg font-medium text-white">Select a project</div>
                  <p className="mt-2 text-sm text-slate-400">Choose a project from the list to generate AI content.</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-white">{selected.name}</h2>
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">{selected.status}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{selected.description || 'No description yet.'}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                        {selected.industry && <span className="rounded bg-slate-800/80 px-2 py-1">{selected.industry}</span>}
                        {selected.style && <span className="rounded bg-slate-800/80 px-2 py-1">{selected.style}</span>}
                      </div>
                    </div>
                    <button onClick={() => handleDelete(selected.id)} className="btn-secondary text-red-300 border-red-900/50 hover:bg-red-950/30">Delete</button>
                  </div>

                  <div className="mt-6 border-t border-slate-800 pt-6">
                    <label className="label">Generation prompt</label>
                    <textarea className="input min-h-[110px]" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Describe the website you want..." />
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">
                        Uses the server-configured AI provider. Default is the free local provider.
                      </p>
                      <button onClick={handleGenerate} disabled={generating || prompt.trim().length < 10} className="btn-primary">
                        {generating ? 'Generating...' : 'Generate with AI'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {output && (
              <div className="card p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Generated draft</h3>
                    <p className="text-sm text-slate-400">Provider: <span className="text-brand-300">{output.provider}</span></p>
                  </div>
                  <div className="flex gap-2">
                    {output.colorPalette?.slice(0, 4).map((c, i) => (
                      <div key={i} className="h-7 w-7 rounded-md border border-white/10" style={{ backgroundColor: c }} title={c} />
                    ))}
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
                  <p className="text-xs uppercase tracking-wider text-brand-300">Headline</p>
                  <h4 className="mt-2 text-2xl font-semibold text-white">{output.headline}</h4>
                  <p className="mt-2 text-slate-300">{output.tagline}</p>
                  <div className="mt-4">
                    <a className="btn-primary inline-flex" href={output.cta?.href || '#'} onClick={(e) => e.preventDefault()}>
                      {output.cta?.label || 'Get Started'}
                    </a>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {output.sections?.map((s, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
                      <div className="text-sm font-semibold text-white">{s.title}</div>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{s.body}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
                    <div className="text-sm font-semibold text-white">SEO</div>
                    <p className="mt-2 text-sm text-slate-300"><span className="text-slate-500">Title:</span> {output.seo?.title}</p>
                    <p className="mt-1 text-sm text-slate-300"><span className="text-slate-500">Description:</span> {output.seo?.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {output.seo?.keywords?.map((k, i) => (
                        <span key={i} className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">{k}</span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/30 p-4">
                    <div className="text-sm font-semibold text-white">Suggested pages</div>
                    <ul className="mt-2 space-y-1 text-sm text-slate-300">
                      {output.suggestedPages?.map((p, i) => <li key={i} className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-brand-400" />{p}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {selected && output && (
              <div className="card p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Deploy to Vercel</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Create a preview link or publish this approved draft through your connected Vercel account.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => handleDeploy('preview')} disabled={deploying !== null} className="btn-secondary">
                      {deploying === 'preview' ? 'Creating preview...' : 'Create preview'}
                    </button>
                    <button onClick={() => handleDeploy('publish')} disabled={deploying !== null} className="btn-primary">
                      {deploying === 'publish' ? 'Publishing...' : 'Publish to Vercel'}
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  {deployments.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-700 px-4 py-6 text-center text-sm text-slate-400">
                      No deployments yet. Generate content, then create a preview.
                    </div>
                  )}
                  {deployments.filter((d) => d.project.id === selected.id).map((d) => (
                    <div key={d.id} className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${d.target === 'production' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>
                            {d.target}
                          </span>
                          <span className="text-xs text-slate-500">{new Date(d.createdAt).toLocaleString()}</span>
                        </div>
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-sm text-brand-300 hover:underline">
                          {d.url}
                        </a>
                      </div>
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="btn-secondary px-3 py-1.5 text-xs">Open</a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
