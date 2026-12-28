import assert from 'node:assert/strict'
import test from 'node:test'
import {scheduler,qualityControl,bufferSize} from '../web/runtime.js'

test('frame timing preserves input across high refresh and bounds background catch-up',()=>{
  const tick = scheduler()
  assert.deepEqual(tick(10),{ticks:0,alpha:0,ms:0})
  assert.equal(tick(18).ticks,0)
  assert.equal(tick(27).ticks,1)
  assert.equal(tick(1010).ticks,6)
  for (const hz of [30,60,90,120,144]) {
    const step = scheduler()
    let n = 0
    for(let frame=0; frame<=hz*10; frame++) n += step(1000*frame/hz).ticks
    assert.equal(n,600)
  }
})

test('reduce optional effects before lowering resolution, recover with headroom',()=>{
  const adapt = qualityControl()
  assert.equal(adapt(60),0)
  let level
  for(let i=0;i<60;i++) level=adapt(25)
  assert.equal(level,1)
  assert.deepEqual(bufferSize(1920,1080,1,level),[1920,1080])
  for(let i=0;i<300;i++) level=adapt(25)
  assert.equal(level,4)
  assert.ok(bufferSize(390,844,3,level)[0]<780)
  for(let i=0;i<2000;i++) level=adapt(16.67)
  assert.equal(level,0)
})
