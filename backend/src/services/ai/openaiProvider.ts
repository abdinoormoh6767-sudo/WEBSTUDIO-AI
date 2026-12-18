import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import { AiProvider, AiGenerationResult } from './types';

export const openaiProvider: AiProvider = {
  name: 'openai',
  isConfigured() {
    return Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().length > 0);
  },
  async generate({ prompt, project }): Promise<AiGenerationResult> {
    if (!this.isConfigured()) {
      throw new AppError(
        503,
        'AI provider "openai" is not configured. Set OPENAI_API_KEY on the server or switch AI_PROVIDER to "local".',
        'AI_PROVIDER_NOT_CONFIGURED'
      );
    }

    const system = `You are a website copy and structure generator. Return ONLY valid JSON matching this shape:
{
  "headline": string,
  "tagline": string,
  "sections": [{"title": string, "body": string}],
  "cta": {"label": string, "href": string},
  "colorPalette": string[],
  "seo": {"title": string, "description": string, "keywords": string[]},
  "suggestedPages": string[]
}`;

    const user = JSON.stringify({
      prompt,
      project: {
        name: project.name,
        industry: project.industry,
        style: project.style,
        description: project.description,
      },
    });

    const res = await fetch(`${env.OPENAI_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0.7,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new AppError(502, `OpenAI request failed (${res.status})`, 'AI_PROVIDER_ERROR', text.slice(0, 500));
    }

    const data = (await res.json()) as any;
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new AppError(502, 'OpenAI returned an empty response', 'AI_PROVIDER_ERROR');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new AppError(502, 'OpenAI returned invalid JSON', 'AI_PROVIDER_ERROR');
    }

    const result: AiGenerationResult = {
      provider: 'openai',
      headline: String(parsed.headline || project.name),
      tagline: String(parsed.tagline || ''),
      sections: Array.isArray(parsed.sections)
        ? parsed.sections.slice(0, 8).map((s: any) => ({ title: String(s.title || 'Section'), body: String(s.body || '') }))
        : [],
      cta: { label: String(parsed?.cta?.label || 'Get Started'), href: String(parsed?.cta?.href || '#contact') },
      colorPalette: Array.isArray(parsed.colorPalette) ? parsed.colorPalette.slice(0, 8).map(String) : [],
      seo: {
        title: String(parsed?.seo?.title || project.name),
        description: String(parsed?.seo?.description || ''),
        keywords: Array.isArray(parsed?.seo?.keywords) ? parsed.seo.keywords.slice(0, 12).map(String) : [],
      },
      suggestedPages: Array.isArray(parsed.suggestedPages) ? parsed.suggestedPages.slice(0, 10).map(String) : [],
    };

    return result;
  },
};
