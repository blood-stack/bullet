const byId = id => document.getElementById(id)

function icon(path) {
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${path}"/></svg>`
}

export function bindControls(canvas,restart) {
  const stick = byId('stick'), scope = byId('scope'), ammo = byId('ammo')
  const remaining = byId('remaining'), reload = byId('reload')
  scope.innerHTML = icon('M16 5a11 11 0 1 0 .01 0M16 1v10m0 10v10M1 16h10m10 0h10M15 16h2')
  byId('fire').innerHTML = icon('M4 21L18 7Q23 3 29 3Q29 9 25 14L11 28ZM16 9l7 7M2 24l6 6')
  reload.innerHTML = icon('M26 13a10.5 10.5 0 1 0 -1 9M26 5v8h-8')
  ammo.innerHTML = '<i></i>'.repeat(5) + '<b></b>'
  remaining.innerHTML = icon('M4 4l6 6 6-2 6 2 6-6-2 14-5 4-1 5h-8l-1-5-5-4ZM9 15l4 2m10-2-4 2M16 24v3') + '<b></b>'

  const victory = byId('victory')
  const quality = byId('quality')
  const menu = byId('settings'), preset = byId('preset'), sensitivity = byId('sensitivity')
  const stats = byId('stats'), fps = byId('showFps'), position = byId('position')
  for (const toggle of [fps,position]) {
    const key = 'bullet.'+toggle.id
    try {
      const saved = localStorage.getItem(key)
      if (saved !== null) toggle.checked = saved === '1'
    } catch {}
    toggle.addEventListener('change',()=>{
      try { localStorage.setItem(key,toggle.checked ? '1' : '0') } catch {}
    })
  }
  preset.innerHTML = quality.innerHTML
  preset.onchange = () => {
    quality.value = preset.value
    quality.dispatchEvent(new Event('change'))
  }
  for (const slider of [sensitivity,byId('volume')]) {
    const key = 'bullet.'+slider.id
    try {
      const value = localStorage.getItem(key)
      if (value && Number(value) >= Number(slider.min) && Number(value) <= Number(slider.max || 100)) slider.value = value
    } catch {}
    const display = () => { slider.nextElementSibling.value = slider.value+'%' }
    display()
    slider.addEventListener('input',()=>{
      display()
      try { localStorage.setItem(key,slider.value) } catch {}
    })
  }
  const preference = 'bullet.quality'
  try {
    const saved = localStorage.getItem(preference)
    if ([...quality.options].some(o=>o.value===saved)) quality.value = saved
  } catch {} // Private browsing can disable storage.
  quality.addEventListener('change',()=>{
    try { localStorage.setItem(preference,quality.value) } catch {}
    quality.blur()
  })
  const keys = new Set(), fingers = new Map()
  let x = 0, y = 0, yaw = 0, pitch = 0, fire = 0, load = 0, skip = 0
  let zoom = 0, scoped = false, drag = null
  let typed = ''
  const locked = () => document.pointerLockElement === canvas
  function aim(dx,dy) {
    const speed = (.028 - .0245 * zoom) * Math.PI / 180 * sensitivity.valueAsNumber / 100
    yaw += dx * speed
    pitch -= dy * speed
  }

  canvas.oncontextmenu = e => e.preventDefault()
  canvas.addEventListener('mousedown', e => {
    skip = 1
    if (e.button === 2) scoped = !scoped
    if (e.button !== 0) return
    if (locked()) fire = 1
    else drag = {x:e.clientX,y:e.clientY,moved:false}
  })
  window.addEventListener('mousemove', e => {
    if (menu.open || victory.open) return
    if (locked() || drag || e.target === canvas) {
      if (drag && Math.hypot(e.clientX-drag.x,e.clientY-drag.y) > 4) drag.moved = true
      aim(e.movementX,e.movementY)
    }
  })
  window.addEventListener('mouseup', e => {
    if (e.button !== 0 || !drag) return
    if (!drag.moved) {
      fire = 1
      canvas.requestPointerLock?.()?.catch(() => {}) // Drag remains available when lock is denied.
    }
    drag = null
  })
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    if (menu.open || victory.open) return
    if (e.code === 'Escape') {
      e.preventDefault()
      pause()
      return
    }
    if (e.target === quality) return
    typed = (typed + e.key).slice(-3)
    if (typed === 'win') {
      showVictory([7,4,131.4,526],true)
      return
    }
    if (e.code === 'KeyQ' && document.body.classList.contains('play')) {
      quality.selectedIndex = (quality.selectedIndex+1)%quality.length
      quality.dispatchEvent(new Event('change'))
      return
    }
    if (!['KeyW','KeyA','KeyS','KeyD','KeyR','Space'].includes(e.code)) return
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
    keys.add(e.code)
    skip = 1
    if (e.code === 'KeyR') load = 1
    if (e.code === 'Space') fire = 1
  })
  window.addEventListener('keyup', e => keys.delete(e.code))

  function move(e) {
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    if (finger.target === stick) {
      const box = stick.getBoundingClientRect()
      const radius = box.width * .32
      const dx = e.clientX - box.x - box.width/2, dy = e.clientY - box.y - box.height/2
      const length = Math.max(radius,Math.hypot(dx,dy))
      x = dx/length
      y = -dy/length
      stick.firstElementChild.style.transform = `translate(${x*radius}px,${-y*radius}px)`
    } else if (finger.target === canvas) {
      aim(e.clientX-finger.x,e.clientY-finger.y)
      finger.x = e.clientX
      finger.y = e.clientY
    }
  }
  function release(e) {
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    if (finger.target === stick) {
      x = y = 0
      stick.firstElementChild.style.transform = ''
    }
    fingers.delete(e.pointerId)
  }
  window.addEventListener('pointerdown', e => {
    const target = e.target.closest('canvas,#touch button,#stick')
    if (!target || (target === canvas && e.pointerType === 'mouse')) return
    e.preventDefault()
    skip = 1
    target.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{target,x:e.clientX,y:e.clientY})
    if (target.id === 'fire') fire = 1
    if (target === scope) scoped = !scoped
    if (target === reload) load = 1
    move(e)
  })
  window.addEventListener('pointermove',move)
  for (const type of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(type,release)
  function clearInput() {
    typed = ''
    keys.clear()
    for (const pointerId of fingers.keys()) release({pointerId})
    drag = null
    scoped = false
    yaw = pitch = fire = load = skip = 0
  }
  window.addEventListener('blur',clearInput)
  function pause() {
    if (menu.open || victory.open) return
    clearInput()
    if (locked()) document.exitPointerLock()
    preset.value = quality.value
    menu.showModal()
  }
  byId('pause').onclick = pause
  byId('resume').onclick = () => menu.close()
  menu.onclose = () => canvas.focus()
  // Chrome can consume Escape itself while the pointer is locked.
  document.addEventListener('pointerlockchange',()=>{
    if (!locked()) pause()
  })
  byId('touch').addEventListener('click',e => {
    if (e.detail || !e.target.closest('button')) return
    skip = 1
    if (e.target === scope) scoped = !scoped
    else if (e.target === reload) load = 1
    else fire = 1
  })

  function showVictory(run,mock=false) {
    document.body.classList.remove('play')
    byId('mock').hidden = !mock
    clearInput()
    const [shots,heads,longest,distance] = run
    const kills = 5
    const values = [shots, (100*kills/shots).toFixed(1)+'%', heads, shots-kills,
      longest.toFixed(1)+' m', distance.toFixed(1)+' m']
    victory.querySelectorAll('dd').forEach((el,i)=>el.textContent=values[i])
    victory.showModal()
    if (locked()) document.exitPointerLock()
  }
  victory.oncancel = e => e.preventDefault()
  byId('restart').onclick = () => {
    restart()
    victory.close()
    canvas.focus()
  }

  let elapsed = 0, frames = 0
  return {
    get paused() { return menu.open || victory.open },
    get quality() { return quality.value },
    read() {
      const result = [x+keys.has('KeyD')-keys.has('KeyA'),y+keys.has('KeyW')-keys.has('KeyS'),
        yaw,pitch,fire,+scoped,load,skip]
      yaw = pitch = fire = load = skip = 0
      return result
    },
    update({view,run},ms=0) {
      if (view[7] === 4 && !victory.open) showVictory(run)
      if (fps.checked || position.checked) {
        elapsed += ms
        frames++
        if (elapsed >= 250) {
          const rate = fps.checked ? Math.round(frames*1000/elapsed)+' FPS  '+canvas.width+' × '+canvas.height : ''
          const xyz = position.checked ? 'XYZ  '+Array.from(view.subarray(0,3),n=>n.toFixed(2)).join('  ') : ''
          stats.textContent = [rate,xyz].filter(Boolean).join('\n')
          elapsed = frames = 0
        }
      } else if (stats.textContent) stats.textContent = ''
      zoom = view[12]
      document.body.classList.toggle('play',view[7] === 0)
      document.body.classList.toggle('scoped',zoom > .6)
      const pressed = String(zoom > .6)
      if (scope.getAttribute('aria-pressed') !== pressed) scope.setAttribute('aria-pressed',pressed)
      for (let i=0; i<5; i++) ammo.children[i].classList.toggle('spent',i >= view[10])
      const count = ammo.lastElementChild
      if (count.textContent !== String(view[10])) count.textContent = view[10]
      if (remaining.lastChild.textContent !== String(view[11])) remaining.lastChild.textContent = view[11]
      reload.classList.toggle('busy',view[14] > 0)
      ammo.classList.toggle('busy',view[14] > 0)
    }
  }
}
