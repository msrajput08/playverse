@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || goto missing
where mvn >nul 2>nul || goto missing
where java >nul 2>nul || goto missing
if exist target\playverse-0.1.0.jar if not "%~1"=="rebuild" goto launch
pushd web
call npm ci || goto failed
call npm test || goto failed
call npm run build || goto failed
popd
call mvn clean package || goto failed
:launch
echo Open http://localhost:8080 when Playverse has started. Press Ctrl+C to stop.
java -jar target\playverse-0.1.0.jar --server.address=127.0.0.1
if errorlevel 1 goto failed
exit /b
:missing
echo Install JDK 21, Node.js 24, and Apache Maven 3.9, then reopen this window.
:failed
pause
exit /b 1
