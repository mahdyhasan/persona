// server/validators.ts
import { z } from 'zod';

export const CreatePersonaSchema = z.object({
  full_name:            z.string().min(2).max(160),
  role:                 z.string().max(160).optional(),
  company:              z.string().max(160).optional(),
  location_city:        z.string().max(100).optional(),
  location_country:     z.string().max(100).optional(),
  location_region:      z.string().max(100).optional(),
  avatar_initials:      z.string().length(2),
  accent_color:         z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  linkedin_url:         z.string().url().optional().or(z.literal('')),
  linkedin_followers:   z.number().int().nonnegative().optional(),
  linkedin_connections: z.string().max(20).optional(),
  fit_score:            z.number().int().min(0).max(100).default(0),
  archetype_id:         z.number().int().positive().optional(),
  years_experience:     z.number().min(0).max(60).optional(),
  status:               z.enum(['active', 'warm', 'cold', 'archived']).default('active'),
  notes:                z.string().optional(),
  // Brief fields (optional — will be stored in persona_briefs)
  brief_summary:        z.string().optional(),
  brief_outreach:       z.string().optional(),
  // Arrays (will be inserted into child tables)
  tags:                 z.array(z.string().max(80)).max(5).default([]),
  skills:               z.array(z.string().max(120)).max(10).default([]),
  motivations:          z.array(z.string()).max(6).default([]),
  gaps:                 z.array(z.string()).max(6).default([]),
  values:               z.array(z.string()).max(6).default([]),
});

export const RunAnalysisSchema = z.object({
  raw_text:   z.string().min(50, 'Profile text too short — paste more content'),
  source_url: z.string().url().optional().or(z.literal('')),
  source:     z.enum(['paste', 'upload', 'linkedin_url', 'manual']).default('paste'),
});

export const UpdatePersonaStatusSchema = z.object({
  status:         z.enum(['active', 'warm', 'cold', 'archived']).optional(),
  partner_status: z.enum(['prospect', 'contacted', 'in_discussion', 'active', 'paused', 'rejected']).optional(),
  notes:          z.string().optional(),
});

export type CreatePersonaInput  = z.infer<typeof CreatePersonaSchema>;
export type RunAnalysisInput    = z.infer<typeof RunAnalysisSchema>;