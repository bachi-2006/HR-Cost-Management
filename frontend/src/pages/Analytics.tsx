import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { BarChart3, Users, Compass, ShieldAlert } from 'lucide-react';

const COLORS = ['#6366f1', '#a78bfa', '#ec4899', '#f43f5e', '#3b82f6'];

export default function Analytics() {
  // 1. Dashboard summary for department costs
  const { data: summary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: api.getDashboardSummary,
  });

  // 2. Workforce utilization metrics
  const { data: utilization, isLoading: isUtilLoading } = useQuery({
    queryKey: ['utilization'],
    queryFn: api.getUtilization,
  });

  if (isSummaryLoading || isUtilLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Assembling workspace analytics...</p>
        </div>
      </div>
    );
  }

  const fmt = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Workforce Analytics</h2>
        <p className="text-sm text-slate-400 font-medium">Departmental allocations, workforce utilization rates, and meeting efficiency summaries.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Department cost bar chart */}
        <div className="glass-panel p-6 rounded-3xl">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-lg font-bold text-white">Department Spend Distribution</h3>
              <p className="text-xs text-slate-400">Compare overall cost attributed to each department.</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.department_costs}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="department" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(17, 25, 40, 0.95)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  formatter={(value) => [fmt(Number(value)), 'Spend']}
                />
                <Bar dataKey="cost" fill="#6366f1" radius={[4, 4, 0, 0]}>
                  {summary?.department_costs.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department cost share donut chart */}
        <div className="glass-panel p-6 rounded-3xl">
          <div className="flex items-center gap-2 mb-4">
            <Compass className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-lg font-bold text-white">Department Allocation Ratio</h3>
              <p className="text-xs text-slate-400">Comparing relative volume of attributed expenses.</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary?.department_costs}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="cost"
                  nameKey="department"
                >
                  {summary?.department_costs.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(17, 25, 40, 0.95)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  formatter={(value) => [fmt(Number(value)), '']}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Workforce utilization list */}
      <div className="glass-panel p-6 rounded-3xl">
        <div className="flex items-center gap-2 mb-6">
          <Users className="w-5 h-5 text-indigo-400" />
          <div>
            <h3 className="text-lg font-bold text-white">Workforce Sync Metrics</h3>
            <p className="text-xs text-slate-400">Check how much time each employee spends in meetings and their average meeting efficiency score.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400 uppercase tracking-wider font-bold">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Total Meeting Hours</th>
                <th className="py-3 px-4 text-center">Avg Efficiency Score</th>
                <th className="py-3 px-4 text-center">Utilization Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs text-slate-300">
              {utilization?.map((emp) => {
                const isOverloaded = emp.hours_in_meetings > 20; // 20 hours is overload threshold for meetings
                return (
                  <tr key={emp.employee_id} className="hover:bg-white/5 transition-colors">
                    <td className="py-4 px-4">
                      <p className="font-semibold text-white leading-tight">{emp.name}</p>
                      <span className="text-[10px] text-slate-400">{emp.designation}</span>
                    </td>
                    <td className="py-4 px-4 text-slate-400">{emp.department}</td>
                    <td className="py-4 px-4 text-center font-bold">
                      {emp.hours_in_meetings} hrs
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        emp.efficiency_average > 80 ? 'text-emerald-400 bg-emerald-500/10' : emp.efficiency_average > 60 ? 'text-amber-400 bg-amber-500/10' : 'text-rose-400 bg-rose-500/10'
                      }`}>
                        {emp.efficiency_average}/100
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {isOverloaded ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Meeting Exhaustion Risk
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                          Healthy Sync Load
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
