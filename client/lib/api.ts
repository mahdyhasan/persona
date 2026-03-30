const API_BASE = '/api';

export interface Persona {
  id: number;
  full_name: string;
  role: string;
  company: string;
  location_city: string;
  location_country: string;
  avatar_initials: string;
  accent_color: string;
  linkedin_followers: number;
  linkedin_connections: string;
  fit_score: number;
  archetype_label: string;
  years_experience: number;
  status: 'active' | 'warm' | 'cold' | 'archived';
  added_date: string;
  tags: string[];
  brief?: {
    summary: string;
    skills: string[];
    motivations: string[];
    gaps: string[];
    value: string[];
    outreach: string;
    outreach_strategy?: string;
    behavioral_signals?: string;
  };
}

export interface PersonaDetail extends Persona {
  brief: {
    summary: string;
    skills: string[];
    motivations: string[];
    gaps: string[];
    value: string[];
    outreach: string;
    outreach_strategy?: string;
    behavioral_signals?: string;
  };
  experience: Array<{
    id: number;
    job_title: string;
    company: string;
    location: string;
    start_date: string;
    end_date: string | null;
    is_current: number;
    description: string;
  }>;
  education: Array<{
    id: number;
    institution: string;
    degree: string;
    field: string;
    start_year: number;
    end_year: number;
  }>;
}

export interface AnalysisResult {
  analysisId: number;
  overallScore: number;
  archetypeLabel: string;
  shortAnalysis: string;
  outreachHook: string;
  closestMatch: {
    id: number;
    full_name: string;
    avatar_initials: string;
    accent_color: string;
  } | null;
  similarityScores: {
    personaId: number;
    name: string;
    avatar_initials: string;
    accent_color: string;
    score: number;
    reason: string;
    rank: number;
  }[];
  strengths: string[];
  redFlags: string[];
  approachSteps: {
    step: number;
    action: string;
    detail: string;
  }[];
  generatedBrief?: {
    summary: string;
    skills: string[];
    motivations: string[];
    gaps: string[];
    value: string[];
    outreach: string;
  };
}

export async function fetchPersonas(): Promise<Persona[]> {
  const response = await fetch(`${API_BASE}/personas`);
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data.map((p: any) => ({
    ...p,
    tags: p.tags || [],
    brief: {
      summary: p.summary || '',
      skills: p.skills || [],
      motivations: p.motivations || [],
      gaps: p.gaps || [],
      value: p.values || [],
      outreach: p.outreach_hook || ''
    }
  }));
}

export async function fetchPersonaDetail(id: string | number): Promise<PersonaDetail> {
  const response = await fetch(`${API_BASE}/personas/${id}`);
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  const p = result.data;
  return {
    ...p,
    tags: p.tags || [],
    brief: {
      summary: p.summary || '',
      skills: p.skills || [],
      motivations: p.motivations || [],
      gaps: p.gaps || [],
      value: p.values || [],
      outreach: p.outreach_hook || '',
      outreach_strategy: p.outreach_strategy,
      behavioral_signals: p.behavioral_signals
    }
  };
}

export async function runAnalysisApi(profileText: string, source: string = 'paste'): Promise<AnalysisResult> {
  const response = await fetch(`${API_BASE}/analyses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      raw_text: profileText,
      source
    })
  });
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data;
}