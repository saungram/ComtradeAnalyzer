@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul && goto ready
if exist ".node\node.exe" goto local
echo Node.js is not installed. Downloading a private copy into this folder ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; $v='v22.12.0'; Invoke-WebRequest -UseBasicParsing \"https://nodejs.org/dist/$v/node-$v-win-x64.zip\" -OutFile node.zip; Expand-Archive node.zip .node-tmp -Force; Move-Item \".node-tmp\node-$v-win-x64\" .node; Remove-Item node.zip,.node-tmp -Recurse"
if not exist ".node\node.exe" (echo The download did not work. Install Node.js from https://nodejs.org and try again. & pause & exit /b 1)
:local
set "PATH=%~dp0.node;%PATH%"
:ready
if not exist "node_modules\playwright-core" call npm install --no-audit --no-fund
node run.js %*
pause
