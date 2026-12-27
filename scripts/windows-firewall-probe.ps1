param(
  [Parameter(Mandatory = $true)]
  [string]$TargetExe
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$WarningPreference = 'SilentlyContinue'

function Convert-LocalPort {
  param($Value)
  return @($Value | ForEach-Object { [string]$_ })
}

$profiles = @(Get-NetFirewallProfile | ForEach-Object {
  [ordered]@{
    name = [string]$_.Name
    enabled = ([string]$_.Enabled -match '^(True|1)$')
    defaultInbound = [string]$_.DefaultInboundAction
  }
})

$connections = @(Get-NetConnectionProfile | ForEach-Object {
  [ordered]@{
    name = [string]$_.Name
    interface = [string]$_.InterfaceAlias
    category = [string]$_.NetworkCategory
  }
})

$appFilters = @(Get-NetFirewallApplicationFilter | Where-Object {
  $_.Program -and $_.Program.Trim() -ieq $TargetExe
})

$programRules = @()
foreach ($appFilter in $appFilters) {
  $rules = @(Get-NetFirewallRule -AssociatedNetFirewallApplicationFilter $appFilter -ErrorAction SilentlyContinue)
  foreach ($rule in $rules) {
    if ([string]$rule.Direction -ne 'Inbound' -or [string]$rule.Enabled -notmatch '^(True|1)$') { continue }
    $portFilter = $rule | Get-NetFirewallPortFilter -ErrorAction SilentlyContinue
    $programRules += [ordered]@{
      name = [string]$rule.DisplayName
      action = [string]$rule.Action
      profile = [string]$rule.Profile
      protocol = [string]$portFilter.Protocol
      localPort = @(Convert-LocalPort $portFilter.LocalPort)
      program = [string]$appFilter.Program
    }
  }
}

$portRules = @()
$portFilters = @(Get-NetFirewallPortFilter -ErrorAction SilentlyContinue | Where-Object {
  @(Convert-LocalPort $_.LocalPort) -contains '53319'
})
foreach ($portFilter in $portFilters) {
  $rules = @(Get-NetFirewallRule -AssociatedNetFirewallPortFilter $portFilter -ErrorAction SilentlyContinue)
  foreach ($rule in $rules) {
    if ([string]$rule.Direction -ne 'Inbound' -or [string]$rule.Enabled -notmatch '^(True|1)$') { continue }
    $appFilter = $rule | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue
    $portRules += [ordered]@{
      name = [string]$rule.DisplayName
      action = [string]$rule.Action
      profile = [string]$rule.Profile
      protocol = [string]$portFilter.Protocol
      localPort = @(Convert-LocalPort $portFilter.LocalPort)
      program = [string]$appFilter.Program
    }
  }
}

[ordered]@{
  probeVersion = 1
  targetExe = $TargetExe
  profiles = $profiles
  connections = $connections
  programRules = $programRules
  portRules = $portRules
} | ConvertTo-Json -Depth 8 -Compress
