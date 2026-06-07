@echo off
:: ═══════════════════════════════════════════════════════════════════════════
:: build-installer.bat — One-click Cue NSIS Installer Builder
::
:: Usage: Double-click this file from Windows Explorer, or run from cmd:
::   cd cue
::   build-installer.bat
::
:: What it does:
::   1. Verifies Node.js and npm are available
::   2. Runs npm install (installs / rebuilds all dependencies including
::      better-sqlite3 native addon for the current Electron ABI)
::   3. Generates resources/icon.ico (amber "C" logo)
::   4. Compiles TypeScript + bundles React with electron-vite
::   5. Packages with electron-builder into an NSIS .exe installer
::   6. Opens the dist/ output folder in Explorer
::
:: Output: dist\Cue Setup 0.1.0.exe
:: ═══════════════════════════════════════════════════════════════════════════

setlocal enabledelayedexpansion
title Cue — Building NSIS Installer

:: ── Terminal colours (ANSI escape on Windows 10+) ──────────────────────────
set ESC=
set RED=%ESC%[91m
set GRN=%ESC%[92m
set YLW=%ESC%[93m
set CYN=%ESC%[96m
set RST=%ESC%[0m
set BLD=%ESC%[1m

echo.
echo %BLD%%CYN%╔══════════════════════════════════════════╗%RST%
echo %BLD%%CYN%║   Cue — NSIS Installer Build Pipeline   ║%RST%
echo %BLD%%CYN%╚══════════════════════════════════════════╝%RST%
echo.

:: ── Step 0: Move to project root (same dir as this .bat) ───────────────────
cd /d "%~dp0"
echo %YLW%Working directory:%RST% %CD%
echo.

:: ── Step 1: Check Node.js ──────────────────────────────────────────────────
echo %BLD%[1/5] Checking Node.js...%RST%
node --version >nul 2>&1
if errorlevel 1 (
    echo %RED%ERROR: Node.js is not installed or not in PATH.%RST%
    echo        Download it from https://nodejs.org/  ^(LTS recommended^)
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node --version') do set NODE_VER=%%v
echo %GRN%  ✓ Node.js %NODE_VER%%RST%

npm --version >nul 2>&1
if errorlevel 1 (
    echo %RED%ERROR: npm is not available.%RST%
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('npm --version') do set NPM_VER=%%v
echo %GRN%  ✓ npm v%NPM_VER%%RST%
echo.

:: ── Step 2: npm install ────────────────────────────────────────────────────
:: `npm install` also triggers the `postinstall` hook which runs
:: `electron-builder install-app-deps`, rebuilding better-sqlite3.node
:: against the Electron Node ABI.
echo %BLD%[2/5] Installing dependencies...%RST%
echo.
call npm install
if errorlevel 1 (
    echo.
    echo %RED%ERROR: npm install failed. See output above.%RST%
    pause
    exit /b 1
)
echo.
echo %GRN%  ✓ Dependencies installed%RST%
echo.

:: ── Step 3: Generate icon ─────────────────────────────────────────────────
echo %BLD%[3/5] Generating icon...%RST%
call node scripts\generate-icon.mjs
if errorlevel 1 (
    echo %RED%ERROR: Icon generation failed.%RST%
    pause
    exit /b 1
)
echo %GRN%  ✓ resources\icon.ico created%RST%
echo.

:: ── Step 4: Compile (electron-vite) ───────────────────────────────────────
echo %BLD%[4/5] Compiling TypeScript + bundling React...%RST%
echo.
call npm run build
if errorlevel 1 (
    echo.
    echo %RED%ERROR: Build failed. Fix TypeScript errors above then retry.%RST%
    pause
    exit /b 1
)
echo.
echo %GRN%  ✓ Build output written to out\%RST%
echo.

:: ── Step 5: Package with electron-builder ─────────────────────────────────
echo %BLD%[5/5] Packaging NSIS installer...%RST%
echo        ^(LZMA compression — this takes 2-4 minutes^)
echo.
call npx electron-builder --win --config electron-builder.yml
if errorlevel 1 (
    echo.
    echo %RED%ERROR: electron-builder failed. See output above.%RST%
    pause
    exit /b 1
)

:: ── Done ──────────────────────────────────────────────────────────────────
echo.
echo %BLD%%GRN%╔══════════════════════════════════════════╗%RST%
echo %BLD%%GRN%║          BUILD COMPLETE  ✓               ║%RST%
echo %BLD%%GRN%╚══════════════════════════════════════════╝%RST%
echo.

:: Find the generated installer name dynamically
for /f "tokens=*" %%f in ('dir /b /a-d "dist\*.exe" 2^>nul') do (
    echo %GRN%  Installer: dist\%%f%RST%
    set INSTALLER_PATH=%CD%\dist\%%f
)
echo.

:: Open the dist folder in Explorer so the user can find the installer
if exist "dist\" (
    echo Opening dist\ folder...
    start "" explorer.exe "%CD%\dist"
)

echo.
echo %CYN%Next steps:%RST%
echo   • Run the installer on the target machine.
echo   • The installer handles Ollama + model download automatically.
echo   • Once installed, press Ctrl+Shift+Space anywhere to activate Cue.
echo.
pause
endlocal
