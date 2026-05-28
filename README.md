# Attendance Kiosk

Face recognition attendance system for Wihara Ekayana Serpong weekly kids program.

## Quick Start

```bash
./start.sh
```

Opens at http://localhost:8080

## Manual Start

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8080
```

### Frontend (development)
```bash
cd frontend
npm install
npm run dev
```

## Build Frontend
```bash
cd frontend
npm run build
# Copy to backend/static
rm -rf ../backend/static && cp -r dist ../backend/static
```

## Tech Stack
- **Backend:** FastAPI (Python), InsightFace (SCRFD + ArcFace), SQLite
- **Frontend:** React 18, Vite, Tailwind CSS
- **Face:** InsightFace buffalo_l model for detection + 512-dim embedding extraction

## Structure
```
backend/          - FastAPI server (Python)
  main.py         - App entry, CORS, static mount
  database.py     - SQLite schema + connection
  models.py       - Pydantic models
  routes.py       - API endpoints
  face_engine.py  - InsightFace wrapper
  matcher.py      - Cosine similarity matcher
frontend/         - React app
  src/
    App.jsx       - State machine
    api.js        - API client
    screens/      - Kiosk screens
    components/   - CameraFeed, FaceStrip
```
