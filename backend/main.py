from fastapi import FastAPI, HTTPException, status, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
from data_loader import db

app = FastAPI(
    title="HR Cost Intelligence Engine API",
    description="Backend API for workforce cost attribution & analytics",
    version="2.0"
)

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Types & Schemas ---
class UserRateUpdate(BaseModel):
    hourly_rate: float

class ProjectCreate(BaseModel):
    name: str
    budget: float
    department: str

class ProjectBudgetUpdate(BaseModel):
    budget: float

class AttributionCorrection(BaseModel):
    project_id: str

class MeetingReviewUpdate(BaseModel):
    status: str
    note: Optional[str] = None

class GoogleAuthRequest(BaseModel):
    access_token: str

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []

ADMIN_EMAILS = {"rohith.sharma@company.com", "anand.mahindra@company.com"}

def resolve_user_from_profile(email: str, name: str, avatar_url: str):
    employees = db.get_employees()
    emp = next((e for e in employees if e["email"].lower() == email.lower()), None)
    role = "Admin" if email.lower() in ADMIN_EMAILS else "User"
    return {
        "id": emp["id"] if emp else "U001",
        "employee_id": emp["id"] if emp else None,
        "name": name or (emp["name"] if emp else "User"),
        "email": email,
        "role": role,
        "department": emp["department"] if emp else None,
        "designation": emp["designation"] if emp else None,
        "avatar_url": avatar_url,
    }

def get_current_employee_id():
    return current_user.get("employee_id")

def get_user_meetings(employee_id: str):
    if not employee_id:
        return []
    return [
        m for m in db.get_meetings()
        if employee_id in m.get("attendees", []) or m.get("organizer") == employee_id
    ]

# Mock Auth state
current_user = resolve_user_from_profile(
    "rohith.sharma@company.com",
    "Rohith Sharma",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=rohith",
)
is_logged_in = True
calendar_connected = True
sync_status = "Synced"
last_sync_time = "2026-06-13T12:00:00Z"

def require_admin():
    if current_user.get("role") != "Admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")

def redact_employee_rate(employee):
    redacted = employee.copy()
    redacted.pop("hourly_rate", None)
    redacted["rate_visible"] = False
    return redacted

# --- Authentication routes ---
@app.post("/auth/google")
def auth_google(req: GoogleAuthRequest):
    global is_logged_in, current_user, calendar_connected
    import requests
    try:
        res = requests.get(f"https://www.googleapis.com/oauth2/v3/userinfo?access_token={req.access_token}")
        if res.status_code != 200:
            raise HTTPException(status_code=400, detail="Invalid Google access token")
        user_info = res.json()
        
        current_user = resolve_user_from_profile(
            user_info.get("email", "rohith.sharma@company.com"),
            user_info.get("name", "Rohith Sharma"),
            user_info.get("picture", "https://api.dicebear.com/7.x/adventurer/svg?seed=rohith"),
        )
        is_logged_in = True
        calendar_connected = True
        return {"status": "success", "message": "User authenticated via Google OAuth", "user": current_user}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/auth/me")
def auth_me():
    if not is_logged_in:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    return current_user

@app.post("/auth/logout")
def auth_logout():
    global is_logged_in, calendar_connected
    is_logged_in = False
    calendar_connected = False
    return {"status": "success", "message": "Logged out successfully"}

# --- Calendar routes ---
@app.post("/calendar/connect")
def calendar_connect():
    global calendar_connected
    calendar_connected = True
    return {"status": "success", "message": "Google Calendar connected successfully"}

