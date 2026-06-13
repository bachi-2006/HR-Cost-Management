import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Card from '../components/ui/Card';
import MetricCard from '../components/ui/MetricCard';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  Percent,
  TrendingUp,
} from 'lucide-react';

const CHART_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#06b6d4', '#14b8a6'];

export default function Dashboard() {
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ['userMe'], queryFn: api.getMe });
  const { data: summary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: api.getDashboardSummary,
  });
  const { data: trends, isLoading: isTrendsLoading } = useQuery({
    queryKey: ['trends'],
    queryFn: api.getTrends,
  });
  const { data: timeAlloc, isLoading: isTimeLoading } = useQuery({
    queryKey: ['myTimeAllocation'],
    queryFn: api.getMyTimeAllocation,
  });
  const { data: insights, isLoading: isInsightsLoading } = useQuery({
    queryKey: ['insights'],
    queryFn: api.getInsights,
  });

  const applyInsightMutation = useMutation({
    mutationFn: (text: string) => api.applyInsight(text),
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      alert(data.message || 'Recommendation applied.');
    },
    onError: (err: Error) => alert('Failed: ' + err.message),
  });

  if (isSummaryLoading || isTrendsLoading || isTimeLoading || isInsightsLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <p className="text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const fmt = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const metrics = summary?.metrics;
  const topProjects = summary?.top_projects || [];
  const maxDeptCost = Math.max(...(summary?.department_costs.map((d) => d.cost) || [1]));

  const isAdmin = user?.role === 'Admin';

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold text-white">
          {isAdmin ? 'Organization Dashboard' : 'My Dashboard'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {isAdmin
            ? 'Workforce cost attribution, budget tracking, and AI insights.'
            : `Welcome back, ${user?.name}. Here is your meeting time and cost allocation.`}
        </p>
      </div>

      {/* User time allocation — personal view */}
      {timeAlloc && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2" padding="lg">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">My Time Allocation</h2>
                <p className="text-xs text-slate-500">
                  {timeAlloc.department} · {timeAlloc.total_meetings} meetings · {timeAlloc.total_hours}h total
                </p>
              </div>
              <Link to="/meetings" className="text-xs font-medium text-blue-400 hover:text-blue-300">
                View all meetings
              </Link>
            </div>

            {timeAlloc.by_project.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {timeAlloc.by_project.slice(0, 6).map((proj) => {
                  const pct = (proj.hours / Math.max(timeAlloc.total_hours, 1)) * 100;
                  return (
                    <div key={proj.project_id} className="rounded-lg border border-slate-800 bg-slate-800/30 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-white">{proj.project_name}</p>
                        <span className="shrink-0 text-xs text-slate-400">{proj.hours}h</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {proj.meetings} meetings · {fmt(proj.cost)}
                      </p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No meetings assigned to your profile yet.</p>
            )}
          </Card>

          <div className="space-y-4">
            <MetricCard
              label="My Meeting Hours"
              value={`${timeAlloc.total_hours}h`}
              detail={`Across ${timeAlloc.total_meetings} events`}
              icon={Clock}
            />
            <MetricCard
              label="My Labor Cost"
              value={fmt(timeAlloc.total_cost)}
              detail="Based on your hourly rate"
              icon={Coins}
            />

            <Card padding="md">
              <h3 className="mb-3 text-sm font-semibold text-white">Recent Events</h3>
              <div className="space-y-2">
                {timeAlloc.recent_events.slice(0, 4).map((evt) => (
                  <div key={evt.id} className="rounded-lg border border-slate-800 px-3 py-2">
                    <p className="truncate text-xs font-medium text-slate-200">{evt.title}</p>
                    <p className="text-[10px] text-slate-500">
                      {evt.project_name} · {evt.duration_hours}h · {new Date(evt.start_time).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>
      )}

      {/* Org KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Labor Cost"
          value={fmt(metrics?.total_cost || 0)}
          detail={`${metrics?.total_meetings || 0} meetings processed`}
          icon={Coins}
        />
        <MetricCard
          label="Attribution Accuracy"
          value={`${metrics?.attribution_accuracy || 0}%`}
          detail="AI confidence score"
          icon={Percent}
        />
        <MetricCard
          label="Budget Overruns"
          value={metrics?.budget_overruns || 0}
          detail={`${metrics?.ambiguous_meetings_flagged || 0} need review`}
          icon={AlertTriangle}
        />
        <MetricCard
          label="Active Projects"
          value={metrics?.total_projects || 0}
          detail="With live attribution"
          icon={Briefcase}
        />
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link to="/meetings?status=Needs Review" className="card flex items-center justify-between p-4 transition hover:border-slate-600">
          <div>
            <p className="text-xl font-semibold text-white">{metrics?.ambiguous_meetings_flagged || 0}</p>
            <p className="text-xs text-slate-400">Meetings needing review</p>
          </div>
          <CalendarClock className="h-5 w-5 text-amber-400" />
        </Link>
        <Link to="/anomalies" className="card flex items-center justify-between p-4 transition hover:border-slate-600">
          <div>
            <p className="text-xl font-semibold text-white">{metrics?.budget_overruns || 0}</p>
            <p className="text-xs text-slate-400">Over-budget projects</p>
          </div>
          <AlertTriangle className="h-5 w-5 text-red-400" />
        </Link>
        <Link to="/projects" className="card flex items-center justify-between p-4 transition hover:border-slate-600">
          <div>
            <p className="text-xl font-semibold text-white">{topProjects.length}</p>
            <p className="text-xs text-slate-400">Top tracked projects</p>
          </div>
          <ArrowUpRight className="h-5 w-5 text-blue-400" />
        </Link>
      </section>

      {/* Charts row */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card padding="lg">
          <h3 className="mb-1 text-base font-semibold text-white">Project Spend vs Budget</h3>
          <p className="mb-4 text-xs text-slate-500">Attributed calendar costs by project</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProjects} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="id" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `${Number(v) / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                  formatter={(value) => [fmt(Number(value)), '']}
                />
                <Bar name="Actual" dataKey="current_cost" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar name="Budget" dataKey="budget" fill="rgba(99,102,241,0.35)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padding="lg">
          <h3 className="mb-1 text-base font-semibold text-white">My Project Time Split</h3>
          <p className="mb-4 text-xs text-slate-500">Hours allocated across projects</p>
          <div className="h-72">
            {timeAlloc && timeAlloc.by_project.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={timeAlloc.by_project}
                    dataKey="hours"
                    nameKey="project_name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${(name as string).split(' ').slice(0, 2).join(' ')} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                    fontSize={10}
                  >
                    {timeAlloc.by_project.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                    formatter={(value) => [`${value}h`, 'Hours']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No time allocation data available
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Trend + departments + insights */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card padding="lg" className="xl:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-400" />
            <h3 className="text-base font-semibold text-white">Cost Trend</h3>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${Number(v) / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                  formatter={(value) => [fmt(Number(value)), 'Spend']}
                />
                <Line type="monotone" dataKey="cost" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padding="lg" className="xl:col-span-1">
          <h3 className="mb-4 text-base font-semibold text-white">Department Allocation</h3>
          <div className="space-y-3">
            {summary?.department_costs.map((dept) => (
              <div key={dept.department}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-300">{dept.department}</span>
                  <span className="font-medium text-white">{fmt(dept.cost)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{ width: `${(dept.cost / maxDeptCost) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card padding="lg" className="xl:col-span-1">
          <h3 className="mb-1 text-base font-semibold text-white">AI Recommendations</h3>
          <p className="mb-3 text-xs text-slate-500">Nemotron-powered insights</p>
          <div className="max-h-56 space-y-2 overflow-y-auto">
            {insights?.insights?.slice(0, 5).map((insight, idx) => {
              const isApplied = insights.applied?.includes(insight);
              const isActionable = /duration|shortening|reducing|budget|exceeded|over/i.test(insight);
              return (
                <div
                  key={idx}
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    isApplied ? 'border-emerald-800/50 bg-emerald-900/20 text-emerald-300' : 'border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isApplied && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                    <p className="flex-1">{insight}</p>
                  </div>
                  {isActionable && !isApplied && (
                    <button
                      onClick={() => applyInsightMutation.mutate(insight)}
                      disabled={applyInsightMutation.isPending}
                      className="mt-2 text-[10px] font-medium text-blue-400 hover:text-blue-300 disabled:opacity-50"
                    >
                      Apply
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </div>
  );
}
