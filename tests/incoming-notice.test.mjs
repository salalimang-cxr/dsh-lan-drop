import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

function collectText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join(' ')
  if (node.type === 'style' || node.type === 'script') return ''
  return collectText(node.children)
}

function findNodes(node, predicate, found = []) {
  if (!node || typeof node !== 'object') return found
  if (Array.isArray(node)) {
    for (const child of node) findNodes(child, predicate, found)
    return found
  }
  if (predicate(node)) found.push(node)
  findNodes(node.children, predicate, found)
  return found
}

async function createClientHarness() {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let registration
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
    console,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })

  let activeLocale = 'zh'
  let currentSnapshot = { loading: false, state: null, error: null }
  const dictionaries = {}
  const registrations = []
  const selectedPanels = []
  const mockReact = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      if (typeof type === 'function') {
        return type({ ...(props || {}), children: children.length <= 1 ? children[0] : children })
      }
      return { type, props: props || {}, children }
    },
    useState() { return [currentSnapshot, () => {}] },
    useReducer() { return [0, () => {}] },
    useRef() { return { current: null } },
    useEffect() {},
  }
  const translate = (key, params) => {
    const raw = dictionaries[activeLocale] && dictionaries[activeLocale][key] !== undefined
      ? dictionaries[activeLocale][key]
      : dictionaries.en && dictionaries.en[key] !== undefined
        ? dictionaries.en[key]
        : key
    if (!params) return raw
    return raw.replace(/\{(\w+)\}/g, (match, name) => params[name] !== undefined ? String(params[name]) : match)
  }
  const plugin = registration.factory((id) => {
    if (id === 'react') return mockReact
    throw new Error(`Unexpected client module request: ${id}`)
  })
  plugin.apply({
    locale: {
      bind(namespace) {
        assert.equal(namespace, 'lan-drop')
        return translate
      },
      register(namespace, locale, dictionary) {
        dictionaries[locale] = dictionary
        return () => {}
      },
      getLocale() { return { active: activeLocale } },
      subscribe() { return () => {} },
    },
    effect(callback, label) {
      if (label === 'lan-drop: state polling') return () => {}
      const dispose = callback()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    slots: {
      inject(name, callback) {
        assert.ok(typeof name === 'string')
        return callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    layout: {
      selectPanel(panelId) { selectedPanels.push(panelId) },
    },
  })
  const overlay = registrations.find((entry) => entry.options.name === 'shell.overlay')
  assert.ok(overlay, 'shell.overlay notification component was not registered')

  return {
    render(snapshot, activePanelId, locale = 'zh') {
      activeLocale = locale
      currentSnapshot = snapshot
      return overlay.component({
        usePanelInfo(selector) { return selector({ activePanelId }) },
      })
    },
    selectedPanels,
    dictionaries,
  }
}

test('incoming-message banner shows only sender names outside the LAN Drop panel', async () => {
  const harness = await createClientHarness()
  const secretText = '这段消息正文不能出现在顶部提示里'
  const secretFileName = 'confidential-plan.pdf'
  const snapshot = {
    loading: false,
    error: null,
    state: {
      pendingIncoming: [
        { id: 'notice-1', kind: 'text', fromName: '小狐狸', text: secretText },
        { id: 'notice-2', kind: 'text', fromName: '小狐狸', text: `${secretText}（第二条）` },
        { id: 'notice-3', kind: 'file', fromName: '小熊', name: secretFileName },
      ],
    },
  }

  const tree = harness.render(snapshot, null, 'zh')
  assert.ok(tree, 'banner should render while the user is outside the LAN Drop panel')
  assert.equal(tree.props.className, 'ld-incoming-layer')
  assert.equal(tree.props.role, 'status')
  assert.equal(tree.props['aria-live'], 'polite')
  const text = collectText(tree)
  assert.match(text, /来自 小狐狸、小熊 的新消息/)
  assert.match(text, /打开局域网快传/)
  assert.ok(!text.includes(secretText), 'message content must stay out of the banner')
  assert.ok(!text.includes(secretFileName), 'file name must stay out of the banner')

  const button = findNodes(tree, (node) => node.type === 'button')[0]
  assert.ok(button, 'banner should have an open button')
  button.props.onClick()
  assert.deepEqual(harness.selectedPanels, ['lan-drop'])
})

test('incoming-message banner uses English copy and hides itself in the LAN Drop panel or with no pending items', async () => {
  const harness = await createClientHarness()
  const pending = {
    loading: false,
    error: null,
    state: { pendingIncoming: [{ id: 'notice-4', kind: 'text', fromName: 'Alice', text: 'private text' }] },
  }
  const english = collectText(harness.render(pending, null, 'en'))
  assert.match(english, /New message from Alice/)
  assert.match(english, /Open LAN Drop/)
  assert.ok(!english.includes('private text'))

  assert.equal(harness.render(pending, 'lan-drop', 'zh'), null)
  assert.equal(
    harness.render(
      {
        loading: false,
        error: null,
        state: {
          online: false,
          pendingIncoming: [{ id: 'notice-5', kind: 'text', fromName: 'Alice', text: 'private text' }],
        },
      },
      null,
      'zh',
    ),
    null,
  )
  assert.equal(harness.render({ loading: false, error: null, state: { pendingIncoming: [] } }, null, 'zh'), null)
  assert.equal(harness.render({ loading: true, state: null, error: null }, null, 'zh'), null)
})
