@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==================================================
echo   言棱 · LexiPrism (双引擎 AI MBTI 判型体验站)
echo ==================================================
echo.
if not exist "node_modules" (
  echo [1/2] 首次启动，正在安装依赖...
  call npm install
)
echo [2/2] 正在启动本地开发服务器 http://localhost:3000 ...
start "" "http://localhost:3000"
call npm run dev
pause
