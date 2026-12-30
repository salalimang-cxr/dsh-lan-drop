import { execFile, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { apiError } from './protocol.js'

const execFileAsync = promisify(execFile)
const PORT = 53319
// Permission probes can spawn PowerShell on Windows. Keep them infrequent;
// the UI can still force a check with /api/access/check.
const CACHE_TTL_MS = 10 * 60 * 1000
const PROBE_SCRIPT = fileURLToPath(new URL('../scripts/windows-firewall-probe.ps1', import.meta.url))
const FIX_SCRIPT = fileURLToPath(new URL('../scripts/windows-firewall-fix.ps1', import.meta.url))

function asArray(value) {
  if (Array.isArray(value)) return value
  return value === undefined || value === null ? [] : [value]
}

function profileCovers(ruleProfile, category) {
  const profiles = String(ruleProfile || '').toLowerCase().split(',').map((value) => value.trim())
  return profiles.includes('any') || profiles.includes(category.toLowerCase())
}

function ruleProtocols(rule) {
  const protocol = String(rule.protocol || '').toLowerCase()
  if (protocol === 'any') return ['tcp', 'udp']
  return protocol === 'tcp' || protocol === 'udp' ? [protocol] : []
}

function portCoversPort(rule) {
  const ports = asArray(rule.localPort)
    .flatMap((value) => String(value).split(','))
    .map((value) => value.trim().toLowerCase())
  for (const value of ports) {
    if (value === 'any' || value === String(PORT)) return true
    const range = /^(\d+)-(\d+)$/.exec(value)
    if (range && Number(range[1]) <= PORT && PORT <= Number(range[2])) return true
  }
  return false
}

function programCovers(ruleProgram, targetExe) {
  const program = String(ruleProgram || '').trim().toLowerCase()
  return !program || program === 'any' || program === String(targetExe || '').trim().toLowerCase()
}

function normalizeCategory(value) {
  const category = String(value || '').toLowerCase()
  if (category === 'domainauthenticated' || category === 'domain') return 'domain'
  if (category === 'private') return 'private'
  if (category === 'public') return 'public'
  return category
}

function uniqueRuleNames(rules) {
  return new Set(rules.map((rule) => String(rule.name || '').trim()).filter(Boolean)).size
}

/**
 * Evaluate the JSON from windows-firewall-probe.ps1 without needing Windows
 * itself, so the permission policy can be unit tested on every platform.
 */
export function evaluateWindowsProbe(raw, options = {}) {
  const targetExe = options.targetExe || raw.targetExe || ''
  const profiles = asArray(raw.profiles)
  const connections = asArray(raw.connections)
  const allRules = [...asArray(raw.programRules), ...asArray(raw.portRules)]
  const profileByName = new Map(profiles.map((profile) => [String(profile.name || '').toLowerCase(), profile]))
  const categories = [...new Set(connections.map((item) => normalizeCategory(item.category)).filter(Boolean))]
  if (categories.length === 0) categories.push('private')
  const relevantCategories = categories.some((category) => category !== 'public')
    ? categories.filter((category) => category !== 'public')
    : categories

  function ruleMatches(rule, protocol, category, action) {
    if (String(rule.action || '').toLowerCase() !== action) return false
    if (!profileCovers(rule.profile, category)) return false
    if (!ruleProtocols(rule).includes(protocol)) return false
    if (!portCoversPort(rule)) return false
    if (!programCovers(rule.program, targetExe)) return false
    return true
  }

  function evaluateProtocol(protocol, category) {
    if (allRules.some((rule) => ruleMatches(rule, protocol, category, 'block'))) {
      return { allowed: false, reason: 'BLOCK_RULE' }
    }
    if (allRules.some((rule) => ruleMatches(rule, protocol, category, 'allow'))) {
      return { allowed: true, reason: 'ALLOW_RULE' }
    }
    const profile = profileByName.get(category)
    if (profile && String(profile.defaultInbound || '').toLowerCase() === 'allow') {
      return { allowed: true, reason: 'DEFAULT_ALLOW' }
    }
    return { allowed: false, reason: 'NO_ALLOW_RULE' }
  }

  function evaluateCategory(category) {
    const profile = profileByName.get(category)
    if (profile && profile.enabled === false) {
      return {
        allowed: true,
        reason: 'FIREWALL_DISABLED',
        tcp: { allowed: true, reason: 'FIREWALL_DISABLED' },
        udp: { allowed: true, reason: 'FIREWALL_DISABLED' },
      }
    }
    const tcp = evaluateProtocol('tcp', category)
    const udp = evaluateProtocol('udp', category)
    const allowed = tcp.allowed && udp.allowed
    let reason = 'ALLOW_RULE'
    if (!allowed) {
      reason = tcp.reason === 'BLOCK_RULE' || udp.reason === 'BLOCK_RULE' ? 'BLOCK_RULE' : 'NO_ALLOW_RULE'
    } else if (tcp.reason === 'DEFAULT_ALLOW' && udp.reason === 'DEFAULT_ALLOW') {
      reason = 'DEFAULT_ALLOW'
    }
    return { allowed, reason, tcp, udp }
  }

  const byCategory = Object.fromEntries(relevantCategories.map((category) => [category, evaluateCategory(category)]))
  const allowed = relevantCategories.some((category) => byCategory[category].allowed)
  const firstBlocked = relevantCategories.map((category) => byCategory[category]).find((item) => !item.allowed)
  const blockedProtocols = []
  const missingProtocols = []
  if (firstBlocked) {
    if (!firstBlocked.tcp.allowed) {
      blockedProtocols.push('tcp')
      if (firstBlocked.tcp.reason === 'NO_ALLOW_RULE') missingProtocols.push('tcp')
    }
    if (!firstBlocked.udp.allowed) {
      blockedProtocols.push('udp')
      if (firstBlocked.udp.reason === 'NO_ALLOW_RULE') missingProtocols.push('udp')
    }
  }
  const matchingRules = allRules.filter((rule) => (
    profileCovers(rule.profile, relevantCategories[0])
    && portCoversPort(rule)
    && programCovers(rule.program, targetExe)
    && ruleProtocols(rule).some((protocol) => ['tcp', 'udp'].includes(protocol))
  ))
  const blockRuleCount = uniqueRuleNames(matchingRules.filter((rule) => String(rule.action).toLowerCase() === 'block'))
  const allowRuleCount = uniqueRuleNames(matchingRules.filter((rule) => String(rule.action).toLowerCase() === 'allow'))
  const reason = allowed
    ? (Object.values(byCategory).some((item) => item.allowed && item.reason === 'FIREWALL_DISABLED') ? 'FIREWALL_DISABLED' : 'ALLOWED')
    : (firstBlocked ? firstBlocked.reason : 'NO_ALLOW_RULE')
  return {
    probeOk: true,
    status: allowed ? 'allowed' : 'needs-permission',
    allowed,
    reason,
    activeCategories: categories,
    relevantCategories,
    blockRuleCount,
    allowRuleCount,
    blockedProtocols,
    missingProtocols,
    firewallProfiles: profiles.map((profile) => ({
      name: String(profile.name || ''),
      enabled: profile.enabled !== false,
      defaultInbound: String(profile.defaultInbound || ''),
    })),
    connectionNames: connections.map((item) => String(item.name || item.interface || '')).filter(Boolean),
    targetExe,
  }
}

export class AccessManager {
  constructor(options = {}) {
    this.platform = options.platform || process.platform
    this.appPath = options.appPath || process.execPath
    this.helperPath = options.helperPath || FIX_SCRIPT
    this.probeScript = options.probeScript || PROBE_SCRIPT
    this.lastProbe = null
    this.lastProbeAt = 0
    this.inflight = null
  }

  async probe(options = {}) {
    const force = options.force === true
    if (!force && this.lastProbe && Date.now() - this.lastProbeAt < CACHE_TTL_MS) return this.lastProbe
    if (this.inflight) {
      if (!force) return this.inflight
      try { await this.inflight } catch {}
    }
    const run = this.runProbe().then((result) => {
      this.lastProbe = result
      this.lastProbeAt = Date.now()
      return result
    }).finally(() => { if (this.inflight === run) this.inflight = null })
    this.inflight = run
    return run
  }

  async runProbe() {
    if (this.platform === 'win32') return this.probeWindows()
    if (this.platform === 'darwin') return this.probeMac()
    return {
      platform: this.platform,
      probeOk: false,
      status: 'unknown',
      reason: 'UNSUPPORTED_PLATFORM',
      canAutoFix: false,
      canOpenSettings: false,
      requiresConfirmation: true,
      checkedAt: Date.now(),
    }
  }

  async probeWindows() {
    try {
      const { stdout } = await execFileAsync('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        this.probeScript,
        '-TargetExe',
        this.appPath,
      ], { timeout: 12000, windowsHide: true, maxBuffer: 2 * 1024 * 1024, encoding: 'utf8' })
      const text = String(stdout || '').trim()
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start < 0 || end <= start) throw new Error('The firewall probe returned no JSON.')
      const raw = JSON.parse(text.slice(start, end + 1))
      return {
        platform: 'win32',
        canAutoFix: true,
        canOpenSettings: true,
        requiresConfirmation: false,
        checkedAt: Date.now(),
        ...evaluateWindowsProbe(raw, { targetExe: this.appPath }),
      }
    } catch (error) {
      return {
        platform: 'win32',
        probeOk: false,
        status: 'unknown',
        reason: 'PROBE_FAILED',
        canAutoFix: true,
        canOpenSettings: true,
        requiresConfirmation: true,
        checkedAt: Date.now(),
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  async probeMac() {
    try {
      const { stdout, stderr } = await execFileAsync('/usr/libexec/ApplicationFirewall/socketfilterfw', [
        '--getglobalstate',
      ], { timeout: 5000, encoding: 'utf8' })
      const text = `${stdout || ''}\n${stderr || ''}`
      const match = /State\s*=\s*(\d+)/i.exec(text)
      const state = match ? Number(match[1]) : null
      return {
        platform: 'darwin',
        probeOk: state !== null,
        status: state === 2 ? 'blocked' : 'needs-permission',
        reason: state === 2 ? 'FIREWALL_BLOCK_ALL' : state === 1 ? 'FIREWALL_ENABLED' : 'LOCAL_NETWORK_PERMISSION',
        firewallState: state,
        firewallEnabled: state !== null && state !== 0,
        canAutoFix: false,
        canOpenSettings: true,
        requiresConfirmation: true,
        checkedAt: Date.now(),
      }
    } catch (error) {
      return {
        platform: 'darwin',
        probeOk: false,
        status: 'unknown',
        reason: 'PROBE_FAILED',
        firewallState: null,
        firewallEnabled: null,
        canAutoFix: false,
        canOpenSettings: true,
        requiresConfirmation: true,
        checkedAt: Date.now(),
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  async openSettings(target) {
    const normalized = target === 'firewall' ? 'firewall' : target === 'localNetwork' ? 'localNetwork' : ''
    if (!normalized) throw apiError('INVALID_REQUEST', 'Unknown permission settings target.', 400)
    if (this.platform === 'darwin') {
      const urls = {
        localNetwork: 'x-apple.systempreferences:com.apple.preference.security?Privacy_LocalNetwork',
        firewall: 'x-apple.systempreferences:com.apple.preference.security?Firewall',
      }
      try {
        await execFileAsync('open', [urls[normalized]], { timeout: 5000, encoding: 'utf8' })
      } catch (error) {
        throw apiError('ACCESS_OPEN_FAILED', 'Could not open macOS System Settings.', 500)
      }
      return
    }
    if (this.platform === 'win32') {
      if (normalized !== 'firewall') throw apiError('ACCESS_UNSUPPORTED', 'Windows only has a firewall settings shortcut.', 400)
      try {
        const child = spawn('powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          "Start-Process 'windowsdefender://network'",
        ], { windowsHide: true, stdio: 'ignore', detached: true })
        child.on('error', () => {})
        child.unref()
      } catch {
        throw apiError('ACCESS_OPEN_FAILED', 'Could not open Windows Security.', 500)
      }
      return
    }
    throw apiError('ACCESS_UNSUPPORTED', 'No permission settings shortcut is available on this platform.', 400)
  }

  async fixWindowsFirewall() {
    if (this.platform !== 'win32') {
      throw apiError('ACCESS_UNSUPPORTED', 'Automatic firewall repair is only available on Windows.', 400)
    }
    await new Promise((resolve, reject) => {
      let settled = false
      const finish = (error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (error) reject(error)
        else resolve()
      }
      let child
      try {
        child = spawn('powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          this.helperPath,
          '-TargetExe',
          this.appPath,
        ], { windowsHide: true, stdio: 'ignore' })
      } catch (error) {
        reject(apiError('ACCESS_FIX_FAILED', 'Could not start the Windows firewall helper.', 500))
        return
      }
      const timer = setTimeout(() => {
        try { child.kill() } catch {}
        finish(apiError('ACCESS_FIX_TIMEOUT', 'Timed out waiting for administrator approval.', 504))
      }, 120000)
      child.once('error', () => finish(apiError('ACCESS_FIX_FAILED', 'Could not start the Windows firewall helper.', 500)))
      child.once('exit', (code) => {
        if (code === 0) finish()
        else if (code === 1223) finish(apiError('ACCESS_ELEVATION_CANCELED', 'Administrator approval was canceled.', 409))
        else finish(apiError('ACCESS_FIX_FAILED', `The Windows firewall helper exited with code ${code}.`, 500))
      })
    })
  }
}

/**
 * Combine the raw OS probe with the explicit macOS/generic acknowledgement.
 * Windows with a readable firewall state is decided by the OS rules, not by
 * a click-through that could claim permission which is actually blocked.
 */
export function finalizeAccess(raw, acknowledged) {
  const base = {
    checkedAt: Date.now(),
    canAutoFix: false,
    canOpenSettings: false,
    requiresConfirmation: false,
    probeOk: false,
    ...raw,
  }
  if (base.platform === 'win32') {
    if (base.probeOk) {
      return {
        ...base,
        acknowledged: acknowledged === true,
        ready: base.allowed === true,
        status: base.allowed === true ? 'allowed' : 'needs-permission',
      }
    }
    return {
      ...base,
      acknowledged: acknowledged === true,
      ready: acknowledged === true,
      status: acknowledged === true ? 'acknowledged' : 'unknown',
    }
  }
  if (base.platform === 'darwin') {
    if (base.firewallState === 2) {
      return { ...base, acknowledged: acknowledged === true, ready: false, status: 'blocked' }
    }
    if (acknowledged === true) {
      return { ...base, acknowledged: true, ready: true, status: 'acknowledged' }
    }
    return {
      ...base,
      acknowledged: false,
      ready: false,
      status: base.probeOk ? 'needs-permission' : 'unknown',
    }
  }
  return {
    ...base,
    acknowledged: acknowledged === true,
    ready: acknowledged === true,
    status: acknowledged === true ? 'acknowledged' : 'unknown',
  }
}

export const ACCESS_CHECKING_STATE = Object.freeze({
  platform: process.platform,
  probeOk: false,
  status: 'checking',
  ready: false,
  reason: 'CHECKING',
  canAutoFix: process.platform === 'win32',
  canOpenSettings: process.platform === 'darwin' || process.platform === 'win32',
  requiresConfirmation: process.platform !== 'win32',
  acknowledged: false,
  checkedAt: 0,
})
