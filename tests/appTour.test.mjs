import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'
import { tabOrder } from '../src/shared/models/app.ts'
import { appTourSteps, getAppTourAccount, getTourCardLayout, parseAppTourProgress } from '../src/features/onboarding/models/appTour.ts'
import { appThemes } from '../src/shared/theme/appTheme.ts'

const compile = path => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText
const serviceSource = compile('../src/features/onboarding/services/appTour.ts')
const navigationSource = compile('../src/shared/components/AppUI.tsx')
const settle = () => new Promise(resolve => setImmediate(resolve))

function storage({ value = null, write = async () => {} } = {}) {
  const reads = [], writes = []
  const values = new Map()
  const modules = {
    'expo-secure-store': {
      getItemAsync: async key => { reads.push(key); return values.has(key) ? values.get(key) : value },
      setItemAsync: async (key, value) => { writes.push({ key, value: JSON.parse(value) }); await write(key, value); values.set(key, value) },
    },
    '../models/appTour': { parseAppTourProgress },
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${serviceSource}\n})`, { filename: 'appTour.ts' })(
    name => { assert.ok(name in modules, name); return modules[name] }, module, module.exports,
  )
  return { ...module.exports, reads, writes }
}

test('de korte rondleiding begint met een introductie en behandelt daarna de vier menuonderdelen', () => {
  assert.equal(appTourSteps[0].id, 'intro')
  assert.equal(appTourSteps[0].tab, undefined)
  assert.deepEqual(appTourSteps.slice(1).map(step => step.tab), [...tabOrder])
  assert.equal(appTourSteps.length, 5)
  assert.ok(appTourSteps.every(step => step.title && step.description))
})

test('alle keuzes en geldige hervatstappen kunnen worden teruggelezen', () => {
  for (const status of ['inProgress', 'skipped', 'completed']) {
    for (let step = 0; step < 5; step++) {
      const progress = { version: 2, status, step }
      assert.deepEqual(parseAppTourProgress(JSON.stringify(progress)), progress)
    }
  }
})

test('beschadigde, onbekende en ongeldige voortgang kan geen niet-bestaande tourstap openen', () => {
  for (const value of [null, '', '{bad json', 'null', '[]', '1',
    JSON.stringify({ version: 1, status: 'inProgress', step: 0 }),
    JSON.stringify({ version: 3, status: 'inProgress', step: 0 }),
    ...['unknown', 'offered', 'declined'].map(status => JSON.stringify({ version: 2, status, step: 0 })),
    ...[-1, 5, 0.5, '2', null].map(step => JSON.stringify({ version: 2, status: 'inProgress', step })),
  ]) assert.equal(parseAppTourProgress(value), null)
})

test('de kaart past op kleine telefoons en brede schermen en blijft boven het actieve menu', () => {
  for (const [width, height, insets] of [
    [320, 568, { top: 24, bottom: 24, left: 0, right: 0 }],
    [390, 844, { top: 59, bottom: 34, left: 0, right: 0 }],
    [1024, 768, { top: 24, bottom: 20, left: 44, right: 20 }],
  ]) {
    const navWidth = Math.min(604, width - insets.left - insets.right)
    for (let step = 0; step < 4; step++) {
      const target = { x: insets.left + (width - insets.left - insets.right - navWidth) / 2 + step * navWidth / 4, y: height - insets.bottom - 72, width: navWidth / 4, height: 72 }
      const card = getTourCardLayout(width, height, insets, target)
      assert.ok(card.width <= 440)
      assert.ok(card.left >= insets.left + 16)
      assert.ok(card.left + card.width <= width - insets.right - 16)
      assert.ok(card.maxHeight > 200)
      assert.ok(height - card.bottom < target.y)
      assert.ok(height - card.bottom - card.maxHeight >= insets.top + 16)
    }
    const intro = getTourCardLayout(width, height, insets, undefined, true)
    assert.equal(intro.bottom, insets.bottom + 24)
    assert.ok(intro.maxHeight > 200)
    assert.ok(height - intro.bottom - intro.maxHeight >= insets.top + 16)
  }
})

test('de account-ID blijft stabiel bij een nieuw e-mailadres; de fallback normaliseert e-mail', () => {
  assert.equal(getAppTourAccount(null), null)
  assert.equal(getAppTourAccount({ email: '' }), null)
  assert.equal(getAppTourAccount({ email: ' Gebruiker@Example.com ' }), 'email:gebruiker@example.com')
  assert.equal(getAppTourAccount({ id: 'user-123', email: 'oud@example.com' }), getAppTourAccount({ id: 'user-123', email: 'nieuw@example.com' }))
  assert.notEqual(getAppTourAccount({ id: '123', email: 'a@example.com' }), getAppTourAccount({ id: '456', email: 'a@example.com' }))
})

test('voortgang gebruikt alleen de lokale tour-opslag en veroorzaakt geen schrijfactie bij lezen', async () => {
  const progress = { version: 2, status: 'inProgress', step: 3 }
  const api = storage({ value: JSON.stringify(progress) })
  assert.deepEqual(await api.readAppTourProgress('id:gebruiker'), progress)
  assert.match(api.reads[0], /^restformore\.app-tour\.v2\.[a-f\d]+$/)
  assert.deepEqual(api.writes, [])
})

test('ieder account krijgt afzonderlijke opslag zonder botsingen of ongeldige SecureStore-sleutels', async () => {
  const api = storage()
  const completed = { version: 2, status: 'completed', step: 4 }
  const unfinished = { version: 2, status: 'inProgress', step: 1 }
  await api.saveAppTourProgress('id:a.b', completed)
  await api.saveAppTourProgress('id:a/b', unfinished)
  assert.notEqual(api.writes[0].key, api.writes[1].key)
  assert.ok(api.writes.every(write => /^[\w.-]+$/.test(write.key)))
  assert.deepEqual(await api.readAppTourProgress('id:a.b'), completed)
  assert.deepEqual(await api.readAppTourProgress('id:a/b'), unfinished)
  assert.equal(await api.readAppTourProgress('email:nieuw@example.com'), null)
})

test('snelle opeenvolgende keuzes worden in volgorde opgeslagen', async () => {
  const releases = []
  const api = storage({ write: () => new Promise(resolve => releases.push(resolve)) })
  const first = api.saveAppTourProgress('id:gebruiker', { version: 2, status: 'inProgress', step: 0 })
  const second = api.saveAppTourProgress('id:gebruiker', { version: 2, status: 'completed', step: 4 })
  await settle()
  assert.deepEqual(api.writes.map(write => write.value.status), ['inProgress'])
  releases.shift()(); await first; await settle()
  assert.deepEqual(api.writes.map(write => write.value.status), ['inProgress', 'completed'])
  releases.shift()(); await second
})

test('na een mislukte schrijfactie kan een volgende keuze alsnog worden opgeslagen', async () => {
  let first = true
  const api = storage({ write: async () => { if (first) { first = false; throw new Error('opslagfout') } } })
  const failed = api.saveAppTourProgress('id:gebruiker', { version: 2, status: 'inProgress', step: 0 })
  const rejected = assert.rejects(failed, /opslagfout/)
  const next = api.saveAppTourProgress('id:gebruiker', { version: 2, status: 'skipped', step: 1 })
  await rejected; await next
  assert.equal(api.writes.at(-1).value.status, 'skipped')
})

test('de spotlight gebruikt de echte tabposities, ook bij een gecentreerde navigatiebalk', () => {
  const state = [], effects = new Map(), reported = []
  let hook = 0, queued = []
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    createContext: () => ({}),
    useState(initial) {
      const i = hook++
      if (!(i in state)) state[i] = initial
      return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value }]
    },
    useEffect(effect, dependencies) {
      const i = hook++, previous = effects.get(i)
      if (!previous || dependencies.some((value, j) => value !== previous[j])) {
        effects.set(i, dependencies); queued.push(effect)
      }
    },
  }
  const modules = {
    react: { ...react, default: react, __esModule: true },
    'react-native': { View: 'View', Text: 'Text', Pressable: 'Pressable', StyleSheet: { create: value => value }, Platform: { OS: 'android' } },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 20, left: 0, right: 0 }) },
    'lucide-react-native': { House: 'House', CalendarDays: 'CalendarDays', Bell: 'Bell', UserRound: 'UserRound' },
    'react-native-svg': {}, '../models/app': { tabOrder }, './AmbientParticles': {}, './TabPager': {}, '../hooks/useFocusedFieldScroll': {},
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${navigationSource}\n})`)(name => { assert.ok(name in modules, name); return modules[name] }, module, module.exports)
  const props = { theme: {}, selected: 'home', onSelect() {}, onTabLayout: targets => reported.push(targets) }
  const render = () => {
    hook = 0
    const tree = module.exports.BottomNavigation(props)
    const pending = queued; queued = []; pending.forEach(effect => effect())
    return tree
  }
  const layout = (node, x, y, width, height) => node.props.onLayout({ nativeEvent: { layout: { x, y, width, height } } })
  let tree = render()
  layout(tree, 0, 676, 1000, 92)
  layout(tree.props.children[0], 198, 0, 604, 72)
  tree.props.children[0].props.children.forEach((tab, i) => {
    layout(tab, i * 151, 0, 151, 72)
    layout(tab.props.children[0], 53.5, 6, 44, 44)
  })
  render()
  assert.deepEqual(reported.at(-1).profile, { x: 704.5, y: 682, width: 44, height: 44 })
  tree = render()
  layout(tree, 0, 724, 1000, 92)
  render()
  assert.equal(reported.at(-1).home.y, 730)
})

