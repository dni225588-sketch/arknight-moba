@echo off
setlocal
cd /d "%~dp0.."
node tools\start-ther233.cjs 19933 m2 --open --managed-host
if errorlevel 1 pause
