@echo off
title NBA Engine - Master Controller
echo ========================================================
echo  NBA Banking and Recommendation Engine - Starting All
echo ========================================================

echo Cleaning up old processes...
call clean_ports.bat

echo Starting Backend API (:8000)...
start "NBA Engine - Backend API (Port 8000)" cmd /k "cd backend && (if exist venv\Scripts\activate.bat call venv\Scripts\activate.bat) & python -m uvicorn app.main:app --reload --port 8000"

echo Starting User Portal (:3030)...
start "NBA Engine - User App (Port 3030)" cmd /k "cd user-app && npm run dev"

echo Starting Admin Portal (:3002)...
start "NBA Engine - Admin App (Port 3002)" cmd /k "cd admin-app && npm run dev"

echo.
echo ========================================================
echo  All Services Started!
echo  -------------------------------------------------------
echo  Backend Docs:  http://localhost:8000/docs
echo  User Portal:   http://localhost:3030/
echo  Admin Portal:  http://localhost:3002/
echo ========================================================
echo.
pause
