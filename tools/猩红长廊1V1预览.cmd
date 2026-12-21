@echo off
setlocal
cd /d "%~dp0.."
node tools\start-duel231.cjs 19931 s2 --open --managed-host
if errorlevel 1 pause
