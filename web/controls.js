const byId = id => document.getElementById(id)

function icon(path) {
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${path}"/></svg>`
}

export function bindControls(canvas) {
  const stick = byId('stick'), scope = byId('scope'), ammo = byId('ammo')
  const remaining = byId('remaining'), reload = byId('reload')
  scope.innerHTML = icon('M16 5a11 11 0 1 0 .01 0M16 1v10m0 10v10M1 16h10m10 0h10M15 16h2')
  byId('fire').innerHTML = icon('M4 21L18 7Q23 3 29 3Q29 9 25 14L11 28ZM16 9l7 7M2 24l6 6')
  reload.innerHTML = icon('M26 13a10.5 10.5 0 1 0 -1 9M26 5v8h-8')
  ammo.innerHTML = '<i></i>'.repeat(5)
  remaining.innerHTML = icon('M4 4l6 6 6-2 6 2 6-6-2 14-5 4-1 5h-8l-1-5-5-4ZM9 15l4 2m10-2-4 2M16 24v3') + '<b></b>'

  const quality = byId('quality')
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
  let zoom = 0, mouseScope = false, toggleScope = false, drag = null
  const locked = () => document.pointerLockElement === canvas
  function aim(dx,dy) {
    const speed = (.08 - .07 * zoom) * Math.PI / 180
    yaw += dx * speed
    pitch -= dy * speed
  }

  canvas.oncontextmenu = e => e.preventDefault()
  canvas.addEventListener('mousedown', e => {
    skip = 1
    if (e.button === 2) mouseScope = true
    if (e.button !== 0) return
    if (locked()) fire = 1
    else drag = {x:e.clientX,y:e.clientY,moved:false}
  })
  window.addEventListener('mousemove', e => {
    if (locked()) aim(e.movementX,e.movementY)
    else if (drag || mouseScope) {
      if (drag && Math.hypot(e.clientX-drag.x,e.clientY-drag.y) > 4) drag.moved = true
      aim(e.movementX,e.movementY)
    }
  })
  window.addEventListener('mouseup', e => {
    if (e.button === 2) mouseScope = false
    if (e.button !== 0 || !drag) return
    if (!drag.moved) {
      fire = 1
      canvas.requestPointerLock?.()?.catch(() => {}) // Drag remains available when lock is denied.
    }
    drag = null
  })
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.target === quality) return
    if (e.code === 'KeyQ' && document.body.classList.contains('play')) {
      quality.selectedIndex = (quality.selectedIndex+1)%quality.length
      quality.dispatchEvent(new Event('change'))
      return
    }
    if (e.code === 'Escape') {
      mouseScope = toggleScope = false
      document.exitPointerLock?.()
    }
    if (!['KeyW','KeyA','KeyS','KeyD','KeyR','Space','Escape'].includes(e.code)) return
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
    const target = e.target.closest('canvas,button,#stick')
    if (!target || (target === canvas && e.pointerType === 'mouse')) return
    e.preventDefault()
    skip = 1
    target.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{target,x:e.clientX,y:e.clientY})
    if (target.id === 'fire') fire = 1
    if (target === scope) toggleScope = !toggleScope
    if (target === reload) load = 1
    move(e)
  })
  window.addEventListener('pointermove',move)
  for (const type of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(type,release)
  window.addEventListener('blur', () => {
    keys.clear()
    for (const pointerId of fingers.keys()) release({pointerId})
    drag = null
    mouseScope = false
    toggleScope = false
    yaw = pitch = fire = load = skip = 0
  })
  byId('touch').addEventListener('click',e => {
    if (e.detail || !e.target.closest('button')) return
    skip = 1
    if (e.target === scope) toggleScope = !toggleScope
    else if (e.target === reload) load = 1
    else fire = 1
  })

  return {
    get quality() { return quality.value },
    read() {
      const scoped = mouseScope || toggleScope
      const result = [x+keys.has('KeyD')-keys.has('KeyA'),y+keys.has('KeyW')-keys.has('KeyS'),
        yaw,pitch,fire,+scoped,load,skip]
      yaw = pitch = fire = load = skip = 0
      return result
    },
    update(view) {
      zoom = view[12]
      document.body.classList.toggle('play',view[7] === 0)
      document.body.classList.toggle('scoped',zoom > .6)
      const pressed = String(zoom > .6)
      if (scope.getAttribute('aria-pressed') !== pressed) scope.setAttribute('aria-pressed',pressed)
      for (let i=0; i<5; i++) ammo.children[i].classList.toggle('spent',i >= view[10])
      if (remaining.lastChild.textContent !== String(view[11])) remaining.lastChild.textContent = view[11]
      reload.classList.toggle('busy',view[14] > 0)
      ammo.classList.toggle('busy',view[14] > 0)
    }
  }
}
