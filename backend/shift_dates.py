import json
from datetime import datetime, timedelta

def shift_iso_date(iso_str, days):
    if not iso_str:
        return iso_str
    try:
        dt = datetime.fromisoformat(iso_str.replace('Z', '+00:00'))
        shifted = dt + timedelta(days=days)
        # Format back to ISO with Z
        return shifted.isoformat().replace('+00:00', 'Z')
    except Exception as e:
        print(f"Error shifting {iso_str}: {e}")
        return iso_str

def main():
    file_path = '../mock_data.json'
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    # We shift by 155 days so Jan 2026 meetings become June 2026 meetings
    shift_days = 155
    print(f"Shifting dates in {file_path} forward by {shift_days} days...")

    for meeting in data.get('meetings', []):
        meeting['start_time'] = shift_iso_date(meeting['start_time'], shift_days)
        meeting['end_time'] = shift_iso_date(meeting['end_time'], shift_days)
        meeting['created_at'] = shift_iso_date(meeting['created_at'], shift_days)

    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print("Shifting complete.")

if __name__ == '__main__':
    main()