@app.post("/calendar/sync")
def calendar_sync(authorization: Optional[str] = Header(None)):
    import time
    import os
    import requests
    from icalendar import Calendar, Event
    from datetime import datetime, timezone
    from ai_service import attribute_meeting_with_ai
    
    start_time = time.time()
    
    global sync_status, last_sync_time
    sync_status = "Processing..."
    last_sync_time = datetime.now().isoformat()
    
    # Snapshot before processing
    before_projects = {p["id"]: {"cost": p["current_cost"], "name": p["name"]} for p in db.get_projects()}
    
    meetings = db.get_meetings()
    projects = db.get_projects()
    employees = db.get_employees()
    emp_rates = {e['id']: e['hourly_rate'] for e in employees}
    
    # Snapshot BEFORE attributions
    before_meetings = {m['id']: {'project_id': m['ai_attribution']['project_id'], 'project_name': m['ai_attribution']['project_name']} for m in meetings}
    
    meeting_changes = []
    new_meetings_count = 0
    
    # Helper functions
    def calculate_efficiency_score(duration_hours, attendee_count, cost):
        score = 100
        if duration_hours > 1.5:
            score -= 20
        elif duration_hours > 1.0:
            score -= 10
        if attendee_count > 5:
            score -= 15
        elif attendee_count > 3:
            score -= 5
        if cost > 5000:
            score -= 20
        elif cost > 2500:
            score -= 10
        return max(30, min(100, score))
        
    def assign_attendees_for_project(project_id):
        proj = db.get_project(project_id)
        dept = proj['department'] if proj else 'Engineering'
        dept_emps = [e for e in employees if e['department'].lower() == dept.lower()]
        if not dept_emps:
            dept_emps = employees[:3]
        attendees = [e['id'] for e in dept_emps[:4]]
        if not attendees:
            attendees = ['EMP001']
        organizer = attendees[0]
        return organizer, attendees

    def review_status_for(confidence_score):
        return 'Needs Review' if confidence_score < 60 else 'Correct'

    def normalize_google_event(event):
        start_payload = event.get("start", {})
        end_payload = event.get("end", {})
        start_value = start_payload.get("dateTime") or start_payload.get("date")
        end_value = end_payload.get("dateTime") or end_payload.get("date")

        if not start_value:
            return None

        start_dt = datetime.fromisoformat(start_value.replace("Z", "+00:00"))
        if end_value:
            end_dt = datetime.fromisoformat(end_value.replace("Z", "+00:00"))
        else:
            end_dt = start_dt + timedelta(hours=1)

        if start_payload.get("date") and not start_payload.get("dateTime"):
            start_dt = start_dt.replace(hour=9, minute=0, second=0)
            end_dt = start_dt + timedelta(hours=1)

        start_str = start_dt.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        end_str = end_dt.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')

        return {
            "calendar_event_id": event.get("id") or event.get("iCalUID") or f"google_{int(time.time())}",
            "title": event.get("summary", "Untitled Calendar Event"),
            "description": event.get("description", ""),
            "start_time": start_str,
            "end_time": end_str,
        }

    def upsert_calendar_event(normalized_event, source_label):
        nonlocal new_meetings_count
        title = normalized_event["title"]
        clean_desc = normalized_event.get("description", "").split("[CostIntel AI Cost Attribution]")[0].strip()
        start_str = normalized_event["start_time"]
        end_str = normalized_event["end_time"]
        event_id = normalized_event["calendar_event_id"]

        dt_start_parsed = datetime.fromisoformat(start_str.replace("Z", "+00:00"))
        dt_end_parsed = datetime.fromisoformat(end_str.replace("Z", "+00:00"))
        duration_hours = max(0.25, (dt_end_parsed - dt_start_parsed).total_seconds() / 3600.0)

        matched_m = None
        for m in meetings:
            if m.get("calendar_event_id") == event_id or (m["title"] == title and m["start_time"] == start_str):
                matched_m = m
                break

        if matched_m:
            matched_m["calendar_event_id"] = event_id
            matched_m["end_time"] = end_str
            matched_m["duration_hours"] = duration_hours
            matched_m["description"] = clean_desc
            matched_m["cost"] = sum(emp_rates.get(a, 0) * duration_hours for a in matched_m["attendees"])
            matched_m["efficiency_score"] = calculate_efficiency_score(duration_hours, len(matched_m["attendees"]), matched_m["cost"])
            return

        next_num = max([int(m["id"][1:]) for m in meetings if m["id"].startswith("M")] or [0]) + 1
        new_id = f"M{next_num:03}"
        attr_res = attribute_meeting_with_ai({"title": title, "description": clean_desc, "attendees": []}, projects)
        pid = attr_res.get("project_id", projects[0]["id"] if projects else "P01")
        proj_obj = db.get_project(pid)
        pname = proj_obj["name"] if proj_obj else attr_res.get("project_name", "Unknown")
        organizer, attendees = assign_attendees_for_project(pid)
        cost = sum(emp_rates.get(a, 0) * duration_hours for a in attendees)
        confidence_score = attr_res.get("confidence_score", 85)
        review_status = review_status_for(confidence_score)

        meetings.append({
            "id": new_id,
            "calendar_event_id": event_id,
            "title": title,
            "description": clean_desc,
            "start_time": start_str,
            "end_time": end_str,
            "duration_hours": duration_hours,
            "organizer": organizer,
            "attendees": attendees,
            "cost": cost,
            "efficiency_score": calculate_efficiency_score(duration_hours, len(attendees), cost),
            "ai_attribution": {
                "project_id": pid,
                "project_name": pname,
                "confidence_score": confidence_score,
                "confidence_category": attr_res.get("confidence_category", "High"),
                "is_correct": review_status == 'Correct',
                "status": review_status,
                "reasoning": attr_res.get("reasoning", "AI attributed this meeting using calendar context."),
                "signal_summary": attr_res.get("signal_summary", [])
            },
            "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        })
        new_meetings_count += 1
        meeting_changes.append({
            "meeting_id": new_id,
            "title": title,
            "old_project": f"None (New {source_label} Event)",
            "new_project": pname
        })

    google_events_count = 0
    token = authorization.replace("Bearer ", "").strip() if authorization else None
    if token:
        try:
            now = datetime.now(timezone.utc)
            params = {
                "timeMin": (now - timedelta(days=30)).isoformat().replace("+00:00", "Z"),
                "timeMax": (now + timedelta(days=90)).isoformat().replace("+00:00", "Z"),
                "singleEvents": "true",
                "orderBy": "startTime",
                "maxResults": 250,
            }
            response = requests.get(
                "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}"},
                params=params,
                timeout=15,
            )
            response.raise_for_status()
            for event in response.json().get("items", []):
                if event.get("status") == "cancelled":
                    continue
                normalized = normalize_google_event(event)
                if normalized:
                    upsert_calendar_event(normalized, "Google Calendar")
                    google_events_count += 1
        except Exception as ex:
            print(f"Google Calendar sync unavailable, falling back to demo ICS: {ex}")

    # 1. Bi-directional Calendar Import: Read sync_events_2026.ics from root folder
    ics_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "sync_events_2026.ics")
    if google_events_count == 0 and os.path.exists(ics_path):
        try:
            with open(ics_path, 'rb') as f:
                content = f.read().replace(b'\r\r\n', b'\r\n')
                cal_data = Calendar.from_ical(content)
                
            for component in cal_data.walk():
                if component.name == "VEVENT":
                    title = str(component.get('summary', ''))
                    raw_description = str(component.get('description', ''))
                    dtstart = component.get('dtstart').dt
                    dtend = component.get('dtend').dt
                    
                    # Convert to UTC ISO string format
                    if isinstance(dtstart, datetime):
                        start_str = dtstart.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ') if dtstart.tzinfo else dtstart.strftime('%Y-%m-%dT%H:%M:%SZ')
                    else:
                        start_str = dtstart.isoformat() + "T09:00:00Z"
                        
                    if isinstance(dtend, datetime):
                        end_str = dtend.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ') if dtend.tzinfo else dtend.strftime('%Y-%m-%dT%H:%M:%SZ')
                    else:
                        end_str = dtend.isoformat() + "T10:00:00Z"
                        
                    upsert_calendar_event({
                        "calendar_event_id": f"ics_{title}_{start_str}",
                        "title": title,
                        "description": raw_description,
                        "start_time": start_str,
                        "end_time": end_str,
                    }, "ICS")
        except Exception as ex:
            print(f"Error during ICS bi-directional sync: {ex}")

    # Reinforce low-confidence items only when they have not already been surfaced for review.
    for m in meetings:
        if m['ai_attribution']['confidence_score'] < 60 and m['ai_attribution'].get('status') != 'Needs Review':
            result = attribute_meeting_with_ai(m, projects)
            if result:
                pid = result.get('project_id', projects[0]['id'])
                db_proj = db.get_project(pid)
                pname = db_proj['name'] if db_proj else result.get('project_name', projects[0]['name'])
                confidence_score = result.get('confidence_score', 85)
                
                m['ai_attribution']['project_id'] = pid
                m['ai_attribution']['project_name'] = pname
                m['ai_attribution']['confidence_score'] = confidence_score
                m['ai_attribution']['confidence_category'] = result.get('confidence_category', 'High')
                m['ai_attribution']['is_correct'] = confidence_score >= 60
                m['ai_attribution']['status'] = review_status_for(confidence_score)
                m['ai_attribution']['reasoning'] = result.get('reasoning', 'AI re-attributed this meeting using the latest calendar context.')
                m['ai_attribution']['signal_summary'] = result.get('signal_summary', [])
                if m['ai_attribution']['status'] == 'Needs Review':
                    m['ai_attribution']['review_note'] = 'Automatically flagged during sync because confidence fell below the review threshold.'

    db.recalculate_meeting_costs()
    db.recalculate_anomalies()
    db.save_data()
    
    # Snapshot AFTER
    after_projects = {p['id']: p['current_cost'] for p in db.get_projects()}
    
    # Track changed project attributions
    for m in meetings:
        if any(x['meeting_id'] == m['id'] for x in meeting_changes):
            continue
        old_proj = before_meetings.get(m['id'])
        if old_proj and old_proj['project_id'] != m['ai_attribution']['project_id']:
            meeting_changes.append({
                "meeting_id": m['id'],
                "title": m['title'],
                "old_project": old_proj['project_name'],
                "new_project": m['ai_attribution']['project_name']
            })
            
    project_changes = []
    for pid, before_data in before_projects.items():
        after_cost = after_projects.get(pid, 0)
        p_obj = db.get_project(pid)
        if p_obj:
            p_obj["previous_cost"] = before_data['cost']
        
        if before_data['cost'] != after_cost:
            project_changes.append({
                "project_id": pid,
                "project_name": before_data['name'],
                "before_cost": before_data['cost'],
                "after_cost": after_cost
            })

    db.save_data()
            
    # Generate updated .ics data
    cal = Calendar()
    cal.add('prodid', '-//AI Workforce Sync//mxm.dk//')
    cal.add('version', '2.0')
    
    for m in meetings:
        event = Event()
        event.add('summary', m.get('title', 'Meeting'))
        start_dt = datetime.fromisoformat(m['start_time'].replace("Z", "+00:00"))
        end_dt = datetime.fromisoformat(m['end_time'].replace("Z", "+00:00"))
        event.add('dtstart', start_dt)
        event.add('dtend', end_dt)
        
        desc = m.get('description', '')
        desc += f"\n\n[CostIntel AI Cost Attribution]\nCalculated Cost: ₹{m.get('cost', 0):,}\nEfficiency Score: {m.get('efficiency_score', 0)}/100"
        event.add('description', desc)
        
        cal.add_component(event)

    ics_bytes = cal.to_ical()
    with open(ics_path, "wb") as f:
        f.write(ics_bytes)
    
    ics_string = ics_bytes.decode("utf-8")
    
    processing_time_ms = int((time.time() - start_time) * 1000)
    sync_status = "Synced"

    return {
        "status": "success", 
        "message": f"Sync complete. Synced {len(meetings)} meetings. Imported {new_meetings_count} new meetings from calendar.",
        "meetings_processed": len(meetings),
        "google_events_synced": google_events_count or len(meetings),
        "sync_source": "Google Calendar" if google_events_count else "Demo ICS fallback",
        "last_sync": last_sync_time,
        "changes": {
            "projects": project_changes,
            "meetings": meeting_changes
        },
        "ics_data": ics_string,
        "processing_time_ms": processing_time_ms
    }

