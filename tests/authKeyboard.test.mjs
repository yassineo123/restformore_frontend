import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'

const source = ts.transpileModule(readFileSync(new URL('../src/features/auth/hooks/useFocusedFieldScroll.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText

function controller({ viewportTop = 0, viewportHeight = 700 } = {}) {
  const frames = new Map()
  const listeners = new Map()
  const cleanups = []
  const calls = []
  let frameId = 0
  let keyboard
  let activeField
  let pendingMeasurement
  let defer = false
  const subscribe = (name, callback) => {
    listeners.set(name, callback)
    return { remove: () => listeners.delete(name) }
  }
  const modules = {
    react: { useRef: current => ({ current }), useCallback: callback => callback, useEffect: effect => cleanups.push(effect()) },
    'react-native': {
      Keyboard: { metrics: () => keyboard, addListener: subscribe },
      AccessibilityInfo: { isReduceMotionEnabled: async () => false, addEventListener: subscribe },
    },
  }
  const module = { exports: {} }
  runInThisContext(`(function(require,module,exports,requestAnimationFrame,cancelAnimationFrame){${source}\n})`, { filename: 'useFocusedFieldScroll.ts' })(
    name => modules[name], module, module.exports,
    callback => { frames.set(++frameId, callback); return frameId }, id => frames.delete(id),
  )
  const hook = module.exports.useFocusedFieldScroll()
  hook.contentRef.current = {}
  hook.scrollRef.current = {
    measureInWindow: callback => callback(0, viewportTop, 390, viewportHeight),
    scrollTo: value => {
      calls.push(value)
      hook.onScroll({ nativeEvent: { contentOffset: { y: value.y } } })
    },
  }
  const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback()) }
  return {
    hook, calls, flush,
    focus(top, height = 56) {
      const field = {
        isFocused: () => activeField === field,
        measureLayout: (_content, callback) => {
          const measure = () => callback(0, top, 300, height)
          if (defer) pendingMeasurement = measure
          else measure()
        },
      }
      activeField = field
      hook.onFocus(field)
      flush()
    },
    keyboard(screenY, event = 'keyboardDidShow') {
      keyboard = { screenY }
      listeners.get(event)({ endCoordinates: keyboard })
      flush()
    },
    resize(height) { viewportHeight = height; hook.onLayout(); flush() },
    offset(y) { hook.onScroll({ nativeEvent: { contentOffset: { y } } }) },
    reducedMotion: value => listeners.get('reduceMotionChanged')(value),
    defer: () => { defer = true },
    finishMeasurement: () => pendingMeasurement?.(),
    unmount: () => cleanups.forEach(cleanup => cleanup()),
    subscriptions: () => listeners.size,
  }
}

test('het afgedekte veld komt met marge boven het toetsenbord, ook onder een bovenste inset', () => {
  const form = controller({ viewportTop: 64 })
  form.focus(600)
  assert.equal(form.calls.length, 0)
  form.keyboard(500)
  assert.deepEqual(form.calls, [{ y: 236, animated: true }])
  assert.equal(64 + 600 + 56 - form.calls[0].y, 500 - 16)
})

test('een verkleind Android-venster en veldwissels worden met de actuele zichtbare hoogte berekend', () => {
  const form = controller()
  form.focus(550)
  form.resize(400)
  assert.deepEqual(form.calls, [{ y: 222, animated: true }])
  form.focus(650)
  assert.deepEqual(form.calls.at(-1), { y: 322, animated: true })
  form.focus(20)
  assert.deepEqual(form.calls.at(-1), { y: 4, animated: true })
})

test('zichtbare velden blijven staan en een groter toetsenbord controleert het veld opnieuw', () => {
  const form = controller()
  form.focus(250)
  form.keyboard(500)
  assert.equal(form.calls.length, 0)
  form.keyboard(300, 'keyboardWillChangeFrame')
  assert.deepEqual(form.calls, [{ y: 22, animated: true }])
  form.hook.onContentSizeChange()
  form.flush()
  assert.equal(form.calls.length, 1)
})

test('minder beweging schakelt de scrollanimatie uit', async () => {
  const form = controller()
  await Promise.resolve()
  form.reducedMotion(true)
  form.focus(600)
  form.keyboard(400)
  assert.deepEqual(form.calls, [{ y: 272, animated: false }])
})

test('metingen van een eerder veld of verlaten scherm worden genegeerd', () => {
  const form = controller({ viewportHeight: 400 })
  form.defer()
  form.focus(650)
  const stale = form.finishMeasurement
  form.hook.onFocus(null)
  stale()
  assert.equal(form.calls.length, 0)
  form.focus(600)
  form.unmount()
  form.finishMeasurement()
  assert.equal(form.calls.length, 0)
  assert.equal(form.subscriptions(), 0)
})
