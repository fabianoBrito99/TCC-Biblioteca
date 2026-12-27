@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

echo Instalando a ponte MyKids Zebra...
echo Nao e necessario instalar Node.js ou Python.
echo.

set "INSTALLDIR=%LOCALAPPDATA%\MyKidsZebra"
if not exist "%INSTALLDIR%" mkdir "%INSTALLDIR%"
if not exist "%INSTALLDIR%" goto :install_error

copy /Y "%~dp0zebra_bridge.ps1" "%INSTALLDIR%\zebra_bridge.ps1" >nul || goto :copy_error
copy /Y "%~dp0send_zpl.ps1" "%INSTALLDIR%\send_zpl.ps1" >nul || goto :copy_error
copy /Y "%~dp0start_zebra_bridge.bat" "%INSTALLDIR%\start_zebra_bridge.bat" >nul || goto :copy_error

set "BRIDGETOKEN="
if exist "%INSTALLDIR%\bridge_token.txt" (
  echo Pareamento existente encontrado.
  set /p "BRIDGETOKEN=Cole um novo codigo ou pressione ENTER para manter o atual: "
  if not "!BRIDGETOKEN!"=="" >"%INSTALLDIR%\bridge_token.txt" echo(!BRIDGETOKEN!
) else (
  set /p "BRIDGETOKEN=Cole o codigo de pareamento mostrado no MyKids: "
  if "!BRIDGETOKEN!"=="" (
    echo O codigo de pareamento e obrigatorio.
    pause
    exit /b 1
  )
  >"%INSTALLDIR%\bridge_token.txt" echo(!BRIDGETOKEN!
)
if "!BRIDGETOKEN!"=="" set /p "BRIDGETOKEN="<"%INSTALLDIR%\bridge_token.txt"

set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
>"%STARTUP%\MyKids Zebra Bridge.cmd" echo @echo off
>>"%STARTUP%\MyKids Zebra Bridge.cmd" echo start "" /min "%INSTALLDIR%\start_zebra_bridge.bat"
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v "MyKidsZebraBridge" /f >nul 2>&1

reg add "HKCU\Software\Classes\mykids-zebra" /ve /d "URL:MyKids Zebra Bridge" /f >nul
reg add "HKCU\Software\Classes\mykids-zebra" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\mykids-zebra\shell\open\command" /ve /d "cmd.exe /d /c start \"\" /min \"%INSTALLDIR%\start_zebra_bridge.bat\"" /f >nul

echo Ponte configurada para iniciar automaticamente com o Windows.
echo Iniciando e procurando a Zebra USB agora...
start "" /min "%INSTALLDIR%\start_zebra_bridge.bat"
timeout /t 3 /nobreak >nul

curl.exe --fail --silent --show-error --max-time 8 -X POST -H "X-Bridge-Token: !BRIDGETOKEN!" "http://127.0.0.1:9123/reconnect" >nul 2>&1

echo.
echo A ponte permanecera em segundo plano e recuperara a conexao sem precisar de F5.
echo Ao clicar em Zebra no MyKids, ela tambem tenta iniciar e redetectar a impressora.
echo Se a impressora nao aparecer, confirme se o driver Zebra esta instalado e o cabo USB esta conectado.
pause
exit /b 0

:copy_error
echo Nao foi possivel atualizar os arquivos da ponte. Feche programas que estejam usando a pasta e tente novamente.
pause
exit /b 1

:install_error
echo Nao foi possivel criar a pasta de instalacao %INSTALLDIR%.
pause
exit /b 1
