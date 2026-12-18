export interface AiGenerationResult {
  provider: string;
  headline: string;
  tagline: string;
  sections: { title: string; body: string }[];
  cta: { label: string; href: string };
  colorPalette: string[];
  seo: { title: string; description: string; keywords: string[] };
  suggestedPages: string[];
}

export interface AiProvider {
  name: string;
  isConfigured(): boolean;
  generate(input: { prompt: string; project: { name: string; industry?: string | null; style?: string | null; description?: string | null } }): Promise<AiGenerationResult>;
}
