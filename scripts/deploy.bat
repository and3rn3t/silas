@echo off
REM Enhanced deploy script for Silas Anderson's website (Windows)

echo.
echo 🚀 Deploying Silas Anderson's website to Cloudflare...
echo.

REM cf, Cloudflare's command line tool, comes with npm install
if not exist node_modules\.bin\cf.cmd (
    echo ❌ cf not found. Please install the project first:
    echo    npm install
    pause
    exit /b 1
)

REM Run pre-deployment checks
echo 🔍 Running pre-deployment checks...
call npm run lint --silent
if errorlevel 1 (
    echo ❌ Linting failed. Please fix errors before deploying.
    pause
    exit /b 1
)

call npm run test --silent
if errorlevel 1 (
    echo ❌ Tests failed. Please fix tests before deploying.
    pause
    exit /b 1
)

echo ✅ Pre-deployment checks passed!
echo.

REM Deploy to Cloudflare
echo ☁️ Uploading to Cloudflare...
call npx cf deploy .

if errorlevel 1 (
    echo ❌ Deployment failed!
    pause
    exit /b 1
)

echo.
echo ✅ Deployment complete!
echo 🌐 Live at: https://silasanderson.us
echo 📊 View deployments in the Cloudflare dashboard, under the silas-site Worker
echo.
pause