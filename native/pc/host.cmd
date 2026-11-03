@echo off
setlocal
chcp 65001 >nul
title 灰烬交汇 - 联机服务（请保持窗口开启）
cd /d "%~dp0"
if not defined ARK_LAN_LOG set "ARK_LAN_LOG=%~dp0联机启动日志.txt"
> "%ARK_LAN_LOG%" echo [%DATE% %TIME%] Starting LAN service
if not defined ARK_OPEN_BROWSER set "ARK_OPEN_BROWSER=1"
set "ARK_LAN_EXIT=1"
if not exist "%~dp0lan-server.cjs" goto missing_server
if not exist "%~dp0lan-core.cjs" goto missing_server
if not exist "%~dp0lan-config.json" goto missing_server
if not exist "%~dp0运行环境\node.exe" goto system_node
"%~dp0运行环境\node.exe" "%~dp0lan-server.cjs"
set "ARK_LAN_EXIT=%ERRORLEVEL%"
goto finished
:system_node
where node >nul 2>&1
if errorlevel 1 goto missing_node
node "%~dp0lan-server.cjs"
set "ARK_LAN_EXIT=%ERRORLEVEL%"
goto finished
:missing_server
echo 缺少联机文件，请重新运行最新版 EXE，让启动器重新准备文件。
>> "%ARK_LAN_LOG%" echo Missing lan-server.cjs, lan-core.cjs or lan-config.json
goto finished
:missing_node
echo 找不到游戏运行环境，请重新运行最新版 EXE。
>> "%ARK_LAN_LOG%" echo Missing bundled Node.js runtime and system Node.js
:finished
echo.
>> "%ARK_LAN_LOG%" echo [%DATE% %TIME%] Exit code: %ARK_LAN_EXIT%
if "%ARK_LAN_EXIT%"=="0" goto stopped
echo 联机未能启动，错误信息保留在上方。
echo 若提示端口被占用，请先检查是否已经打开了一个联机窗口。
echo 日志位置：%ARK_LAN_LOG%
goto wait_close
:stopped
echo 联机服务已停止。
:wait_close
if "%ARK_LAN_NO_PAUSE%"=="1" exit /b %ARK_LAN_EXIT%
echo 按任意键返回；也可以直接关闭此窗口。
pause >nul
exit /b %ARK_LAN_EXIT%
