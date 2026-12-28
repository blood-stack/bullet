// Sample actual framebuffer pixels, independent of browser UI and color profiles.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  try {
    const page=await browser.newPage({viewport:{width:960,height:540}})
    const url=new URL(process.argv[2])
    url.searchParams.set('bench','')
    await page.goto(url.href)
    await page.waitForFunction(()=>window.bullet?.ready)
    const frames=await page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      return [12,47,133].map(t=>{
        bullet.seek(t)
        const n=gl.drawingBufferWidth*gl.drawingBufferHeight
        const pixels=new Uint8Array(4*n)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        let r=0,g=0,b=0,dark=0,hot=0
        for(let i=0;i<pixels.length;i+=4){
          r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2]
          if (.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]<75) dark++
          if(pixels[i]>165 && pixels[i]>pixels[i+1]*1.6) hot++
        }
        return {t,r:r/n,g:g/n,b:b/n,dark:dark/n,hot:hot/n}
      })
    })
    console.log(JSON.stringify(frames))
    for(const f of frames) {
      assert.ok(f.r>1.6*f.g && f.r>1.6*f.b && f.dark>.65 && f.hot>.001,'dark crimson frame at tick '+f.t)
    }
  } finally {await browser.close()}
})()
