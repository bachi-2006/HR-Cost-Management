# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# HR Cost Intelligence Engine

## AI-Powered Calendar-to-Cost Attribution & Workforce Intelligence Platform

**Version:** 2.0 (Final Hackathon Release)

---

## 1. Product Overview

The HR Cost Intelligence Engine is an AI-powered workforce analytics platform that automatically converts employee calendar activity into project-level cost intelligence.

The platform integrates with organizational calendars, attributes meetings to projects using AI, calculates workforce expenditure, identifies anomalies, forecasts future costs, and provides actionable recommendations to leadership.

The system eliminates the need for manual timesheets while delivering real-time visibility into workforce allocation and project spending.

---

## 2. Problem Statement

Organizations spend millions on employee salaries but lack visibility into how workforce effort translates into project expenditure.

Current challenges include:
* No project-level labor cost tracking
* Inaccurate manual timesheets
* Hidden resource allocation inefficiencies
* Budget overruns detected too late
* Excessive meeting costs remaining invisible

Although calendar data contains rich signals about employee activity, organizations rarely convert this information into actionable business intelligence.

---

## 3. Vision Statement

To become the intelligence layer between employee calendars and organizational budgeting by automatically revealing where workforce investment is spent and how it can be optimized.

---

## 4. Product Objectives

### Primary Objectives
* Automatically attribute meetings to projects
* Calculate workforce costs in real time
* Provide project-level cost visibility
* Detect inefficiencies and anomalies

### Secondary Objectives
* Forecast project spending
* Improve resource allocation decisions
* Reduce meeting-related cost leakage
* Support budget planning

---

## 5. Core Workflow

### Step 1: Calendar Connection
Administrator connects Google Calendar.
System imports:
* Meeting titles
* Descriptions
* Attendees
* Organizer
* Start and End Times
* Recurring Event Information

### Step 2: Meeting Processing
Imported meetings are normalized and stored.
**Example:**
* **Title:** AI Cost Engine Sprint Planning
* **Duration:** 60 Minutes
* **Attendees:** Rohith, Rahul, Priya

### Step 3: AI Project Attribution
Attribution Engine analyzes:
* Meeting Title
* Description
* Participants
* Historical Patterns
* Project Database

**Outputs:**
* **Project:** AI Cost Intelligence Engine
* **Confidence:** 96%
* **Reason:** Keywords and attendee history strongly match project context.

### Step 4: Cost Computation
System identifies attendee roles.
**Example:**
* **Developer:** ₹600/hr
* **Manager:** ₹1200/hr
* **Meeting Cost:** (Developer × 2 × 1 Hour) + (Manager × 1 × 1 Hour)
* **Total:** ₹2400

### Step 5: Cost Aggregation
Meeting costs are aggregated into:
* Project Cost
* Department Cost
* Employee Allocation
* Monthly Spend

### Step 6: Intelligence Layer
System generates:
* Budget Risk Alerts
* Meeting Optimization Suggestions
* Resource Allocation Insights
* Forecasting Predictions

### Step 7: Dashboard Visualization
Users access:
* Project Dashboard
* Department Dashboard
* Forecast Dashboard
* Anomaly Dashboard
* Executive Insights Panel

---

## 6. User Personas

### Finance Manager
**Goals:**
* Monitor project expenditure
* Detect budget overruns
* Forecast future spending

**Success Criteria:**
Accurate cost visibility without manual reporting.

### Project Manager
**Goals:**
* Track team effort
* Understand labor cost allocation
* Improve resource utilization

**Success Criteria:**
Real-time visibility into project spending.

### HR Operations
**Goals:**
* Understand workforce allocation
* Improve organizational efficiency

**Success Criteria:**
Centralized view of employee activity.

---

## 7. Functional Requirements

### FR-1 Calendar Integration
**Priority:** Critical
**Capabilities:**
* Google Calendar OAuth
* Calendar Sync
* Event Import
* Incremental Updates

**Acceptance Criteria:** 100 meetings imported successfully.

### FR-2 AI Project Attribution
**Priority:** Critical
**Capabilities:**
* Meeting Classification
* Confidence Scoring
* Attribution Reasoning

**Acceptance Criteria:** ≥85% attribution accuracy.

### FR-3 Employee Cost Mapping
**Priority:** Critical
**Capabilities:**
* Role Management
* Hourly Cost Assignment

**Acceptance Criteria:** Admin can configure all rates.

### FR-4 Cost Engine
**Priority:** Critical
**Capabilities:**
* Meeting Cost Calculation
* Project Cost Aggregation
* Department Cost Aggregation

**Acceptance Criteria:** Cost calculations remain accurate within 99%.

