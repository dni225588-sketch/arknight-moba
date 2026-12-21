@echo off
setlocal
set "EQUIP_NODE=D:\CodexBuild\node22.14-portable\node-v22.14.0-win-x64\node.exe"
if not exist "%EQUIP_NODE%" set "EQUIP_NODE=node"
"%EQUIP_NODE%" "%~dp0play-equip212.cjs" --open
pause
