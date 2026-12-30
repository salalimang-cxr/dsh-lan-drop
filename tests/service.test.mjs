import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer as createHttpServer } from 'node:http'
import dgram from 'node:dgram'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { LanDropService } from '../lib/server.js'
import { computeAvatarHash } from '../lib/identity-store.js'
import { MAX_FILE_NAME_BYTES, PROTOCOL, PROTOCOL_VERSION, safeFileName, sanitizeDisplayName } from '../lib/protocol.js'

const IMAGE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(check, message = 'condition', timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const value = await check()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await delay(20)
  }
  throw lastError || new Error(`Timed out waiting for ${message}`)
}

async function managementServer(service) {
  const server = createHttpServer((req, res) => { void service.handleManagementRequest(req, res) })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  return {
    base: `http://127.0.0.1:${address.port}/__lan-drop`,
    close: () => new Promise((resolve) => {
      server.close(() => resolve())
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
    }),
  }
}

async function startInstance(t, displayName, extra = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-test-'))
  const service = new LanDropService({
    port: 0,
    udpPort: 0,
    enableDiscovery: false,
    accessMode: 'off',
    announceIntervalMs: 60000,
    dataDir: path.join(dir, 'data'),
    downloadDir: path.join(dir, 'downloads'),
    displayName,
    ...extra,
  })
  await service.start()
  assert.equal(service.fatalError, null)
  const manager = await managementServer(service)
  t.after(async () => {
    await manager.close()
    await service.stop()
    await rm(dir, { recursive: true, force: true })
  })
  return { service, base: manager.base, dir, name: displayName }
}

async function getState(instance) {
  const res = await fetch(`${instance.base}/api/state`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.ok, true)
  return body.state
}

async function postJson(instance, apiPath, payload = {}) {
  const res = await fetch(`${instance.base}${apiPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await res.json().catch(() => null)
  return { status: res.status, body }
}

async function sendFile(instance, peerId, name, bytes, mime = 'application/octet-stream') {
  const query = new URLSearchParams({ peerId, name, mime, size: String(bytes.length) })
  const res = await fetch(`${instance.base}/api/outgoing/file?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': mime },
    body: bytes,
  })
  const body = await res.json().catch(() => null)
  return { status: res.status, body }
}

function seedPeer(from, to) {
  from.service.learnPeer({
    id: to.service.id,
    name: to.service.name,
    address: '127.0.0.1',
    port: to.service.actualPort,
  })
}

test('protocol helpers keep display names and file names safe', () => {
  assert.equal(sanitizeDisplayName('  my\n PC  ', 'fallback'), 'my PC')
  assert.equal(sanitizeDisplayName('\u0000\u0007', 'fallback'), 'fallback')
  assert.equal(safeFileName('..\\..\\secret.txt', 'fallback'), 'secret.txt')
  assert.equal(safeFileName('../../secret.txt', 'fallback'), 'secret.txt')
  assert.equal(safeFileName('CON.txt', 'fallback'), '_CON.txt')
  assert.equal(safeFileName('a<b>c?.txt', 'fallback'), 'a_b_c_.txt')
  assert.equal(safeFileName('...', 'fallback'), 'fallback')
  const longChinese = safeFileName(`${'长'.repeat(300)}.txt`, 'fallback')
  assert.ok(Buffer.byteLength(longChinese, 'utf8') <= MAX_FILE_NAME_BYTES)
  assert.ok(longChinese.endsWith('.txt'))
  const longEmoji = safeFileName(`${'😀'.repeat(100)}.png`, 'fallback')
  assert.ok(Buffer.byteLength(longEmoji, 'utf8') <= MAX_FILE_NAME_BYTES)
  assert.ok(longEmoji.endsWith('.png'))
  const longAscii = safeFileName(`${'a'.repeat(300)}.txt`, 'fallback')
  assert.ok(longAscii.endsWith('.txt'))
  assert.ok(Array.from(longAscii).length <= MAX_FILE_NAME_BYTES)
})

