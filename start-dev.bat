@echo off
cd /d "z:\final-hire-rank-project--main\final-hire-rank-project--main"
echo Starting HireRank Development Servers...
echo.
echo Backend starting on http://localhost:3001
echo Frontend starting on http://localhost:5173
echo.
start "HireRank Backend" cmd /k "cd server && node ..\node_modules\.bin\ts-node-dev --respawn --transpile-only src\index.ts"
timeout /t 2
start "HireRank Frontend" cmd /k "cd client && node ..\node_modules\.bin\vite"
