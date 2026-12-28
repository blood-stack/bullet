import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {owner} from '../web/runtime.js'

const copies = (frame,g)=>frame.scene[g*4+3]
const matrix = (frame,g)=>frame.instances.slice(frame.scene[g*4+2]*16,frame.scene[g*4+2]*16+16)

test('live rounds leave the rifle with one tumbling case, even scoped or on a miss',async()=>{
  const game=await owner(readFileSync('web/bullet.wasm'),readFileSync('web/ruins.bin'))
  for (const [pitch,scope,phase] of [[0,0,2],[0,1,2],[.55,0,0],[.55,1,0]]) {
    game.reset()
    const frame=(alpha=1)=>game.frame(alpha,390/844,4)
    game.step([0,0,0,pitch,1,scope],1)
    const start=frame()
    assert.equal(start.view[7],phase)
    assert.equal(copies(start,28),1,'rifle at launch')
    const rifle=matrix(start,28)
    const muzzle=rifle.slice(12,15).map((x,i)=>x-.043*rifle[i+4]-1.047*rifle[i+8])
    assert.ok(Math.hypot(...muzzle.map((x,i)=>x-start.view[17+i]))<.1,'round starts at the bore')
    game.step([0,0,0,0,0,scope],5)
    const early=matrix(frame(.25),24)
    const mid=frame(.75)
    assert.deepEqual([24,28,30].map(g=>copies(mid,g)),[1,1,1])
    assert.ok(matrix(mid,24)[14]<early[14],'interpolated forward motion')
    const casing=matrix(mid,30)
    game.step([0,0,0,0,0,scope],2)
    const later=frame()
    assert.equal(copies(later,30),1)
    assert.notDeepEqual(matrix(later,30).slice(0,3),casing.slice(0,3))
    assert.ok(matrix(later,30)[12]>casing[12],'case ejects away from the action')
    game.step([0,0,0,0,0,scope],8)
    const after=frame()
    assert.equal(copies(after,30),0)
    assert.equal(copies(after,24),phase===2 ? 1 : 0)
    assert.equal(after.view[12],phase===2 ? 0 : scope)
    assert.equal(after.view[28],-1)
    if (phase===2) {
      game.step([],16)
      assert.equal(frame().view[28],-1,'still flying at 31 ticks')
      game.step([],1)
      assert.ok(frame().view[28]>=0,'lethal impact at 0.52 s')
      game.step([0,0,0,0,0,0,0,1],1)
      assert.equal(frame().launch,false,'skip cannot relaunch the round')
    } else {
      game.step([1],8)
      assert.ok(frame().view[0]>.5,'miss leaves movement live')
      assert.equal(frame().view[28],-1,'open air has no contact')
    }
    game.step([],19)
    assert.equal(copies(frame(),30),0,'no duplicate case on return')
    assert.equal(copies(frame(),33),0,'no sparks in open air')
  }
})

test('solid misses spark at first contact without a kill, then clear before the next shot',async()=>{
  const game=await owner(readFileSync('web/bullet.wasm'),readFileSync('web/ruins.bin'))
  for(const [yaw,pitch,axis,surface] of [
    [0,-.4,1,7.3],[0,-.26,2,-4.89],[-.26,-.025,2,-69.5],[0,-.13,1,0]
  ]) {
    game.reset()
    game.step([0,0,yaw,pitch,1],1)
    let frames=0
    for(let i=1;i<=44;i++) {
      game.step([],1)
      const f=game.frame(1,16/9,4)
      assert.equal(f.view[7],0)
      assert.deepEqual([...f.run],[1,0,0,0])
      assert.equal(f.view[11],5)
      if(f.view[28]<0) continue
      assert.ok(Math.abs(f.view[23+axis]-surface)<.01)
      assert.ok(f.view[20+axis]>0,'deflects out of the surface')
      assert.ok(copies(f,33)>0 && copies(f,33)<=10,'bounded low-quality sparks')
      const streak=matrix(f,33)
      const length=Math.hypot(...streak.slice(8,11))
      if(f.view[28]<.08) {
        const distance=Math.hypot(...f.view.slice(23,26).map((x,j)=>x-f.view[j]))
        const focal=540/(2*Math.tan(f.view[6]*Math.PI/360))
        assert.ok(length*focal/distance>15,'readable streak at 540p')
      }
      const along=streak.slice(8,11).reduce((sum,x,j)=>sum-x*f.view[20+j],0)
      assert.ok(along>length*.99,'lead streak follows the reflected round')
      assert.equal(copies(f,25)+copies(f,26)+copies(f,27),0)
      assert.ok(f.instances.every(Number.isFinite))
      frames++
    }
    assert.ok(frames>=8 && frames<=18,'short visible ricochet')
    assert.equal(copies(game.frame(1,16/9,4),33),0)
    game.step([0,0,0,.8,1],24)
    assert.equal(game.frame(1,16/9,4).view[28],-1)
  }
})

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