test('text offers wait for consent, can be accepted, and can be declined', async (t) => {
  const a = await startInstance(t, '设备 A')
  const b = await startInstance(t, '设备 B')
  seedPeer(a, b)
  seedPeer(b, a)

  const text = '你好，LAN Drop！\n第二行。'
  const sent = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text })
  assert.equal(sent.status, 200)
  assert.equal(sent.body.transfer.status, 'waiting')
  const firstId = sent.body.transfer.id

  const pending = await waitFor(async () => {
    const state = await getState(b)
    return state.pendingIncoming.find((item) => item.id === firstId)
  }, 'pending text')
  assert.equal(pending.kind, 'text')
  assert.equal(pending.text, text)
  assert.equal(pending.fromName, '设备 A')
  assert.equal('token' in pending, false)
  assert.equal((await getState(b)).received.length, 0)

  const accepted = await postJson(b, `/api/incoming/${firstId}/accept`)
  assert.equal(accepted.status, 200)
  assert.equal(accepted.body.ok, true)
  let bState = await getState(b)
  assert.equal(bState.pendingIncoming.length, 0)
  assert.equal(bState.received[0].kind, 'text')
  assert.equal(bState.received[0].text, text)
  await waitFor(async () => {
    const state = await getState(a)
    return state.outgoing.find((item) => item.id === firstId && item.status === 'sent')
  }, 'text sent receipt')

  const second = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: '这一条会被拒绝' })
  assert.equal(second.status, 200)
  const secondId = second.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === secondId), 'second pending text')
  const declined = await postJson(b, `/api/incoming/${secondId}/decline`)
  assert.equal(declined.status, 200)
  await waitFor(async () => {
    const state = await getState(a)
    return state.outgoing.find((item) => item.id === secondId && item.status === 'declined')
  }, 'declined receipt')
  bState = await getState(b)
  assert.equal(bState.pendingIncoming.length, 0)
  assert.equal(bState.received.length, 1)
})

