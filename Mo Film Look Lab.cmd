@echo off
rem Opens the app in its own window with Edge, or in the default browser if Edge is missing.
set "APP=%~dp0film-look-lab.html"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (start "" "%EDGE%" --app="file:///%APP:\=/%") else (start "" "%APP%")
