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
function createApp(options = {}) {
  const state = []
  const effects = new Map()
  const nativeSplash = { prevented: 0, hidden: 0 }
  let savedPlans = [], planSequence = 0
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
      Linking: { getInitialURL: options.getInitialURL ?? (async () => null), addEventListener() { return { remove() {} } } },
    },
    'expo-splash-screen': {
      preventAutoHideAsync: async () => { nativeSplash.prevented++ },
      hideAsync: async () => { nativeSplash.hidden++ },
    },
    'react-native-safe-area-context': { SafeAreaProvider: 'SafeAreaProvider' },
    './src/shared/components/AppUI': { BottomNavigation: 'BottomNavigation' },
    './src/shared/components/TabPager': { TabPager: 'TabPager' },
    './src/shared/hooks/useMotionEnabled': { useMotionEnabled: () => false },
    './src/shared/theme/colors': { colors: { light: theme } },
    './src/shared/theme/useAppTheme': { useAppTheme: () => theme },
    './src/shared/models/app': { tabOrder },
    './src/shared/services/deviceApps': { deviceApps: null },
    './src/features/auth/services/auth': {
      getCurrentSession: options.getCurrentSession ?? (async () => null),
      authenticate: async () => ({ ok: true, authenticated: true, session: { user: { email: 'test@example.com' } } }),
      exchangeAuthCode: options.exchangeAuthCode ?? (async () => false),
      signOut: async () => {},
    },
    './src/features/plans/services/plans': {
      getPlans: options.getPlans ?? (async () => savedPlans),
      createPlan: async draft => {
        const plan = { ...draft, id: `plan-${++planSequence}`, createdAt: Date.now() }
        savedPlans = [...savedPlans, plan]
        return plan
      },
      updatePlan: async (id, draft) => {
        const plan = { ...savedPlans.find(plan => plan.id === id), ...draft }
        savedPlans = savedPlans.map(current => current.id === id ? plan : current)
        return plan
      },
      deletePlan: async id => { savedPlans = savedPlans.filter(plan => plan.id !== id) },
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
  const settle = async () => {
    render()
    await new Promise(resolve => setImmediate(resolve))
    render()
    await new Promise(resolve => setImmediate(resolve))
    render()
  }
  return {
    get, settle, nativeSplash,
    count: type => nodes(render()).filter(node => node.type === type).length,
    enter: async () => {
      await settle()
      get('WelcomeScreen').onLogin()
      await get('AuthScreen').onAuthenticate({ mode: 'login', email: 'test@example.com', password: 'wachtwoord' })
      await settle()
    },
    layout: () => nodes(render()).find(node => node.props.onLayout)?.props.onLayout(),
    tab: tab => get('BottomNavigation').onSelect(tab),
    page: tab => get('TabPager').pages[tab].props,
    back: () => { render(); return backHandler() },
  }
}

test('opstarten blijft op het splashscreen tot sessieherstel klaar is en blokkeert terugnavigatie', async () => {
  let finishSession
  const app = createApp({ getCurrentSession: () => new Promise(resolve => { finishSession = resolve }) })
  assert.equal(app.count('SplashScreen'), 1)
  assert.equal(app.count('WelcomeScreen'), 0)
  assert.equal(app.count('BottomNavigation'), 0)
  assert.equal(app.back(), true)
  assert.equal(app.count('SplashScreen'), 1)
  assert.equal(app.nativeSplash.prevented, 1)
  assert.equal(app.nativeSplash.hidden, 0)
  app.layout()
  assert.equal(app.nativeSplash.hidden, 1)
  await app.settle()
  finishSession(null)
  await app.settle()
  assert.equal(app.count('SplashScreen'), 0)
  assert.equal(app.count('WelcomeScreen'), 1)
  assert.equal(typeof app.get('WelcomeScreen').onGuest, 'function')
  assert.equal(app.back(), false)
  app.get('WelcomeScreen').onGuest()
  assert.equal(app.get('BottomNavigation').selected, 'home')
  assert.equal(app.count('AuthScreen'), 0)
})

