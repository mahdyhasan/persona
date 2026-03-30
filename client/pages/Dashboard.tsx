import { useEffect, useMemo, useState } from 'react';
import { Grid, Users, Search, Activity, ArrowRight, TrendingUp, UserCheck, ChevronRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchPersonas, Persona } from '../lib/api';
import { ScoreBar, Avatar, StatusBadge } from '../components/shared';

export default function Dashboard() {
  const [personas, setPersonas] = useState<Persona[]>([]);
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

  const avgScore = useMemo(() => {
    if (personas.length === 0) return 0;
    return Math.round(personas.reduce((acc, p) => acc + p.fit_score, 0) / personas.length);
  }, [personas]);

  const topArchetype = useMemo(() => {
    if (personas.length === 0) return 'No data';
    const counts = personas.reduce((acc, p) => {
      acc[p.role] = (acc[p.role] || 0) + 1;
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
          <Link 
            to="/persona-library"
            className="text-intel-primary hover:underline text-sm font-medium flex items-center gap-1"
          >
            View all <ChevronRight size={14} />
          </Link>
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
                    className="hover:bg-intel-surface transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <Link to={`/persona/${p.id}`} className="flex items-center gap-3">
                        <Avatar initials={p.avatar_initials} color={p.accent_color} size={32} />
                        <span className="font-display text-sm font-medium group-hover:text-intel-primary transition-colors">{p.full_name}</span>
                      </Link>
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
        <Link 
          to="/analyze-profile"
          className="bg-intel-primary hover:bg-intel-primary/90 text-white px-8 py-3 rounded-lg font-medium transition-all transform hover:-translate-y-0.5 shadow-lg shadow-intel-primary/20 flex items-center gap-2 whitespace-nowrap"
        >
          <Search size={18} />
          Analyze Profile
        </Link>
      </div>
    </motion.div>
  );
}