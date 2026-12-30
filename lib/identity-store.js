import { createHash } from 'node:crypto'
import { isValidId, sanitizeDisplayName } from './protocol.js'

export const IDENTITY_DOMAIN_NAME = 'lan_drop_identity'
export const AVATAR_IMAGE_MAX_CHARS = 24000
export const DEFAULT_PANEL_REFRESH_SECONDS = 1
export const DEFAULT_IDLE_REFRESH_SECONDS = 30
export const MIN_REFRESH_SECONDS = 1
export const MAX_REFRESH_SECONDS = 86400
export const MAX_DOWNLOAD_DIR_CHARS = 4096
export const AVATAR_CHOICES = Object.freeze([
  '🐼',
  '🦊',
  '🐱',
  '🐶',
  '🐸',
  '🐨',
  '🐯',
  '🐰',
  '🐹',
  '🐧',
  '🐙',
  '🐳',
  '🦄',
  '🐝',
  '🌙',
  '⭐',
  '🚀',
  '🍀',
])

export function normalizeAvatar(value) {
  return typeof value === 'string' && AVATAR_CHOICES.includes(value) ? value : ''
}

export function isValidAvatarInput(value) {
  return value === '' || (typeof value === 'string' && AVATAR_CHOICES.includes(value))
}

export function isValidAvatarImage(value) {
  if (value === '') return true
  if (typeof value !== 'string' || value.length > AVATAR_IMAGE_MAX_CHARS) return false
  const match = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) return false
  const bytes = Buffer.from(match[2], 'base64')
  if (bytes.length === 0 || bytes.length > 18000) return false
  return bytes.toString('base64') === match[2]
}

export function isValidRefreshSeconds(value) {
  return Number.isInteger(value) && value >= MIN_REFRESH_SECONDS && value <= MAX_REFRESH_SECONDS
}

export function normalizeRefreshSeconds(value, fallback) {
  return isValidRefreshSeconds(value) ? value : fallback
}

export function normalizeDownloadDir(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_DOWNLOAD_DIR_CHARS || /[\u0000-\u001f]/.test(trimmed)) return ''
  return trimmed
}

export function normalizeAvatarImage(value) {
  return isValidAvatarImage(value) ? value : ''
}

export function computeAvatarHash(value) {
  return value && isValidAvatarImage(value)
    ? createHash('sha256').update(value, 'utf8').digest('hex')
    : ''
}

export function normalizeAvatarHash(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) ? value : ''
}

export function normalizeRecentPeers(value) {
  const entries = Array.isArray(value) ? value : []
  const latest = new Map()
  for (const item of entries) {
    if (!item || typeof item !== 'object' || !isValidId(item.id) || !Number.isFinite(item.lastTransferAt) || item.lastTransferAt <= 0) {
      continue
    }
    if ((latest.get(item.id) || 0) < item.lastTransferAt) latest.set(item.id, item.lastTransferAt)
  }
  return [...latest.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 50)
    .map(([id, lastTransferAt]) => ({ id, lastTransferAt }))
}

/** Validates a DSH storage record and normalizes older/partial shapes. */
export function normalizeIdentityRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('lan-drop identity record must be an object')
  }
  return {
    instanceId: isValidId(raw.instanceId) ? raw.instanceId : '',
    displayName: sanitizeDisplayName(raw.displayName, ''),
    avatar: normalizeAvatar(raw.avatar),
    avatarImage: normalizeAvatarImage(raw.avatarImage),
    panelRefreshSeconds: normalizeRefreshSeconds(raw.panelRefreshSeconds, DEFAULT_PANEL_REFRESH_SECONDS),
    idleRefreshSeconds: normalizeRefreshSeconds(raw.idleRefreshSeconds, DEFAULT_IDLE_REFRESH_SECONDS),
    downloadDir: normalizeDownloadDir(raw.downloadDir),
    recentPeers: normalizeRecentPeers(raw.recentPeers),
    accessAcknowledged: raw.accessAcknowledged === true,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  }
}

const identityRecordSchema = Object.freeze({ parse: normalizeIdentityRecord })

/**
 * Uses the public storage-domain contract without importing any DSH package:
 * the domain facility only calls `valueSchema.parse` when it opens stored
 * records. The record lives under DSH-managed storage, not the plugin's folder.
 */
export const IDENTITY_DOMAIN_SPEC = Object.freeze({
  name: IDENTITY_DOMAIN_NAME,
  version: 1,
  layout: 'single',
  tables: Object.freeze({
    profiles: Object.freeze({ valueSchema: identityRecordSchema }),
  }),
})

export class IdentityStore {
  constructor(storageDomain) {
    this.storageDomain = storageDomain || null
    this.domain = null
    this.available = false
    this.record = undefined
    this.lastError = null
  }

  async open() {
    if (!this.storageDomain) return undefined
    try {
      this.domain = await this.storageDomain.open(IDENTITY_DOMAIN_SPEC)
      this.available = true
      this.record = this.domain.table('profiles').get('self')
      this.lastError = null
      return this.record
    } catch (error) {
      this.domain = null
      this.available = false
      this.lastError = error instanceof Error ? error.message : String(error)
      return undefined
    }
  }

  getRecord() {
    return this.record
  }

  async save(record) {
    if (!this.domain) throw new Error('DSH storage is not available')
    const normalized = normalizeIdentityRecord({ ...record, updatedAt: Date.now() })
    await this.domain.table('profiles').put('self', normalized)
    this.record = normalized
    return normalized
  }

  async close() {
    const domain = this.domain
    this.domain = null
    this.available = false
    if (!domain) return
    try {
      await domain.close()
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : String(error)
    }
  }
}
