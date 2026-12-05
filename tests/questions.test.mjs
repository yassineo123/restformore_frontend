import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'

const questions = [
  { id: 42, text: 'Vraag uit de database', options: [{ id: 101, text: 'Eerste optie' }, { id: 102, text: 'Tweede optie' }] },
  { id: 83, text: 'Een andere vraag', options: [{ id: 307, text: 'A' }, { id: 308, text: 'B' }, { id: 309, text: 'C' }] },
]

function transpile(path) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
}
const serviceSource = transpile('../src/shared/services/questions.ts')
const screenSource = transpile('../src/features/onboarding/screens/QuestionsScreen.tsx')

function service({ apiUrl, fetch: fetchImplementation = fetch } = {}) {
  const module = { exports: {} }
  const require = name => {
    if (name === 'expo-constants') return { __esModule: true, default: { expoConfig: { hostUri: '192.168.1.25:8081' } } }
    if (name === 'react-native') return { Platform: { OS: 'android' } }
    throw new Error(`Unexpected dependency: ${name}`)
  }
  runInThisContext(`(function(require,module,exports,process,__DEV__,fetch){${serviceSource}\n})`, { filename: 'questions.ts' })(
    require, module, module.exports, { env: { EXPO_PUBLIC_API_URL: apiUrl } }, true, fetchImplementation,
  )
  return module.exports
}

test('backendadres volgt de Expo-computer, emulator of expliciete instelling', () => {
  const { resolveApiBaseUrl: resolve } = service()
  const defaults = { development: true, platform: 'android' }
  assert.equal(resolve({ ...defaults, developmentHost: '192.168.1.25:8081' }), 'http://192.168.1.25:5062')
  assert.equal(resolve({ ...defaults, developmentHost: 'localhost:8081' }), 'http://10.0.2.2:5062')
  assert.equal(resolve({ ...defaults }), 'http://10.0.2.2:5062')
  assert.equal(resolve({ ...defaults, platform: 'ios' }), 'http://localhost:5062')
  assert.equal(resolve({ ...defaults, configuredUrl: ' https://api.example.com/base/ ', development: false }), 'https://api.example.com/base')
  assert.throws(() => resolve({ ...defaults, development: false }), /backendadres/)
  assert.throws(() => resolve({ ...defaults, configuredUrl: 'file:///server' }), /basisadres/)
})

test('GET /api/question leest vraagteksten, variabele opties en database-ID’s via HTTP', async () => {
  const requests = []
  const server = createServer((request, response) => {
    requests.push({ method: request.method, url: request.url, accept: request.headers.accept })
    response.writeHead(200, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify(questions))
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const api = service({ apiUrl: `http://127.0.0.1:${server.address().port}/` })
    assert.deepEqual(await api.getQuestions(), questions)
    assert.deepEqual(requests, [{ method: 'GET', url: '/api/question', accept: 'application/json' }])
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  }
})

test('lege lijsten blijven leeg; HTTP-fouten en onbruikbare gegevens worden geweigerd', async () => {
  const from = (body, status = 200) => service({ fetch: async () => new Response(JSON.stringify(body), { status }) }).getQuestions()
  assert.deepEqual(await from([]), [])
  await assert.rejects(from({ error: 'database unavailable' }, 500), /opgehaald/)
  for (const body of [
    null, {}, [{ ...questions[0], options: [] }], [{ ...questions[0], text: ' ' }],
    [{ ...questions[0], options: [{ id: 101 }] }], [questions[0], questions[0]],
    [{ ...questions[0], options: [questions[0].options[0], questions[0].options[0]] }],
  ]) await assert.rejects(from(body), /ongeldige gegevens/)
})

test('aanvragen worden geannuleerd bij verlaten en na tien seconden wachten', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const api = service({ fetch: async (_url, { signal }) => new Promise((_resolve, reject) => {
    if (signal.aborted) reject(new Error('aborted'))
    else signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
  }) })
  const controller = new AbortController()
  const cancelled = assert.rejects(api.getQuestions(controller.signal), /aborted/)
  controller.abort()
  await cancelled
  const timedOut = assert.rejects(api.getQuestions(), /aborted/)
  context.mock.timers.tick(10000)
  await timedOut
})

