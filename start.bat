@echo off
REM === Attendance Kiosk — Start ===
cd /d %~dp0

echo === Building frontend ===
cd frontend
call npm run build
cd ..

echo === Copying to backend/static ===
if exist backend\static (
    rmdir /s /q backend\static
)
xcopy /e /i frontend\dist backend\static > nul

echo === Starting backend ===
cd backend
call venv\Scripts\activate
echo.
echo Server running at http://localhost:8080
echo Press Ctrl+C to stop.
python -m uvicorn main:app --host 0.0.0.0 --port 8080
deactivate
cd ..
pause
