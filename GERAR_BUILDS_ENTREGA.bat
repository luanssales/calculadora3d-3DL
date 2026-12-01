@echo off
chcp 65001 >nul
title 3DL - Gerar Builds de Entrega (Windows + Android)

cd /d "%~dp0"

echo ==============================================================
echo   3DL — GERADOR DE BUILDS DE ENTREGA (LICENCA VITALICIA)
echo ==============================================================
echo.

echo [1/3] Fechando instancia aberta da Calculadora 3DL (se houver)...
taskkill /F /IM "Calculadora 3DL.exe" >nul 2>nul
taskkill /F /IM "Calculadora-3DL-Windows.exe" >nul 2>nul

echo [2/3] Compilando Windows Portable otimizado (compression: maximum)...
call npm run build:desktop
if %errorlevel% neq 0 (
  echo.
  echo [ERRO] Falha ao compilar a versao Windows Portable.
  pause
  exit /b 1
)

echo.
echo [3/3] Organizando arquivos finais em ENTREGA_CLIENTE\ ...
if not exist "ENTREGA_CLIENTE" mkdir "ENTREGA_CLIENTE"

if exist "release\Calculadora-3DL-Windows.exe" (
  copy /Y "release\Calculadora-3DL-Windows.exe" "ENTREGA_CLIENTE\Calculadora-3DL-Windows.exe" >nul
  echo   [OK] Copiado: ENTREGA_CLIENTE\Calculadora-3DL-Windows.exe
) else (
  echo   [AVISO] release\Calculadora-3DL-Windows.exe nao encontrado!
)

set "APK_COPIED=0"
for %%F in ("android\app\build\outputs\apk\release\*.apk") do (
  copy /Y "%%~fF" "ENTREGA_CLIENTE\Calculadora-3DL-Android.apk" >nul
  echo   [OK] Copiado APK Release: ENTREGA_CLIENTE\Calculadora-3DL-Android.apk
  set "APK_COPIED=1"
)

if "%APK_COPIED%"=="0" (
  for %%F in ("android\app\build\outputs\apk\debug\*.apk") do (
    copy /Y "%%~fF" "ENTREGA_CLIENTE\Calculadora-3DL-Android.apk" >nul
    echo   [OK] Copiado APK Debug: ENTREGA_CLIENTE\Calculadora-3DL-Android.apk
    set "APK_COPIED=1"
  )
)

if "%APK_COPIED%"=="0" (
  for %%F in ("release\*.apk") do (
    copy /Y "%%~fF" "ENTREGA_CLIENTE\Calculadora-3DL-Android.apk" >nul
    echo   [OK] Copiado APK da pasta release: ENTREGA_CLIENTE\Calculadora-3DL-Android.apk
    set "APK_COPIED=1"
  )
)

if "%APK_COPIED%"=="0" (
  echo   [INFO] Nenhum .apk encontrado ainda. Gere o APK no Android Studio e rode este script novamente para incluir o Android.
)

echo.
echo ==============================================================
echo   Arquivos prontos em: %~dp0ENTREGA_CLIENTE
echo ==============================================================
dir /b "ENTREGA_CLIENTE"
echo.
start "" "%~dp0ENTREGA_CLIENTE"
pause
