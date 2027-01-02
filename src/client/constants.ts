import type { ClientSettings } from './types'

export const MIN_REFRESH_SECONDS = 1
export const MAX_REFRESH_SECONDS = 86400
export const DEFAULT_CLIENT_SETTINGS = {
  panelRefreshSeconds: 1,
  idleRefreshSeconds: 30,
} satisfies ClientSettings

export const PANEL_ID = 'lan-drop'
export const NS = 'lan-drop'
export const API_PREFIX = '/__lan-drop'
export const AVATAR_CHOICES = [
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
]
export const AVATAR_IMAGE_MAX_CHARS = 24000
export const CACHE_FORMAT = 'dsh-lan-drop-cache'
export const CACHE_VERSION = 1
export const MAX_CACHE_FILE_BYTES = 8 * 1024 * 1024
