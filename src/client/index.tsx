import React from 'react'
import { AccessCard } from './AccessCard'
import { NearbySection } from './NearbySection'
import { SendSection } from './SendSection'
import { SelfCard } from './SelfCard'
import { PendingSection } from './PendingSection'
import { ActiveIncomingSection, IncomingFailuresSection, IncomingNoticesSection } from './IncomingActivity'
import { ReceivedSection } from './ReceivedSection'
import { OutboxSection } from './OutboxSection'
import { RefreshSettingsCard } from './RefreshSettingsCard'
import { LocalDataCard } from './LocalDataCard'
import { PresenceSwitch } from './PresenceSwitch'
import { DEFAULT_CLIENT_SETTINGS, NS, PANEL_ID } from './constants'
import { EN, ZH } from './locales'
import { Icon } from './icons'
import { BADGE_CSS, INCOMING_CSS, PAGE_CSS } from './styles'
import { createActions, createStateStore } from './store'
import { createClientPoller } from './polling'
import { formatBytes } from './format'
import { copyText } from './clipboard'
import type {
  BusyMap,
  ClientError,
  IncomingNoticeItem,
  LanDropState,
  Notice,
  NoticeKind,
  OutgoingItem,
  OutgoingStatus,
  PendingIncoming,
  PluginContext,
  ReceivedItem,
  TransferKind,
} from './types'

interface LiveState {
  pending: Set<string>
  received: Set<string>
  notices: Set<string>
  failures: Set<string>
  outgoing: Map<string, OutgoingStatus>
}

interface Announcement {
  id: number
  text: string
}

interface PanelInfoProps {
  usePanelInfo: <T>(selector: (info: { activePanelId: string | null }) => T) => T
}