// Render the real screen's hooks and callbacks, keeping native presentation components as leaves.
function screen(loadQuestions, initialAnswers = []) {
  const state = []
  const effects = new Map()
  const pending = []
  const completed = []
  let hook = 0
  let unmounted = false
  let lateUpdates = 0
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
    useState(initial) {
      const index = hook++
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial
      return [state[index], value => {
        if (unmounted) lateUpdates++
        state[index] = typeof value === 'function' ? value(state[index]) : value
      }]
    },
    useEffect(effect, dependencies) {
      const index = hook++
      const previous = effects.get(index)
      if (!previous || dependencies.some((value, i) => value !== previous.dependencies[i])) {
        pending.push(() => {
          previous?.cleanup?.()
          effects.set(index, { dependencies, cleanup: effect() })
        })
      }
    },
  }
  const modules = {
    react: { ...react, default: react, __esModule: true },
    'react-native': { ActivityIndicator: 'ActivityIndicator', Pressable: 'Pressable', Text: 'Text', View: 'View' },
    'lucide-react-native': { Check: 'Check', Circle: 'Circle' },
    '../../../shared/components/AppUI': { Button: 'Button', Header: 'Header', Notice: 'Notice', Page: 'Page', ui: {} },
    '../../../shared/services/questions': { getQuestions: loadQuestions },
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports){${screenSource}\n})`, { filename: 'QuestionsScreen.tsx' })(name => {
    if (!(name in modules)) throw new Error(`Unexpected dependency: ${name}`)
    return modules[name]
  }, module, module.exports)
  const props = {
    theme: {}, answers: initialAnswers,
    onAnswersChange: answers => { props.answers = answers },
    onBack() {}, onComplete: answers => completed.push(answers),
  }
  const render = () => {
    hook = 0
    const tree = module.exports.QuestionsScreen(props)
    while (pending.length) pending.shift()()
    return tree
  }
  const nodes = node => !node || typeof node !== 'object' ? [] : Array.isArray(node)
    ? node.flatMap(nodes) : [node, ...nodes(node.props.children), ...nodes(node.props.header)]
  const all = type => nodes(render()).filter(node => node.type === type).map(node => node.props)
  const result = {
    all, completed,
    button: title => all('Button').find(button => button.title === title),
    options: () => all('Pressable'),
    progress: () => all('View').find(view => view.accessibilityRole === 'progressbar')?.accessibilityValue,
    answers: () => props.answers,
    settle: () => new Promise(resolve => setImmediate(resolve)),
    unmount: () => { unmounted = true; effects.forEach(effect => effect.cleanup?.()) },
    lateUpdates: () => lateUpdates,
  }
  render()
  return result
}

test('laden toont geen testvragen; stappen en antwoordkeuzes volgen de API', async () => {
  let finish
  const form = screen(() => new Promise(resolve => { finish = resolve }))
  assert.equal(form.all('ActivityIndicator').length, 1)
  assert.equal(form.options().length, 0)
  assert.equal(form.button('Afronden'), undefined)
  finish(questions)
  await form.settle()
  assert.deepEqual(form.progress(), { min: 0, max: 2, now: 1 })
  assert.equal(form.options().length, 2)
  assert.ok(form.all('Text').some(text => text.children.includes(questions[0].text)))
})

test('verplichte keuzes en Vorige bewaren database-ID’s; afronden levert alleen actuele antwoorden', async () => {
  const form = screen(async () => questions, [{ questionId: 999, questionOptionId: 123 }, { questionId: 42, questionOptionId: 999 }])
  await form.settle()
  form.button('Volgende').onPress()
  assert.equal(form.progress().now, 1)
  assert.equal(form.all('Notice').length, 1)
  form.options()[1].onPress()
  assert.deepEqual(form.answers().at(-1), { questionId: 42, questionOptionId: 102 })
  form.button('Volgende').onPress()
  assert.deepEqual(form.progress(), { min: 0, max: 2, now: 2 })
  assert.equal(form.options().length, 3)
  form.button('Vorige').onPress()
  assert.equal(form.options()[1].accessibilityState.checked, true)
  form.button('Volgende').onPress()
  form.button('Afronden').onPress()
  assert.equal(form.completed.length, 0)
  form.options()[2].onPress()
  form.button('Afronden').onPress()
  assert.deepEqual(form.completed, [[{ questionId: 42, questionOptionId: 102 }, { questionId: 83, questionOptionId: 309 }]])
})

test('fouten en lege lijsten kunnen opnieuw laden en worden nooit als afgerond gemarkeerd', async () => {
  let attempts = 0
  const form = screen(async () => {
    attempts++
    if (attempts === 1) throw new Error('offline')
    return attempts === 2 ? [] : [questions[0]]
  })
  await form.settle()
  assert.match(form.all('Notice')[0].children.join(''), /niet worden geladen/)
  form.button('Opnieuw proberen').onPress()
  form.all('Page')
  await form.settle()
  assert.match(form.all('Notice')[0].children.join(''), /geen vragen beschikbaar/)
  assert.equal(form.button('Afronden'), undefined)
  assert.equal(form.completed.length, 0)
  form.button('Opnieuw proberen').onPress()
  form.all('Page')
  await form.settle()
  assert.equal(attempts, 3)
  assert.deepEqual(form.progress(), { min: 0, max: 1, now: 1 })
  form.options()[0].onPress()
  form.button('Afronden').onPress()
  assert.deepEqual(form.completed, [[{ questionId: 42, questionOptionId: 101 }]])
})

test('een laat antwoord na verlaten van het scherm wijzigt geen schermstatus', async () => {
  let signal
  let finish
  const form = screen(value => { signal = value; return new Promise(resolve => { finish = resolve }) })
  form.unmount()
  assert.equal(signal.aborted, true)
  finish(questions)
  await form.settle()
  assert.equal(form.lateUpdates(), 0)
})
