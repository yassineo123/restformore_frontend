import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'

function compile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
}
const sources = {
  screen: compile('../src/features/auth/screens/AuthScreen.tsx'),
  feedback: compile('../src/features/auth/components/AuthFeedback.tsx'),
  error: compile('../src/features/auth/components/FieldError.tsx'),
  button: compile('../src/features/auth/components/PrimaryButton.tsx'),
}

function form(options = {}, device = { height: 800, width: 390, top: 24, bottom: 24 }) {
  const states = []
  const refs = []
  const effects = new Map()
  const instances = new Map()
  const focuses = []
  const scrolls = []
  let hook = 0
  let unmounted = false
  let lateUpdates = 0
  const react = {
    Fragment: 'Fragment',
    createElement(type, props, ...children) {
      if (type === 'TextInput' && props.ref) {
        const label = props.accessibilityLabel
        if (!instances.has(label)) instances.set(label, { focus: () => { focuses.push(label); instances.get(label).props.onFocus() } })
        instances.get(label).props = props
        props.ref.current = instances.get(label)
      }
      return { type, props: { ...props, children: children.flat() } }
    },
    useState(initial) {
      const index = hook++
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial
      return [states[index], value => {
        if (unmounted) lateUpdates++
        states[index] = typeof value === 'function' ? value(states[index]) : value
      }]
    },
    useRef(initial) {
      const index = hook++
      return refs[index] ??= { current: initial }
    },
    useEffect(effect, dependencies) {
      const index = hook++
      if (!effects.has(index)) effects.set(index, { dependencies, cleanup: effect() })
    },
  }
  const modules = {
    react: { ...react, default: react, __esModule: true },
    'react-native': {
      KeyboardAvoidingView: 'KeyboardAvoidingView', Pressable: 'Pressable', ScrollView: 'ScrollView', StatusBar: 'StatusBar',
      Text: 'Text', TextInput: 'TextInput', View: 'View', StyleSheet: { create: value => value },
      Dimensions: { get: () => ({ height: device.height, width: device.width }) }, Platform: { OS: 'android' }, Keyboard: { dismiss() {} },
    },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: device.top, bottom: device.bottom }) },
    'react-native-svg': { __esModule: true, default: 'Svg', Circle: 'Circle', Path: 'Path' },
    '../components/Landscape': { Landscape: 'Landscape' },
    '../hooks/useFocusedFieldScroll': { useFocusedFieldScroll: () => ({
      scrollRef: { current: { scrollTo: value => scrolls.push(value) } }, contentRef: { current: null },
      onFocus: field => focuses.push(field), onScroll() {}, onLayout() {}, onContentSizeChange() {},
    }) },
  }
  const load = source => {
    const module = { exports: {} }
    runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: 'auth-test-module.js' })(name => {
      if (!(name in modules)) throw new Error(`Unexpected dependency: ${name}`)
      return modules[name]
    }, module, module.exports)
    return module.exports
  }
  modules['../components/PrimaryButton'] = load(sources.button)
  modules['../components/AuthFeedback'] = load(sources.feedback)
  modules['../components/FieldError'] = load(sources.error)
  const { AuthScreen } = load(sources.screen)
  const props = { mode: 'login', theme: { error: '#A52C2C', ink: '#51331D', border: '#AD8668' }, onBack() {}, onSwitch() {}, ...options }
  const render = () => { hook = 0; return AuthScreen(props) }
  const nodes = node => {
    if (!node || typeof node !== 'object') return []
    if (Array.isArray(node)) return node.flatMap(nodes)
    return [node, ...(typeof node.type === 'function' ? nodes(node.type(node.props)) : nodes(node.props.children))]
  }
  const all = type => nodes(render()).filter(node => node.type === type || node.type.name === type).map(node => node.props)
  return {
    all, focuses, scrolls,
    input: label => all('TextInput').find(input => input.accessibilityLabel === label),
    button: () => all('PrimaryButton')[0],
    feedback: () => all('AuthFeedback')[0],
    errors: () => all('FieldError'),
    fill(email = 'test@example.com', password = 'wachtwoord') {
      this.input('E-mailadres').onChangeText(email)
      this.input('Wachtwoord').onChangeText(password)
      if (props.mode === 'register') this.input('Herhaal wachtwoord').onChangeText(password)
    },
    settle: () => new Promise(resolve => setImmediate(resolve)),
    unmount: () => { unmounted = true; effects.forEach(effect => effect.cleanup?.()) },
    lateUpdates: () => lateUpdates,
  }
}

