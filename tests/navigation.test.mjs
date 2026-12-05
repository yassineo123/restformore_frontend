import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'

function renderScreen(path, name, initialProps = {}) {
  const states = [], effects = new Map()
  let hook = 0, backHandler
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    useState(initial) {
      const i = hook++
      if (!(i in states)) states[i] = initial
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value }]
    },
    useEffect(effect, dependencies) {
      const i = hook++, previous = effects.get(i)
      if (!previous || dependencies.some((value, j) => value !== previous.dependencies[j])) {
        previous?.cleanup?.()
        effects.set(i, { dependencies, cleanup: effect() })
      }
    },
  }
  const native = {
    Platform: { OS: 'android' }, StyleSheet: { create: value => value },
    View: 'View', Text: 'Text', Pressable: 'Pressable', ScrollView: 'ScrollView', StatusBar: 'StatusBar',
    useWindowDimensions: () => ({ height: 800, width: 390 }),
    BackHandler: { addEventListener(event, callback) { backHandler = callback; return { remove() { backHandler = undefined } } } },
  }
  const modules = {
    react: { ...react, default: react, __esModule: true }, 'react-native': native,
    'react-native-safe-area-context': { SafeAreaProvider: 'SafeAreaProvider', useSafeAreaInsets: () => ({ top: 24, bottom: 24 }) },
    './src/features/auth/screens/WelcomeScreen': { WelcomeScreen: 'WelcomeScreen' },
    './src/features/auth/screens/AuthScreen': { AuthScreen: 'AuthScreen' },
    './src/features/home/screens/HomeScreen': { HomeScreen: 'HomeScreen' },
    './src/shared/theme/colors': { colors: { light: {} } },
    '../components/Landscape': { Landscape: 'Landscape' },
    '../components/PrimaryButton': { PrimaryButton: 'PrimaryButton' },
  }
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: 'navigation-test-module.js' })(key => {
    if (!(key in modules)) throw Error(`Unexpected dependency: ${key}`)
    return modules[key]
  }, module, module.exports)
  const Component = module.exports[name]
  const render = () => { hook = 0; return Component(initialProps) }
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(nodes) : [node, ...nodes(node.props.children)]
  render()
  return {
    all: type => nodes(render()).filter(node => node.type === type).map(node => node.props),
    back: () => backHandler(),
    unmount: () => effects.forEach(effect => effect.cleanup?.()),
  }
}

test('doorgaan zonder inloggen opent home en beide terugknoppen openen welkom', () => {
  const app = renderScreen('../App.tsx', 'default')
  assert.equal(app.back(), false)
  app.all('WelcomeScreen')[0].onGuest()
  assert.equal(app.all('AuthScreen').length, 0)
  app.all('HomeScreen')[0].onBack()
  assert.equal(app.all('WelcomeScreen').length, 1)
  app.all('WelcomeScreen')[0].onGuest()
  assert.equal(app.all('HomeScreen').length, 1)
  assert.equal(app.back(), true)
  assert.equal(app.all('WelcomeScreen').length, 1)
  app.all('WelcomeScreen')[0].onLogin()
  assert.equal(app.all('AuthScreen')[0].mode, 'login')
  app.all('AuthScreen')[0].onSwitch()
  assert.equal(app.all('AuthScreen')[0].mode, 'register')
  app.all('AuthScreen')[0].onBack()
  app.all('WelcomeScreen')[0].onRegister()
  assert.equal(app.all('AuthScreen')[0].mode, 'register')
  app.unmount()
})

test('de zichtbare gastknop gebruikt de gastroute en behoudt de accountknoppen', () => {
  const calls = []
  const screen = renderScreen('../src/features/auth/screens/WelcomeScreen.tsx', 'WelcomeScreen', {
    theme: {}, onGuest: () => calls.push('guest'), onRegister: () => calls.push('register'), onLogin: () => calls.push('login'),
  })
  const guest = screen.all('Pressable').find(button => button.children.some(child => child.props?.children.includes('Doorgaan zonder inloggen')))
  assert.ok(guest)
  assert.equal(guest.accessibilityRole, 'button')
  guest.onPress()
  screen.all('PrimaryButton')[0].onPress()
  screen.all('Pressable').find(button => button.onHoverIn).onPress()
  assert.deepEqual(calls, ['guest', 'register', 'login'])
  screen.unmount()
})
