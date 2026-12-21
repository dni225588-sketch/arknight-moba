@echo off
setlocal
cd /d "%~dp0.."
node tools\start-duke234.cjs 19935 b20 --open --managed-host
if errorlevel 1 pause
xi