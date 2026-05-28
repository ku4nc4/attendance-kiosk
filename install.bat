@echo off
REM === Attendance Kiosk — First-time install ===
cd /d %~dp0

echo === Installing Python dependencies ===
cd backend
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate
pip install -r requirements.txt
deactivate
cd ..

echo === Installing frontend dependencies ===
cd frontend
call npm install
cd ..

echo.
echo === Done. Run start.bat to launch ===
pause
