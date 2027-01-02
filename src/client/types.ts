export type ClientError = Error & { code?: string; status?: number }
export type BusyMap = Record<string, boolean>
export type LocaleDictionary = Record<string, string>
export type Translate = (key: string, params?: Record<string, string | number>) => string

export interface ClientSettings {
  panelRefreshSeconds: number
  idleRefreshSeconds: number
}

export type TransferKind = 'text' | 'file'
export type OutgoingStatus =
  'preparing' | 'waiting' | 'uploading' | 'sent' | 'declined' | 'canceled' | 'expired' | 'failed'

export interface SelfInfo {
  id: string
  name: string
  avatar: string
  avatarImage: string
  avatarHash: string
  addresses: string[]
  port: number
  downloadDir: string
}

export interface ServerInfo {
  httpReady: boolean
  discoveryReady: boolean
  discoveryEnabled: boolean
  httpError: ClientError | null
  discoveryError: ClientError | null
  fatalError: ClientError | null
  configuredPort: number
  configuredUdpPort: number
  port: number
}

export interface AccessState {
  ready?: boolean
  status?: string
  platform?: string
  probeOk?: boolean
  reason?: string
  canAutoFix?: boolean
  canOpenSettings?: boolean
  firewallState?: number | null
  acknowledged?: boolean
  checkedAt?: number
}

export interface PeerInfo {
  id: string
  name: string
  avatar: string
  avatarImage: string
  avatarHash: string
  lastTransferAt: number
  address: string
  port: number
  lastSeen: number
}

export interface PendingIncoming {
  id: string
  kind: TransferKind
  fromId: string
  fromName: string
  fromAvatar: string
  fromAvatarImage: string
  fromAvatarHash: string
  fromAddress: string
  name: string
  mime: string
  size: number
  text?: string
  createdAt: number
  expiresAt: number
}

export interface ActiveIncoming {
  id: string
  kind: 'file'
  fromId: string
  fromName: string
  fromAvatar: string
  fromAddress: string
  name: string
  mime: string
  size: number
  status: string
  bytes: number
  progress: number
  createdAt: number
}

export interface IncomingFailure {
  id: string
  kind: TransferKind
  fromName: string
  name: string
  error: string
  errorCode: string
  completedAt: number
}

export interface IncomingNoticeItem {
  id: string
  kind: TransferKind
  status: string
  fromName: string
  name: string
  completedAt: number
}

export interface ReceivedItem {
  id: string
  kind: TransferKind
  fromId: string
  fromName: string
  fromAvatar: string
  fromAddress: string
  receivedAt: number
  text?: string
  size: number
  name: string
  mime: string
  savedPath?: string
}

export interface OutgoingItem {
  id: string
  kind: TransferKind
  peerId: string
  peerName: string
  address?: string
  name: string
  mime?: string
  size: number
  status: OutgoingStatus
  progress: number
  error: string | null
  errorCode: string | null
  createdAt: number
  expiresAt?: number
  completedAt?: number | null
  textPreview?: string
}

export interface Limits {
  maxFileBytes: number
  maxTextLength: number
  offerTtlMs: number
}

export interface CacheInfo {
  file: string
  backupDir: string
  savedAt: number
  lastError: string | null
  outgoingCount: number
  receivedCount: number
}

export interface LanDropState {
  self: SelfInfo
  server: ServerInfo
  peers: PeerInfo[]
  pendingIncoming: PendingIncoming[]
  activeIncoming: ActiveIncoming[]
  incomingFailures: IncomingFailure[]
  incomingNotices: IncomingNoticeItem[]
  access: AccessState
  outgoing: OutgoingItem[]
  received: ReceivedItem[]
  limits: Limits
  online: boolean
  clientSettings: ClientSettings
  cache: CacheInfo
}

export interface Snapshot {
  loading: boolean
  state: LanDropState | null
  error: Error | null
}

export interface ActionResponse {
  ok?: boolean
  state?: LanDropState | null
  refreshed?: boolean
  [key: string]: any
}

export interface ClientStateStore {
  get(): Snapshot
  subscribe(listener: (snapshot: Snapshot) => void): () => void
  refresh(): Promise<ActionResponse | undefined>
  action(pathName: string, options?: any): Promise<ActionResponse>
  dispose(): void
}

export interface ClientActions {
  refresh(): Promise<ActionResponse>
  checkAccess(): Promise<ActionResponse>
  fixAccess(): Promise<ActionResponse>
  acknowledgeAccess(): Promise<ActionResponse>
  openAccess(target: string): Promise<ActionResponse>
  saveName(displayName: string): Promise<ActionResponse>
  saveAvatar(avatar: string): Promise<ActionResponse>
  saveAvatarImage(avatarImage: string): Promise<ActionResponse>
  saveClientSettings(settings: ClientSettings): Promise<ActionResponse>
  saveDownloadDir(downloadDir: string): Promise<ActionResponse>
  pickDownloadDir(): Promise<ActionResponse>
  setOnline(online: boolean): Promise<ActionResponse>
  sendText(peerId: string, text: string): Promise<ActionResponse>
  sendFile(peerId: string, file: File): Promise<ActionResponse>
  accept(id: string): Promise<ActionResponse>
  decline(id: string): Promise<ActionResponse>
  cancel(id: string): Promise<ActionResponse>
  revealReceived(id: string): Promise<ActionResponse>
  exportCache(): Promise<ActionResponse>
  importCache(document: unknown): Promise<ActionResponse>
}

export interface PluginContext {
  locale: {
    bind(namespace: string): Translate
    register(namespace: string, locale: string, dictionary: LocaleDictionary): () => void
    getLocale(): { active: string }
    subscribe(listener: () => void): () => void
  }
  effect(callback: () => void | (() => void), label?: string): () => void
  slots: {
    inject(name: string, callback: () => any): any
    register(options: Record<string, any>, component: any): () => void
  }
  layout: {
    selectPanel(panelId: string): void
  }
}

export interface AvatarCropSource {
  url: string
  image: HTMLImageElement
  width: number
  height: number
}

export interface CropBox {
  x: number
  y: number
  size: number
}

export interface AvatarProps {
  name?: string | null
  avatar?: string | null
  avatarImage?: string | null
  className?: string
}

export type NoticeKind = 'success' | 'error' | 'info'

export interface Notice {
  kind: NoticeKind
  text: string
  id: number
}

export type RunAction = (key: string, operation: () => Promise<unknown>) => Promise<void>
export type ShowNotice = (kind: NoticeKind, message: string) => void
export type HandleCopy = (value: string, successKey: string) => Promise<void>
export type ResolveError = (error: { code?: string | null; message?: string | null }) => string
