!macro customInstall
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\shell\open\command" "" '"$INSTDIR\TinyNote.exe" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".txt" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".md" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".js" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".jsx" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".ts" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".tsx" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".json" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".html" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".css" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".py" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".go" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".rb" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".rs" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".java" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".c" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".cpp" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".h" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".yaml" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".yml" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".xml" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".sh" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".toml" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".sql" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".graphql" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".vue" ""
  WriteRegStr HKLM "Software\Classes\Applications\TinyNote.exe\SupportedTypes" ".svelte" ""

  WriteRegStr HKLM "Software\Classes\*\shell\Open with TinyNote\command" "" '"$INSTDIR\TinyNote.exe" "%1"'
  WriteRegStr HKLM "Software\Classes\*\shell\Open with TinyNote" "Icon" '"$INSTDIR\TinyNote.exe"'

  WriteRegStr HKLM "Software\Classes\Directory\shell\Open with TinyNote\command" "" '"$INSTDIR\TinyNote.exe" "%1"'
  WriteRegStr HKLM "Software\Classes\Directory\shell\Open with TinyNote" "Icon" '"$INSTDIR\TinyNote.exe"'
!macroend

!macro customUnInstall
  DeleteRegKey HKLM "Software\Classes\Applications\TinyNote.exe"
  DeleteRegKey HKLM "Software\Classes\*\shell\Open with TinyNote"
  DeleteRegKey HKLM "Software\Classes\Directory\shell\Open with TinyNote"
!macroend