function renderScreen(path, name, props) {
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    Fragment: 'Fragment', useEffect() {}, useRef: () => ({ current: null }),
    useState: initial => [initial, () => {}],
  }
  const modules = {
    react: { ...react, default: react, __esModule: true },
    'react-native': { View: 'View', Text: 'Text', Pressable: 'Pressable', ScrollView: 'ScrollView', StyleSheet: { absoluteFill: {} }, useWindowDimensions: () => ({ width: 390, height: 844 }) },
    'react-native-svg': Object.fromEntries(['default', 'Circle', 'Defs', 'Mask', 'Path', 'Rect'].map(key => [key, key])),
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }) },
    '../../../shared/components/AppUI': { Button: 'Button', Card: 'Card', Header: 'Header', MenuRow: 'MenuRow', Notice: 'Notice', Page: 'Page', Toggle: 'Toggle', ui: {} },
    '../models/appTour': { appTourSteps, getTourCardLayout },
    '../../../shared/models/deviceApps': { appSelectionLabel: () => 'Geen apps' },
    '../../plans/components/AppSelectionField': { AppSelectionField: 'AppSelectionField' },
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${compile(path)}\n})`)(name => { assert.ok(name in modules, name); return modules[name] }, module, module.exports)
  const tree = module.exports[name](props)
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props.children)]
  return { tree, nodes: nodes(tree) }
}

test('de echte uitlegkaart verbindt de introductie, voortgang, vorige, volgende en laatste actie', () => {
  for (const theme of [appThemes.light, appThemes.dark]) {
    for (let step = 0; step < 5; step++) {
      const calls = []
      const { tree, nodes } = renderScreen('../src/features/onboarding/components/AppTourOverlay.tsx', 'AppTourOverlay', {
        theme, step, sessionOnly: false,
        onPrevious: () => calls.push('previous'), onNext: () => calls.push('next'), onSkip: () => calls.push('skip'),
      })
      assert.equal(tree.props.accessibilityViewIsModal, true)
      assert.deepEqual(nodes.find(node => node.props.accessibilityRole === 'progressbar').props.accessibilityValue, {
        min: 1, max: 5, now: step + 1, text: `Stap ${step + 1} van 5`,
      })
      const buttons = nodes.filter(node => node.type === 'Button')
      assert.deepEqual(buttons.map(button => button.props.title), step === 0 ? ['Laten we beginnen'] : ['Vorige', step === 4 ? 'Aan de slag' : 'Volgende'])
      buttons.at(-1).props.onPress()
      if (step > 0) buttons[0].props.onPress()
      nodes.find(node => node.type === 'Pressable' && node.props.accessibilityRole === 'button').props.onPress()
      assert.deepEqual(calls, step === 0 ? ['next', 'skip'] : ['next', 'previous', 'skip'])
    }
  }
})

test('de echte instellingen bevatten een knop die de hele onboarding opnieuw start', () => {
  let restarts = 0
  const { nodes } = renderScreen('../src/features/settings/screens/SettingsScreen.tsx', 'SettingsScreen', {
    theme: appThemes.light, appearance: 'light', colorScheme: 'light', selectedApps: [], notifications: true,
    onStartTour: () => restarts++,
  })
  const restart = nodes.find(node => node.type === 'Button' && node.props.title === 'Uitleg opnieuw starten')
  assert.ok(restart)
  restart.props.onPress()
  assert.equal(restarts, 1)
})
