@echo off
chcp 65001 >nul
cd /d "%~dp0"
where.exe node >nul 2>nul
if errorlevel 1 (
  echo 请先安装 Node.js 24，再重新打开。
  pause
  exit /b 1
)
if not exist "node_modules\wrangler\bin\wrangler.js" (
  echo 正在安装首次启动所需的依赖…
  call npm run install:ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
node scripts/local.mjs --open
if errorlevel 1 pause
