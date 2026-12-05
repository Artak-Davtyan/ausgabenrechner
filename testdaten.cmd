@echo off
rem Legt das Testkonto mit Beispielausgaben an. Mit "testdaten.cmd --loeschen" wieder leeren.
node "%~dp0scripts\testdaten.mjs" %*
pause
