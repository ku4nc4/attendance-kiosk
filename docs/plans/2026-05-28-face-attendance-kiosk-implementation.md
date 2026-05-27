# Face Attendance Kiosk — Implementation Plan

> **For Hermes:** Feed tasks to OpenCode one at a time. Review after each. Do NOT delegate to subagents — OpenCode runs all code.

**Goal:** Build a self-service face recognition attendance kiosk for Wihara Ekayana Serpong's weekly kids program (150-250 kids). Laptop with webcam at registration table. Touch UI, self-service by kids.

**Architecture:** React + Vite frontend (served as static files by FastAPI), FastAPI + Python backend with InsightFace (SCRFD + ArcFace) for face detection/recognition, SQLite database. Single laptop deployment.

**Tech Stack:** Python 3.10+, FastAPI, Uvicorn, InsightFace, OpenCV, NumPy / React 18, Vite, Tailwind CSS, React Webcam

---

## Task 1: Backend — Project Scaffold + Database

**Objective:** Create the Python backend structure with database models and schema initialization.

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/database.py`
- Create: `backend/models.py`
- Create: `backend/main.py` (starter)
- Create: `backend/.env.example`

### Requirements for backend/requirements.txt
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
python-multipart==0.0.12
numpy==1.26.4
opencv-python-headless==4.10.0
insightface==0.7.3
Pillow==10.4.0
python-dotenv==1.0.1
```

### Requirements for backend/database.py
- Uses SQLite via sqlite3 stdlib (no ORM, keep it simple)
- Tables: `kids`, `face_embeddings`, `attendance` as specified
- Auto-creates tables on import
- Helper functions: `get_db()`, `init_db()`

### Requirements for backend/models.py
- Pydantic models for all API inputs/outputs
- RegistrationInput, RecognizeInput, FixNameInput, KidResponse, AttendanceResponse

### Requirements for backend/main.py (starter)
- FastAPI app with CORS enabled
- Mount /static for React build
- Health check endpoint `GET /api/health`
- `if __name__ == "__main__"` block to run uvicorn

**Verification:** `cd backend && python -c "import database; print('DB OK')"`

## Task 2: Backend — Face Engine (InsightFace wrapper)

**Objective:** Create the face detection + embedding extraction module using InsightFace.

**Files:**
- Create: `backend/face_engine.py`

### Requirements for backend/face_engine.py
- Singleton pattern: initialize InsightFace once (expensive model load)
- `FaceEngine` class:
  - `__init__()`: Loads InsightFace ArcFace model (buffalo_l)
  - `detect_faces(image: np.ndarray) -> list[dict]`: Returns list of detected faces with bbox, confidence, landmarks
  - `get_embedding(image: np.ndarray) -> np.ndarray`: Returns 512-dim embedding for the first detected face
  - `validate_quality(image: np.ndarray) -> bool`: Check image not too blurry (Laplacian variance)
  - `capture_poses(video_frame_callback) -> list[np.ndarray]`: Guide for 3 poses (front, left, right) - this can be simpler, just accept individual frames
- Graceful fallback if no face detected (return None, not error)

## Task 3: Backend — Matcher (Cosine similarity search)

**Objective:** Create the face matching module that compares embeddings.

**Files:**
- Create: `backend/matcher.py`

### Requirements for backend/matcher.py
- `FaceMatcher` class:
  - `find_match(embedding: np.ndarray, threshold: float = 0.5) -> tuple[str | None, float]`: Returns (kid_id, similarity) or (None, 0)
  - `compare(emb1: np.ndarray, emb2: np.ndarray) -> float`: Cosine similarity between two embeddings
  - Loads all embeddings from DB on match request
  - Normalizes all vectors before comparison
- Default threshold 0.5 (tunable via env/param)

## Task 4: Backend — API Routes

**Objective:** Implement all API endpoints.

**Files:**
- Create: `backend/routes.py`
- Modify: `backend/main.py` (add routes, include routers)

### Requirements for backend/routes.py
- `POST /api/recognize`: Accept base64 image → detect face → get embedding → search matcher → return result
- `POST /api/register`: Accept name, birth_year, class, 3 base64 images → detect+embed each → create kid → return success
- `POST /api/fix-name`: Accept kid_id + corrected_name → update kid name → re-associate embeddings → return success
- `POST /api/graduate`: Accept kid_id → set graduated=true → return success
- `GET /api/attendance/today`: Return today's attendance count + list
- `GET /api/kids/search?q=`: Search kids by name (LIKE query)
- Image validation: check base64 is valid, check face detected, check quality

## Task 5: Frontend — Project Scaffold + App Shell

