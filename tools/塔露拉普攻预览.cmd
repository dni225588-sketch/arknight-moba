@echo off
setlocal
cd /d "%~dp0.."
node tools\start-tal228.cjs 19890 t1 --open --managed-host
if errorlevel 1 pause
