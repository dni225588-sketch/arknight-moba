@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
node tools\play-laterano216.cjs l8
if errorlevel 1 pause
