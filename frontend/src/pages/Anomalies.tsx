import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, AlertCircle, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function Anomalies() {
  const { data: anomalies, isLoading } = useQuery({
    queryKey: ['anomalies'],
    queryFn: api.getAnomalies,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Scanning for operational anomalies...</p>
        </div>
      </div>
    );
  }

  // Get icon and color mapping for severity
  const getSeverityStyle = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return {
          icon: AlertOctagon,
          colors: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
          badge: 'text-rose-400 bg-rose-500/15 border-rose-500/30'
        };
      case 'high':
        return {
          icon: AlertTriangle,
          colors: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
          badge: 'text-amber-400 bg-amber-500/15 border-amber-500/30'
        };
      case 'medium':
        return {
          icon: AlertCircle,
          colors: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
          badge: 'text-sky-400 bg-sky-500/15 border-sky-500/30'
        };
      default:
        return {
          icon: ShieldAlert,
          colors: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
          badge: 'text-slate-400 bg-slate-500/15 border-slate-500/30'
        };
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">System Anomalies & Overruns</h2>
        <p className="text-sm text-slate-400 font-medium">Automatic detection of budget overruns, low-confidence meeting mappings, and cost inefficiencies.</p>
      </div>

      <div className="space-y-4">
        {anomalies && anomalies.length > 0 ? (
          anomalies.map((a) => {
            const style = getSeverityStyle(a.severity);
            const Icon = style.icon;
            return (
              <div 
                key={a.id} 
                className={`glass-panel p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-l-4 ${
                  a.severity.toLowerCase() === 'critical' ? 'border-l-rose-500' : a.severity.toLowerCase() === 'high' ? 'border-l-amber-400' : 'border-l-indigo-500'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl border ${style.colors}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-slate-400 font-bold uppercase tracking-wide">{a.type}</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${style.badge}`}>
                        {a.severity}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug">{a.description}</h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Project: <span className="font-semibold text-slate-300">{a.project_name}</span> &bull; Identified: {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-auto text-right border-t sm:border-0 border-white/5 pt-4 sm:pt-0">
                  <Link 
                    to={a.type === 'Unknown Attribution' ? '/meetings?status=Needs Review' : `/projects/${a.project_id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-xs font-semibold text-slate-300 hover:text-indigo-400 transition-all cursor-pointer w-full sm:w-auto justify-center"
                  >
                    Resolve Case
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="glass-panel p-12 rounded-3xl text-center text-slate-400">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">Clean Operational State</h3>
            <p className="text-xs">No project cost overruns or meeting attribution anomalies currently flagged.</p>
          </div>
        )}
      </div>
    </div>
  );
}
