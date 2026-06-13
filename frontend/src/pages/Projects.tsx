import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronRight, CheckCircle2, AlertOctagon } from 'lucide-react';

export default function Projects() {
  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.getProjects(),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Loading project catalog...</p>
        </div>
      </div>
    );
  }

  const fmt = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Active Projects</h2>
        <p className="text-sm text-slate-400 font-medium">Budget limits and actual labor costs derived from calendar mapping.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects?.map((proj) => {
          const utilPercent = (proj.current_cost / proj.budget) * 100;
          const isOver = proj.status === 'Over Budget';

          return (
            <div 
              key={proj.id} 
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between glass-panel-hover"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border ${
                    isOver 
                      ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' 
                      : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                  }`}>
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">{proj.name}</h3>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">{proj.department}</span>
                  </div>
                </div>

                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  isOver 
                    ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' 
                    : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                }`}>
                  {isOver ? <AlertOctagon className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {proj.status}
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5 mb-6">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-400">Actual vs Expected (Budget)</span>
                  <span className={isOver ? 'text-rose-400' : 'text-slate-200'}>
                    {utilPercent.toFixed(1)}% ({fmt(proj.current_cost)} / {fmt(proj.budget)})
                  </span>
                </div>
                <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOver ? 'bg-gradient-to-r from-rose-500 to-red-600' : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                    }`} 
                    style={{ width: `${Math.min(100, utilPercent)}%` }}
                  ></div>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-white/5">
                <Link 
                  to={`/projects/${proj.id}`} 
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-bold transition-all"
                >
                  Project Details
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
