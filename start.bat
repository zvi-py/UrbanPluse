@echo off
title UrbanPulse Launcher
echo ========================================================
echo               Starting UrbanPulse
echo ========================================================
echo.
echo [1/2] Starting Backend API (FastAPI)...
start "UrbanPulse Backend (Port 8000)" cmd /k "cd /d %~dp0 && .\venv\Scripts\python.exe -m uvicorn backend.main:app --reload"

echo [2/2] Starting Frontend (Vite + React)...
start "UrbanPulse Frontend (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================================
echo UrbanPulse is starting up!
echo - Backend API:  http://localhost:8000
echo - Swagger Docs: http://localhost:8000/docs
echo - Frontend:     http://localhost:5173
echo ========================================================
