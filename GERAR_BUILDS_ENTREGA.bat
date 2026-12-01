@echo off
chcp 65001 >nul
title 3DL - Gerar Builds de Entrega (Windows + Android)

cd /d "%~dp0"

echo ==============================================================
echo   3DL — GERADOR DE BUILDS DE ENTREGA (LICENCA VITALICIA)
echo ==============================================================
echo.

echo [1/4] Fechando instancia aberta da Calculadora 3DL (se houver)...
taskkill /F /IM "Calculadora 3DL.exe" >nul 2>nul
taskkill /F /IM "Calculadora-3DL-Windows.exe" >nul 2>nul

echo [2/4] Atualizando icones 3DL (Web, Windows .ico e Android mipmap)...
call npm.cmd run generate:icons
if %errorlevel% neq 0 (
  echo.
  echo [ERRO] Falha ao gerar os icones 3DL.
  pause
  exit /b 1
)

echo [3/4] Compilando Windows Portable otimizado (compression: maximum)...
call npm.cmd run build:desktop
if %errorlevel% neq 0 (
  echo.
  echo [ERRO] Falha ao compilar a versao Windows Portable.
  pause
  exit /b 1
)

if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
  echo.
  echo [3b/4] Android Studio detectado — compilando APK Release assinado...
  set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
  set "PATH=%JAVA_HOME%\bin;%PATH%"
  call npm.cmd run build:android
  if %errorlevel% equ 0 (
    pushd "android"
    call gradlew.bat assembleRelease --no-daemon
    popd
  )
)

echo.
echo [4/4] Organizando arquivos finais em ENTREGA_CLIENTE\ ...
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
