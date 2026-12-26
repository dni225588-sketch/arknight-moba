@echo off
setlocal
set "WARM_NODE=D:\CodexBuild\node22.14-portable\node-v22.14.0-win-x64\node.exe"
if not exist "%WARM_NODE%" set "WARM_NODE=node"
"%WARM_NODE%" "%~dp0play-equip212.cjs" --warm214 --open
if errorlevel 1 pause
