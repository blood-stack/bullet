// Optional QA tooling. Load Playwright from NODE_PATH without adding dependencies to the game.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = new URL(process.argv[2])
assert.ok(['127.0.0.1','localhost','bloodstack.dev'].includes(url.hostname))
url.searchParams.set('bench','')
const out = 'captures/'
fs.mkdirSync(out,{recursive:true})
const problems = []
const plain = process.argv.includes('--plain')
const pass = (...fields)=>console.log(plain?'PASS':'✅ PASS',...fields)

async function open(browser,options) {
  const page = await browser.newPage(options)
  page.on('pageerror',error=>problems.push(error.message))
  page.on('requestfailed',request=>console.error(plain?'Request failed':'⚠ Request failed',request.url(),request.failure()?.errorText))
  page.on('response',response=>{ if (response.status()>=400) problems.push(response.url()) })
  page.on('console',msg=>{ if (msg.type()==='error') problems.push(msg.text()) })
  await page.addInitScript(()=>{
    window.AudioContext = class extends AudioContext {
      constructor() { super(); window.soundContext = this; this.samples = [] }
      recordings = []
      createGain() {
        const gain = super.createGain()
        this.master ??= gain
        return gain
      }
      createBufferSource() {
        const source = super.createBufferSource()
        const start = source.start.bind(source)
        source.start = (...args)=>{
          if (this.samples.includes(source.buffer.duration)) this.recordings.push(source.loop)
          start(...args)
        }
        return source
      }
      async decodeAudioData(data) {
        const buffer = await super.decodeAudioData(data)
        this.samples.push(buffer.duration)
        return buffer
      }
    }
  })
  await page.bringToFront()
  await page.goto(url.href)
  await page.waitForFunction(()=>window.bullet?.ready || !document.querySelector('#error').hidden,null,{timeout:15000})
  assert.deepEqual(problems,[])
  return page
}

async function shot(page,name) {
  await page.screenshot({path:out+name+'.png',scale:'css'})
}

async function shotEffects(page,prefix) {
  // Seek from the opening so even frames shorter than a browser screenshot are reproducible.
  for (const [name,ticks,pitch,scope] of [
    ['launch',6,0,0],['chase',21,0,0],['approach',26,0,0],
    ['brass',8,-.13,1],['ricochet',22,-.13,1],['clear',45,-.13,1]
  ]) {
    const v = await page.evaluate(({ticks,pitch,scope})=>{
      bullet.seek(ticks,[0,0,0,pitch,1,scope])
      const gl = document.querySelector('#game').getContext('webgl2')
      if (gl.getError()!==gl.NO_ERROR) throw Error('WebGL error at shot tick '+ticks)
      return Array.from(bullet.view)
    },{ticks,pitch,scope})
    assert.equal(v[29],1)
    assert.equal(v[7],pitch===0 ? 2 : 0)
    if (ticks<=8) {
      assert.ok(v[19]<-.5 && v[19]>-4,'projectile clearing the muzzle')
      assert.equal(await page.locator('#scopeView').isVisible(),false)
    } else if (v[7]===2) {
      assert.equal(v[28],-1,'still in flight')
      const behind = v.slice(17,20).reduce((sum,x,i)=>sum+(x-v[i])*v[20+i],0)
      assert.ok(behind>0,'camera follows the projectile through the approach')
    } else {
      assert.equal(v[12],1,'scope restored after launch')
      assert.equal(v[28]>=0,name==='ricochet')
    }
    await shot(page,prefix+name)
  }
}

