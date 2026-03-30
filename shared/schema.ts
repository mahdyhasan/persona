// shared/schema.ts

export interface Persona {
  id: number;
  full_name: string;
  role: string | null;
  company: string | null;
  location_city: string | null;
  location_country: string | null;
  location_region: string | null;
  avatar_initials: string;
  accent_color: string;
  linkedin_url: string | null;
  linkedin_followers: number | null;
  linkedin_connections: string | null;
  fit_score: number;
  archetype_id: number | null;
  archetype_label: string | null;
  years_experience: number | null;
  status: 'active' | 'warm' | 'cold' | 'archived';
  partner_status: 'prospect' | 'contacted' | 'in_discussion' | 'active' | 'paused' | 'rejected';
  is_seed: boolean;
  added_date: string;
  created_at: string;
  updated_at: string;
  // Joined from child tables
  tags: string[];
  skills: string[];
  brief_summary: string | null;
  outreach_hook: string | null;
}

export interface PersonaDetail extends Persona {
  motivations: string[];
  gaps: string[];
  values: string[];
  outreach_strategy: string | null;
  behavioral_signals: string | null;
  experience: ExperienceItem[];
  education: EducationItem[];
}

export interface ExperienceItem {
  id: number;
  job_title: string;
  company: string | null;
  location: string | null;
  employment_type: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
}

export interface EducationItem {
  id: number;
  institution: string;
  degree: string | null;
  field: string | null;
  grade: string | null;
  start_year: number | null;
  end_year: number | null;
}

export interface PersonaScore {
  personaId: number;
  name: string;
  avatar_initials: string;
  accent_color: string;
  score: number;
  reason: string | null;
  rank: number;
}

export interface ApproachStep {
  step: number;
  action: string;
  detail: string;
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
  similarityScores: PersonaScore[];
  strengths: string[];
  redFlags: string[];
  approachSteps: ApproachStep[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}