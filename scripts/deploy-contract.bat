@echo off
REM Deploy the Boomerang escrow contract to Stellar testnet
REM Prerequisites: stellar CLI installed, .env configured

set MSVC_VER=14.44.35207
set SDK_VER=10.0.26100.0
set MSVC_BASE=C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\%MSVC_VER%
set SDK_LIB=C:\Program Files (x86)\Windows Kits\10\Lib\%SDK_VER%
set SDK_BIN=C:\Program Files (x86)\Windows Kits\10\bin\%SDK_VER%\x64
set PATH=%USERPROFILE%\.cargo\bin;%MSVC_BASE%\bin\Hostx64\x64;%SDK_BIN%;%PATH%
set LIB=%MSVC_BASE%\lib\x64;%SDK_LIB%\ucrt\x64;%SDK_LIB%\um\x64
set STELLAR_CLI_VERSION=30.0.0

echo [1] Building WASM...
cd /d D:\Boomerang\contracts
cargo +stable build --release --target wasm32v1-none -p boomerang-escrow
if %ERRORLEVEL% neq 0 goto :error

echo [2] Generating Stellar keypair for deployer (if needed)...
REM stellar keys generate --network testnet deployer

echo [3] Deploying contract...
REM stellar contract deploy ^
REM   --wasm target/wasm32v1-none/release/boomerang_escrow.wasm ^
REM   --source deployer ^
REM   --network testnet
REM
REM Set the returned contract ID as ESCROW_CONTRACT_ID in .env

echo [4] Initialising contract...
REM stellar contract invoke ^
REM   --id <CONTRACT_ID> ^
REM   --source deployer ^
REM   --network testnet ^
REM   -- initialize ^
REM   --admin <ADMIN_ADDRESS> ^
REM   --verifier <VERIFIER_PUBLIC_KEY> ^
REM   --usdc_token <USDC_SAC_ADDRESS> ^
REM   --reimburse_address <REIMBURSE_ADDRESS>

echo.
echo NOTE: stellar CLI must be installed (cargo install stellar-cli).
echo After deployment, update ESCROW_CONTRACT_ID in .env
goto :end

:error
echo Build failed.
exit /b 1

:end
echo Done.
