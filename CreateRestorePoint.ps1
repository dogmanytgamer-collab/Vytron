# Cria ponto de restauração antes do upgrade do Windows 10 para 22H2
Checkpoint-Computer -Description "Backup antes do upgrade do Windows 10 para 22H2"
Write-Output "Checkpoint-Computer concluido"
Get-ComputerInfo | Select-Object CurrentBuild | Out-String | Write-Output
Set-Content -Path "C:\restorepoint.log" -Value ("Restore point criado em " + (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")) -Append
