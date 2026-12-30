import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer as createHttpServer } from 'node:http'
import dgram from 'node:dgram'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { apply, inject } from '../index.js'
import { API_PREFIX, PROTOCOL, PROTOCOL_VERSION } from '../lib/protocol.js'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const IMAGE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

async function waitFor(check, message = 'condition', timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const value = await check()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await delay(25)
  }
  throw lastError || new Error(`Timed out waiting for ${message}`)
}

async function reserveUdpPort() {
  const socket = dgram.createSocket('udp4')
  await new Promise((resolve, reject) => {
    socket.once('error', reject)
    socket.bind(0, '127.0.0.1', resolve)
  })
  const port = socket.address().port
  await new Promise((resolve) => socket.close(resolve))
  return port
}

async function getState(instance) {
  const response = await fetch(`${instance.base}/api/state`)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  return body.state
}

async function postJson(instance, apiPath, payload = {}) {
  const response = await fetch(`${instance.base}${apiPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await response.json().catch(() => null)
  return { status: response.status, body }
}

async function postFile(instance, peerId, name, bytes, mime = 'application/octet-stream') {
  const query = new URLSearchParams({ peerId, name, mime, size: String(bytes.length) })
  const response = await fetch(`${instance.base}/api/outgoing/file?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': mime, 'Content-Length': String(bytes.length) },
    body: bytes,
  })
  const body = await response.json().catch(() => null)
  return { status: response.status, body }
}

/**
 * Load the real plugin entry point against a deliberately tiny DSH Web-server
 * stub. The stub only supplies the management route the plugin registers; the
 * LAN HTTP server, UDP discovery socket, state machine and persistence are all
 * the production implementations.
 */
async function startPlugin(t, options = {}) {
  const dir = options.dir || await mkdtemp(path.join(os.tmpdir(), 'lan-drop-e2e-'))
  const udpPort = options.udpPort === undefined ? await reserveUdpPort() : options.udpPort
  const config = {
    port: 0,
    udpPort,
    host: '127.0.0.1',
    enableDiscovery: true,
    accessMode: 'off',
    announceIntervalMs: 60000,
    peerTimeoutMs: 15000,
    dataDir: path.join(dir, 'data'),
    downloadDir: path.join(dir, 'downloads'),
    displayName: options.displayName || 'E2E Device',
    ...options.config,
  }

  let routeHandler = null
  const logs = []
  const cleanups = []
  const managementServer = createHttpServer((req, res) => {
    if (!routeHandler) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('LanDrop management route is not mounted')
      return
    }
    Promise.resolve(routeHandler(req, res)).catch((error) => {
      logs.push(['error', error])
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('LanDrop test bridge failed')
    })
  })
  await new Promise((resolve, reject) => {
    managementServer.once('error', reject)
    managementServer.listen(0, '127.0.0.1', resolve)
  })
  const base = `http://127.0.0.1:${managementServer.address().port}${API_PREFIX}`

  const ctx = {
    logger: {
      info: (...args) => logs.push(['info', ...args]),
      warn: (...args) => logs.push(['warn', ...args]),
      error: (...args) => logs.push(['error', ...args]),
    },
    get(name) {
      if (name === 'storageDomain') return options.storageDomain
      return undefined
    },
    effect(callback) {
      const dispose = callback()
      if (typeof dispose === 'function') cleanups.push(dispose)
      return dispose
    },
    webServer: {
      register(route) {
        assert.equal(route.kind, 'prefix')
        assert.equal(route.path, API_PREFIX)
        assert.equal(route.auth, 'required')
        assert.equal(typeof route.handler, 'function')
        routeHandler = route.handler
        return () => { routeHandler = null }
      },
    },
  }

  assert.ok(inject.includes('webServer'))
  let closePromise = null
  const close = () => {
    if (closePromise) return closePromise
    closePromise = (async () => {
      for (const dispose of cleanups.splice(0).reverse()) await dispose()
      await new Promise((resolve) => {
        managementServer.close(() => resolve())
        if (typeof managementServer.closeAllConnections === 'function') managementServer.closeAllConnections()
      })
    })()
    return closePromise
  }

  apply(ctx, config)
  t.after(async () => {
    try {
      await close()
    } finally {
      if (!options.keepDir) await rm(dir, { recursive: true, force: true })
    }
  })

  const instance = { base, dir, config, logs, close }
  await waitFor(async () => {
    const response = await fetch(`${base}/api/state`)
    if (response.status !== 200) return false
    const body = await response.json()
    return body.ok === true
      && body.state.server.httpReady === true
      && body.state.server.discoveryReady === true
  }, 'plugin HTTP and UDP listeners')
  return instance
}

