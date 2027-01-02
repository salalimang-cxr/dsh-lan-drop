import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import React from 'react'
import TestRenderer from 'react-test-renderer'

const { act } = TestRenderer
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const delay = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

function makeState(overrides = {}) {
  const now = Date.now()
  const state = {
    self: {
      id: 'self-1',
      name: '阿姣',
      avatar: '🐼',
      avatarImage: '',
      avatarHash: 'hash-self',
      addresses: ['192.168.1.10'],
      port: 53319,
      downloadDir: 'C:\\Users\\demo\\Downloads\\DSH LAN Drop',
    },
    server: {
      httpReady: true,
      discoveryReady: true,
      discoveryEnabled: true,
      httpError: null,
      discoveryError: null,
      fatalError: null,
      configuredPort: 53319,
      configuredUdpPort: 53319,
      port: 53319,
    },
    peers: [],
    pendingIncoming: [],
    activeIncoming: [],
    incomingFailures: [],
    incomingNotices: [],
    access: {
      status: 'allowed',
      ready: true,
      platform: 'win32',
      reason: 'ALLOWED',
    },
    outgoing: [],
    received: [],
    limits: {
      maxFileBytes: 1024 * 1024 * 1024,
      maxTextLength: 10000,
      offerTtlMs: 120000,
    },
    clientSettings: {
      panelRefreshSeconds: 1,
      idleRefreshSeconds: 30,
    },
    cache: {
      file: 'C:\\Users\\demo\\.dsh\\lan-drop\\state.json',
      backupDir: 'C:\\Users\\demo\\.dsh\\lan-drop\\backups',
      savedAt: now - 1000,
      lastError: null,
      outgoingCount: (overrides.outgoing || []).filter((item) =>
        ['sent', 'declined', 'failed', 'canceled', 'expired'].includes(item.status),
      ).length,
      receivedCount: (overrides.received || []).length,
    },
    online: true,
    ...overrides,
  }
  state.__now = now
  return state
}

function makeRichState() {
  const now = Date.now()
  return makeState({
    peers: [
      {
        id: 'peer-1',
        name: '小狐狸',
        avatar: '🦊',
        avatarImage: '',
        avatarHash: '',
        lastTransferAt: now - 1000,
        address: '192.168.1.20',
        port: 53319,
        lastSeen: now,
      },
    ],
    pendingIncoming: [
      {
        id: 'pending-text',
        kind: 'text',
        fromId: 'peer-1',
        fromName: '小狐狸',
        fromAvatar: '🦊',
        fromAvatarImage: '',
        fromAvatarHash: '',
        fromAddress: '192.168.1.20',
        name: '',
        mime: 'text/plain',
        size: 14,
        text: 'pending message body',
        createdAt: now,
        expiresAt: now + 60000,
      },
      {
        id: 'pending-file',
        kind: 'file',
        fromId: 'peer-1',
        fromName: '小狐狸',
        fromAvatar: '🦊',
        fromAvatarImage: '',
        fromAvatarHash: '',
        fromAddress: '192.168.1.20',
        name: 'confidential-plan.pdf',
        mime: 'application/pdf',
        size: 2048,
        createdAt: now,
        expiresAt: now + 60000,
      },
    ],
    activeIncoming: [
      {
        id: 'active-1',
        kind: 'file',
        fromId: 'peer-1',
        fromName: '小狐狸',
        fromAvatar: '🦊',
        fromAddress: '192.168.1.20',
        name: 'large-upload.bin',
        mime: 'application/octet-stream',
        size: 100000,
        status: 'receiving',
        bytes: 42000,
        progress: 42,
        createdAt: now,
      },
    ],
    incomingNotices: [
      {
        id: 'notice-1',
        kind: 'text',
        status: 'canceled',
        fromName: '小狐狸',
        name: '',
        completedAt: now,
      },
    ],
    incomingFailures: [
      {
        id: 'failure-1',
        kind: 'file',
        fromName: '小狐狸',
        name: 'broken.zip',
        error: 'The transfer was interrupted.',
        errorCode: 'TRANSFER_FAILED',
        completedAt: now,
      },
    ],
    received: [
      {
        id: 'received-text',
        kind: 'text',
        fromId: 'peer-1',
        fromName: '小狐狸',
        fromAvatar: '🦊',
        fromAddress: '192.168.1.20',
        receivedAt: now,
        text: 'earlier received text',
        size: 20,
        name: '',
        mime: 'text/plain',
      },
      {
        id: 'received-file',
        kind: 'file',
        fromId: 'peer-1',
        fromName: '小狐狸',
        fromAvatar: '🦊',
        fromAddress: '192.168.1.20',
        receivedAt: now,
        name: 'photo.jpg',
        size: 1234,
        mime: 'image/jpeg',
        savedPath: 'C:\\Users\\demo\\Downloads\\DSH LAN Drop\\photo.jpg',
      },
    ],
    outgoing: [
      {
        id: 'outgoing-waiting',
        kind: 'text',
        peerId: 'peer-1',
        peerName: '小狐狸',
        name: '',
        textPreview: 'queued text',
        size: 11,
        status: 'waiting',
        progress: 0,
        error: null,
        errorCode: null,
        createdAt: now,
        expiresAt: now + 60000,
      },
      {
        id: 'outgoing-failed',
        kind: 'file',
        peerId: 'peer-1',
        peerName: '小狐狸',
        name: 'report.pdf',
        size: 5000,
        status: 'failed',
        progress: 0,
        error: 'boom',
        errorCode: 'PEER_UNREACHABLE',
        createdAt: now - 60000,
        expiresAt: now - 30000,
      },
    ],
  })
}

