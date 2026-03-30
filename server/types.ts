// server/types.ts
// Server-side TypeScript interfaces (not shared with client)

export interface DbPersona {
  id: string;
  created_by: string;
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
  years_experience: number | null;
  status: 'active' | 'warm' | 'cold' | 'archived';
  partner_status: 'prospect' | 'contacted' | 'in_discussion' | 'active' | 'paused' | 'rejected';
  is_seed: boolean;
  notes: string | null;
  added_date: string;
  last_reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPersonaBrief {
  id: string;
  persona_id: string;
  summary: string;
  behavioral_signals: string | null;
  outreach_strategy: string | null;
  outreach_hook: string | null;
  persona_quote: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbExperience {
  id: number;
  persona_id: string;
  job_title: string;
  company: string | null;
  location: string | null;
  employment_type: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  sort_order: number;
}

export interface DbEducation {
  id: number;
  persona_id: string;
  institution: string;
  degree: string | null;
  field: string | null;
  grade: string | null;
  start_year: number | null;
  end_year: number | null;
  description: string | null;
  sort_order: number;
}

export interface DbAnalysis {
  id: string;
  raw_profile_id: string;
  run_by: string;
  overall_score: number;
  archetype_id: number | null;
  archetype_label: string | null;
  closest_persona_id: string | null;
  short_analysis: string | null;
  outreach_hook: string | null;
  is_saved: boolean;
  created_at: string;
}

export interface DbRawProfile {
  id: string;
  submitted_by: string;
  source: string;
  raw_text: string;
  source_url: string | null;
  char_count: number | null;
  extracted_name: string | null;
  extracted_role: string | null;
  extracted_company: string | null;
  extracted_location: string | null;
  extracted_linkedin_url: string | null;
  created_at: string;
}

export interface DbAnalysisPersonaScore {
  id: number;
  analysis_id: string;
  persona_id: string;
  score: number;
  reason: string | null;
  rank_position: number | null;
}

export interface DbGeneratedBrief {
  id: string;
  analysis_id: string;
  summary: string;
  outreach_strategy: string | null;
  outreach_hook: string | null;
  is_saved_as_persona: boolean;
  saved_persona_id: string | null;
  created_at: string;
}