@echo off
title ?? Mobile.de Monitor - Start
echo ==========================================
echo ?? Uruchamianie Mobile.de Monitor
echo ==========================================

:: 1?? Zamykanie poprzednich procesów backendu (8000) i frontendu (3000)
echo ?? Zamykanie poprzednich procesów...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000') do taskkill /F /PID %%a >nul 2>&1

:: 2?? PrzejdŸ do folderu projektu
cd /d "%~dp0"

:: 3?? W³¹cz œrodowisko virtualne (backend)
cd backend
if not exist ..\venv\Scripts\activate (
    echo ? Brak œrodowiska wirtualnego! Utwórz œrodowisko poleceniem:
    echo python -m venv venv
    pause
    exit
)
call ..\venv\Scripts\activate

:: 4?? Uruchom backend (FastAPI na porcie 8000)
echo ?? Uruchamianie backendu na porcie 8000...
start /min cmd /c "uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

:: 5?? Uruchom frontend (React na porcie 3000, bez automatycznego otwierania)
cd ../frontend
echo ?? Uruchamianie frontendu (React, port 3000)...
set BROWSER=none
start /min cmd /c "set PORT=3000 && npm start"

:: 6?? Czekaj chwilê, a¿ wszystko siê uruchomi (ok. 10 sekund)
echo ? Oczekiwanie na uruchomienie us³ug...
timeout /t 10 /nobreak >nul

:: 7?? Otwórz frontend w domyœlnej przegl¹darce
start "" "http://localhost:3000"

echo ==========================================
echo ? Mobile.de Monitor dzia³a!
echo ?? Frontend: http://localhost:3000
echo ?? Backend:  http://127.0.0.1:8000
echo ==========================================
echo ?? Naciœnij dowolny klawisz, aby zakoñczyæ ten skrypt.
pause
exit