@app.get("/calendar/status")
def calendar_status():
    return {
        "connected": calendar_connected,
        "sync_status": sync_status,
        "last_sync": last_sync_time
    }

# --- Projects routes ---
@app.get("/projects")
def get_projects(department: Optional[str] = None):
    projects = db.get_projects()
    if department:
        projects = [p for p in projects if p['department'].lower() == department.lower()]
    return projects

@app.get("/projects/{project_id}")
def get_project(project_id: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Get meetings associated with this project
    meetings = [m for m in db.get_meetings() if m['ai_attribution']['project_id'] == project_id]
    
    # Calculate attribution accuracy for this project
    correct = sum(1 for m in meetings if m['ai_attribution']['is_correct'])
    total = len(meetings)
    accuracy = (correct / total * 100) if total > 0 else 100.0
    
    # Get forecast for this project
    forecast = next((f for f in db.get_forecasts() if f['project_id'] == project_id), None)
    
    # Get trends for this project
    trends = [t for t in db.get_historical_costs() if t['project_id'] == project_id]
    
    return {
        "project": proj,
        "meetings": meetings,
        "stats": {
            "total_meetings": total,
            "correct_attributions": correct,
            "accuracy": round(accuracy, 2)
        },
        "forecast": forecast,
        "historical_trends": trends
    }

@app.get("/projects/{project_id}/insights")
def get_project_insights(project_id: str):
    proj = db.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Return cached insights if they already exist
    if 'insights' in proj and proj['insights']:
        return {"insights": proj['insights']}
        
    # Get meetings associated with this project
    meetings = [m for m in db.get_meetings() if m['ai_attribution']['project_id'] == project_id]
    
    from ai_service import generate_project_insights
    insights = generate_project_insights(proj, meetings)
    proj['insights'] = insights
    db.save_data()
    return {"insights": insights}

@app.post("/projects")
def create_project(proj: ProjectCreate):
    new_proj = db.create_project(proj.dict())
    return new_proj

@app.put("/projects/{project_id}")
def update_project(project_id: str, proj: ProjectBudgetUpdate):
    updated = db.update_project_budget(project_id, proj.budget)
    if not updated:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Automatically regenerate and cache insights based on the new budget structure
    meetings = [m for m in db.get_meetings() if m['ai_attribution']['project_id'] == project_id]
    from ai_service import generate_project_insights
    new_insights = generate_project_insights(updated, meetings)
    updated['insights'] = new_insights
    db.save_data()
    
    return updated

# --- Meetings routes ---
@app.get("/meetings")
def get_meetings(confidence_category: Optional[str] = None, status: Optional[str] = None):
    meetings = db.get_meetings()
    if confidence_category:
        meetings = [m for m in meetings if m['ai_attribution']['confidence_category'].lower() == confidence_category.lower()]
    if status:
        meetings = [m for m in meetings if m['ai_attribution']['status'].lower() == status.lower()]
    return meetings

@app.get("/meetings/{meeting_id}")
def get_meeting(meeting_id: str):
    m = db.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Populate actual employee details
    attendees_details = []
    for a_id in m['attendees']:
        emp = db.get_employee(a_id)
        if emp:
            attendees_details.append(emp if current_user.get("role") == "Admin" else redact_employee_rate(emp))
            
    # Include details in response
    m_copy = m.copy()
    m_copy['attendees_details'] = attendees_details
    return m_copy

@app.post("/meetings/{meeting_id}/reprocess")
def reprocess_meeting(meeting_id: str, correction: AttributionCorrection):
    m = db.update_meeting_attribution(meeting_id, correction.project_id)
    if not m:
        raise HTTPException(status_code=404, detail="Meeting or Project not found")
    return m

@app.post("/meetings/{meeting_id}/review")
def update_meeting_review(meeting_id: str, review: MeetingReviewUpdate):
    updated = db.update_meeting_review(meeting_id, review.status, review.note)
    if not updated:
        raise HTTPException(status_code=404, detail="Meeting not found or invalid review status")
    return updated

# --- Employees routes (Admin functionality) ---
@app.get("/employees")
def get_employees():
    require_admin()
    return db.get_employees()

@app.put("/employees/{emp_id}/rate")
def update_employee_rate(emp_id: str, update: UserRateUpdate):
    require_admin()
    emp = db.update_employee_rate(emp_id, update.hourly_rate)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp

# --- Analytics routes ---
@app.get("/analytics/dashboard")
def get_dashboard_summary():
    metrics = db.get_metrics()
    projects = db.get_projects()
    meetings = db.get_meetings()
    
    # Calculate totals
    total_cost = metrics['total_cost']
    accuracy = metrics['attribution_accuracy']
    flagged = metrics['ambiguous_meetings_flagged']
    overruns = metrics['budget_overruns']
    
    # Get top projects by spend
    top_projects = sorted(projects, key=lambda x: x['current_cost'], reverse=True)[:5]
    
    # Calculate department-wise cost
    dept_costs = {}
    for m in meetings:
        proj = db.get_project(m['ai_attribution']['project_id'])
        if proj:
            dept = proj['department']
            dept_costs[dept] = dept_costs.get(dept, 0) + m['cost']
            
    dept_breakdown = [{"department": dept, "cost": cost} for dept, cost in dept_costs.items()]
    
    return {
        "metrics": {
            "total_cost": total_cost,
            "attribution_accuracy": accuracy,
            "ambiguous_meetings_flagged": flagged,
            "budget_overruns": overruns,
            "total_projects": len(projects),
            "total_meetings": len(meetings)
        },
        "top_projects": top_projects,
        "department_costs": dept_breakdown
    }

@app.get("/analytics/trends")
def get_analytics_trends():
    trends = db.get_historical_costs()
    # Group trends by month
    month_data = {}
    for t in trends:
        m = t['month']
        month_data[m] = month_data.get(m, 0) + t['cost']
    
    # Format for chart
    return [{"month": m, "cost": cost} for m, cost in month_data.items()]

@app.get("/analytics/utilization")
def get_analytics_utilization():
    employees = db.get_employees()
    meetings = db.get_meetings()
    
    # Calculate total hours spent by employee in meetings
    emp_hours = {e['id']: 0 for e in employees}
    for m in meetings:
        for a_id in m['attendees']:
            if a_id in emp_hours:
                emp_hours[a_id] += m['duration_hours']
                
    utilization = []
    for e in employees:
        # Assuming a baseline of 40 standard meeting/project hours over the measured timeframe
        # Let's say 40 hours is "100% meeting capacity"
        utilization.append({
            "employee_id": e['id'],
            "name": e['name'],
            "department": e['department'],
            "designation": e['designation'],
            "hours_in_meetings": emp_hours[e['id']],
            "efficiency_average": round(sum(m['efficiency_score'] for m in meetings if e['id'] in m['attendees']) / max(1, sum(1 for m in meetings if e['id'] in m['attendees'])))
        })
    return utilization

# --- Forecast routes ---
@app.get("/forecast")
def get_forecast_summary():
    # Sum projected costs
    forecasts = db.get_forecasts()
    total_projected = sum(f['predicted_cost'] for f in forecasts)
    current_burn = sum(f['burn_rate_monthly'] for f in forecasts)
    
    # Risk counters
    high_risk = sum(1 for f in forecasts if f['risk_level'] == 'High')
    medium_risk = sum(1 for f in forecasts if f['risk_level'] == 'Medium')
    
    return {
        "current_burn_rate_monthly": current_burn,
        "predicted_next_month_cost": total_projected / 6, # average next month predicted
        "budget_risk": "High" if high_risk > 0 else "Medium" if medium_risk > 0 else "Low",
        "details": forecasts
    }

@app.get("/forecast/{project_id}")
def get_project_forecast(project_id: str):
    f = next((forecast for forecast in db.get_forecasts() if forecast['project_id'] == project_id), None)
    if not f:
        raise HTTPException(status_code=404, detail="Forecast not found for this project")
    return f

# --- Anomalies routes ---
@app.get("/anomalies")
def get_anomalies():
    return db.get_anomalies()

class ApplyInsightRequest(BaseModel):
    insight_text: str

@app.post("/insights/apply")
def apply_insight(req: ApplyInsightRequest):
    text = req.insight_text.lower()
    applied_action = "Recommendation implemented successfully."
    
    if "duration" in text or "shortening" in text or "reducing" in text:
        # Reduce meeting durations in the DB by 15 minutes (0.25h)
        for m in db.get_meetings():
            if m['duration_hours'] > 0.5:
                m['duration_hours'] = round(m['duration_hours'] - 0.25, 2)
        db.recalculate_meeting_costs()
        db.recalculate_anomalies()
        db.save_data()
        applied_action = "Reduced average meeting duration by 15 minutes. Expenditure totals recalculated."
    elif "attendee" in text or "limit" in text:
        # Reduce attendee count by removing one attendee for large meetings
        for m in db.get_meetings():
            if len(m['attendees']) > 3:
                m['attendees'] = m['attendees'][:-1]
        db.recalculate_meeting_costs()
        db.recalculate_anomalies()
        db.save_data()
        applied_action = "Reduced attendee size for large sessions. Labor costs updated."
    elif "budget" in text or "over" in text or "exceeded" in text:
        # Boost budget of over-budget projects by 20%
        for p in db.get_projects():
            if p['status'] == 'Over Budget' or p['current_cost'] > p['budget']:
                p['budget'] = int(p['budget'] * 1.2)
        db.recalculate_meeting_costs()
        db.recalculate_anomalies()
        db.save_data()
        applied_action = "Adjusted budget allocations upwards to resolve overruns."

    # Cache applied insight
    if 'applied_insights' not in db.data:
        db.data['applied_insights'] = []
    if req.insight_text not in db.data['applied_insights']:
        db.data['applied_insights'].append(req.insight_text)
    db.save_data()
    
    return {"status": "success", "message": applied_action, "applied_insights": db.data['applied_insights']}

@app.get("/insights")
def get_insights():
    return {
        "insights": db.get_insights(),
        "applied": db.data.get('applied_insights', [])
    }

# --- User-scoped routes ---
@app.get("/users/me/time-allocation")
def get_my_time_allocation():
    if not is_logged_in:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    emp_id = get_current_employee_id()
    if not emp_id:
        raise HTTPException(status_code=404, detail="No employee profile linked to this account")

    emp = db.get_employee(emp_id)
    rate = emp["hourly_rate"] if emp else 0
    my_meetings = get_user_meetings(emp_id)

    project_alloc = {}
    for m in my_meetings:
        pid = m["ai_attribution"]["project_id"]
        pname = m["ai_attribution"]["project_name"]
        if pid not in project_alloc:
            project_alloc[pid] = {
                "project_id": pid,
                "project_name": pname,
                "hours": 0.0,
                "meetings": 0,
                "cost": 0.0,
            }
        project_alloc[pid]["hours"] += m["duration_hours"]
        project_alloc[pid]["meetings"] += 1
        project_alloc[pid]["cost"] += rate * m["duration_hours"]

    by_project = sorted(project_alloc.values(), key=lambda x: x["hours"], reverse=True)
    total_hours = round(sum(p["hours"] for p in by_project), 2)
    total_cost = round(sum(p["cost"] for p in by_project), 2)

    recent = sorted(my_meetings, key=lambda x: x["start_time"], reverse=True)[:8]
    recent_events = [
        {
            "id": m["id"],
            "title": m["title"],
            "start_time": m["start_time"],
            "duration_hours": m["duration_hours"],
            "project_name": m["ai_attribution"]["project_name"],
            "cost": round(rate * m["duration_hours"], 2),
        }
        for m in recent
    ]

    return {
        "employee_id": emp_id,
        "employee_name": emp["name"] if emp else current_user.get("name"),
        "department": emp["department"] if emp else current_user.get("department"),
        "total_hours": total_hours,
        "total_meetings": len(my_meetings),
        "total_cost": total_cost,
        "by_project": by_project,
        "recent_events": recent_events,
    }

@app.get("/users/me/events")
def get_my_events():
    if not is_logged_in:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    emp_id = get_current_employee_id()
    if not emp_id:
        raise HTTPException(status_code=404, detail="No employee profile linked to this account")

    return get_user_meetings(emp_id)

def build_chat_context():
    metrics = db.get_metrics()
    projects = db.get_projects()
    emp_id = get_current_employee_id()
    my_meetings = get_user_meetings(emp_id) if emp_id else []

    top_projects = sorted(projects, key=lambda x: x["current_cost"], reverse=True)[:5]
    project_lines = "\n".join(
        f"- {p['name']}: spent INR {p['current_cost']:,} / budget INR {p['budget']:,} ({p['status']})"
        for p in top_projects
    )

    user_lines = ""
    if emp_id and my_meetings:
        total_h = sum(m["duration_hours"] for m in my_meetings)
        user_lines = f"\nCurrent user ({current_user.get('name')}): {len(my_meetings)} meetings, {total_h:.1f} total hours."

    return f"""User: {current_user.get('name')} ({current_user.get('role')})
Department: {current_user.get('department', 'N/A')}
Total org meeting cost: INR {metrics.get('total_cost', 0):,}
Attribution accuracy: {metrics.get('attribution_accuracy', 0)}%
Budget overruns: {metrics.get('budget_overruns', 0)}
Meetings needing review: {metrics.get('ambiguous_meetings_flagged', 0)}
Top projects:
{project_lines}{user_lines}"""

@app.post("/chat")
def chat_with_copilot(req: ChatRequest):
    if not is_logged_in:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    from ai_service import chat_with_nemotron

    context = build_chat_context()
    history = [{"role": m.role, "content": m.content} for m in req.history]
    reply = chat_with_nemotron(req.message, history, context)
    return {"reply": reply}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
