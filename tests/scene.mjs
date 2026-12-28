import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {owner} from '../web/runtime.js'

test('scene contains valid creature, weapon, projectile and district geometry',async () => {
  const game = await owner(readFileSync('web/bullet.wasm'))
  const {vertices,indices,scene,instances} = game.frame(1,16/9,0)
  assert.ok(vertices.length <= 300000*36 && indices.length<=900000)
  for (const i of indices) assert.ok(i < vertices.length/36)
  assert.ok(instances.every(Number.isFinite))
  for (const [from,to] of [[0,7],[8,23],[24,24],[25,27],[28,31]]) {
    assert.ok(scene.some((n,i)=>i%4===1 && i>=from*4 && i<=(to*4+1) && n>0), 'mesh in groups '+from+'…'+to)
  }
})
