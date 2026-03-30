import { useState, useEffect, useMemo } from 'react';
import {
  Grid,
  Users,
  Search,
  Activity,
  ArrowLeft,
  Plus,
  Check,
  AlertTriangle,
  ChevronRight,
  MapPin,
  Briefcase,
  Calendar,
  Loader2,
  TrendingUp,
  UserCheck,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- TYPES ---

interface Persona {
  id: string;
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
  brief: {
    summary: string;
    skills: string[];
    motivations: string[];
    gaps: string[];
    value: string[];
    outreach: string;
  };
}

interface AnalysisResult {
  analysisId: string;
  overallScore: number;
  archetypeLabel: string;
  shortAnalysis: string;
  outreachHook: string;
  closestMatch: {
    id: string;
    full_name: string;
    avatar_initials: string;
    accent_color: string;
  } | null;
  similarityScores: {
    personaId: string;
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

// --- API HELPERS ---

const API_BASE = '/api';

async function fetchPersonas(): Promise<Persona[]> {
  const response = await fetch(`${API_BASE}/personas`);
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data.map((p: any) => ({
    ...p,
    tags: p.tags || [],
    brief: {
      summary: p.brief_summary || '',
      skills: [],
      motivations: [],
      gaps: [],
      value: [],
      outreach: p.outreach_hook || ''
    }
  }));
}

async function fetchPersonaDetail(id: string): Promise<Persona> {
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
      outreach: p.outreach_hook || ''
    }
  };
}

async function runAnalysisApi(profileText: string, source: string = 'paste'): Promise<AnalysisResult> {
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

// --- SHARED COMPONENTS ---

const ScoreRing = ({ score, size = 60, strokeWidth = 5, color = "#3b82f6" }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          className="text-intel-border"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke={color}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
      <span className="absolute font-mono font-bold text-xs" style={{ color: score >= 80 ? '#10b981' : score >= 65 ? '#f59e0b' : '#ef4444' }}>
        {score}
      </span>
    </div>
  );
};

const Avatar = ({ initials, color, size = 40 }) => (
  <div 
    className="rounded-full flex items-center justify-center font-display border border-opacity-50"
    style={{ 
      width: size, 
      height: size, 
      backgroundColor: `${color}20`, 
      borderColor: color,
      color: color,
      fontSize: size * 0.4
    }}
  >
    {initials}
  </div>
);

const StatusBadge = ({ status }) => {
  const configs = {
    active: { label: "ACTIVE", color: "#10b981" },
    warm:   { label: "WARM",   color: "#f59e0b" },
    cold:   { label: "COLD",   color: "#9ca3af" }
  };
  const config = configs[status] || configs.cold;
  
  return (
    <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded border border-intel-border bg-intel-surface text-[10px] font-mono tracking-wider font-bold">
      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.color }} />
      <span style={{ color: config.color }}>{config.label}</span>
    </div>
  );
};

const ScoreBar = ({ score }) => {
  const getColor = (s) => s >= 80 ? '#10b981' : s >= 65 ? '#f59e0b' : '#ef4444';
  return (
    <div className="w-full h-1.5 bg-intel-border rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${score}%` }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="h-full"
        style={{ backgroundColor: getColor(score) }}
      />
    </div>
  );
};

// --- VIEWS ---

