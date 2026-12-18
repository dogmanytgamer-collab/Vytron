# Verificacao pos-upgrade do Windows 10 (executar depois do upgrade)
# Uso: powershell -ExecutionPolicy Bypass -File verificar_pos_upgrade.ps1

$out = @()
$out += "=== VERIFICACAO POS-UPGRADE ==="
$out += "Data: " + (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")

$os = Get-CimInstance Win32_OperatingSystem
$out += "Windows: " + $os.Caption
$out += "Build: " + $os.BuildNumber
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$out += "DisplayVersion: " + $cv.DisplayVersion
$out += "UBR: " + $cv.UBR

$store = Get-AppxPackage -Name Microsoft.WindowsStore
if ($store) {
    $out += "Store versao: " + $store.Version
    $out += "Store status: " + $store.Status
} else {
    $out += "Store: NAO ENCONTRADO"
}

$out += "WebView2: " + (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv

$out | ForEach-Object { Write-Output $_ }
$out | Set-Content -Path (Join-Path $PSScriptRoot 'verificacao_pos_upgrade.log')
