@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================================
echo   3DL - Solucoes em Impressao 3D
echo   Atualizacao Automatica (OTA + Setup + Portable + GitHub)
echo ============================================================
echo.

set "COMMIT_MSG="
set /p "COMMIT_MSG=Descricao curta da alteracao (Enter = Atualizacao automatica): "

for /f "delims=" %%i in ('powershell -NoProfile -Command "Get-Date -Format 'dd/MM/yyyy HH:mm'"') do set "NOW=%%i"

if "%COMMIT_MSG%"=="" (
    set "COMMIT_MSG=Atualizacao automatica - %NOW%"
)

echo.
echo [1/4] Atualizando icones 3DL, incrementando versao e gerando pacote OTA...
call npm.cmd run generate:icons
if errorlevel 1 (
    echo [ERRO] Falha ao atualizar os icones 3DL. Processo cancelado.
    pause
    exit /b 1
)
call npm.cmd run build:ota:bump -- "--notes=%COMMIT_MSG%"
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao gerar o pacote OTA. Processo cancelado.
    echo.
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -p "require('./package.json').version"') do set "APP_VER=%%v"
set "RELEASE_TAG=v%APP_VER%"

echo.
echo [2/4] Gerando Windows Portable (.exe) otimizado e atualizando ENTREGA_CLIENTE\...
taskkill /F /IM "Calculadora 3DL.exe" >nul 2>&1
taskkill /F /IM "Calculadora-3DL-Windows.exe" >nul 2>&1
call npm.cmd run build:desktop
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao gerar o build desktop. Envio para o GitHub cancelado.
    echo.
    pause
    exit /b 1
)
if not exist "ENTREGA_CLIENTE" mkdir "ENTREGA_CLIENTE"
if exist "release\Calculadora-3DL-Windows.exe" (
    copy /Y "release\Calculadora-3DL-Windows.exe" "ENTREGA_CLIENTE\Calculadora-3DL-Windows.exe" >nul
)

echo.
echo [3/4] Preparando envio para o GitHub...
if not exist ".git" (
    echo.
    echo [AVISO] Os artefatos foram gerados em release\, mas o Git ainda nao foi conectado!
    echo         Conecte o repositorio uma unica vez com git init / remote add / push.
    echo.
    pause
    exit /b 0
)

git add .
if errorlevel 1 (
    echo [ERRO] Falha ao executar git add.
    pause
    exit /b 1
)

git diff --cached --quiet
if errorlevel 1 (
    git commit -m "%COMMIT_MSG%"
    if errorlevel 1 (
        echo [ERRO] Falha ao criar commit.
        pause
        exit /b 1
    )
) else (
    echo Nenhuma alteracao de codigo pendente para commit. Verificando push...
)

echo.
echo [4/4] Enviando para o GitHub (branch main + tag %RELEASE_TAG%)...
git push origin main
if errorlevel 1 (
    echo.
    echo [ERRO] Falha no git push origin main.
    echo        Verifique sua conexao/autenticacao no GitHub e tente novamente.
    echo.
    pause
    exit /b 1
)

git tag -f "%RELEASE_TAG%"
git push origin "%RELEASE_TAG%" --force
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao enviar a tag %RELEASE_TAG% para disparar a Release no GitHub.
    echo.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   SUCESSO! TUDO ATUALIZADO E PUBLICACAO AUTOMATICA DISPARADA!
echo ============================================================
echo   - Versao / Tag : %RELEASE_TAG%
echo   - Pacote OTA   : release\calculadora-3dl-ota.zip
echo   - Manifesto    : public\version.json (e dist\version.json)
echo   - Windows      : ENTREGA_CLIENTE\Calculadora-3DL-Windows.exe
echo   - Commit       : %COMMIT_MSG%
echo   - GitHub Pages : https://luanssales.github.io/calculadora3d-3DL/
echo   - Release Auto : https://github.com/luanssales/calculadora3d-3DL/releases/latest
echo                    (anexa automaticamente calculadora-3dl-ota.zip,
echo                     Calculadora-3DL-Windows.exe e Calculadora-3DL-Android.apk)
echo ============================================================
echo.
pause
