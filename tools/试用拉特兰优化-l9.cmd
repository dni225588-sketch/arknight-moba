@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
node tools\play-laterano216.cjs l9
if errorlevel 1 pause
