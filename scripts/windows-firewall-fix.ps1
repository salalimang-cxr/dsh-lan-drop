param(
  [Parameter(Mandatory = $true)]
  [string]$TargetExe,
  [switch]$Elevated
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Test-Administrator {
  $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# The DSH UI runs without administrator rights. Launch a separate elevated
# PowerShell process so Windows itself shows the UAC consent prompt; never
# attempt to change firewall rules from the unprivileged process.
if (-not (Test-Administrator)) {
  $arguments = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}" -TargetExe "{1}" -Elevated' -f $PSCommandPath, $TargetExe
  try {
    $child = Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList $arguments -PassThru -Wait -ErrorAction Stop
    exit $child.ExitCode
  } catch {
    exit 1223
  }
}

try {
  if (-not (Test-Path -LiteralPath $TargetExe -PathType Leaf)) { exit 3 }

  # Remove only explicit inbound block rules that target this exact DSH binary.
  $appFilters = @(Get-NetFirewallApplicationFilter | Where-Object {
    $_.Program -and $_.Program.Trim() -ieq $TargetExe
  })
  foreach ($appFilter in $appFilters) {
    $rules = @(Get-NetFirewallRule -AssociatedNetFirewallApplicationFilter $appFilter -ErrorAction SilentlyContinue)
    foreach ($rule in $rules) {
      if ([string]$rule.Direction -eq 'Inbound' -and [string]$rule.Action -eq 'Block') {
        Remove-NetFirewallRule -Name $rule.Name -ErrorAction Stop
      }
    }
  }

  $specs = @(
    @{ DisplayName = 'DSH LAN Drop TCP 53319'; Protocol = 'TCP'; Description = 'Allow DeepSeek Harness LAN Drop peer transfers on TCP 53319.' },
    @{ DisplayName = 'DSH LAN Drop UDP 53319'; Protocol = 'UDP'; Description = 'Allow DeepSeek Harness LAN Drop device discovery on UDP 53319.' }
  )
  foreach ($spec in $specs) {
    $existing = @(Get-NetFirewallRule -DisplayName $spec.DisplayName -ErrorAction SilentlyContinue)
    foreach ($rule in $existing) { Remove-NetFirewallRule -Name $rule.Name -ErrorAction Stop }
    New-NetFirewallRule `
      -DisplayName $spec.DisplayName `
      -Description $spec.Description `
      -Direction Inbound `
      -Action Allow `
      -Protocol $spec.Protocol `
      -LocalPort 53319 `
      -Profile Any `
      -Program $TargetExe `
      -Enabled True | Out-Null
  }
  exit 0
} catch {
  exit 1
}
