' Lança a app sem janela preta. Na 1.ª vez (instalação) mostra a janela para ver o progresso.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
raiz = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
primeira = Not fso.FolderExists(raiz & "\backend\.venv") Or Not fso.FolderExists(raiz & "\frontend\dist")
modo = 0
If primeira Then modo = 1
sh.CurrentDirectory = raiz
sh.Run "cmd /c """ & raiz & "\iniciar.bat""", modo, False
