import { AiProvider, AiGenerationResult } from './types';

function titleCase(s: string) {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .slice(0, 6)
    .join(' ');
}

function pickPalette(style?: string | null) {
  const s = (style || '').toLowerCase();
  if (s.includes('dark')) return ['#0F172A', '#1E293B', '#38BDF8', '#F8FAFC'];
  if (s.includes('playful')) return ['#7C3AED', '#F59E0B', '#10B981', '#FFF7ED'];
  if (s.includes('lux')) return ['#111827', '#D4AF37', '#F5F5F4', '#6B7280'];
  return ['#0F766E', '#14B8A6', '#F0FDFA', '#134E4A'];
}

export const localProvider: AiProvider = {
  name: 'local',
  isConfigured() {
    return true;
  },
  async generate({ prompt, project }): Promise<AiGenerationResult> {
    const industry = project.industry?.trim() || 'business';
    const name = project.name?.trim() || 'Your Brand';
    const style = project.style?.trim() || 'modern';
    const focus = titleCase(prompt.split(/[.?!]/)[0] || industry);

    return {
      provider: 'local',
      headline: `${name}: ${focus || 'A better digital presence'}`,
      tagline: `A ${style} ${industry} website crafted to build trust and convert visitors.`,
      sections: [
        {
          title: 'Hero',
          body: `Welcome visitors with a clear value proposition for ${name}. Highlight what makes your ${industry} offering unique and why customers should choose you.`,
        },
        {
          title: 'About',
          body: project.description?.trim() || `Tell the story behind ${name}, your mission, and the people you serve. Build credibility with a human, confident tone.`,
        },
        {
          title: 'Services',
          body: `Showcase your core ${industry} services with concise benefit-driven descriptions. Make it easy for visitors to understand what you offer.`,
        },
        {
          title: 'Social Proof',
          body: 'Feature testimonials, results, or trusted partners to reduce hesitation and increase confidence.',
        },
        {
          title: 'Contact',
          body: 'End with a strong call to action, simple contact options, and a short form so visitors can reach you quickly.',
        },
      ],
      cta: { label: 'Get Started', href: '#contact' },
      colorPalette: pickPalette(project.style),
      seo: {
        title: `${name} | ${titleCase(industry)} ${style} website`,
        description: `${name} offers ${industry} solutions with a ${style} experience. Learn more and get in touch today.`.slice(0, 160),
        keywords: [industry, style, name.toLowerCase(), 'webstudio', 'landing page'].filter(Boolean),
      },
      suggestedPages: ['Home', 'About', 'Services', 'Contact'],
    };
  },
};
