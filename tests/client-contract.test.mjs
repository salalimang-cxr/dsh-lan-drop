import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

test('the client module registers the global panel, nav entry, and complete locale dictionaries', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let registration
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { registration = value } } },
    console,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.equal(registration.id, 'dsh-lan-drop')

  const dictionaries = {}
  const slots = []
  let activeLocale = 'en'
  const mockReact = {
    Fragment: Symbol('Fragment'),
    createElement() { return null },
    useState() { return [null, () => {}] },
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
  assert.equal(Array.from(plugin.inject).join(','), 'slots,locale,layout')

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
    },
    effect(callback, label) {
      if (label === 'lan-drop: state polling') return () => {}
      const dispose = callback()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    slots: {
      inject(name, callback) {
        const dispose = callback()
        return typeof dispose === 'function' ? dispose : () => {}
      },
      register(options, component) {
        slots.push({ options, component })
        return () => {}
      },
    },
    layout: {
      selectPanel(panelId) {
        slots.push({ selectedPanel: panelId })
      },
    },
  })

  assert.deepEqual(Object.keys(dictionaries).sort(), ['en', 'zh'])
  assert.deepEqual(Object.keys(dictionaries.zh).sort(), Object.keys(dictionaries.en).sort())
  for (const key of ['common.copied', 'common.pathCopied', 'send.fileTooLarge', 'inbox.notice.canceled', 'inbox.notice.expired']) {
    assert.ok(dictionaries.en[key], `missing dynamic English key: ${key}`)
    assert.ok(dictionaries.zh[key], `missing dynamic Chinese key: ${key}`)
  }

  const main = slots.find((entry) => entry.options.name === 'main')
  const sidebar = slots.find((entry) => entry.options.name === 'sidebar.panellist')
  const trailing = slots.find((entry) => entry.options.name === 'sidebar.panellist.trailing')
  const overlay = slots.find((entry) => entry.options.name === 'shell.overlay')
  assert.ok(main && sidebar && trailing && overlay)
  assert.equal(main.options.key, 'lan-drop')
  assert.equal(main.options.locale, 'lan-drop')
  assert.equal(typeof main.component, 'function')
  assert.equal(sidebar.options.id, 'lan-drop')
  assert.equal(sidebar.options.order, 20)
  assert.equal(sidebar.options.label(), 'LAN Drop')
  activeLocale = 'zh'
  assert.equal(sidebar.options.label(), '局域网快传')
  assert.equal(trailing.options.id, 'lan-drop')
  assert.equal(typeof trailing.component, 'function')
  assert.equal(overlay.options.id, 'lan-drop.incoming')
  assert.equal(typeof overlay.component, 'function')

  const literalKeys = [...source.matchAll(/\bt\('([^']+)'/g)].map((match) => match[1])
  const missing = [...new Set(literalKeys.filter((key) => !(key in dictionaries.en)))]
  assert.deepEqual(missing, [], `missing English keys: ${missing.join(', ')}`)
  activeLocale = 'zh'
  const missingZh = [...new Set(literalKeys.filter((key) => !(key in dictionaries.zh)))]
  assert.deepEqual(missingZh, [], `missing Chinese keys: ${missingZh.join(', ')}`)
})
