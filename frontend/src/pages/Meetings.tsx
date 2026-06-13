import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { 
  Users, Clock, Coins, CheckCircle2, AlertTriangle, Eye, RefreshCw, X,
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, List, ExternalLink
} from 'lucide-react';

export default function Meetings() {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [correctingProjectId, setCorrectingProjectId] = useState('');
  
  // Calendar states
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [currentMonth, setCurrentMonth] = useState(0); // 0 = Jan (corresponds to first mock data)
  const [currentYear, setCurrentYear] = useState(2026);

  // Fetch projects list for correction dropdown
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.getProjects(),
  });

  // Fetch meetings with filters
  const { data: meetings, isLoading } = useQuery({
    queryKey: ['meetings', selectedCategory, selectedStatus],
    queryFn: () => api.getMeetings(
      selectedCategory === 'All' ? undefined : selectedCategory,
      selectedStatus === 'All' ? undefined : selectedStatus
    ),
  });

  // Fetch specific selected meeting details (for modal)
  const { data: activeMeeting, isLoading: isActiveLoading } = useQuery({
    queryKey: ['meetingDetails', selectedMeetingId],
    queryFn: () => api.getMeetingDetails(selectedMeetingId || ''),
    enabled: !!selectedMeetingId,
  });

  // Re-attribution mutation
  const reattributeMutation = useMutation({
    mutationFn: ({ mId, pId }: { mId: string; pId: string }) => api.reprocessMeeting(mId, pId),
    onSuccess: () => {
      queryClient.invalidateQueries(); // Refresh everything
      alert('Attribution corrected successfully! The cost engine and anomalies list have updated in real time.');
      setSelectedMeetingId(null);
    },
    onError: (err) => {
      alert('Correction failed: ' + err.message);
    }
  });

  const reviewMutation = useMutation({
    mutationFn: ({ mId, status, note }: { mId: string; status: 'Correct' | 'Needs Review' | 'Ignored'; note?: string }) =>
      api.updateMeetingReview(mId, { status, note }),
    onSuccess: () => {
      queryClient.invalidateQueries();
      alert('Review status updated successfully.');
    },
    onError: (err) => {
      alert('Review update failed: ' + err.message);
    }
  });

  const handleCorrectAttribution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeetingId || !correctingProjectId) return;
    reattributeMutation.mutate({ mId: selectedMeetingId, pId: correctingProjectId });
  };

  const handleSetReviewStatus = (status: 'Correct' | 'Needs Review' | 'Ignored') => {
    if (!selectedMeetingId) return;
    reviewMutation.mutate({
      mId: selectedMeetingId,
      status,
      note: status === 'Ignored' ? 'Ignored by reviewer from the meeting details panel.' : undefined,
    });
  };

  const fmt = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  // Calendar Helpers
  const getDaysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month: number, year: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
  const blanks = Array(firstDay).fill(null);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const gridCells = [...blanks, ...days];

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const getMeetingsForDay = (day: number) => {
    if (!meetings) return [];
    return meetings.filter(m => {
      const d = new Date(m.start_time);
      return d.getDate() === day && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Calendar Attribution Feed</h2>
          <p className="text-sm text-slate-400 font-medium">All imported calendar events processed by the AI project mapping layer.</p>
        </div>

        {/* View Switcher Toggle */}
        <div className="flex bg-slate-950/40 p-1 border border-white/5 rounded-xl text-xs font-semibold self-start md:self-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              viewMode === 'list' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List View
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              viewMode === 'calendar' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            Calendar View
          </button>
        </div>
      </div>

      {/* Filter Options (Only applicable or visible in both, but let's keep it simple) */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap gap-6 items-center justify-between">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Confidence Category Filter */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Confidence Category</span>
            <div className="flex bg-slate-950/40 p-1 border border-white/5 rounded-xl text-xs font-semibold">
              {['All', 'High', 'Medium', 'Ambiguous'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    selectedCategory === cat ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Review Status</span>
            <div className="flex bg-slate-950/40 p-1 border border-white/5 rounded-xl text-xs font-semibold">
              {['All', 'Correct', 'Needs Review', 'Ignored'].map((stat) => (
                <button
                  key={stat}
                  onClick={() => setSelectedStatus(stat)}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    selectedStatus === stat ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {stat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-medium bg-white/5 border border-white/5 px-4 py-2 rounded-xl">
          Filtered: <span className="font-bold text-white">{meetings?.length || 0}</span> meetings
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[40vh] text-slate-400">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-medium">Indexing meetings database...</p>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* List View (Table) */
        <div className="glass-panel p-6 rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">AI Attributed Project</th>
                  <th className="py-3 px-4 text-center">Confidence</th>
                  <th className="py-3 px-4 text-center">Efficiency</th>
                  <th className="py-3 px-4 text-right">Labor Cost</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                {meetings?.map((m) => {
                  const cat = m.ai_attribution.confidence_category;
                  const isCorrect = m.ai_attribution.is_correct;
                  return (
                    <tr key={m.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 px-4 font-semibold text-white">
                        <p className="m-0 leading-tight">{m.title}</p>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {new Date(m.start_time).toLocaleDateString()} &bull; {m.duration_hours} hr
                        </span>
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-200">
                        {m.ai_attribution.project_name}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          cat === 'High' ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' : cat === 'Medium' ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20' : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
                        }`}>
                          {m.ai_attribution.confidence_score}%
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center font-semibold text-slate-200">
                        {m.efficiency_score}/100
                      </td>
                      <td className="py-4 px-4 text-right font-bold text-white">
                        {fmt(m.cost)}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.ai_attribution.status === 'Ignored' ? 'text-slate-300 bg-slate-500/10' : isCorrect ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10 animate-pulse-subtle'
                        }`}>
                          {m.ai_attribution.status === 'Ignored' ? <X className="w-3 h-3" /> : isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                          {m.ai_attribution.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedMeetingId(m.id);
                            setCorrectingProjectId(m.ai_attribution.project_id);
                          }}
                          className="p-1.5 bg-white/5 hover:bg-white/10 text-indigo-400 hover:text-indigo-300 border border-white/10 hover:border-white/20 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Calendar View */
        <div className="space-y-6">
          {/* Calendar Header with Navigation */}
          <div className="flex items-center justify-between bg-slate-950/40 p-4 border border-white/5 rounded-2xl">
            <h3 className="text-lg font-bold text-white">
              {monthNames[currentMonth]} {currentYear}
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/5 cursor-pointer transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={nextMonth}
                className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/5 cursor-pointer transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Monthly Grid */}
          <div className="glass-panel p-6 rounded-3xl overflow-hidden">
            {/* Week Days Headers */}
            <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-white/5 pb-2">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1.5 auto-rows-[100px]">
              {gridCells.map((cell, idx) => {
                if (cell === null) {
                  return <div key={`blank-${idx}`} className="bg-transparent opacity-10"></div>;
                }

                const dayMeetings = getMeetingsForDay(cell);
                const dayExpenditure = dayMeetings.reduce((sum, m) => sum + m.cost, 0);

                return (
                  <div 
                    key={`day-${cell}`} 
                    className="bg-slate-950/45 border border-white/5 hover:border-indigo-500/35 p-2 rounded-xl flex flex-col justify-start transition-all group overflow-y-auto"
                  >
                    {/* Day number & total expenditure */}
                    <div className="flex justify-between items-center border-b border-white/5 pb-1 text-[10px]">
                      <span className="font-bold text-slate-300 group-hover:text-indigo-400 transition-colors">
                        {cell}
                      </span>
                      {dayExpenditure > 0 && (
                        <span className="font-extrabold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded text-[8px]">
                          {fmt(dayExpenditure)}
                        </span>
                      )}
                    </div>

                    {/* Events list */}
                    <div className="flex-1 mt-1.5 space-y-1 overflow-y-auto select-none pr-0.5">
                      {dayMeetings.map((m) => {
                        const confidence = m.ai_attribution.confidence_category;
                        const borderColor = 
                          confidence === 'High' ? 'border-emerald-500/35' :
                          confidence === 'Medium' ? 'border-amber-500/35' :
                          'border-rose-500/35';
                        const bgColor = 
                          confidence === 'High' ? 'bg-emerald-500/5 hover:bg-emerald-500/10' :
                          confidence === 'Medium' ? 'bg-amber-500/5 hover:bg-amber-500/10' :
                          'bg-rose-500/5 hover:bg-rose-500/10';

                        return (
                          <div
                            key={m.id}
                            onClick={() => {
                              setSelectedMeetingId(m.id);
                              setCorrectingProjectId(m.ai_attribution.project_id);
                            }}
                            className={`px-1.5 py-0.5 rounded border ${borderColor} ${bgColor} text-left cursor-pointer transition-all hover:scale-102 flex items-center justify-between gap-1`}
                            title={`${m.title} - ${fmt(m.cost)}`}
                          >
                            <p className="text-[9px] font-medium text-white truncate max-w-[70%] leading-tight">
                              {m.title}
                            </p>
                            <span className="text-[8px] font-bold text-slate-300 shrink-0">{fmt(m.cost)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Dialog */}
      {selectedMeetingId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg glass-panel p-8 rounded-3xl relative space-y-6">
            <button
              onClick={() => setSelectedMeetingId(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {isActiveLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <div className="w-6 h-6 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : activeMeeting ? (
              <>
                {/* Header info */}
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Meeting details</span>
                  <h3 className="text-xl font-bold text-white mt-0.5">{activeMeeting.title}</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">
                    {new Date(activeMeeting.start_time).toLocaleString()}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="p-3 bg-white/5 rounded-xl text-center">
                    <Clock className="w-4 h-4 text-indigo-400 mx-auto mb-1" />
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Duration</span>
                    <p className="text-sm font-bold text-white">{activeMeeting.duration_hours} hr</p>
                  </div>
                  <div className="p-3 bg-white/5 rounded-xl text-center">
                    <Users className="w-4 h-4 text-indigo-400 mx-auto mb-1" />
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Attendees</span>
                    <p className="text-sm font-bold text-white">{activeMeeting.attendees.length}</p>
                  </div>
                  <div className="p-3 bg-white/5 rounded-xl text-center">
                    <Coins className="w-4 h-4 text-indigo-400 mx-auto mb-1" />
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Cost</span>
                    <p className="text-sm font-bold text-white">{fmt(activeMeeting.cost)}</p>
                  </div>
                </div>

                {/* AI Attribution diagnostics */}
                <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">Attributed Project</span>
                    <Link 
                      to={`/projects/${activeMeeting.ai_attribution.project_id}`}
                      className="font-bold text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1 transition-all"
                    >
                      {activeMeeting.ai_attribution.project_name}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-300">Confidence Score</span>
                    <span className={`font-bold ${
                      activeMeeting.ai_attribution.is_correct ? 'text-emerald-400' : 'text-rose-400'
                    }`}>{activeMeeting.ai_attribution.confidence_score}%</span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-normal pt-1.5 border-t border-indigo-500/10">
                    <span className="font-bold text-slate-300">Reason:</span> {activeMeeting.ai_attribution.reasoning || 'No reasoning captured for this attribution.'}
                  </div>
                  {activeMeeting.ai_attribution.signal_summary?.length ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeMeeting.ai_attribution.signal_summary.map((signal) => (
                        <span key={signal} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {signal}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {activeMeeting.ai_attribution.review_note ? (
                    <div className="text-[11px] text-slate-500 leading-normal pt-1">
                      <span className="font-bold text-slate-400">Review note:</span> {activeMeeting.ai_attribution.review_note}
                    </div>
                  ) : null}
                </div>

                {/* Attendees Details list */}
                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Attendees Profile</span>
                  <div className="max-h-32 overflow-y-auto space-y-2 pr-1">
                    {activeMeeting.attendees_details?.map((emp) => (
                      <div key={emp.id} className="flex justify-between items-center text-xs bg-white/5 p-2 rounded-xl">
                        <div>
                          <p className="font-semibold text-white">{emp.name}</p>
                          <span className="text-[10px] text-slate-400">{emp.designation}</span>
                        </div>
                        <span className="font-bold text-slate-300">{fmt(emp.hourly_rate)}/hr</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Attribution correction controls */}
                <div className="pt-4 border-t border-white/5 flex flex-col gap-3">
                  {!activeMeeting.ai_attribution.is_correct && (
                    <form onSubmit={handleCorrectAttribution} className="flex flex-col gap-2">
                      <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        Correct Attribution Project
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={correctingProjectId}
                          onChange={(e) => setCorrectingProjectId(e.target.value)}
                          className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="">Select project...</option>
                          {projects?.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          disabled={reattributeMutation.isPending}
                          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${reattributeMutation.isPending ? 'animate-spin' : ''}`} />
                          {reattributeMutation.isPending ? 'Re-attributing...' : 'Correct'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetReviewStatus('Correct')}
                      disabled={reviewMutation.isPending}
                      className="px-3 py-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/15 disabled:opacity-50"
                    >
                      Mark Correct
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetReviewStatus('Needs Review')}
                      disabled={reviewMutation.isPending}
                      className="px-3 py-2 rounded-xl border border-amber-500/20 bg-amber-500/10 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 disabled:opacity-50"
                    >
                      Needs Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetReviewStatus('Ignored')}
                      disabled={reviewMutation.isPending}
                      className="px-3 py-2 rounded-xl border border-slate-500/20 bg-slate-500/10 text-xs font-semibold text-slate-300 hover:bg-slate-500/15 disabled:opacity-50"
                    >
                      Ignore
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
