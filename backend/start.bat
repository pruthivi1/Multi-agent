@echo off
cd /d "%~dp0"
set PY=.venv\Scripts\python.exe

rem Rebuild the Python environment if it is missing or incomplete
if not exist .venv\Scripts\activate.bat (
  echo Setting up the Python environment...
  if exist .venv rmdir /s /q .venv
  python -m venv .venv
  if errorlevel 1 goto fail
)

rem Install packages if they are not there yet
%PY% -c "import fastapi, uvicorn, sqlalchemy, httpx, bs4" 2>nul
if errorlevel 1 (
  echo Installing packages, this takes a minute or two the first time...
  %PY% -m pip install -r requirements.txt
  if errorlevel 1 goto fail
)

if not exist .env copy .env.example .env
if not exist founderos.db (
  %PY% -m app.seed
  if errorlevel 1 goto fail
)

echo.
echo Starting FounderOS backend: open http://localhost:8000/docs
echo Keep this window open. Press Ctrl+C to stop.
echo.
%PY% -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
echo.
echo The backend stopped. If you did not stop it, send the messages above to Claude.
pause
exit /b

:fail
echo.
echo Something went wrong. Copy the messages above and send them to Claude.
pause