async function desktop(page) {
  await page.waitForFunction(()=>bullet.handoff!==undefined)
  const timing = await page.evaluate(()=>({cold:bullet.cold,impact:bullet.impact,handoff:bullet.handoff}))
  console.log(JSON.stringify(timing))
  assert.ok(timing.impact>0 && timing.impact<=1200 && timing.handoff<=2000)
  for (const [name,ticks] of [['opening',12],['impact',43],['bolt',93],['roaming',133]]) {
    await page.evaluate(t=>bullet.seek(t),ticks)
    await page.waitForTimeout(220)
    await shot(page,name)
  }
  await shotEffects(page,'')
  await page.evaluate(()=>{bullet.reset();bullet.paused=false})
  await page.waitForFunction(()=>bullet.view[7]===0 && bullet.view[13]===0)
  const x = await page.evaluate(()=>bullet.view[0])
  await page.keyboard.down('d')
  await page.waitForFunction(x=>bullet.view[0]>x+.15,x)
  await page.keyboard.up('d')
  await page.mouse.move(900,510)
  await page.mouse.click(900,510,{button:'right'})
  await page.waitForFunction(()=>bullet.view[12]>.9)
  assert.equal(await page.evaluate(()=>!!window.soundContext),false,'scope stays silent')
  const scope=await page.locator('#scopeView').boundingBox()
  assert.ok(scope.width>=1900 && scope.height>=1070,'full-width sight picture')
  await shot(page,'scoped')
  await page.mouse.click(900,510,{button:'right'})
  await page.waitForFunction(()=>bullet.view[12]===0)
  // Start the assisted shot from neutral aim regardless of pointer travel.
  await page.evaluate(()=>{bullet.seek(120);bullet.paused=false})
  await page.mouse.click(900,510)
  await page.waitForFunction(()=>bullet.view[7]===2 && bullet.view[28]>=0)
  assert.deepEqual(await page.evaluate(()=>[bullet.view[11],bullet.view[10],bullet.view[27]]),[4,5,1])
  await shot(page,'lethal')
  await page.keyboard.press('Escape')
  const menu = page.locator('#settings')
  assert.equal(await page.locator("#sensitivity").inputValue(),"150")
  assert.ok(await menu.isVisible(),'Escape opens settings')
  await page.waitForFunction(()=>!document.pointerLockElement)
  const paused = await page.evaluate(()=>Array.from(bullet.view))
  await page.keyboard.press('r')
  await page.keyboard.press('q')
  await page.waitForTimeout(250)
  assert.deepEqual(await page.evaluate(()=>Array.from(bullet.view)),paused)
  await menu.locator('select').selectOption('low')
  await page.locator('#sensitivity').fill('125')
  await page.locator('#volume').fill('40')
  await page.locator('#showFps').check()
  await page.locator('#position').check()
  await page.keyboard.press('Escape')
  assert.ok(!await menu.isVisible())
  await page.waitForFunction(()=>bullet.view[7]===0 && bullet.view[31]===4)
  await page.waitForFunction(()=>document.querySelector('#stats').textContent.includes('FPS'))
  await page.keyboard.press('Escape')
  await menu.locator('select').selectOption('auto')
  assert.equal(await page.locator('#sensitivity').inputValue(),'125')
  await page.locator('#sensitivity').fill('50')
  await page.locator('#resume').click()
  await page.waitForFunction(()=>bullet.view[13]===0)
  await page.keyboard.press('r')
  await page.waitForFunction(t=>bullet.view[9]>t+.1,await page.evaluate(()=>bullet.view[9]))
  assert.deepEqual(await page.evaluate(()=>[bullet.view[10],bullet.view[14],bullet.view[29]]),[5,0,1])
  await page.evaluate(()=>{document.querySelector('canvas').requestPointerLock=undefined})
  const look = await page.evaluate(()=>bullet.view[3])
  await page.mouse.down()
  await page.mouse.move(1170,540,{steps:6})
  await page.mouse.up()
  // Drain the last drag delta before measuring a separate hover movement.
  await page.waitForFunction(x=>bullet.view[3]>x+.03 && bullet.input[2]===0,look)
  assert.equal(await page.evaluate(()=>bullet.view[10]),5)
  const beforeHover = await page.evaluate(()=>bullet.view[3])
  await page.evaluate(()=>{bullet.control=input=>{if(input[2]<0) bullet.turn=input[2]}})
  await page.mouse.move(1050,540)
  await page.waitForFunction(x=>bullet.view[3]<x-.01,beforeHover)
  const turn = await page.evaluate(()=>{bullet.control=null; return bullet.turn})
  assert.ok(Math.abs(turn + 1.68*Math.PI/180)<.0001, '50% hover radians '+turn)
  assert.equal(await page.evaluate(()=>bullet.view[10]),5)
  const sound = page.locator('#sound')
  await page.keyboard.press('Escape')
  await page.locator('#enabled').check()
  await page.waitForFunction(()=>window.soundContext?.state==='running')
  assert.ok(await page.evaluate(()=>Math.abs(soundContext.master.gain.value-.4)<.001))
  await page.locator('#volume').fill('0')
  await page.waitForFunction(()=>soundContext.master.gain.value<.001)
  await page.locator('#volume').fill('40')
  await page.locator('#resume').click()
  assert.equal(await sound.getAttribute('aria-pressed'),'true')
  await page.waitForFunction(()=>window.soundContext.samples?.length===2)
  const lengths = await page.evaluate(()=>soundContext.samples.sort((a,b)=>a-b))
  assert.ok(lengths[0]>.5 && lengths[1]>16)
  await page.evaluate(()=>bullet.reset())
  await page.waitForFunction(()=>bullet.handoff!==undefined)
  assert.deepEqual(await page.evaluate(()=>soundContext.recordings),[true,false])
  await sound.click()
  await page.waitForFunction(()=>window.soundContext.state==='suspended')
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  pass('Desktop launch, brass, ricochet, pause, settings, volume, lethal camera, scope, hover, movement, unlimited rounds, drag fallback')
}

