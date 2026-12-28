// view offsets: eye 0..2, target 3..5, vertical degrees 6, phase 7 (play/intro/kill/finish 0/1/2/3),
// sequence seconds 8, game seconds 9, ammo 10, alive 11, scope 12, bolt 13, reload 14,
// recoil 15, walk 16, bullet 17..19, direction 20..22, hit 23..25, victim 26, head 27,
// impact age 28 (-1 before), shot serial 29, aspect 30, quality 31. Actors: x,z,yaw,stride,alive.
export async function owner(bytes) {
  const {instance:{exports:e}} = await WebAssembly.instantiate(bytes)
  e.__wasm_call_ctors?.()
  if (e.version() !== 1 || e.stride() !== 36) throw Error('Incompatible Bullet module')
  const base = e.blood_alloc(e.capacity(),16) >>> 0
  if (!base || e.init(base) !== base) throw Error('Scene allocation failed')
  const [version,input,view,actors,vertex,nv,index,ni,scene,groups,instances,capacity] =
    new Uint32Array(e.memory.buffer,base,16)
  if (version !== 1 || groups !== 33 || !nv || !ni || ni%3) throw Error('Invalid scene header')
  return {
    replay: e.replay,
    reset() { e.reset(base) },
    step(inputValues,ticks) {
      const keys = new Float32Array(e.memory.buffer,input,8)
      keys.fill(0)
      keys.set(inputValues)
      while (ticks > 0) {
        e.step(base,Math.min(6,ticks))
        ticks -= 6
        if (ticks > 0) { keys.fill(0,2,5); keys.fill(0,6) }
      }
    },
    frame(alpha,aspect,quality) {
      e.frame(base,alpha,aspect,quality)
      const b = e.memory.buffer
      const used = new Uint32Array(b,base+48,1)[0]
      if (used > capacity) throw Error('Invalid instance buffer')
      return {vertices:new Uint8Array(b,vertex,nv*36), indices:new Uint32Array(b,index,ni),
        instances:new Float32Array(b,instances,used*16), scene:new Uint32Array(b,scene,groups*4),
        view:new Float32Array(b,view,32), actors:new Float32Array(b,actors,40)}
    }
  }
}
