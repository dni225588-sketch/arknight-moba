@echo off
setlocal
cd /d "%~dp0.."
node tools\start-aim229.cjs 19929 b4 --open --managed-host
if errorlevel 1 pause
