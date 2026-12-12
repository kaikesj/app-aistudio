@echo off
cd /d "%~dp0"
echo Puxando atualizacoes do GitHub...
git fetch origin
git pull origin main
echo.
echo Pronto! Pasta local atualizada.
pause
