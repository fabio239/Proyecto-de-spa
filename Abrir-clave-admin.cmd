@echo off
if not exist "%~dp0.admin-key" (
    echo No se encontro .admin-key en la carpeta del proyecto.
    pause
    exit /b 1
)
start "" notepad.exe "%~dp0.admin-key"
