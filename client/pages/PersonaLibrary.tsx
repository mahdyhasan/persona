import { useEffect, useMemo, useState } from 'react';
import { Users, Plus, MapPin, Briefcase, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchPersonas, Persona } from '../lib/api';
import { ScoreRing, Avatar, StatusBadge } from '../components/shared';

export default function PersonaLibrary() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');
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
          <Link 
            to="/analyze-profile"
            className="bg-intel-primary hover:bg-intel-primary/90 text-white px-6 py-2 rounded-lg font-medium transition-all inline-block"
          >
            Analyze a Profile
          </Link>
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
                className="bg-intel-card border border-intel-border rounded-xl p-6 space-y-5 cursor-pointer group hover:border-intel-primary/50 hover:shadow-2xl hover:shadow-intel-primary/5 transition-all relative overflow-hidden transform hover:-translate-y-1"
              >
                <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: p.accent_color }} />

                <div className="flex items-start justify-between">
                  <Avatar initials={p.avatar_initials} color={p.accent_color} size={48} />
                  <ScoreRing score={p.fit_score} size={44} color={p.accent_color} />
                </div>

                <div className="space-y-1">
                  <Link to={`/persona/${p.id}`} className="block">
                    <h3 className="font-display text-lg group-hover:text-intel-primary transition-colors">{p.full_name}</h3>
                  </Link>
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
                  {p.brief?.summary || 'No summary available.'}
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
}