test('een herstelde sessie wacht op de plannen en opent Thuis zonder eerst Welkom te tonen', async () => {
  let finishPlans
  const plans = [{ id: 'existing', name: 'Avondrust', days: [1], start: '22:00', end: '06:00', apps: [], reminder: false, createdAt: 123 }]
  const app = createApp({
    getCurrentSession: async () => ({ user: { email: 'test@example.com' } }),
    getPlans: () => new Promise(resolve => { finishPlans = resolve }),
  })
  await app.settle()
  assert.equal(app.count('SplashScreen'), 1)
  assert.equal(app.count('WelcomeScreen'), 0)
  assert.equal(app.count('BottomNavigation'), 0)
  finishPlans(plans)
  await app.settle()
  assert.equal(app.count('SplashScreen'), 0)
  assert.equal(app.count('WelcomeScreen'), 0)
  assert.equal(app.get('BottomNavigation').selected, 'home')
  assert.deepEqual(app.page('home').plans, plans)
})

test('een fout bij sessieherstel verlaat het splashscreen en maakt aanmelden mogelijk', async () => {
  const app = createApp({ getCurrentSession: async () => { throw new Error('Backend onbereikbaar') } })
  await app.settle()
  assert.equal(app.count('SplashScreen'), 0)
  app.get('WelcomeScreen').onLogin()
  assert.equal(app.get('AuthScreen').mode, 'login')
})

test('een fout bij plannen laden houdt het splashscreen niet vast en toont een melding op Thuis', async () => {
  const app = createApp({
    getCurrentSession: async () => ({ user: { email: 'test@example.com' } }),
    getPlans: async () => { throw new Error('Backend onbereikbaar') },
  })
  await app.settle()
  assert.equal(app.count('SplashScreen'), 0)
  assert.equal(app.page('home').message, 'De plannen konden niet worden geladen.')
})

test('een bevestigingslink bij opstarten wordt verwerkt voordat de sessie wordt hersteld', async () => {
  const calls = []
  let finishConfirmation
  const url = 'restformore://auth/callback?code=confirmation-code'
  const app = createApp({
    getInitialURL: async () => url,
    exchangeAuthCode: received => {
      calls.push(['confirm', received])
      return new Promise(resolve => { finishConfirmation = resolve })
    },
    getCurrentSession: async () => {
      calls.push(['session'])
      return { user: { email: 'test@example.com' } }
    },
  })
  await app.settle()
  assert.equal(app.count('SplashScreen'), 1)
  assert.equal(app.count('WelcomeScreen'), 0)
  assert.deepEqual(calls, [['confirm', url]])
  finishConfirmation(true)
  await app.settle()
  assert.deepEqual(calls, [['confirm', url], ['session']])
  assert.equal(app.get('BottomNavigation').selected, 'home')
})

test('hoofdnavigatie ontbreekt bij welkom en aanmelden en verschijnt eenmaal op ieder hoofdtabblad', async () => {
  const app = createApp()
  await app.settle()
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('WelcomeScreen').onLogin()
  assert.equal(app.get('AuthScreen').mode, 'login')
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('AuthScreen').onSwitch()
  assert.equal(app.get('AuthScreen').mode, 'register')
  assert.equal(app.count('BottomNavigation'), 0)
  app.get('AuthScreen').onBack()
  await app.enter()
  for (const tab of tabOrder) {
    app.tab(tab)
    assert.equal(app.get('BottomNavigation').selected, tab)
    assert.equal(app.get('TabPager').selected, tab)
  }
})

test('aanmelden en terugnavigatie behouden opgeslagen plannen in de tabnavigatie', async () => {
  const app = createApp()
  await app.settle()
  assert.equal(app.back(), false)
  await app.enter()
  app.page('home').onNewPlan()
  app.get('NewPlanScreen').onSave({ name: 'Avondrust', days: [1], start: '22:00', end: '06:00', apps: [], reminder: false })
  await app.settle()
  const saved = app.page('home').plans[0]
  app.tab('profile')
  app.page('profile').onNavigate('settings')
  assert.equal(app.back(), true)
  assert.equal(app.get('TabPager').selected, 'profile')
  assert.equal(app.back(), true)
  assert.equal(app.get('TabPager').selected, 'home')
  assert.equal(app.page('home').onBack, undefined)
  assert.equal(app.back(), true)
  await app.enter()
  assert.equal(app.page('home').plans[0].id, saved.id)
  assert.equal(app.back(), true)
  assert.equal(app.count('WelcomeScreen'), 1)
})

