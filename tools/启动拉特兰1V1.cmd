@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
node tools\play-duel220.cjs current
if errorlevel 1 pause
