@echo off
cd /d "%~dp0"
echo Starting Grading App SQLite Server...
echo Data will be saved in: %USERPROFILE%\Documents\GradingAppData\grading-app.sqlite
echo.

if not exist "node_modules\sql.js\dist\sql-wasm.wasm" (
    echo First run detected. Installing SQLite dependency...
    npm install
    if errorlevel 1 (
        echo.
        echo Cannot install dependencies. Please check Node.js and npm, then run npm install manually.
        pause
        exit /b 1
    )
)

echo Open this link if the browser does not open automatically:
echo http://127.0.0.1:3000
echo.
start http://127.0.0.1:3000
node script.js
pause
