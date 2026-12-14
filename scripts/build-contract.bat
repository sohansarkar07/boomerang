@echo off
set MSVC_VER=14.44.35207
set SDK_VER=10.0.26100.0
set MSVC_BASE=C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\%MSVC_VER%
set SDK_LIB=C:\Program Files (x86)\Windows Kits\10\Lib\%SDK_VER%
set SDK_BIN=C:\Program Files (x86)\Windows Kits\10\bin\%SDK_VER%\x64

set PATH=%USERPROFILE%\.cargo\bin;%MSVC_BASE%\bin\Hostx64\x64;%SDK_BIN%;%PATH%
set LIB=%MSVC_BASE%\lib\x64;%SDK_LIB%\ucrt\x64;%SDK_LIB%\um\x64
set INCLUDE=%MSVC_BASE%\include;C:\Program Files (x86)\Windows Kits\10\Include\%SDK_VER%\ucrt;C:\Program Files (x86)\Windows Kits\10\Include\%SDK_VER%\um;C:\Program Files (x86)\Windows Kits\10\Include\%SDK_VER%\shared

REM Bypass the stellar-cli version check in the build script
set STELLAR_CLI_VERSION=30.0.0

cd /d D:\Boomerang\contracts
cargo +stable build --release --target wasm32v1-none -p boomerang-escrow 2>&1
echo Build exit code: %ERRORLEVEL%
