import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Briefcase, 
  Calendar, 
  BarChart3, 
  AlertTriangle, 
  Settings, 
  Coins
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Projects', path: '/projects', icon: Briefcase },
  { name: 'Meetings', path: '/meetings', icon: Calendar },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Anomalies', path: '/anomalies', icon: AlertTriangle },
  { name: 'Admin Control', path: '/admin', icon: Settings },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 glass-panel border-r border-slate-400/10 h-screen flex flex-col fixed left-0 top-0 z-30">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-400/10 flex items-center gap-3">
        <div className="p-2 bg-teal-500/15 border border-teal-300/25 rounded-xl shadow-lg shadow-teal-950/30">
          <Coins className="w-6 h-6 text-teal-300" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight m-0 p-0 leading-none">CostIntel</h1>
          <span className="text-xs text-slate-400 font-medium">Workforce cost OS</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 relative overflow-hidden group ${
                isActive 
                  ? 'bg-gradient-to-r from-teal-500/18 to-amber-500/10 border border-teal-300/25 text-white shadow-lg shadow-teal-950/30' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-gradient-to-b from-teal-300 to-amber-300 rounded-r-md" />
              )}
              <Icon className={`w-5 h-5 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-teal-300' : 'text-slate-400'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer / System Status */}
      <div className="p-4 border-t border-slate-400/10 bg-slate-950/30">
        <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/5 px-3 py-3">
        <div className="flex items-center justify-center gap-2 text-xs text-emerald-400">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          Attribution Engine Live
        </div>
          <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-500">91.11% model accuracy</p>
        </div>
      </div>
    </aside>
  );
}
