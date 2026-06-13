import os
import json
from datetime import datetime, timezone

DATA_FILE_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'mock_data.json'))

class JSONDatabase:
    def __init__(self):
        self.data = {}
        self.load_data()

    def load_data(self):
        if os.path.exists(DATA_FILE_PATH):
            with open(DATA_FILE_PATH, 'r', encoding='utf-8-sig') as f:
                self.data = json.load(f)
        else:
            raise FileNotFoundError(f"Mock data file not found at: {DATA_FILE_PATH}")

    def save_data(self):
        with open(DATA_FILE_PATH, 'w', encoding='utf-8') as f:
            json.dump(self.data, f, indent=2, ensure_ascii=False)

    # --- Employees ---
    def get_employees(self):
        return self.data.get('employees', [])

    def get_employee(self, emp_id):
        for emp in self.get_employees():
            if emp['id'] == emp_id:
                return emp
        return None

    def update_employee_rate(self, emp_id, new_rate):
        for emp in self.data.get('employees', []):
            if emp['id'] == emp_id:
                emp['hourly_rate'] = new_rate
                self.recalculate_meeting_costs()
                self.save_data()
                return emp
        return None

    # --- Projects ---
    def get_projects(self):
        return self.data.get('projects', [])

    def get_project(self, project_id):
        for proj in self.get_projects():
            if proj['id'] == project_id:
                return proj
        return None

    def create_project(self, project_data):
        projects = self.data.get('projects', [])
        new_id = f"P{len(projects) + 1:02}"
        new_proj = {
            "id": new_id,
            "name": project_data.get('name'),
            "budget": project_data.get('budget', 0),
            "current_cost": 0,
            "status": "On Track",
            "department": project_data.get('department', 'Engineering'),
            "created_at": project_data.get('created_at', '2026-06-13T12:00:00Z')
        }
        projects.append(new_proj)
        self.data['projects'] = projects
        self.save_data()
        return new_proj

    def update_project_budget(self, project_id, new_budget):
        for proj in self.data.get('projects', []):
            if proj['id'] == project_id:
                proj['budget'] = new_budget
                # Recalculate status
                if proj['current_cost'] > new_budget:
                    proj['status'] = 'Over Budget'
                else:
                    proj['status'] = 'On Track'
                self.recalculate_anomalies()
                self.save_data()
                return proj
        return None

    # --- Meetings ---
    def get_meetings(self):
        return self.data.get('meetings', [])

    def get_meeting(self, meeting_id):
        for m in self.get_meetings():
            if m['id'] == meeting_id:
                return m
        return None

    def update_meeting_attribution(self, meeting_id, project_id):
        # Find the project
        proj = self.get_project(project_id)
        if not proj:
            return None
            
        for m in self.data.get('meetings', []):
            if m['id'] == meeting_id:
                m['ai_attribution']['project_id'] = project_id
                m['ai_attribution']['project_name'] = proj['name']
                m['ai_attribution']['confidence_score'] = 100
                m['ai_attribution']['confidence_category'] = 'High'
                m['ai_attribution']['is_correct'] = True
                m['ai_attribution']['status'] = 'Correct'
                m['ai_attribution']['reasoning'] = f"Manually corrected to {proj['name']} during review."
                m['ai_attribution']['signal_summary'] = ['Manual review override']
                m['ai_attribution']['reviewed_at'] = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
                m['ai_attribution']['review_note'] = 'Updated by admin review.'
                
                self.recalculate_project_costs()
                self.recalculate_anomalies()
                self.save_data()
                return m
        return None

    def update_meeting_review(self, meeting_id, review_status, review_note=None):
        allowed_statuses = {'Correct', 'Needs Review', 'Ignored'}
        if review_status not in allowed_statuses:
            return None

        for m in self.data.get('meetings', []):
            if m['id'] == meeting_id:
                m['ai_attribution']['status'] = review_status
                m['ai_attribution']['is_correct'] = review_status == 'Correct'
                if review_status == 'Correct':
                    m['ai_attribution']['confidence_category'] = 'High'
                    m['ai_attribution']['confidence_score'] = max(m['ai_attribution'].get('confidence_score', 85), 90)
                elif review_status == 'Ignored':
                    m['ai_attribution']['confidence_category'] = 'Ambiguous'
                m['ai_attribution']['reviewed_at'] = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
                if review_note:
                    m['ai_attribution']['review_note'] = review_note
                self.recalculate_anomalies()
                self.save_data()
                return m
        return None

    # --- Calculations & Recalculations ---
    def recalculate_meeting_costs(self):
        emp_rates = {e['id']: e['hourly_rate'] for e in self.get_employees()}
        for m in self.data.get('meetings', []):
            m['cost'] = sum(emp_rates.get(a, 0) * m['duration_hours'] for a in m['attendees'])
        self.recalculate_project_costs()

    def recalculate_project_costs(self):
        # Reset current cost of all projects
        project_costs = {p['id']: 0 for p in self.get_projects()}
        meetings = self.get_meetings()
        
        for m in meetings:
            # Map cost to the attributed project
            proj_id = m['ai_attribution']['project_id']
            if proj_id in project_costs:
                project_costs[proj_id] += m['cost']
                
        # Update projects list
        for proj in self.data.get('projects', []):
            pid = proj['id']
            proj['current_cost'] = project_costs.get(pid, 0)
            if proj['current_cost'] > proj['budget']:
                proj['status'] = 'Over Budget'
            else:
                proj['status'] = 'On Track'
                
        # Update metrics total_cost
        self.data['metrics']['total_cost'] = sum(m['cost'] for m in meetings)

    def recalculate_anomalies(self):
        anomalies = []
        a_id = 1
        
        # 1. Check budget overruns
        for proj in self.get_projects():
            if proj['current_cost'] > proj['budget']:
                over_pct = ((proj['current_cost'] - proj['budget']) / proj['budget']) * 100
                anomalies.append({
                    "id": f"A{a_id:03}",
                    "project_id": proj['id'],
                    "project_name": proj['name'],
                    "severity": "Critical" if over_pct > 20 else "High" if over_pct > 10 else "Medium",
                    "type": "Budget Overrun",
                    "description": f"Project cost ₹{proj['current_cost']:,} has exceeded the allocated budget of ₹{proj['budget']:,} by {over_pct:.1f}%.",
                    "created_at": "2026-06-13T12:00:00Z"
                })
                a_id += 1
                
        # 2. Check low confidence/ambiguous meetings
        for m in self.get_meetings():
            review_status = m['ai_attribution'].get('status', 'Correct')
            if m['ai_attribution']['confidence_score'] < 60 and review_status != 'Ignored':
                anomalies.append({
                    "id": f"A{a_id:03}",
                    "project_id": m['ai_attribution']['project_id'],
                    "project_name": m['ai_attribution']['project_name'],
                    "severity": "High",
                    "type": "Unknown Attribution",
                    "description": f"Meeting '{m['title']}' ({m['id']}) was attributed to {m['ai_attribution']['project_name']} with low confidence ({m['ai_attribution']['confidence_score']}%).",
                    "created_at": m.get('start_time', '2026-06-13T12:00:00Z')
                })
                a_id += 1
                
            # 3. Check high meeting cost
            if m['cost'] > 5000:
                anomalies.append({
                    "id": f"A{a_id:03}",
                    "project_id": m['ai_attribution']['project_id'],
                    "project_name": m['ai_attribution']['project_name'],
                    "severity": "Medium",
                    "type": "Excessive Meeting Cost",
                    "description": f"Meeting '{m['title']}' ({m['id']}) generated an excessive cost of ₹{m['cost']:,} due to {len(m['attendees'])} attendees.",
                    "created_at": m.get('start_time', '2026-06-13T12:00:00Z')
                })
                a_id += 1
                
        self.data['anomalies'] = anomalies
        self.data['metrics']['ambiguous_meetings_flagged'] = sum(1 for m in self.get_meetings() if m['ai_attribution']['confidence_score'] < 60 and m['ai_attribution'].get('status', 'Correct') != 'Ignored')
        self.data['metrics']['budget_overruns'] = sum(1 for p in self.get_projects() if p['status'] == 'Over Budget')

    # --- Historical & Analytics ---
    def get_historical_costs(self):
        return self.data.get('historical_costs', [])

    def get_forecasts(self):
        return self.data.get('forecasts', [])

    def get_anomalies(self):
        return self.data.get('anomalies', [])

    def get_insights(self):
        return self.data.get('insights', [])

    def get_metrics(self):
        return self.data.get('metrics', [])

db = JSONDatabase()