async function graphics(page) {
  const selector=page.locator('#quality')
  await page.evaluate(()=>{bullet.reset();bullet.paused=false})
  await page.waitForFunction(()=>bullet.view[7]===0)
  await selector.selectOption('medium')
  await page.reload()
  await page.waitForFunction(()=>window.bullet?.ready && bullet.view[7]===0)
  assert.equal(await page.evaluate(()=>!!window.soundContext),false,'reload stays silent')
  assert.equal(await selector.inputValue(),'medium')
  assert.equal(await page.locator('#volume').inputValue(),'40')
  const levels={low:4,medium:2,high:1,epic:0}
  const widths=[]
  for (const [name,level] of Object.entries(levels)) {
    await selector.selectOption(name)
    await page.waitForFunction(level=>bullet.view[31]===level,level)
    const sample=await page.evaluate(()=>[document.querySelector('#game').width,bullet.view[10],bullet.view[11]])
    assert.deepEqual(sample.slice(1),[5,5])
    widths.push(sample[0])
  }
  assert.ok(widths.every((v,i)=>!i||v>widths[i-1]))
  await page.setViewportSize({width:3840,height:2160})
  await page.waitForFunction(()=>document.querySelector('#game').width===3840)
  const gpu=await page.evaluate(()=>{
    const gl=document.querySelector('#game').getContext('webgl2')
    return [gl.getError(),gl.drawingBufferWidth,gl.drawingBufferHeight]
  })
  assert.deepEqual(gpu,[0,3840,2160])
  await page.setViewportSize({width:1920,height:1080})
  await page.keyboard.press('q')
  assert.equal(await selector.inputValue(),'auto')
  await page.evaluate(()=>localStorage.setItem('bullet.quality','invalid'))
  await page.reload()
  await page.waitForFunction(()=>window.bullet?.ready)
  assert.equal(await selector.inputValue(),'auto')
  pass('Quality, persisted Medium, 4K Epic, Q, fallback, ammo unchanged, widths',widths)
}

