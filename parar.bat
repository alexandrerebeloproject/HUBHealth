@echo off
REM Pára a app (servidor na porta 8000)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8000 " ^| findstr LISTENING') do taskkill /F /PID %%p
echo App parada.
pause
