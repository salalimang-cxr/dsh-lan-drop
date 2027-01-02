import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer as createHttpServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  CACHE_FORMAT,
  CACHE_VERSION,
  createCacheDocument,
  normalizeCacheData,
  parseCacheDocument,
  serializeCacheDocument,
} from '../lib/cache.js'
import { LanDropService } from '../lib/server.js'

const delay = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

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
  const server = createHttpServer((req, res) => {
    void service.handleManagementRequest(req, res)
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  return {
    base: `http://127.0.0.1:${address.port}/__lan-drop`,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve())
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
      }),
  }
}

async function startService(options) {
  const service = new LanDropService(
    {
      port: 0,
      udpPort: 0,
      enableDiscovery: false,
      accessMode: 'off',
      announceIntervalMs: 60000,
      ...options.config,
    },
    null,
    options.dependencies || {},
  )
  await service.start()
  assert.equal(service.fatalError, null)
  const manager = await managementServer(service)
  let closed = false
  return {
    service,
    base: manager.base,
    async close() {
      if (closed) return
      closed = true
      await manager.close()
      await service.stop()
    },
  }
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
  return { status: response.status, body: await response.json().catch(() => null) }
}

async function sendFile(instance, peerId, name, bytes, mime = 'application/octet-stream') {
  const query = new URLSearchParams({ peerId, name, mime, size: String(bytes.length) })
  const response = await fetch(`${instance.base}/api/outgoing/file?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': mime },
    body: bytes,
  })
  return { status: response.status, body: await response.json().catch(() => null) }
}

function seedPeer(from, to) {
  from.service.learnPeer({
    id: to.service.id,
    name: to.service.name,
    address: '127.0.0.1',
    port: to.service.actualPort,
  })
}

function fakeStorageDomain() {
  const records = new Map()
  return {
    records,
    async open(spec) {
      return {
        table(name) {
          assert.equal(name, 'profiles')
          return {
            get(key) {
              return records.get(key)
            },
            async put(key, value) {
              records.set(key, spec.tables.profiles.valueSchema.parse(value))
            },
          }
        },
        async close() {},
      }
    },
  }
}

async function acceptedText(sender, receiver, text) {
  const sent = await postJson(sender, '/api/outgoing/text', { peerId: receiver.service.id, text })
  assert.equal(sent.status, 200, JSON.stringify(sent.body))
  const id = sent.body.transfer.id
  await waitFor(async () => (await getState(receiver)).pendingIncoming.some((item) => item.id === id), 'pending text')
  const accepted = await postJson(receiver, `/api/incoming/${id}/accept`)
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body))
  await waitFor(
    async () => (await getState(sender)).outgoing.some((item) => item.id === id && item.status === 'sent'),
    'sent receipt',
  )
  return id
}

test('cache documents keep finished history, drop active or unsafe records, and reject unknown formats', () => {
  const savedFile = path.join(os.tmpdir(), 'lan-drop-cache-unit', 'saved.txt')
  const normalized = normalizeCacheData({
    instanceId: 'device-A1',
    displayName: '  My PC  ',
    avatar: '🐼',
    downloadDir: path.join(os.tmpdir(), 'lan-drop-cache-unit', 'inbox'),
    downloadDirs: ['relative-folder', path.join(os.tmpdir(), 'lan-drop-cache-unit', 'older')],
    panelRefreshSeconds: 5,
    idleRefreshSeconds: 45,
    outgoing: [
      {
        id: 'outgoing-sent',
        kind: 'text',
        peerId: 'peer-1234',
        peerName: 'Other PC',
        address: '192.168.1.9',
        mime: 'text/plain; charset=utf-8',
        size: 12,
        status: 'sent',
        progress: 100,
        error: null,
        errorCode: null,
        createdAt: 100,
        expiresAt: 200,
        completedAt: 150,
        textPreview: ' hello   world ',
        token: 'secret-offer-token',
        internal: { text: 'full private offer body' },
      },
      {
        id: 'outgoing-waiting',
        kind: 'file',
        peerId: 'peer-1234',
        peerName: 'Other PC',
        status: 'waiting',
        createdAt: 300,
      },
      {
        id: 'outgoing-declined',
        kind: 'file',
        peerId: 'peer-1234',
        peerName: 'Other PC',
        status: 'declined',
        name: '../x.txt',
        size: 7,
        createdAt: 200,
        completedAt: 250,
      },
    ],
    received: [
      {
        id: 'received-text',
        kind: 'text',
        fromId: 'peer-1234',
        fromName: 'Other PC',
        fromAddress: '192.168.1.9',
        receivedAt: 100,
        text: 'hello',
        size: 5,
        mime: 'text/plain',
      },
      {
        id: 'received-file',
        kind: 'file',
        fromId: 'peer-1234',
        fromName: 'Other PC',
        fromAddress: '192.168.1.9',
        receivedAt: 200,
        name: 'x.txt',
        size: 7,
        mime: 'text/plain',
        savedPath: savedFile,
      },
      {
        id: 'received-relative',
        kind: 'file',
        fromId: 'peer-1234',
        fromName: 'Other PC',
        receivedAt: 300,
        name: 'x.txt',
        size: 7,
        savedPath: 'relative/x.txt',
      },
    ],
  })

  assert.equal(normalized.displayName, 'My PC')
  assert.deepEqual(normalized.downloadDirs, [
    path.resolve(path.join(os.tmpdir(), 'lan-drop-cache-unit', 'inbox')),
    path.resolve(path.join(os.tmpdir(), 'lan-drop-cache-unit', 'older')),
  ])
  assert.deepEqual(
    normalized.outgoing.map((item) => item.id),
    ['outgoing-declined', 'outgoing-sent'],
  )
  assert.equal(normalized.outgoing[1].textPreview, 'hello world')
  assert.equal(normalized.outgoing[0].name, 'x.txt')
  assert.equal('token' in normalized.outgoing[0], false)
  assert.equal('internal' in normalized.outgoing[0], false)
  assert.deepEqual(
    normalized.received.map((item) => item.id),
    ['received-file', 'received-text'],
  )
  const document = createCacheDocument(normalized, new Date('2027-01-02T00:00:00.000Z'))
  assert.equal(document.format, CACHE_FORMAT)
  assert.equal(document.version, CACHE_VERSION)
  assert.equal(document.exportedAt, '2027-01-02T00:00:00.000Z')
  const serialized = serializeCacheDocument(document)
  assert.equal(serialized.includes('secret-offer-token'), false)
  assert.equal(serialized.includes('full private offer body'), false)
  assert.equal(serialized.includes('outgoing-waiting'), false)
  assert.equal(parseCacheDocument(JSON.parse(serialized)).instanceId, 'device-A1')
  assert.equal(parseCacheDocument(normalized).received.length, 2)

  assert.throws(
    () => parseCacheDocument({ format: 'another-app', version: 1, data: normalized }),
    (error) => error && error.code === 'CACHE_INVALID_FILE',
  )
  assert.throws(
    () => parseCacheDocument({ ...document, version: 2 }),
    (error) => error && error.code === 'CACHE_VERSION_UNSUPPORTED',
  )
  assert.throws(
    () => parseCacheDocument({ ...normalized, instanceId: '' }),
    (error) => error && error.code === 'CACHE_INVALID_FILE',
  )
  assert.throws(
    () => parseCacheDocument({ ...normalized, downloadDir: 'relative-folder' }),
    (error) => error && error.code === 'CACHE_INVALID_FILE',
  )
})

test('finished sent and received history survives stopping and loading a fresh plugin instance', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-cache-restart-'))
  const instances = []
  t.after(async () => {
    for (const instance of instances.reverse()) await instance.close()
    await rm(root, { recursive: true, force: true })
  })
  const start = async (options) => {
    const instance = await startService(options)
    instances.push(instance)
    return instance
  }
  const a = await start({
    config: {
      dataDir: path.join(root, 'a-data'),
      downloadDir: path.join(root, 'a-downloads'),
      displayName: '发送端',
    },
  })
  const revealed = []
  const b = await start({
    config: {
      dataDir: path.join(root, 'b-data'),
      downloadDir: path.join(root, 'b-downloads'),
      displayName: '接收端',
    },
    dependencies: { revealFile: async (savedPath) => revealed.push(savedPath) },
  })
  seedPeer(a, b)
  seedPeer(b, a)

  const sentTextId = await acceptedText(a, b, '一段会保留的文本')
  const bytes = randomBytes(4096)
  const sentFile = await sendFile(a, b.service.id, '保留的文件.txt', bytes, 'text/plain')
  assert.equal(sentFile.status, 200, JSON.stringify(sentFile.body))
  const fileId = sentFile.body.transfer.id
  await waitFor(async () => (await getState(b)).pendingIncoming.some((item) => item.id === fileId), 'pending file')
  assert.equal((await postJson(b, `/api/incoming/${fileId}/accept`)).status, 200)
  const receivedFile = await waitFor(
    async () => (await getState(b)).received.find((item) => item.id === fileId),
    'received file',
    10000,
  )
  await waitFor(
    async () => (await getState(a)).outgoing.some((item) => item.id === fileId && item.status === 'sent'),
    'sent file receipt',
    10000,
  )
  const declined = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: '会被拒绝的记录' })
  const declinedId = declined.body.transfer.id
  await waitFor(
    async () => (await getState(b)).pendingIncoming.some((item) => item.id === declinedId),
    'pending declined text',
  )
  assert.equal((await postJson(b, `/api/incoming/${declinedId}/decline`)).status, 200)
  await waitFor(
    async () => (await getState(a)).outgoing.some((item) => item.id === declinedId && item.status === 'declined'),
    'declined receipt',
  )
  const waiting = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: '只等待未完成' })
  const waitingId = waiting.body.transfer.id
  await waitFor(
    async () => (await getState(b)).pendingIncoming.some((item) => item.id === waitingId),
    'pending unfinished text',
  )

  const aId = a.service.id
  const bId = b.service.id
  await a.close()
  await b.close()
  assert.equal(existsSync(receivedFile.savedPath), true)

  // A fresh process with no DSH storageDomain models a reinstall whose only
  // surviving state is the cache directory outside the plugin package.
  const a2 = await start({
    config: {
      dataDir: path.join(root, 'a-data'),
      downloadDir: path.join(root, 'a-other-default'),
      displayName: '不应使用的默认名',
    },
  })
  const revealedAfterRestart = []
  const b2 = await start({
    config: {
      dataDir: path.join(root, 'b-data'),
      downloadDir: path.join(root, 'b-other-default'),
      displayName: '不应使用的默认名',
    },
    dependencies: { revealFile: async (savedPath) => revealedAfterRestart.push(savedPath) },
  })
  assert.equal(a2.service.id, aId)
  assert.equal(a2.service.name, '发送端')
  assert.equal(b2.service.id, bId)
  assert.equal(b2.service.name, '接收端')

  const aState = await getState(a2)
  assert.equal(aState.cache.outgoingCount, 3)
  assert.ok(aState.cache.savedAt > 0)
  const restoredOutgoing = new Map(aState.outgoing.map((item) => [item.id, item]))
  assert.equal(restoredOutgoing.get(sentTextId).status, 'sent')
  assert.equal(restoredOutgoing.get(fileId).status, 'sent')
  assert.equal(restoredOutgoing.get(fileId).name, '保留的文件.txt')
  assert.equal(restoredOutgoing.get(declinedId).status, 'declined')
  assert.equal(restoredOutgoing.has(waitingId), false)

  const bState = await getState(b2)
  assert.equal(bState.cache.receivedCount, 2)
  assert.ok(bState.cache.savedAt > 0)
  assert.equal(bState.pendingIncoming.length, 0, 'unfinished incoming requests must not be replayed after restart')
  const restoredText = bState.received.find((item) => item.id === sentTextId)
  assert.equal(restoredText.text, '一段会保留的文本')
  const restoredFile = bState.received.find((item) => item.id === fileId)
  assert.equal(restoredFile.savedPath, receivedFile.savedPath)
  assert.deepEqual(await readFile(restoredFile.savedPath), bytes)
  const reveal = await postJson(b2, `/api/received/${fileId}/reveal`)
  assert.equal(reveal.status, 200, JSON.stringify(reveal.body))
  assert.deepEqual(revealedAfterRestart, [receivedFile.savedPath])
  assert.deepEqual(revealed, [], 'the original process must not reveal after it has closed')

  seedPeer(a2, b2)
  seedPeer(b2, a2)
  const freshId = await acceptedText(a2, b2, '重装后还能继续发送')
  const finalA = await getState(a2)
  assert.equal(finalA.outgoing.length, 4)
  assert.equal(finalA.outgoing.find((item) => item.id === freshId).status, 'sent')
  const finalB = await getState(b2)
  assert.equal(finalB.received.length, 3)
  assert.equal(finalB.received[0].text, '重装后还能继续发送')
})

test('local backups export finished history, restore a different cache, and back up the current data first', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'lan-drop-cache-backup-'))
  const instances = []
  t.after(async () => {
    for (const instance of instances.reverse()) await instance.close()
    await rm(root, { recursive: true, force: true })
  })
  const start = async (options) => {
    const instance = await startService(options)
    instances.push(instance)
    return instance
  }
  const storage = fakeStorageDomain()
  const a = await start({
    config: {
      dataDir: path.join(root, 'a-data'),
      downloadDir: path.join(root, 'a-before'),
      displayName: 'A 设备',
    },
    dependencies: { storageDomain: storage },
  })
  const b = await start({
    config: {
      dataDir: path.join(root, 'b-data'),
      downloadDir: path.join(root, 'b-before'),
      displayName: 'B 设备',
    },
  })
  seedPeer(a, b)
  seedPeer(b, a)
  assert.equal(
    (
      await postJson(a, '/api/settings', {
        displayName: '导入前设备',
        avatar: '🦊',
        panelRefreshSeconds: 5,
        idleRefreshSeconds: 50,
      })
    ).status,
    200,
  )
  assert.equal(
    (
      await postJson(b, '/api/settings', {
        displayName: '备份设备',
        avatar: '🐼',
        panelRefreshSeconds: 7,
        idleRefreshSeconds: 70,
      })
    ).status,
    200,
  )

  await acceptedText(a, b, 'A 发给 B 的记录')
  await acceptedText(b, a, 'B 发给 A 的记录')
  const waiting = await postJson(a, '/api/outgoing/text', { peerId: b.service.id, text: '仅等待的请求' })
  const waitingId = waiting.body.transfer.id
  await waitFor(
    async () => (await getState(b)).pendingIncoming.some((item) => item.id === waitingId),
    'B pending incoming before export',
  )

  const exported = await postJson(b, '/api/cache/export')
  assert.equal(exported.status, 200, JSON.stringify(exported.body))
  const snapshotPath = exported.body.path
  assert.equal(existsSync(snapshotPath), true)
  assert.equal(path.dirname(snapshotPath), path.join(b.service.dataDir, 'backups'))
  assert.equal(exported.body.outgoingCount, 1)
  assert.equal(exported.body.receivedCount, 1)
  const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
  assert.equal(snapshot.format, CACHE_FORMAT)
  assert.equal(snapshot.version, CACHE_VERSION)
  assert.equal(snapshot.data.instanceId, b.service.id)
  assert.equal(snapshot.data.displayName, '备份设备')
  assert.deepEqual(
    {
      panel: snapshot.data.panelRefreshSeconds,
      idle: snapshot.data.idleRefreshSeconds,
    },
    { panel: 7, idle: 70 },
  )
  assert.equal(snapshot.data.outgoing.length, 1)
  assert.equal(snapshot.data.outgoing[0].textPreview, 'B 发给 A 的记录')
  assert.equal(snapshot.data.received.length, 1)
  assert.equal(snapshot.data.received[0].text, 'A 发给 B 的记录')
  const rawSnapshot = JSON.stringify(snapshot)
  assert.equal(rawSnapshot.includes('仅等待的请求'), false)
  assert.equal(rawSnapshot.includes('"token"'), false)

  const busy = await postJson(a, '/api/cache/import', { document: snapshot })
  assert.equal(busy.status, 409)
  assert.equal(busy.body.error.code, 'CACHE_BUSY')
  assert.equal((await getState(a)).self.name, '导入前设备')
  assert.equal(existsSync(path.join(a.service.dataDir, 'backups')), false)

  const malformed = await postJson(a, '/api/cache/import', {
    document: { format: 'not-lan-drop', version: 1, data: {} },
  })
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.error.code, 'CACHE_INVALID_FILE')
  const future = await postJson(a, '/api/cache/import', {
    document: { format: CACHE_FORMAT, version: CACHE_VERSION + 1, data: snapshot.data },
  })
  assert.equal(future.status, 400)
  assert.equal(future.body.error.code, 'CACHE_VERSION_UNSUPPORTED')
  assert.equal((await getState(a)).self.name, '导入前设备')

  await b.close()
  const canceled = await postJson(a, `/api/outgoing/${waitingId}/cancel`)
  assert.equal(canceled.status, 200, JSON.stringify(canceled.body))
  assert.equal(canceled.body.state.outgoing.find((item) => item.id === waitingId).status, 'canceled')

  const imported = await postJson(a, '/api/cache/import', { document: snapshot })
  assert.equal(imported.status, 200, JSON.stringify(imported.body))
  const restored = imported.body.state
  assert.equal(restored.self.id, b.service.id)
  assert.equal(restored.self.name, '备份设备')
  assert.equal(restored.self.avatar, '🐼')
  assert.deepEqual(restored.clientSettings, { panelRefreshSeconds: 7, idleRefreshSeconds: 70 })
  assert.equal(restored.self.downloadDir, path.resolve(path.join(root, 'b-before')))
  assert.equal(restored.outgoing.length, 1)
  assert.equal(restored.outgoing[0].status, 'sent')
  assert.equal(restored.outgoing[0].textPreview, 'B 发给 A 的记录')
  assert.equal(restored.received.length, 1)
  assert.equal(restored.received[0].text, 'A 发给 B 的记录')
  assert.equal(restored.pendingIncoming.length, 0)
  assert.equal(restored.activeIncoming.length, 0)
  assert.equal(restored.cache.outgoingCount, 1)
  assert.equal(restored.cache.receivedCount, 1)
  assert.ok(restored.cache.savedAt > 0)

  assert.equal(existsSync(imported.body.backupPath), true)
  assert.equal(path.dirname(imported.body.backupPath), path.join(a.service.dataDir, 'backups'))
  assert.match(path.basename(imported.body.backupPath), /^lan-drop-before-import-/)
  const beforeImport = JSON.parse(await readFile(imported.body.backupPath, 'utf8'))
  assert.equal(beforeImport.data.displayName, '导入前设备')
  assert.equal(beforeImport.data.outgoing.length, 2)
  assert.equal(beforeImport.data.outgoing.find((item) => item.id === waitingId).status, 'canceled')
  assert.equal(beforeImport.data.outgoing.filter((item) => item.status === 'sent').length, 1)
  assert.equal(beforeImport.data.received.length, 1)
  assert.equal(beforeImport.data.received[0].text, 'B 发给 A 的记录')
  assert.equal(storage.records.get('self').instanceId, b.service.id)
  assert.equal(storage.records.get('self').displayName, '备份设备')

  const local = JSON.parse(await readFile(path.join(a.service.dataDir, 'state.json'), 'utf8'))
  assert.equal(local.instanceId, b.service.id)
  assert.equal(local.displayName, '备份设备')
  assert.equal(local.outgoing.length, 1)
  assert.equal(local.received.length, 1)
})
