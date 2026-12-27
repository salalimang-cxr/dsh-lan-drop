import dgram from 'node:dgram'
import os from 'node:os'
import { normalizeAvatar, normalizeAvatarHash } from './identity-store.js'
import { PROTOCOL, PROTOCOL_VERSION, isValidId, sanitizeDisplayName } from './protocol.js'

export function getIPv4Interfaces() {
  const result = []
  const all = os.networkInterfaces()
  for (const [name, addresses] of Object.entries(all)) {
    for (const item of addresses || []) {
      if (item.family === 'IPv4' && !item.internal) {
        result.push({ name, address: item.address, netmask: item.netmask })
      }
    }
  }
  return result
}

function ipv4ToInt(address) {
  return address.split('.').reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0)
}

function intToIpv4(value) {
  return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.')
}

export function broadcastAddresses(interfaces = getIPv4Interfaces()) {
  const targets = new Set(['255.255.255.255'])
  for (const item of interfaces) {
    if (!item.netmask || !item.netmask.includes('.')) continue
    const mask = ipv4ToInt(item.netmask)
    const address = ipv4ToInt(item.address)
    targets.add(intToIpv4((address | (~mask >>> 0)) >>> 0))
  }
  return [...targets]
}

export class LanDiscovery {
  constructor(options) {
    this.id = options.id
    this.name = options.name
    this.avatar = normalizeAvatar(options.avatar)
    this.avatarHash = normalizeAvatarHash(options.avatarHash)
    this.port = options.port
    this.udpPort = options.udpPort
    this.targets = options.targets || broadcastAddresses()
    this.onAnnounce = options.onAnnounce
    this.onError = options.onError || (() => {})
    this.socket = null
    this.boundPort = 0
    this.started = false
    this.stopping = false
  }

  start() {
    if (this.started) return Promise.resolve(this.boundPort)
    this.started = true
    return new Promise((resolve, reject) => {
      const socket = dgram.createSocket({ type: 'udp4', reuseAddr: false })
      this.socket = socket
      let settled = false
      const onBindError = (error) => {
        if (settled) return
        settled = true
        if (this.socket === socket) this.socket = null
        try { socket.close() } catch {}
        reject(error)
      }
      socket.once('error', onBindError)
      socket.on('message', (message, info) => this.receive(message, info))
      socket.bind(this.udpPort, '0.0.0.0', () => {
        if (settled) return
        settled = true
        socket.removeListener('error', onBindError)
        socket.on('error', (error) => this.onError(error))
        try { socket.setBroadcast(true) } catch (error) { this.onError(error) }
        this.boundPort = socket.address().port
        resolve(this.boundPort)
      })
    })
  }

  build(type = 'announce') {
    return {
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type,
      id: this.id,
      name: this.name,
      avatar: this.avatar,
      avatarHash: this.avatarHash,
      port: this.port,
    }
  }

  sendRaw(value, address, port) {
    const socket = this.socket
    if (!socket || this.stopping) return
    const payload = Buffer.from(JSON.stringify(value), 'utf8')
    try {
      socket.send(payload, port, address, (error) => { if (error) this.onError(error) })
    } catch (error) {
      this.onError(error)
    }
  }

  announce(type = 'announce') {
    if (!this.socket || this.stopping) return
    const payload = this.build(type)
    const targetPort = this.udpPort || this.boundPort
    for (const address of this.targets) this.sendRaw(payload, address, targetPort)
  }

  sendHere(address, port) {
    this.sendRaw(this.build('here'), address, port)
  }

  receive(message, info) {
    if (this.stopping) return
    let value
    try {
      value = JSON.parse(message.toString('utf8'))
    } catch {
      return
    }
    if (!value || value.protocol !== PROTOCOL || value.version !== PROTOCOL_VERSION) return
    if (!isValidId(value.id) || value.id === this.id) return
    if (!['announce', 'hello', 'here'].includes(value.type)) return
    if (!Number.isInteger(value.port) || value.port < 1 || value.port > 65535) return
    const peer = {
      id: value.id,
      name: sanitizeDisplayName(value.name, 'DSH Device'),
      avatar: normalizeAvatar(value.avatar),
      avatarHash: normalizeAvatarHash(value.avatarHash),
      port: value.port,
      address: info.address,
      lastSeen: Date.now(),
    }
    try { this.onAnnounce && this.onAnnounce(peer) } catch (error) { this.onError(error) }
    if (value.type === 'hello') this.sendHere(info.address, info.port)
  }

  update(identity) {
    if (identity.name !== undefined) this.name = identity.name
    if (identity.avatar !== undefined) this.avatar = normalizeAvatar(identity.avatar)
    if (identity.avatarHash !== undefined) this.avatarHash = normalizeAvatarHash(identity.avatarHash)
    if (identity.port !== undefined) this.port = identity.port
  }

  stop() {
    this.stopping = true
    const socket = this.socket
    this.socket = null
    if (!socket) return Promise.resolve()
    return new Promise((resolve) => {
      try {
        socket.close(() => resolve())
      } catch {
        resolve()
      }
    })
  }
}
