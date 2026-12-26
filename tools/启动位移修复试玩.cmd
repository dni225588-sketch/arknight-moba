@echo off
setlocal
set "WALL_NODE=D:\CodexBuild\node22.14-portable\node-v22.14.0-win-x64\node.exe"
if not exist "%WALL_NODE%" set "WALL_NODE=node"
"%WALL_NODE%" "%~dp0play-equip212.cjs" --wall213 --open
if errorlevel 1 pause