function nodeText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (node.type === 'style' || node.type === 'script') return ''
  return nodeText(node.children)
}

function renderText(renderer) {
  return nodeText(renderer.toJSON())
}

function findAll(renderer, predicate) {
  return renderer.root.findAll(predicate)
}

function findButton(renderer, label) {
  return findAll(renderer, (node) => node.type === 'button' && nodeText(node).includes(label))[0]
}

function findSection(renderer, className) {
  return findAll(
    renderer,
    (node) => typeof node.props.className === 'string' && node.props.className.split(' ').includes(className),
  )[0]
}

function createFetch(handler) {
  const requests = []
  const fetchImpl = async (url, options = {}) => {
    const request = {
      url,
      method: options.method || 'GET',
      body: options.body,
      headers: options.headers,
    }
    requests.push(request)
    const result = await handler(request)
    return {
      ok: result.ok !== false,
      status: result.status || 200,
      async text() {
        return JSON.stringify(result)
      },
    }
  }
  return { fetchImpl, requests }
}

async function createHarness(options = {}) {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let registration
  let currentState = options.state
  let activeLocale = options.locale || 'zh'
  const dictionaries = {}
  const localeListeners = new Set()
  const cleanups = []
  const registrations = []
  let intervalCallback = null
  let intervalDelay = null
  let timerActive = false
  const activePanelId = options.activePanelId || 'lan-drop'
  const renderStats = { count: 0 }

  const requests = []
  const fetchHandler =
    options.fetchHandler ||
    (() => ({
      ok: true,
      state: currentState,
    }))
  const fetcher = createFetch(fetchHandler)
  const fetchImpl = async (url, init) => {
    // Keep a single request log even when a test supplies its own handler.
    if (options.fetchHandler) {
      const request = { url, method: init?.method || 'GET', body: init?.body, headers: init?.headers }
      requests.push(request)
      const result = await fetchHandler(request)
      if (result instanceof Error) throw result
      return {
        ok: result.ok !== false,
        status: result.status || 200,
        async text() {
          return JSON.stringify(result)
        },
      }
    }
    const requestCountBefore = fetcher.requests.length
    const response = await fetcher.fetchImpl(url, init)
    requests.push(...fetcher.requests.slice(requestCountBefore))
    return response
  }

  const translate = (key, params) => {
    const raw =
      dictionaries[activeLocale] && dictionaries[activeLocale][key] !== undefined
        ? dictionaries[activeLocale][key]
        : dictionaries.en && dictionaries.en[key] !== undefined
          ? dictionaries.en[key]
          : key
    if (!params) return raw
    return raw.replace(/\{(\w+)\}/g, (match, name) =>
      params[name] !== undefined ? String(params[name]) : match,
    )
  }

  const window = {
    __ModuleLoader__: {
      load(value) {
        registration = value
      },
    },
    setInterval(callback, delayMs) {
      intervalCallback = callback
      intervalDelay = delayMs
      timerActive = true
      return 1
    },
    clearInterval() {
      timerActive = false
    },
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    addEventListener() {},
    removeEventListener() {},
  }
  const document = {
    hidden: false,
    addEventListener() {},
    removeEventListener() {},
  }
  vm.runInNewContext(
    source,
    {
      window,
      document,
      console,
      fetch: fetchImpl,
      AbortController,
      URL,
    },
    { filename: 'client.js' },
  )

  const plugin = registration.factory((id) => {
    if (id === 'react') return React
    throw new Error(`Unexpected client module request: ${id}`)
  })
  let mainComponent
  plugin.apply({
    locale: {
      bind(namespace) {
        assert.equal(namespace, 'lan-drop')
        return translate
      },
      register(namespace, locale, dictionary) {
        assert.equal(namespace, 'lan-drop')
        dictionaries[locale] = dictionary
        return () => {}
      },
      getLocale() {
        return { active: activeLocale }
      },
      subscribe(listener) {
        localeListeners.add(listener)
        return () => {
          localeListeners.delete(listener)
        }
      },
    },
    effect(callback) {
      const dispose = callback()
      if (typeof dispose === 'function') cleanups.push(dispose)
      return () => {}
    },
    slots: {
      inject(name, callback) {
        return callback()
      },
      register(slotOptions, component) {
        registrations.push({ options: slotOptions, component })
        if (slotOptions.name === 'main') mainComponent = component
        return () => {}
      },
    },
    layout: {
      selectPanel() {},
    },
  })

  // Let the immediate state refresh settle before mounting the page.
  await delay(20)

  return {
    requests,
    registrations,
    dictionaries,
    async render() {
      let renderer
      const usePanelInfo = (selector) => selector({ activePanelId })
      function TrackedPage() {
        renderStats.count += 1
        return React.createElement(mainComponent, { usePanelInfo })
      }
      await act(async () => {
        renderer = TestRenderer.create(React.createElement(TrackedPage))
      })
      return renderer
    },
    async poll() {
      assert.ok(typeof intervalCallback === 'function', 'expected the state polling interval to be registered')
      await act(async () => {
        intervalCallback()
        await delay(20)
      })
    },
    getRenderCount() {
      return renderStats.count
    },
    getIntervalDelay() {
      return intervalDelay
    },
    isTimerActive() {
      return timerActive
    },
    async switchLocale(locale) {
      activeLocale = locale
      await act(async () => {
        for (const listener of localeListeners) listener()
      })
    },
    async dispose(renderer) {
      if (renderer) {
        await act(async () => {
          renderer.unmount()
        })
      }
      for (const cleanup of cleanups.reverse()) {
        try {
          cleanup()
        } catch {}
      }
    },
  }
}

