@echo off
cd /d "%~dp0"
echo Enviando alteracoes locais para o GitHub...
git add .
git commit -m "update: ajustes locais"
git push origin main
echo.
echo Enviado!
pause