test('files are gated by consent, streamed with integrity checks, and never escape downloads', async (t) => {
  const a = await startInstance(t, '发送端')
  const b = await startInstance(t, '接收端')
  seedPeer(a, b)
  seedPeer(b, a)

  const bytes = randomBytes(2 * 1024 * 1024 + 17)
  const originalName = '..\\..\\报告 2026.bin'
  const sent = await sendFile(a, b.service.id, originalName, bytes)
  assert.equal(sent.status, 200, JSON.stringify(sent.body))
  assert.equal(sent.body.transfer.status, 'waiting')
  const id = sent.body.transfer.id
  const pending = await waitFor(async () => {
    const state = await getState(b)
    return state.pendingIncoming.find((item) => item.id === id)
  }, 'pending file')
  assert.equal(pending.name, '报告 2026.bin')
  assert.equal(pending.size, bytes.length)

  const out = a.service.outgoing.get(id)
  const early = await fetch(`http://127.0.0.1:${b.service.actualPort}/lan-drop/v1/uploads/${id}?token=${out.token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(bytes.length), 'X-Lan-Drop-Sha256': out.internal.sha256 },
    body: bytes,
  })
  assert.equal(early.status, 403)
  assert.equal((await early.json()).error.code, 'NOT_APPROVED')
  assert.equal((await getState(b)).received.length, 0)

  const accepted = await postJson(b, `/api/incoming/${id}/accept`)
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body))
  const received = await waitFor(async () => {
    const state = await getState(b)
    return state.received.find((item) => item.id === id)
  }, 'received file', 10000)
  assert.equal(received.name, '报告 2026.bin')
  assert.equal(received.size, bytes.length)
  assert.equal(path.dirname(received.savedPath), b.service.downloadDir)
  assert.deepEqual(await readFile(received.savedPath), bytes)
  assert.equal(existsSync(path.join(b.service.downloadDir, `.lan-drop-${id}.part`)), false)
  await waitFor(async () => {
    const state = await getState(a)
    return state.outgoing.find((item) => item.id === id && item.status === 'sent')
  }, 'file sent receipt', 10000)
  assert.equal((await getState(a)).outgoing.find((item) => item.id === id).progress, 100)

  const secondBytes = randomBytes(8192)
  const second = await sendFile(a, b.service.id, '报告 2026.bin', secondBytes)
  assert.equal(second.status, 200)
  const secondId = second.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === secondId), 'second pending file')
  assert.equal((await postJson(b, `/api/incoming/${secondId}/accept`)).status, 200)
  const secondReceived = await waitFor(async () => {
    const state = await getState(b)
    return state.received.find((item) => item.id === secondId)
  }, 'second received file')
  assert.equal(secondReceived.name, '报告 2026.bin')
  assert.equal(path.basename(secondReceived.savedPath), '报告 2026 (1).bin')
  assert.deepEqual(await readFile(secondReceived.savedPath), secondBytes)

  const movedDir = path.join(b.dir, 'moved-downloads')
  const moved = await postJson(b, '/api/settings', { downloadDir: movedDir })
  assert.equal(moved.status, 200, JSON.stringify(moved.body))
  assert.equal(moved.body.state.self.downloadDir, path.resolve(movedDir))
  const thirdBytes = randomBytes(4096)
  const third = await sendFile(a, b.service.id, 'moved.txt', thirdBytes, 'text/plain')
  assert.equal(third.status, 200)
  const thirdId = third.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === thirdId), 'third pending file')
  assert.equal((await postJson(b, `/api/incoming/${thirdId}/accept`)).status, 200)
  const thirdReceived = await waitFor(async () => {
    const state = await getState(b)
    return state.received.find((item) => item.id === thirdId)
  }, 'third received file')
  assert.equal(path.dirname(thirdReceived.savedPath), path.resolve(movedDir))
  assert.deepEqual(await readFile(thirdReceived.savedPath), thirdBytes)
})

test('a sender can cancel a waiting offer', async (t) => {
  const a = await startInstance(t, '取消方')
  const b = await startInstance(t, '对端')
  seedPeer(a, b)

  const sent = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: 'wait, then cancel' })
  assert.equal(sent.status, 200)
  const id = sent.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === id), 'pending before cancel')
  const canceled = await postJson(a, `/api/outgoing/${id}/cancel`)
  assert.equal(canceled.status, 200)
  assert.equal(canceled.body.state.outgoing.find((item) => item.id === id).status, 'canceled')
  await waitFor(async () => !(await getState(b)).pendingIncoming.some((item) => item.id === id), 'cancel propagated')
  const canceledNotice = await waitFor(async () => {
    const state = await getState(b)
    return state.incomingNotices.find((item) => item.id === id && item.status === 'canceled')
  }, 'cancel notice on the receiver')
  assert.equal(canceledNotice.fromName, '取消方')
  const late = await postJson(b, `/api/incoming/${id}/accept`)
  assert.equal(late.status, 409)
})

test('offers expire, files over the limit are rejected, and display names persist', async (t) => {
  const a = await startInstance(t, '短有效期', { offerTtlMs: 80, maxFileBytes: 1024 })
  const b = await startInstance(t, '等待者', { offerTtlMs: 80, maxFileBytes: 1024 })
  seedPeer(a, b)

  const sent = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: 'expires quickly' })
  assert.equal(sent.status, 200)
  const id = sent.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === id), 'pending before expiry')
  await delay(110)
  const aState = await getState(a)
  assert.equal(aState.outgoing.find((item) => item.id === id).status, 'expired')
  const bAfterExpiry = await getState(b)
  assert.equal(bAfterExpiry.pendingIncoming.some((item) => item.id === id), false)
  assert.equal(bAfterExpiry.incomingNotices.find((item) => item.id === id).status, 'expired')
  const late = await postJson(b, `/api/incoming/${id}/accept`)
  assert.equal(late.status, 410)
  assert.equal(late.body.error.code, 'INCOMING_EXPIRED')

  const tooLarge = await sendFile(a, b.service.id, 'big.bin', randomBytes(2048))
  assert.equal(tooLarge.status, 413)
  assert.equal(tooLarge.body.error.code, 'FILE_TOO_LARGE')

  const renamed = await postJson(a, '/api/settings', { displayName: '新的本机名称' })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.body.state.self.name, '新的本机名称')
  const saved = JSON.parse(await readFile(path.join(a.service.dataDir, 'state.json'), 'utf8'))
  assert.equal(saved.displayName, '新的本机名称')
  const empty = await postJson(a, '/api/settings', { displayName: '   ' })
  assert.equal(empty.status, 400)
  assert.equal(empty.body.error.code, 'INVALID_NAME')

  const second = await startInstance(t, 'ignored', { dataDir: a.service.dataDir, enableDiscovery: false })
  assert.equal(second.service.name, '新的本机名称')
  assert.equal(second.service.id, a.service.id)
})

test('UDP announcements are learned and hello receives a direct response', async (t) => {
  const instance = await startInstance(t, '发现测试', {
    enableDiscovery: true,
    announceIntervalMs: 60000,
    peerTimeoutMs: 500,
  })
  assert.equal(instance.service.discoveryReady, true, JSON.stringify(instance.service.discoveryError))
  const boundPort = instance.service.discovery.boundPort
  const socket = dgram.createSocket('udp4')
  t.after(() => new Promise((resolve) => { try { socket.close(() => resolve()) } catch { resolve() } }))
  await new Promise((resolve, reject) => {
    socket.once('error', reject)
    socket.bind(0, '127.0.0.1', resolve)
  })
  const remotePort = socket.address().port
  const announcement = {
    protocol: 'dsh-lan-drop',
    version: 1,
    type: 'announce',
    id: 'udp-device-1',
    name: 'UDP 邻居',
    avatar: '🦊',
    port: 49999,
  }
  socket.send(Buffer.from(JSON.stringify(announcement)), boundPort, '127.0.0.1')
  await waitFor(async () => (await getState(instance)).peers.some((peer) => peer.id === 'udp-device-1'), 'UDP peer')
  const peer = (await getState(instance)).peers.find((item) => item.id === 'udp-device-1')
  assert.equal(peer.name, 'UDP 邻居')
  assert.equal(peer.avatar, '🦊')
  assert.equal(peer.address, '127.0.0.1')
  assert.equal(peer.port, 49999)

  const reply = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('No hello reply received')), 2000)
    socket.once('message', (message) => {
      clearTimeout(timer)
      resolve(JSON.parse(message.toString('utf8')))
    })
  })
  socket.send(Buffer.from(JSON.stringify({ ...announcement, type: 'hello' })), boundPort, '127.0.0.1')
  const hello = await reply
  assert.equal(hello.type, 'here')
  assert.equal(hello.id, instance.service.id)
  assert.equal(hello.avatar, '')
  assert.equal(hello.port, instance.service.actualPort)
  assert.equal(instance.service.refreshDiscovery(), true)

  const other = await startInstance(t, 'UDP 发送端', {
    enableDiscovery: true,
    announceIntervalMs: 60000,
    peerTimeoutMs: 1000,
  })
  assert.equal(other.service.discoveryReady, true)
  const otherDiscovery = other.service.discovery
  otherDiscovery.targets = ['127.0.0.1']
  otherDiscovery.udpPort = instance.service.discovery.boundPort
  assert.equal(other.service.refreshDiscovery(), true)
  await waitFor(async () => (await getState(instance)).peers.some((item) => item.id === other.service.id), 'sender learned by receiver')
  await waitFor(async () => (await getState(other)).peers.some((item) => item.id === instance.service.id), 'receiver learned by sender')
})

test('a custom avatar image is served by content hash and fetched by a peer', async (t) => {
  const a = await startInstance(t, '头像发送端')
  const b = await startInstance(t, '头像接收端')
  await a.service.setAvatarImage(IMAGE_DATA_URL)
  assert.equal(a.service.avatarImage, IMAGE_DATA_URL)
  b.service.learnPeer({
    id: a.service.id,
    name: a.service.name,
    avatar: a.service.avatar,
    avatarHash: computeAvatarHash(IMAGE_DATA_URL),
    address: '127.0.0.1',
    port: a.service.actualPort,
  })
  const peer = await waitFor(() => b.service.getState().peers.find((item) => item.id === a.service.id), 'peer state')
  await waitFor(() => b.service.getState().peers.find((item) => item.id === a.service.id && item.avatarImage === IMAGE_DATA_URL), 'avatar image fetch')
  assert.equal(peer.avatarImage, '')
  assert.equal(b.service.getState().peers.find((item) => item.id === a.service.id).avatarImage, IMAGE_DATA_URL)
  const hash = computeAvatarHash(IMAGE_DATA_URL)
  const clientStateA = a.service.getClientState()
  assert.equal(clientStateA.self.avatarImage, `/__lan-drop/api/avatar?hash=${hash}`)
  assert.equal(JSON.stringify(clientStateA).includes('data:image'), false)
  const clientStateB = b.service.getClientState()
  assert.equal(
    clientStateB.peers.find((item) => item.id === a.service.id).avatarImage,
    `/__lan-drop/api/avatar?hash=${hash}`,
  )
  const avatarResponse = await fetch(`${a.base}/api/avatar?hash=${hash}`)
  assert.equal(avatarResponse.status, 200)
  assert.equal(avatarResponse.headers.get('content-type'), 'image/png')
  assert.deepEqual(
    Buffer.from(await avatarResponse.arrayBuffer()),
    Buffer.from(IMAGE_DATA_URL.split(',')[1], 'base64'),
  )
})

test('refresh settings are validated, persisted, and returned in client state', async (t) => {
  const instance = await startInstance(t, '刷新设置测试')
  const initial = await getState(instance)
  assert.deepEqual(initial.clientSettings, {
    panelRefreshSeconds: 1,
    idleRefreshSeconds: 30,
  })
  const saved = await postJson(instance, '/api/settings', {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })
  assert.equal(saved.status, 200)
  assert.deepEqual(saved.body.state.clientSettings, {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })
  const invalid = await postJson(instance, '/api/settings', {
    panelRefreshSeconds: 0,
    idleRefreshSeconds: 30,
  })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.body.error.code, 'INVALID_REQUEST')
  const after = await getState(instance)
  assert.deepEqual(after.clientSettings, {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })
  const local = JSON.parse(await readFile(path.join(instance.service.dataDir, 'state.json'), 'utf8'))
  assert.equal(local.panelRefreshSeconds, 3)
  assert.equal(local.idleRefreshSeconds, 45)
})

test('download directory can be picked, validated, changed, and persisted', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-dir-test-'))
  const initialDir = path.join(root, 'downloads')
  let pickedDir = path.join(root, 'picked', 'nested')
  const service = new LanDropService({
    port: 0,
    udpPort: 0,
    enableDiscovery: false,
    accessMode: 'off',
    dataDir: path.join(root, 'data'),
    downloadDir: initialDir,
    displayName: '路径测试',
  }, null, {
    pickDirectory: async () => pickedDir,
  })
  await service.start()
  assert.equal(service.fatalError, null)
  const manager = await managementServer(service)
  const instance = { service, base: manager.base, dir: root }
  t.after(async () => {
    await manager.close()
    await service.stop()
    await rm(root, { recursive: true, force: true })
  })

  assert.equal((await getState(instance)).self.downloadDir, path.resolve(initialDir))
  const chosen = await postJson(instance, '/api/download-dir/pick')
  assert.equal(chosen.status, 200)
  assert.equal(chosen.body.ok, true)
  assert.equal(chosen.body.path, pickedDir)
  assert.equal((await getState(instance)).self.downloadDir, path.resolve(initialDir))

  pickedDir = null
  const cancelled = await postJson(instance, '/api/download-dir/pick')
  assert.equal(cancelled.status, 200)
  assert.equal(cancelled.body.path, null)

  const saved = await postJson(instance, '/api/settings', { downloadDir: chosen.body.path })
  const resolvedPicked = path.resolve(path.join(root, 'picked', 'nested'))
  assert.equal(saved.status, 200, JSON.stringify(saved.body))
  assert.equal(saved.body.downloadDir, resolvedPicked)
  assert.equal(saved.body.state.self.downloadDir, resolvedPicked)
  assert.equal(existsSync(resolvedPicked), true)
  const local = JSON.parse(await readFile(path.join(service.dataDir, 'state.json'), 'utf8'))
  assert.equal(local.downloadDir, resolvedPicked)

  const relative = await postJson(instance, '/api/settings', { downloadDir: 'relative/path' })
  assert.equal(relative.status, 400)
  assert.equal(relative.body.error.code, 'INVALID_DOWNLOAD_DIR')
  const empty = await postJson(instance, '/api/settings', { downloadDir: '   ' })
  assert.equal(empty.status, 400)
  assert.equal(empty.body.error.code, 'INVALID_DOWNLOAD_DIR')
  const notFolder = path.join(root, 'not-a-folder.txt')
  await writeFile(notFolder, 'plain file', 'utf8')
  const unavailablePath = await postJson(instance, '/api/settings', { downloadDir: notFolder })
  assert.equal(unavailablePath.status, 400)
  assert.equal(unavailablePath.body.error.code, 'DOWNLOAD_DIR_UNAVAILABLE')
  assert.equal((await getState(instance)).self.downloadDir, resolvedPicked)

  service.pickDirectoryImpl = null
  const unavailablePicker = await postJson(instance, '/api/download-dir/pick')
  assert.equal(unavailablePicker.status, 400)
  assert.equal(unavailablePicker.body.error.code, 'DIRECTORY_PICKER_UNAVAILABLE')
})

test('a new device id at the same address and port immediately replaces the stale peer mapping', async (t) => {
  const instance = await startInstance(t, '地址复用测试')
  const service = instance.service
  service.learnPeer({ id: 'peer-old-0001', name: '旧昵称', address: '192.168.5.4', port: 53319 })
  service.learnPeer({ id: 'peer-other-0002', name: '同 IP 不同端口', address: '192.168.5.4', port: 49002 })
  assert.equal(service.peers.has('peer-old-0001'), true)

  service.learnPeer({ id: 'peer-new-0003', name: '新昵称', address: '192.168.5.4', port: 53319 })
  assert.equal(service.peers.has('peer-old-0001'), false)
  assert.equal(service.peers.get('peer-new-0003')?.name, '新昵称')
  assert.equal(service.peers.get('peer-other-0002')?.name, '同 IP 不同端口')

  service.learnPeer({ id: 'peer-new-0003', name: '新昵称', address: '192.168.5.8', port: 53319 })
  assert.equal(service.peers.get('peer-new-0003')?.address, '192.168.5.8')
  assert.equal(service.peers.size, 2)
})

test('offers must target the receiving device id while legacy senders remain compatible', async (t) => {
  const receiver = await startInstance(t, '目标校验测试')
  const service = receiver.service
  const offer = (id, targetId) => {
    const payload = {
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'offer',
      id,
      kind: 'text',
      token: 'a'.repeat(32),
      from: { id: 'sender-device-0001', name: '发送方', avatar: '', avatarHash: '', port: 53319 },
      createdAt: Date.now(),
      expiresAt: Date.now() + 60000,
      name: '',
      size: 5,
      mime: 'text/plain; charset=utf-8',
      text: 'hello',
    }
    if (targetId !== undefined) payload.targetId = targetId
    return payload
  }

  assert.throws(
    () => service.handleOffer(offer('offer-wrong-0001', 'other-device-0001'), '127.0.0.1'),
    (error) => error && error.code === 'WRONG_RECIPIENT',
  )
  assert.equal(service.incoming.has('offer-wrong-0001'), false)
  assert.equal(service.peers.size, 0)
  assert.throws(
    () => service.handleOffer(offer('offer-invalid-0001', 'bad'), '127.0.0.1'),
    (error) => error && error.code === 'INVALID_REQUEST',
  )

  const matched = service.handleOffer(offer('offer-match-0001', service.id), '127.0.0.1')
  assert.equal(matched.status, 'pending')
  assert.equal(service.incoming.get('offer-match-0001')?.fromId, 'sender-device-0001')

  const legacy = service.handleOffer(offer('offer-legacy-0001'), '127.0.0.2')
  assert.equal(legacy.status, 'pending')
  assert.equal(service.incoming.has('offer-legacy-0001'), true)

  const peer = { id: 'peer-target-0001', name: '目标', address: '127.0.0.1', port: 53319 }
  const out = service.createOutgoing(peer, 'text', {
    name: '',
    mime: 'text/plain; charset=utf-8',
    size: 5,
    internal: { text: 'hello' },
  })
  assert.equal(service.outgoingOffer(out).targetId, peer.id)
})

test('presence can take the LAN listeners offline and back online while management stays reachable', async (t) => {
  const instance = await startInstance(t, '上下线测试', {
    enableDiscovery: true,
    announceIntervalMs: 60000,
  })
  const initial = await getState(instance)
  assert.equal(initial.online, true)
  const originalPort = initial.server.port
  assert.equal((await fetch(`http://127.0.0.1:${originalPort}/lan-drop/v1/ping`)).status, 200)

  const offline = await postJson(instance, '/api/presence', { online: false })
  assert.equal(offline.status, 200)
  assert.equal(offline.body.state.online, false)
  assert.equal(offline.body.state.server.httpReady, false)
  assert.equal(offline.body.state.server.discoveryReady, false)
  const whileOffline = await getState(instance)
  assert.equal(whileOffline.online, false)
  await assert.rejects(() => fetch(`http://127.0.0.1:${originalPort}/lan-drop/v1/ping`))

  const online = await postJson(instance, '/api/presence', { online: true })
  assert.equal(online.status, 200)
  assert.equal(online.body.state.online, true)
  assert.equal(online.body.state.server.httpReady, true)
  assert.equal(online.body.state.server.discoveryReady, true)
  const newPort = online.body.state.server.port
  assert.equal((await fetch(`http://127.0.0.1:${newPort}/lan-drop/v1/ping`)).status, 200)
  const invalid = await postJson(instance, '/api/presence', { online: 'yes' })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.body.error.code, 'INVALID_REQUEST')
})