test('the main panel renders a loading state while connecting to the local service', async () => {
  const harness = await createHarness({
    fetchHandler: () => new Promise(() => {}),
  })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    assert.match(text, /正在连接本机快传服务/)
    assert.ok(findSection(renderer, 'ld-page-center'))
  } finally {
    await harness.dispose(renderer)
  }
})

test('the main panel renders a connection error and a retry action', async () => {
  const harness = await createHarness({
    fetchHandler: async () => {
      throw new Error('offline')
    },
  })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    assert.match(text, /无法连接本机快传服务：.*offline/)
    const retry = findButton(renderer, '重试')
    assert.ok(retry)
    assert.equal(retry.props.disabled, false)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the main panel renders empty sections once a state snapshot is available', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    assert.match(text, /局域网快传/)
    assert.match(text, /阿姣/)
    assert.match(text, /附近设备/)
    assert.match(text, /暂时没有待确认的内容/)
    assert.match(text, /接收到的文本和文件会出现在这里/)
    assert.match(text, /还没有发送记录/)
    for (const className of ['ld-page', 'ld-self', 'ld-nearby', 'ld-pending', 'ld-inbox', 'ld-outbox', 'ld-cache']) {
      assert.ok(findSection(renderer, className), `missing section ${className}`)
    }
    const titleRow = findSection(renderer, 'ld-title-row')
    assert.ok(titleRow)
    assert.match(nodeText(titleRow), /局域网快传\s*在当前局域网内的 DSH 设备之间，直接发送文本和文件。/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the main panel renders pending, active, received and sent records together', async () => {
  const harness = await createHarness({ state: makeRichState() })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    for (const expected of [
      '小狐狸',
      'pending message body',
      'confidential-plan.pdf',
      'large-upload.bin',
      '正在接收 42%',
      'earlier received text',
      'photo.jpg',
      'C:\\Users\\demo\\Downloads\\DSH LAN Drop\\photo.jpg',
      'queued text',
      'report.pdf',
      'broken.zip',
    ]) {
      assert.ok(text.includes(expected), `missing UI content: ${expected}`)
    }
    assert.ok(findSection(renderer, 'ld-requests'))
    assert.ok(findSection(renderer, 'ld-received'))
    assert.ok(findSection(renderer, 'ld-outbox-list'))
    const receivedHeads = findAll(
      renderer,
      (node) => typeof node.props.className === 'string' && node.props.className.split(' ').includes('ld-received-head'),
    )
    assert.equal(receivedHeads.length, 2)
    assert.match(nodeText(receivedHeads[0]), /文本来自 小狐狸/)
    assert.match(nodeText(receivedHeads[1]), /文件.*来自 小狐狸/)
    for (const head of receivedHeads) {
      assert.equal(
        head.findAll((node) => node.props.className === 'ld-received-actions').length,
        1,
        'each received item should wrap its actions in the right-aligned action container',
      )
      assert.equal(head.findAll((node) => node.props.className === 'ld-kind').length, 1)
      assert.equal(head.findAll((node) => node.props.className === 'ld-received-status').length, 0)
      assert.doesNotMatch(nodeText(head), /已接收|已接受|已送达/)
    }
    const outboxHeads = findSection(renderer, 'ld-outbox').findAll(
      (node) => node.props.className === 'ld-out-head',
    )
    assert.equal(outboxHeads.length, 2)
    assert.ok(outboxHeads.some((head) => /等待对方确认/.test(nodeText(head))))
    assert.ok(outboxHeads.some((head) => /发送失败/.test(nodeText(head))))
    assert.ok(findButton(renderer, '取消等待'))
    const receivedPrimaryActions = receivedHeads.map(
      (head) => head.findAll((node) => node.type === 'button' && node.props.className === 'ld-btn ld-btn-secondary ld-btn-sm')[0],
    )
    assert.ok(receivedPrimaryActions[0])
    assert.ok(receivedPrimaryActions[1])
    const nearbyHeading = findSection(renderer, 'ld-nearby-heading')
    assert.ok(nearbyHeading)
    assert.match(nodeText(nearbyHeading), /附近设备\s*1 台在线/)
    const receiveColumn = findSection(renderer, 'ld-workspace-receive')
    assert.ok(receiveColumn)
    const inReceiveColumn = (className) =>
      receiveColumn.findAll(
        (node) => typeof node.props.className === 'string' && node.props.className.split(' ').includes(className),
      )
    assert.equal(inReceiveColumn('ld-receive-top').length, 1)
    assert.equal(inReceiveColumn('ld-inbox').length, 1)
    assert.equal(findSection(renderer, 'ld-workspace').props.className, 'ld-workspace')
  } finally {
    await harness.dispose(renderer)
  }
})

