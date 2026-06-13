# TECHNICAL REQUIREMENTS DOCUMENT (TRD)

# HR Cost Intelligence Engine

## AI-Powered Calendar-to-Cost Attribution & Workforce Intelligence Platform

**Version:** 2.0

**Technology Stack:** React + FastAPI + PostgreSQL + NVIDIA Nemotron 3 Ultra

---

## 1. Technical Overview

The HR Cost Intelligence Engine is a full-stack web application that automatically transforms employee calendar activities into project-level workforce cost intelligence.

The platform consists of:
1. React Frontend
2. FastAPI Backend
3. PostgreSQL Database
4. AI Attribution Service
5. Analytics Engine
6. Forecasting Engine
7. Google Calendar Integration

---

## 2. System Architecture

### High-Level Flow
User
↓
React Frontend
↓
FastAPI Backend
↓
Business Logic Layer
↓
AI Attribution Layer (Nemotron)
↓
PostgreSQL Database
↓
Analytics & Forecast Engine
↓
Dashboard Visualization

---

## 3. Technology Stack

### Frontend
* **Framework:** React 19
* **Language:** TypeScript
* **Build Tool:** Vite
* **Styling:** Tailwind CSS
* **Component Library:** shadcn/ui
* **Charts:** Recharts
* **State Management:** TanStack Query
* **Routing:** React Router
* **Authentication:** Google OAuth

### Backend
* **Framework:** FastAPI
* **Language:** Python 3.12
* **ORM:** SQLAlchemy
* **Validation:** Pydantic
* **Background Tasks:** APScheduler

### Database
* **Primary Database:** PostgreSQL
* **Hosting:** Supabase

### AI Layer
* **Primary Model:** NVIDIA Nemotron 3 Ultra
* **Fallback:** Gemini 2.5 Flash
* **Tasks:** Project Attribution, Confidence Scoring, AI Insights, Cost Recommendations

### Infrastructure
* **Frontend:** Vercel
* **Backend:** Railway
* **Database:** Supabase
* **File Storage:** Supabase Storage
* **Monitoring:** Sentry

---

## 4. Frontend Architecture

### Pages

#### Authentication (`/login`)
**Features:**
* Google OAuth Login
* Session Creation

#### Dashboard (`/dashboard`)
**Features:**
* Executive Summary
* Cost Overview
* Recent Insights

**Widgets:**
* Total Cost
* Total Projects
* Budget Alerts
* Meeting Statistics

#### Projects (`/projects`)
**Features:**
* Project Listing
* Cost Breakdown
* Budget Tracking

#### Project Details (`/projects/:id`)
**Features:**
* Meeting Timeline
* Cost Trends
* AI Insights
* Forecasting

#### Meetings (`/meetings`)
**Features:**
* Meeting List
* Attribution Details
* Cost Calculation

#### Analytics (`/analytics`)
**Features:**
* Department Analysis
* Workforce Utilization
* Trend Reports

#### Anomalies (`/anomalies`)
**Features:**
* Budget Overruns
* Unknown Meetings
* Resource Imbalance

#### Admin (`/admin`)
**Features:**
* Employee Management
* Hourly Rate Configuration
* Project Management

---

## 5. Component Architecture

### Shared Components
* Navbar
* Sidebar
* ProtectedRoute
* LoadingScreen
* ErrorBoundary

### Dashboard Components
* CostOverviewCard
* BudgetUtilizationChart
* ProjectSpendChart
* ForecastCard
* AIInsightsPanel
* MeetingEfficiencyWidget
* AnomalyWidget

### Meeting Components
* MeetingTable
* MeetingDetailsModal
* AttributionCard
* ConfidenceBadge
* CostBreakdownCard

### Analytics Components
* DepartmentCostChart
* MonthlyTrendChart
* ResourceAllocationChart
* ForecastVisualization

---

## 6. Backend Architecture

### Layer 1: API Layer
**Responsibilities:**
* Request Handling
* Authentication
* Validation

### Layer 2: Business Logic Layer
**Responsibilities:**
* Cost Computation
* Attribution Logic
* Forecasting

### Layer 3: AI Services Layer
**Responsibilities:**
* Project Attribution
* Confidence Scoring
* Recommendations

### Layer 4: Persistence Layer
**Responsibilities:**
* Database Operations
* Data Aggregation

---

## 7. Core Modules

### Module A: Calendar Sync Engine
**Responsibilities:**
* Connect Google Calendar
* Fetch Events
* Normalize Data

