import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { constants, existsSync, createReadStream, createWriteStream } from 'node:fs'
import { access, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { createServer as createHttpServer, request as httpRequest } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { ACCESS_CHECKING_STATE, AccessManager, finalizeAccess } from './access.js'
import { LanDiscovery, getIPv4Interfaces } from './discovery.js'
import {
  CACHE_DATA_VERSION,
  MAX_CACHE_FILE_BYTES,
  createCacheDocument,
  normalizeCacheData,
  outgoingHistoryToEntry,
  parseCacheDocument,
  serializeCacheDocument,
} from './cache.js'
import {
  DEFAULT_IDLE_REFRESH_SECONDS,
  DEFAULT_PANEL_REFRESH_SECONDS,
  IdentityStore,
  MAX_REFRESH_SECONDS,
  computeAvatarHash,
  isValidAvatarImage,
  isValidAvatarInput,
  isValidRefreshSeconds,
  normalizeAvatar,
  normalizeAvatarHash,
  normalizeAvatarImage,
  normalizeDownloadDir,
  normalizeRefreshSeconds,
  normalizeRecentPeers,
} from './identity-store.js'
import { revealFileLocation } from './reveal.js'
import {
  API_PREFIX,
  AppError,
  LAN_PREFIX,
  PROTOCOL,
  PROTOCOL_VERSION,
  apiError,
  classifyListenError,
  cleanMime,
  isValidId,
  isValidToken,
  normalizeAddress,
  normalizeError,
  safeFileName,
  sanitizeDisplayName,
} from './protocol.js'

const DEFAULT_PORT = 53319
const MAX_HISTORY_OUTGOING = 120
const MAX_RECEIVED = 50
const MAX_JSON_RESPONSE = 512 * 1024

function intOption(value, name, min, max, fallback) {
  if (value === undefined || value === null || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`lan-drop: config.${name} must be an integer from ${min} to ${max}`)
  }
  return parsed
}

function userPath(value, fallback) {
  return typeof value === 'string' && value.trim() ? path.resolve(value.trim()) : fallback
}

function resolveStoredDownloadDir(value) {
  const normalized = normalizeDownloadDir(value)
  return normalized && path.isAbsolute(normalized) ? path.resolve(normalized) : ''
}

export function resolveConfig(input = {}) {
  const port = intOption(input.port, 'port', 0, 65535, DEFAULT_PORT)
  const udpPort = input.udpPort === undefined || input.udpPort === null || input.udpPort === ''
    ? port
    : intOption(input.udpPort, 'udpPort', 0, 65535, port)
  return {
    port,
    udpPort,
    host: typeof input.host === 'string' && input.host.trim() ? input.host.trim() : '0.0.0.0',
    displayName: typeof input.displayName === 'string' ? input.displayName : '',
    downloadDir: userPath(input.downloadDir, path.join(os.homedir(), 'Downloads', 'DSH LAN Drop')),
    dataDir: userPath(
      input.dataDir,
      path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'lan-drop'),
    ),
    enableDiscovery: input.enableDiscovery !== false,
    accessMode: input.accessMode === 'off' ? 'off' : 'auto',
    announceIntervalMs: intOption(input.announceIntervalMs, 'announceIntervalMs', 100, 60000, 3000),
    peerTimeoutMs: intOption(input.peerTimeoutMs, 'peerTimeoutMs', 500, 600000, 12000),
    offerTtlMs: intOption(input.offerTtlMs, 'offerTtlMs', 50, 600000, 120000),
    uploadTimeoutMs: intOption(input.uploadTimeoutMs, 'uploadTimeoutMs', 1000, 1800000, 60000),
    maxFileBytes: intOption(input.maxFileBytes, 'maxFileBytes', 1024, 68 * 1024 ** 3, 8 * 1024 ** 3),
    maxTextLength: intOption(input.maxTextLength, 'maxTextLength', 1, 1000000, 32768),
  }
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false
  try {
    return timingSafeEqual(Buffer.from(left, 'utf8'), Buffer.from(right, 'utf8'))
  } catch {
    return false
  }
}

function defaultDisplayName() {
  const host = os.hostname().replace(/\.(local|lan)$/i, '')
  return sanitizeDisplayName(host, 'DSH Device')
}

function terminalOutgoing(out) {
  return ['sent', 'declined', 'failed', 'canceled', 'expired'].includes(out.status)
}

function terminalIncoming(rec) {
  return ['received', 'declined', 'failed', 'canceled', 'expired'].includes(rec.status)
}

