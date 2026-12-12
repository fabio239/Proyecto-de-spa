@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\vite\package.json" (
    echo Instalando dependencias...
    call npm.cmd ci
    if errorlevel 1 (
        echo No se pudieron instalar las dependencias. Revisa el error anterior.
        pause
        exit /b 1
    )
)
start "Bienestar - API" cmd /k npm.cmd run api -- --host 127.0.0.1
echo Abre http://127.0.0.1:5173/ cuando Vite indique que esta listo.
call npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
if errorlevel 1 pause
