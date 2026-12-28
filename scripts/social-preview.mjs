// Compose assets/social-preview.png: the live game with its HUD on the right,
// the current brand block on the left. Never invents UI: the screenshot is the
// real page captured from the local build.
// Run: NODE_PATH=/home/kevin/coding/portfolio-site/node_modules node scripts/social-preview.mjs [url]
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {extname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium} = createRequire(import.meta.url)('playwright-core')
const web = fileURLToPath(new URL('../web/',import.meta.url))
const out = fileURLToPath(new URL('../assets/social-preview.png',import.meta.url))
const logo = readFileSync(join(web,'logo.svg'),'utf8')
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wasm':'application/wasm','.bin':'application/octet-stream'}

const server = createServer((req,res)=>{
  const path = join(web,new URL(req.url,'http://x').pathname === '/' ? 'index.html' : new URL(req.url,'http://x').pathname)
  try {
    res.writeHead(200,{'content-type':types[extname(path)] ?? 'application/octet-stream'}).end(readFileSync(path))
  } catch { res.writeHead(404).end() }
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const origin = 'http://127.0.0.1:'+server.address().port

const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
const game = await browser.newPage({viewport:{width:900,height:720},deviceScaleFactor:2})
await game.goto(origin+'/?bench')
await game.waitForFunction(()=>window.bullet?.ready,null,{timeout:20000})
// Run the simulation so the HUD reports live frame timing, then capture the
// opening approach: five walkers, the rifle and the full HUD in one frame.
await game.evaluate(()=>{bullet.reset();bullet.paused=false})
await game.waitForFunction(()=>/\d+ FPS/.test(document.querySelector('#stats').textContent),null,{timeout:15000})
await game.waitForTimeout(1500)
await game.waitForFunction(()=>parseInt(document.querySelector('#stats').textContent)>=55,null,{timeout:15000})
// Freeze the simulation on the frame, so the screenshot stall cannot rewrite
// the live readout with a stalled-frame number.
await game.evaluate(()=>{bullet.paused=true})
await game.waitForTimeout(120)
const stats = await game.evaluate(()=>document.querySelector('#stats').textContent)
assert.ok(/^\d+ FPS/.test(stats),'HUD readout captured: '+stats)
const shot = (await game.screenshot({type:'png'})).toString('base64')
console.log('HUD: '+stats.replace(/\n/g,' '))

const card = await browser.newPage({viewport:{width:1280,height:640},deviceScaleFactor:1})
await card.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1280px;height:640px;display:grid;grid-template-columns:480px 1fr;background:#0c0505;overflow:hidden;
  font:700 15px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.brand{padding:44px 40px 32px;display:flex;flex-direction:column;border-right:1px solid #ff3a2459}
.kicker{font-size:14px;letter-spacing:.18em;color:#ff4258;text-transform:uppercase}
.mark{width:400px;margin:44px 0 0 -4px}
.mark img{display:block;width:100%;height:auto}
.pitch{margin-top:26px;font:700 32px/1.15 system-ui;letter-spacing:-.01em;color:#fff3ec}
.pitch em{font-style:normal;color:#ff7a5c}
.urls{margin-top:auto;display:grid;gap:6px;font-size:14px;letter-spacing:.01em;color:#c9b7ae}
.urls a{color:#f6d1a1;text-decoration:none}
.urls .play{color:#ff4258;letter-spacing:.12em;text-transform:uppercase;font-size:13px;margin-bottom:2px}
.game{position:relative}
.game img{display:block;width:100%;height:100%;object-fit:cover}
</style></head><body>
<div class="brand">
  <p class="kicker">Blood / WebGL2</p>
  <div class="mark"><img src="data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}" alt="Bullet"></div>
  <p class="pitch">Follow every kill shot<br>in <em>slow motion</em>.</p>
  <div class="urls">
    <a class="play" href="https://bloodstack.dev/bullet/">Play bloodstack.dev/bullet</a>
    <a href="https://github.com/blood-stack/bullet">github.com/blood-stack/bullet</a>
    <a href="https://kevin-mok.com/">by Kevin Mok · kevin-mok.com</a>
  </div>
</div>
<div class="game"><img src="data:image/png;base64,${shot}" alt=""></div>
</body></html>`)
await card.evaluate(()=>document.fonts.ready)
const layout = await card.evaluate(()=>{
  const box = id => document.querySelector(id).getBoundingClientRect()
  return {mark:box('.mark img'),urls:box('.urls'),pitch:box('.pitch'),wide:document.documentElement.scrollWidth,tall:document.documentElement.scrollHeight}
})
assert.ok(layout.mark.width>300 && layout.mark.height>80,'wordmark rendered: '+JSON.stringify(layout.mark))
assert.ok(layout.urls.bottom<=640 && layout.pitch.right<=480,'brand block inside its column: '+JSON.stringify(layout))
assert.equal(layout.wide,1280)
const png = await card.screenshot({type:"png"})
// A full-detail 1280x640 frame carries enough grain to exceed 1 MB, so quantize
// the palette once; the card is a share image, not source art.
const raw = '/tmp/bullet-card-raw.png', quantized = '/tmp/bullet-card-quant.png'
writeFileSync(raw,png)
execFileSync('convert',[raw,'-colors','220','-dither','FloydSteinberg','-strip','PNG8:'+quantized])
writeFileSync(out,readFileSync(quantized))
const bytes = readFileSync(out).length
assert.ok(bytes<1048576,'card under 1 MB, got '+bytes)
console.log('wrote '+out+' ('+bytes+' bytes)')
await browser.close()
server.close()
