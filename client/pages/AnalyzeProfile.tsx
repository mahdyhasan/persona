import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Loader2 } from 'lucide-react';
import { fetchPersonas, Persona } from '../lib/api';
import { Avatar } from '../components/shared';

export default function AnalyzeProfile() {
  const navigate = useNavigate();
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
      const response = await fetch('/api/analyses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          raw_text: profileText,
          source: 'paste'
        })
      });
      const result = await response.json();
      
      if (result.success) {
        // Store result in session storage for the MatchResults page
        sessionStorage.setItem('analysisResult', JSON.stringify(result.data));
        navigate('/match-results');
      } else {
        throw new Error(result.error);
      }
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
}