@echo off
setlocal
cd /d "%~dp0.."
node tools\start-aim227.cjs 19877 a1 --open --managed-host
if errorlevel 1 pause
