@echo off
chcp 65001 >nul
cd /d "%~dp0"
node 운영\build-ops.cjs
start "" http://127.0.0.1:8765/
node 운영\server.cjs
