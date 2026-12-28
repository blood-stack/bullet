import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRenderer,projectWake} from '../web/renderer.js'
import {bindControls} from '../web/controls.js'

test('tracer starts at the scaled projectile base, stops at the muzzle and clears with the round',()=>{
  const scene=new Uint32Array(34*4)
  scene[24*4+3]=1
  // Side-on, half-scale round flying right, viewed along -Z at 500 px/metre.
  const instances=[0,0,-.5,0, 0,.5,0,0, -.5,0,0,0, 0,0,-1,1]
  const frame={view:[0,0,0],scene,instances}
  const project=x=>projectWake(frame,[1,0,0,0,1,0,0,0,-1],1000,1000,1,[x,0,-1])
  assert.equal(project(0),null,'round inside the bore')
  const {base,tip,radius,length}=project(-.25)
  assert.deepEqual(base,[455,500])
  assert.deepEqual(tip,[545,500])
  assert.equal(radius,13.5)
  assert.equal(length,80)
  scene[24*4+3]=0
  assert.equal(project(-.25),null)
})

test('WebGL2 batches and a native-resolution HUD', () => {
  assert.equal(typeof createRenderer,'function')
  assert.equal(typeof bindControls,'function')
  const src = readFileSync('web/renderer.js','utf8')
  assert.match(src,/webgl2/)
  assert.match(src,/drawElementsInstanced/)
  assert.match(readFileSync('web/style.css','utf8'),/touch-action:\s*none/)
})
