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

  const literalKeys = [...source.matchAll(/\bt\((['"])([^'"]+)\1/g)].map((match) => match[2])
  assert.ok(literalKeys.length > 0, 'expected built client output to contain literal translation keys')
  const missing = [...new Set(literalKeys.filter((key) => !(key in dictionaries.en)))]
  assert.deepEqual(missing, [], `missing English keys: ${missing.join(', ')}`)
  activeLocale = 'zh'
  const missingZh = [...new Set(literalKeys.filter((key) => !(key in dictionaries.zh)))]
  assert.deepEqual(missingZh, [], `missing Chinese keys: ${missingZh.join(', ')}`)
})

test('all client inputs use a fixed 32px height and column inputs cannot flex-collapse', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const base = /\.ld-input\{([^}]*)\}/.exec(source)
  assert.ok(base)
  assert.match(base[1], /(^|;)height:32px;/)
  assert.doesNotMatch(base[1], /(^|;)flex:/)
  const refresh = /\.ld-refresh-field \.ld-input\{([^}]*)\}/.exec(source)
  assert.ok(refresh)
  assert.match(refresh[1], /(^|;)flex:none;/)
  assert.match(refresh[1], /(^|;)height:32px;/)
  const dir = /\.ld-dir-row \.ld-input\{([^}]*)\}/.exec(source)
  assert.ok(dir)
  assert.match(dir[1], /(^|;)height:32px;/)
})

test('inputs and textareas are borderless and use a soft focus ring instead of the hard global outline', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const input = /\.ld-input\{([^}]*)\}/.exec(source)
  const textarea = /\.ld-textarea\{([^}]*)\}/.exec(source)
  assert.ok(input)
  assert.ok(textarea)
  assert.match(input[1], /(^|;)border:none;/)
  assert.match(textarea[1], /(^|;)border:none;/)
  assert.doesNotMatch(input[1], /(^|;)border-color:/)
  assert.doesNotMatch(textarea[1], /(^|;)border-color:/)
  const focus = /\.ld-input:focus,\.ld-textarea:focus\{([^}]*)\}/.exec(source)
  assert.ok(focus)
  assert.match(focus[1], /(^|;)outline:none;/)
  assert.doesNotMatch(focus[1], /(^|;)border-color:/)
  assert.doesNotMatch(focus[1], /0 0 0 3px/)
  assert.match(
    focus[1],
    /(^|;)box-shadow:0 0 0 1px color-mix\(in srgb,var\(--dsw-alias-brand-primary\) 8%,transparent\),0 3px 10px color-mix\(in srgb,var\(--dsw-alias-brand-primary\) 12%,transparent\);/,
  )
  assert.match(source, /\.ld-page \.ld-input:focus-visible,\.ld-page \.ld-textarea:focus-visible\{outline:none;\}/)
  assert.match(input[1], /(^|;)transition:box-shadow \.2s ease;/)
  assert.match(textarea[1], /(^|;)transition:box-shadow \.2s ease;/)
})
