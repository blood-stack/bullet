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

test('Blood imports both undead, the scoped rifle, ruins and terrain with bounded LODs',async()=>{
  const data=readFileSync('web/ruins.bin')
  const game=await owner(readFileSync('web/bullet.wasm'),data)
  game.step([0,0,0,0,0,0,0,1],1)
  const frame=game.frame(1,16/9,0)
  const {vertices,scene,indices}=frame
  assert.equal(frame.actors.length,5*5)
  const faces=g=>scene[g*4+1]/3
  for(const [g,mat] of [[1,17],[2,18],[3,19],[5,20],[6,21],[8,15],[9,16],[16,15],[17,16],[28,22],[29,22]]) {
    assert.ok(faces(g)>=60 && faces(g)<15000,'budget '+g)
    assert.equal(vertices[indices[scene[g*4]]*36+35],mat,'imported material '+g)
    for(const index of indices.subarray(scene[g*4],scene[g*4]+faces(g)*3)) assert.ok(index<vertices.length/36)
  }
  assert.ok(faces(8)>faces(16)*2 && faces(9)>faces(17)*2)
  assert.equal(scene[8*4+3]+scene[9*4+3],5)
  assert.ok(frame.instances.every(Number.isFinite))
  const low=game.frame(1,16/9,4)
  assert.equal(low.scene[16*4+3]+low.scene[17*4+3],5)
  assert.ok(low.instances.length<frame.instances.length)
  await assert.rejects(owner(readFileSync('web/bullet.wasm'),data.subarray(0,500)),/mesh|asset|scene/i)
})

test('undead stride reaches the GPU and a lethal head impact stays with the moving victim',async()=>{
  const game=await owner(readFileSync('web/bullet.wasm'),readFileSync('web/ruins.bin'))
  game.step([],44)
  const initial=game.frame(1,16/9,0)
  const z=initial.instances[initial.scene[27*4+2]*16+14]
  const first=initial.instances[initial.scene[8*4+2]*16+3]
  game.step([],18)
  const hit=game.frame(1,16/9,0)
  assert.ok(hit.instances[hit.scene[27*4+2]*16+14]<z-.03,'wound follows head recoil')
  game.step([],70)
  const walking=game.frame(1,16/9,0)
  assert.notEqual(walking.instances[walking.scene[8*4+2]*16+3],first)
})

test('the valley has real relief, distant trees and sparse ground cover',async()=>{
  const game=await owner(readFileSync('web/bullet.wasm'),readFileSync('web/ruins.bin'))
  game.step([0,0,0,0,0,0,0,1],1)
  const {scene,vertices}=game.frame(1,16/9,0)
  assert.ok(scene[1]>60000,'terrain triangles')
  assert.ok(scene[10*4+3]>60 && scene[11*4+3]>30,'instanced vegetation')
  const data=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength)
  let peaks=0
  for(let i=0;i<vertices.length;i+=36) {
    if (vertices[i+35]===25 && data.getFloat32(i+4,true)>36) peaks++
  }
  assert.ok(peaks>250)
})

test('cliffs frame the eclipse and the firing lane has broken masonry at both cover positions',async()=>{
  const game=await owner(readFileSync('web/bullet.wasm'),readFileSync('web/ruins.bin'))
  game.step([0,0,0,0,0,0,0,1],1)
  const {scene,vertices}=game.frame(1,16/9,0)
  const data=new DataView(vertices.buffer,vertices.byteOffset,vertices.byteLength)
  for(let i=0;i<vertices.length;i+=36) {
    if(vertices[i+35]!==25) continue
    const x=data.getFloat32(i,true), y=data.getFloat32(i+4,true), z=data.getFloat32(i+8,true)
    if (Math.abs(x-.012*z)<-z*.036) assert.ok((y-9)/-z<.066,'open sky around eclipse')
  }
  assert.ok(scene[4*4+1]>600 && scene[4*4+3]===2,'broken masonry')
})
