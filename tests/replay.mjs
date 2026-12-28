import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {owner} from '../web/runtime.js'
import '../scripts/build.mjs'

const game = await owner(readFileSync('web/bullet.wasm'))
const native = JSON.parse(execFileSync('blood',['run','bullet','--release'],{encoding:'utf8'}))
assert.equal(native.ticks,30000)
assert.equal(Number(game.replay()),native.digest)
const frame = (n,input=[]) => {
  game.step(input,n)
  return game.frame(1,16/9,0).view.slice()
}
assert.equal(frame(0)[7],1,'opening shot')
assert.ok(frame(42)[28]>=0,'visible impact')
const ready = frame(78)
assert.deepEqual([...ready.slice(10,12)],[5,5])
assert.equal(ready[7],0,'playable at two seconds')
const shot = frame(1,[0,0,0,0,1])
assert.equal(shot[10],4,'trigger consumes a round')
assert.equal(frame(20)[7],2,'assisted first kill')
assert.equal(frame(1,[0,0,0,0,0,0,0,1])[7],0,'skip')
game.reset()
assert.equal(frame(1,[0,0,0,0,0,0,0,1])[7],0,'skip opening')
console.log(JSON.stringify({...native,wasm:'match',opening:'pass',assistedShot:'pass'}))

const skip = [0,0,0,0,0,0,0,1]
for (let wave=1; wave<=5; wave++) {
  if (wave===1) frame(140,[0,0,0,.6,1]) // One miss, excluded from lethal distance.
  for (let i=0; i<5; i++) {
    const {view:v,actors} = game.frame(1,16/9,0)
    const x = actors[i*5], z = -actors[i*5+1]
    const yaw = Math.atan2(x,z)-Math.atan2(v[3],-v[5])
    const pitch = Math.atan2(-4,Math.hypot(x,z))-Math.atan2(v[4]-9,Math.hypot(v[3],v[5]))
    assert.equal(frame(1,[0,0,yaw,pitch,1])[7],2)
    frame(1,skip)
    if (i<4) frame(wave===1 && i===3 ? 140 : 46)
  }
  assert.equal(frame(60)[7],wave===5 ? 4 : 0,'after wave '+wave)
}
assert.equal(frame(120,[1,0,0,0,1])[7],4)
const totals = game.frame(1,16/9,0).run
assert.deepEqual([...totals.slice(0,3)],[5,26,25])
assert.ok(totals[3]>125 && totals[3]<135)
assert.ok(totals[4]>2500 && totals[4]<2800)
game.reset()
frame(1,skip)
assert.deepEqual([...game.frame(1,16/9,0).run],[1,0,0,0,0])
