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

set "DO_BUMP="
set /p "DO_BUMP=Incrementar versao para nova OTA no Android? [S/N, Enter = N]: "

echo.
echo [1/4] Gerando pacote OTA (release\calculadora-3dl-ota.zip + public\version.json)...
if /I "%DO_BUMP%"=="S" (
    call npm.cmd run build:ota -- --bump --notes="%COMMIT_MSG%"
) else (
    call npm.cmd run build:ota
)
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao gerar o pacote OTA. Processo cancelado.
    echo.
    pause
    exit /b 1
)

echo.
echo [2/4] Gerando Instalador (.exe) e Portable (.exe)...
tasklist /FI "IMAGENAME eq Calculadora 3DL.exe" 2>nul | find /I "Calculadora 3DL.exe" >nul
if not errorlevel 1 (
    echo       Fechando janela aberta da Calculadora 3DL para liberar a pasta release\...
    taskkill /F /IM "Calculadora 3DL.exe" >nul 2>&1
    timeout /t 1 /nobreak >nul
)
call npm.cmd run build:desktop
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao gerar o build desktop. Envio para o GitHub cancelado.
    echo.
    pause
    exit /b 1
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
echo [4/4] Enviando para o GitHub (branch main)...
git push origin main
if errorlevel 1 (
    echo.
    echo [ERRO] Falha no git push origin main.
    echo        Verifique sua conexao/autenticacao no GitHub e tente novamente.
    echo.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   SUCESSO! TUDO ATUALIZADO!
echo ============================================================
echo   - Pacote OTA : release\calculadora-3dl-ota.zip
echo   - Manifesto  : public\version.json (e dist\version.json)
echo   - Instalador : release\Calculadora-3DL-Setup.exe
echo   - Portable   : release\Calculadora-3DL-Portable.exe
echo   - Commit     : %COMMIT_MSG%
echo   - Site online: https://luanssales.github.io/calculadora3d-3DL/
echo     (GitHub Pages publica o site + version.json em ~1 minuto)
echo   - Lembrete OTA: anexe release\calculadora-3dl-ota.zip na
echo     Release mais recente do GitHub para entrega ao Android!
echo ============================================================
echo.
pause
