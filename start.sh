#!/bin/bash
set -e

echo "=== Building frontend ==="
cd "$(dirname "$0")/frontend"
npm install --silent
npm run build

echo "=== Copying to backend/static ==="
rm -rf ../backend/static
cp -r dist ../backend/static

echo "=== Starting backend ==="
cd ../backend

# Check if we should install Python deps
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt --quiet
else
    source venv/bin/activate
fi

echo "=== Server starting at http://localhost:8080 ==="
python -m uvicorn main:app --host 0.0.0.0 --port 8080 --reload