### FR-5 Dashboard
**Priority:** Critical
**Views:**
* **Project View:** Displays Total Cost, Budget Utilization, Hours Logged, Attribution Accuracy
* **Department View:** Displays Department Cost, Meeting Distribution
* **Trend View:** Displays Daily Cost, Weekly Cost, Monthly Cost

**Acceptance Criteria:** Dashboard loads under 2 seconds.

### FR-6 Anomaly Detection
**Priority:** High
**Detect:**
* **Cost Overruns:** Current Cost > Budget
* **Unknown Meetings:** Confidence < 60%
* **Excessive Meeting Cost:** Cost exceeds configured threshold
* **Resource Imbalance:** Employee spends disproportionate time on low-priority projects

**Acceptance Criteria:** System automatically flags anomalies.

### FR-7 Forecasting Engine
**Priority:** High
**Capabilities:**
* Monthly Cost Prediction
* Budget Exhaustion Forecast
* Burn Rate Analysis

**Outputs:** Projected Cost, Risk Level, Forecast Confidence
**Acceptance Criteria:** Forecast generated from historical data.

### FR-8 AI Cost Insights Copilot
**Priority:** High
**Capabilities:** Generate executive insights.
**Examples:**
* "Project Alpha is projected to exceed budget within 12 days."
* "Weekly recurring meetings contribute ₹38,000 monthly."
* "Managers account for 41% of total meeting expenditure."

**Acceptance Criteria:** Minimum 3 AI-generated insights per project.

### FR-9 Meeting Efficiency Score
**Priority:** Medium
**Formula considers:**
* Meeting Duration
* Attendee Count
* Cost
* Recurrence Frequency

**Output:** Efficiency Score (0–100)
**Examples:**
* 92 = Highly Efficient
* 45 = Needs Optimization

**Acceptance Criteria:** Score generated for all meetings.

---

## 8. Non-Functional Requirements

### Performance
* **Dashboard:** < 2 seconds
* **Attribution:** < 3 seconds
* **Forecast:** < 5 seconds

### Security
* OAuth Authentication
* Role-Based Access Control
* Encrypted Secrets
* Salary Privacy Controls

### Reliability
* 99% successful meeting processing.

---

## 9. Demo Dataset

* **Employees:** 20
* **Projects:** 10
* **Meetings:** 45 (25 High Confidence, 15 Medium Confidence, 5 Ambiguous)
* **Ambiguous Meetings (Needs Human Review):** 5
* **Budget Overruns Detected:** 3
* **AI Insights Generated:** 10
* **Historical Cost Data:** 6 Months

---

## 10. Success Metrics

* **Project Attribution Accuracy:** 88.9% (40/45 correct)
* **Dashboard Response Time:** < 2 seconds
* **Meeting Processing Success:** ≥ 99%
* **Forecast Accuracy:** ≥ 80%
* **Meeting Coverage:** ≥ 95%

---

## 11. MVP Scope

**Included:**
* **Calendar Integration:** Simulated calendar connection flow with incremental updates from a pre-defined set of 45 meetings.
* **AI Attribution:** Pre-calculated classification, confidence scores, and reasoning explanations matching NVIDIA Nemotron behavior, served dynamically from our mock intelligence dataset.
* **Cost Engine:** Real-time computation of meeting, project, and department expenditures based on actual hourly role rates.
* **Cost Dashboard:** Full executive UI tracking real-time costs, budget utilization, and historical trend analysis.
* **Anomaly Detection:** Flagging of 3 budget overruns, 5 unknown/low-confidence meetings, and department anomalies.
* **Forecasting:** Linear regression predictions for project spend, burn rates, and budget exhaustion risks.
* **AI Insights Copilot:** 10 actionable recommendations and cost optimization insights.
* **Meeting Efficiency Scoring:** Automatic efficiency score (0-100) calculated for all 45 meetings based on duration and attendee cost.
* **Database & Auth:** High-fidelity in-memory JSON database served via FastAPI, with a mockup of the Google OAuth user session flow.

**Excluded:**
* Native Google Calendar API Authentication keys
* Production-hosted NVIDIA Nemotron API endpoint calls (fully simulated locally)
* Live PostgreSQL Server hosting (fully backed by dynamic JSON persistence)
* Payroll Integration
* ERP Integration
* SAP Integration
* Multi-Tenant Architecture

---

## 12. Future Roadmap

**Phase 2:**
* Outlook Integration
* Slack Notifications
* Jira Integration

**Phase 3:**
* Autonomous Workforce Optimization Agent
* AI Budget Planning Assistant
* Enterprise Multi-Organization Support

---

## 13. Expected Business Impact

* 90% reduction in manual effort tracking
* Real-time project cost visibility
* Faster budget decision-making
* Improved workforce utilization
* Reduced meeting cost waste
* Proactive cost management
