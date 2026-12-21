@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
node tools\play-crown216.cjs c17
if errorlevel 1 pause
