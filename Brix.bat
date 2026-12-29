@echo off
setlocal EnableExtensions

set "APP_DIR=%~dp0"
set "INDEX_PATH=%APP_DIR%index.html"

if not exist "%INDEX_PATH%" (
    echo Arquivo nao encontrado: "%INDEX_PATH%"
    pause
    exit /b 1
)

set "INDEX_URL=file:///%INDEX_PATH:\=/%"
set "INDEX_URL=%INDEX_URL: =%%20%"
set "APP_ARGS=--app="%INDEX_URL%" --window-size=540,760"

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" %APP_ARGS%
    exit /b 0
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" %APP_ARGS%
    exit /b 0
)
where msedge.exe >nul 2>&1
if %errorlevel%==0 (
    start "" msedge.exe %APP_ARGS%
    exit /b 0
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" %APP_ARGS%
    exit /b 0
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" %APP_ARGS%
    exit /b 0
)
where chrome.exe >nul 2>&1
if %errorlevel%==0 (
    start "" chrome.exe %APP_ARGS%
    exit /b 0
)

start "" "%INDEX_URL%"
exit /b 0
