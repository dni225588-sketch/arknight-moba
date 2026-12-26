@echo off
setlocal
cd /d "%~dp0.."
node tools\start-duke234.cjs 19934 b15 --open --managed-host
if errorlevel 1 pause
