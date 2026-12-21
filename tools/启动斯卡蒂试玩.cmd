@echo off
setlocal
set "SKADI_NODE=D:\CodexBuild\node22.14-portable\node-v22.14.0-win-x64\node.exe"
if not exist "%SKADI_NODE%" set "SKADI_NODE=node"
"%SKADI_NODE%" "%~dp0play-skadi210.cjs" --open
if errorlevel 1 pause
