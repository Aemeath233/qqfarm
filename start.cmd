@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "QQFARM_PYTHON=.venv\Scripts\python.exe"
if exist "%QQFARM_PYTHON%" goto run
set "QQFARM_PYTHON=py -3"
py -3 -c "import sys; sys.exit(sys.version_info < (3, 12))" >nul 2>&1
if not errorlevel 1 goto run
set "QQFARM_PYTHON=python"
python -c "import sys; sys.exit(sys.version_info < (3, 12))" >nul 2>&1
if not errorlevel 1 goto run
echo Install Python 3.12 or newer from https://www.python.org/downloads/ and try again.
set "QQFARM_EXIT=1"
goto finish
:run
%QQFARM_PYTHON% scripts\start_local.py %*
set "QQFARM_EXIT=%errorlevel%"
:finish
if not "%QQFARM_EXIT%"=="0" if "%~1"=="" pause
popd
exit /b %QQFARM_EXIT%
