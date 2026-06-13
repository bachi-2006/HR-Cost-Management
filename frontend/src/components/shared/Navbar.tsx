import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { RefreshCw, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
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

  const { data: calStatus, refetch: refetchStatus } = useQuery({
    queryKey: ['calendarStatus'],
    queryFn: api.getCalendarStatus,
  });

  const { data: user } = useQuery({
    queryKey: ['userMe'],
    queryFn: api.getMe,
  });

  const syncMutation = useMutation({
    mutationFn: (token?: string) => api.syncCalendar(token),
    onMutate: () => setIsSyncing(true),
    onSuccess: (data) => {
      setModalData({
        message: data.message,
        processingTimeMs: data.processing_time_ms || 0,
        googleEventsSynced: data.google_events_synced || 0,
        changes: data.changes || null,
      });
      setModalOpen(true);
      queryClient.invalidateQueries();
      refetchStatus();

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
    onError: (error) => alert('Sync failed: ' + error.message),
    onSettled: () => setIsSyncing(false),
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
      <header className="fixed left-64 right-0 top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800 bg-[#141922]/95 px-6 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          {calStatus?.connected ? (
            <div className="flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Calendar connected
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
              <AlertCircle className="h-3.5 w-3.5" />
              Calendar disconnected
            </div>
          )}
          {calStatus && (
            <span className="hidden text-xs text-slate-500 lg:inline">
              Last sync: {new Date(calStatus.last_sync).toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="btn-primary flex items-center gap-2 px-3.5 py-2 text-xs disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Calendar'}
          </button>

          {user && (
            <div className="flex items-center gap-2.5 border-l border-slate-800 pl-3">
              <img
                src={user.avatar_url}
                alt={user.name}
                className="h-8 w-8 rounded-full border border-slate-700 bg-slate-800"
              />
              <div className="hidden text-left md:block">
                <p className="text-xs font-medium text-white">{user.name}</p>
                <p className="text-[10px] text-slate-500">
                  {user.department || user.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-red-400"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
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