**Objective:** Create the React + Vite project with Tailwind CSS, app shell, and routing.

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/index.css`
- Create: `frontend/src/App.jsx`
- Create: `frontend/src/api.js`

### Requirements for App.jsx
- Simple state machine: screen = "kiosk" | "success" | "register" | "fix-name" | "admin"
- No router library — just switch on screen state
- CSS: touch-friendly (min 48px buttons), large fonts for kids

### Requirements for api.js
- Base URL config (default: same origin)
- Functions: recognize(imageBase64), register(data), fixName(data), graduate(kidId), getTodayAttendance(), searchKids(query)

## Task 6: Frontend — CameraFeed Component

**Objective:** Build the webcam component that captures frames and sends to the backend.

**Files:**
- Create: `frontend/src/components/CameraFeed.jsx`

### Requirements for CameraFeed.jsx
- Uses `react-webcam` or native `getUserMedia` API (prefer simple: navigator.mediaDevices.getUserMedia + canvas capture)
- Props: `onFrame(canvas)`, `onFaceDetected(imageBase64)`, `facingMode`, `width`, `height`
- Auto-capture when face detected (every ~1.5s send frame for recognition)
- Shows live camera feed full screen
- Loading/error states for camera permission denied

## Task 7: Frontend — FaceStrip Component

**Objective:** Build the 3-pose thumbnail strip for registration.

**Files:**
- Create: `frontend/src/components/FaceStrip.jsx`

### Requirements for FaceStrip.jsx
- Props: `poses: { front: string | null, left: string | null, right: string | null }`
- Shows 3 circular/rounded thumbnail slots
- "Empty" slot shown as dashed border + camera icon
- Filled slot shows the captured image
- Clicking on a filled slot: shows "Retake" option

## Task 8: Frontend — KioskHome Screen

**Objective:** The main kiosk screen with live camera and auto-recognition loop.

**Files:**
- Create: `frontend/src/screens/KioskHome.jsx`

### Requirements for KioskHome.jsx
- Full-screen CameraFeed
- Overlay text: "Face the camera to check in"
- Every 1.5s, capture frame → send to `/api/recognize`
  - Recognized: transition to AttendanceSuccess (with kid data)
  - Not recognized: stay on kiosk, increment "no face" counter
  - After 10s no face detected: show small button "New student? Click here"
- Camera permission handling: if denied, show manual fallback button
- Small "Admin" link in corner (goes to admin screen)
- Loading spinner during recognition request
- Debounce: don't re-send if already sending a request

## Task 9: Frontend — AttendanceSuccess Screen

**Objective:** Show check-in confirmation with kid info, graduation/wrong name options.

**Files:**
- Create: `frontend/src/screens/AttendanceSuccess.jsx`

### Requirements for AttendanceSuccess.jsx
- Props: `kid (object)`, `onGraduate()`, `onFixName()`, `onDone()`
- Shows: kid name in large text, class badge, green checkmark
- "✅ Checked in today!"
- Attendance count: "Today: [N] checked in"
- Two buttons: "Graduated to next class?" and "Wrong name? Tap to fix"
- Auto-return to kiosk after 3 seconds (countdown timer)
- On mount: POST the attendance (backend already handles on recognition)

## Task 10: Frontend — NewRegistration Screen

**Objective:** 3-step face capture guide + registration form for new students.

**Files:**
- Create: `frontend/src/screens/NewRegistration.jsx`

### Requirements for NewRegistration.jsx
- Step 1: "Look at the camera" → countdown 3-2-1 → capture front face
  - Validate: face detected + not blurry. If fail, show "Retake" button
- Step 2: "Turn your head to the left" → countdown 3-2-1 → capture left
  - Same validation + retake
- Step 3: "Turn your head to the right" → countdown 3-2-1 → capture right
  - Same validation + retake  
- After all 3 captured: show FaceStrip with previews
  - Each thumbnail clickable → "Retake this one?"
- Registration form below: Name (text), Birth Year (number), Class (big buttons: PG | TK | SD12 | SD34 | SD56)
- "Register" button (disabled until all 3 poses captured + form filled)
- On success: transition to AttendanceSuccess
- "Cancel" button → return to kiosk

## Task 11: Frontend — FixIdentity Screen

**Objective:** Allow kid (or helper) to correct a wrong name match.

**Files:**
- Create: `frontend/src/screens/FixIdentity.jsx`

### Requirements for FixIdentity.jsx
- Props: `currentName (string)`, `kidId (string)`, `onFixed()`, `onCancel()`
- Shows: "Is this you?" with the current (wrong) name
- Text input: "No, my name is..."
- "Save & retrain" button → POST /api/fix-name → go to AttendanceSuccess
- "Cancel" → go back to kiosk

## Task 12: Frontend — AdminDashboard Screen

**Objective:** Simple admin page for attendance view and manual operations.

**Files:**
- Create: `frontend/src/screens/AdminDashboard.jsx`

### Requirements for AdminDashboard.jsx
- Simple password gate (hardcoded basic check — NOT production auth)
- Today's attendance list with kid names, classes, check-in times
- Count per class
- Kid search bar
- "Back to Kiosk" button
- Simple, functional, no fancy UI needed

## Task 13: Integration + Build + Deploy

**Objective:** Wire everything together, verify build, create start script.

**Files:**
- Modify: `frontend/vite.config.js` (add proxy to backend)
- Create: `frontend/vite.config.js` (update)
- Create: `start.sh`

### Requirements for start.sh
```bash
#!/bin/bash
# Build frontend
cd frontend && npm install && npm run build
# Copy build to backend/static
rm -rf ../backend/static && cp -r dist ../backend/static
# Start backend
cd ../backend && python -m uvicorn main:app --host 0.0.0.0 --port 8080
```

- Test: `cd frontend && npm run build` (should complete without errors)
- Test: `cd backend && python -c "from face_engine import FaceEngine; print('Face engine OK')"` (skip if no GPU/insightface deps on dev machine)
