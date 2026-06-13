# HR Cost Intelligence Engine (PS1)

Workforce cost attribution platform that connects calendar activity to project spend in real time.

## Prerequisites
- Node.js (for frontend)
- Python 3.10+ (for backend)
- NVIDIA Nemotron access (optional but recommended for AI attribution)

## Local Setup (single machine)

### 1) Backend (FastAPI)
```bash
cd backend
python -m venv .venv
.
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# Windows (cmd): .\.venv\Scripts\activate.bat

pip install -r requirements.txt
```

Set environment variables (edit as needed):
- `NVIDIA_API_KEY` (required only if you want LLM-based attribution)
- `NEMOTRON_MODEL` (optional, default: `nvidia/llama-3.1-nemotron-nano-8b-v1`)
- `NVIDIA_BASE_URL` (optional, default: `https://integrate.api.nvidia.com/v1`)

Example (PowerShell):
```powershell
$env:NVIDIA_API_KEY = "<your-key>"
$env:NEMOTRON_MODEL = "nvidia/llama-3.1-nemotron-nano-8b-v1"
```

Run the API:
```bash
python main.py
```

Backend runs at: `http://127.0.0.1:8000`

**Demo sync:** The app syncs from `sync_events_2026.ics` when Google Calendar is unavailable.

### 2) Frontend (React/Vite)
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

## How to Use
1. Open the frontend in your browser.
2. Sign in (demo login is wired in the backend).
3. Go to **Sync** (or trigger calendar sync) to ingest meetings.
4. Review meetings with low confidence in **Meetings**.
5. Update rates/budgets/projects in **Admin**.
6. View spend, overruns, and trends in **Dashboard / Analytics**.

## Notes
- Project attribution uses deterministic keyword matching first; LLM is used as fallback when enabled.
- All data is persisted in the local JSON datastore: `mock_data.json`.

