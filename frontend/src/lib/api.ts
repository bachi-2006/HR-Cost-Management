const BASE_URL = 'http://localhost:8000';

export interface Employee {
  id: string;
  name: string;
  department: string;
  designation: string;
  hourly_rate: number;
  email: string;
}

export interface Project {
  id: string;
  name: string;
  budget: number;
  current_cost: number;
  status: 'On Track' | 'Over Budget';
  department: string;
  created_at: string;
  previous_cost?: number;
  insights?: string[];
}

export interface MeetingAttribution {
  project_id: string;
  project_name: string;
  confidence_score: number;
  confidence_category: 'High' | 'Medium' | 'Ambiguous';
  is_correct: boolean;
  status: 'Correct' | 'Needs Review' | 'Ignored';
  reasoning?: string;
  signal_summary?: string[];
  review_note?: string;
  reviewed_at?: string;
}

export interface Meeting {
  id: string;
  calendar_event_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  organizer: string;
  attendees: string[];
  cost: number;
  efficiency_score: number;
  ai_attribution: MeetingAttribution;
  created_at: string;
  attendees_details?: Employee[];
}

export interface MeetingReviewUpdate {
  status: 'Correct' | 'Needs Review' | 'Ignored';
  note?: string;
}

export interface HistoricalCost {
  project_id: string;
  month: string;
  cost: number;
}

export interface Forecast {
  project_id: string;
  predicted_cost: number;
  burn_rate_monthly: number;
  risk_level: 'High' | 'Medium' | 'Low';
  confidence: number;
  days_to_exhaustion: number | null;
}

export interface Anomaly {
  id: string;
  project_id: string;
  project_name: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  type: string;
  description: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  employee_id?: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  designation?: string;
  avatar_url: string;
}

export interface TimeAllocation {
  employee_id: string;
  employee_name: string;
  department: string;
  total_hours: number;
  total_meetings: number;
  total_cost: number;
  by_project: {
    project_id: string;
    project_name: string;
    hours: number;
    meetings: number;
    cost: number;
  }[];
  recent_events: {
    id: string;
    title: string;
    start_time: string;
    duration_hours: number;
    project_name: string;
    cost: number;
  }[];
}

export interface DashboardSummary {
  metrics: {
    total_cost: number;
    attribution_accuracy: number;
    ambiguous_meetings_flagged: number;
    budget_overruns: number;
    total_projects: number;
    total_meetings: number;
  };
  top_projects: Project[];
  department_costs: { department: string; cost: number }[];
}

export interface CalendarStatus {
  connected: boolean;
  sync_status: string;
  last_sync: string;
}

// Simple fetcher helpers
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const payload = await response.json();
      detail = payload?.detail || payload?.message || detail;
    } catch {
      // Fall back to the HTTP status text when the body is not JSON.
    }
    throw new Error(detail ? `API error: ${detail}` : `API error: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  // Auth
  getMe: () => apiFetch<UserProfile>('/auth/me'),
  loginGoogle: (accessToken: string) => apiFetch<any>('/auth/google', { 
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken })
  }),
  logout: () => apiFetch<any>('/auth/logout', { method: 'POST' }),

  // Calendar
  connectCalendar: () => apiFetch<any>('/calendar/connect', { method: 'POST' }),
  syncCalendar: (token?: string) => apiFetch<any>('/calendar/sync', { 
    method: 'POST', 
    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
  }),
  getCalendarStatus: () => apiFetch<CalendarStatus>('/calendar/status'),

  // Projects
  getProjects: (department?: string) => 
    apiFetch<Project[]>(`/projects${department ? `?department=${department}` : ''}`),
  getProjectDetails: (id: string) => 
    apiFetch<{ project: Project; meetings: Meeting[]; stats: any; forecast: Forecast; historical_trends: HistoricalCost[] }>(`/projects/${id}`),
  getProjectInsights: (id: string) =>
    apiFetch<{ insights: string[] }>(`/projects/${id}/insights`),
  createProject: (name: string, budget: number, department: string) => 
    apiFetch<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify({ name, budget, department }),
    }),
  updateProjectBudget: (id: string, budget: number) => 
    apiFetch<Project>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ budget }),
    }),

  // Meetings
  getMeetings: (category?: string, status?: string) => {
    let query = '';
    if (category) query += `?confidence_category=${category}`;
    if (status) query += `${query ? '&' : '?'}status=${status}`;
    return apiFetch<Meeting[]>(`/meetings${query}`);
  },
  getMeetingDetails: (id: string) => apiFetch<Meeting>(`/meetings/${id}`),
  reprocessMeeting: (meetingId: string, projectId: string) => 
    apiFetch<Meeting>(`/meetings/${meetingId}/reprocess`, {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId }),
    }),
  updateMeetingReview: (meetingId: string, review: MeetingReviewUpdate) =>
    apiFetch<Meeting>(`/meetings/${meetingId}/review`, {
      method: 'POST',
      body: JSON.stringify(review),
    }),

  // Employees
  getEmployees: () => apiFetch<Employee[]>('/employees'),
  updateEmployeeRate: (id: string, hourlyRate: number) => 
    apiFetch<Employee>(`/employees/${id}/rate`, {
      method: 'PUT',
      body: JSON.stringify({ hourly_rate: hourlyRate }),
    }),

  // Analytics
  getDashboardSummary: () => apiFetch<DashboardSummary>('/analytics/dashboard'),
  getTrends: () => apiFetch<{ month: string; cost: number }[]>('/analytics/trends'),
  getUtilization: () => apiFetch<{ employee_id: string; name: string; department: string; designation: string; hours_in_meetings: number; efficiency_average: number }[]>('/analytics/utilization'),

  // Forecasts
  getForecastSummary: () => apiFetch<{ current_burn_rate_monthly: number; predicted_next_month_cost: number; budget_risk: string; details: Forecast[] }>('/forecast'),

  // Anomalies
  getAnomalies: () => apiFetch<Anomaly[]>('/anomalies'),

  // Insights
  getInsights: () => apiFetch<{ insights: string[]; applied: string[] }>('/insights'),
  applyInsight: (insightText: string) => apiFetch<{ status: string; message: string; applied_insights: string[] }>('/insights/apply', {
    method: 'POST',
    body: JSON.stringify({ insight_text: insightText })
  }),

  // User-scoped
  getMyTimeAllocation: () => apiFetch<TimeAllocation>('/users/me/time-allocation'),
  getMyEvents: () => apiFetch<Meeting[]>('/users/me/events'),

  // Chat (Nemotron)
  sendChatMessage: (message: string, history: { role: string; content: string }[]) =>
    apiFetch<{ reply: string }>('/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),
};
