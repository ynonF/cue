; Cue custom NSIS installer hooks.
;
; Flow:
; 1. Check for Ollama and install it if missing.
; 2. Write pull-model.bat into the installed resources folder.
; 3. Pull qwen3-vl:2b when missing, then launch Cue.
; 4. Register Cue for user startup.

!macro customInstall

  SetDetailsPrint both

  DetailPrint "Checking for Ollama..."

  IfFileExists "$LOCALAPPDATA\Programs\Ollama\ollama.exe" phase2 try_path

  try_path:
    nsExec::ExecToStack 'cmd /c "where ollama >nul 2>&1"'
    Pop $R0
    IntCmp $R0 0 phase2 download_ollama download_ollama

  download_ollama:
    DetailPrint "Downloading Ollama..."
    nsExec::ExecToStack 'cmd /c "curl -L -o "$TEMP\OllamaSetup.exe" https://ollama.com/download/OllamaSetup.exe"'
    Pop $R0
    IntCmp $R0 0 run_ollama_installer dl_failed dl_failed

  dl_failed:
    MessageBox MB_ICONEXCLAMATION|MB_OK "Could not download Ollama.$\r$\nInstall it manually from https://ollama.com, then run: ollama pull qwen3-vl:2b"
    Goto phase2

  run_ollama_installer:
    DetailPrint "Installing Ollama..."
    ExecWait '"$TEMP\OllamaSetup.exe"' $R0
    Delete "$TEMP\OllamaSetup.exe"
    DetailPrint "Ollama installer finished."
    Goto phase2

  phase2:
  DetailPrint "Writing model setup script..."

  FileOpen $9 "$INSTDIR\resources\pull-model.bat" w
  FileWrite $9 "@echo off$\r$\n"
  FileWrite $9 "title Cue - AI Model Setup$\r$\n"
  FileWrite $9 "color 0E$\r$\n"
  FileWrite $9 "echo.$\r$\n"
  FileWrite $9 "echo  ===========================================$\r$\n"
  FileWrite $9 "echo    Cue ^| First-Run AI Model Download$\r$\n"
  FileWrite $9 "echo  ===========================================$\r$\n"
  FileWrite $9 "echo.$\r$\n"
  FileWrite $9 "echo  Model : qwen3-vl:2b$\r$\n"
  FileWrite $9 "echo  Size  : ~1.9 GB  (one-time download)$\r$\n"
  FileWrite $9 "echo  Do NOT close this window.$\r$\n"
  FileWrite $9 "echo.$\r$\n"
  FileWrite $9 ":wait_svc$\r$\n"
  FileWrite $9 "ollama list >nul 2>&1$\r$\n"
  FileWrite $9 "if not errorlevel 1 goto pull$\r$\n"
  FileWrite $9 "echo  Waiting for Ollama service...$\r$\n"
  FileWrite $9 "start /B $\"$\" $\"$LOCALAPPDATA\Programs\Ollama\ollama.exe$\" serve >nul 2>&1$\r$\n"
  FileWrite $9 "timeout /t 4 /nobreak >nul$\r$\n"
  FileWrite $9 "goto wait_svc$\r$\n"
  FileWrite $9 ":pull$\r$\n"
  FileWrite $9 "echo  Downloading model - this takes several minutes...$\r$\n"
  FileWrite $9 "echo.$\r$\n"
  FileWrite $9 "ollama pull qwen3-vl:2b$\r$\n"
  FileWrite $9 "if errorlevel 1 ($\r$\n"
  FileWrite $9 "  echo.$\r$\n"
  FileWrite $9 "  echo  Download failed. To retry: ollama pull qwen3-vl:2b$\r$\n"
  FileWrite $9 "  pause$\r$\n"
  FileWrite $9 "  exit /b 1$\r$\n"
  FileWrite $9 ")$\r$\n"
  FileWrite $9 "echo.$\r$\n"
  FileWrite $9 "echo  ===========================================$\r$\n"
  FileWrite $9 "echo    Done! Launching Cue...$\r$\n"
  FileWrite $9 "echo  ===========================================$\r$\n"
  FileWrite $9 "timeout /t 2 /nobreak >nul$\r$\n"
  FileWrite $9 "start $\"$\" $\"$INSTDIR\Cue.exe$\"$\r$\n"
  FileWrite $9 "exit$\r$\n"
  FileClose $9

  DetailPrint "Checking if model is already downloaded..."
  nsExec::ExecToStack 'cmd /c "ollama list 2>nul | findstr /i /c:qwen3-vl:2b >nul"'
  Pop $R0
  IntCmp $R0 0 launch_cue start_pull start_pull

  start_pull:
    DetailPrint "Starting model download..."
    Exec 'cmd /k "$INSTDIR\resources\pull-model.bat"'
    MessageBox MB_ICONINFORMATION|MB_OK \
      "Almost done!$\r$\n$\r$\nThe AI model (qwen3-vl:2b, ~1.9 GB) is downloading$\r$\nin the console window that just opened.$\r$\n$\r$\nCue will launch automatically when the download finishes.$\r$\nDo NOT close the console window."
    Goto done

  launch_cue:
    DetailPrint "Model already present. Launching Cue..."
    Exec '"$INSTDIR\Cue.exe"'

  done:
    DetailPrint "Registering Cue for Windows startup..."
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Cue" '"$INSTDIR\Cue.exe"'

!macroend

!macro customUnInstall
  Delete "$INSTDIR\resources\pull-model.bat"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Cue"
!macroend
