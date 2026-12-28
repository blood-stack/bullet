import {owner, scheduler, qualityControl, bufferSize, pacer} from './runtime.js'
import {createRenderer} from './renderer.js'
import {bindControls} from './controls.js'
import {soundscape} from './audio.js'

const canvas = document.querySelector('#game')
const error = document.querySelector('#error')
const debug = new URLSearchParams(location.search).has('bench')
const metrics = debug ? (window.bullet = {frames:[],ready:false}) : null

function fail(reason) {
  console.error(reason)
  error.textContent = 'Bullet could not load. Check your connection and WebGL2 support, then reload.'
  error.hidden = false
}

async function start() {
  const play = soundscape()
  async function asset(name) {
    const res = await fetch(new URL(name,import.meta.url))
    if (!res.ok) throw Error(name+' download failed ('+res.status+')')
    return res
  }
  const texture = async name => createImageBitmap(await (await asset(name)).blob(),{colorSpaceConversion:'none'})
  const [game,...maps] = await Promise.all([
    Promise.all(['./bullet.wasm','./ruins.bin'].map(async name=>(await asset(name)).arrayBuffer()))
      .then(([wasm,pack])=>owner(wasm,pack)),
    texture('./surfaces.webp'),texture('./normals.webp'),texture('./sky.webp')
  ])
  const controls = bindControls(canvas,()=>game.reset())
  let draw = createRenderer(canvas,maps)
  let ready = performance.now(), step = scheduler(ready), adapt = qualityControl(), gate = null, quality = 0
  let raf, previous, started, drawn, clock
  function frame(now) {
    try {
      if (controls.paused) {
        step = null
        gate = null
        previous = undefined
        drawn = undefined
        clock = undefined
      } else if (!metrics?.paused) {
        const t = Math.max(now,ready)
        const raw = clock === undefined ? 0 : Math.min(100,Math.max(0,t-clock))
        clock = t
        gate ??= pacer()
        if (!gate(raw)) { raf = requestAnimationFrame(frame); return }
        step ??= scheduler(now)
        const {ticks,alpha} = step(now)
        const gap = drawn === undefined ? raw : now-drawn
        drawn = now
        quality = adapt(raw,controls.quality)
        const [width,height] = bufferSize(innerWidth,innerHeight,devicePixelRatio,quality,controls.quality)
        const begin = performance.now()
        if (ticks) {
          const input = controls.read()
          if (metrics) {
            metrics.input = input
            metrics.control?.(input,now)
          }
          game.step(input,ticks)
        }
        const data = game.frame(alpha,width/height,quality)
        const beforeDraw = performance.now()
        draw(data,width,height,quality)
        controls.update(data,gap)
        play(data.view)
        if (metrics) {
          const v = data.view, end = performance.now()
          started ??= Math.max(ready,now)
          metrics.cold ??= end
          metrics.view = v
          metrics.actors = data.actors
          if (v[28]>=0) metrics.impact ??= now-started
          if (v[7]===0) metrics.handoff ??= now-started
          metrics.ready = true
          if (metrics.record && previous !== undefined) {
            metrics.frames.push([now,now-previous,beforeDraw-begin,end-beforeDraw,width,height,quality,v[7],v[28],v[29]])
          }
          previous = now
        }
      }
      raf = requestAnimationFrame(frame)
    } catch (reason) { fail(reason) }
  }
  if (metrics) {
    metrics.reset = (keepQuality=false) => {
      game.reset()
      ready = performance.now()
      step = scheduler(ready)
      gate = null
      clock = undefined
      if (!keepQuality) { adapt = qualityControl(); quality = 0 }
      if (!keepQuality) previous = undefined
      started = metrics.impact = metrics.handoff = undefined
    }
    metrics.seek = (ticks,input=[]) => {
      metrics.paused = true
      metrics.reset()
      game.step(input,ticks)
      quality = adapt(0,controls.quality)
      const [w,h] = bufferSize(innerWidth,innerHeight,devicePixelRatio,quality,controls.quality)
      const data = game.frame(1,w/h,quality)
      draw(data,w,h,quality)
      controls.update(data)
      metrics.view = data.view
    }
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    cancelAnimationFrame(raf)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    try {
      draw = createRenderer(canvas,maps)
      ready = performance.now()
      step = scheduler(ready)
      gate = null
      clock = undefined
      raf = requestAnimationFrame(frame)
    } catch (reason) { fail(reason) }
  })
  document.addEventListener('visibilitychange',()=>{step = scheduler(performance.now()); gate = null; clock = undefined})
  raf = requestAnimationFrame(frame)
}

start().catch(fail)
