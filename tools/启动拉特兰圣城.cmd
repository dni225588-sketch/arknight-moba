@echo off
setlocal
cd /d "D:\CodexBuild\ark-moba-sync197" || exit /b 1
node tools\play-laterano216.cjs current
if errorlevel 1 pause