async function startUdpAnnouncer(t) {
  const socket = dgram.createSocket('udp4')
  await new Promise((resolve, reject) => {
    socket.once('error', reject)
    socket.bind(0, '127.0.0.1', resolve)
  })
  t.after(() => new Promise((resolve) => {
    try { socket.close(() => resolve()) } catch { resolve() }
  }))
  return socket
}

function discoveryPayload(peer, type) {
  return {
    protocol: PROTOCOL,
    version: PROTOCOL_VERSION,
    type,
    id: peer.self.id,
    name: peer.self.name,
    avatar: peer.self.avatar,
    avatarHash: peer.self.avatarHash,
    port: peer.self.port,
  }
}

async function sendDatagram(socket, targetUdpPort, payload) {
  await new Promise((resolve, reject) => {
    socket.send(payload, targetUdpPort, '127.0.0.1', (error) => (error ? reject(error) : resolve()))
  })
}

function nextDatagram(socket, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.removeListener('message', onMessage)
      reject(new Error('Timed out waiting for UDP discovery reply'))
    }, timeoutMs)
    const onMessage = (message) => {
      clearTimeout(timer)
      resolve(message)
    }
    socket.once('message', onMessage)
  })
}

test('E2E: two plugin entries discover each other, consent, and transfer text and a file', async (t) => {
  const a = await startPlugin(t, { displayName: 'E2E 发送端' })
  const b = await startPlugin(t, { displayName: 'E2E 接收端' })
  const aInitial = await getState(a)
  const bInitial = await getState(b)
  assert.notEqual(aInitial.self.id, bInitial.self.id)

  // Both real services bind UDP on an ephemeral test port. On a real LAN both
  // would share port 53319; on this single host, deliver A's "hello" to B and
  // forward B's real "here" reply back to A over real UDP sockets.
  const announcer = await startUdpAnnouncer(t)
  const reply = nextDatagram(announcer)
  await sendDatagram(announcer, b.config.udpPort, Buffer.from(JSON.stringify(discoveryPayload(aInitial, 'hello')), 'utf8'))
  const hereBuffer = await reply
  const here = JSON.parse(hereBuffer.toString('utf8'))
  assert.equal(here.protocol, PROTOCOL)
  assert.equal(here.version, PROTOCOL_VERSION)
  assert.equal(here.type, 'here')
  assert.equal(here.id, bInitial.self.id)
  assert.equal(here.name, 'E2E 接收端')
  assert.equal(here.port, bInitial.self.port)
  await sendDatagram(announcer, a.config.udpPort, hereBuffer)

  await waitFor(async () => (await getState(a)).peers.some((peer) => peer.id === bInitial.self.id), 'A learned B')
  await waitFor(async () => (await getState(b)).peers.some((peer) => peer.id === aInitial.self.id), 'B learned A')
  const discoveredByA = (await getState(a)).peers.find((peer) => peer.id === bInitial.self.id)
  const discoveredByB = (await getState(b)).peers.find((peer) => peer.id === aInitial.self.id)
  assert.equal(discoveredByA.name, 'E2E 接收端')
  assert.equal(discoveredByA.port, bInitial.self.port)
  assert.equal(discoveredByB.name, 'E2E 发送端')
  assert.equal(discoveredByB.port, aInitial.self.port)

  const text = 'E2E：从局域网发现到接收确认。\n第二行。'
  const sentText = await postJson(a, '/api/outgoing/text', { peerId: bInitial.self.id, text })
  assert.equal(sentText.status, 200, JSON.stringify(sentText.body))
  assert.equal(sentText.body.transfer.status, 'waiting')
  const textId = sentText.body.transfer.id
  const pendingText = await waitFor(async () => {
    const state = await getState(b)
    return state.pendingIncoming.find((item) => item.id === textId)
  }, 'text offer at receiver')
  assert.equal(pendingText.kind, 'text')
  assert.equal(pendingText.text, text)
  assert.equal(pendingText.fromName, 'E2E 发送端')
  assert.equal('token' in pendingText, false)
  assert.equal((await getState(b)).received.some((item) => item.id === textId), false)

  const acceptedText = await postJson(b, `/api/incoming/${textId}/accept`)
  assert.equal(acceptedText.status, 200, JSON.stringify(acceptedText.body))
  const receivedText = await waitFor(async () => {
    const state = await getState(b)
    return state.received.find((item) => item.id === textId)
  }, 'text delivered')
  assert.equal(receivedText.kind, 'text')
  assert.equal(receivedText.text, text)
  await waitFor(async () => {
    const state = await getState(a)
    return state.outgoing.find((item) => item.id === textId && item.status === 'sent')
  }, 'sender observed accepted text')

  const bytes = randomBytes(256 * 1024 + 31)
  const fileName = 'E2E 报告.bin'
  const sentFile = await postFile(a, bInitial.self.id, fileName, bytes)
  assert.equal(sentFile.status, 200, JSON.stringify(sentFile.body))
  assert.equal(sentFile.body.transfer.status, 'waiting')
  const fileId = sentFile.body.transfer.id
  const pendingFile = await waitFor(async () => {
    const state = await getState(b)
    return state.pendingIncoming.find((item) => item.id === fileId)
  }, 'file offer at receiver')
  assert.equal(pendingFile.kind, 'file')
  assert.equal(pendingFile.name, fileName)
  assert.equal(pendingFile.size, bytes.length)
  assert.equal((await getState(b)).received.some((item) => item.id === fileId), false)

  const acceptedFile = await postJson(b, `/api/incoming/${fileId}/accept`)
  assert.equal(acceptedFile.status, 200, JSON.stringify(acceptedFile.body))
  const receivedFile = await waitFor(async () => {
    const state = await getState(b)
    return state.received.find((item) => item.id === fileId)
  }, 'file delivered', 15000)
  const bState = await getState(b)
  assert.equal(receivedFile.kind, 'file')
  assert.equal(receivedFile.name, fileName)
  assert.equal(receivedFile.size, bytes.length)
  assert.equal(path.dirname(receivedFile.savedPath), bState.self.downloadDir)
  assert.deepEqual(await readFile(receivedFile.savedPath), bytes)
  assert.equal(existsSync(path.join(bState.self.downloadDir, `.lan-drop-${fileId}.part`)), false)

  const outgoingFile = await waitFor(async () => {
    const state = await getState(a)
    return state.outgoing.find((item) => item.id === fileId && item.status === 'sent')
  }, 'sender observed delivered file')
  assert.equal(outgoingFile.progress, 100)

  const aFinal = await getState(a)
  const bFinal = await getState(b)
  assert.ok(aFinal.peers.find((peer) => peer.id === bInitial.self.id).lastTransferAt > 0)
  assert.ok(bFinal.peers.find((peer) => peer.id === aInitial.self.id).lastTransferAt > 0)
  assert.equal(aFinal.outgoing.find((item) => item.id === textId).status, 'sent')
  assert.equal(bFinal.received.some((item) => item.id === textId), true)
  assert.equal(bFinal.received.some((item) => item.id === fileId), true)
})

