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

test('Auto scales dynamically, fixed modes persist a distinct budget up to native 4K',()=>{
  const auto = qualityControl()
  for(let i=0;i<160;i++) auto(32)
  assert.equal(auto(32,'epic'),0)
  for(const [mode,level] of [['high',1],['medium',2],['low',4],['epic',0]]) {
    for(const dt of [9,48]) for(let i=0;i<500;i++) assert.equal(auto(dt,mode),level)
  }
  assert.deepEqual(bufferSize(3840,2160,1,0),[3840,2160])
  const widths=[0,1,2,4].map(q=>bufferSize(3840,2160,1,q)[0])
  assert.ok(widths.every((n,i)=>!i||n<widths[i-1]))
  for(let i=0;i<300;i++) auto(31,'auto')
  assert.equal(auto(31,'unknown'),4)
})

test('the first delayed animation callback starts at draw time after GPU setup',()=>{
  const tick=scheduler(2479)
  assert.equal(tick(1256).ticks,0)
  assert.equal(tick(2495.7).ticks,1)
})

test('Auto copes with persistent slow GPU frames while ignoring a single long stall',()=>{
  const auto=qualityControl()
  assert.equal(auto(700),0)
  for(let i=0;i<64;i++) auto(380)
  assert.equal(auto(380),4)
})

test('Auto restores desktop detail even with an occasional missed refresh',()=>{
  const auto=qualityControl()
  for(let i=0;i<300;i++) auto(27)
  assert.equal(auto(27),4)
  for(let i=0;i<3200;i++) auto(i%18===0 ? 33.33 : 16.67)
  assert.equal(auto(16.67),0)
})
