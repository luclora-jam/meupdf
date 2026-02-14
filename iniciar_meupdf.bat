@echo off
title MeuPDF - Iniciando...
echo ==========================================
echo           Iniciando MeuPDF
echo ==========================================

:: Muda para o diretório onde o arquivo .bat está
cd /d "%~dp0"

:: Verifica se o Node.js está instalado
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] Node.js nao encontrado!
    echo Por favor, instale o Node.js em https://nodejs.org/
    pause
    exit
)

:: Verifica se as dependências já foram instaladas
if not exist node_modules (
    echo [INFO] Instalando dependencias pela primeira vez...
    echo Isso pode levar alguns minutos.
    call npm install
    if %errorlevel% neq 0 (
        echo [ERRO] Falha ao instalar dependencias.
        pause
        exit
    )
)

echo [INFO] Iniciando servidores (Backend + Frontend)...
echo [INFO] O navegador abrira automaticamente em instantes.

:: Abre o navegador
timeout /t 5 >nul
start http://localhost:5173

:: Inicia o aplicativo
npm start
