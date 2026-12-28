import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import test from 'node:test'
import {audio} from '../web/audio.js'

test('silent until input, then one report and one impact per shot',()=>{
  const view = new Float32Array(32)
  view[28] = -1
  const events = []
  const play = audio((...args)=>events.push(args))
  play(view)
  assert.equal(events.length,0)
  view[7] = 2
  view[29] = 1
  play(view)
  play(view)
  view[28] = 0.05
  play(view)
  play(view)
  assert.equal(events.length,2)
  view[7] = 0
  view[28] = -1
  view[29]++
  play(view)
  view[28] = .01
  play(view)
  assert.deepEqual(events.map(([name])=>name),['shot','impact','shot'],'stone never plays the victim impact')
})

test('entry, modules and Wasm fit the compressed budget and resolve from subpaths',()=>{
  const html = readFileSync('web/index.html','utf8')
  assert.match(html,/id="sensitivity"[^>]*value="150"/)
  assert.match(html,/src="\.\/main.js"/)
  assert.match(html,/href="\.\/bullet.wasm"/)
  assert.doesNotMatch(html,/(src|href)="\//)
  let bytes=0
  for(const name of readdirSync('web')) {
    const src=readFileSync('web/'+name)
    bytes+=gzipSync(src).length
    if(name.endsWith('.js')) assert.doesNotMatch(String(src),/(from|fetch\()\s*['"]\//)
  }
  assert.ok(bytes<=1000000)
  console.log(JSON.stringify({gzip:bytes}))
})

test('favicon, app icons and manifest resolve from the game subpath',()=>{
  const html = readFileSync('web/index.html','utf8')
  assert.match(html,/rel="icon"[^>]*href="\.\/favicon\.svg"/)
  assert.match(html,/rel="icon"[^>]*href="\.\/favicon-32\.png"/)
  assert.match(html,/rel="apple-touch-icon"[^>]*href="\.\/apple-touch-icon\.png"/)
  assert.match(html,/rel="manifest"[^>]*href="\.\/site\.webmanifest"/)
  assert.match(html,/class="brand-full"[^>]*src="\.\/logo\.svg"/)
  const manifest = JSON.parse(readFileSync('web/site.webmanifest','utf8'))
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.theme_color,'#0c0505')
  assert.ok(manifest.icons.some(icon=>icon.sizes==='512x512'&&icon.purpose==='maskable'))
  for(const icon of manifest.icons) {
    assert.match(icon.src,/^\.\//)
    assert.ok(existsSync('web/'+icon.src.slice(2)),icon.src)
  }
  for(const [name,size] of [['favicon-16.png',16],['favicon-32.png',32],['icon-192.png',192],['icon-maskable-512.png',512],['apple-touch-icon.png',180]]) {
    const png = readFileSync('web/'+name)
    assert.equal(png.readUInt32BE(16),size,name+' width')
    assert.equal(png.readUInt32BE(20),size,name+' height')
  }
})

test('link previews declare the public Bullet artwork without running JavaScript',()=>{
  const head = readFileSync('web/index.html','utf8').split('</head>')[0]
  for (const tag of ['property="og:image"', 'name="twitter:image"']) {
    assert.ok(head.includes(tag+' content="https://bloodstack.dev/bullet/social-preview.png"'),tag)
  }
  assert.match(head,/name="twitter:card" content="summary_large_image"/)
})
