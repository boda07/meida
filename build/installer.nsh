; Corre depois de initMultiUser e antes de uninstallOldVersion.
!macro customInit
  IfFileExists "$INSTDIR\resources\server\.env" 0 meida_env_done
  IfFileExists "$APPDATA\${APP_PACKAGE_NAME}\server.env" meida_env_done 0
  CreateDirectory "$APPDATA\${APP_PACKAGE_NAME}"
  Push $0
  System::Call 'kernel32::CopyFileW(w "$INSTDIR\resources\server\.env", w "$APPDATA\${APP_PACKAGE_NAME}\server.env", i 1) i.r0'
  StrCmp $0 0 meida_env_failed
  Pop $0
  Goto meida_env_done

  meida_env_failed:
    Pop $0
    MessageBox MB_OK|MB_ICONSTOP "Could not preserve the MEIDA server settings. The existing installation was kept." /SD IDOK
    Abort
  meida_env_done:
!macroend