test('the periodic prune timer pauses while offline and resumes when back online', async (t) => {
  const instance = await startInstance(t, '离线定时器测试')
  const service = instance.service
  assert.ok(service.pruneTimer)
  let pruneCalls = 0
  const prune = service.prune.bind(service)
  service.prune = () => {
    pruneCalls += 1
    return prune()
  }

  await service.setOnline(false)
  assert.equal(service.pruneTimer, null)
  await delay(1200)
  assert.equal(pruneCalls, 0, 'offline must not run the periodic prune timer')

  await service.setOnline(true)
  assert.ok(service.pruneTimer)
  await waitFor(() => pruneCalls > 0, 'prune timer resumed', 2500)
  assert.ok(pruneCalls > 0)
})

test('going offline fails pending incoming requests and cancels outgoing transfers on that device', async (t) => {
  const a = await startInstance(t, '离线设备 A')
  const b = await startInstance(t, '离线设备 B')
  seedPeer(a, b)
  seedPeer(b, a)

  const incoming = await postJson(a, '/api/outgoing/text', {
    peerId: b.service.id,
    text: 'pending on B',
  })
  assert.equal(incoming.status, 200)
  const incomingId = incoming.body.transfer.id
  await waitFor(
    async () => (await getState(b)).pendingIncoming.some((item) => item.id === incomingId),
    'pending request on B',
  )

  const outgoing = await postJson(b, '/api/outgoing/text', {
    peerId: a.service.id,
    text: 'outgoing from B',
  })
  assert.equal(outgoing.status, 200)
  const outgoingId = outgoing.body.transfer.id
  assert.equal(outgoing.body.transfer.status, 'waiting')

  const offline = await postJson(b, '/api/presence', { online: false })
  assert.equal(offline.status, 200)
  const state = offline.body.state
  assert.equal(state.pendingIncoming.length, 0)
  assert.equal(state.outgoing.find((item) => item.id === outgoingId).status, 'canceled')
  const failed = state.incomingFailures.find((item) => item.id === incomingId)
  assert.ok(failed, 'expected the interrupted incoming request to appear in failures')
  assert.equal(failed.errorCode, 'OFFLINE')
})

