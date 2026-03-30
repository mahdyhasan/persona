import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, Activity, Briefcase, UserCheck, ChevronRight, Check, AlertTriangle, Zap, MapPin, Calendar } from 'lucide-react';
import { fetchPersonaDetail, PersonaDetail as PersonaDetailType } from '../lib/api';
import { ScoreRing, Avatar, StatusBadge } from '../components/shared';

export default function PersonaDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [persona, setPersona] = useState<PersonaDetailType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPersona() {
      if (!id) return;
      // Convert string ID from URL to number for API
      const numericId = parseInt(id, 10);
      if (isNaN(numericId)) {
        console.error('Invalid persona ID:', id);
        navigate('/persona-library');
        return;
      }
      try {
        const data = await fetchPersonaDetail(numericId);
        setPersona(data);
      } catch (error) {
        console.error('Failed to load persona:', error);
        navigate('/persona-library');
      } finally {
        setLoading(false);
      }
    }
    loadPersona();
  }, [id, navigate]);

  if (loading || !persona) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin mx-auto mb-4 text-intel-primary" style={{ width: 40, height: 40 }}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeOpacity="0.3"/>
              <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="text-intel-text-secondary">Loading persona details...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-8"
    >
      <Link 
        to="/persona-library"
        className="flex items-center gap-2 text-intel-text-secondary hover:text-intel-primary transition-colors text-sm"
      >
        <ArrowLeft size={16} /> Back to Library
      </Link>

      <div className="bg-intel-card border border-intel-border rounded-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1.5" style={{ backgroundColor: persona.accent_color }} />
        <div className="p-8 space-y-8">
          <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start text-center md:text-left">
              <Avatar initials={persona.avatar_initials} color={persona.accent_color} size={100} />
              <div className="space-y-4">
                <div className="space-y-1">
                  <h1 className="text-4xl font-display font-semibold">{persona.full_name}</h1>
                  <p className="text-intel-text-secondary text-lg">{persona.role || 'Not specified'}</p>
                  <p className="text-intel-text-muted font-mono text-sm uppercase tracking-widest flex items-center gap-2 justify-center md:justify-start">
                    <MapPin size={14} />
                    {persona.company || 'Not specified'} • {persona.location_city || 'Unknown'}, {persona.location_country || 'Unknown'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  {persona.tags.map(tag => (
                    <span key={tag} className="px-3 py-1 rounded-full bg-intel-surface border border-intel-border text-xs text-intel-text-secondary">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <ScoreRing score={persona.fit_score} size={100} strokeWidth={8} color={persona.accent_color} />
              <span className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest">Fit Score</span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Followers", value: persona.linkedin_followers || 0, icon: Users },
              { label: "Connections", value: persona.linkedin_connections || '0', icon: Activity },
              { label: "Exp. Years", value: `${persona.years_experience || 0}Y`, icon: Briefcase },
              { label: "Archetype", value: persona.archetype_label.split(' ').slice(-1), icon: UserCheck }
            ].map(stat => (
              <div key={stat.label} className="bg-intel-surface border border-intel-border p-4 rounded-xl space-y-1">
                <div className="flex items-center gap-2 text-intel-text-muted">
                  <stat.icon size={12} />
                  <span className="text-[10px] font-mono uppercase tracking-wider">{stat.label}</span>
                </div>
                <div className="text-lg font-mono font-bold text-intel-text-primary">{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Profile Summary from persona_briefs table */}
          <div className="bg-intel-bg border border-intel-border p-6 rounded-xl space-y-2">
            <h3 className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-intel-primary" /> Profile Summary
            </h3>
            <p className="text-intel-text-secondary italic leading-relaxed font-mono text-sm border-l-2 border-intel-primary pl-4 py-1">
              {persona.brief?.summary || 'No summary available.'}
            </p>
          </div>

          {/* Behavioral Signals from persona_briefs table */}
          {persona.brief?.behavioral_signals && (
            <div className="bg-intel-surface border border-intel-border p-6 rounded-xl space-y-2">
              <h3 className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-intel-primary" /> Behavioral Signals
              </h3>
              <p className="text-intel-text-secondary leading-relaxed text-sm">
                {persona.brief.behavioral_signals}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Experience Section */}
      {persona.experience && persona.experience.length > 0 && (
        <div className="bg-intel-card border border-intel-border rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4 flex items-center gap-2">
            <Briefcase size={20} /> Work Experience
          </h3>
          <div className="space-y-6">
            {persona.experience.map((exp, idx) => (
              <div key={exp.id} className="relative pl-8 pb-6 border-l-2 border-intel-border last:border-l-0 last:pb-0">
                <div className="absolute left-[-5px] top-0 w-2.5 h-2.5 rounded-full bg-intel-primary" />
                <div className="space-y-1">
                  <h4 className="font-display font-semibold text-intel-text-primary">{exp.job_title}</h4>
                  <p className="text-sm text-intel-text-secondary">{exp.company}</p>
                  {exp.location && (
                    <p className="text-xs text-intel-text-muted font-mono flex items-center gap-1">
                      <MapPin size={10} /> {exp.location}
                    </p>
                  )}
                  <p className="text-xs text-intel-text-muted font-mono flex items-center gap-1">
                    <Calendar size={10} /> {exp.start_date} - {exp.end_date || 'Present'}
                  </p>
                  {exp.description && (
                    <p className="text-sm text-intel-text-secondary mt-2 leading-relaxed">{exp.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Education Section */}
      {persona.education && persona.education.length > 0 && (
        <div className="bg-intel-card border border-intel-border rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Education</h3>
          <div className="space-y-4">
            {persona.education.map((edu) => (
              <div key={edu.id} className="space-y-1">
                <h4 className="font-semibold text-intel-text-primary">{edu.institution}</h4>
                <p className="text-sm text-intel-text-secondary">{edu.degree}{edu.field && ` in ${edu.field}`}</p>
                <p className="text-xs text-intel-text-muted font-mono">{edu.start_year} - {edu.end_year}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Key Skills</h3>
          <ul className="space-y-3">
            {persona.brief?.skills.map((skill, idx) => (
              <li key={idx} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <ChevronRight size={14} style={{ color: persona.accent_color }} /> {skill}
              </li>
            ))}
            {(!persona.brief?.skills || persona.brief.skills.length === 0) && <p className="text-intel-text-muted">No skills listed</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Core Motivations</h3>
          <ul className="space-y-3">
            {persona.brief?.motivations.map((m, idx) => (
              <li key={idx} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <ChevronRight size={14} style={{ color: persona.accent_color }} /> {m}
              </li>
            ))}
            {(!persona.brief?.motivations || persona.brief.motivations.length === 0) && <p className="text-intel-text-muted">No motivations listed</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-red-500">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Potential Gaps</h3>
          <ul className="space-y-3">
            {persona.brief?.gaps.map((g, idx) => (
              <li key={idx} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <AlertTriangle size={14} className="text-red-500" /> {g}
              </li>
            ))}
            {(!persona.brief?.gaps || persona.brief.gaps.length === 0) && <p className="text-intel-text-muted">No gaps identified</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-green-500">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Value They Bring</h3>
          <ul className="space-y-3">
            {persona.brief?.value.map((v, idx) => (
              <li key={idx} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <Check size={14} className="text-green-500" /> {v}
              </li>
            ))}
            {(!persona.brief?.value || persona.brief.value.length === 0) && <p className="text-intel-text-muted">No values listed</p>}
          </ul>
        </div>
      </div>

      {/* Outreach Strategy from persona_briefs table */}
      {persona.brief?.outreach_strategy && (
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4 flex items-center gap-2">
            <Zap size={20} /> Outreach Strategy
          </h3>
          <p className="text-intel-text-secondary leading-relaxed">{persona.brief.outreach_strategy}</p>
        </div>
      )}

      {/* Outreach Hook from persona_briefs table */}
      <div className="bg-gradient-to-br from-[#111827] to-[#1e3a8a] border border-intel-primary/30 p-8 rounded-2xl space-y-4">
        <div className="flex items-center gap-3">
          <Zap className="text-intel-primary" fill="#3b82f6" />
          <h3 className="font-display text-2xl">Outreach Hook</h3>
        </div>
        <p className="text-intel-text-primary text-lg leading-relaxed">
          {persona.brief?.outreach || 'No outreach hook available.'}
        </p>
      </div>
    </motion.div>
  );
}