function backupTimestamp(date) {
  const pad = (value, width = 2) => String(value).padStart(width, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}-${pad(date.getMilliseconds(), 3)}`
}

function encodeRecentPeers(recentPeers) {
  return [...recentPeers.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 50)
    .map(([id, lastTransferAt]) => ({ id, lastTransferAt }))
}

export class LanDropService {
  constructor(config = {}, logger = null, dependencies = {}) {
    this.config = resolveConfig(config)
    this.logger = logger
    this.accessManager = this.config.accessMode === 'off'
      ? null
      : (dependencies.accessManager || new AccessManager({ appPath: dependencies.appPath || process.execPath }))
    this.revealFileImpl = dependencies.revealFile || revealFileLocation
    this.identityStore = dependencies.identityStore || new IdentityStore(dependencies.storageDomain || null)
    this.pickDirectoryImpl = typeof dependencies.pickDirectory === 'function' ? dependencies.pickDirectory : null
    this.accessAcknowledged = false
    this.accessState = this.accessManager
      ? { ...ACCESS_CHECKING_STATE, platform: this.accessManager.platform }
      : {
          platform: process.platform,
          probeOk: false,
          status: 'allowed',
          ready: true,
          reason: 'DISABLED',
          canAutoFix: false,
          canOpenSettings: false,
          requiresConfirmation: false,
          acknowledged: false,
          checkedAt: Date.now(),
        }
    this.downloadDir = this.config.downloadDir
    this.allowedDownloadDirs = new Set([this.downloadDir])
    this.dataDir = this.config.dataDir
    this.stagingDir = path.join(this.dataDir, 'staging')
    this.stateFile = path.join(this.dataDir, 'state.json')
    this.backupDir = path.join(this.dataDir, 'backups')
    this.cacheSavedAt = 0
    this.cacheError = null
    this._stateWrite = Promise.resolve()
    this.id = ''
    this.name = ''
    this.avatar = ''
    this.avatarImage = ''
    this.clientSettings = {
      panelRefreshSeconds: DEFAULT_PANEL_REFRESH_SECONDS,
      idleRefreshSeconds: DEFAULT_IDLE_REFRESH_SECONDS,
    }
    this.recentPeers = new Map()
    this.avatarFetches = new Map()
    this.avatarFetchAttempts = new Map()
    this.actualPort = this.config.port
    this.httpServer = null
    this.httpReady = false
    this.httpError = null
    this.discovery = null
    this.discoveryReady = false
    this.discoveryError = null
    this.fatalError = null
    this.online = true
    this.announceTimer = null
    this.pruneTimer = null
    this._presencePromise = Promise.resolve()
    this.stopping = false
    this._startPromise = null
    this.timers = new Set()
    this.peers = new Map()
    this.incoming = new Map()
    this.outgoing = new Map()
    this.received = []
    this.reservedPaths = new Set()
    this.activeLocalUploads = new Set()
    this.activeOutgoingRequests = new Set()
    this.metrics = { stateRequests: 0, actionRequests: 0, lastStateAt: 0 }
  }

  log(level, ...args) {
    const fn = this.logger && this.logger[level]
    if (typeof fn !== 'function') return
    try { fn.apply(this.logger, args) } catch {}
  }

  start() {
    if (!this._startPromise) {
      this._startPromise = this._start().catch((error) => {
        const info = normalizeError(error)
        this.fatalError = { code: info.code, message: info.message }
        this.log('error', '[lan-drop] failed to start:', error)
      })
    }
    return this._startPromise
  }

  async _start() {
    if (this.stopping) return
    await this.identityStore.open()
    if (this.identityStore.lastError) {
      this.log('warn', '[lan-drop] DSH identity storage unavailable; using local backup:', this.identityStore.lastError)
    }
    await this.loadState()
    if (this.stopping) return
    if (this.accessManager) void this.refreshAccessState()
    await mkdir(this.downloadDir, { recursive: true })
    await mkdir(this.stagingDir, { recursive: true })
    await this.startHttpListener()
    if (this.stopping) return
    // Advertising a dead TCP endpoint would only send peers into failed uploads.
    if (this.httpReady && this.config.enableDiscovery) await this.startDiscoveryListener()
    if (this.stopping) return

    this.startPruneTimer()

    this.startAnnounceTimer()
  }

  async loadState() {
    await mkdir(this.dataDir, { recursive: true })
    let saved = {}
    try {
      const raw = await readFile(this.stateFile, 'utf8')
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') saved = parsed
    } catch (error) {
      if (error && error.code !== 'ENOENT') this.log('warn', '[lan-drop] ignored unreadable saved state:', error.message)
    }
    const savedCache = normalizeCacheData(saved)
    this.cacheSavedAt = Number.isFinite(saved.savedAt) ? saved.savedAt : 0
    const stored = this.identityStore.getRecord()
    const hasStored = stored !== undefined && stored !== null
    const savedId = isValidId(saved.instanceId) ? saved.instanceId : ''
    const storedId = hasStored && isValidId(stored.instanceId) ? stored.instanceId : ''
    this.id = storedId || savedId || randomUUID()
    const configuredName = sanitizeDisplayName(this.config.displayName, '')
    const savedName = sanitizeDisplayName(saved.displayName, '')
    const storedName = hasStored ? sanitizeDisplayName(stored.displayName, '') : ''
    this.name = storedName || savedName || configuredName || defaultDisplayName()
    if (hasStored) {
      this.avatar = normalizeAvatar(stored.avatar)
      this.avatarImage = normalizeAvatarImage(stored.avatarImage)
      this.accessAcknowledged = stored.accessAcknowledged === true
    } else {
      this.avatar = normalizeAvatar(saved.avatar)
      this.avatarImage = normalizeAvatarImage(saved.avatarImage)
      this.accessAcknowledged = saved.accessAcknowledged === true
    }
    const storedDownloadDir = hasStored ? resolveStoredDownloadDir(stored.downloadDir) : ''
    const savedDownloadDir = resolveStoredDownloadDir(saved.downloadDir)
    this.downloadDir = storedDownloadDir || savedDownloadDir || this.config.downloadDir
    this.allowedDownloadDirs = new Set([this.downloadDir, ...(savedCache?.downloadDirs || [])])
    this.outgoing = new Map((savedCache?.outgoing || []).map((item) => [item.id, outgoingHistoryToEntry(item)]))
    this.received = (savedCache?.received || []).map((item) => ({ ...item }))
    for (const item of this.received) {
      if (item.kind === 'file' && item.savedPath) this.allowedDownloadDirs.add(path.dirname(item.savedPath))
    }
    this.clientSettings = {
      panelRefreshSeconds: hasStored
        ? normalizeRefreshSeconds(stored.panelRefreshSeconds, DEFAULT_PANEL_REFRESH_SECONDS)
        : normalizeRefreshSeconds(saved.panelRefreshSeconds, DEFAULT_PANEL_REFRESH_SECONDS),
      idleRefreshSeconds: hasStored
        ? normalizeRefreshSeconds(stored.idleRefreshSeconds, DEFAULT_IDLE_REFRESH_SECONDS)
        : normalizeRefreshSeconds(saved.idleRefreshSeconds, DEFAULT_IDLE_REFRESH_SECONDS),
    }
    const recentList = normalizeRecentPeers(hasStored ? stored.recentPeers : saved.recentPeers)
    this.recentPeers = new Map(recentList.map((item) => [item.id, item.lastTransferAt]))
    const storedRecent = JSON.stringify(hasStored ? (stored.recentPeers || []) : [])
    const localRecent = JSON.stringify(normalizeRecentPeers(saved.recentPeers))
    const needsStorage = this.identityStore.available && (
      !hasStored
      || stored.instanceId !== this.id
      || stored.displayName !== this.name
      || stored.avatar !== this.avatar
      || stored.avatarImage !== this.avatarImage
      || stored.accessAcknowledged !== this.accessAcknowledged
      || stored.panelRefreshSeconds !== this.clientSettings.panelRefreshSeconds
      || stored.idleRefreshSeconds !== this.clientSettings.idleRefreshSeconds
      || normalizeDownloadDir(stored.downloadDir) !== this.downloadDir
      || storedRecent !== JSON.stringify(recentList)
    )
    const needsLocal = !saved.instanceId
      || saved.displayName !== this.name
      || saved.avatar !== this.avatar
      || saved.avatarImage !== this.avatarImage
      || saved.accessAcknowledged !== this.accessAcknowledged
      || saved.panelRefreshSeconds !== this.clientSettings.panelRefreshSeconds
      || saved.idleRefreshSeconds !== this.clientSettings.idleRefreshSeconds
      || normalizeDownloadDir(saved.downloadDir) !== this.downloadDir
      || localRecent !== JSON.stringify(recentList)
    if (needsStorage || needsLocal) {
      await this.persistIdentity({ strict: false })
    } else {
      try {
        await this.persistState()
      } catch (error) {
        this.log('warn', '[lan-drop] could not write local state:', error)
      }
    }
  }

  cacheData() {
    return {
      cacheVersion: CACHE_DATA_VERSION,
      instanceId: this.id,
      displayName: this.name,
      avatar: this.avatar,
      avatarImage: this.avatarImage,
      panelRefreshSeconds: this.clientSettings.panelRefreshSeconds,
      idleRefreshSeconds: this.clientSettings.idleRefreshSeconds,
      downloadDir: this.downloadDir,
      downloadDirs: [...this.allowedDownloadDirs],
      recentPeers: encodeRecentPeers(this.recentPeers),
      accessAcknowledged: this.accessAcknowledged === true,
      outgoing: [...this.outgoing.values()]
        .filter(terminalOutgoing)
        .sort((left, right) => right.createdAt - left.createdAt)
        .map((out) => this.publicOutgoing(out)),
      received: this.received.map((item) => ({ ...item })),
    }
  }

  async persistState() {
    const write = async () => {
      await mkdir(this.dataDir, { recursive: true })
      const savedAt = Date.now()
      const payload = `${JSON.stringify({
        ...this.cacheData(),
        savedAt,
      }, null, 2)}\n`
      const tempFile = `${this.stateFile}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
      try {
        await writeFile(tempFile, payload, 'utf8')
        await rename(tempFile, this.stateFile)
        this.cacheSavedAt = savedAt
        this.cacheError = null
      } catch (error) {
        this.cacheError = error instanceof Error ? error.message : String(error)
        throw error
      } finally {
        await rm(tempFile, { force: true }).catch(() => {})
      }
    }
    const next = this._stateWrite.then(write, write)
    this._stateWrite = next.then(() => undefined, () => undefined)
    return next
  }

  async queueStatePersist() {
    try {
      await this.persistState()
    } catch (error) {
      this.log('warn', '[lan-drop] could not write local transfer history:', error)
    }
  }

  cacheInfo() {
    let outgoingCount = 0
    for (const out of this.outgoing.values()) if (terminalOutgoing(out)) outgoingCount += 1
    return {
      file: this.stateFile,
      backupDir: this.backupDir,
      savedAt: this.cacheSavedAt,
      lastError: this.cacheError,
      outgoingCount,
      receivedCount: this.received.length,
    }
  }

  hasActiveTransfers() {
    for (const rec of this.incoming.values()) {
      if (['pending', 'accepted', 'receiving'].includes(rec.status)) return true
    }
    for (const out of this.outgoing.values()) {
      if (!terminalOutgoing(out)) return true
    }
    return false
  }

  async writeCacheBackup(prefix = 'lan-drop-cache') {
    const exportedAt = new Date()
    const document = createCacheDocument(this.cacheData(), exportedAt)
    const payload = serializeCacheDocument(document)
    await mkdir(this.backupDir, { recursive: true })
    const stamp = backupTimestamp(exportedAt)
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const file = path.join(this.backupDir, `${prefix}-${stamp}${attempt ? `-${attempt}` : ''}.json`)
      try {
        await writeFile(file, payload, { encoding: 'utf8', flag: 'wx' })
        return {
          path: file,
          exportedAt: document.exportedAt,
          bytes: Buffer.byteLength(payload, 'utf8'),
          outgoingCount: document.data.outgoing.length,
          receivedCount: document.data.received.length,
        }
      } catch (error) {
        if (error && error.code === 'EEXIST') continue
        throw error
      }
    }
    throw apiError('CACHE_EXPORT_FAILED', 'Could not create a unique backup file.', 500)
  }

  captureCacheState() {
    return {
      id: this.id,
      name: this.name,
      avatar: this.avatar,
      avatarImage: this.avatarImage,
      accessAcknowledged: this.accessAcknowledged,
      clientSettings: { ...this.clientSettings },
      downloadDir: this.downloadDir,
      allowedDownloadDirs: new Set(this.allowedDownloadDirs),
      recentPeers: new Map(this.recentPeers),
      outgoing: new Map(this.outgoing),
      received: this.received,
      incoming: new Map(this.incoming),
    }
  }

  restoreCacheState(previous) {
    this.id = previous.id
    this.name = previous.name
    this.avatar = previous.avatar
    this.avatarImage = previous.avatarImage
    this.accessAcknowledged = previous.accessAcknowledged
    this.clientSettings = previous.clientSettings
    this.downloadDir = previous.downloadDir
    this.allowedDownloadDirs = previous.allowedDownloadDirs
    this.recentPeers = previous.recentPeers
    this.outgoing = previous.outgoing
    this.received = previous.received
    this.incoming = previous.incoming
  }

  applyCacheData(data) {
    this.id = data.instanceId
    this.name = data.displayName
    this.avatar = data.avatar
    this.avatarImage = data.avatarImage
    this.accessAcknowledged = data.accessAcknowledged
    this.clientSettings = {
      panelRefreshSeconds: data.panelRefreshSeconds,
      idleRefreshSeconds: data.idleRefreshSeconds,
    }
    this.downloadDir = data.downloadDir
    this.allowedDownloadDirs = new Set([data.downloadDir, ...data.downloadDirs])
    for (const item of data.received) {
      if (item.kind === 'file' && item.savedPath) this.allowedDownloadDirs.add(path.dirname(item.savedPath))
    }
    this.recentPeers = new Map(data.recentPeers.map((item) => [item.id, item.lastTransferAt]))
    this.outgoing = new Map(data.outgoing.map((item) => [item.id, outgoingHistoryToEntry(item)]))
    this.received = data.received.map((item) => ({ ...item }))
    this.incoming.clear()
  }

  async exportCache() {
    return this.writeCacheBackup('lan-drop-cache')
  }

  async importCache(raw) {
    const data = parseCacheDocument(raw)
    this.prune()
    if (this.hasActiveTransfers()) {
      throw apiError('CACHE_BUSY', 'Finish or cancel active transfers before replacing local data.', 409)
    }
    const backup = await this.writeCacheBackup('lan-drop-before-import')
    const previous = this.captureCacheState()
    try {
      this.applyCacheData(data)
      await this.persistState()
    } catch (error) {
      this.restoreCacheState(previous)
      await this.persistState().catch(() => {})
      throw error
    }
    if (this.identityStore.available) {
      try {
        await this.identityStore.save(this.identityRecord())
      } catch (error) {
        this.log('warn', '[lan-drop] could not save restored identity to DSH storage:', error)
      }
    }
    if (this.online && this.discovery) {
      try {
        this.discovery.announce('hello')
      } catch {}
    }
    return {
      backupPath: backup.path,
      exportedAt: backup.exportedAt,
      outgoingCount: data.outgoing.length,
      receivedCount: data.received.length,
    }
  }

  async persistIdentity(options = {}) {
    const strict = options.strict !== false
    let storageError = null
    let localError = null
    if (this.identityStore.available) {
      try {
        await this.identityStore.save(this.identityRecord())
      } catch (error) {
        storageError = error
        this.log('warn', '[lan-drop] could not save identity to DSH storage:', error)
      }
    }
    try {
      await this.persistState()
    } catch (error) {
      localError = error
      this.log('warn', '[lan-drop] could not write local identity backup:', error)
    }
    if (!strict) return
    if (storageError) throw storageError
    if (!this.identityStore.available && localError) throw localError
  }

  identityRecord() {
    return {
      instanceId: this.id,
      displayName: this.name,
      avatar: this.avatar,
      avatarImage: this.avatarImage,
      panelRefreshSeconds: this.clientSettings.panelRefreshSeconds,
      idleRefreshSeconds: this.clientSettings.idleRefreshSeconds,
      downloadDir: this.downloadDir,
      recentPeers: encodeRecentPeers(this.recentPeers),
      accessAcknowledged: this.accessAcknowledged,
    }
  }

  async startHttpListener() {
    await new Promise((resolve) => {
      let settled = false
      const server = createHttpServer((req, res) => {
        this.handleLanRequest(req, res).catch((error) => {
          this.log('error', '[lan-drop] LAN request failed:', error)
          try { res.destroy() } catch {}
        })
      })
      server.requestTimeout = 0
      server.headersTimeout = 60000
      server.keepAliveTimeout = 5000
      this.httpServer = server
      const onListenError = (error) => {
        if (settled) return
        settled = true
        this.httpReady = false
        this.httpError = classifyListenError(error)
        if (this.httpServer === server) this.httpServer = null
        try { server.close() } catch {}
        this.log('warn', '[lan-drop] TCP listener unavailable:', error)
        resolve()
      }
      server.once('error', onListenError)
      server.listen(this.config.port, this.config.host, () => {
        if (settled) return
        settled = true
        server.removeListener('error', onListenError)
        server.on('error', (error) => this.log('warn', '[lan-drop] TCP listener error:', error))
        const address = server.address()
        this.actualPort = address && typeof address === 'object' ? address.port : this.config.port
        this.httpReady = true
        this.httpError = null
        resolve()
      })
    })
  }

  async startDiscoveryListener() {
    const discovery = new LanDiscovery({
      id: this.id,
      name: this.name,
      avatar: this.avatar,
      avatarHash: computeAvatarHash(this.avatarImage),
      port: this.actualPort,
      udpPort: this.config.udpPort,
      onAnnounce: (peer) => this.learnPeer(peer),
      onError: (error) => {
        // Broadcast errors on one virtual adapter should not mark discovery as down.
        // Startup failures are recorded by the catch below; after that, retry next tick.
        this.log('warn', '[lan-drop] discovery socket error:', error)
      },
    })
    this.discovery = discovery
    try {
      await discovery.start()
      if (this.stopping) {
        await discovery.stop()
        return
      }
      this.discoveryReady = true
      this.discoveryError = null
    } catch (error) {
      this.discoveryReady = false
      this.discoveryError = classifyListenError(error)
      if (this.discovery === discovery) this.discovery = null
      try { await discovery.stop() } catch {}
      this.log('warn', '[lan-drop] UDP discovery unavailable:', error)
    }
  }

  startAnnounceTimer() {
    if (!this.online || this.announceTimer || !this.discoveryReady || !this.discovery) return
    const announceTimer = setInterval(() => this.discovery?.announce('announce'), this.config.announceIntervalMs)
    if (typeof announceTimer.unref === 'function') announceTimer.unref()
    this.announceTimer = announceTimer
    this.timers.add(announceTimer)
    this.discovery.announce('hello')
  }

  stopAnnounceTimer() {
    if (!this.announceTimer) return
    clearInterval(this.announceTimer)
    this.timers.delete(this.announceTimer)
    this.announceTimer = null
  }

  startPruneTimer() {
    if (!this.online || this.pruneTimer || this.stopping) return
    const pruneTimer = setInterval(() => this.prune(), 1000)
    if (typeof pruneTimer.unref === 'function') pruneTimer.unref()
    this.pruneTimer = pruneTimer
    this.timers.add(pruneTimer)
  }

  stopPruneTimer() {
    if (!this.pruneTimer) return
    clearInterval(this.pruneTimer)
    this.timers.delete(this.pruneTimer)
    this.pruneTimer = null
  }

  async cancelTransfersForOffline() {
    const now = Date.now()
    for (const rec of this.incoming.values()) {
      if (!['pending', 'accepted', 'receiving'].includes(rec.status)) continue
      rec.status = 'failed'
      rec.errorCode = 'OFFLINE'
      rec.error = 'LAN Drop went offline.'
      rec.completedAt = now
      if (rec.kind === 'file') {
        await rm(path.join(rec.downloadDir || this.downloadDir, `.lan-drop-${rec.id}.part`), { force: true }).catch(() => {})
      }
    }
    for (const out of this.outgoing.values()) {
      if (terminalOutgoing(out)) continue
      out.status = 'canceled'
      out.errorCode = 'OFFLINE'
      out.error = 'LAN Drop went offline.'
      out.completedAt = now
      await this.removeStaged(out)
    }
    await this.queueStatePersist()
    for (const req of this.activeLocalUploads) {
      try { req.destroy(new Error('LAN Drop went offline')) } catch {}
    }
    this.activeLocalUploads.clear()
    for (const req of this.activeOutgoingRequests) {
      try { req.destroy(new Error('LAN Drop went offline')) } catch {}
    }
    this.activeOutgoingRequests.clear()
  }

  async pauseLan() {
    this.stopPruneTimer()
    this.stopAnnounceTimer()
    await this.cancelTransfersForOffline()
    this.peers.clear()
    if (this.discovery) {
      const discovery = this.discovery
      this.discovery = null
      this.discoveryReady = false
      try { await discovery.stop() } catch {}
    }
    this.discoveryReady = false
    this.discoveryError = null
    if (this.httpServer) {
      const server = this.httpServer
      this.httpServer = null
      this.httpReady = false
      this.httpError = null
      await new Promise((resolve) => {
        let done = false
        const finish = () => { if (!done) { done = true; resolve() } }
        try {
          server.close(finish)
          if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
        } catch {
          finish()
        }
        const wait = setTimeout(finish, 500)
        if (typeof wait.unref === 'function') wait.unref()
      })
    } else {
      this.httpReady = false
      this.httpError = null
    }
  }

  async resumeLan() {
    if (this.stopping) return
    await this.startHttpListener()
    if (this.stopping) return
    if (this.httpReady && this.config.enableDiscovery) await this.startDiscoveryListener()
    if (this.stopping) return
    this.startPruneTimer()
    this.startAnnounceTimer()
  }

  setOnline(online) {
    const next = online === true
    const operation = async () => {
      if (this._startPromise) await this._startPromise
      if (this.stopping) return this.online
      if (next === this.online) return this.online
      this.online = next
      if (next) await this.resumeLan()
      else await this.pauseLan()
      return this.online
    }
    this._presencePromise = this._presencePromise.then(operation, operation)
    return this._presencePromise
  }

  async stop() {
    if (this.stopPromise) return this.stopPromise
    this.stopping = true
    this.stopPromise = (async () => {
      await this._startPromise
      await this._presencePromise
      this.stopAnnounceTimer()
      for (const timer of this.timers) clearInterval(timer)
      this.timers.clear()
      for (const req of this.activeLocalUploads) {
        try { req.destroy(new Error('Plugin stopped')) } catch {}
      }
      this.activeLocalUploads.clear()
      for (const req of this.activeOutgoingRequests) {
        try { req.destroy(new Error('Plugin stopped')) } catch {}
      }
      this.activeOutgoingRequests.clear()
      if (this.discovery) {
        const discovery = this.discovery
        this.discovery = null
        this.discoveryReady = false
        try { await discovery.stop() } catch {}
      }
      if (this.httpServer) {
        const server = this.httpServer
        this.httpServer = null
        this.httpReady = false
        await new Promise((resolve) => {
          let done = false
          const finish = () => { if (!done) { done = true; resolve() } }
          try {
            server.close(finish)
            if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
          } catch {
            finish()
          }
          const wait = setTimeout(finish, 500)
          if (typeof wait.unref === 'function') wait.unref()
        })
      }
      for (const out of this.outgoing.values()) await this.removeStaged(out)
      for (const rec of this.incoming.values()) {
        if (rec.kind === 'file') {
          await rm(path.join(rec.downloadDir || this.downloadDir, `.lan-drop-${rec.id}.part`), { force: true }).catch(() => {})
        }
      }
      await rm(this.stagingDir, { recursive: true, force: true }).catch(() => {})
      await this._stateWrite
      await this.identityStore.close()
    })()
    return this.stopPromise
  }

  getAddresses() {
    const seen = new Set()
    for (const item of getIPv4Interfaces()) {
      if (!item.address.startsWith('169.254.')) seen.add(item.address)
    }
    return [...seen].sort()
  }

  learnPeer(peer) {
    if (!peer || !isValidId(peer.id) || peer.id === this.id) return
    const address = normalizeAddress(peer.address)
    const port = Number(peer.port)
    if (!address || !Number.isInteger(port) || port < 1 || port > 65535) return
    const now = Date.now()
    const previous = this.peers.get(peer.id)
    // A different device at the same address and port means DHCP reassigned the
    // endpoint; drop the stale identity instead of showing or routing to both.
    for (const [otherId, other] of this.peers) {
      if (otherId !== peer.id && other.address === address && other.port === port) {
        this.peers.delete(otherId)
      }
    }
    const avatar = normalizeAvatar(peer.avatar)
    const avatarHash = normalizeAvatarHash(peer.avatarHash)
    const sameImage = previous && previous.avatarHash === avatarHash
    const next = {
      id: peer.id,
      name: sanitizeDisplayName(peer.name, previous?.name || 'DSH Device'),
      avatar,
      avatarHash,
      avatarImage: sameImage ? previous.avatarImage || '' : '',
      address,
      port,
      lastSeen: now,
      firstSeen: previous?.firstSeen || now,
    }
    this.peers.set(peer.id, next)
    if (avatarHash && !next.avatarImage) this.scheduleAvatarFetch(next, avatarHash)
  }

  scheduleAvatarFetch(peer, avatarHash) {
    if (this.stopping || !avatarHash) return
    const key = `${peer.id}:${avatarHash}`
    if (this.avatarFetches.has(key)) return
    const now = Date.now()
    if (now - (this.avatarFetchAttempts.get(key) || 0) < 15000) return
    this.avatarFetchAttempts.set(key, now)
    const task = this.fetchPeerAvatar(peer.address, peer.port, avatarHash).then((avatarImage) => {
      const current = this.peers.get(peer.id)
      if (current && current.avatarHash === avatarHash) current.avatarImage = avatarImage
    }).catch((error) => {
      this.log('info', '[lan-drop] avatar fetch skipped:', error instanceof Error ? error.message : String(error))
    }).finally(() => {
      this.avatarFetches.delete(key)
    })
    this.avatarFetches.set(key, task)
  }

  fetchPeerAvatar(address, port, avatarHash) {
    return new Promise((resolve, reject) => {
      let settled = false
      const fail = (error) => {
        if (settled) return
        settled = true
        reject(error)
      }
      const req = httpRequest({
        host: address,
        port,
        path: `${LAN_PREFIX}/avatar?hash=${encodeURIComponent(avatarHash)}`,
        method: 'GET',
        headers: { Connection: 'close' },
      }, (res) => {
        if (res.statusCode !== 200) {
          res.resume()
          fail(new Error(`avatar request returned HTTP ${res.statusCode}`))
          return
        }
        const mime = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
        if (!['image/webp', 'image/png', 'image/jpeg'].includes(mime)) {
          res.resume()
          fail(new Error('avatar response has an unsupported image type'))
          return
        }
        const chunks = []
        let size = 0
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > 18000) {
            res.destroy(new Error('avatar image is too large'))
            return
          }
          chunks.push(chunk)
        })
        res.on('error', fail)
        res.on('end', () => {
          if (settled) return
          try {
            const dataUrl = `data:${mime};base64,${Buffer.concat(chunks).toString('base64')}`
            if (computeAvatarHash(dataUrl) !== avatarHash) throw new Error('avatar hash mismatch')
            settled = true
            resolve(dataUrl)
          } catch (error) {
            fail(error)
          }
        })
      })
      req.setTimeout(4000, () => req.destroy(new Error('avatar request timed out')))
      req.on('error', fail)
      req.end()
    })
  }

  requirePeer(peerId) {
    this.prune()
    const peer = this.peers.get(peerId)
    if (!peer) throw apiError('PEER_NOT_FOUND', 'This device is offline. Select it again.', 404)
    return peer
  }

  refreshDiscovery() {
    if (!this.discovery || !this.discoveryReady) return false
    this.discovery.update({
      name: this.name,
      avatar: this.avatar,
      avatarHash: computeAvatarHash(this.avatarImage),
      port: this.actualPort,
    })
    this.discovery.announce('hello')
    return true
  }

  async refreshAccessState(options = {}) {
    if (!this.accessManager) return this.accessState
    try {
      const raw = await this.accessManager.probe({ force: options.force === true })
      this.accessState = finalizeAccess(raw, this.accessAcknowledged)
    } catch (error) {
      const platform = this.accessManager.platform
      this.accessState = finalizeAccess({
        platform,
        probeOk: false,
        status: 'unknown',
        reason: 'PROBE_FAILED',
        canAutoFix: platform === 'win32',
        canOpenSettings: platform === 'win32' || platform === 'darwin',
        error: error instanceof Error ? error.message : String(error),
      }, this.accessAcknowledged)
    }
    return this.accessState
  }

  async assertAccess() {
    if (!this.accessManager) return
    const access = await this.refreshAccessState()
    if (!access || access.ready !== true) {
      throw apiError('ACCESS_NOT_GRANTED', 'Allow local network access before using LAN Drop.', 403)
    }
  }

  async checkAccess() {
    return this.refreshAccessState({ force: true })
  }

  async fixAccess() {
    if (!this.accessManager) return this.accessState
    await this.accessManager.fixWindowsFirewall()
    const access = await this.refreshAccessState({ force: true })
    if (!access.ready) {
      throw apiError('ACCESS_FIX_INCOMPLETE', 'Windows Firewall still does not allow LAN Drop.', 409)
    }
    return access
  }

  async openAccessSettings(target) {
    if (!this.accessManager) {
      throw apiError('ACCESS_UNSUPPORTED', 'Permission shortcuts are not available when access checks are disabled.', 400)
    }
    await this.accessManager.openSettings(target)
    return this.accessState
  }

  async acknowledgeAccess() {
    if (!this.accessManager) return this.accessState
    if (this.accessManager.platform === 'win32' && this.accessState && this.accessState.probeOk) {
      throw apiError('ACCESS_AUTO_CHECKED', 'Windows firewall access is checked automatically.', 400)
    }
    const previous = this.accessAcknowledged
    this.accessAcknowledged = true
    try {
      await this.persistIdentity()
    } catch (error) {
      this.accessAcknowledged = previous
      throw error
    }
    return this.refreshAccessState()
  }

  async setDisplayName(value) {
    const cleaned = sanitizeDisplayName(value, '')
    if (!cleaned) throw apiError('INVALID_NAME', 'The device name cannot be empty.', 400)
    if (cleaned === this.name) return this.name
    const previous = this.name
    this.name = cleaned
    try {
      await this.persistIdentity()
    } catch (error) {
      this.name = previous
      throw error
    }
    this.refreshDiscovery()
    return this.name
  }

  async setAvatar(value) {
    if (!isValidAvatarInput(value)) {
      throw apiError('INVALID_AVATAR', 'Choose one of the available avatars.', 400)
    }
    const cleaned = normalizeAvatar(value)
    if (cleaned === this.avatar && !this.avatarImage) return this.avatar
    const previousAvatar = this.avatar
    const previousImage = this.avatarImage
    this.avatar = cleaned
    this.avatarImage = ''
    try {
      await this.persistIdentity()
    } catch (error) {
      this.avatar = previousAvatar
      this.avatarImage = previousImage
      throw error
    }
    this.refreshDiscovery()
    return this.avatar
  }

  async setAvatarImage(value) {
    if (!isValidAvatarImage(value)) {
      throw apiError('INVALID_AVATAR_IMAGE', 'Avatar image must be a small PNG, JPEG, or WebP data URL.', 400)
    }
    const cleaned = normalizeAvatarImage(value)
    if (cleaned === this.avatarImage) return this.avatarImage
    const previous = this.avatarImage
    this.avatarImage = cleaned
    try {
      await this.persistIdentity()
    } catch (error) {
      this.avatarImage = previous
      throw error
    }
    this.refreshDiscovery()
    return this.avatarImage
  }

  async setClientSettings(input = {}) {
    const next = {
      panelRefreshSeconds:
        input.panelRefreshSeconds === undefined
          ? this.clientSettings.panelRefreshSeconds
          : input.panelRefreshSeconds,
      idleRefreshSeconds:
        input.idleRefreshSeconds === undefined
          ? this.clientSettings.idleRefreshSeconds
          : input.idleRefreshSeconds,
    }
    if (!isValidRefreshSeconds(next.panelRefreshSeconds) || !isValidRefreshSeconds(next.idleRefreshSeconds)) {
      throw apiError(
        'INVALID_REQUEST',
        `Refresh intervals must be whole seconds between 1 and ${MAX_REFRESH_SECONDS}.`,
        400,
      )
    }
    if (
      next.panelRefreshSeconds === this.clientSettings.panelRefreshSeconds &&
      next.idleRefreshSeconds === this.clientSettings.idleRefreshSeconds
    ) {
      return this.clientSettings
    }
    const previous = this.clientSettings
    this.clientSettings = next
    try {
      await this.persistIdentity()
    } catch (error) {
      this.clientSettings = previous
      throw error
    }
    return this.clientSettings
  }

  async setDownloadDir(value) {
    const normalized = normalizeDownloadDir(value)
    if (!normalized || !path.isAbsolute(normalized)) {
      throw apiError('INVALID_DOWNLOAD_DIR', 'Enter an absolute folder path.', 400)
    }
    const resolved = path.resolve(normalized)
    if (resolved === this.downloadDir) return this.downloadDir
    try {
      await mkdir(resolved, { recursive: true })
      const info = await stat(resolved)
      if (!info.isDirectory()) throw new Error('The selected path is not a folder.')
      await access(resolved, constants.W_OK)
    } catch (error) {
      this.log('warn', '[lan-drop] download directory is unavailable:', error)
      throw apiError(
        'DOWNLOAD_DIR_UNAVAILABLE',
        'That folder cannot be used. Check the path and permissions, then try again.',
        400,
      )
    }
    const previous = this.downloadDir
    this.downloadDir = resolved
    try {
      await this.persistIdentity()
    } catch (error) {
      this.downloadDir = previous
      throw error
    }
    this.allowedDownloadDirs.add(previous)
    this.allowedDownloadDirs.add(resolved)
    return this.downloadDir
  }

  async pickDownloadDirectory(signal) {
    if (!this.pickDirectoryImpl) {
      throw apiError(
        'DIRECTORY_PICKER_UNAVAILABLE',
        'Folder picker is not available here. Enter the path manually.',
        400,
      )
    }
    try {
      const picked = await this.pickDirectoryImpl(signal)
      return typeof picked === 'string' && picked.trim() ? picked : null
    } catch (error) {
      if (signal && signal.aborted) return null
      if (error && (error.code === 'DIRECTORY_PICKER_UNAVAILABLE' || error.code === 'DIRECTORY_PICKER_FAILED')) {
        throw error
      }
      this.log('warn', '[lan-drop] folder picker failed:', error)
      throw apiError(
        'DIRECTORY_PICKER_FAILED',
        'Could not open the folder picker. Enter the path manually.',
        500,
      )
    }
  }

  async recordTransfer(peerId) {
    if (!isValidId(peerId)) return
    this.recentPeers.set(peerId, Date.now())
    if (this.recentPeers.size > 50) {
      const keep = encodeRecentPeers(this.recentPeers).slice(0, 50)
      this.recentPeers = new Map(keep.map((item) => [item.id, item.lastTransferAt]))
    }
    try {
      await this.persistIdentity()
    } catch (error) {
      this.log('warn', '[lan-drop] could not persist recent peer order:', error)
    }
  }

  createOutgoing(peer, kind, fields) {
    const now = Date.now()
    const out = {
      id: randomUUID(),
      kind,
      token: randomBytes(16).toString('hex'),
      peerId: peer.id,
      peerName: peer.name,
      peerAddress: peer.address,
      peerPort: peer.port,
      name: fields.name || '',
      mime: fields.mime || 'application/octet-stream',
      size: fields.size || 0,
      status: 'waiting',
      progress: 0,
      error: null,
      errorCode: null,
      createdAt: now,
      expiresAt: now + this.config.offerTtlMs,
      completedAt: null,
      internal: fields.internal || {},
    }
    this.outgoing.set(out.id, out)
    if (this.trimOutgoing()) void this.queueStatePersist()
    return out
  }

  outgoingOffer(out) {
    const payload = {
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'offer',
      id: out.id,
      kind: out.kind,
      token: out.token,
      targetId: out.peerId,
      from: { id: this.id, name: this.name, avatar: this.avatar, avatarHash: computeAvatarHash(this.avatarImage), port: this.actualPort },
      createdAt: out.createdAt,
      expiresAt: out.expiresAt,
      name: out.name,
      size: out.size,
      mime: out.mime,
    }
    if (out.kind === 'text') payload.text = out.internal.text
    else payload.sha256 = out.internal.sha256
    return payload
  }

  async sendOffer(out) {
    await this.postJsonTo(out.peerAddress, out.peerPort, `${LAN_PREFIX}/offers`, this.outgoingOffer(out), 5000)
  }

  async sendText(peerId, text) {
    if (typeof text !== 'string' || !text.trim()) throw apiError('EMPTY_TEXT', 'Enter some text first.', 400)
    if (Array.from(text).length > this.config.maxTextLength) {
      throw apiError('TEXT_TOO_LONG', `Text exceeds the ${this.config.maxTextLength} character limit.`, 413)
    }
    await this.assertAccess()
    const peer = this.requirePeer(peerId)
    const out = this.createOutgoing(peer, 'text', {
      name: '',
      mime: 'text/plain; charset=utf-8',
      size: Buffer.byteLength(text, 'utf8'),
      internal: { text },
    })
    try {
      await this.sendOffer(out)
      return out
    } catch (error) {
      this.failOutgoing(out, error)
      throw error
    }
  }

  async receiveLocalFile(req, url) {
    await this.assertAccess()
    this.activeLocalUploads.add(req)
    let out = null
    let staged = null
    try {
      const peer = this.requirePeer(url.searchParams.get('peerId') || '')
      const name = safeFileName(url.searchParams.get('name') || '', `file-${Date.now()}`)
      const mime = cleanMime(url.searchParams.get('mime') || req.headers['content-type'])
      let expected = Number(url.searchParams.get('size'))
      if (!Number.isFinite(expected) || expected < 0) {
        const fromHeader = Number(req.headers['content-length'])
        expected = Number.isFinite(fromHeader) && fromHeader >= 0 ? fromHeader : -1
      }
      if (expected > this.config.maxFileBytes) {
        throw apiError('FILE_TOO_LARGE', 'The file exceeds the configured size limit.', 413)
      }
      out = this.createOutgoing(peer, 'file', {
        name,
        mime,
        size: expected >= 0 ? expected : 0,
        internal: { bytes: 0, expected, sha256: null, stagedPath: null },
      })
      out.status = 'preparing'
      staged = path.join(this.stagingDir, `${out.id}.part`)
      out.internal.stagedPath = staged
      await mkdir(this.stagingDir, { recursive: true })

      const hash = createHash('sha256')
      let bytes = 0
      const meter = new Transform({
        transform: (chunk, _encoding, callback) => {
          bytes += chunk.length
          if (bytes > this.config.maxFileBytes) {
            callback(apiError('FILE_TOO_LARGE', 'The file exceeds the configured size limit.', 413))
            return
          }
          if (expected >= 0 && bytes > expected) {
            callback(apiError('SIZE_MISMATCH', 'The received byte count does not match the declared size.', 400))
            return
          }
          hash.update(chunk)
          out.internal.bytes = bytes
          if (expected > 0) out.progress = Math.min(99, Math.round((bytes / expected) * 100))
          callback(null, chunk)
        },
      })
      await pipeline(req, meter, createWriteStream(staged, { flags: 'wx' }))
      if (expected >= 0 && bytes !== expected) {
        throw apiError('SIZE_MISMATCH', 'The received byte count does not match the declared size.', 400)
      }

      out.size = bytes
      out.internal.sha256 = hash.digest('hex')
      out.internal.bytes = bytes
      out.status = 'waiting'
      out.progress = 0
      out.expiresAt = Date.now() + this.config.offerTtlMs
      try {
        await this.sendOffer(out)
      } catch (error) {
        await this.removeStaged(out)
        this.failOutgoing(out, error)
        throw error
      }
      return out
    } catch (error) {
      const normalized = normalizeError(error)
      if (out && !terminalOutgoing(out)) {
        await this.removeStaged(out)
        this.failOutgoing(out, normalized)
      } else if (staged) {
        await rm(staged, { force: true }).catch(() => {})
      }
      throw normalized
    } finally {
      this.activeLocalUploads.delete(req)
    }
  }

  failOutgoing(out, error) {
    if (terminalOutgoing(out)) return
    const normalized = normalizeError(error)
    out.status = 'failed'
    out.errorCode = normalized.code
    out.error = normalized.message
    out.completedAt = Date.now()
    void this.queueStatePersist()
    void this.removeStaged(out)
  }

  async removeStaged(out) {
    const stagedPath = out && out.internal ? out.internal.stagedPath : null
    if (!stagedPath) return
    out.internal.stagedPath = null
    await rm(stagedPath, { force: true }).catch(() => {})
  }

  async postJsonTo(address, port, pathName, payload, timeoutMs) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8')
    return await new Promise((resolve, reject) => {
      let settled = false
      const fail = (error) => {
        if (settled) return
        settled = true
        reject(error)
      }
      const req = httpRequest({
        host: address,
        port,
        path: pathName,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': body.length,
          Connection: 'close',
        },
      }, (res) => {
        const chunks = []
        let size = 0
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > MAX_JSON_RESPONSE) {
            res.destroy(new Error('Response is too large'))
            return
          }
          chunks.push(chunk)
        })
        res.on('error', fail)
        res.on('end', () => {
          if (settled) return
          let parsed = null
          try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {}
          const status = res.statusCode || 0
          if (status >= 200 && status < 300 && parsed && parsed.ok !== false) {
            settled = true
            resolve(parsed)
            return
          }
          const detail = parsed && parsed.error && typeof parsed.error === 'object' ? parsed.error : {}
          fail(apiError(
            typeof detail.code === 'string' ? detail.code : 'PEER_REJECTED',
            typeof detail.message === 'string' ? detail.message : `The other device refused the request (HTTP ${status})`,
            502,
          ))
        })
      })
      req.setTimeout(timeoutMs, () => {
        const timeout = new Error('The other device did not respond in time.')
        timeout.code = 'ETIMEDOUT'
        req.destroy(timeout)
      })
      req.on('error', fail)
      req.end(body)
    })
  }

  handleOffer(body, remoteAddress) {
    if (!body || body.protocol !== PROTOCOL || body.version !== PROTOCOL_VERSION || body.type !== 'offer') {
      throw apiError('BAD_PROTOCOL', 'Unsupported offer payload.', 400)
    }
    if (!isValidId(body.id) || !isValidToken(body.token)) {
      throw apiError('INVALID_REQUEST', 'The offer id or token is invalid.', 400)
    }
    if (!body.from || !isValidId(body.from.id) || !Number.isInteger(body.from.port)
      || body.from.port < 1 || body.from.port > 65535 || body.from.id === this.id) {
      throw apiError('INVALID_REQUEST', 'The sender identity is invalid.', 400)
    }
    const fromAddress = normalizeAddress(remoteAddress)
    if (!fromAddress) throw apiError('INVALID_REQUEST', 'The sender address is invalid.', 400)
    if (!['text', 'file'].includes(body.kind)) throw apiError('INVALID_REQUEST', 'Unknown transfer kind.', 400)
    // targetId is optional for compatibility with older senders, but when
    // present the offer must be addressed to this exact device identity.
    if (body.targetId !== undefined) {
      if (!isValidId(body.targetId)) throw apiError('INVALID_REQUEST', 'The target device id is invalid.', 400)
      if (body.targetId !== this.id) {
        throw apiError('WRONG_RECIPIENT', 'This transfer is addressed to a different device.', 409)
      }
    }

    this.prune()
    const existing = this.incoming.get(body.id)
    if (existing) {
      if (existing.fromId !== body.from.id || existing.token !== body.token) {
        throw apiError('OFFER_CONFLICT', 'That offer id is already in use.', 409)
      }
      return { status: existing.status, expiresAt: existing.expiresAt }
    }

    const fromName = sanitizeDisplayName(body.from.name, 'DSH Device')
    const fromAvatar = normalizeAvatar(body.from.avatar)
    const fromAvatarHash = normalizeAvatarHash(body.from.avatarHash)
    const now = Date.now()
    let record
    if (body.kind === 'text') {
      if (typeof body.text !== 'string' || !body.text.trim()) throw apiError('EMPTY_TEXT', 'The text is empty.', 400)
      if (Array.from(body.text).length > this.config.maxTextLength) {
        throw apiError('TEXT_TOO_LONG', 'The text exceeds the configured limit.', 413)
      }
      record = {
        id: body.id,
        kind: 'text',
        token: body.token,
        fromId: body.from.id,
        fromName,
        fromAvatar,
        fromAvatarHash,
        fromAddress,
        fromPort: body.from.port,
        name: '',
        mime: 'text/plain; charset=utf-8',
        size: Buffer.byteLength(body.text, 'utf8'),
        text: body.text,
        status: 'pending',
        createdAt: now,
        expiresAt: now + this.config.offerTtlMs,
        approvedAt: null,
      }
    } else {
      const size = body.size
      if (!Number.isSafeInteger(size) || size < 0 || size > this.config.maxFileBytes) {
        throw apiError('FILE_TOO_LARGE', 'The file size is invalid or exceeds the configured limit.', 413)
      }
      if (typeof body.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(body.sha256)) {
        throw apiError('INVALID_REQUEST', 'The file digest is missing or invalid.', 400)
      }
      record = {
        id: body.id,
        kind: 'file',
        token: body.token,
        fromId: body.from.id,
        fromName,
        fromAvatar,
        fromAvatarHash,
        fromAddress,
        fromPort: body.from.port,
        name: safeFileName(body.name, 'file'),
        mime: cleanMime(body.mime),
        size,
        sha256: body.sha256.toLowerCase(),
        status: 'pending',
        createdAt: now,
        expiresAt: now + this.config.offerTtlMs,
        approvedAt: null,
        bytes: 0,
        progress: 0,
        error: null,
        errorCode: null,
        completedAt: null,
      }
    }
    this.incoming.set(record.id, record)
    this.learnPeer({
      id: body.from.id,
      name: fromName,
      avatar: fromAvatar,
      avatarHash: fromAvatarHash,
      address: fromAddress,
      port: body.from.port,
    })
    return { status: record.status, expiresAt: record.expiresAt }
  }

  handleDecision(body, remoteAddress) {
    if (!body || body.protocol !== PROTOCOL || body.version !== PROTOCOL_VERSION || body.type !== 'decision') {
      throw apiError('BAD_PROTOCOL', 'Unsupported decision payload.', 400)
    }
    if (!isValidId(body.id) || typeof body.token !== 'string' || typeof body.accepted !== 'boolean') {
      throw apiError('INVALID_REQUEST', 'The decision payload is invalid.', 400)
    }
    this.prune()
    const out = this.outgoing.get(body.id)
    if (!out) throw apiError('OFFER_NOT_FOUND', 'That outgoing offer no longer exists.', 404)
    if (!safeEqual(body.token, out.token)) throw apiError('BAD_TOKEN', 'The offer token is invalid.', 403)
    if (normalizeAddress(remoteAddress) !== out.peerAddress) {
      throw apiError('WRONG_SENDER', 'The decision came from an unexpected address.', 403)
    }

    if (out.status === 'sent') return { status: 'sent' }
    if (out.status === 'declined' || out.status === 'canceled' || out.status === 'failed') {
      throw apiError('OFFER_CLOSED', 'That offer is already closed.', 410)
    }
    if (out.status === 'expired') {
      const inGrace = out.kind === 'text' && Date.now() <= out.expiresAt + 10000
      if (!inGrace) throw apiError('OFFER_EXPIRED', 'The offer expired.', 410)
      out.status = 'waiting'
      out.completedAt = null
      out.error = null
      out.errorCode = null
    }
    if (!body.accepted) {
      if (out.status === 'waiting') {
        out.status = 'declined'
        out.errorCode = 'DECLINED'
        out.error = 'The recipient declined the transfer.'
        out.completedAt = Date.now()
        void this.queueStatePersist()
        void this.removeStaged(out)
      }
      return { status: out.status }
    }
    if (out.kind === 'text') {
      out.status = 'sent'
      out.progress = 100
      out.completedAt = Date.now()
      void this.queueStatePersist()
      void this.recordTransfer(out.peerId)
      return { status: 'sent' }
    }
    if (out.status === 'waiting') {
      out.status = 'uploading'
      out.progress = 0
      out.acceptedAt = Date.now()
      setImmediate(() => { void this.uploadOutgoing(out) })
    }
    return { status: out.status }
  }

  handleCancel(body, remoteAddress) {
    if (!body || body.protocol !== PROTOCOL || body.version !== PROTOCOL_VERSION || body.type !== 'cancel') {
      throw apiError('BAD_PROTOCOL', 'Unsupported cancel payload.', 400)
    }
    if (!isValidId(body.id) || typeof body.token !== 'string') {
      throw apiError('INVALID_REQUEST', 'The cancel payload is invalid.', 400)
    }
    const rec = this.incoming.get(body.id)
    if (!rec) throw apiError('OFFER_NOT_FOUND', 'That incoming offer no longer exists.', 404)
    if (!safeEqual(body.token, rec.token)) throw apiError('BAD_TOKEN', 'The offer token is invalid.', 403)
    if (normalizeAddress(remoteAddress) !== rec.fromAddress) {
      throw apiError('WRONG_SENDER', 'The cancel came from an unexpected address.', 403)
    }
    if (rec.status === 'received') return { status: 'received' }
    if (rec.status === 'receiving') throw apiError('TRANSFER_IN_PROGRESS', 'The transfer has already started.', 409)
    if (rec.status === 'pending' || rec.status === 'accepted') {
      rec.status = 'canceled'
      rec.errorCode = 'CANCELED'
      rec.error = 'The sender canceled the transfer.'
      rec.completedAt = Date.now()
    }
    return { status: rec.status }
  }

  async deliverDecision(rec, accepted) {
    await this.postJsonTo(rec.fromAddress, rec.fromPort, `${LAN_PREFIX}/decisions`, {
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'decision',
      id: rec.id,
      token: rec.token,
      accepted,
      from: { id: this.id, name: this.name, avatar: this.avatar, avatarHash: computeAvatarHash(this.avatarImage), port: this.actualPort },
    }, 5000)
  }

  async acceptIncoming(id) {
    await this.assertAccess()
    this.prune()
    const rec = this.incoming.get(id)
    if (!rec) throw apiError('INCOMING_NOT_FOUND', 'That incoming request is no longer available.', 404)
    if (rec.status === 'received') return rec
    if (rec.status === 'expired') throw apiError('INCOMING_EXPIRED', 'That incoming request has expired.', 410)
    if (rec.status !== 'pending') {
      if (rec.status === 'accepted' && rec.approvedAt) return rec
      throw apiError('INCOMING_DECIDED', 'That incoming request has already been handled.', 409)
    }
    rec.approvedAt = Date.now()
    if (rec.kind === 'text') {
      rec.status = 'received'
      rec.completedAt = Date.now()
      this.addReceived(this.receivedFromIncoming(rec))
      await this.recordTransfer(rec.fromId)
      try {
        await this.deliverDecision(rec, true)
      } catch (error) {
        rec.receiptError = normalizeError(error).message
      }
      return rec
    }
    rec.status = 'accepted'
    rec.acceptedAt = Date.now()
    try {
      await this.deliverDecision(rec, true)
    } catch (error) {
      const normalized = normalizeError(error)
      if (rec.status === 'accepted' && rec.bytes === 0 && !rec.receivingStarted) rec.status = 'pending'
      if (normalized.code === 'OFFER_EXPIRED' || normalized.code === 'OFFER_CLOSED') {
        rec.status = 'expired'
        rec.completedAt = Date.now()
        throw apiError('INCOMING_EXPIRED', 'The sender is no longer offering that file.', 410)
      }
      throw normalized
    }
    return rec
  }

  async declineIncoming(id) {
    this.prune()
    const rec = this.incoming.get(id)
    if (!rec) throw apiError('INCOMING_NOT_FOUND', 'That incoming request is no longer available.', 404)
    if (rec.status === 'declined') return rec
    if (rec.status === 'expired') throw apiError('INCOMING_EXPIRED', 'That incoming request has expired.', 410)
    if (rec.status !== 'pending') throw apiError('INCOMING_DECIDED', 'That incoming request has already been handled.', 409)
    rec.status = 'declined'
    rec.errorCode = 'DECLINED'
    rec.completedAt = Date.now()
    try {
      await this.deliverDecision(rec, false)
    } catch (error) {
      rec.receiptError = normalizeError(error).message
    }
    return rec
  }

  async cancelOutgoing(id) {
    this.prune()
    const out = this.outgoing.get(id)
    if (!out) throw apiError('OUTGOING_NOT_FOUND', 'That outgoing request no longer exists.', 404)
    if (out.status === 'canceled' || out.status === 'expired' || out.status === 'declined') return out
    if (out.status !== 'waiting') {
      throw apiError('NOT_CANCELLABLE', 'This transfer has already started and cannot be canceled here.', 409)
    }
    out.status = 'canceled'
    out.errorCode = 'CANCELED'
    out.error = 'Canceled before the recipient accepted.'
    out.completedAt = Date.now()
    void this.queueStatePersist()
    void this.removeStaged(out)
    try {
      await this.postJsonTo(out.peerAddress, out.peerPort, `${LAN_PREFIX}/cancels`, {
        protocol: PROTOCOL,
        version: PROTOCOL_VERSION,
        type: 'cancel',
        id: out.id,
        token: out.token,
        from: { id: this.id, avatar: this.avatar },
      }, 2000)
    } catch {}
    return out
  }

  async uploadOutgoing(out) {
    const stagedPath = out.internal?.stagedPath
    if (!stagedPath || !existsSync(stagedPath)) {
      this.failOutgoing(out, apiError('STAGED_FILE_MISSING', 'The prepared file is no longer available.', 500))
      return
    }
    try {
      await new Promise((resolve, reject) => {
        let settled = false
        const fail = (error) => { if (!settled) { settled = true; reject(error) } }
        const req = httpRequest({
          host: out.peerAddress,
          port: out.peerPort,
          path: `${LAN_PREFIX}/uploads/${encodeURIComponent(out.id)}?token=${encodeURIComponent(out.token)}`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': out.size,
            'X-Lan-Drop-Sha256': out.internal.sha256,
            Connection: 'close',
          },
        }, (res) => {
          const chunks = []
          let size = 0
          res.on('data', (chunk) => {
            size += chunk.length
            if (size > MAX_JSON_RESPONSE) { res.destroy(new Error('Response is too large')); return }
            chunks.push(chunk)
          })
          res.on('error', fail)
          res.on('end', () => {
            if (settled) return
            let parsed = null
            try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {}
            const status = res.statusCode || 0
            if (status >= 200 && status < 300 && parsed && parsed.ok !== false) {
              settled = true
              resolve()
              return
            }
            const detail = parsed && parsed.error && typeof parsed.error === 'object' ? parsed.error : {}
            fail(apiError(
              typeof detail.code === 'string' ? detail.code : 'UPLOAD_REJECTED',
              typeof detail.message === 'string' ? detail.message : `The recipient refused the upload (HTTP ${status})`,
              502,
            ))
          })
        })
        this.activeOutgoingRequests.add(req)
        req.setTimeout(this.config.uploadTimeoutMs, () => {
          req.destroy(apiError('UPLOAD_TIMEOUT', 'The upload timed out.', 504))
        })
        req.on('error', fail)
        req.on('close', () => this.activeOutgoingRequests.delete(req))
        const reader = createReadStream(stagedPath)
        let sent = 0
        reader.on('data', (chunk) => {
          sent += chunk.length
          out.progress = out.size > 0 ? Math.min(99, Math.round((sent / out.size) * 100)) : 99
        })
        reader.on('error', (error) => req.destroy(error))
        reader.pipe(req)
      })
      if (out.status === 'uploading') {
        out.status = 'sent'
        out.progress = 100
        out.completedAt = Date.now()
        await this.queueStatePersist()
        await this.recordTransfer(out.peerId)
      }
    } catch (error) {
      if (out.status === 'uploading') this.failOutgoing(out, error)
    } finally {
      await this.removeStaged(out)
    }
  }

  async handleUpload(req, res, id, url, remoteAddress) {
    this.prune()
    const rec = this.incoming.get(id)
    if (!rec || rec.kind !== 'file') throw apiError('UPLOAD_NOT_FOUND', 'That file request no longer exists.', 404)
    const token = url.searchParams.get('token') || ''
    if (!safeEqual(token, rec.token)) throw apiError('BAD_TOKEN', 'The upload token is invalid.', 403)
    if (normalizeAddress(remoteAddress) !== rec.fromAddress) {
      throw apiError('WRONG_SENDER', 'The upload came from an unexpected address.', 403)
    }
    if (!rec.approvedAt) throw apiError('NOT_APPROVED', 'The recipient has not accepted that file.', 403)
    if (rec.status === 'received') throw apiError('ALREADY_RECEIVED', 'That file was already received.', 409)
    if (rec.status === 'expired' || rec.status === 'declined' || rec.status === 'canceled' || rec.status === 'failed') {
      throw apiError('INCOMING_CLOSED', 'That incoming request is closed.', 410)
    }
    if (rec.status === 'receiving') throw apiError('UPLOAD_IN_PROGRESS', 'That file is already being uploaded.', 409)
    if (rec.status === 'pending') rec.status = 'accepted'
    if (!['accepted', 'receiving'].includes(rec.status)) {
      throw apiError('INCOMING_CLOSED', 'That incoming request is closed.', 410)
    }
    if (rec.status === 'accepted' && rec.acceptedAt && Date.now() - rec.acceptedAt > Math.max(30000, this.config.uploadTimeoutMs)) {
      throw apiError('UPLOAD_EXPIRED', 'The acceptance window expired before the upload started.', 410)
    }

    const length = Number(req.headers['content-length'])
    if (!Number.isInteger(length) || length < 0) throw apiError('LENGTH_REQUIRED', 'A valid Content-Length header is required.', 411)
    if (length !== rec.size) throw apiError('SIZE_MISMATCH', 'The upload length does not match the offered file.', 400)
    if (String(req.headers['x-lan-drop-sha256'] || '').toLowerCase() !== rec.sha256) {
      throw apiError('HASH_MISMATCH', 'The offered and uploaded file digests do not match.', 400)
    }

    rec.status = 'receiving'
    rec.receivingStarted = true
    rec.bytes = 0
    rec.progress = 0
    rec.uploadStartedAt = Date.now()
    const downloadDir = this.downloadDir
    rec.downloadDir = downloadDir
    await mkdir(downloadDir, { recursive: true })
    const tempPath = path.join(downloadDir, `.lan-drop-${rec.id}.part`)
    const hash = createHash('sha256')
    let bytes = 0
    try {
      const meter = new Transform({
        transform: (chunk, _encoding, callback) => {
          bytes += chunk.length
          if (bytes > rec.size) {
            callback(apiError('SIZE_MISMATCH', 'More bytes arrived than the file declared.', 400))
            return
          }
          hash.update(chunk)
          rec.bytes = bytes
          rec.progress = rec.size > 0 ? Math.min(99, Math.round((bytes / rec.size) * 100)) : 99
          callback(null, chunk)
        },
      })
      await pipeline(req, meter, createWriteStream(tempPath, { flags: 'w' }))
      if (bytes !== rec.size) throw apiError('SIZE_MISMATCH', 'The upload ended before the whole file arrived.', 400)
      if (hash.digest('hex') !== rec.sha256) throw apiError('HASH_MISMATCH', 'The received file failed its integrity check.', 422)

      const finalPath = this.reserveDownloadPath(rec.name, downloadDir)
      try {
        await rename(tempPath, finalPath)
      } catch (error) {
        this.reservedPaths.delete(finalPath)
        throw error
      }
      this.reservedPaths.delete(finalPath)
      rec.status = 'received'
      rec.progress = 100
      rec.savedPath = finalPath
      rec.completedAt = Date.now()
      this.addReceived(this.receivedFromIncoming(rec))
      await this.recordTransfer(rec.fromId)
      writeJson(res, 200, { ok: true, id: rec.id, receivedAt: rec.completedAt })
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => {})
      const normalized = normalizeError(error)
      if (!['received', 'expired', 'declined', 'canceled'].includes(rec.status)) {
        rec.status = 'failed'
        rec.errorCode = normalized.code
        rec.error = normalized.message
        rec.completedAt = Date.now()
      }
      throw normalized
    }
  }

  reserveDownloadPath(name, downloadDir = this.downloadDir) {
    const dot = name.lastIndexOf('.')
    const stem = dot > 0 ? name.slice(0, dot) : name
    const ext = dot > 0 ? name.slice(dot) : ''
    for (let index = 0; index < 10000; index++) {
      const candidate = path.join(downloadDir, index === 0 ? name : `${stem} (${index})${ext}`)
      if (!existsSync(candidate) && !this.reservedPaths.has(candidate)) {
        this.reservedPaths.add(candidate)
        return candidate
      }
    }
    const fallback = path.join(downloadDir, `file-${Date.now()}-${randomBytes(3).toString('hex')}`)
    this.reservedPaths.add(fallback)
    return fallback
  }

  receivedFromIncoming(rec) {
    const item = {
      id: rec.id,
      kind: rec.kind,
      fromId: rec.fromId,
      fromName: rec.fromName,
      fromAvatar: rec.fromAvatar || '',
      fromAddress: rec.fromAddress,
      receivedAt: rec.completedAt || Date.now(),
    }
    if (rec.kind === 'text') {
      item.text = rec.text
      item.size = rec.size
      item.name = ''
      item.mime = rec.mime
    } else {
      item.name = rec.name
      item.size = rec.size
      item.mime = rec.mime
      item.savedPath = rec.savedPath
    }
    return item
  }

  addReceived(item) {
    this.received.unshift(item)
    if (this.received.length > MAX_RECEIVED) this.received.length = MAX_RECEIVED
  }

  async revealReceivedFile(id) {
    const item = this.received.find((entry) => entry.id === id && entry.kind === 'file')
    if (!item || !item.savedPath) {
      throw apiError('FILE_NOT_FOUND', 'That received file is no longer listed.', 404)
    }
    const savedPath = path.resolve(item.savedPath)
    const withinConfiguredDir = [...this.allowedDownloadDirs].some((root) => {
      const relative = path.relative(path.resolve(root), savedPath)
      return !!relative && !relative.startsWith('..') && !path.isAbsolute(relative)
    })
    if (!withinConfiguredDir) {
      throw apiError('FILE_LOCATION_DENIED', 'That file is outside the configured download directory.', 403)
    }
    if (!existsSync(savedPath)) {
      throw apiError('FILE_MISSING', 'The received file is no longer at its saved location.', 404)
    }
    await this.revealFileImpl(savedPath)
    return savedPath
  }

  trimOutgoing() {
    if (this.outgoing.size <= MAX_HISTORY_OUTGOING) return false
    const before = this.outgoing.size
    const terminal = [...this.outgoing.values()]
      .filter(terminalOutgoing)
      .sort((a, b) => (a.completedAt || a.createdAt) - (b.completedAt || b.createdAt))
    let remove = this.outgoing.size - MAX_HISTORY_OUTGOING
    for (const out of terminal) {
      if (remove <= 0) break
      this.outgoing.delete(out.id)
      remove--
    }
    return this.outgoing.size < before
  }

  prune() {
    const now = Date.now()
    let historyChanged = false
    for (const [id, peer] of this.peers) {
      if (now - peer.lastSeen > this.config.peerTimeoutMs) this.peers.delete(id)
    }
    for (const [id, rec] of this.incoming) {
      if (rec.status === 'pending' && rec.expiresAt <= now) {
        rec.status = 'expired'
        rec.errorCode = 'INCOMING_EXPIRED'
        rec.completedAt = now
      }
      if (rec.kind === 'file' && rec.status === 'accepted' && rec.acceptedAt
        && now - rec.acceptedAt > Math.max(5000, Math.min(60000, this.config.offerTtlMs))) {
        rec.status = 'failed'
        rec.errorCode = 'UPLOAD_DID_NOT_START'
        rec.error = 'The sender did not start the upload in time.'
        rec.completedAt = now
      }
      if (terminalIncoming(rec) && now - (rec.completedAt || now) > 5 * 60_000) this.incoming.delete(id)
    }
    for (const out of this.outgoing.values()) {
      if (out.status === 'waiting' && out.expiresAt <= now) {
        out.status = 'expired'
        out.errorCode = 'OFFER_EXPIRED'
        out.error = 'The recipient did not respond in time.'
        out.completedAt = now
        historyChanged = true
        void this.removeStaged(out)
      }
    }
    if (this.trimOutgoing()) historyChanged = true
    if (historyChanged) void this.queueStatePersist()
  }

  publicOutgoing(out) {
    let textPreview = ''
    if (out.kind === 'text') textPreview = String(out.internal.text || '').replace(/\s+/g, ' ').slice(0, 140)
    return {
      id: out.id,
      kind: out.kind,
      peerId: out.peerId,
      peerName: out.peerName,
      address: out.peerAddress,
      name: out.name,
      mime: out.mime,
      size: out.size,
      status: out.status,
      progress: out.progress || 0,
      error: out.error || null,
      errorCode: out.errorCode || null,
      createdAt: out.createdAt,
      expiresAt: out.expiresAt,
      completedAt: out.completedAt || null,
      textPreview,
    }
  }

  getState() {
    this.prune()
    const pendingIncoming = []
    const activeIncoming = []
    const failures = []
    const notices = []
    const now = Date.now()
    for (const rec of this.incoming.values()) {
      if (rec.status === 'pending') {
        const fromPeer = this.peers.get(rec.fromId)
        const fromAvatarHash = (fromPeer && fromPeer.avatarHash) || normalizeAvatarHash(rec.fromAvatarHash)
        pendingIncoming.push({
          id: rec.id,
          kind: rec.kind,
          fromId: rec.fromId,
          fromName: rec.fromName,
          fromAvatar: (fromPeer && fromPeer.avatar) || rec.fromAvatar || '',
          fromAvatarImage: (fromPeer && fromPeer.avatarImage) || '',
          fromAvatarHash,
          fromAddress: rec.fromAddress,
          name: rec.name,
          mime: rec.mime,
          size: rec.size,
          text: rec.kind === 'text' ? rec.text : undefined,
          createdAt: rec.createdAt,
          expiresAt: rec.expiresAt,
        })
      } else if (rec.status === 'accepted' || rec.status === 'receiving') {
        activeIncoming.push({
          id: rec.id,
          kind: 'file',
          fromId: rec.fromId,
          fromName: rec.fromName,
          fromAvatar: rec.fromAvatar || '',
          fromAddress: rec.fromAddress,
          name: rec.name,
          mime: rec.mime,
          size: rec.size,
          status: rec.status,
          bytes: rec.bytes || 0,
          progress: rec.status === 'accepted' ? 0 : rec.progress || 0,
          createdAt: rec.createdAt,
        })
      } else if (rec.status === 'failed' && (rec.completedAt || 0) >= now - 120_000) {
        failures.push({
          id: rec.id,
          kind: rec.kind,
          fromName: rec.fromName,
          name: rec.name,
          error: rec.error || 'The transfer was interrupted.',
          errorCode: rec.errorCode || 'TRANSFER_FAILED',
          completedAt: rec.completedAt || now,
        })
      } else if ((rec.status === 'canceled' || rec.status === 'expired') && (rec.completedAt || 0) >= now - 30_000) {
        notices.push({
          id: rec.id,
          kind: rec.kind,
          status: rec.status,
          fromName: rec.fromName,
          name: rec.name,
          completedAt: rec.completedAt || now,
        })
      }
    }
    pendingIncoming.sort((a, b) => a.createdAt - b.createdAt)
    activeIncoming.sort((a, b) => a.createdAt - b.createdAt)
    failures.sort((a, b) => b.completedAt - a.completedAt)
    notices.sort((a, b) => b.completedAt - a.completedAt)
    const peers = [...this.peers.values()]
      .sort((a, b) => (
        (this.recentPeers.get(b.id) || 0) - (this.recentPeers.get(a.id) || 0)
        || a.name.localeCompare(b.name)
        || a.id.localeCompare(b.id)
      ))
      .map((peer) => ({
        id: peer.id,
        name: peer.name,
        avatar: peer.avatar || '',
        avatarImage: peer.avatarImage || '',
        avatarHash: peer.avatarHash || '',
        lastTransferAt: this.recentPeers.get(peer.id) || 0,
        address: peer.address,
        port: peer.port,
        lastSeen: peer.lastSeen,
      }))
    const outgoing = [...this.outgoing.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((out) => this.publicOutgoing(out))
    return {
      self: {
        id: this.id,
        name: this.name,
        avatar: this.avatar,
        avatarImage: this.avatarImage,
        avatarHash: computeAvatarHash(this.avatarImage),
        addresses: this.getAddresses(),
        port: this.actualPort,
        downloadDir: this.downloadDir,
      },
      server: {
        httpReady: this.httpReady,
        discoveryReady: this.discoveryReady,
        discoveryEnabled: this.config.enableDiscovery,
        httpError: this.httpError,
        discoveryError: this.discoveryError,
        fatalError: this.fatalError,
        configuredPort: this.config.port,
        configuredUdpPort: this.config.udpPort,
        port: this.actualPort,
      },
      peers,
      pendingIncoming,
      activeIncoming,
      incomingFailures: failures,
      incomingNotices: notices,
      access: this.accessState || { ...ACCESS_CHECKING_STATE },
      outgoing,
      received: this.received.map((item) => ({ ...item })),
      limits: {
        maxFileBytes: this.config.maxFileBytes,
        maxTextLength: this.config.maxTextLength,
        offerTtlMs: this.config.offerTtlMs,
      },
      online: this.online,
      clientSettings: { ...this.clientSettings },
    }
  }

  /**
   * The management client only receives metadata and cacheable avatar URLs.
   * Base64 image payloads stay on the host and are served by /api/avatar.
   */
  getClientState() {
    const state = this.getState()
    const avatarUrl = (image, hash) =>
      image && hash ? `${API_PREFIX}/api/avatar?hash=${encodeURIComponent(hash)}` : ''
    return {
      ...state,
      self: {
        ...state.self,
        avatarImage: avatarUrl(state.self.avatarImage, state.self.avatarHash),
      },
      peers: state.peers.map((peer) => ({
        ...peer,
        avatarImage: avatarUrl(peer.avatarImage, peer.avatarHash),
      })),
      pendingIncoming: state.pendingIncoming.map((item) => ({
        ...item,
        fromAvatarImage: avatarUrl(item.fromAvatarImage, item.fromAvatarHash),
      })),
      cache: this.cacheInfo(),
    }
  }

  findAvatarImage(hash) {
    if (!hash) return ''
    if (this.avatarImage && computeAvatarHash(this.avatarImage) === hash) return this.avatarImage
    for (const peer of this.peers.values()) {
      if (peer.avatarImage && peer.avatarHash === hash) return peer.avatarImage
    }
    return ''
  }

  async handleManagementRequest(req, res) {
    try {
      const origin = req.headers.origin
      if (origin) {
        let originHost = ''
        try { originHost = new URL(origin).host } catch {}
        if (!originHost || originHost !== req.headers.host) {
          writeJson(res, 403, { ok: false, error: { code: 'ORIGIN_DENIED', message: 'Cross-origin requests are not allowed.' } })
          return
        }
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') {
        writeJson(res, 403, { ok: false, error: { code: 'ORIGIN_DENIED', message: 'Cross-site requests are not allowed.' } })
        return
      }
      const url = new URL(req.url || '/', 'http://lan-drop.local')
      const pathname = url.pathname
      if (!pathname.startsWith(`${API_PREFIX}/api/`)) {
        writeJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Not found.' } })
        return
      }
      const apiPath = pathname.slice(API_PREFIX.length)
      const method = req.method || 'GET'

      if (method === 'GET' && apiPath === '/api/state') {
        await this.refreshAccessState()
        this.metrics.stateRequests += 1
        this.metrics.lastStateAt = Date.now()
        writeJson(res, 200, { ok: true, state: this.getClientState() })
        return
      }
      if (method === 'GET' && apiPath === '/api/avatar') {
        const hash = normalizeAvatarHash(url.searchParams.get('hash') || '')
        const dataUrl = this.findAvatarImage(hash)
        if (!dataUrl) {
          writeJson(res, 404, {
            ok: false,
            error: { code: 'AVATAR_NOT_FOUND', message: 'No avatar matches that version.' },
          })
          return
        }
        const match = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
        if (!match) {
          writeJson(res, 404, {
            ok: false,
            error: { code: 'AVATAR_NOT_FOUND', message: 'The avatar cannot be decoded.' },
          })
          return
        }
        const body = Buffer.from(match[2], 'base64')
        res.writeHead(200, {
          'Content-Type': match[1],
          'Content-Length': body.length,
          'Cache-Control': 'private, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(body)
        return
      }
      this.metrics.actionRequests += 1
      if (method === 'POST' && apiPath === '/api/presence') {
        const body = await readJson(req, 1024)
        if (typeof body.online !== 'boolean') {
          throw apiError('INVALID_REQUEST', 'Provide online as true or false.', 400)
        }
        await this.setOnline(body.online)
        writeJson(res, 200, { ok: true, online: this.online, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/access/check') {
        await readJson(req, 16 * 1024)
        await this.checkAccess()
        writeJson(res, 200, { ok: true, access: this.accessState, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/access/fix') {
        await readJson(req, 16 * 1024)
        await this.fixAccess()
        writeJson(res, 200, { ok: true, access: this.accessState, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/access/open') {
        const body = await readJson(req, 16 * 1024)
        await this.openAccessSettings(body.target)
        writeJson(res, 200, { ok: true, access: this.accessState, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/access/acknowledge') {
        await readJson(req, 16 * 1024)
        await this.acknowledgeAccess()
        writeJson(res, 200, { ok: true, access: this.accessState, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/refresh') {
        this.refreshDiscovery()
        writeJson(res, 200, { ok: true, refreshed: this.discoveryReady, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/settings') {
        const body = await readJson(req, 32 * 1024)
        const hasRefreshSettings = body.panelRefreshSeconds !== undefined || body.idleRefreshSeconds !== undefined
        const hasDownloadDir = body.downloadDir !== undefined
        if (
          body.displayName === undefined
          && body.avatar === undefined
          && body.avatarImage === undefined
          && !hasRefreshSettings
          && !hasDownloadDir
        ) {
          throw apiError(
            'INVALID_REQUEST',
            'Provide a displayName, avatar, avatarImage, refresh interval, or downloadDir to update.',
            400,
          )
        }
        if (hasRefreshSettings) {
          await this.setClientSettings({
            panelRefreshSeconds: body.panelRefreshSeconds,
            idleRefreshSeconds: body.idleRefreshSeconds,
          })
        }
        if (hasDownloadDir) await this.setDownloadDir(body.downloadDir)
        if (body.displayName !== undefined) await this.setDisplayName(body.displayName)
        if (body.avatar !== undefined) await this.setAvatar(body.avatar)
        if (body.avatarImage !== undefined) await this.setAvatarImage(body.avatarImage)
        writeJson(res, 200, {
          ok: true,
          name: this.name,
          avatar: this.avatar,
          avatarImage: this.avatarImage,
          downloadDir: this.downloadDir,
          state: this.getClientState(),
        })
        return
      }
      if (method === 'POST' && apiPath === '/api/cache/export') {
        await readJson(req, 16 * 1024)
        const result = await this.exportCache()
        writeJson(res, 200, { ok: true, ...result, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/cache/import') {
        const body = await readJson(req, MAX_CACHE_FILE_BYTES + 64 * 1024)
        const document = body && Object.prototype.hasOwnProperty.call(body, 'document') ? body.document : body
        const result = await this.importCache(document)
        writeJson(res, 200, { ok: true, ...result, state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/download-dir/pick') {
        const controller = new AbortController()
        const abort = () => controller.abort()
        req.once('aborted', abort)
        res.once('close', () => {
          if (!res.writableEnded) abort()
        })
        const picked = await this.pickDownloadDirectory(controller.signal)
        writeJson(res, 200, { ok: true, path: picked })
        return
      }
      if (method === 'POST' && apiPath === '/api/outgoing/text') {
        const body = await readJson(req, Math.max(256 * 1024, this.config.maxTextLength * 4 + 16384))
        const out = await this.sendText(body.peerId, body.text)
        writeJson(res, 200, { ok: true, transfer: this.publicOutgoing(out), state: this.getClientState() })
        return
      }
      if (method === 'POST' && apiPath === '/api/outgoing/file') {
        const out = await this.receiveLocalFile(req, url)
        writeJson(res, 200, { ok: true, transfer: this.publicOutgoing(out), state: this.getClientState() })
        return
      }
      const incomingMatch = /^\/api\/incoming\/([^/]+)\/(accept|decline)$/.exec(apiPath)
      if (method === 'POST' && incomingMatch) {
        const id = decodeURIComponent(incomingMatch[1])
        await readJson(req, 16 * 1024)
        if (incomingMatch[2] === 'accept') await this.acceptIncoming(id)
        else await this.declineIncoming(id)
        writeJson(res, 200, { ok: true, state: this.getClientState() })
        return
      }
      const cancelMatch = /^\/api\/outgoing\/([^/]+)\/cancel$/.exec(apiPath)
      if (method === 'POST' && cancelMatch) {
        await readJson(req, 16 * 1024)
        await this.cancelOutgoing(decodeURIComponent(cancelMatch[1]))
        writeJson(res, 200, { ok: true, state: this.getClientState() })
        return
      }
      const revealMatch = /^\/api\/received\/([^/]+)\/reveal$/.exec(apiPath)
      if (method === 'POST' && revealMatch) {
        await readJson(req, 16 * 1024)
        const savedPath = await this.revealReceivedFile(decodeURIComponent(revealMatch[1]))
        writeJson(res, 200, { ok: true, path: savedPath, state: this.getClientState() })
        return
      }
      writeJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Not found.' } })
    } catch (error) {
      const normalized = normalizeError(error)
      if (normalized.status >= 500) this.log('warn', '[lan-drop] management request failed:', error)
      if (!res.headersSent && !res.writableEnded && !res.destroyed) {
        writeJson(res, normalized.status, { ok: false, error: { code: normalized.code, message: normalized.message } })
      }
    }
  }

  async handleLanRequest(req, res) {
    try {
      if (!this.online) {
        writeJson(res, 503, {
          ok: false,
          error: { code: 'OFFLINE', message: 'LAN Drop is currently offline.' },
        })
        return
      }
      const url = new URL(req.url || '/', 'http://lan-drop.local')
      const pathname = url.pathname
      const method = req.method || 'GET'
      if (method === 'GET' && pathname === `${LAN_PREFIX}/ping`) {
        writeJson(res, 200, {
          ok: true,
          protocol: PROTOCOL,
          version: PROTOCOL_VERSION,
          id: this.id,
          name: this.name,
          port: this.actualPort,
          metrics: { ...this.metrics },
          access: this.accessState
            ? {
                platform: this.accessState.platform,
                status: this.accessState.status,
                ready: this.accessState.ready === true,
                reason: this.accessState.reason || null,
              }
            : null,
          identityStorage: {
            available: this.identityStore.available === true,
            error: this.identityStore.lastError || null,
          },
        })
        return
      }
      if (method === 'GET' && pathname === `${LAN_PREFIX}/avatar`) {
        const hash = normalizeAvatarHash(url.searchParams.get('hash') || '')
        if (!hash || !this.avatarImage || computeAvatarHash(this.avatarImage) !== hash) {
          writeJson(res, 404, { ok: false, error: { code: 'AVATAR_NOT_FOUND', message: 'No avatar matches that version.' } })
          return
        }
        const match = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(this.avatarImage)
        if (!match) {
          writeJson(res, 404, { ok: false, error: { code: 'AVATAR_NOT_FOUND', message: 'The avatar cannot be decoded.' } })
          return
        }
        const body = Buffer.from(match[2], 'base64')
        res.writeHead(200, {
          'Content-Type': match[1],
          'Content-Length': body.length,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(body)
        return
      }
      if (method === 'POST' && pathname === `${LAN_PREFIX}/offers`) {
        const body = await readJson(req, Math.max(256 * 1024, this.config.maxTextLength * 4 + 16384))
        const result = this.handleOffer(body, req.socket.remoteAddress || '')
        writeJson(res, 200, { ok: true, ...result })
        return
      }
      if (method === 'POST' && pathname === `${LAN_PREFIX}/decisions`) {
        const body = await readJson(req, 64 * 1024)
        const result = this.handleDecision(body, req.socket.remoteAddress || '')
        writeJson(res, 200, { ok: true, ...result })
        return
      }
      if (method === 'POST' && pathname === `${LAN_PREFIX}/cancels`) {
        const body = await readJson(req, 64 * 1024)
        const result = this.handleCancel(body, req.socket.remoteAddress || '')
        writeJson(res, 200, { ok: true, ...result })
        return
      }
      const uploadMatch = new RegExp(`^${LAN_PREFIX.replace(/\//g, '\\/')}\\/uploads\\/([^/]+)$`).exec(pathname)
      if (method === 'POST' && uploadMatch) {
        await this.handleUpload(req, res, decodeURIComponent(uploadMatch[1]), url, req.socket.remoteAddress || '')
        return
      }
      writeJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Not found.' } })
    } catch (error) {
      const normalized = normalizeError(error)
      if (normalized.status >= 500) this.log('warn', '[lan-drop] LAN request failed:', error)
      if (!res.headersSent && !res.writableEnded && !res.destroyed) {
        writeJson(res, normalized.status, { ok: false, error: { code: normalized.code, message: normalized.message } })
      } else if (!res.destroyed) {
        try { res.destroy() } catch {}
      }
    }
  }
}

export function writeJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(body)
}

export function readJson(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > limit) {
        fail(apiError('PAYLOAD_TOO_LARGE', 'The request body is too large.', 413))
        try { req.destroy() } catch {}
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      if (size === 0) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(apiError('INVALID_JSON', 'The request body is not valid JSON.', 400))
      }
    })
    req.on('error', (error) => fail(normalizeError(error)))
    req.on('aborted', () => fail(apiError('REQUEST_ABORTED', 'The request was interrupted.', 400)))
  })
}
