@echo off
cd /d "%~dp0"
title Radar 99Freelas - Monitoramento Ativo
pip install -r requirements.txt --quiet
python radar_99freelas.py
pause
