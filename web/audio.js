export function soundscape() {
  const button = document.getElementById('sound')
  const toggle = document.getElementById('enabled'), volume = document.getElementById('volume')
  if (!window.AudioContext) {
    button.hidden = true
    toggle.disabled = volume.disabled = true
    return () => {}
  }
  let context, master, noise, impact, effects, enabled = false
  async function sample(name) {
    const response = await fetch(new URL(name,import.meta.url))
    if (!response.ok) throw Error(name+' download failed ('+response.status+')')
    return context.decodeAudioData(await response.arrayBuffer())
  }
  function recording(buffer,volume,rate,loop=false) {
    const source = context.createBufferSource(), gain = context.createGain()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = rate
    gain.gain.value = volume
    source.connect(gain).connect(loop ? master : effects)
    source.start()
  }
  function sync() {
    if (enabled && !document.hidden) context.resume()
    else context.suspend()
  }
  toggle.onchange = () => button.click()
  volume.addEventListener('input',()=>{
    if (master) master.gain.setTargetAtTime(volume.valueAsNumber/100,context.currentTime,.01)
  })
  button.addEventListener('click',()=>{
    if (!context) {
      context = new AudioContext()
      master = context.createGain()
      master.gain.value = volume.valueAsNumber/100
      master.connect(context.destination)
      noise = context.createBuffer(1,context.sampleRate*2,context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
      sample('./wind.mp3').then(buffer=>recording(buffer,.13,1,true)).catch(console.warn)
      sample('./impact.mp3').then(buffer=>{ impact = buffer }).catch(console.warn)
      document.addEventListener('visibilitychange',sync)
    }
    toggle.checked = enabled = !enabled
    if (enabled) {
      effects = context.createGain()
      effects.connect(master)
    } else effects.disconnect() // Don't resume an old gunshot on the next click.
    button.setAttribute('aria-pressed',String(enabled))
    sync()
  })
  function burst(hz,volume,seconds,delay=0) {
    const t = context.currentTime+delay
    const source = context.createBufferSource(), filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = noise
    filter.type = 'lowpass'
    filter.frequency.value = hz
    gain.gain.setValueAtTime(volume,t)
    gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
    source.connect(filter).connect(gain).connect(effects)
    source.start(t,Math.random()*.5)
    source.stop(t+seconds)
  }
  return audio((name,head)=>{
    if (!enabled) return
    if(name === 'shot') {
      burst(6500,.66,.13)
      burst(240,1.55,.82)
      burst(1100,.15,.7,.12)
      burst(670,.09,.8,.26)
    } else if (name === 'impact') {
      if (impact) recording(impact,head ? .95 : .72,head ? .88 : 1.08)
      else burst(head ? 3600 : 1100,.42,.18)
      burst(175,.8,.62)
      burst(800,.2,.21,.06)
    } else {
      burst(5800,.19,.07)
      burst(1750,.29,.12,.035)
    }
  })
}

export function audio(play) {
  let shot = 0, hit = false, bolt = 0, reload = 0
  return v => {
    if (v[29] > shot) play('shot')
    if (!hit && v[7] !== 0 && v[28] >= 0) play('impact',v[27])
    if (bolt < .18 && v[13] >= .18 || bolt < .74 && v[13] >= .74 ||
        reload < .46 && v[14] >= .46) play('action')
    shot = v[29]
    hit = v[28] >= 0
    bolt = v[13]
    reload = v[14]
  }
}
