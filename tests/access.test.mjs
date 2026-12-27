import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluateWindowsProbe, finalizeAccess } from '../lib/access.js'

const targetExe = 'D:\\deepseek\\DeepSeek Harness.exe'

function sample(overrides = {}) {
  return {
    targetExe,
    profiles: [
      { name: 'Domain', enabled: true, defaultInbound: 'Block' },
      { name: 'Private', enabled: true, defaultInbound: 'Block' },
      { name: 'Public', enabled: true, defaultInbound: 'Block' },
    ],
    connections: [
      { name: 'Home Wi-Fi', interface: 'WLAN', category: 'Private' },
      { name: 'UU P2P', interface: 'UU P2P LAN Play', category: 'Public' },
    ],
    programRules: [],
    portRules: [],
    ...overrides,
  }
}

function rule(protocol, action, overrides = {}) {
  return {
    name: `DSH LAN Drop ${protocol} 53319`,
    action,
    profile: 'Any',
    protocol,
    localPort: ['53319'],
    program: targetExe,
    ...overrides,
  }
}

test('Windows probe marks explicit inbound block rules as blocking even when a port allow exists', () => {
  const blocked = evaluateWindowsProbe(sample({
    programRules: [
      rule('TCP', 'Block', { name: 'TCP Query User{one}', localPort: ['Any'] }),
      rule('UDP', 'Block', { name: 'UDP Query User{two}', localPort: ['Any'] }),
    ],
    portRules: [rule('TCP', 'Allow'), rule('UDP', 'Allow')],
  }), { targetExe })
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.status, 'needs-permission')
  assert.equal(blocked.reason, 'BLOCK_RULE')
  assert.deepEqual(blocked.blockedProtocols, ['tcp', 'udp'])
  assert.equal(blocked.blockRuleCount, 2)
  assert.deepEqual(blocked.relevantCategories, ['private'])
})

test('Windows probe requires both TCP and UDP allow rules on an applicable profile', () => {
  const none = evaluateWindowsProbe(sample(), { targetExe })
  assert.equal(none.allowed, false)
  assert.equal(none.reason, 'NO_ALLOW_RULE')
  assert.deepEqual(none.missingProtocols, ['tcp', 'udp'])

  const onlyTcp = evaluateWindowsProbe(sample({ portRules: [rule('TCP', 'Allow')] }), { targetExe })
  assert.equal(onlyTcp.allowed, false)
  assert.equal(onlyTcp.reason, 'NO_ALLOW_RULE')
  assert.deepEqual(onlyTcp.blockedProtocols, ['udp'])
  assert.deepEqual(onlyTcp.missingProtocols, ['udp'])

  const both = evaluateWindowsProbe(sample({ portRules: [rule('TCP', 'Allow'), rule('UDP', 'Allow')] }), { targetExe })
  assert.equal(both.allowed, true)
  assert.equal(both.status, 'allowed')
  assert.equal(both.reason, 'ALLOWED')
  assert.deepEqual(both.blockedProtocols, [])
  assert.equal(both.allowRuleCount, 2)
})

test('Windows probe respects profile, protocol, port, and program scope', () => {
  const wrongProfile = evaluateWindowsProbe(sample({
    portRules: [rule('TCP', 'Allow', { profile: 'Public' }), rule('UDP', 'Allow', { profile: 'Public' })],
  }), { targetExe })
  assert.equal(wrongProfile.allowed, false)
  assert.equal(wrongProfile.reason, 'NO_ALLOW_RULE')

  const wrongProgram = evaluateWindowsProbe(sample({
    portRules: [rule('TCP', 'Allow', { program: 'C:\\Other\\app.exe' }), rule('UDP', 'Allow', { program: 'C:\\Other\\app.exe' })],
  }), { targetExe })
  assert.equal(wrongProgram.allowed, false)

  const anyProgramAndPort = evaluateWindowsProbe(sample({
    portRules: [
      rule('Any', 'Allow', { localPort: ['Any'], program: '' }),
    ],
  }), { targetExe })
  assert.equal(anyProgramAndPort.allowed, true)

  const disabled = evaluateWindowsProbe(sample({
    profiles: [
      { name: 'Private', enabled: false, defaultInbound: 'Block' },
    ],
    programRules: [rule('TCP', 'Block', { localPort: ['Any'] }), rule('UDP', 'Block', { localPort: ['Any'] })],
  }), { targetExe })
  assert.equal(disabled.allowed, true)
  assert.equal(disabled.reason, 'FIREWALL_DISABLED')
})

test('macOS requires explicit confirmation but Firewall block-all cannot be click-through', () => {
  const needsPermission = {
    platform: 'darwin',
    probeOk: true,
    status: 'needs-permission',
    reason: 'LOCAL_NETWORK_PERMISSION',
    firewallState: 0,
    firewallEnabled: false,
    canAutoFix: false,
    canOpenSettings: true,
    requiresConfirmation: true,
  }
  assert.equal(finalizeAccess(needsPermission, false).ready, false)
  const confirmed = finalizeAccess(needsPermission, true)
  assert.equal(confirmed.ready, true)
  assert.equal(confirmed.status, 'acknowledged')
  assert.equal(finalizeAccess(needsPermission, true).acknowledged, true)

  const blockAll = { ...needsPermission, status: 'blocked', firewallState: 2, firewallEnabled: true }
  const stillBlocked = finalizeAccess(blockAll, true)
  assert.equal(stillBlocked.ready, false)
  assert.equal(stillBlocked.status, 'blocked')
})

test('unreadable Windows firewall state can only be passed by explicit acknowledgement', () => {
  const raw = { platform: 'win32', probeOk: false, status: 'unknown', reason: 'PROBE_FAILED', canAutoFix: true, canOpenSettings: true }
  assert.equal(finalizeAccess(raw, false).ready, false)
  assert.equal(finalizeAccess(raw, false).status, 'unknown')
  assert.equal(finalizeAccess(raw, true).ready, true)
  assert.equal(finalizeAccess(raw, true).status, 'acknowledged')

  const allowed = { platform: 'win32', probeOk: true, allowed: true, status: 'allowed', reason: 'ALLOWED', canAutoFix: true, canOpenSettings: true }
  assert.equal(finalizeAccess(allowed, false).ready, true)
  assert.equal(finalizeAccess(allowed, false).status, 'allowed')
})
