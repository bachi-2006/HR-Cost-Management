import json
from datetime import datetime, timedelta

with open("mock_data.json", "r") as f:
    data = json.load(f)

# The goal is to move all meetings to 2026.
# Let's find the current dates and just shift the year to 2026.
for meeting in data.get("meetings", []):
    start_time = datetime.fromisoformat(meeting["start_time"].replace("Z", "+00:00"))
    end_time = datetime.fromisoformat(meeting["end_time"].replace("Z", "+00:00"))
    
    # Replace year to 2026
    start_2026 = start_time.replace(year=2026)
    end_2026 = end_time.replace(year=2026)
    
    # Handle the fact that ISO format with Z is used
    meeting["start_time"] = start_2026.isoformat().replace("+00:00", "Z")
    meeting["end_time"] = end_2026.isoformat().replace("+00:00", "Z")

with open("mock_data.json", "w") as f:
    json.dump(data, f, indent=2)

print("Updated dates to 2026!")
