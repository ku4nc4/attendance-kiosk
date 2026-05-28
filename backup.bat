@echo off
REM === Attendance Kiosk — Backup ===
cd /d %~dp0

if not exist backup (
    mkdir backup
)

REM Backup database
set db_date=%DATE:~10,4%-%DATE:~4,2%-%DATE:~7,2%
copy backend\attendance.db backup\attendance_%db_date%.db > nul
echo [OK] Database backed up: backup\attendance_%db_date%.db

REM Backup code as git bundle
git bundle create backup\code_%db_date%.bundle --all > nul 2>&1
echo [OK] Code bundle saved: backup\code_%db_date%.bundle

echo.
echo === Backup complete ===
echo To restore on a new laptop:
echo   1. Clone the repo / extract code bundle
echo   2. Copy attendance_%db_date%.db to backend\attendance.db
echo   3. Run install.bat, then start.bat
pause
