import path from 'node:path'
import {
  normalizeAvatar,
  normalizeAvatarImage,
  normalizeDownloadDir,
  normalizeRecentPeers,
  normalizeRefreshSeconds,
  DEFAULT_IDLE_REFRESH_SECONDS,
  DEFAULT_PANEL_REFRESH_SECONDS,
} from './identity-store.js'
import {
  apiError,
  cleanMime,
  isValidId,
  normalizeAddress,
  safeFileName,
  sanitizeDisplayName,
} from './protocol.js'

export const CACHE_FORMAT = 'dsh-lan-drop-cache'
export const CACHE_VERSION = 1
export const CACHE_DATA_VERSION = 1
export const MAX_CACHE_FILE_BYTES = 8 * 1024 * 1024
export const MAX_CACHE_OUTGOING = 120
export const MAX_CACHE_RECEIVED = 50
export const MAX_CACHE_DOWNLOAD_DIRS = 100
export const MAX_CACHE_TEXT_CHARS = 1_000_000

const OUTGOING_HISTORY_STATUSES = new Set(['sent', 'declined', 'failed', 'canceled', 'expired'])

function objectValue(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null
}

function timestamp(value) {
  return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0
}

function nullableTimestamp(value) {
  return Number.isFinite(value) && value > 0 ? Math.trunc(value) : null
}

function byteSize(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0
}

function percentage(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0
}

function shortText(value, fallback = '') {
  return typeof value === 'string' ? value.slice(0, 1000) : fallback
}

function absoluteStoredPath(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 4096 || /[\u0000-\u001f]/.test(trimmed)) return ''
  if (!path.isAbsolute(trimmed)) return ''
  try {
    return path.resolve(trimmed)
  } catch {
    return ''
  }
}

function normalizedDownloadDirs(value, mainDir) {
  const directories = []
  const seen = new Set()
  for (const candidate of [mainDir, ...(Array.isArray(value) ? value : [])]) {
    const directory = absoluteStoredPath(normalizeDownloadDir(candidate))
    if (!directory) continue
    const key = process.platform === 'win32' ? directory.toLowerCase() : directory
    if (seen.has(key)) continue
    seen.add(key)
    directories.push(directory)
    if (directories.length >= MAX_CACHE_DOWNLOAD_DIRS) break
  }
  return directories
}

/**
 * Only finished outgoing transfers belong in durable history. A waiting or
 * uploading offer cannot be resumed after a restart and stays in memory only.
 */
export function normalizeCachedOutgoing(value) {
  const items = []
  const seen = new Set()
  for (const raw of Array.isArray(value) ? value : []) {
    const item = objectValue(raw)
    if (!item || !isValidId(item.id) || seen.has(item.id)) continue
    if (!['text', 'file'].includes(item.kind) || !OUTGOING_HISTORY_STATUSES.has(item.status)) continue
    if (!isValidId(item.peerId)) continue
    const createdAt = timestamp(item.createdAt)
    if (!createdAt) continue
    const previewSource = item.textPreview !== undefined ? item.textPreview : item.text
    const textPreview =
      item.kind === 'text' && typeof previewSource === 'string'
        ? previewSource.replace(/\s+/g, ' ').trim().slice(0, 140)
        : ''
    seen.add(item.id)
    items.push({
      id: item.id,
      kind: item.kind,
      peerId: item.peerId,
      peerName: sanitizeDisplayName(item.peerName, 'DSH Device'),
      address: normalizeAddress(item.address),
      name: item.kind === 'file' ? safeFileName(item.name, 'file') : '',
      mime: cleanMime(item.mime),
      size: byteSize(item.size),
      status: item.status,
      progress: item.status === 'sent' ? 100 : percentage(item.progress),
      error: typeof item.error === 'string' && item.error ? shortText(item.error) : null,
      errorCode: typeof item.errorCode === 'string' && item.errorCode ? shortText(item.errorCode) : null,
      createdAt,
      expiresAt: timestamp(item.expiresAt),
      completedAt: nullableTimestamp(item.completedAt),
      textPreview,
    })
  }
  return items.sort((left, right) => right.createdAt - left.createdAt).slice(0, MAX_CACHE_OUTGOING)
}

