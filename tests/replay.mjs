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
