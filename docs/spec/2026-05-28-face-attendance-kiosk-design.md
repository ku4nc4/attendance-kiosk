# Face Attendance Kiosk — Design Spec

**Date:** 2026-05-28
**For:** Wihara Ekayana Serpong — weekly kids attendance (PG, TK, SD12, SD34, SD56)
**Approx attendance:** 150–250 kids per session
**Device:** Laptop with webcam at registration table, self-service kiosk mode

---

## Architecture

### Stack
- **React + Vite** — frontend, touch-optimized kiosk UI
- **FastAPI + Python** — backend API, serves static React build
- **InsightFace** (SCRFD detection + ArcFace recognition) — face detection and embedding extraction
- **SQLite** — single-file database, zero configuration
- **Tailwind CSS** — utility-first styling, big touch components

### Deployment
- Single repo. `docker compose up` or `python -m uvicorn main:app`
- FastAPI serves React build from `/static`
- Web browser on the same laptop hits `localhost:8080`
- Internet via tethering if needed (DB sync optional later)

---

## Data Model

### Table: `kids`
| Column | Type | Notes |
|--------|------|-------|
| id | TEXT (UUID) | PK |
| name | TEXT | Required |
| birth_year | INTEGER | For record |
| class | TEXT | One of: pg, tk, sd12, sd34, sd56 |
| graduated | BOOLEAN | Default false |
| created_at | TIMESTAMP | |

### Table: `face_embeddings`
| Column | Type | Notes |
|--------|------|-------|
| id | TEXT (UUID) | PK |
| kid_id | TEXT | FK → kids.id |
| embedding | BLOB | 512-dim float32 vector (numpy) |
| created_at | TIMESTAMP | |

### Table: `attendance`
| Column | Type | Notes |
|--------|------|-------|
| id | TEXT (UUID) | PK |
| kid_id | TEXT | FK → kids.id |
| attendance_date | DATE | |
| created_at | TIMESTAMP | |
| UNIQUE | (kid_id, attendance_date) | One check-in per day per kid |

**Embedding matcher:**
- Cosine similarity against all stored embeddings
- Threshold ~0.4–0.6 (tune empirically)
- On match: append today's embedding to their vector set (online retraining = insert & done)

---

## UI Screens

### Screen 1: Kiosk Home
- Full-screen live camera feed (webcam)
- Overlay: **"Face the camera to check in"**
- Auto-detection: when SCRFD finds a face → crop → POST `/recognize`
- Recognized → Screen 2. Not recognized → Screen 3.
- Fallback button bottom-right: "New student? Click here" (appears after 10s no face)
- Also: "Admin" link bottom-left (small text, leads to login or `/admin`)

### Screen 2: Attendance Success
- Big green checkmark ✅
- Shows: **"[Name] • Class [pg/tk/sd12/...]"**
- **"✅ Checked in today"**
- **"Today: [N] / [total_registered] checked in"**
- Buttons:
  - **"Graduated to next class?"** — sets graduated=true on kid
  - **"Wrong name? Tap to fix"** — → Screen 4
- Auto-return to Home after 3 seconds

### Screen 3: New Registration
- Captured face strip at top (3 pose thumbnails: front, left, right)
- **"Hello new friend! Let's register"**
- Inputs (big touch targets):
  - Name (text)
  - Birth Year (number)
  - Class: PG | TK | SD12 | SD34 | SD56 (big button group)
- **"Register"** → saves kid + 3 embeddings → shows Screen 2

### Screen 4: Wrong Name Fix
- Shows last recognized face + guessed name
- **"Is this you?"** — with the name
- **"No, my name is..."** — text input
- **"Save & retrain"** → updates name/logs attendance/reassociates embeddings

### Screen 5: Admin Dashboard (`/admin`)
- Simple auth gate (basic password)
- Today's attendance list
- Kid search/edit
- Manual check-in button (for volunteers helping latecomers)
- Export to CSV (optional)

---

## API Endpoints (FastAPI)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/recognize` | Accepts base64 image → returns { recognized: bool, kid?, message } |
| POST | `/api/register` | Accepts name, birth_year, class, 3 base64 images → creates kid + embeddings |
| POST | `/api/fix-name` | Accepts kid_id + corrected name → updates kid |
| POST | `/api/graduate` | Accepts kid_id → sets graduated=true |
| GET | `/api/attendance/today` | Returns today's stats + attendance list |
| GET | `/api/kids/search?q=` | Search kids by name |
| GET | `/api/attendance/export` | CSV of all attendance records |

---

## Files / Structure

```
attendance-kiosk/
├── backend/
│   ├── main.py              # FastAPI app, routes, static mount
│   ├── database.py          # SQLite setup, schema init
│   ├── models.py            # Pydantic models
│   ├── face_engine.py       # InsightFace wrapper (detect + embed)
│   ├── matcher.py           # Cosine similarity search
│   ├── requirements.txt     # fastapi, uvicorn, insightface, numpy, opencv-python
│   └── attendance.db        # SQLite file (auto-created)
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── screens/
│   │   │   ├── KioskHome.jsx         # Camera + face detection loop
│   │   │   ├── AttendanceSuccess.jsx
│   │   │   ├── NewRegistration.jsx
│   │   │   ├── FixIdentity.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── components/
│   │   │   ├── CameraFeed.jsx         # Webcam hook + canvas overlay
│   │   │   └── FaceStrip.jsx          # 3-pose thumbnail strip
│   │   └── api.js                    # fetch wrappers
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── docker-compose.yml       # optional
├── start.sh                 # builds frontend + boots uvicorn
└── README.md
```

---

## Key UX Decisions

1. **Touch-first:** All buttons min 48px, inputs autofocus+large font. Kids tap, they don't type.
2. **Auto-Idle reset:** Return to Home after 5 seconds of inactivity.
3. **Face capture sequence:** When "New student" triggered, show a 3-step capture guide with instructions "Look straight", "Turn left", "Turn right" — each with countdown animation. After each capture, validate that a face is detected and the image isn't blurry (Laplacian variance check). If failed/blurry, show a **"Retake"** button that restarts that step. Also allow manual retake at the end if the kid moved. Since it's a laptop webcam, image quality will vary — prioritise face detection over sharpness.
4. **Online retraining (growing kids):** EVERY check-in appends the new face embedding to that kid's row — not just new registrations. This is critical because kids' faces change steadily as they grow. The embedding collection per kid grows over time, giving the matcher more angles and ages to match against.
5. **Class graduation:** Button in Screen 2 sets `graduated=true`. The kid stays recognized but on next check-in they can update class if needed.
6. **Camera fallback:** If webcam not accessible, fallback to manual entry (name search + photo capture or skip).

---

## Self-Review Notes

- **No contradictions found.** Screens flow logically, API matches data model.
- **Scope is tight.** Single-purpose kiosk, no auth system beyond a basic admin gate. No sync, no cloud. Good.
- **Ambiguity resolved:** Threshold value marked for empirical tuning. Online retraining explained as insert-only (not actual model training).
- **YAGNI applied:** No multi-device sync, no cloud storage, no SMS/email notifications, no QR codes.
