import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'
import { tabOrder } from '../src/shared/models/app.ts'

const source = ts.transpileModule(readFileSync(new URL('../App.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText

// Exercise the real App state and navigation callbacks; child screens remain leaves.
function createApp() {
  const state = []
  const effects = new Map()
  let hook = 0, backHandler
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    useState(initial) {
      const index = hook++
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value }]
    },
    useCallback: callback => callback,
    useEffect(effect, dependencies) {
      const index = hook++, previous = effects.get(index)
      if (!previous || dependencies.some((value, i) => value !== previous.dependencies[i])) {
        previous?.cleanup?.()
        effects.set(index, { dependencies, cleanup: effect() })
      }
    },
  }
  react.default = react
  react.__esModule = true
  const theme = { dark: false, surface: '#FFFFFF' }
  const modules = {
    react,
    'react-native': { View: 'View', StatusBar: 'StatusBar', useColorScheme: () => 'light', Keyboard: { dismiss() {} },
      BackHandler: { addEventListener(event, callback) { backHandler = callback; return { remove() { backHandler = undefined } } } },
      Linking: { getInitialURL: async () => null, addEventListener() { return { remove() {} } } },
    },
    'react-native-safe-area-context': { SafeAreaProvider: 'SafeAreaProvider' },
    './src/shared/components/AppUI': { BottomNavigation: 'BottomNavigation' },
    './src/shared/components/TabPager': { TabPager: 'TabPager' },
    './src/shared/hooks/useMotionEnabled': { useMotionEnabled: () => false },
    './src/shared/theme/colors': { colors: { light: theme } },
    './src/shared/theme/useAppTheme': { useAppTheme: () => theme },
    './src/shared/models/app': { tabOrder },
    './src/shared/services/deviceApps': { deviceApps: null },
    './src/shared/services/supabase': { supabase: { auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    } } },
    './src/features/auth/services/auth': {
      authenticate: async () => ({ ok: false }),
      exchangeAuthCode: async () => false,
      signOut: async () => {},
    },
  }
  const require = name => {
    if (name in modules) return modules[name]
    if (name.startsWith('./src/features/')) {
      const component = name.split('/').at(-1)
      return { [component]: component }
    }
    throw new Error(`Unexpected App dependency: ${name}`)
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: 'App.tsx' })(require, module, module.exports)
  const render = () => { hook = 0; return module.exports.default() }
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node)
    ? node.flatMap(nodes) : [node, ...nodes(node.props.children)]
  const get = type => {
    const matches = nodes(render()).filter(node => node.type === type)
    assert.equal(matches.length, 1, `Exactly one ${type} is displayed`)
    return matches[0].props
  }
  return {
    get,
    count: type => nodes(render()).filter(node => node.type === type).length,
    enter: () => get('WelcomeScreen').onGuest(),
    tab: tab => get('BottomNavigation').onSelect(tab),
    page: tab => get('TabPager').pages[tab].props,
    back: () => { render(); return backHandler() },
  }
}

test('hoofdnavigatie ontbreekt bij welkom en aanmelden en verschijnt eenmaal op ieder hoofdtabblad', () => {
  const app = createApp()
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('WelcomeScreen').onLogin()
  assert.equal(app.get('AuthScreen').mode, 'login')
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('AuthScreen').onSwitch()
  assert.equal(app.get('AuthScreen').mode, 'register')
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('AuthScreen').onBack()
  app.enter()
  for (const tab of tabOrder) {
    app.tab(tab)
    assert.equal(app.get('BottomNavigation').selected, tab)
    assert.equal(app.get('TabPager').selected, tab)
  }
})

test('gasttoegang en terugnavigatie behouden sessieplannen in de samengevoegde tabnavigatie', () => {
  const app = createApp()
  assert.equal(app.back(), false)
  app.enter()
  app.page('home').onNewPlan()
  app.get('NewPlanScreen').onSave({ name: 'Avondrust', days: [1], start: '22:00', end: '06:00', apps: [], reminder: false })
  const saved = app.page('home').plans[0]
  app.tab('profile')
  app.page('profile').onNavigate('settings')
  assert.equal(app.back(), true)
  assert.equal(app.get('TabPager').selected, 'profile')
  assert.equal(app.back(), true)
  assert.equal(app.get('TabPager').selected, 'home')
  assert.equal(app.page('home').onBack, undefined)
  assert.equal(app.back(), true)
  app.enter()
  assert.equal(app.page('home').plans[0].id, saved.id)
  assert.equal(app.back(), true)
  assert.equal(app.count('WelcomeScreen'), 1)
})

