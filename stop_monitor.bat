@echo off
title Zatrzymywanie Mobile.de Monitora
echo ========================================
echo   🛑 Zatrzymywanie wszystkich procesów...
echo ========================================

REM Zatrzymaj backend (FastAPI)
taskkill /IM python.exe /F >nul 2>&1

REM Zatrzymaj frontend (React)
taskkill /IM node.exe /F >nul 2>&1

REM Zatrzymaj PowerShelle w tle (opcjonalnie)
taskkill /IM powershell.exe /F >nul 2>&1

echo ✅ Wszystkie procesy Monitora zostaly zatrzymane.
echo ========================================
timeout /t 3 >nul
exit
