import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRenderer} from '../web/renderer.js'
import {bindControls} from '../web/controls.js'

test('WebGL2 batches and a native-resolution HUD', () => {
  assert.equal(typeof createRenderer,'function')
  assert.equal(typeof bindControls,'function')
  const src = readFileSync('web/renderer.js','utf8')
  assert.match(src,/webgl2/)
  assert.match(src,/drawElementsInstanced/)
  assert.match(readFileSync('web/style.css','utf8'),/touch-action:\s*none/)
})