test('plannen op Thuis openen met bestaande gegevens en worden bijgewerkt', () => {
  const app = createApp()
  const draft = { name: 'Avondrust', days: [1, 2], start: '22:00', end: '06:00', apps: ['Instagram'], reminder: true }
  app.enter()
  app.page('home').onNewPlan()
  app.get('NewPlanScreen').onSave(draft)
  const saved = app.page('home').plans[0]
  app.page('home').onEditPlan(saved)
  assert.deepEqual(app.get('NewPlanScreen').initialPlan, saved)
  app.get('NewPlanScreen').onSave({ ...draft, name: 'Ochtendrust', days: [3], start: '21:00', end: '05:00', reminder: false })
  const updated = app.page('home').plans[0]
  assert.equal(updated.name, 'Ochtendrust')
  assert.deepEqual(updated.days, [3])
  assert.equal(updated.createdAt, saved.createdAt)
})

test('de zichtbare gastknop behoudt de accountknoppen en opent de gastroute', () => {
  const calls = []
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    useState: initial => [initial, () => {}],
  }
  const modules = {
    react: { ...react, default: react, __esModule: true },
    'react-native': { View: 'View', Text: 'Text', ScrollView: 'ScrollView', StatusBar: 'StatusBar', Pressable: 'Pressable', Platform: { OS: 'android' }, StyleSheet: { create: value => value }, useWindowDimensions: () => ({ height: 800, width: 390, fontScale: 1 }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 24, bottom: 24 }) },
    '../components/Landscape': { Landscape: 'Landscape' }, '../components/PrimaryButton': { PrimaryButton: 'PrimaryButton' },
  }
  const compiled = ts.transpileModule(readFileSync(new URL('../src/features/auth/screens/WelcomeScreen.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${compiled}\n})`)(name => {
    if (!(name in modules)) throw Error(`Unexpected dependency: ${name}`)
    return modules[name]
  }, module, module.exports)
  const tree = module.exports.WelcomeScreen({ theme: {}, onGuest: () => calls.push('guest'), onRegister: () => calls.push('register'), onLogin: () => calls.push('login') })
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props.children)]
  const all = nodes(tree)
  const guest = all.find(node => node.type === 'Pressable' && node.props.children.some(child => child.props?.children.includes('Doorgaan zonder inloggen')))
  assert.equal(guest.props.accessibilityRole, 'button')
  guest.props.onPress()
  all.find(node => node.type === 'PrimaryButton').props.onPress()
  all.find(node => node.type === 'Pressable' && node.props.onHoverIn).props.onPress()
  assert.deepEqual(calls, ['guest', 'register', 'login'])
})

test('profielvervolgschermen behouden de navigatie en het actieve profielicoon', () => {
  const app = createApp()
  app.enter()
  for (const [route, component] of [['settings', 'SettingsScreen'], ['editProfile', 'EditProfileScreen'], ['feedback', 'FeedbackScreen'], ['about', 'AboutScreen'], ['intro', 'IntroScreen']]) {
    app.tab('profile')
    app.page('profile').onNavigate(route)
    assert.equal(app.get('BottomNavigation').selected, 'profile')
    app.get(component)
    app.tab('notifications')
    assert.equal(app.get('TabPager').selected, 'notifications')
  }
})

test('navigatie blijft beschikbaar bij vragen, het 14-daagse plan en terug naar Routine', () => {
  const app = createApp()
  app.enter()
  app.tab('profile')
  app.page('profile').onNavigate('intro')
  app.get('IntroScreen').onNext()
  assert.equal(app.get('BottomNavigation').selected, 'profile')
  app.get('QuestionsScreen').onComplete([{ questionId: 42, questionOptionId: 101 }])
  assert.equal(app.get('BottomNavigation').selected, 'profile')
  app.get('GuidedPlanScreen').onFinish()
  assert.equal(app.get('BottomNavigation').selected, 'routine')
  assert.equal(app.get('TabPager').selected, 'routine')
})

test('vraag- en antwoordoptie-ID’s blijven bewaard na teruggaan en opnieuw openen via Routine of Profiel', () => {
  const app = createApp()
  const answers = [{ questionId: 42, questionOptionId: 101 }]
  app.enter()
  app.tab('routine')
  app.page('routine').onNext()
  app.page('routine').onAnswersChange(answers)
  app.page('routine').onBack()
  app.page('routine').onNext()
  assert.deepEqual(app.page('routine').answers, answers)
  app.tab('profile')
  app.page('profile').onNavigate('intro')
  app.get('IntroScreen').onNext()
  assert.deepEqual(app.get('QuestionsScreen').answers, answers)
})

test('nieuwe plannen bewaren de herkomst en opgeslagen gegevens bij wisselen via de navigatie', () => {
  const app = createApp()
  app.enter()
  app.page('home').onNewPlan()
  assert.equal(app.get('BottomNavigation').selected, 'home')
  app.get('NewPlanScreen').onSave({ name: 'Avondrust', days: [1], start: '22:00', end: '06:00', apps: [], reminder: true })
  app.tab('profile')
  app.page('profile').onNavigate('settings')
  app.get('SettingsScreen').onNotifications(false)
  app.tab('notifications')
  assert.equal(app.page('notifications').enabled, false)
  app.tab('home')
  assert.equal(app.page('home').plans[0].name, 'Avondrust')
})
