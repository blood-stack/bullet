// Synthesize the report, ricocheting echoes and action from one noise buffer.
export function soundscape() {
  if (!window.AudioContext) return () => {}
  let context, noise
  function unlock() {
    if (!context) {
      context = new AudioContext()
      noise = context.createBuffer(1,context.sampleRate*2,context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
      burst(2500,0.022,0,true)
      document.addEventListener('visibilitychange',()=>{
        if (document.hidden) context.suspend()
        else context.resume()
      })
    }
    if (context.state === 'suspended') context.resume()
  }
  for(const type of ['pointerdown','keydown']) addEventListener(type,unlock,{capture:true})
  function burst(hz,volume,seconds,loop=false,delay=0) {
    if (!context) return
    const t = context.currentTime+delay
    const source = context.createBufferSource(), filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = noise
    source.loop = loop
    filter.type = 'lowpass'
    filter.frequency.value = hz
    gain.gain.setValueAtTime(volume,t)
    if (!loop) gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
    source.connect(filter).connect(gain).connect(context.destination)
    source.start(t,Math.random()*.5)
    if (!loop) source.stop(t+seconds)
  }
  return audio((name,head)=>{
    if(name === 'shot') {
      burst(6500,.66,.13)
      burst(240,1.55,.82)
      burst(1100,.15,.7,false,.12)
      burst(670,.09,.8,false,.26)
    } else if (name === 'impact') {
      burst(head ? 3600 : 1100,.42,.18)
      burst(175,1.15,.62)
      burst(800,.2,.21,false,.06)
    } else {
      burst(5800,.19,.07)
      burst(1750,.29,.12,false,.035)
    }
  })
}

export function audio(play) {
  let shot = 0, hit = false, bolt = 0, reload = 0
  return v => {
    if (v[29] > shot) play('shot')
    if (!hit && v[28] >= 0) play('impact',v[27])
    if (bolt < .18 && v[13] >= .18 || bolt < .74 && v[13] >= .74 ||
        reload < .46 && v[14] >= .46) play('action')
    shot = v[29]
    hit = v[28] >= 0
    bolt = v[13]
    reload = v[14]
  }
}
