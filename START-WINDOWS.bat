@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
call npm run setup
if errorlevel 1 goto failed
call npm run seed
if errorlevel 1 goto failed
echo.
echo Open http://localhost:5173 in your browser. Keep this window open.
call npm run dev
pause
exit /b
:nonode
echo Node.js is not installed. Get it from https://nodejs.org and run this file again.
pause
exit /b 1
:failed
echo.
echo Something went wrong. Copy the message above to get help.
pause
exit /b 1
