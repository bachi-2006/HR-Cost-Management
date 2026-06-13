import { Outlet, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import Sidebar from '../components/shared/Sidebar';
import Navbar from '../components/shared/Navbar';
import ChatbotWidget from '../components/shared/ChatbotWidget';

export default function DashboardLayout() {
  const { data: user, isLoading, isError } = useQuery({
    queryKey: ['userMe'],
    queryFn: api.getMe,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0f1419] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <p className="text-sm">Loading session...</p>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#0f1419] text-slate-200">
      <Sidebar />
      <div className="flex min-h-screen flex-col pl-64">
        <Navbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 overflow-y-auto px-6 pb-16 pt-20">
          <Outlet />
        </main>
      </div>
      <ChatbotWidget />
    </div>
  );
}
