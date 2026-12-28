import {owner, scheduler, qualityControl, bufferSize} from './runtime.js'
import {createRenderer} from './renderer.js'
import {bindControls} from './controls.js'
import {soundscape} from './audio.js'

const canvas = document.querySelector('#game')
const error = document.querySelector('#error')
const debug = new URLSearchParams(location.search).has('bench')
const metrics = debug ? (window.bullet = {frames:[],ready:false}) : null

function fail(reason) {
  console.error(reason)
  error.textContent = 'Bullet needs WebGL2 and WebAssembly. Check graphics acceleration and reload.'
  error.hidden = false
}

async function start() {
  const controls = bindControls(canvas)
  const play = soundscape()
  const wasm = await fetch(new URL('./bullet.wasm',import.meta.url))
  if (!wasm.ok) throw Error('Scene download failed ('+wasm.status+')')
  const loaded = owner(await wasm.arrayBuffer())
  let draw = createRenderer(canvas)
  const game = await loaded
  let step = scheduler(), adapt = qualityControl(), quality = 0
  let raf, previous, started
  function frame(now) {
    try {
      if (!metrics?.paused) {
        const {ticks,alpha,ms} = step(now)
        if (ms) quality = adapt(ms)
        const [width,height] = bufferSize(innerWidth,innerHeight,devicePixelRatio,quality)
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
        controls.update(data.view)
        play(data.view)
        if (metrics) {
          const v = data.view, end = performance.now()
          started ??= now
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
      step = scheduler()
      if (!keepQuality) { adapt = qualityControl(); quality = 0 }
      if (!keepQuality) previous = undefined
      started = metrics.impact = metrics.handoff = undefined
    }
    metrics.seek = (ticks,input=[]) => {
      metrics.paused = true
      metrics.reset()
      game.step(input,ticks)
      const [w,h] = bufferSize(innerWidth,innerHeight,devicePixelRatio,0)
      const data = game.frame(1,w/h,0)
      draw(data,w,h,0)
      controls.update(data.view)
      metrics.view = data.view
    }
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    cancelAnimationFrame(raf)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    try {
      draw = createRenderer(canvas)
      step = scheduler()
      raf = requestAnimationFrame(frame)
    } catch (reason) { fail(reason) }
  })
  document.addEventListener('visibilitychange',()=>{step = scheduler()})
  raf = requestAnimationFrame(frame)
}

start().catch(fail)