test('completed sent and received records omit redundant success labels', async () => {
  const now = Date.now()
  const harness = await createHarness({
    state: makeState({
      received: [
        {
          id: 'received-text',
          kind: 'text',
          fromId: 'peer-1',
          fromName: '小狐狸',
          fromAvatar: '🦊',
          fromAddress: '192.168.1.20',
          receivedAt: now,
          text: '收到的文本',
          size: 15,
          name: '',
          mime: 'text/plain',
        },
      ],
      outgoing: [
        {
          id: 'outgoing-sent',
          kind: 'text',
          peerId: 'peer-1',
          peerName: '小狐狸',
          name: '',
          textPreview: '发出的文本',
          size: 15,
          status: 'sent',
          progress: 100,
          error: null,
          errorCode: null,
          createdAt: now,
          expiresAt: now + 60000,
          completedAt: now,
        },
      ],
    }),
  })
  const renderer = await harness.render()
  try {
    const outHead = findSection(renderer, 'ld-out-head')
    const receivedHead = findSection(renderer, 'ld-received-head')
    assert.ok(outHead)
    assert.ok(receivedHead)
    assert.deepEqual(
      outHead.children.slice(0, 2).map((node) => node.props.className),
      ['ld-kind', 'ld-out-peer'],
    )
    assert.deepEqual(
      receivedHead.children.slice(0, 2).map((node) => node.props.className),
      ['ld-kind', 'ld-received-meta'],
    )
    const outbox = findSection(renderer, 'ld-outbox')
    const inbox = findSection(renderer, 'ld-inbox')
    assert.equal(
      outbox.findAll(
        (node) =>
          typeof node.props.className === 'string' && node.props.className.split(' ').includes('ld-out-status'),
      ).length,
      0,
    )
    assert.equal(inbox.findAll((node) => node.props.className === 'ld-received-status').length, 0)
    const text = renderText(renderer)
    assert.doesNotMatch(text, /已送达|已接收|已接受/)
    assert.equal(findSection(renderer, 'ld-out-foot'), undefined)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the first-run access gate disables sending and accepting until permission is granted', async () => {
  const state = makeRichState()
  state.access = {
    status: 'blocked',
    ready: false,
    platform: 'win32',
    probeOk: true,
    canAutoFix: true,
    canOpenSettings: true,
    reason: 'BLOCK_RULE',
  }
  const harness = await createHarness({ state })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    assert.match(text, /首次使用设置/)
    assert.match(text, /需要在 Windows 防火墙中允许入站连接/)
    assert.ok(findSection(renderer, 'ld-access'))
    const accept = findButton(renderer, '接收')
    assert.ok(accept)
    assert.equal(accept.props.disabled, true)
    const send = findButton(renderer, '发送文本')
    assert.ok(send)
    assert.equal(send.props.disabled, true)
  } finally {
    await harness.dispose(renderer)
  }
})