export function normalizeCachedReceived(value) {
  const items = []
  const seen = new Set()
  for (const raw of Array.isArray(value) ? value : []) {
    const item = objectValue(raw)
    if (!item || !isValidId(item.id) || seen.has(item.id)) continue
    if (!['text', 'file'].includes(item.kind) || !isValidId(item.fromId)) continue
    const receivedAt = timestamp(item.receivedAt)
    if (!receivedAt) continue
    const base = {
      id: item.id,
      kind: item.kind,
      fromId: item.fromId,
      fromName: sanitizeDisplayName(item.fromName, 'DSH Device'),
      fromAvatar: normalizeAvatar(item.fromAvatar),
      fromAddress: normalizeAddress(item.fromAddress),
      receivedAt,
    }
    if (item.kind === 'text') {
      if (typeof item.text !== 'string' || !item.text.trim() || item.text.length > MAX_CACHE_TEXT_CHARS) continue
      seen.add(item.id)
      items.push({
        ...base,
        text: item.text,
        size: byteSize(item.size) || Buffer.byteLength(item.text, 'utf8'),
        name: '',
        mime: cleanMime(item.mime || 'text/plain; charset=utf-8'),
      })
      continue
    }
    const savedPath = absoluteStoredPath(item.savedPath)
    if (!savedPath) continue
    seen.add(item.id)
    items.push({
      ...base,
      name: safeFileName(item.name, 'file'),
      size: byteSize(item.size),
      mime: cleanMime(item.mime),
      savedPath,
    })
  }
  return items.sort((left, right) => right.receivedAt - left.receivedAt).slice(0, MAX_CACHE_RECEIVED)
}

export function normalizeCacheData(value) {
  const raw = objectValue(value)
  if (!raw) return null
  const downloadDir = absoluteStoredPath(normalizeDownloadDir(raw.downloadDir))
  return {
    cacheVersion: CACHE_DATA_VERSION,
    instanceId: isValidId(raw.instanceId) ? raw.instanceId : '',
    displayName: sanitizeDisplayName(raw.displayName, ''),
    avatar: normalizeAvatar(raw.avatar),
    avatarImage: normalizeAvatarImage(raw.avatarImage),
    panelRefreshSeconds: normalizeRefreshSeconds(raw.panelRefreshSeconds, DEFAULT_PANEL_REFRESH_SECONDS),
    idleRefreshSeconds: normalizeRefreshSeconds(raw.idleRefreshSeconds, DEFAULT_IDLE_REFRESH_SECONDS),
    downloadDir,
    downloadDirs: normalizedDownloadDirs(raw.downloadDirs, downloadDir),
    recentPeers: normalizeRecentPeers(raw.recentPeers),
    accessAcknowledged: raw.accessAcknowledged === true,
    outgoing: normalizeCachedOutgoing(raw.outgoing),
    received: normalizeCachedReceived(raw.received),
  }
}

/** Accepts a LAN Drop export wrapper or a raw state.json cache document. */
export function parseCacheDocument(value) {
  const raw = objectValue(value)
  if (!raw) throw apiError('CACHE_INVALID_FILE', 'That file is not a valid LAN Drop backup.', 400)
  let data = raw
  if (Object.prototype.hasOwnProperty.call(raw, 'format')) {
    if (raw.format !== CACHE_FORMAT) {
      throw apiError('CACHE_INVALID_FILE', 'That file is not a LAN Drop backup.', 400)
    }
    if (raw.version !== CACHE_VERSION) {
      throw apiError(
        'CACHE_VERSION_UNSUPPORTED',
        'That backup was created by an unsupported version of LAN Drop.',
        400,
      )
    }
    data = raw.data
  }
  const normalized = normalizeCacheData(data)
  if (!normalized || !normalized.instanceId || !normalized.displayName || !normalized.downloadDir) {
    throw apiError('CACHE_INVALID_FILE', 'The backup is missing required LAN Drop data.', 400)
  }
  return normalized
}

export function createCacheDocument(data, exportedAt = new Date()) {
  return {
    format: CACHE_FORMAT,
    version: CACHE_VERSION,
    exportedAt: exportedAt.toISOString(),
    data,
  }
}

export function serializeCacheDocument(document) {
  const payload = `${JSON.stringify(document, null, 2)}\n`
  if (Buffer.byteLength(payload, 'utf8') > MAX_CACHE_FILE_BYTES) {
    throw apiError('CACHE_TOO_LARGE', 'That backup file is too large.', 413)
  }
  return payload
}

/** Rebuilds the in-memory outgoing shape without restoring secrets or active work. */
export function outgoingHistoryToEntry(item) {
  return {
    id: item.id,
    kind: item.kind,
    token: '',
    peerId: item.peerId,
    peerName: item.peerName,
    peerAddress: item.address || '',
    peerPort: 0,
    name: item.name,
    mime: item.mime,
    size: item.size,
    status: item.status,
    progress: item.progress,
    error: item.error,
    errorCode: item.errorCode,
    createdAt: item.createdAt,
    expiresAt: item.expiresAt,
    completedAt: item.completedAt,
    internal: item.kind === 'text' ? { text: item.textPreview || '' } : {},
    restored: true,
  }
}