export const inject = ['slots', 'locale', 'layout']
export function apply(ctx: PluginContext) {
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'lan-drop: English dictionary')
  ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'lan-drop: Chinese dictionary')
  const store = createStateStore()
  const actions = createActions(store)
  const poller = createClientPoller(store)
  function useLocaleRevision() {
    const [, rerender] = React.useReducer((value) => value + 1, 0)
    React.useEffect(() => ctx.locale.subscribe(rerender), [])
  }
  function useSnapshot() {
    const [snapshot, setSnapshot] = React.useState(() => store.get())
    React.useEffect(() => store.subscribe(setSnapshot), [])
    return snapshot
  }
  function warnText(error: ClientError | null | undefined, port: number, scope: 'http' | 'discovery') {
    if (!error) return ''
    const code = error.code || 'LISTEN_FAILED'
    if (scope === 'discovery') {
      if (code === 'PORT_IN_USE')
        return t('warn.discovery.portInUse', {
          port,
        })
      if (code === 'PORT_FORBIDDEN')
        return t('warn.discovery.portForbidden', {
          port,
        })
      if (code === 'DISCOVERY_RUNTIME')
        return t('warn.discovery.runtime', {
          error: error.message || '',
        })
      return t('warn.discovery.listenFailed', {
        error: error.message || t('common.unknownError'),
      })
    }
    if (code === 'PORT_IN_USE')
      return t('warn.http.portInUse', {
        port,
      })
    if (code === 'PORT_FORBIDDEN')
      return t('warn.http.portForbidden', {
        port,
      })
    return t('warn.http.listenFailed', {
      error: error.message || t('common.unknownError'),
    })
  }
  function errorText(error: unknown, state?: LanDropState | null) {
    const detail =
      error && typeof error === 'object' ? (error as { code?: string | null; message?: string | null }) : null
    const code = detail && detail.code
    const limits = state?.limits ?? { maxFileBytes: 0, maxTextLength: 0, offerTtlMs: 0 }
    if (code) {
      const key = `errors.${code}`
      const params = {
        limit: formatBytes(limits.maxFileBytes || 0),
        max: limits.maxTextLength || 0,
        error: detail.message || '',
      }
      const translated = t(key, params)
      if (translated !== key) return translated
    }
    return (detail && detail.message) || t('common.unknownError')
  }
  ctx.effect(() => {
    const stopPolling = poller.start()
    return () => {
      stopPolling()
      store.dispose()
    }
  }, 'lan-drop: state polling')
  function NavIcon({ size }: { size?: number }) {
    return <Icon name="transfer" size={size || 18} strokeWidth={1.9} />
  }
  function NavTrailing({ wide }: { wide?: boolean }) {
    useLocaleRevision()
    const snapshot = useSnapshot()
    const state = snapshot.state
    if (state && state.online === false) return null
    const count = state ? state.pendingIncoming.length : 0
    const setupRequired = state !== null && state.access.ready !== true
    if (!count && !setupRequired) return null
    return (
      <>
        <style>{BADGE_CSS}</style>
        <span className={'ld-nav-trailing' + (wide ? '' : ' ld-nav-trailing-collapsed')}>
          <span
            className={'ld-nav-badge' + (setupRequired ? ' ld-nav-badge-warn' : '')}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            aria-label={
              setupRequired
                ? t('nav.setupRequired')
                : t('nav.pendingBadge', {
                    count,
                  })
            }
          >
            {setupRequired ? '!' : count > 99 ? '99+' : String(count)}
          </span>
        </span>
      </>
    )
  }
  function IncomingNotice(props: PanelInfoProps) {
    useLocaleRevision()
    const snapshot = useSnapshot()
    const activePanelId = props.usePanelInfo((info) => info.activePanelId)
    const state = snapshot.state
    if (!state || state.online === false) return null
    const pending = Array.isArray(state.pendingIncoming) ? state.pendingIncoming : []
    if (pending.length === 0 || activePanelId === PANEL_ID) return null
    const names: string[] = []
    const seenNames = new Set<string>()
    for (const item of pending) {
      const name =
        item && typeof item.fromName === 'string' && item.fromName.trim()
          ? item.fromName.trim()
          : t('notice.unknownSender')
      if (!seenNames.has(name)) {
        seenNames.add(name)
        names.push(name)
      }
    }
    const locale = ctx.locale.getLocale()
    const separator = locale && locale.active === 'zh' ? '、' : ', '
    const label = t('notice.incoming', {
      name: names.join(separator),
    })
    const openLabel = t('notice.open')
    return (
      <div className="ld-incoming-layer" role="status" aria-live="polite" aria-atomic="true">
        <style>{INCOMING_CSS}</style>
        <button
          type="button"
          className="ld-incoming-banner"
          title={`${label} — ${openLabel}`}
          onClick={() => ctx.layout.selectPanel(PANEL_ID)}
        >
          <span className="ld-incoming-badge">
            <Icon name="inbox" size={17} />
          </span>
          <span className="ld-incoming-text">{label}</span>
          <span className="ld-incoming-cta">
            <span className="ld-incoming-open-label">{openLabel}</span>
            <Icon name="transfer" size={14} />
          </span>
        </button>
      </div>
    )
  }
  function LanDropPage(props: PanelInfoProps) {
    useLocaleRevision()
    const snapshot = useSnapshot()
    const activePanelId = props.usePanelInfo((info) => info.activePanelId)
    React.useEffect(() => {
      poller.setPanelActive(activePanelId === PANEL_ID)
      return () => poller.setPanelActive(false)
    }, [activePanelId])
    const data = snapshot.state
    const locale = ctx.locale.getLocale().active
    const [targetId, setTargetId] = React.useState('')
    const [busy, setBusy] = React.useState<BusyMap>({})
    const busyRef = React.useRef<BusyMap>({})
    const [notice, setNotice] = React.useState<Notice | null>(null)
    const noticeSeq = React.useRef(0)
    const [announcement, setAnnouncement] = React.useState<Announcement | null>(null)
    const liveSeq = React.useRef(0)
    const liveRef = React.useRef<LiveState | null>(null)
    const peers = data ? data.peers || [] : []
    const selectedPeer = peers.find((peer) => peer.id === targetId) || null
    const pending = data ? data.pendingIncoming || [] : []
    const activeIncoming = data ? data.activeIncoming || [] : []
    const incomingFailures = data ? data.incomingFailures || [] : []
    const incomingNotices = data ? data.incomingNotices || [] : []
    const received = data ? data.received || [] : []
    const outgoing = data ? data.outgoing || [] : []
    const limits =
      data && data.limits
        ? data.limits
        : {
            maxFileBytes: 0,
            maxTextLength: 0,
            offerTtlMs: 0,
          }
    const access = data && data.access ? data.access : {}
    const accessReady = access.ready === true
    const clientSettings = data?.clientSettings || DEFAULT_CLIENT_SETTINGS
    const online = data ? data.online !== false : true
    const cache = data?.cache || {
      file: '',
      backupDir: '',
      savedAt: 0,
      lastError: null,
      outgoingCount: 0,
      receivedCount: 0,
    }
    function itemLabel(item: { kind: TransferKind; name: string }) {
      return item.kind === 'text' ? (locale === 'zh' ? '文本消息' : 'a text message') : item.name
    }
    function noticeText(item: IncomingNoticeItem) {
      return t(item.status === 'canceled' ? 'inbox.notice.canceled' : 'inbox.notice.expired', {
        name: item.fromName,
        item: itemLabel(item),
      })
    }
    React.useEffect(() => {
      if (targetId && !peers.some((peer) => peer.id === targetId)) setTargetId('')
    }, [targetId, peers])
    React.useEffect(() => {
      if (!notice) return undefined
      const timer = window.setTimeout(
        () => {
          setNotice((current) => (current && current.id === notice.id ? null : current))
        },
        notice.kind === 'error' ? 8000 : 5000,
      )
      return () => window.clearTimeout(timer)
    }, [notice])
    React.useEffect(() => {
      if (!data) return
      const seen = liveRef.current
      if (!seen) {
        liveRef.current = {
          pending: new Set(pending.map((item) => item.id)),
          received: new Set(received.map((item) => item.id)),
          notices: new Set(incomingNotices.map((item) => item.id)),
          failures: new Set(incomingFailures.map((item) => item.id)),
          outgoing: new Map(outgoing.map((item) => [item.id, item.status])),
        }
        if (pending.length > 0) {
          liveSeq.current += 1
          setAnnouncement({
            text: t('sr.pendingCount', {
              count: pending.length,
            }),
            id: liveSeq.current,
          })
        }
        return
      }
      const messages: string[] = []
      for (const item of pending) {
        if (!seen.pending.has(item.id)) {
          messages.push(
            t('sr.newRequest', {
              name: item.fromName,
              item: itemLabel(item),
            }),
          )
        }
      }
      for (const item of received) {
        if (!seen.received.has(item.id) && item.kind === 'file') {
          messages.push(
            t('sr.received', {
              item: item.name,
              name: item.fromName,
            }),
          )
        }
      }
      for (const item of incomingNotices) {
        if (!seen.notices.has(item.id)) messages.push(noticeText(item))
      }
      for (const item of incomingFailures) {
        if (!seen.failures.has(item.id)) {
          messages.push(
            t('sr.receiveFailed', {
              name: item.name || item.fromName,
              error: errorText(
                {
                  code: item.errorCode,
                  message: item.error,
                },
                data,
              ),
            }),
          )
        }
      }
      for (const item of outgoing) {
        const previous = seen.outgoing.get(item.id)
        if (previous === undefined || previous === item.status) continue
        const label =
          item.kind === 'text' ? item.textPreview || (locale === 'zh' ? '文本消息' : 'a text message') : item.name
        if (item.status === 'sent')
          messages.push(
            t('sr.sent', {
              name: item.peerName,
              item: label,
            }),
          )
        else if (item.status === 'declined')
          messages.push(
            t('sr.declined', {
              name: item.peerName,
              item: label,
            }),
          )
        else if (item.status === 'expired')
          messages.push(
            t('sr.expired', {
              name: item.peerName,
              item: label,
            }),
          )
        else if (item.status === 'failed') {
          messages.push(
            t('sr.sendFailed', {
              name: item.peerName,
              item: label,
              error: errorText(
                {
                  code: item.errorCode,
                  message: item.error,
                },
                data,
              ),
            }),
          )
        }
      }
      seen.pending = new Set(pending.map((item) => item.id))
      seen.received = new Set(received.map((item) => item.id))
      seen.notices = new Set(incomingNotices.map((item) => item.id))
      seen.failures = new Set(incomingFailures.map((item) => item.id))
      seen.outgoing = new Map(outgoing.map((item) => [item.id, item.status]))
      if (messages.length > 0) {
        liveSeq.current += 1
        setAnnouncement({
          text: messages.join(' '),
          id: liveSeq.current,
        })
      }
    }, [data])
    function showNotice(kind: NoticeKind, message: string) {
      noticeSeq.current += 1
      setNotice({
        kind,
        text: message,
        id: noticeSeq.current,
      })
    }
    async function run(key: string, operation: () => Promise<unknown>, options: { refresh?: boolean } = {}) {
      if (busyRef.current[key]) return
      busyRef.current[key] = true
      setBusy({
        ...busyRef.current,
      })
      try {
        await operation()
      } catch (error) {
        showNotice('error', errorText(error, data))
      } finally {
        delete busyRef.current[key]
        setBusy({
          ...busyRef.current,
        })
        if (options.refresh !== false) void store.refresh()
      }
    }
    async function handleCopy(value: string, successKey: string) {
      try {
        await copyText(value)
        showNotice('success', t(successKey))
      } catch {
        showNotice('error', t('common.copyFailed'))
      }
    }
    function refreshPeers() {
      void run('refresh', async () => {
        const body = await actions.refresh()
        if (body.refreshed) showNotice('success', t('nearby.searchSent'))
        else showNotice('error', t('warn.discovery.down'))
      })
    }
    function acceptIncoming(item: PendingIncoming) {
      if (!accessReady) {
        showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
        return
      }
      void run(`accept:${item.id}`, async () => {
        await actions.accept(item.id)
        showNotice(
          'success',
          t(item.kind === 'file' ? 'inbox.acceptedFile' : 'inbox.acceptedText', {
            name: item.fromName,
          }),
        )
      })
    }
    function declineIncoming(item: PendingIncoming) {
      void run(`decline:${item.id}`, async () => {
        await actions.decline(item.id)
        showNotice(
          'info',
          t('inbox.declined', {
            name: item.fromName,
          }),
        )
      })
    }
    function cancelOutgoing(item: OutgoingItem) {
      void run(`cancel:${item.id}`, async () => {
        await actions.cancel(item.id)
        showNotice('info', t('outbox.canceledToast'))
      })
    }
    function revealReceived(item: ReceivedItem) {
      void run(`reveal:${item.id}`, async () => {
        await actions.revealReceived(item.id)
        showNotice('success', t('inbox.revealOpened'))
      })
    }
    if (snapshot.loading && !data) {
      return (
        <div className="ld-page ld-page-center">
          <style>{PAGE_CSS}</style>
          <span className="ld-spinner ld-spinner-lg" aria-hidden />
          <p>{t('common.loading')}</p>
        </div>
      )
    }
    if (!data) {
      return (
        <div className="ld-page ld-page-center">
          <style>{PAGE_CSS}</style>
          <Icon name="alert" size={26} />
          <h2>{t('page.title')}</h2>
          <p>
            {t('common.connectionError', {
              error: snapshot.error ? snapshot.error.message : t('common.unknownError'),
            })}
          </p>
          <button
            type="button"
            className="ld-btn ld-btn-primary ld-btn-sm"
            disabled={!!busy.retry}
            onClick={() => {
              void run('retry', () => store.refresh())
            }}
          >
            {!!busy.retry ? <span className="ld-spinner" aria-hidden /> : <Icon name="refresh" size={14} />}
            {t('common.retry')}
          </button>
        </div>
      )
    }
    const self = data.self
    const server = data.server
    const warnings: string[] = []
    if (online) {
      if (server.fatalError)
        warnings.push(
          t('warn.fatal', {
            error: server.fatalError.message,
          }),
        )
      if (server.httpError) warnings.push(warnText(server.httpError, server.configuredPort, 'http'))
      else if (!server.httpReady && !server.fatalError) warnings.push(t('warn.http.down'))
      // When TCP could not bind, discovery is intentionally not started;
      // the HTTP warning above already explains the whole outage.
      if (server.discoveryEnabled && (server.httpReady || server.discoveryReady || server.discoveryError)) {
        if (server.discoveryError) warnings.push(warnText(server.discoveryError, server.configuredUdpPort, 'discovery'))
        else if (!server.discoveryReady && !server.fatalError) warnings.push(t('warn.discovery.down'))
      }
    }
    if (snapshot.error) {
      warnings.push(
        t('common.connectionError', {
          error: snapshot.error.message || String(snapshot.error),
        }),
      )
    }
    const warningsNode =
      warnings.length > 0 ? (
        <section className="ld-warnings" role="alert">
          {warnings.map((message, index) => (
            <div className="ld-warning" key={index}>
              <Icon name="alert" size={17} />
              <p>{message}</p>
            </div>
          ))}
        </section>
      ) : null
    const noticeNode = notice ? (
      <div
        className={`ld-notice ld-notice-${notice.kind}`}
        role={notice.kind === 'error' ? 'alert' : 'status'}
        aria-live={notice.kind === 'error' ? 'assertive' : 'polite'}
      >
        <Icon name={notice.kind === 'error' ? 'alert' : notice.kind === 'success' ? 'check' : 'transfer'} size={17} />
        <span className="ld-notice-text">{notice.text}</span>
        <button
          type="button"
          className="ld-notice-close"
          aria-label={t('common.dismiss')}
          title={t('common.dismiss')}
          onClick={() => setNotice(null)}
        >
          <Icon name="x" size={14} />
        </button>
      </div>
    ) : null
    const receiveTopNode = (
      <div className="ld-receive-top">
        <PendingSection
          pending={pending}
          accessReady={accessReady}
          busy={busy}
          locale={locale}
          t={t}
          onAccept={acceptIncoming}
          onDecline={declineIncoming}
        />
        <ActiveIncomingSection items={activeIncoming} t={t} />
        <IncomingNoticesSection items={incomingNotices} noticeText={noticeText} t={t} />
        <IncomingFailuresSection items={incomingFailures} t={t} resolveError={(error) => errorText(error, data)} />
      </div>
    )
    const workspaceNode = (
      <div className="ld-workspace">
        <SendSection
          t={t}
          selectedPeer={selectedPeer}
          limits={limits}
          server={server}
          accessReady={accessReady}
          busy={busy}
          actions={actions}
          run={run}
          showNotice={showNotice}
        />
        <div className="ld-workspace-receive">
          {receiveTopNode}
          <ReceivedSection
            items={received}
            busy={busy}
            locale={locale}
            t={t}
            handleCopy={handleCopy}
            onReveal={revealReceived}
          />
        </div>
        <OutboxSection
          items={outgoing}
          busy={busy}
          locale={locale}
          t={t}
          onCancel={cancelOutgoing}
          resolveError={(error) => errorText(error, data)}
        />
      </div>
    )
    return (
      <div
        className="ld-page"
        onDragOver={(event) => {
          const types = event.dataTransfer && event.dataTransfer.types
          if (types && Array.from(types).includes('Files')) event.preventDefault()
        }}
        onDrop={(event) => {
          const types = event.dataTransfer && event.dataTransfer.types
          if (types && Array.from(types).includes('Files')) event.preventDefault()
        }}
      >
        <style>{PAGE_CSS}</style>
        <div className="ld-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {announcement ? <span key={announcement.id}>{announcement.text}</span> : null}
        </div>
        <div className="ld-shell">
          <header className="ld-header">
            <div>
              <div className="ld-kicker">{t('page.kicker')}</div>
              <div className="ld-title-row">
                <h1 className="ld-title">{t('page.title')}</h1>
                <p className="ld-subtitle">{t('page.subtitle')}</p>
              </div>
            </div>
            <PresenceSwitch
              t={t}
              online={online}
              busy={!!busy['presence-toggle']}
              onToggle={() => {
                void run(
                  'presence-toggle',
                  async () => {
                    await actions.setOnline(!online)
                  },
                  { refresh: false },
                )
              }}
            />
          </header>
          {!online ? (
            <section className="ld-offline-banner" role="status">
              <Icon name="lock" size={18} />
              <div>
                <strong>{t('presence.offlineTitle')}</strong>
                <p>{t('presence.offlineBody')}</p>
              </div>
            </section>
          ) : null}
          {noticeNode}
          <div className={'ld-panel-body' + (online ? '' : ' ld-panel-body-offline')} inert={!online}>
            {warningsNode}
            <AccessCard
              access={access}
              accessReady={accessReady}
              busy={busy}
              actions={actions}
              run={run}
              showNotice={showNotice}
              t={t}
            />
            <SelfCard
              self={self}
              server={server}
              t={t}
              busy={busy}
              actions={actions}
              run={run}
              showNotice={showNotice}
              handleCopy={handleCopy}
            />
            <RefreshSettingsCard
              t={t}
              settings={clientSettings}
              busy={busy}
              actions={actions}
              run={run}
              showNotice={showNotice}
            />
            <LocalDataCard
              t={t}
              locale={locale}
              cache={cache}
              busy={busy}
              actions={actions}
              run={run}
              showNotice={showNotice}
              handleCopy={handleCopy}
            />
            <NearbySection
              peers={peers}
              selectedPeerId={targetId}
              busy={busy}
              server={server}
              locale={locale}
              t={t}
              onRefresh={refreshPeers}
              onSelectPeer={setTargetId}
            />
            {workspaceNode}
          </div>
          <p className="ld-footer-note">
            <Icon name="lock" size={14} />
            <span>{t('page.footer')}</span>
          </p>
        </div>
      </div>
    )
  }
  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      },
      LanDropPage,
    ),
  )
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        label: () => t('nav.title'),
        locale: NS,
      },
      NavIcon,
    ),
  )
  ctx.slots.inject('sidebar.panellist.trailing', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist.trailing',
        id: PANEL_ID,
        order: 20,
        locale: NS,
      },
      NavTrailing,
    ),
  )
  ctx.slots.inject('shell.overlay', () =>
    ctx.slots.register(
      {
        name: 'shell.overlay',
        id: 'lan-drop.incoming',
        order: 30,
      },
      IncomingNotice,
    ),
  )
}