test('a TCP port conflict is reported and the dead endpoint is not advertised', async (t) => {
  const blocker = createHttpServer((_req, res) => res.end('occupied'))
  await new Promise((resolve, reject) => {
    blocker.once('error', reject)
    blocker.listen(0, '0.0.0.0', resolve)
  })
  t.after(() => new Promise((resolve) => {
    blocker.close(() => resolve())
    if (typeof blocker.closeAllConnections === 'function') blocker.closeAllConnections()
  }))
  const occupiedPort = blocker.address().port
  const instance = await startInstance(t, '冲突测试', {
    port: occupiedPort,
    enableDiscovery: true,
    udpPort: 0,
  })
  const state = await getState(instance)
  assert.equal(state.server.httpReady, false)
  assert.equal(state.server.httpError.code, 'PORT_IN_USE')
  assert.equal(state.server.discoveryReady, false)
  assert.equal(instance.service.discovery, null)
  assert.equal(state.server.fatalError, null)
})

test('peers with the most recent successful transfers sort first', async (t) => {
  const instance = await startInstance(t, '排序测试')
  instance.service.learnPeer({ id: 'peer-old', name: 'Z Old', address: '127.0.0.1', port: 49001 })
  instance.service.learnPeer({ id: 'peer-new', name: 'A New', address: '127.0.0.1', port: 49002 })
  instance.service.learnPeer({ id: 'peer-none', name: '0 Never', address: '127.0.0.1', port: 49003 })
  await instance.service.recordTransfer('peer-old')
  await delay(4)
  await instance.service.recordTransfer('peer-new')
  const peers = instance.service.getState().peers
  assert.deepEqual(peers.map((peer) => peer.id), ['peer-new', 'peer-old', 'peer-none'])
  assert.ok(peers[0].lastTransferAt > peers[1].lastTransferAt)
  assert.equal(peers[2].lastTransferAt, 0)
})

