import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { RefreshCw, LogOut, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import SyncModal from './SyncModal';

export interface SyncChanges {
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

export default function Navbar() {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState<{
    message: string;
    processingTimeMs: number;
    googleEventsSynced: number;
    changes: SyncChanges | null;
  } | null>(null);

  // Fetch status of calendar sync
  const { data: calStatus, refetch: refetchStatus } = useQuery({
    queryKey: ['calendarStatus'],
    queryFn: api.getCalendarStatus,
  });

  // Fetch user information
  const { data: user } = useQuery({
    queryKey: ['userMe'],
    queryFn: api.getMe,
  });

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: (token?: string) => api.syncCalendar(token),
    onMutate: () => {
      setIsSyncing(true);
    },
    onSuccess: (data) => {
      setModalData({
        message: data.message,
        processingTimeMs: data.processing_time_ms || 0,
        googleEventsSynced: data.google_events_synced || 0,
        changes: data.changes || null,
      });
      setModalOpen(true);
      queryClient.invalidateQueries(); // Refresh all queries
      refetchStatus();
      
      // Handle ICS download
      if (data.ics_data) {
        const blob = new Blob([data.ics_data], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'sync_events_2026.ics');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    },
    onError: (error) => {
      alert('Sync failed: ' + error.message);
    },
    onSettled: () => {
      setIsSyncing(false);
    }
  });

  const handleSync = () => {
    const token = localStorage.getItem('google_access_token') || undefined;
    syncMutation.mutate(token);
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('google_access_token');
      await api.logout();
      window.location.href = '/login';
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      <header className="h-20 glass-panel border-b border-slate-400/10 fixed top-0 right-0 left-64 z-20 flex items-center justify-between px-8">
        {/* Calendar Sync Status */}
        <div className="flex items-center gap-4">
          {calStatus?.connected ? (
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              Calendar Connected
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full text-xs font-semibold text-amber-400">
              <AlertCircle className="w-4 h-4" />
              Calendar Disconnected
            </div>
          )}

          {calStatus && (
            <span className="text-xs text-slate-400 font-medium hidden lg:inline">
              Last Sync: {new Date(calStatus.last_sync).toLocaleString()}
            </span>
          )}

          <div className="hidden xl:flex items-center gap-2 rounded-full border border-teal-300/15 bg-teal-300/5 px-3 py-1.5 text-xs font-semibold text-teal-200">
            <ShieldCheck className="h-4 w-4" />
            Salary privacy controls active
          </div>
        </div>

        {/* Actions & Profile */}
        <div className="flex items-center gap-4">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="focus-ring flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-300 hover:bg-teal-200 rounded-xl transition-all shadow-md shadow-teal-950/20 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Processing...' : 'Sync Calendar'}
          </button>

          {/* User profile dropdown mock */}
          {user && (
            <div className="flex items-center gap-3 pl-4 border-l border-white/10">
              <img 
                src={user.avatar_url} 
                alt={user.name} 
                className="w-9 h-9 rounded-full bg-slate-800 border border-white/20"
              />
              <div className="text-left hidden md:block">
                <p className="text-xs font-bold text-white leading-none">{user.name}</p>
                <span className="text-[10px] text-slate-400 font-medium">{user.role}</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-white/5 transition-all cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {modalData && (
        <SyncModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          message={modalData.message}
          processingTimeMs={modalData.processingTimeMs}
          googleEventsSynced={modalData.googleEventsSynced}
          changes={modalData.changes}
        />
      )}
    </>
  );
}
