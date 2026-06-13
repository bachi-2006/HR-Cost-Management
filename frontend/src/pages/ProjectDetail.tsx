import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { 
  Briefcase, ArrowLeft, Edit2, 
  Sparkles, AlertTriangle, TrendingUp, Compass
} from 'lucide-react';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [newBudget, setNewBudget] = useState('');
  const [insights, setInsights] = useState<string[] | null>(null);
  const [isFetchingInsights, setIsFetchingInsights] = useState(false);

  // Fetch project details
  const { data, isLoading } = useQuery({
    queryKey: ['projectDetails', id],
    queryFn: () => api.getProjectDetails(id || ''),
    enabled: !!id,
  });

  useEffect(() => {
    if (data?.project?.insights) {
      setInsights(data.project.insights);
    } else {
      setInsights(null);
    }
  }, [id, data]);

  const handleFetchInsights = async () => {
    setIsFetchingInsights(true);
    try {
      const res = await api.getProjectInsights(id || '');
      setInsights(res.insights);
    } catch (err: any) {
      console.error(err);
      alert('Failed to generate insights: ' + (err.message || err));
    } finally {
      setIsFetchingInsights(false);
    }
  };

  // Fetch global insights to track implemented state
  const { data: globalInsights } = useQuery({
    queryKey: ['insights'],
    queryFn: api.getInsights,
  });

  // Calendar sync status to control insights visibility
  const { data: calStatus } = useQuery({
    queryKey: ['calendarStatus'],
    queryFn: api.getCalendarStatus,
  });
  const hasSynced = Boolean(calStatus?.last_sync);


  const applyInsightMutation = useMutation({
    mutationFn: (text: string) => api.applyInsight(text),
    onSuccess: (data) => {
      queryClient.invalidateQueries(); // Refresh everything in real time
      alert(data.message || 'Recommendation applied successfully!');
    },
    onError: (err: any) => {
      alert('Failed to apply recommendation: ' + err.message);
    }
  });

  const handleApplyInsight = (text: string) => {
    applyInsightMutation.mutate(text);
  };

  // Budget update mutation
  const budgetMutation = useMutation({
    mutationFn: (budgetVal: number) => api.updateProjectBudget(id || '', budgetVal),
    onSuccess: () => {
      queryClient.invalidateQueries(); // Refresh everything
      setIsEditingBudget(false);
      alert('Budget updated successfully!');
    },
    onError: (err) => {
      alert('Failed to update budget: ' + err.message);
    }
  });

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Fetching project dynamics...</p>
        </div>
      </div>
    );
  }

  const { project, meetings, stats, forecast, historical_trends } = data;
  const expectedMonthlySpend = project.budget / 6;
  const chartData = historical_trends.map((t: any) => ({
    ...t,
    expected_cost: expectedMonthlySpend
  }));
  const isOver = project.status === 'Over Budget';
  const utilPercent = (project.current_cost / project.budget) * 100;
  const fmt = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newBudget);
    if (isNaN(val) || val <= 0) {
      alert('Please enter a valid positive number');
      return;
    }
    budgetMutation.mutate(val);
  };

  return (
    <div className="space-y-8">
      {/* Navigation header */}
      <div className="flex items-center gap-4">
        <Link to="/projects" className="p-2 bg-white/5 border border-white/10 rounded-xl text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{project.department} Project</span>
          <h2 className="text-2xl font-extrabold text-white tracking-tight leading-none mt-1">{project.name}</h2>
        </div>
      </div>

      {/* Overview Cards Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Core project info */}
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Briefcase className="w-6 h-6" />
            </div>
            <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              isOver ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
            }`}>
              {project.status}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Actual Expenditure</p>
              <div className="flex items-center gap-3">
                <h3 className="text-3xl font-extrabold text-white">{fmt(project.current_cost)}</h3>
                {project.previous_cost !== undefined && project.previous_cost !== project.current_cost && (
                  <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${project.current_cost > project.previous_cost ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                    Was: {fmt(project.previous_cost)}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-semibold mb-1.5">
                <span className="text-slate-400">Budget Limit</span>
                <span className="text-slate-200">{fmt(project.budget)}</span>
              </div>
              <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden mb-2">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOver ? 'bg-gradient-to-r from-rose-500 to-red-600' : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                  }`} 
                  style={{ width: `${Math.min(100, utilPercent)}%` }}
                ></div>
              </div>
            </div>

            {/* Budget edit mode */}
            {isEditingBudget ? (
              <form onSubmit={handleBudgetSubmit} className="flex gap-2 pt-2">
                <input 
                  type="number"
                  placeholder="Enter new budget"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-xl cursor-pointer">
                  Save
                </button>
                <button type="button" onClick={() => setIsEditingBudget(false)} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 rounded-xl cursor-pointer">
                  Cancel
                </button>
              </form>
            ) : (
              <button 
                onClick={() => {
                  setNewBudget(project.budget.toString());
                  setIsEditingBudget(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Configure Budget Limit
              </button>
            )}
          </div>
        </div>

        {/* AI Forecasting Card */}
        <div className="glass-panel p-6 rounded-3xl space-y-6 bg-gradient-to-br from-[#111928] to-[#1e1b4b]">
          <div className="flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="text-sm font-bold uppercase tracking-wider">AI Cost Intelligence Forecast</h3>
          </div>

          {forecast ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Projected cost</span>
                  <p className="text-lg font-bold text-white leading-none">{fmt(forecast.predicted_cost)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Monthly burn rate</span>
                  <p className="text-lg font-bold text-slate-300 leading-none">{fmt(forecast.burn_rate_monthly)}/mo</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Forecast confidence</span>
                  <p className="text-base font-bold text-indigo-300 leading-none">{forecast.confidence}%</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Forecast Risk Level</span>
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-1 ${
                    forecast.risk_level === 'High' ? 'text-rose-400 bg-rose-500/10' : forecast.risk_level === 'Medium' ? 'text-amber-400 bg-amber-500/10' : 'text-emerald-400 bg-emerald-500/10'
                  }`}>
                    {forecast.risk_level} Risk
                  </span>
                </div>
              </div>

              {forecast.days_to_exhaustion !== null && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    {forecast.days_to_exhaustion === 0 
                      ? 'Project budget is already fully exhausted.'
                      : `Budget limit is projected to exhaust within ${forecast.days_to_exhaustion} days.`
                    }
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">Forecasting parameters currently calibrating...</p>
          )}
        </div>

        {/* Attribution Accuracy Card */}
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          <div className="flex items-center gap-2 text-indigo-400">
            <Compass className="w-5 h-5" />
            <h3 className="text-sm font-bold uppercase tracking-wider">Attribution Diagnostics</h3>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-xs text-slate-400 font-medium">Attributed Meetings</span>
              <span className="text-xs font-bold text-white">{stats.total_meetings}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-xs text-slate-400 font-medium">Correct Attributions</span>
              <span className="text-xs font-bold text-white">{stats.correct_attributions}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-medium">Engine Confidence Score</span>
              <span className="text-xs font-bold text-emerald-400">{stats.accuracy}%</span>
            </div>
          </div>
        </div>
      </div>

      {hasSynced ? (
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-indigo-400">
              <Sparkles className="w-5 h-5 animate-pulse" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">AI Insights</h3>
            </div>
            
            {!isFetchingInsights && (
              <button 
                onClick={handleFetchInsights}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-xl cursor-pointer flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 hover:scale-102"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {insights ? 'Regenerate Insights' : 'Generate AI Insights'}
              </button>
            )}
          </div>

          {isFetchingInsights && (
            <div className="flex flex-col items-center justify-center py-6 gap-3 text-slate-400">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-medium">Running AI cost optimization heuristics...</p>
            </div>
          )}

          {insights && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {insights.map((insight, idx) => {
                const isApplied = globalInsights?.applied?.includes(insight);
                const isActionable = insight.toLowerCase().includes("duration") || 
                                    insight.toLowerCase().includes("shortening") || 
                                    insight.toLowerCase().includes("reducing") ||
                                    insight.toLowerCase().includes("limiting") ||
                                    insight.toLowerCase().includes("budget") ||
                                    insight.toLowerCase().includes("over") ||
                                    insight.toLowerCase().includes("exceeded");
                return (
                  <div 
                    key={idx} 
                    className={`p-4 border rounded-2xl flex flex-col justify-between gap-3 hover:border-indigo-500/20 transition-all ${
                      isApplied 
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300' 
                        : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/7'
                    }`}
                  >
                    <div className="flex gap-3 items-start">
                      <span className={`flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold shrink-0 mt-0.5 ${
                        isApplied ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-600/20 text-indigo-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <p className="text-xs font-medium leading-relaxed flex-1">{insight}</p>
                    </div>
                    
                    {isActionable && (
                      <div className="flex justify-end pt-1">
                        {isApplied ? (
                          <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-md">
                            Suggestion Implemented
                          </span>
                        ) : (
                          <button
                            onClick={() => handleApplyInsight(insight)}
                            disabled={applyInsightMutation.isPending}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-[9px] font-bold text-white rounded-lg transition-all cursor-pointer shadow-sm shadow-indigo-600/10 disabled:opacity-50"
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
          )}
          
          {!insights && !isFetchingInsights && (
            <p className="text-xs text-slate-400">Click the button above to run the AI cost intelligence model and retrieve optimization insights for this project.</p>
          )}
        </div>
      ) : (
        <div className="glass-panel p-6 rounded-3xl space-y-6">
          <p className="text-xs text-slate-400">Sync the calendar to view AI insights and suggestions.</p>
        </div>
      )}

      {/* Historical charts for project */}
      <div className="glass-panel p-6 rounded-3xl">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-indigo-400" />
          <div>
            <h3 className="text-lg font-bold text-white">Monthly Expense Trend</h3>
            <p className="text-xs text-slate-400">Monthly labor cost development for {project.name}.</p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `₹${val/1000}k`} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(17, 25, 40, 0.95)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                formatter={(value, name) => [fmt(Number(value)), name]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line name="Actual Spend" type="monotone" dataKey="cost" stroke="#818cf8" strokeWidth={3} dot={{ fill: '#818cf8', r: 4 }} />
              <Line name="Expected Spend" type="monotone" dataKey="expected_cost" stroke="#34d399" strokeWidth={2} strokeDasharray="5 5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Meetings timeline list */}
      <div className="glass-panel p-6 rounded-3xl">
        <h3 className="text-lg font-bold text-white mb-1">Attributed Meetings Timeline</h3>
        <p className="text-xs text-slate-400 mb-6">Chronological timeline of calendar activities attributed to this project.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400 uppercase tracking-wider font-bold">
                <th className="py-3 px-4">Meeting Title</th>
                <th className="py-3 px-4">Schedule</th>
                <th className="py-3 px-4 text-center">Duration</th>
                <th className="py-3 px-4 text-center">Attendees</th>
                <th className="py-3 px-4 text-right">Computed Cost</th>
                <th className="py-3 px-4 text-center">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs text-slate-300">
              {meetings.map((m) => (
                <tr key={m.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-4 px-4 font-semibold text-white">{m.title}</td>
                  <td className="py-4 px-4 text-slate-400">
                    {new Date(m.start_time).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="py-4 px-4 text-center">{m.duration_hours} hr</td>
                  <td className="py-4 px-4 text-center">{m.attendees.length}</td>
                  <td className="py-4 px-4 text-right font-semibold text-white">{fmt(m.cost)}</td>
                  <td className="py-4 px-4 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      m.ai_attribution.confidence_category === 'High' ? 'text-emerald-400 bg-emerald-500/10' : m.ai_attribution.confidence_category === 'Medium' ? 'text-amber-400 bg-amber-500/10' : 'text-rose-400 bg-rose-500/10'
                    }`}>
                      {m.ai_attribution.confidence_score}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
