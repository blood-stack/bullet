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
  assert.match(html,/rel="apple-touch-icon"[^>]*href="\.\/apple-touch-icon\.png"/)
  assert.match(html,/rel="manifest"[^>]*href="\.\/site\.webmanifest"/)
  assert.match(html,/id="pause"[^>]*>\s*<img src="\.\/logo\.svg"/)
  assert.match(html,/class="brand-full"[^>]*src="\.\/logo\.svg"/)
  const manifest = JSON.parse(readFileSync('web/site.webmanifest','utf8'))
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.theme_color,'#0c0505')
  assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'&&icon.src.endsWith('icon-maskable.svg')))
  for(const icon of manifest.icons) {
    assert.match(icon.src,/^\.\//)
    assert.ok(existsSync('web/'+icon.src.slice(2)),icon.src)
    assert.match(icon.src,/\.svg$/)
  }
  const png = readFileSync('web/apple-touch-icon.png')
  assert.equal(png.readUInt32BE(16),180,'apple-touch-icon.png width')
  assert.equal(png.readUInt32BE(20),180,'apple-touch-icon.png height')
})

test('game credits link the GitHub organization and creator without replacing the game',()=>{
  const html = readFileSync('web/index.html','utf8')
  const credits = html.match(/<p class="credits">([\s\S]*?)<\/p>/)?.[1]
  assert.ok(credits,'visible game credits')
  assert.equal(credits.replace(/<[^>]+>/g,' ').trim().replace(/\s+/g,' '),'Part of bloodstack by Kevin Mok')
  const links = [...credits.matchAll(/<a href="([^"]+)"[^>]*target="_blank"[^>]*>([\s\S]*?)<\/a>/g)]
  assert.deepEqual(links.map(([,url,name])=>[name.replace(/<[^>]+>/g,'').trim(),url]),[
    ['bloodstack','https://github.com/blood-stack'],
    ['Kevin Mok','https://kevin-mok.com/']
  ])
  assert.match(links[0][0],/aria-label="bloodstack[^"]*GitHub organization"/)
  assert.match(links[0][2],/<svg aria-hidden="true"/)
})

test('link previews declare the public Bullet artwork without running JavaScript',()=>{
  const head = readFileSync('web/index.html','utf8').split('</head>')[0]
  for (const tag of ['property="og:image"', 'name="twitter:image"']) {
    assert.ok(head.includes(tag+' content="https://bloodstack.dev/bullet/social-preview.png"'),tag)
  }
  assert.match(head,/name="twitter:card" content="summary_large_image"/)
  assert.match(head,/property="og:site_name" content="Bullet"/)
  for (const tag of ['property="og:description"','name="twitter:description"']) {
    assert.ok(head.includes(tag+' content="Hold a rooftop against five infected with one rifle and unlimited rounds; every lethal shot replays in slow motion."'),tag)
  }
  assert.match(head,/property="og:image:width" content="1280"/)
  assert.match(head,/property="og:image:height" content="640"/)
  assert.match(head,/property="og:image:alt" content="[^"]*60 FPS HUD/)
})

test('social preview artwork stays 1280x640 and small enough to share',()=>{
  const png = readFileSync('assets/social-preview.png')
  assert.deepEqual([...png.subarray(0,8)],[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])
  assert.equal(png.readUInt32BE(16),1280)
  assert.equal(png.readUInt32BE(20),640)
  assert.ok(png.length<1048576,'card under 1 MB, got '+png.length)
})
