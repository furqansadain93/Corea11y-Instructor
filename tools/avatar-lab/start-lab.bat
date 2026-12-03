@echo off
rem Starts a small local web server for the Avatar Lab and opens it in the browser.
rem The server runs from the repository root so the lab can load avatars from the avatars folder.
title Avatar Lab server - keep this window open
cd /d "%~dp0..\.."
set PORT=8181
echo Serving %CD% on http://localhost:%PORT%/tools/avatar-lab/
echo Close this window to stop the lab.
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%/tools/avatar-lab/"
where py >nul 2>nul && (py tools\avatar-lab\serve.py %PORT% & goto :eof)
where python >nul 2>nul && (python tools\avatar-lab\serve.py %PORT% & goto :eof)
where npx >nul 2>nul && (npx --yes http-server -p %PORT% -c-1 & goto :eof)
echo.
echo Could not find Python or Node.js. Install one of them (see README.md), then run this again.
pause