async function mobile(browser) {
  for(const [width,height] of [[360,800],[390,844],[430,932],[844,390]]) {
    // Start each device with a fresh touch controller, storage, CDP session and WebGL state.
    const page = await open(browser,{viewport:{width,height},deviceScaleFactor:3,isMobile:true,hasTouch:true})
    const cdp = await page.context().newCDPSession(page)
    const dispatch = (type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.touchscreen.tap(width*.5,height*.38)
    await page.waitForFunction(()=>bullet.view[7]===0)
    await page.waitForTimeout(230)
    await page.locator('#pause').tap()
    assert.ok(await page.locator('#settings').isVisible())
    await page.locator('#resume').tap()
    const settings=page.locator('#quality')
    const area=await page.locator('label#graphics:has(#quality)').boundingBox()
    assert.ok(area && area.height>=48 && area.width>=48 && area.x>85 && area.x+area.width<width-49,JSON.stringify(area))
    const sound = page.locator('#sound')
    await sound.tap()
    await page.waitForFunction(()=>window.soundContext?.state==='running')
    await sound.tap()
    await page.waitForFunction(()=>window.soundContext.state==='suspended')
    await settings.selectOption('high')
    await page.waitForFunction(()=>bullet.view[31]===1)
    assert.equal(await page.evaluate(()=>bullet.view[10]),5)
    await settings.selectOption('auto')
    const points={}
    assert.equal(await page.locator('#reload,#ammo').count(),0)
    for (const [id,selector] of ['stick','scope','fire'].entries()) {
      const b = await page.locator('#'+selector).boundingBox()
      const min = selector==='fire' ? 96 : 70
      assert.ok(b && b.width>=min && b.height>=min && b.x>=0 && b.y>=0 &&
        b.x+b.width<=width+1 && b.y+b.height<=height+1,selector+JSON.stringify(b))
      points[selector] = {id:id+1,x:b.x+b.width/2,y:b.y+b.height/2}
    }
    assert.equal(await page.evaluate(()=>bullet.view[12]),0,'each phone starts unscoped')
    await shot(page,'phone-'+width)
    await page.locator('#scope').tap()
    await page.waitForFunction(()=>bullet.view[12]>.9)
    if (width===390) await shot(page,'phone-scoped')
    const stick = {...points.stick,x:points.stick.x+27}
    const finger = {id:6,x:width*.45,y:height*.45}
    await dispatch('touchStart',stick)
    await dispatch('touchStart',stick,finger)
    await page.waitForFunction(()=>bullet.view[0]>.05)
    const aim = await page.evaluate(()=>bullet.view[4])
    await page.waitForFunction(()=>bullet.view[12]===1)
    await page.evaluate(()=>{bullet.control=input=>{if(input[3]>0) bullet.pitch=input[3]}})
    finger.y -= 95
    await dispatch('touchMove',stick,finger)
    await page.waitForFunction(y=>bullet.view[4]>y+.003,aim)
    const pitch = await page.evaluate(()=>{bullet.control=null; return bullet.pitch})
    assert.ok(Math.abs(pitch - .49875*Math.PI/180)<.0001, 'scoped swipe radians '+pitch)
    assert.equal(await page.evaluate(()=>bullet.view[12]),1,'scope must stay on during swipe')
    await dispatch('touchStart',stick,finger,points.fire)
    await page.waitForFunction(()=>bullet.view[29]===1)
    assert.equal(await page.evaluate(()=>bullet.view[10]),5)
    await dispatch('touchEnd')
    await page.waitForFunction(()=>!document.querySelector('#stick i').style.transform)
    assert.equal(await page.evaluate(()=>scrollX+scrollY),0)
    if (width===390) {
      await page.evaluate(()=>{bullet.seek(120)})
      await settings.selectOption('low')
      await shotEffects(page,'phone-')
    }
    pass(width,height,'simultaneous scoped aim, move, fire')
    await page.close()
  }
}

async function benchmark(page,run) {
  await page.bringToFront()
  const {samples:frames,backgroundEvents} = await page.evaluate(async()=>{
    const m=bullet
    m.reset()
    let backgroundEvents=0
    function lostFocus() { backgroundEvents++ }
    document.addEventListener('visibilitychange',lostFocus)
    window.addEventListener('blur',lostFocus)
    m.frames=[]
    let last=-1
    let start
    m.record=true
    m.control=(input,now)=>{
      start??=now
      const elapsed=now-start
      const cycle=Math.floor(elapsed/5000)
      if (cycle!==last) {
        if (last>=0) m.reset(true)
        last=cycle
      }
      const t=elapsed%5000
      input[0]=t>3500 ? .55 : 0
      input[5]=t>2000 && t<2450 ? 1 : 0
      input[4]=t>=2450 && t<2750 && m.view[7]===0 && m.view[10]===5 ? 1 : 0
    }
    await new Promise(resolve=>{
      const check=now=>start!==undefined && now-start>=60000 ? resolve() : requestAnimationFrame(check)
      requestAnimationFrame(check)
    })
    m.control=null
    m.record=false
    document.removeEventListener('visibilitychange',lostFocus)
    window.removeEventListener('blur',lostFocus)
    return {samples:m.frames,backgroundEvents}
  })
  const times = frames.map(f=>f[1]).sort((a,b)=>a-b)
  const quantile = p=>times[Math.ceil(times.length*p)-1]
  const result = {run,backgroundEvents,frames:frames.length,hz:+(frames.length/60).toFixed(2),p50:quantile(.5),p95:quantile(.95),
    p99:quantile(.99),max:times.at(-1),levels:[...new Set(frames.map(f=>f.slice(4,7).join('x')))],
    kills:frames.filter((f,i)=>f[7]===2 && frames[i-1]?.[7]!==2).length}
  console.log(JSON.stringify(result))
  fs.writeFileSync(out+'run-'+run+'.json',JSON.stringify({result,frames}))
  assert.equal(backgroundEvents,0,'keep Chrome foreground throughout the sample')
  assert.ok(result.kills>=10)
}

;(async()=>{
  const headless=process.argv.includes('--headless')
  const browser=await chromium.launch({channel:'chrome',headless,
    args:['--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
  try {
    const page=await open(browser,{viewport:{width:1920,height:1080}})
    page.setDefaultTimeout(6000)
    const device = await page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        agent:navigator.userAgent,visibility:document.visibilityState}
    })
    device.headless=headless
    console.log(JSON.stringify(device))
    if(process.argv.includes('--measure')) {
      fs.writeFileSync(out+'device.json',JSON.stringify(device))
      await page.waitForTimeout(2600)
      for(let i=1;i<=3;i++) {
        console.error(plain?'60 s foreground sample':'⏱ 60 s foreground sample',i)
        await benchmark(page,i)
      }
    } else {
      await desktop(page)
      await graphics(page)
      await page.close()
      await mobile(browser)
    }
    assert.deepEqual(problems,[])
  } finally {
    await browser.close()
  }
})()
