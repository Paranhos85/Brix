@echo off
setlocal
set "INDEX_PATH=%~dp0index.html"
if not exist "%INDEX_PATH%" (
  echo Arquivo index.html nao encontrado em "%~dp0"
  pause
  exit /b 1
)
set "EDGE86=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "EDGE64=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "CHROME64=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME86=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "INDEX_URL=file:///%INDEX_PATH:\=/%"
if exist "%EDGE86%" (
  start "" "%EDGE86%" --app="%INDEX_URL%" --window-size=560,780 --autoplay-policy=no-user-gesture-required
  exit /b 0
)
if exist "%EDGE64%" (
  start "" "%EDGE64%" --app="%INDEX_URL%" --window-size=560,780 --autoplay-policy=no-user-gesture-required
  exit /b 0
)
if exist "%CHROME64%" (
  start "" "%CHROME64%" --app="%INDEX_URL%" --window-size=560,780 --autoplay-policy=no-user-gesture-required
  exit /b 0
)
if exist "%CHROME86%" (
  start "" "%CHROME86%" --app="%INDEX_URL%" --window-size=560,780 --autoplay-policy=no-user-gesture-required
  exit /b 0
)
start "" "%INDEX_PATH%"
exit /b 0
