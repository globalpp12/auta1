@echo off
title 🔄 Mobile.de Monitor - Aktualizacja Dockera
echo =============================================
echo     🚗 Aktualizacja projektu Mobile.de Monitor
echo =============================================
echo.

cd /d "%~dp0"

echo [1/4] 🛑 Zatrzymywanie kontenerów...
docker compose down

echo.
echo [2/4] 🧹 Czyszczenie cache Dockera...
docker system prune -af

echo.
echo [3/4] 🔨 Budowanie projektu od nowa...
docker compose build --no-cache

echo.
echo [4/4] 🚀 Uruchamianie aplikacji...
docker compose up -d

echo.
echo ✅ Gotowe! Frontend: http://localhost:3000  |  Backend: http://localhost:8000
echo.
pause
