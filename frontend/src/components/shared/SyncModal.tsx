import { CheckCircle2, Clock, Calendar, ArrowRight, X, Sparkles } from 'lucide-react';

interface SyncChanges {
  projects: {
    project_id: string;
    project_name: string;
    before_cost: number;
    after_cost: number;
  }[];
  meetings: {
    meeting_id: string;
    title: string;
    old_project: string;
    new_project: string;
  }[];
}

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  processingTimeMs: number;
  googleEventsSynced: number;
  changes: SyncChanges | null;
}

export default function SyncModal({
  isOpen,
  onClose,
  message,
  processingTimeMs,
  googleEventsSynced,
  changes,
}: SyncModalProps) {
  if (!isOpen) return null;

  const hasProjectChanges = changes && changes.projects && changes.projects.length > 0;
  const hasMeetingChanges = changes && changes.meetings && changes.meetings.length > 0;
  const noChanges = !hasProjectChanges && !hasMeetingChanges;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-[#06080f]/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Box */}
      <div className="relative w-full max-w-2xl bg-[#0b0f19] border border-white/10 rounded-3xl overflow-hidden shadow-2xl z-10 max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Glowing Decorative Spheres */}
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Sync Completed</h2>
              <p className="text-xs text-slate-400 font-medium">Workforce cost attribution results</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="p-6 overflow-y-auto space-y-6 relative z-10 flex-1 custom-scrollbar">
          
          {/* Status Message */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-sm font-semibold text-slate-200">{message}</p>
            
            <div className="flex flex-wrap gap-2.5">
              <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full text-xs font-semibold text-indigo-400">
                <Clock className="w-3.5 h-3.5" />
                {(processingTimeMs / 1000).toFixed(2)}s processing
              </div>
              
              {googleEventsSynced > 0 && (
                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-semibold text-emerald-400">
                  <Calendar className="w-3.5 h-3.5" />
                  {googleEventsSynced} Google Events
                </div>
              )}
            </div>
          </div>

          {noChanges ? (
            <div className="text-center py-8 bg-slate-900/40 border border-white/5 rounded-2xl">
              <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-3 opacity-60" />
              <p className="text-sm font-semibold text-slate-350">No changes in meeting attribution.</p>
              <p className="text-xs text-slate-400 mt-1">All events are already accurately attributed.</p>
            </div>
          ) : (
            <>
              {/* Budget / Cost Impact */}
              {hasProjectChanges && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Project Budget Impact</h3>
                  <div className="grid gap-2.5">
                    {changes.projects.map((proj) => {
                      const costDiff = proj.after_cost - proj.before_cost;
                      const isIncrease = costDiff > 0;
                      return (
                        <div key={proj.project_id} className="glass-panel p-4 rounded-2xl flex items-center justify-between border border-white/5 hover:border-white/10 transition-all">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-white truncate">{proj.project_name}</p>
                            <span className="text-[10px] font-semibold text-slate-500 uppercase">Project ID: {proj.project_id}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-400 font-medium">₹{proj.before_cost.toLocaleString()}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                            <span className="text-sm font-bold text-white">₹{proj.after_cost.toLocaleString()}</span>
                            
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                              isIncrease ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
                            }`}>
                              {isIncrease ? '+' : ''}₹{costDiff.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Re-attributions List */}
              {hasMeetingChanges && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Meeting Re-Attributions</h3>
                  <div className="grid gap-2.5">
                    {changes.meetings.map((m) => (
                      <div key={m.meeting_id} className="bg-slate-900/40 border border-white/5 hover:border-white/10 p-4 rounded-2xl space-y-2.5 transition-all">
                        <p className="text-sm font-bold text-white truncate">{m.title}</p>
                        
                        <div className="flex items-center gap-2 text-xs font-medium">
                          <span className="bg-white/5 border border-white/10 text-slate-300 px-2.5 py-1 rounded-lg truncate max-w-[200px]">
                            {m.old_project}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                          <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2.5 py-1 rounded-lg truncate max-w-[200px]">
                            {m.new_project}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 flex justify-end relative z-10">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition-all cursor-pointer shadow-lg shadow-indigo-600/10"
          >
            Close Summary
          </button>
        </div>

      </div>
    </div>
  );
}
