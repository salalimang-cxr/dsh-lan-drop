export function formatBytes(value: unknown): string {
  const bytes = Number(value) || 0
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let current = bytes / 1024
  let index = 0
  while (current >= 1024 && index < units.length - 1) {
    current /= 1024
    index += 1
  }
  return `${current >= 10 ? current.toFixed(0) : current.toFixed(1)} ${units[index]}`
}
export function formatTime(timestamp: number, locale: string): string {
  try {
    return new Date(timestamp).toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return new Date(timestamp).toLocaleTimeString()
  }
}
export function formatDateTime(timestamp: number, locale: string): string {
  try {
    return new Date(timestamp).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return new Date(timestamp).toLocaleString()
  }
}
export function initials(name: string | null | undefined): string {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length > 1)
    return Array.from((words[0][0] + words[1][0]).toUpperCase())
      .slice(0, 2)
      .join('')
  return Array.from(words[0] || '?')
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