**Frequency:** Manual Sync, Scheduled Sync
**Input:** Meeting Event
**Output:** Normalized Meeting Record

### Module B: Project Attribution Engine
**Input:** Meeting Title, Description, Attendees, Known Projects, Historical Context

**Processing Pipeline:**
1. Keyword Matching
2. Participant Matching
3. Historical Similarity Search
4. Nemotron Attribution
5. Confidence Generation

**Output:** Project Name, Confidence Score, Explanation

### Module C: Cost Calculation Engine
**Formula:** Meeting Cost = Sum (Employee Hourly Rate × Duration)
**Outputs:** Meeting Cost, Project Cost, Department Cost, Monthly Cost

### Module D: Forecasting Engine
**Purpose:** Predict future project expenditure.
**Inputs:** Historical Costs, Meeting Trends, Current Burn Rate
**Model:** Linear Regression
**Outputs:** Projected Cost, Budget Risk, Forecast Confidence

### Module E: Anomaly Detection Engine
**Detect:** Budget Overrun, Meeting Explosion, Resource Imbalance, Unknown Attribution, High-Cost Meetings
**Severity Levels:** Low, Medium, High, Critical

### Module F: AI Insights Copilot
**Purpose:** Generate executive recommendations.
**Example Outputs:**
* Project Alpha may exceed budget within 14 days.
* Weekly review meetings account for ₹42,000 monthly.
* Reducing recurring meetings by 25% could save ₹18,000 monthly.

---

## 8. Database Design

* **users:** id, name, email, role, created_at
* **employees:** id, name, designation, department, hourly_rate
* **projects:** id, name, budget, status, department, created_at
* **meetings:** id, calendar_event_id, title, description, start_time, end_time, duration, organizer, created_at
* **meeting_attendees:** id, meeting_id, employee_id
* **attributions:** id, meeting_id, project_id, confidence_score, explanation
* **costs:** id, meeting_id, cost, department_cost, project_cost
* **forecasts:** id, project_id, predicted_cost, confidence, generated_at
* **anomalies:** id, project_id, meeting_id, severity, type, description, created_at

---

## 9. API Design

### Authentication
* `POST /auth/google`
* `GET /auth/me`
* `POST /auth/logout`

### Calendar
* `POST /calendar/connect`
* `POST /calendar/sync`
* `GET /calendar/status`

### Projects
* `GET /projects`
* `GET /projects/:id`
* `POST /projects`
* `PUT /projects/:id`
* `DELETE /projects/:id`

### Meetings
* `GET /meetings`
* `GET /meetings/:id`
* `POST /meetings/reprocess`

### Analytics
* `GET /analytics/dashboard`
* `GET /analytics/trends`
* `GET /analytics/utilization`

### Forecast
* `GET /forecast`
* `GET /forecast/:projectId`

### Anomalies
* `GET /anomalies`

### Insights
* `GET /insights`

---

## 10. Security Requirements

* **Authentication:** Google OAuth 2.0
* **Authorization:** Role-Based Access Control (Admin, Manager, Viewer)
* **Privacy:** Individual salaries hidden from dashboard users. Only hourly-rate mappings visible to admins.
* **Secrets:** Environment Variables, Encrypted Storage

---

## 11. Mock Dataset Specification

* **Employees:** 20 Records
* **Projects:** 10 Records
* **Meetings:** 45 Records
* **Ambiguous Meetings:** 5 Records
* **Historical Cost Data:** 6 Months
* **Ground Truth Attribution Labels:** 45 Records

---

## 12. Performance Requirements

* **Dashboard Load:** < 2 seconds
* **Calendar Sync:** 100 meetings < 5 seconds
* **Project Attribution:** < 3 seconds
* **Forecast Generation:** < 5 seconds
* **API Response Time:** < 500ms

---

## 13. Demo Scenario

1. Admin logs in.
2. Connects Google Calendar.
3. System imports meetings.
4. AI attributes meetings.
5. Costs are calculated automatically.
6. Dashboard displays: Project Costs, Department Costs, Forecasts, Anomalies.
7. AI Copilot generates insights.
8. Judges view optimization recommendations and budget risk predictions.

---

## 14. Hackathon Deliverables

* Working React Application
* FastAPI Backend
* Google Calendar Integration
* AI Attribution Engine
* Cost Dashboard
* Forecasting Module
* Anomaly Detection Module
* AI Insights Copilot
* Mock Enterprise Dataset
* README
* Architecture Diagram
* Demo Presentation
* Deployment URL
