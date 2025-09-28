cd %~dp0
set JAVA_HOME=%~dp0jdk1.8.0_181
set PATH=%JAVA_HOME%\bin;%PATH%
gwb runServer -Dgw.port=8980