test('permission gate blocks actions until access is granted or explicitly acknowledged', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-access-test-'))
  const fakeAccess = {
    platform: 'darwin',
    async probe() {
      return {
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
    },
    async openSettings() {},
    async fixWindowsFirewall() {},
  }
  const service = new LanDropService({
    port: 0,
    udpPort: 0,
    enableDiscovery: false,
    accessMode: 'auto',
    dataDir: path.join(dir, 'data'),
    downloadDir: path.join(dir, 'downloads'),
    displayName: 'Permission Test',
  }, null, { accessManager: fakeAccess })
  await service.start()
  assert.equal(service.fatalError, null)
  const manager = await managementServer(service)
  const instance = { service, base: manager.base, dir }
  t.after(async () => {
    await manager.close()
    await service.stop()
    await rm(dir, { recursive: true, force: true })
  })

  const initialState = await getState(instance)
  assert.equal(initialState.access.ready, false)
  assert.equal(initialState.access.status, 'needs-permission')
  const blockedSend = await postJson(instance, '/api/outgoing/text', { peerId: 'some-peer', text: 'hello' })
  assert.equal(blockedSend.status, 403)
  assert.equal(blockedSend.body.error.code, 'ACCESS_NOT_GRANTED')
  const blockedAccept = await postJson(instance, '/api/incoming/some-offer/accept')
  assert.equal(blockedAccept.status, 403)
  assert.equal(blockedAccept.body.error.code, 'ACCESS_NOT_GRANTED')

  const checked = await postJson(instance, '/api/access/check')
  assert.equal(checked.status, 200)
  assert.equal(checked.body.state.access.ready, false)
  const acknowledged = await postJson(instance, '/api/access/acknowledge')
  assert.equal(acknowledged.status, 200)
  assert.equal(acknowledged.body.state.access.ready, true)
  assert.equal(acknowledged.body.state.access.status, 'acknowledged')
  const saved = JSON.parse(await readFile(path.join(service.dataDir, 'state.json'), 'utf8'))
  assert.equal(saved.accessAcknowledged, true)
})

