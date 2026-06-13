import sys
import os

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from data_loader import db
from ai_service import generate_global_insights, generate_project_insights

def main():
    print("Loading data from mock_data.json...")
    projects = db.get_projects()
    meetings = db.get_meetings()
    employees = db.get_employees()
    
    print(f"Loaded {len(projects)} projects, {len(meetings)} meetings, and {len(employees)} employees.")
    
    print("Generating organizational-wide global insights using NVIDIA Nemotron...")
    global_insights = generate_global_insights(projects, meetings, employees)
    db.data['insights'] = global_insights
    print(f"Generated {len(global_insights)} global insights.")
    
    print("Generating project-specific insights using NVIDIA Nemotron...")
    for proj in projects:
        proj_id = proj['id']
        proj_meetings = [m for m in meetings if m['ai_attribution']['project_id'] == proj_id]
        print(f"Processing project '{proj['name']}' ({proj_id}) with {len(proj_meetings)} meetings...")
        proj_insights = generate_project_insights(proj, proj_meetings)
        proj['insights'] = proj_insights
        print(f"  -> Generated {len(proj_insights)} insights.")
        
    print("Saving updated insights to mock_data.json...")
    db.save_data()
    print("Insights generation complete and stored in database successfully!")

if __name__ == "__main__":
    main()
