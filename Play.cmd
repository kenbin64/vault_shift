@echo off
cd /d "%~dp0"
start "Vault Shift local server" node local.mjs
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:7938/vault-shift/play"