const DashboardView = ({ setView, personas, setSelectedPersona, analysesRun, loading }) => {
  const avgScore = useMemo(() => {
    if (personas.length === 0) return 0;
    return Math.round(personas.reduce((acc, p) => acc + p.fit_score, 0) / personas.length);
  }, [personas]);

  const topArchetype = useMemo(() => {
    if (personas.length === 0) return 'No data';
    const counts = personas.reduce((acc, p) => {
      acc[p.archetype_label] = (acc[p.archetype_label] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(counts).sort((a, b) => (b[1] as number) - (a[1] as number))[0][0];
  }, [personas]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-intel-primary" size={40} />
          <p className="text-intel-text-secondary">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <header className="space-y-1">
        <h1 className="text-3xl font-display font-semibold tracking-tight">Partner Intelligence</h1>
        <p className="text-intel-text-secondary">Find and match high-value referral partners.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Saved Personas", value: personas.length, color: "#3b82f6", icon: Users },
          { label: "Avg Fit Score", value: avgScore, color: "#10b981", icon: Activity },
          { label: "Analyses Run", value: analysesRun, color: "#f59e0b", icon: TrendingUp },
          { label: "Top Archetype", value: topArchetype, color: "#a855f7", icon: UserCheck, isString: true }
        ].map((kpi, idx) => (
          <motion.div 
            key={kpi.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-intel-card border border-intel-border p-5 rounded-xl space-y-3 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: kpi.color }} />
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-intel-text-muted uppercase tracking-wider">{kpi.label}</span>
              <kpi.icon size={16} style={{ color: kpi.color }} />
            </div>
            <div className="text-2xl font-mono font-bold" style={{ color: kpi.color }}>
              {kpi.isString ? kpi.value : kpi.value}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="bg-intel-card border border-intel-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-intel-border flex items-center justify-between">
          <h2 className="font-display text-xl">Recent Personas</h2>
          <button 
            onClick={() => setView('library')}
            className="text-intel-primary hover:underline text-sm font-medium flex items-center gap-1"
          >
            View all <ChevronRight size={14} />
          </button>
        </div>
        {personas.length === 0 ? (
          <div className="p-12 text-center text-intel-text-secondary">
            <Users className="mx-auto mb-4 text-intel-border" size={48} />
            <p>No personas saved yet. Start by analyzing a profile!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-intel-surface text-[10px] font-mono text-intel-text-muted uppercase tracking-widest border-b border-intel-border">
                <tr>
                  <th className="px-6 py-4 font-bold">Partner</th>
                  <th className="px-6 py-4 font-bold">Role & Company</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold text-right">Fit Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-intel-border">
                {personas.slice(0, 5).map((p) => (
                  <tr 
                    key={p.id}
                    onClick={() => { setSelectedPersona(p.id); setView('detail'); }}
                    className="hover:bg-intel-surface transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar initials={p.avatar_initials} color={p.accent_color} size={32} />
                        <span className="font-display text-sm font-medium group-hover:text-intel-primary transition-colors">{p.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs text-intel-text-primary">{p.role || 'Not specified'}</span>
                        <span className="text-[10px] text-intel-text-muted font-mono">{p.company || 'Not specified'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-3">
                        <div className="w-24">
                          <ScoreBar score={p.fit_score} />
                        </div>
                        <span className="font-mono text-xs font-bold w-6">{p.fit_score}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-intel-primary/20 to-intel-surface border border-intel-primary/30 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-display font-medium">Ready to analyze a new profile?</h3>
          <p className="text-intel-text-secondary max-w-lg">Paste any LinkedIn profile to see how they match against your current library of saved partner personas.</p>
        </div>
        <button 
          onClick={() => setView('analyze')}
          className="bg-intel-primary hover:bg-intel-primary/90 text-white px-8 py-3 rounded-lg font-medium transition-all transform hover:-translate-y-0.5 shadow-lg shadow-intel-primary/20 flex items-center gap-2 whitespace-nowrap"
        >
          <Search size={18} />
          Analyze Profile
        </button>
      </div>
    </motion.div>
  );
};

const LibraryView = ({ personas, setView, setSelectedPersona, filterStatus, setFilterStatus, loading, refreshPersonas }) => {
  const filteredPersonas = useMemo(() => {
    if (filterStatus === 'all') return personas;
    return personas.filter(p => p.status === filterStatus);
  }, [personas, filterStatus]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-intel-primary" size={40} />
          <p className="text-intel-text-secondary">Loading personas...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <header className="flex items-center justify-between flex-wrap gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-display font-semibold tracking-tight">Persona Library</h1>
          <p className="text-intel-text-secondary">Your benchmark partner profiles.</p>
        </div>
        <button className="bg-intel-card border border-intel-border px-4 py-2 rounded-lg text-sm text-intel-text-muted cursor-not-allowed flex items-center gap-2">
          <Plus size={16} /> Add Persona
        </button>
      </header>

      <div className="flex items-center gap-2 border-b border-intel-border">
        {['all', 'active', 'warm', 'cold'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-3 text-sm font-mono uppercase tracking-widest transition-all relative ${
              filterStatus === status ? 'text-intel-primary font-bold' : 'text-intel-text-muted hover:text-intel-text-secondary'
            }`}
          >
            {status} ({status === 'all' ? personas.length : personas.filter(p => p.status === status).length})
            {filterStatus === status && (
              <motion.div layoutId="filterUnderline" className="absolute bottom-0 left-0 w-full h-0.5 bg-intel-primary" />
            )}
          </button>
        ))}
      </div>

      {filteredPersonas.length === 0 ? (
        <div className="bg-intel-card border border-intel-border rounded-xl p-12 text-center">
          <Users className="mx-auto mb-4 text-intel-border" size={48} />
          <h3 className="text-lg font-medium mb-2">No personas found</h3>
          <p className="text-intel-text-secondary mb-6">
            {filterStatus === 'all' 
              ? 'Start by analyzing a LinkedIn profile to build your persona library.'
              : `No ${filterStatus} personas in your library.`}
          </p>
          <button 
            onClick={() => setView('analyze')}
            className="bg-intel-primary hover:bg-intel-primary/90 text-white px-6 py-2 rounded-lg font-medium transition-all"
          >
            Analyze a Profile
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode='popLayout'>
            {filteredPersonas.map((p, idx) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05 }}
                onClick={async () => {
                  setSelectedPersona(p.id);
                  setView('detail');
                }}
                className="bg-intel-card border border-intel-border rounded-xl p-6 space-y-5 cursor-pointer group hover:border-intel-primary/50 hover:shadow-2xl hover:shadow-intel-primary/5 transition-all relative overflow-hidden transform hover:-translate-y-1"
              >
                <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: p.accent_color }} />

                <div className="flex items-start justify-between">
                  <Avatar initials={p.avatar_initials} color={p.accent_color} size={48} />
                  <ScoreRing score={p.fit_score} size={44} color={p.accent_color} />
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-lg group-hover:text-intel-primary transition-colors">{p.full_name}</h3>
                  <p className="text-xs text-intel-text-muted font-mono uppercase tracking-tight">{p.company || 'Not specified'}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-intel-text-secondary">
                  <div className="flex items-center gap-1">
                    <MapPin size={10} /> {p.location_city || 'Unknown'}
                  </div>
                  <div className="flex items-center gap-1">
                    <Briefcase size={10} /> {p.years_experience || 0}Y EXP
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {p.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="px-2 py-0.5 rounded-full bg-intel-surface border border-intel-border text-[10px] text-intel-text-secondary">
                      {tag}
                    </span>
                  ))}
                </div>

                <p className="text-xs text-intel-text-secondary line-clamp-2 leading-relaxed">
                  {p.brief.summary || 'No summary available.'}
                </p>

                <div className="pt-4 border-t border-intel-border flex items-center justify-between">
                  <StatusBadge status={p.status} />
                  <span className="text-[10px] text-intel-text-muted font-mono">{p.added_date}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

const DetailView = ({ personaId, setView, loading }) => {
  const [persona, setPersona] = useState<Persona | null>(null);

  useEffect(() => {
    async function loadPersona() {
      try {
        const data = await fetchPersonaDetail(personaId);
        setPersona(data);
      } catch (error) {
        console.error('Failed to load persona:', error);
      }
    }
    loadPersona();
  }, [personaId]);

  if (loading || !persona) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4 text-intel-primary" size={40} />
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
      <button 
        onClick={() => setView('library')}
        className="flex items-center gap-2 text-intel-text-secondary hover:text-intel-primary transition-colors text-sm"
      >
        <ArrowLeft size={16} /> Back to Library
      </button>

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
                  <p className="text-intel-text-muted font-mono text-sm uppercase tracking-widest">
                    {persona.company || 'Not specified'} • {persona.location_city || 'Unknown'}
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

          <div className="bg-intel-bg border border-intel-border p-6 rounded-xl space-y-2">
            <h3 className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-intel-primary" /> Profile Summary
            </h3>
            <p className="text-intel-text-secondary italic leading-relaxed font-mono text-sm border-l-2 border-intel-primary pl-4 py-1">
              {persona.brief.summary || 'No summary available.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Key Skills</h3>
          <ul className="space-y-3">
            {persona.brief.skills.map(skill => (
              <li key={skill} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <ChevronRight size={14} style={{ color: persona.accent_color }} /> {skill}
              </li>
            ))}
            {persona.brief.skills.length === 0 && <p className="text-intel-text-muted">No skills listed</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Core Motivations</h3>
          <ul className="space-y-3">
            {persona.brief.motivations.map(m => (
              <li key={m} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <ChevronRight size={14} style={{ color: persona.accent_color }} /> {m}
              </li>
            ))}
            {persona.brief.motivations.length === 0 && <p className="text-intel-text-muted">No motivations listed</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-intel-danger">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Potential Gaps</h3>
          <ul className="space-y-3">
            {persona.brief.gaps.map(g => (
              <li key={g} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <AlertTriangle size={14} className="text-intel-danger" /> {g}
              </li>
            ))}
            {persona.brief.gaps.length === 0 && <p className="text-intel-text-muted">No gaps identified</p>}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-intel-success">
          <h3 className="font-display text-xl border-b border-intel-border pb-4">Value They Bring</h3>
          <ul className="space-y-3">
            {persona.brief.value.map(v => (
              <li key={v} className="flex items-center gap-3 text-sm text-intel-text-secondary">
                <Check size={14} className="text-intel-success" /> {v}
              </li>
            ))}
            {persona.brief.value.length === 0 && <p className="text-intel-text-muted">No values listed</p>}
          </ul>
        </div>
      </div>

      <div className="bg-gradient-to-br from-[#111827] to-[#1e3a8a] border border-intel-primary/30 p-8 rounded-2xl space-y-4">
        <div className="flex items-center gap-3">
          <Zap className="text-intel-primary" fill="#3b82f6" />
          <h3 className="font-display text-2xl">Outreach Strategy</h3>
        </div>
        <p className="text-intel-text-primary text-lg leading-relaxed">
          {persona.brief.outreach || 'No outreach strategy available.'}
        </p>
      </div>
    </motion.div>
  );
};

const AnalyzeView = ({ setView, setAnalysisResult, setAnalysesRun }) => {
  const [profileText, setProfileText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPersonas() {
      try {
        const data = await fetchPersonas();
        setPersonas(data);
      } catch (error) {
        console.error('Failed to load personas:', error);
      } finally {
        setLoading(false);
      }
    }
    loadPersonas();
  }, []);

  const handleRunAnalysis = async () => {
    if (!profileText.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const result = await runAnalysisApi(profileText);
      setAnalysisResult(result);
      setAnalysesRun(prev => prev + 1);
      setView('results');
    } catch (error) {
      console.error('Analysis failed:', error);
      alert('Failed to analyze profile. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <header className="space-y-1 text-center">
        <h1 className="text-4xl font-display font-semibold tracking-tight">Analyze a Profile</h1>
        <p className="text-intel-text-secondary text-lg">Paste a LinkedIn profile to score it against your persona database.</p>
      </header>

      <div className="bg-intel-card border border-intel-border rounded-2xl p-8 space-y-6">
        <div className="flex items-center gap-4 border-b border-intel-border mb-4">
          {['Paste Text', 'Upload File', 'LinkedIn URL'].map((opt, i) => (
            <button
              key={opt}
              className={`px-6 py-4 text-sm font-mono uppercase tracking-widest relative ${
                i === 0 ? 'text-intel-primary font-bold' : 'text-intel-text-muted cursor-not-allowed'
              }`}
            >
              {opt}
              {i === 0 && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-intel-primary" />}
            </button>
          ))}
        </div>

        <div className="relative">
          <div className="absolute top-4 right-4 text-[10px] font-mono text-intel-text-muted">
            {profileText.length} CHARACTERS
          </div>
          <textarea
            value={profileText}
            onChange={(e) => setProfileText(e.target.value)}
            disabled={isAnalyzing}
            placeholder={`Paste LinkedIn profile content here...\n\nExample:\nJohn Smith\nFreelance IT Consultant\nLondon, UK · 2,400 followers\n\nAbout\nI help SMBs modernise their IT infrastructure...`}
            className="w-full min-h-[320px] bg-intel-surface border border-intel-border focus:border-intel-primary rounded-xl p-6 text-intel-text-primary font-mono text-sm resize-y outline-none transition-colors"
          />
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-4">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest">Matching against</span>
            <div className="flex -space-x-2">
              {personas.slice(0, 5).map(p => (
                <div key={p.id} title={p.full_name} className="ring-2 ring-intel-card rounded-full">
                  <Avatar initials={p.avatar_initials} color={p.accent_color} size={24} />
                </div>
              ))}
            </div>
            <span className="bg-intel-surface px-2 py-0.5 rounded border border-intel-border text-[10px] font-mono text-intel-primary font-bold">
              {personas.length} PERSONAS
            </span>
          </div>
          
          <button
            onClick={handleRunAnalysis}
            disabled={!profileText.trim() || isAnalyzing}
            className={`w-full md:w-auto px-12 py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-3 ${
              !profileText.trim() || isAnalyzing 
              ? 'bg-intel-border text-intel-text-muted cursor-not-allowed' 
              : 'bg-intel-primary hover:bg-intel-primary/90 text-white shadow-xl shadow-intel-primary/20 transform hover:-translate-y-1'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Analyzing against {personas.length} personas...
              </>
            ) : (
              <>
                <Search size={20} />
                Run Intelligence Match
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const ResultsView = ({ result, personas, setView }) => {
  if (!result) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-8"
    >
      <header className="flex items-center justify-between flex-wrap gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-display font-semibold tracking-tight">Match Results</h1>
          <p className="text-intel-text-secondary">Scored against {personas.length} seed personas.</p>
        </div>
        <button 
          onClick={() => setView('analyze')}
          className="bg-intel-primary hover:bg-intel-primary/90 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-all"
        >
          New Analysis
        </button>
      </header>

      <div className="bg-gradient-to-br from-[#064e3b20] to-intel-surface border border-intel-success/30 rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-intel-success/5 blur-3xl rounded-full -mr-32 -mt-32" />
        <div className="flex flex-col md:flex-row gap-8 items-center">
          <ScoreRing score={result.overallScore} size={120} strokeWidth={10} color="#10b981" />
          <div className="space-y-3 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <span className="text-3xl font-display font-bold text-intel-success tracking-tight">
                {result.overallScore >= 80 ? 'High Partner Potential' : 
                 result.overallScore >= 65 ? 'Moderate Partner Potential' : 
                 'Low Partner Potential'}
              </span>
              <span className="px-3 py-1 rounded-full bg-intel-success/10 border border-intel-success/20 text-intel-success font-mono text-[10px] font-bold uppercase tracking-widest w-fit mx-auto md:mx-0">
                {result.archetypeLabel}
              </span>
            </div>
            <p className="text-intel-text-secondary max-w-2xl leading-relaxed italic border-l-2 border-intel-success/30 pl-4">
              "{result.shortAnalysis}"
            </p>
            <div className="flex items-center gap-3 pt-2 justify-center md:justify-start">
              <span className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest">Closest Match</span>
              {result.closestMatch && (
                <div className="flex items-center gap-2 bg-intel-surface border border-intel-border px-3 py-1.5 rounded-lg">
                  <Avatar initials={result.closestMatch.avatar_initials} color={result.closestMatch.accent_color} size={20} />
                  <span className="text-xs font-display font-medium">{result.closestMatch.full_name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-intel-card border border-intel-border rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-intel-border">
          <h3 className="font-display text-xl">Score Breakdown</h3>
        </div>
        <div className="p-6 space-y-6">
          {result.similarityScores.map((s, idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar initials={s.avatar_initials} color={s.accent_color} size={28} />
                  <span className="text-sm font-display font-medium">{s.name}</span>
                </div>
                <span className="font-mono text-xs font-bold" style={{ color: s.score >= 80 ? '#10b981' : s.score >= 65 ? '#f59e0b' : '#ef4444' }}>
                  {s.score}% Match
                </span>
              </div>
              <ScoreBar score={s.score} />
              <p className="text-[10px] text-intel-text-muted font-mono uppercase tracking-tight pl-1">
                Reason: {s.reason}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-intel-success">
          <h3 className="font-display text-xl flex items-center gap-2">
            <Check className="text-intel-success" size={20} /> Strengths
          </h3>
          <ul className="space-y-4">
            {result.strengths.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm text-intel-text-secondary leading-relaxed">
                <div className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-intel-success" /> {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-intel-danger">
          <h3 className="font-display text-xl flex items-center gap-2">
            <AlertTriangle className="text-intel-danger" size={20} /> Red Flags
          </h3>
          <ul className="space-y-4">
            {result.redFlags.map((f, i) => (
              <li key={i} className="flex gap-3 text-sm text-intel-text-secondary leading-relaxed">
                <div className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-intel-danger" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-intel-card border border-intel-border rounded-2xl p-8 space-y-8">
        <h3 className="font-display text-2xl">5-Step Strategic Approach</h3>
        <div className="space-y-6 relative">
          <div className="absolute left-[15px] top-2 bottom-8 w-0.5 bg-intel-border" />
          {result.approachSteps.map((step) => (
            <div key={step.step} className="relative flex gap-6">
              <div className="z-10 w-8 h-8 rounded-full bg-intel-primary flex items-center justify-center text-white font-mono font-bold text-xs ring-4 ring-intel-card">
                {step.step}
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-intel-text-primary">{step.action}</h4>
                <p className="text-sm text-intel-text-secondary leading-relaxed">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-intel-primary to-intel-primary/60 p-8 rounded-2xl flex flex-col md:flex-row items-center gap-6">
        <Zap className="text-white" size={32} fill="white" />
        <div className="space-y-1">
          <h3 className="font-mono font-bold text-[10px] text-white/80 uppercase tracking-widest">Master Outreach Hook</h3>
          <p className="text-white text-lg font-medium leading-relaxed">
            {result.outreachHook}
          </p>
        </div>
      </div>
    </motion.div>
  );
};

// --- MAIN APP COMPONENT ---

export default function Index() {
  const [view, setView] = useState('dashboard');
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [analysesRun, setAnalysesRun] = useState(0);

  useEffect(() => {
    async function loadPersonas() {
      try {
        const data = await fetchPersonas();
        setPersonas(data);
      } catch (error) {
        console.error('Failed to load personas:', error);
      } finally {
        setLoading(false);
      }
    }
    loadPersonas();
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Grid },
    { id: 'library',   label: 'Persona Library', icon: Users },
    { id: 'analyze',   label: 'Analyze Profile', icon: Search },
    { id: 'results',   label: 'Match Results', icon: Activity, badge: analysisResult ? 'NEW' : null }
  ];

  return (
    <div className="flex min-h-screen bg-intel-bg text-intel-text-primary font-sans">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 z-50 w-72 bg-intel-surface border-r border-intel-border">
        <div className="p-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-intel-primary rounded-lg flex items-center justify-center">
              <Activity size={18} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg leading-tight">PartnerIntel</span>
              <span className="font-mono text-[10px] text-intel-text-muted tracking-widest uppercase">MVP v0.1</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'results' && !analysisResult) return;
                setView(item.id);
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${
                view === item.id 
                ? 'bg-intel-primary/10 text-intel-primary' 
                : (item.id === 'results' && !analysisResult) 
                  ? 'opacity-40 cursor-not-allowed text-intel-text-muted' 
                  : 'text-intel-text-secondary hover:bg-intel-border hover:text-intel-text-primary'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} className={view === item.id ? 'text-intel-primary' : 'text-intel-text-muted group-hover:text-intel-text-primary'} />
                <span className="font-medium text-sm">{item.label}</span>
              </div>
              {item.badge && (
                <span className="bg-intel-primary text-[10px] font-mono font-bold text-white px-1.5 py-0.5 rounded animate-pulse">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4">
          <div className="bg-intel-card border border-intel-border rounded-xl p-5 space-y-4">
            <h4 className="text-[10px] font-mono text-intel-text-muted uppercase tracking-widest font-bold">Ecosystem Stats</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <span className="text-xs text-intel-text-secondary">Saved Personas</span>
                <span className="font-mono text-sm font-bold">{personas.length}</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-xs text-intel-text-secondary">Analyses Run</span>
                <span className="font-mono text-sm font-bold">{analysesRun}</span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-xs text-intel-text-secondary">Avg Fit Score</span>
                <span className="font-mono text-sm font-bold">
                  {personas.length > 0 
                    ? Math.round(personas.reduce((acc, p) => acc + p.fit_score, 0) / personas.length)
                    : 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-intel-surface border-b border-intel-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-intel-primary rounded-lg flex items-center justify-center">
            <Activity size={16} className="text-white" />
          </div>
          <span className="font-display font-bold text-lg">PartnerIntel</span>
        </div>
        <button 
          onClick={() => setView('dashboard')}
          className="text-intel-primary hover:text-intel-primary/80 font-medium text-sm"
        >
          <Grid size={20} />
        </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 ml-0 pt-16 md:pt-12 p-6 overflow-y-auto">
        <div className="max-w-6xl mx-auto min-h-full">
          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <DashboardView
                key="dashboard"
                setView={setView}
                personas={personas}
                setSelectedPersona={setSelectedPersonaId}
                analysesRun={analysesRun}
                loading={loading}
              />
            )}
            {view === 'library' && (
              <LibraryView
                key="library"
                personas={personas}
                setView={setView}
                setSelectedPersona={setSelectedPersonaId}
                filterStatus={filterStatus}
                setFilterStatus={setFilterStatus}
                loading={loading}
                refreshPersonas={() => {
                  setLoading(true);
                  fetchPersonas().then(data => {
                    setPersonas(data);
                    setLoading(false);
                  });
                }}
              />
            )}
            {view === 'detail' && (
              <DetailView
                key="detail"
                personaId={selectedPersonaId}
                setView={setView}
                loading={loading}
              />
            )}
            {view === 'analyze' && (
              <AnalyzeView
                key="analyze"
                setView={setView}
                setAnalysisResult={setAnalysisResult}
                setAnalysesRun={setAnalysesRun}
              />
            )}
            {view === 'results' && (
              <ResultsView
                key="results"
                result={analysisResult}
                personas={personas}
                setView={setView}
              />
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}