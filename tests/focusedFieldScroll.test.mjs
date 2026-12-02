import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import ts from 'typescript'

const source = ts.transpileModule(readFileSync(new URL('../src/shared/hooks/useFocusedFieldScroll.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText

function controller({ enabled = true, viewportTop = 0 } = {}) {
  let keyboard
  let focused
  let pendingMeasurement
  let deferMeasurement = false
  const calls = []
  const module = { exports: {} }
  const native = {
    Keyboard: { metrics: () => keyboard },
    TextInput: { State: { currentlyFocusedInput: () => focused } },
  }
  const require = name => {
    if (name === 'react') return { useRef: current => ({ current }) }
    if (name === 'react-native') return native
    throw new Error(`Unexpected dependency: ${name}`)
  }
  runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: 'useFocusedFieldScroll.ts' })(require, module, module.exports)
  const hook = module.exports.useFocusedFieldScroll(enabled)
  hook.scrollRef.current = {
    getInnerViewRef: () => ({}),
    measureInWindow: callback => callback(0, viewportTop, 375, 700),
    scrollTo: value => calls.push(value),
  }
  return {
    hook, calls,
    layout: height => hook.onLayout({ nativeEvent: { layout: { height } } }),
    offset: y => hook.onScroll({ nativeEvent: { contentOffset: { y } } }),
    keyboard: screenY => { keyboard = { screenY, height: 300 } },
    focus(top, height = 56) {
      focused = { measureLayout: (_content, callback) => {
        const measure = () => callback(0, top, 300, height)
        if (deferMeasurement) pendingMeasurement = measure
        else measure()
      } }
    },
    defer: () => { deferMeasurement = true },
    finishMeasurement: () => pendingMeasurement?.(),
  }
}

test('het actieve veld komt boven een toetsenbord dat de iOS-scrollweergave overlapt', () => {
  const form = controller({ viewportTop: 64 })
  form.layout(700)
  form.focus(600)
  form.keyboard(512)
  form.hook.onKeyboardDidShow()
  assert.deepEqual(form.calls, [{ y: 220, animated: false }])
  assert.equal(600 + 56 - form.calls[0].y, 512 - 64 - 12)
})

test('een kleiner Android-venster en Volgende houden het nieuwe veld zichtbaar', () => {
  const form = controller()
  form.layout(700)
  form.focus(550)
  form.layout(400)
  assert.deepEqual(form.calls, [{ y: 218, animated: false }])
  form.offset(218)
  form.focus(650)
  form.hook.onFocus()
  assert.deepEqual(form.calls.at(-1), { y: 318, animated: true })
  form.offset(318)
  form.focus(200)
  form.hook.onFocus()
  assert.deepEqual(form.calls.at(-1), { y: 188, animated: true })
})

test('een reeds zichtbaar veld veroorzaakt geen onnodige verplaatsing', () => {
  const form = controller()
  form.layout(400)
  form.focus(200)
  form.hook.onFocus()
  form.hook.onContentSizeChange()
  assert.deepEqual(form.calls, [])
})

test('een nieuwe melding onder de velden mag het actieve veld niet verbergen', () => {
  const form = controller()
  form.layout(400)
  form.focus(430)
  form.hook.onContentSizeChange()
  assert.deepEqual(form.calls, [{ y: 98, animated: false }])
})

test('verouderde metingen en formulieren zonder automatische scroll worden genegeerd', () => {
  const form = controller()
  form.layout(400)
  form.focus(650)
  form.defer()
  form.hook.onFocus()
  form.focus(200)
  form.finishMeasurement()
  assert.deepEqual(form.calls, [])

  const disabled = controller({ enabled: false })
  disabled.layout(400)
  disabled.focus(650)
  disabled.hook.onFocus()
  disabled.hook.onKeyboardDidShow()
  assert.deepEqual(disabled.calls, [])
})