test('plannen op Thuis openen met bestaande gegevens en worden bijgewerkt', async () => {
  const app = createApp()
  const draft = { name: 'Avondrust', days: [1, 2], start: '22:00', end: '06:00', apps: ['Instagram'], reminder: true }
  await app.enter()
  app.page('home').onNewPlan()
  app.get('NewPlanScreen').onSave(draft)
  await app.settle()
  const saved = app.page('home').plans[0]
  app.page('home').onEditPlan(saved)
  assert.deepEqual(app.get('NewPlanScreen').initialPlan, saved)
  app.get('NewPlanScreen').onSave({ ...draft, name: 'Ochtendrust', days: [3], start: '21:00', end: '05:00', reminder: false })
  await app.settle()
  const updated = app.page('home').plans[0]
  assert.equal(updated.name, 'Ochtendrust')
  assert.deepEqual(updated.days, [3])
  assert.equal(updated.createdAt, saved.createdAt)
})

test('welkom biedt registreren, inloggen en doorgaan zonder inloggen aan', () => {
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
  const tree = module.exports.WelcomeScreen({ theme: {}, onRegister: () => calls.push('register'), onLogin: () => calls.push('login'), onGuest: () => calls.push('guest') })
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props.children)]
  const all = nodes(tree)
  assert.equal(all.some(node => node.type === 'Text' && node.props.children.includes('Doorgaan zonder inloggen')), true)
  assert.equal(all.filter(node => node.type === 'Pressable').length, 2)
  all.find(node => node.type === 'PrimaryButton').props.onPress()
  all.find(node => node.type === 'Pressable' && node.props.onHoverIn).props.onPress()
  all.find(node => node.type === 'Pressable' && node.props.accessibilityHint === 'Open het hoofdscherm zonder account').props.onPress()
  assert.deepEqual(calls, ['register', 'login', 'guest'])
})

test('profielvervolgschermen behouden de navigatie en het actieve profielicoon', async () => {
  const app = createApp()
  await app.enter()
  for (const [route, component] of [['settings', 'SettingsScreen'], ['editProfile', 'EditProfileScreen'], ['feedback', 'FeedbackScreen'], ['about', 'AboutScreen'], ['intro', 'IntroScreen']]) {
    app.tab('profile')
    app.page('profile').onNavigate(route)
    assert.equal(app.get('BottomNavigation').selected, 'profile')
    app.get(component)
    app.tab('notifications')
    assert.equal(app.get('TabPager').selected, 'notifications')
  }
})

test('navigatie blijft beschikbaar bij vragen, het 14-daagse plan en terug naar Routine', async () => {
  const app = createApp()
  await app.enter()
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

test('vraag- en antwoordoptie-ID’s blijven bewaard na teruggaan en opnieuw openen via Routine of Profiel', async () => {
  const app = createApp()
  const answers = [{ questionId: 42, questionOptionId: 101 }]
  await app.enter()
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

test('nieuwe plannen bewaren de herkomst en opgeslagen gegevens bij wisselen via de navigatie', async () => {
  const app = createApp()
  await app.enter()
  app.page('home').onNewPlan()
  assert.equal(app.get('BottomNavigation').selected, 'home')
  app.get('NewPlanScreen').onSave({ name: 'Avondrust', days: [1], start: '22:00', end: '06:00', apps: [], reminder: true })
  await app.settle()
  app.tab('profile')
  app.page('profile').onNavigate('settings')
  app.get('SettingsScreen').onNotifications(false)
  app.tab('notifications')
  assert.equal(app.page('notifications').enabled, false)
  app.tab('home')
  assert.equal(app.page('home').plans[0].name, 'Avondrust')
})
