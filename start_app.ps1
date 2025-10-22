# ==============================================
# 🚀 Mobile.de Monitor - Auto Start Script (Silent)
# ==============================================

$projectPath = "C:\Users\Fibonacci\Downloads\mobile-de-monitor"

cd $projectPath
.\venv\Scripts\Activate.ps1

Start-Process powershell -WindowStyle Hidden -ArgumentList "cd $projectPath; uvicorn main:app --host 0.0.0.0 --port 8000"

Start-Sleep -Seconds 5

Start-Process powershell -WindowStyle Hidden -ArgumentList "cd $projectPath\frontend; npm start"

Start-Sleep -Seconds 10
Start-Process "http://localhost:3000"
