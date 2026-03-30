import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Check, AlertTriangle, Zap, Search } from 'lucide-react';
import { Persona, AnalysisResult } from '../lib/api';
import { ScoreRing, Avatar, ScoreBar } from '../components/shared';

export default function MatchResults() {
  const navigate = useNavigate();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        // Load analysis result from session storage
        const storedResult = sessionStorage.getItem('analysisResult');
        if (!storedResult) {
          navigate('/analyze-profile');
          return;
        }
        setResult(JSON.parse(storedResult));

        // Load personas for display
        const personasData = await fetch('/api/personas').then(r => r.json());
        if (personasData.success) {
          setPersonas(personasData.data.map((p: any) => ({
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
          })));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        navigate('/analyze-profile');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [navigate]);

  if (loading || !result) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin mx-auto mb-4 text-intel-primary" style={{ width: 40, height: 40 }}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeOpacity="0.3"/>
              <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="text-intel-text-secondary">Loading results...</p>
        </div>
      </div>
    );
  }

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
          onClick={() => navigate('/analyze-profile')}
          className="bg-intel-primary hover:bg-intel-primary/90 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-all"
        >
          New Analysis
        </button>
      </header>

      <div className="bg-gradient-to-br from-[#064e3b20] to-intel-surface border border-green-500/30 rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/5 blur-3xl rounded-full -mr-32 -mt-32" />
        <div className="flex flex-col md:flex-row gap-8 items-center">
          <ScoreRing score={result.overallScore} size={120} strokeWidth={10} color="#10b981" />
          <div className="space-y-3 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <span className="text-3xl font-display font-bold text-green-600 tracking-tight">
                {result.overallScore >= 80 ? 'High Partner Potential' : 
                 result.overallScore >= 65 ? 'Moderate Partner Potential' : 
                 'Low Partner Potential'}
              </span>
              <span className="px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-600 font-mono text-[10px] font-bold uppercase tracking-widest w-fit mx-auto md:mx-0">
                {result.archetypeLabel}
              </span>
            </div>
            <p className="text-intel-text-secondary max-w-2xl leading-relaxed italic border-l-2 border-green-500/30 pl-4">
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
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-green-500">
          <h3 className="font-display text-xl flex items-center gap-2">
            <Check className="text-green-500" size={20} /> Strengths
          </h3>
          <ul className="space-y-4">
            {result.strengths.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm text-intel-text-secondary leading-relaxed">
                <div className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-green-500" /> {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-intel-card border border-intel-border p-6 rounded-2xl space-y-4 border-l-4 border-l-red-500">
          <h3 className="font-display text-xl flex items-center gap-2">
            <AlertTriangle className="text-red-500" size={20} /> Red Flags
          </h3>
          <ul className="space-y-4">
            {result.redFlags.map((f, i) => (
              <li key={i} className="flex gap-3 text-sm text-intel-text-secondary leading-relaxed">
                <div className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-red-500" /> {f}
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
}