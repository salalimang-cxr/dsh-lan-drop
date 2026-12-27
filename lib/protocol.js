import { isIP } from 'node:net'

export const PROTOCOL = 'dsh-lan-drop'
export const PROTOCOL_VERSION = 1
export const API_PREFIX = '/__lan-drop'
export const LAN_PREFIX = '/lan-drop/v1'
export const MAX_DISPLAY_NAME = 48
// Most filesystems cap a single basename at 255 bytes. Keeping 240 UTF-8 bytes
// leaves room for collision prefixes while also staying under NTFS's 255 UTF-16 units.
export const MAX_FILE_NAME_BYTES = 240

export class AppError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = status
  }
}

export function apiError(code, message, status = 400) {
  return new AppError(code, message, status)
}

export function isValidId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{8,128}$/.test(value)
}

export function isValidToken(value) {
  return typeof value === 'string' && /^[a-f0-9]{32,128}$/.test(value)
}

export function sanitizeDisplayName(raw, fallback = 'DSH Device') {
  const value = typeof raw === 'string' ? raw : ''
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return fallback
  return Array.from(cleaned).slice(0, MAX_DISPLAY_NAME).join('')
}

function utf8Length(value) {
  return Buffer.byteLength(value, 'utf8')
}

function truncateUtf8(value, maxBytes) {
  let result = ''
  let bytes = 0
  for (const char of value) {
    const size = Buffer.byteLength(char, 'utf8')
    if (bytes + size > maxBytes) break
    result += char
    bytes += size
  }
  return result
}

/** Turn an untrusted display name into one safe basename inside the download directory. */
export function safeFileName(raw, fallback = 'file') {
  let name = typeof raw === 'string' ? raw : ''
  name = name.replace(/\\/g, '/')
  name = name.slice(name.lastIndexOf('/') + 1)
  name = name
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  name = name.replace(/[. ]+$/g, '')
  if (!name || name === '.' || name === '..') name = fallback

  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(stem.toUpperCase())) name = `_${name}`

  if (utf8Length(name) > MAX_FILE_NAME_BYTES) {
    const extDot = name.lastIndexOf('.')
    const candidateExt = extDot > 0 ? name.slice(extDot) : ''
    const ext = candidateExt && utf8Length(candidateExt) <= 32 ? candidateExt : ''
    const base = ext ? name.slice(0, extDot) : name
    const shortBase = truncateUtf8(base, MAX_FILE_NAME_BYTES - utf8Length(ext)).replace(/[. ]+$/g, '')
    name = shortBase ? shortBase + ext : truncateUtf8(name, MAX_FILE_NAME_BYTES)
  }
  return name || fallback
}

export function normalizeAddress(address) {
  if (typeof address !== 'string') return ''
  let value = address.trim()
  if (value.startsWith('::ffff:')) value = value.slice(7)
  if (value === '::1') return '127.0.0.1'
  return isIP(value) === 4 ? value : ''
}

export function cleanMime(value) {
  const mime = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (!mime || mime.length > 120 || /[\r\n]/.test(mime)) return 'application/octet-stream'
  return mime
}

export function normalizeError(error, fallbackMessage = 'Unexpected error') {
  if (error instanceof AppError) return error
  const code = error && typeof error.code === 'string' ? error.code : ''
  if (['ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET'].includes(code)) {
    return new AppError('PEER_UNREACHABLE', `Cannot reach the other device (${code})`, 502)
  }
  if ((error && error.name === 'AbortError') || code === 'ERR_STREAM_PREMATURE_CLOSE') {
    return new AppError('TRANSFER_ABORTED', 'The transfer was interrupted', 400)
  }
  const message = error && typeof error.message === 'string' && error.message ? error.message : fallbackMessage
  return new AppError('INTERNAL', message, 500)
}

export function classifyListenError(error) {
  const code = error && typeof error.code === 'string' ? error.code : ''
  if (code === 'EADDRINUSE') return { code: 'PORT_IN_USE', message: String(error.message || 'Address already in use') }
  if (code === 'EACCES' || code === 'EPERM') return { code: 'PORT_FORBIDDEN', message: String(error.message || 'Permission denied') }
  return { code: 'LISTEN_FAILED', message: String(error && error.message ? error.message : 'Unable to listen') }
}
