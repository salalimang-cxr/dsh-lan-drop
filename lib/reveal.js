import { spawn } from 'node:child_process'
import path from 'node:path'
import { apiError } from './protocol.js'

/**
 * Build the native "reveal this file" command for the current desktop OS.
 * Windows Explorer selects the file, macOS Finder reveals it, and Linux opens
 * the containing folder.
 */
export function buildRevealCommand(platform, filePath) {
  if (platform === 'win32') {
    return { command: 'explorer.exe', args: ['/select,', filePath] }
  }
  if (platform === 'darwin') {
    return { command: 'open', args: ['-R', filePath] }
  }
  if (platform === 'linux') {
    return { command: 'xdg-open', args: [path.posix.dirname(filePath)] }
  }
  throw apiError('REVEAL_UNSUPPORTED', 'Opening the file location is not supported on this system.', 400)
}

/**
 * Launch the platform file manager without blocking the plugin request.
 * The returned promise resolves once the OS process was spawned; it does not
 * wait for the user to close the file manager window.
 */
export function revealFileLocation(filePath, options = {}) {
  const platform = options.platform || process.platform
  const { command, args } = buildRevealCommand(platform, filePath)
  return new Promise((resolve, reject) => {
    let settled = false
    let child
    try {
      child = spawn(command, args, { detached: true, stdio: 'ignore' })
    } catch (error) {
      reject(apiError('REVEAL_FAILED', 'Could not open the file location.', 500))
      return
    }
    child.once('error', () => {
      if (settled) return
      settled = true
      reject(apiError('REVEAL_FAILED', 'Could not open the file location.', 500))
    })
    child.once('spawn', () => {
      if (settled) return
      settled = true
      try { child.unref() } catch {}
      resolve()
    })
  })
}
