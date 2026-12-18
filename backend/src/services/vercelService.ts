import { env } from '../config/env';
import { AppError } from '../utils/errors';
import type { AiGenerationResult } from './ai/types';

export interface VercelDeployment {
  id: string;
  url: string;
  target: 'preview' | 'production';
  readyState?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSiteHtml(project: { name: string; industry?: string | null }, output: AiGenerationResult): string {
  const primary = output.colorPalette?.[0] || '#0f766e';
  const accent = output.colorPalette?.[2] || '#14b8a6';
  const light = output.colorPalette?.[3] || '#f0fdfa';
  const sections = (output.sections || [])
    .map(
      (s, i) => `
      <section class="section ${i % 2 ? 'alt' : ''}">
        <div class="wrap">
          <span class="eyebrow">${escapeHtml(s.title)}</span>
          <p>${escapeHtml(s.body)}</p>
        </div>
      </section>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(output.seo?.title || project.name)}</title>
  <meta name="description" content="${escapeHtml(output.seo?.description || '')}" />
  <meta name="keywords" content="${escapeHtml((output.seo?.keywords || []).join(', '))}" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; background: #fff; line-height: 1.6; }
    .wrap { width: min(100% - 40px, 1100px); margin: 0 auto; padding: 72px 0; }
    header { background: ${escapeHtml(primary)}; color: #fff; }
    header .wrap { padding: 110px 0; }
    h1 { font-size: clamp(2.2rem, 6vw, 4.4rem); line-height: 1.05; margin: 0 0 18px; letter-spacing: -0.03em; }
    .tagline { font-size: 1.2rem; max-width: 640px; opacity: 0.92; }
    .btn { display: inline-block; margin-top: 28px; background: ${escapeHtml(accent)}; color: #0b1220; padding: 14px 24px; border-radius: 10px; text-decoration: none; font-weight: 700; }
    .eyebrow { display: block; font-size: 0.75rem; letter-spacing: 0.16em; text-transform: uppercase; color: ${escapeHtml(primary)}; font-weight: 800; margin-bottom: 10px; }
    .section p { font-size: 1.05rem; max-width: 760px; }
    .alt { background: ${escapeHtml(light)}; }
    footer { padding: 40px 0; text-align: center; font-size: 0.85rem; color: #64748b; border-top: 1px solid #e2e8f0; }
    @media (max-width: 640px) { .wrap { width: min(100% - 32px, 1100px); padding: 48px 0; } }
  </style>
</head>
<body>
  <header><div class="wrap">
    <h1>${escapeHtml(output.headline || project.name)}</h1>
    <p class="tagline">${escapeHtml(output.tagline || '')}</p>
    <a class="btn" href="${escapeHtml(output.cta?.href || '#contact')}">${escapeHtml(output.cta?.label || 'Get Started')}</a>
  </div></header>
  <main>${sections}</main>
  <footer>Generated with WEBSTUDIO AI · ${escapeHtml(project.name)}</footer>
</body>
</html>`;
}

function assertConfigured() {
  if (!env.VERCEL_TOKEN || !env.VERCEL_TOKEN.trim()) {
    throw new AppError(
      503,
      'Vercel publishing is not configured. Set VERCEL_TOKEN on the backend or save it in .secrets/vercel-token.',
      'VERCEL_NOT_CONFIGURED'
    );
  }
}

async function vercelRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`https://api.vercel.com${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.VERCEL_TOKEN}`,
      ...(init.headers || {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    throw new AppError(502, data?.error?.message || `Vercel API request failed (${res.status})`, 'VERCEL_ERROR', data?.error);
  }
  return data as T;
}

export async function createDeployment(input: {
  project: { id: string; name: string; industry?: string | null };
  output: AiGenerationResult;
  generationId?: string;
  target: 'preview' | 'production';
}): Promise<VercelDeployment> {
  assertConfigured();
  const html = buildSiteHtml(input.project, input.output);
  const name = env.VERCEL_PROJECT_NAME.replace(/[^a-z0-9-]/gi, '-').toLowerCase();

  const data = await vercelRequest<any>('/v13/deployments', {
    method: 'POST',
    body: JSON.stringify({
      name,
      // Vercel only accepts 'production', 'staging', or custom environments.
      // Omitting target creates a standard preview deployment.
      ...(input.target === 'production' ? { target: 'production' } : {}),
      files: [{ file: 'index.html', data: html }],
      projectSettings: { framework: null },
      meta: {
        source: 'webstudio-ai',
        projectId: input.project.id,
        generationId: input.generationId || '',
      },
    }),
  });

  const id = data?.id || data?.uid;
  const rawUrl = data?.url || '';
  if (!id || !rawUrl) {
    throw new AppError(502, 'Vercel did not return a deployment URL', 'VERCEL_ERROR', data);
  }

  return {
    id,
    url: rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`,
    target: input.target,
    readyState: data?.readyState,
  };
}
