export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export type User = { id: string; name: string; email: string; createdAt: string };
export type Project = {
  id: string;
  name: string;
  description?: string | null;
  industry?: string | null;
  style?: string | null;
  status: 'DRAFT' | 'GENERATED' | 'PUBLISHED';
  createdAt: string;
  updatedAt: string;
  _count?: { generations: number };
  generations?: { createdAt: string; provider: string }[];
};

export type GenerationOutput = {
  provider: string;
  headline: string;
  tagline: string;
  sections: { title: string; body: string }[];
  cta: { label: string; href: string };
  colorPalette: string[];
  seo: { title: string; description: string; keywords: string[] };
  suggestedPages: string[];
};

export type Generation = {
  id: string;
  prompt: string;
  provider: string;
  output: GenerationOutput;
  createdAt: string;
};

export type Deployment = {
  id: string;
  deploymentId: string;
  url: string;
  target: 'preview' | 'production';
  status: string;
  createdAt: string;
  project: { id: string; name: string };
};

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ws_token');
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem('ws_token', token);
  else localStorage.removeItem('ws_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Could not reach the server. Make sure the backend is running and NEXT_PUBLIC_API_URL is correct.');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || data?.message || 'Request failed';
    const err: any = new Error(message);
    err.status = res.status;
    err.code = data?.error?.code;
    err.details = data?.error?.details;
    throw err;
  }
  return data as T;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ user: User; token: string }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ user: User; token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<{ user: User }>('/api/auth/me'),

  listProjects: () => request<{ projects: Project[] }>('/api/projects'),
  createProject: (body: { name: string; description?: string; industry?: string; style?: string }) =>
    request<{ project: Project }>('/api/projects', { method: 'POST', body: JSON.stringify(body) }),
  getProject: (id: string) => request<{ project: Project & { generations: Generation[] } }>(`/api/projects/${id}`),
  updateProject: (id: string, body: Partial<{ name: string; description: string; industry: string; style: string; status: string }>) =>
    request<{ project: Project }>(`/api/projects/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteProject: (id: string) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),

  getProviders: () => request<{ providers: { name: string; configured: boolean; active: boolean }[] }>('/api/ai/providers'),
  generate: (body: { projectId: string; prompt: string }) =>
    request<{ generation: { id: string; provider: string; createdAt: string; output: GenerationOutput } }>('/api/ai/generate', { method: 'POST', body: JSON.stringify(body) }),

  listDeployments: () => request<{ deployments: Deployment[] }>('/api/deployments'),
  createPreview: (body: { projectId: string; generationId?: string }) =>
    request<{ deployment: Deployment }>('/api/deployments/preview', { method: 'POST', body: JSON.stringify(body) }),
  publish: (body: { projectId: string; generationId?: string }) =>
    request<{ deployment: Deployment }>('/api/deployments/publish', { method: 'POST', body: JSON.stringify(body) }),
};
