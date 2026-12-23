@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist 운영\server.pid (echo 켜진 운영 서버가 없어요.& goto :eof)
set /p PID=<운영\server.pid
taskkill /PID %PID% /F >nul 2>&1
del 운영\server.pid
echo 운영 서버를 껐어요.
