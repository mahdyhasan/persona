import { useLocation, Link } from 'react-router-dom';
import { Grid, Users, Search, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchPersonas, Persona } from '../lib/api';

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [analysesRun, setAnalysesRun] = useState(0);

  useEffect(() => {
    async function loadPersonas() {
      try {
        const data = await fetchPersonas();
        setPersonas(data);
      } catch (error) {
        console.error('Failed to load personas:', error);
      }
    }
    loadPersonas();
  }, []);

  const navItems = [
    { id: '/', label: 'Dashboard', icon: Grid },
    { id: '/persona-library', label: 'Persona Library', icon: Users },
    { id: '/analyze-profile', label: 'Analyze Profile', icon: Search },
    { id: '/match-results', label: 'Match Results', icon: Activity }
  ];

  const isActiveRoute = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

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
            <Link
              key={item.id}
              to={item.id}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${
                isActiveRoute(item.id) 
                ? 'bg-intel-primary/10 text-intel-primary' 
                : 'text-intel-text-secondary hover:bg-intel-border hover:text-intel-text-primary'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} className={isActiveRoute(item.id) ? 'text-intel-primary' : 'text-intel-text-muted group-hover:text-intel-text-primary'} />
                <span className="font-medium text-sm">{item.label}</span>
              </div>
            </Link>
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
        <Link 
          to="/"
          className="text-intel-primary hover:text-intel-primary/80 font-medium text-sm"
        >
          <Grid size={20} />
        </Link>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 ml-0 pt-16 md:pt-12 p-6 overflow-y-auto">
        <div className="max-w-6xl mx-auto min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}