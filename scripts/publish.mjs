import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'

const {values} = parseArgs({options:{verify:{type:'boolean'},plain:{type:'boolean'}}})
const site = '../bloodstack'
const path = 'plans/prototype/bullet'
const files = ['index.html','style.css','main.js','runtime.js','controls.js','audio.js','renderer.js','shaders.js',
  'bullet.wasm','ruins.bin','surfaces.webp','normals.webp','sky.webp','wind.mp3','impact.mp3','social-preview.png',
  'favicon.svg','favicon-16.png','favicon-32.png','apple-touch-icon.png','icon-192.png','icon-maskable-512.png',
  'site.webmanifest','logo.svg','logo-compact.svg']
const source = name => readFileSync((name==='social-preview.png'?'assets/':'web/')+name)
const root = 'https://bloodstack.dev/bullet'
if (values.verify) {
  const entry = await fetch(root,{redirect:'manual'})
  assert.equal(new URL(entry.headers.get('location'),root).href,root+'/')
  await Promise.all(files.map(async name=>{
    const response = await fetch(root+'/'+(name==='index.html'?'':name))
    assert.equal(response.status,200,name)
    if (name==='bullet.wasm') assert.match(response.headers.get('content-type'),/^application\/wasm/)
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(source(name)),name+' differs')
  }))
  console.log((values.plain?'':'✅ ')+root+' matches all '+files.length+' release files')
} else {
  assert.equal(execFileSync('git',['-C',site,'status','--porcelain','--',path],{encoding:'utf8'}),'','Review pending site game changes before refreshing')
  execFileSync('pnpm',['test'],{stdio:'inherit'})
  mkdirSync(site+'/'+path,{recursive:true})
  for (const name of files) writeFileSync(site+'/'+path+'/'+name,source(name))
  console.log((values.plain?'':'📦 ')+files.length+' release files copied to '+site+'/'+path)
}