test('received files can reveal their saved location and missing or outside paths are rejected', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-reveal-test-'))
  const revealed = []
  const service = new LanDropService({
    port: 0,
    udpPort: 0,
    enableDiscovery: false,
    accessMode: 'off',
    dataDir: path.join(dir, 'data'),
    downloadDir: path.join(dir, 'downloads'),
    displayName: 'Reveal Test',
  }, null, {
    revealFile: async (filePath) => { revealed.push(filePath) },
  })
  await service.start()
  assert.equal(service.fatalError, null)
  const manager = await managementServer(service)
  const instance = { service, base: manager.base, dir }
  t.after(async () => {
    await manager.close()
    await service.stop()
    await rm(dir, { recursive: true, force: true })
  })

  const saved = path.join(service.downloadDir, 'opened.txt')
  await writeFile(saved, 'hello', 'utf8')
  service.addReceived({
    id: 'received-1',
    kind: 'file',
    fromId: 'device-a',
    fromName: '发送端',
    name: 'opened.txt',
    size: 5,
    savedPath: saved,
    receivedAt: Date.now(),
  })
  const opened = await postJson(instance, '/api/received/received-1/reveal')
  assert.equal(opened.status, 200)
  assert.equal(opened.body.ok, true)
  assert.equal(opened.body.path, path.resolve(saved))
  assert.deepEqual(revealed, [path.resolve(saved)])

  const nextDir = path.join(dir, 'downloads-next')
  assert.equal(await service.setDownloadDir(nextDir), path.resolve(nextDir))
  const openedAfterMove = await postJson(instance, '/api/received/received-1/reveal')
  assert.equal(openedAfterMove.status, 200)
  assert.equal(openedAfterMove.body.path, path.resolve(saved))
  assert.equal(revealed.length, 2)

  await rm(saved)
  const missing = await postJson(instance, '/api/received/received-1/reveal')
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error.code, 'FILE_MISSING')
  const unknown = await postJson(instance, '/api/received/not-in-list/reveal')
  assert.equal(unknown.status, 404)
  assert.equal(unknown.body.error.code, 'FILE_NOT_FOUND')

  const outside = path.join(dir, 'outside.txt')
  await writeFile(outside, 'outside', 'utf8')
  service.addReceived({
    id: 'received-outside',
    kind: 'file',
    fromId: 'device-a',
    fromName: '发送端',
    name: 'outside.txt',
    size: 7,
    savedPath: outside,
    receivedAt: Date.now(),
  })
  const denied = await postJson(instance, '/api/received/received-outside/reveal')
  assert.equal(denied.status, 403)
  assert.equal(denied.body.error.code, 'FILE_LOCATION_DENIED')
  assert.equal(revealed.length, 2)
})
