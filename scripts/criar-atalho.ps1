$raiz = Split-Path -Parent $PSScriptRoot
$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Segundo Cérebro Clínico.lnk'))
$lnk.TargetPath = 'wscript.exe'
$lnk.Arguments = '"' + (Join-Path $PSScriptRoot 'Segundo-Cerebro.vbs') + '"'
$lnk.WorkingDirectory = $raiz
$lnk.IconLocation = (Join-Path $PSScriptRoot 'icone.ico')
$lnk.Description = 'Segundo Cérebro Clínico'
$lnk.Save()
Write-Host 'Atalho criado no Ambiente de Trabalho.'