test('E2E: stopping and starting the plugin entry restores the identity and releases its listeners', async (t) => {
  const first = await startPlugin(t, { displayName: '首次启动名称', keepDir: true })
  const initial = await getState(first)
  const originalId = initial.self.id
  assert.equal(initial.self.name, '首次启动名称')

  const renamed = await postJson(first, '/api/settings', { displayName: '重启后保留的名称', avatar: '🦊' })
  assert.equal(renamed.status, 200, JSON.stringify(renamed.body))
  const image = await postJson(first, '/api/settings', { avatarImage: IMAGE_DATA_URL })
  assert.equal(image.status, 200, JSON.stringify(image.body))
  const avatarUrl = image.body.state.self.avatarImage
  assert.match(avatarUrl, /^\/__lan-drop\/api\/avatar\?hash=[a-f0-9]{64}$/)
  const avatarResponse = await fetch(new URL(avatarUrl, first.base))
  assert.equal(avatarResponse.status, 200)
  assert.equal(avatarResponse.headers.get('content-type'), 'image/png')
  assert.deepEqual(
    Buffer.from(await avatarResponse.arrayBuffer()),
    Buffer.from(IMAGE_DATA_URL.split(',')[1], 'base64'),
  )
  const refreshSettings = await postJson(first, '/api/settings', {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })
  assert.equal(refreshSettings.status, 200, JSON.stringify(refreshSettings.body))
  assert.deepEqual(refreshSettings.body.state.clientSettings, {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })

  const lanPing = `http://127.0.0.1:${initial.self.port}/lan-drop/v1/ping`
  assert.equal((await fetch(lanPing)).status, 200)
  await first.close()

  // Closing the plugin effect disposes its route and waits for both sockets.
  await assert.rejects(() => fetch(lanPing))
  await assert.rejects(() => fetch(`${first.base}/api/state`))

  const second = await startPlugin(t, {
    dir: first.dir,
    displayName: '配置里的备用名称',
    config: { dataDir: path.join(first.dir, 'data'), downloadDir: path.join(first.dir, 'downloads') },
  })
  const restored = await getState(second)
  assert.equal(restored.self.id, originalId)
  assert.equal(restored.self.name, '重启后保留的名称')
  assert.equal(restored.self.avatar, '🦊')
  assert.equal(restored.self.avatarImage, avatarUrl)
  assert.deepEqual(restored.clientSettings, {
    panelRefreshSeconds: 3,
    idleRefreshSeconds: 45,
  })
})
