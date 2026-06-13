import { Outlet, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import Sidebar from '../components/shared/Sidebar';
import Navbar from '../components/shared/Navbar';

export default function DashboardLayout() {
  const { data: user, isLoading, isError } = useQuery({
    queryKey: ['userMe'],
    queryFn: api.getMe,
    retry: false, // If auth fails, don't keep retrying, just redirect
  });

  if (isLoading) {
    return (
      <div className="min-screen bg-[#0b0f19] flex items-center justify-center text-white h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-slate-400">Loading CostIntel Session...</p>
        </div>
      </div>
    );
  }

  // If unauthorized (api threw error or user is null), redirect to login page
  if (isError || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen text-slate-200 relative overflow-hidden hairline-grid">
      <Sidebar />
      <div className="pl-64 flex flex-col min-h-screen relative z-10">
        <Navbar />
        <main className="flex-1 pt-24 px-8 pb-12 overflow-y-auto max-w-[1500px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