test('veldruimte blijft gelijk terwijl de algemene foutbox verschijnt en verdwijnt', () => {
  const screen = form({ mode: 'register' })
  const reservations = screen.errors().map(error => error.reserveText)
  const inputStyles = screen.all('TextInput').map(input => input.style)
  assert.equal(screen.feedback().message, null)
  assert.equal(screen.all('Text').some(text => text.accessibilityRole === 'alert'), false)
  assert.equal(screen.errors().length, 3)
  screen.button().onPress()
  assert.equal(screen.feedback().message.kind, 'error')
  assert.ok(screen.all('Text').some(text => text.children.includes('Controleer de gemarkeerde velden.')))
  assert.ok(screen.errors().every(error => error.message))
  assert.deepEqual(screen.errors().map(error => error.reserveText), reservations)
  assert.deepEqual(screen.all('TextInput').map(input => input.style), inputStyles)
  screen.input('E-mailadres').onFocus()
  assert.equal(screen.errors()[0].message, undefined)
  assert.ok(screen.errors()[1].message)
  screen.input('E-mailadres').onChangeText('test@example.com')
  assert.equal(screen.feedback().message, null)
  assert.equal(screen.all('Text').some(text => text.children.includes('Controleer de gemarkeerde velden.')), false)
  assert.deepEqual(screen.errors().map(error => error.reserveText), reservations)
})

test('Volgende houdt het toetsenbord open en focust het volgende veld', () => {
  const screen = form({ mode: 'register' })
  assert.equal(screen.input('E-mailadres').submitBehavior, 'submit')
  screen.input('E-mailadres').onSubmitEditing()
  assert.ok(screen.focuses.includes('Wachtwoord'))
  assert.equal(screen.input('Wachtwoord').submitBehavior, 'submit')
  screen.input('Wachtwoord').onSubmitEditing()
  assert.ok(screen.focuses.includes('Herhaal wachtwoord'))
})

test('ongeldige registratie verstuurt niets; lengte en herhaling worden opnieuw gecontroleerd', async () => {
  const calls = []
  const screen = form({ mode: 'register', onAuthenticate: async value => { calls.push(value); return { ok: false } } })
  screen.fill('test@example.com', 'kort')
  screen.button().onPress()
  assert.match(screen.errors()[1].message, /minimaal 8/)
  assert.equal(calls.length, 0)
  screen.fill()
  screen.input('Herhaal wachtwoord').onChangeText('anders')
  screen.button().onPress()
  assert.match(screen.errors()[2].message, /niet overeen/)
  assert.equal(calls.length, 0)
  screen.input('Herhaal wachtwoord').onChangeText('wachtwoord')
  screen.button().onPress()
  await screen.settle()
  assert.equal(calls.length, 1)
  assert.match(screen.feedback().message.text, /Registreren is niet gelukt/)
})

test('een afgewezen aanmelding toont een sluitbare foutbox zonder extra veldmeldingen', async () => {
  const calls = []
  const screen = form({ onAuthenticate: async value => { calls.push(value); return { ok: false } } })
  screen.fill(' test@example.com ', ' wachtwoord ')
  screen.button().onPress()
  await screen.settle()
  assert.deepEqual(calls, [{ mode: 'login', email: 'test@example.com', password: ' wachtwoord ' }])
  assert.equal(screen.feedback().message.text, 'E-mailadres of wachtwoord is onjuist.')
  assert.equal(screen.feedback().message.kind, 'error')
  assert.ok(screen.errors().every(error => error.message === undefined))
  screen.all('Pressable').find(button => button.accessibilityLabel === 'Melding sluiten').onPress()
  assert.equal(screen.feedback().message, null)
  assert.equal(screen.errors().length, 2)
})

test('zonder accountdienst wordt geen accountcontrole gesimuleerd; verbindingsfouten zijn algemeen', async () => {
  const unavailable = form()
  unavailable.fill()
  unavailable.button().onPress()
  assert.equal(unavailable.feedback().message.kind, 'info')
  assert.match(unavailable.feedback().message.text, /geen accountdienst/)
  const failed = form({ onAuthenticate: async () => { throw new Error('private server detail') } })
  failed.fill()
  failed.button().onPress()
  await failed.settle()
  assert.equal(failed.feedback().message.kind, 'error')
  assert.match(failed.feedback().message.text, /Verbinding maken/)
  assert.doesNotMatch(failed.feedback().message.text, /private server detail/)
})

test('een lopende aanvraag blokkeert dubbel verzenden en late resultaten wijzigen geen verlaten scherm', async () => {
  let finish
  let calls = 0
  const screen = form({ onAuthenticate: () => { calls++; return new Promise(resolve => { finish = resolve }) } })
  screen.fill()
  screen.button().onPress()
  screen.input('Wachtwoord').onSubmitEditing()
  assert.equal(calls, 1)
  assert.equal(screen.button().disabled, true)
  assert.equal(screen.input('E-mailadres').editable, false)
  screen.unmount()
  finish({ ok: false })
  await screen.settle()
  assert.equal(screen.lateUpdates(), 0)
})
