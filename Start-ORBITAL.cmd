@echo off
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"
if not exist "work\engine-env\Scripts\python.exe" (
    echo To install the local calculation engines, follow docs\engines.md and run npm run ai:setup.
    if exist "outputs\lanthanide-3d-lab.html" start "" "outputs\lanthanide-3d-lab.html"
    pause
    exit /b 1
)
if not exist "outputs\lanthanide-3d-lab.html" (
    call npm run offline
    if errorlevel 1 goto failed
)
"work\engine-env\Scripts\python.exe" -u engine\serve.py --port 0 --start-ollama --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo Please check the messages above. Setup instructions are in docs\engines.md.
pause
exit /b 1
