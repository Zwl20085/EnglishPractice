@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  echo Follow the Windows setup instructions in README.md first.
  pause
  exit /b 1
)
start "" http://127.0.0.1:8765/
.venv\Scripts\python.exe server.py
pause