test('selecting a peer and sending text calls the same-origin outgoing-text endpoint', async () => {
  const harness = await createHarness({ state: makeRichState() })
  const renderer = await harness.render()
  try {
    const peer = findAll(
      renderer,
      (node) =>
        node.type === 'button' &&
        typeof node.props.className === 'string' &&
        node.props.className.includes('ld-peer'),
    )[0]
    assert.ok(peer)
    await act(async () => {
      peer.props.onClick()
    })

    const textarea = findAll(renderer, (node) => node.type === 'textarea')[0]
    assert.ok(textarea)
    await act(async () => {
      textarea.props.onChange({ target: { value: 'hello from the UI test' } })
    })
    assert.match(renderText(renderer), /准备发送给 小狐狸/)

    const send = findButton(renderer, '发送文本')
    assert.ok(send)
    assert.equal(send.props.disabled, false)
    await act(async () => {
      send.props.onClick()
      await delay(20)
    })

    const outgoing = harness.requests.find((request) => request.url.endsWith('/api/outgoing/text'))
    assert.ok(outgoing, 'expected POST /__lan-drop/api/outgoing/text')
    assert.equal(outgoing.method, 'POST')
    assert.deepEqual(JSON.parse(outgoing.body), {
      peerId: 'peer-1',
      text: 'hello from the UI test',
    })
    assert.match(renderText(renderer), /已向 小狐狸 发出请求，等待对方确认/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('an unchanged state poll does not re-render the main panel', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const rendersBefore = harness.getRenderCount()
    const requestsBefore = harness.requests.length
    await harness.poll()
    assert.ok(harness.requests.length > requestsBefore, 'expected the poll to reach the state endpoint')
    assert.equal(harness.getRenderCount(), rendersBefore)
  } finally {
    await harness.dispose(renderer)
  }
})

test('a changed state poll refreshes the main panel with new data', async () => {
  let state = makeState()
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/state')) return { ok: true, state }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    assert.doesNotMatch(renderText(renderer), /新设备/)
    state = makeState({
      peers: [
        {
          id: 'peer-new',
          name: '新设备',
          avatar: '🐼',
          avatarImage: '',
          lastTransferAt: 0,
          address: '192.168.1.30',
          port: 53319,
          lastSeen: Date.now(),
        },
      ],
    })
    await harness.poll()
    assert.match(renderText(renderer), /新设备/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('choosing an avatar from the extracted self card saves it through the settings endpoint', async () => {
  const harness = await createHarness({ state: makeRichState() })
  const renderer = await harness.render()
  try {
    const changeAvatar = findButton(renderer, '更换头像')
    assert.ok(changeAvatar)
    await act(async () => {
      changeAvatar.props.onClick()
    })
    const foxAvatar = findAll(
      renderer,
      (node) => node.type === 'button' && node.props['aria-label'] === '选择头像 🦊',
    )[0]
    assert.ok(foxAvatar)
    await act(async () => {
      foxAvatar.props.onClick()
      await delay(20)
    })
    const settings = harness.requests.find((request) => request.url.endsWith('/api/settings'))
    assert.ok(settings, 'expected POST /__lan-drop/api/settings')
    assert.equal(settings.method, 'POST')
    assert.deepEqual(JSON.parse(settings.body), { avatar: '🦊' })
  } finally {
    await harness.dispose(renderer)
  }
})

test('accepting a pending text request from the extracted pending section calls its consent endpoint', async () => {
  const harness = await createHarness({ state: makeRichState() })
  const renderer = await harness.render()
  try {
    const accept = findAll(
      renderer,
      (node) => node.type === 'button' && nodeText(node).trim() === '接收',
    )[0]
    assert.ok(accept)
    await act(async () => {
      accept.props.onClick()
      await delay(20)
    })
    const request = harness.requests.find((entry) => entry.url.endsWith('/api/incoming/pending-text/accept'))
    assert.ok(request, 'expected POST /__lan-drop/api/incoming/pending-text/accept')
    assert.equal(request.method, 'POST')
  } finally {
    await harness.dispose(renderer)
  }
})

test('the refresh after an action does not reuse a response cache from before the action', async () => {
  const initialState = makeRichState()
  const updatedState = makeRichState()
  updatedState.self.avatar = '🦊'
  const harness = await createHarness({
    state: initialState,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/settings') && request.method === 'POST') {
        return { ok: true, state: updatedState }
      }
      // The action response and the authoritative state refresh disagree on
      // purpose: the post-action refresh must not reuse the pre-action cache.
      return { ok: true, state: initialState }
    },
  })
  const renderer = await harness.render()
  try {
    assert.equal(nodeText(findSection(renderer, 'ld-avatar-button')).trim(), '🐼')
    const changeAvatar = findButton(renderer, '更换头像')
    await act(async () => {
      changeAvatar.props.onClick()
    })
    const foxAvatar = findAll(
      renderer,
      (node) => node.type === 'button' && node.props['aria-label'] === '选择头像 🦊',
    )[0]
    await act(async () => {
      foxAvatar.props.onClick()
      await delay(20)
    })
    assert.equal(nodeText(findSection(renderer, 'ld-avatar-button')).trim(), '🐼')
  } finally {
    await harness.dispose(renderer)
  }
})

test('polling defaults to 1 second while the LAN Drop panel is open and 30 seconds elsewhere', async () => {
  const idleHarness = await createHarness({ state: makeState(), activePanelId: 'conversation' })
  assert.equal(idleHarness.getIntervalDelay(), 30000)
  const idleRenderer = await idleHarness.render()
  try {
    assert.equal(idleHarness.getIntervalDelay(), 30000)
  } finally {
    await idleHarness.dispose(idleRenderer)
  }

  const activeHarness = await createHarness({ state: makeState() })
  assert.equal(activeHarness.getIntervalDelay(), 30000)
  const activeRenderer = await activeHarness.render()
  try {
    assert.equal(activeHarness.getIntervalDelay(), 1000)
  } finally {
    await activeHarness.dispose(activeRenderer)
  }
})

test('saved refresh intervals apply even while another DSH panel is open', async () => {
  const state = makeState({
    clientSettings: {
      panelRefreshSeconds: 3,
      idleRefreshSeconds: 45,
    },
  })
  const harness = await createHarness({ state, activePanelId: 'conversation' })
  assert.equal(harness.getIntervalDelay(), 45000)
  const renderer = await harness.render()
  try {
    assert.equal(harness.getIntervalDelay(), 45000)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the settings card names what the refresh intervals actually control', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const text = renderText(renderer)
    assert.match(text, /状态刷新频率/)
    assert.match(text, /检查一次新消息和附近设备状态/)
    assert.doesNotMatch(text, /刷新设置/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('saving the refresh settings updates the active polling interval', async () => {
  let state = makeState()
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/settings') && request.method === 'POST') {
        const body = JSON.parse(request.body)
        state = makeState({
          clientSettings: {
            panelRefreshSeconds: body.panelRefreshSeconds,
            idleRefreshSeconds: body.idleRefreshSeconds,
          },
        })
        return { ok: true, state }
      }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    const panelInput = findAll(renderer, (node) => node.type === 'input' && node.props.id === 'ld-refresh-panel')[0]
    const idleInput = findAll(renderer, (node) => node.type === 'input' && node.props.id === 'ld-refresh-idle')[0]
    assert.ok(panelInput)
    assert.ok(idleInput)
    await act(async () => {
      panelInput.props.onChange({ target: { value: '5' } })
      idleInput.props.onChange({ target: { value: '30' } })
    })
    const form = findAll(
      renderer,
      (node) => node.type === 'form' && node.props.className === 'ld-refresh-form',
    )[0]
    assert.ok(form)
    await act(async () => {
      form.props.onSubmit({ preventDefault() {} })
      await delay(20)
    })
    const request = harness.requests.filter((entry) => entry.url.endsWith('/api/settings')).at(-1)
    assert.ok(request, 'expected the settings endpoint to be called')
    assert.deepEqual(JSON.parse(request.body), {
      panelRefreshSeconds: 5,
      idleRefreshSeconds: 30,
    })
    assert.equal(harness.getIntervalDelay(), 5000)
    assert.match(renderText(renderer), /刷新间隔已保存/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('self card unifies the path action buttons and keeps device status, address, and port on the nickname row', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const copyButton = findButton(renderer, '复制路径')
    const changeButton = findButton(renderer, '更改保存路径')
    assert.ok(copyButton)
    assert.ok(changeButton)
    assert.equal(copyButton.props.className, 'ld-btn ld-btn-secondary ld-btn-sm')
    assert.equal(changeButton.props.className, copyButton.props.className)

    const title = findSection(renderer, 'ld-self-title')
    const nameRow = findSection(renderer, 'ld-self-name-row')
    assert.ok(title)
    assert.ok(nameRow)
    assert.equal(findSection(renderer, 'ld-self-meta'), undefined)
    assert.match(nodeText(nameRow), /阿姣/)
    assert.match(nodeText(nameRow), /在线，可被发现/)
    assert.match(nodeText(title), /阿姣.*在线，可被发现.*局域网地址 · 192\.168\.1\.10.*TCP 端口 53319/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the send textarea has no visible text label but keeps its accessible name', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const textarea = findAll(renderer, (node) => node.type === 'textarea' && node.props.id === 'ld-message')[0]
    assert.ok(textarea)
    assert.equal(textarea.props['aria-label'], '要发送的文本')
    assert.match(textarea.props.placeholder, /^输入要发送的文本/)
    assert.doesNotMatch(renderText(renderer), /要发送的文本/)
  } finally {
    await harness.dispose(renderer)
  }
})

test('the file save folder can be changed from the self card', async () => {
  let state = makeState()
  const nextDir = 'D:\\LanDrop\\接收文件'
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/settings') && request.method === 'POST') {
        const body = JSON.parse(request.body)
        state = makeState({
          self: {
            ...state.self,
            downloadDir: body.downloadDir,
          },
        })
        return { ok: true, downloadDir: body.downloadDir, state }
      }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    assert.match(renderText(renderer), /C:\\Users\\demo\\Downloads\\DSH LAN Drop/)
    const change = findButton(renderer, '更改保存路径')
    assert.ok(change)
    await act(async () => {
      change.props.onClick()
      await delay(20)
    })
    const input = findAll(renderer, (node) => node.type === 'input' && node.props.id === 'ld-download-dir-input')[0]
    assert.ok(input)
    assert.equal(input.props.value, 'C:\\Users\\demo\\Downloads\\DSH LAN Drop')
    await act(async () => {
      input.props.onChange({ target: { value: nextDir } })
    })
    const form = findSection(renderer, 'ld-dir-form')
    assert.ok(form)
    await act(async () => {
      form.props.onSubmit({ preventDefault() {} })
      await delay(20)
    })
    const request = harness.requests.filter((entry) => entry.url.endsWith('/api/settings')).at(-1)
    assert.ok(request, 'expected the settings endpoint to be called')
    assert.deepEqual(JSON.parse(request.body), { downloadDir: nextDir })
    const text = renderText(renderer)
    assert.match(text, /文件保存路径已更新/)
    assert.match(text, /D:\\LanDrop\\接收文件/)
    assert.equal(findAll(renderer, (node) => node.type === 'input' && node.props.id === 'ld-download-dir-input').length, 0)
  } finally {
    await harness.dispose(renderer)
  }
})

test('choosing a folder from the picker saves and displays the selected path', async () => {
  let state = makeState()
  const pickedDir = 'E:\\Picked Folder\\LanDrop'
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/download-dir/pick') && request.method === 'POST') {
        return { ok: true, path: pickedDir }
      }
      if (request.url.endsWith('/api/settings') && request.method === 'POST') {
        const body = JSON.parse(request.body)
        state = makeState({
          self: {
            ...state.self,
            downloadDir: body.downloadDir,
          },
        })
        return { ok: true, downloadDir: body.downloadDir, state }
      }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    await act(async () => {
      findButton(renderer, '更改保存路径').props.onClick()
      await delay(20)
    })
    const choose = findButton(renderer, '选择文件夹')
    assert.ok(choose)
    await act(async () => {
      choose.props.onClick()
      await delay(30)
    })
    assert.ok(harness.requests.some((entry) => entry.url.endsWith('/api/download-dir/pick')))
    const request = harness.requests.filter((entry) => entry.url.endsWith('/api/settings')).at(-1)
    assert.ok(request)
    assert.deepEqual(JSON.parse(request.body), { downloadDir: pickedDir })
    assert.match(renderText(renderer), /E:\\Picked Folder\\LanDrop/)
    assert.equal(findAll(renderer, (node) => node.type === 'input' && node.props.id === 'ld-download-dir-input').length, 0)
  } finally {
    await harness.dispose(renderer)
  }
})

test('local data card exports a backup and restores a chosen file only after confirmation', async () => {
  let state = makeState()
  const exportedPath = 'C:\\Users\\demo\\.dsh\\lan-drop\\backups\\lan-drop-cache-20270102-210000-000.json'
  const document = {
    format: 'dsh-lan-drop-cache',
    version: 1,
    exportedAt: '2027-01-02T13:00:00.000Z',
    data: {
      instanceId: 'backup-device',
      displayName: '备份设备',
      downloadDir: 'C:\\Backup\\Downloads',
      outgoing: [{ id: 'old-outgoing' }],
      received: [{ id: 'old-received-1' }, { id: 'old-received-2' }],
    },
  }
  let importedDocument
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/cache/export') && request.method === 'POST') {
        return { ok: true, path: exportedPath, state }
      }
      if (request.url.endsWith('/api/cache/import') && request.method === 'POST') {
        importedDocument = JSON.parse(request.body).document
        state = makeState({
          self: {
            ...state.self,
            id: 'backup-device',
            name: '备份设备',
            downloadDir: document.data.downloadDir,
          },
        })
        return { ok: true, backupPath: 'C:\\Users\\demo\\.dsh\\lan-drop\\backups\\before.json', state }
      }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    let text = renderText(renderer)
    assert.match(text, /本地数据与备份/)
    assert.match(text, /发送 0 条 · 接收 0 条/)
    assert.match(text, /C:\\Users\\demo\\.dsh\\lan-drop\\state\.json/)

    await act(async () => {
      findButton(renderer, '导出备份').props.onClick()
      await delay(30)
    })
    assert.ok(harness.requests.some((request) => request.url.endsWith('/api/cache/export')))
    text = renderText(renderer)
    assert.match(text, /备份已保存/)
    assert.ok(text.includes(exportedPath))

    const input = findAll(renderer, (node) => node.type === 'input' && node.props.type === 'file')[0]
    assert.ok(input)
    assert.equal(input.props.accept, '.json,application/json')
    const file = {
      name: '旧缓存.json',
      size: 256,
      text: async () => JSON.stringify(document),
    }
    await act(async () => {
      input.props.onChange({ target: { files: [file], value: '' } })
      await delay(30)
    })
    text = renderText(renderer)
    assert.match(text, /用「旧缓存\.json」替换本地数据？/)
    assert.match(text, /备份包含 1 条发送记录和 2 条接收记录/)
    assert.equal(
      harness.requests.some((request) => request.url.endsWith('/api/cache/import')),
      false,
      'choosing a file must not replace local data before confirmation',
    )

    await act(async () => {
      findButton(renderer, '确认替换').props.onClick()
      await delay(40)
    })
    assert.deepEqual(importedDocument, document)
    text = renderText(renderer)
    assert.match(text, /本地数据已替换，替换前的数据已自动备份/)
    assert.match(text, /备份设备/)
    assert.equal(findButton(renderer, '确认替换'), undefined)
  } finally {
    await harness.dispose(renderer)
  }
})

test('local data card rejects invalid, unsupported, and oversized backup files before importing', async () => {
  const harness = await createHarness({ state: makeState() })
  const renderer = await harness.render()
  try {
    const choose = async (name, body, size = 256) => {
      const input = findAll(renderer, (node) => node.type === 'input' && node.props.type === 'file')[0]
      assert.ok(input)
      const file = { name, size, text: async () => body }
      await act(async () => {
        input.props.onChange({ target: { files: [file], value: '' } })
        await delay(30)
      })
    }

    await choose('损坏的备份.json', 'not json')
    assert.match(renderText(renderer), /这个文件不是有效的局域网快传备份/)
    assert.equal(findButton(renderer, '确认替换'), undefined)

    await choose('其他文件.json', JSON.stringify({ format: 'another-app', version: 1, data: {} }))
    assert.match(renderText(renderer), /这个文件不是有效的局域网快传备份/)
    assert.equal(findButton(renderer, '确认替换'), undefined)

    await choose('未来版本.json', JSON.stringify({ format: 'dsh-lan-drop-cache', version: 2, data: {} }))
    assert.match(renderText(renderer), /这个备份来自当前不支持的局域网快传版本/)
    assert.equal(findButton(renderer, '确认替换'), undefined)

    await choose('太大的备份.json', '{}', 8 * 1024 * 1024 + 1)
    assert.match(renderText(renderer), /这个备份文件太大/)
    assert.equal(findButton(renderer, '确认替换'), undefined)
    assert.equal(
      harness.requests.some((request) => request.url.endsWith('/api/cache/import')),
      false,
    )
  } finally {
    await harness.dispose(renderer)
  }
})

test('going offline stops polling in every state and coming back online resumes it', async () => {
  let state = makeState()
  const harness = await createHarness({
    state,
    fetchHandler: async (request) => {
      if (request.url.endsWith('/api/presence') && request.method === 'POST') {
        const body = JSON.parse(request.body)
        state = makeState({ online: body.online })
        return { ok: true, online: body.online, state }
      }
      return { ok: true, state }
    },
  })
  const renderer = await harness.render()
  try {
    assert.equal(harness.isTimerActive(), true)
    const switchButton = () =>
      findAll(renderer, (node) => node.type === 'button' && node.props.role === 'switch')[0]
    const offline = switchButton()
    assert.ok(offline)
    assert.equal(offline.props['aria-checked'], true)
    await act(async () => {
      offline.props.onClick()
      await delay(20)
    })
    assert.equal(harness.isTimerActive(), false)
    assert.match(renderText(renderer), /局域网快传已下线/)
    assert.equal(switchButton().props['aria-checked'], false)
    assert.equal(findSection(renderer, 'ld-panel-body-offline').props.inert, true)
    assert.ok(findSection(renderer, 'ld-self'))
    assert.ok(findSection(renderer, 'ld-nearby'))
    assert.ok(findSection(renderer, 'ld-workspace'))
    const requestsBefore = harness.requests.length
    await harness.poll()
    assert.equal(harness.requests.length, requestsBefore)

    const online = switchButton()
    assert.ok(online)
    await act(async () => {
      online.props.onClick()
      await delay(20)
    })
    assert.equal(harness.isTimerActive(), true)
    assert.equal(harness.getIntervalDelay(), 1000)
    assert.equal(switchButton().props['aria-checked'], true)
    assert.equal(findSection(renderer, 'ld-panel-body-offline'), undefined)
    const presenceRequests = harness.requests.filter((request) => request.url.endsWith('/api/presence'))
    assert.deepEqual(
      presenceRequests.slice(-2).map((request) => JSON.parse(request.body)),
      [{ online: false }, { online: true }],
    )
  } finally {
    await harness.dispose(renderer)
  }
})
