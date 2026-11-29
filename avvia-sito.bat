@echo off
rem Abre o site local: http://localhost:5373  (feche esta janela para desligar)
cd /d "%~dp0"
start "" http://localhost:5373/
".tools\node-v22.11.0-win-x64\node.exe" strumenti\server.mjs 5373
pause
