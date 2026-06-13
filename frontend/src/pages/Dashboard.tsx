import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Coins,
  Cpu,
  Gauge,
  Percent,
  ShieldCheck,
  TrendingUp,
  Users
} from 'lucide-react';

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: api.getDashboardSummary,
  });

  const { data: trends, isLoading: isTrendsLoading } = useQuery({
    queryKey: ['trends'],
    queryFn: api.getTrends,
  });

  const { data: insights, isLoading: isInsightsLoading } = useQuery({
    queryKey: ['insights'],
    queryFn: api.getInsights,
  });

  const queryClient = useQueryClient();

  const applyInsightMutation = useMutation({
    mutationFn: (text: string) => api.applyInsight(text),
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      alert(data.message || 'Recommendation applied successfully!');
    },
    onError: (err: any) => {
      alert('Failed to apply recommendation: ' + err.message);
    }
  });

  if (isSummaryLoading || isTrendsLoading || isInsightsLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-300 border-t-transparent" />
          <p className="text-xs font-semibold">Crunching workforce cost telemetry...</p>
        </div>
      </div>
    );
  }

  const fmt = (val: number) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val);

  const metrics = summary?.metrics;
  const totalCost = metrics?.total_cost || 0;
  const accuracy = metrics?.attribution_accuracy || 0;
  const overruns = metrics?.budget_overruns || 0;
  const ambiguous = metrics?.ambiguous_meetings_flagged || 0;
  const meetingCount = metrics?.total_meetings || 0;
  const projectCount = metrics?.total_projects || 0;
  const topProjects = summary?.top_projects || [];
  const highestProject = topProjects[0];
  const maxDeptCost = Math.max(...(summary?.department_costs.map((dept) => dept.cost) || [1]));

  const stats = [
    {
      name: 'Attributed Labor Cost',
      value: fmt(totalCost),
      detail: `${meetingCount} meetings processed`,
      icon: Coins,
      accent: 'text-teal-300 bg-teal-300/10 border-teal-300/20',
    },
    {
      name: 'AI Attribution Accuracy',
      value: `${accuracy}%`,
      detail: accuracy >= 85 ? 'Above hackathon success target' : 'Below target',
      icon: Percent,
      accent: 'text-emerald-300 bg-emerald-300/10 border-emerald-300/20',
    },
    {
      name: 'Budget Risk Signals',
      value: overruns,
      detail: `${ambiguous} meetings need review`,
      icon: AlertTriangle,
      accent: 'text-amber-300 bg-amber-300/10 border-amber-300/20',
    },
    {
      name: 'Active Portfolio',
      value: projectCount,
      detail: 'Projects with live cost attribution',
      icon: Briefcase,
      accent: 'text-sky-300 bg-sky-300/10 border-sky-300/20',
    },
  ];

  return (
    <div className="space-y-7">
      <section className="surface-panel relative overflow-hidden rounded-[28px] p-7">
        <div className="relative z-10 grid gap-7 lg:grid-cols-[1.45fr_0.9fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-teal-200">
              <Gauge className="h-4 w-4" />
              Executive Control Room
            </div>
            <h2 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-white">
              Calendar activity converted into project-level cost intelligence.
            </h2>
            <p className="mt-3 max-w-2xl text-sm font-medium leading-6 text-slate-400">
              Live spend attribution, confidence scoring, budget-risk detection, and review queues for workforce finance decisions.
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <Link to="/meetings?status=Needs Review" className="group rounded-2xl border border-amber-300/20 bg-amber-300/8 p-4 transition hover:bg-amber-300/12">
                <div className="flex items-center justify-between">
                  <CalendarClock className="h-5 w-5 text-amber-300" />
                  <ArrowUpRight className="h-4 w-4 text-amber-200 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-white">{ambiguous}</p>
                <p className="text-xs font-semibold text-amber-100/80">Human-review meetings</p>
              </Link>
              <Link to="/anomalies" className="group rounded-2xl border border-rose-300/20 bg-rose-300/8 p-4 transition hover:bg-rose-300/12">
                <div className="flex items-center justify-between">
                  <AlertTriangle className="h-5 w-5 text-rose-300" />
                  <ArrowUpRight className="h-4 w-4 text-rose-200 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-white">{overruns}</p>
                <p className="text-xs font-semibold text-rose-100/80">Over-budget projects</p>
              </Link>
              <Link to="/admin" className="group rounded-2xl border border-emerald-300/20 bg-emerald-300/8 p-4 transition hover:bg-emerald-300/12">
                <div className="flex items-center justify-between">
                  <ShieldCheck className="h-5 w-5 text-emerald-300" />
                  <ArrowUpRight className="h-4 w-4 text-emerald-200 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-white">RBAC</p>
                <p className="text-xs font-semibold text-emerald-100/80">Rate privacy active</p>
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-300/15 bg-slate-950/35 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Highest spend project</p>
                <h3 className="mt-1 text-xl font-extrabold text-white">{highestProject?.name || 'No project data'}</h3>
              </div>
              <div className="rounded-2xl border border-teal-300/20 bg-teal-300/10 p-3 text-teal-200">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-6 space-y-4">
              {topProjects.slice(0, 4).map((project) => {
                const utilization = Math.min(140, (project.current_cost / Math.max(1, project.budget)) * 100);
                return (
                  <Link key={project.id} to={`/projects/${project.id}`} className="block rounded-2xl border border-white/5 bg-white/[0.03] p-4 transition hover:border-teal-300/25 hover:bg-white/[0.06]">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{project.name}</p>
                        <p className="text-xs text-slate-500">{fmt(project.current_cost)} of {fmt(project.budget)}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${project.status === 'Over Budget' ? 'bg-rose-400/10 text-rose-200' : 'bg-emerald-400/10 text-emerald-200'}`}>
                        {project.status}
                      </span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full rounded-full ${project.status === 'Over Budget' ? 'bg-rose-300' : 'bg-teal-300'}`} style={{ width: `${Math.min(100, utilization)}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.name} className="metric-card p-5">
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{stat.name}</p>
                <h3 className="mt-3 text-2xl font-extrabold text-white">{stat.value}</h3>
                <p className="mt-2 text-xs font-semibold text-slate-400">{stat.detail}</p>
              </div>
              <div className={`rounded-2xl border p-3 ${stat.accent}`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-7 xl:grid-cols-[1.45fr_0.85fr]">
        <div className="glass-panel rounded-[24px] p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-white">Project Spend Versus Budget</h3>
              <p className="text-xs font-medium text-slate-400">Overruns are now visible directly from attributed calendar cost.</p>
            </div>
            <Link to="/projects" className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/5">
              Projects
            </Link>
          </div>
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProjects} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.11)" />
                <XAxis dataKey="id" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `INR ${Number(val) / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.96)', borderColor: 'rgba(94, 234, 212, 0.22)', borderRadius: '14px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  formatter={(value) => [fmt(Number(value)), '']}
                />
                <Bar name="Actual Cost" dataKey="current_cost" fill="#5eead4" radius={[6, 6, 0, 0]} />
                <Bar name="Budget" dataKey="budget" fill="rgba(251, 191, 36, 0.42)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel flex h-[456px] flex-col rounded-[24px] p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-2xl border border-teal-300/20 bg-teal-300/10 p-2.5 text-teal-200">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-white">AI Insights Copilot</h3>
              <p className="text-xs font-medium text-slate-400">Cost-saving actions grounded in meeting data.</p>
            </div>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {insights?.insights?.map((insight, idx) => {
              const isApplied = insights.applied?.includes(insight);
              const isActionable = /duration|shortening|reducing|limiting|budget|exceeded|over/i.test(insight);
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border p-3 text-xs leading-relaxed transition ${
                    isApplied
                      ? 'border-emerald-300/25 bg-emerald-300/10 text-emerald-100'
                      : 'border-white/7 bg-white/[0.035] text-slate-300 hover:border-teal-300/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-lg p-1.5 ${isApplied ? 'bg-emerald-300/15 text-emerald-200' : 'bg-teal-300/10 text-teal-200'}`}>
                      {isApplied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Cpu className="h-3.5 w-3.5" />}
                    </div>
                    <p className="flex-1">{insight}</p>
                  </div>
                  {isActionable && (
                    <div className="mt-3 flex justify-end">
                      {isApplied ? (
                        <span className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                          Implemented
                        </span>
                      ) : (
                        <button
                          onClick={() => applyInsightMutation.mutate(insight)}
                          disabled={applyInsightMutation.isPending}
                          className="focus-ring rounded-lg bg-teal-300 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 transition hover:bg-teal-200 disabled:opacity-50"
                        >
                          Apply Recommendation
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-7 xl:grid-cols-2">
        <div className="glass-panel rounded-[24px] p-6">
          <div className="mb-5 flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-amber-300" />
            <div>
              <h3 className="text-xl font-extrabold text-white">Six-Month Cost Trend</h3>
              <p className="text-xs font-medium text-slate-400">Aggregated labor spend from historical project data.</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.11)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `INR ${Number(val) / 1000}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.96)', borderColor: 'rgba(251, 191, 36, 0.22)', borderRadius: '14px' }}
                  formatter={(value) => [fmt(Number(value)), 'Spend']}
                />
                <Line type="monotone" dataKey="cost" stroke="#fbbf24" strokeWidth={3} dot={{ fill: '#fbbf24', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-[24px] p-6">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-white">Department Allocation</h3>
              <p className="text-xs font-medium text-slate-400">Where meeting-driven labor cost is concentrated.</p>
            </div>
            <Users className="h-5 w-5 text-teal-200" />
          </div>
          <div className="space-y-4">
            {summary?.department_costs.map((dept) => {
              const percent = (dept.cost / maxDeptCost) * 100;
              return (
                <div key={dept.department} className="rounded-2xl border border-white/7 bg-white/[0.035] p-4">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-bold text-white">{dept.department}</span>
                    <span className="font-extrabold text-slate-200">{fmt(dept.cost)}</span>
                  </div>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-teal-300 to-amber-300" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 text-right">
            <Link to="/analytics" className="text-xs font-bold text-teal-200 transition hover:text-teal-100">
              View full analytics
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
