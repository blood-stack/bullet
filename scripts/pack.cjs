// Offline conversion of the CC0 sources listed in docs/assets.md. No converter ships to clients.
const {readFileSync, writeFileSync, mkdirSync, existsSync} = require('node:fs')
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const {gzipSync} = require('node:zlib')
const {MeshoptSimplifier: simplify} = require('meshoptimizer')
const sharp = require('sharp')
const assert = require('node:assert/strict')
const cache = process.argv.slice(2).find(a=>a!=='--plain') || 'output/sources'
const plain = process.argv.includes('--plain')
const files = new Map()

function acquire() {
  mkdirSync(cache,{recursive:true})
  for (const line of readFileSync('scripts/sources.sha256','utf8').trim().split('\n')) {
    const [hash,name] = line.split('  ')
    const path = cache+'/'+name
    if (!existsSync(path)) {
      const slug = name.replace(/\.glb$|_(diff|nor_gl)\.jpg$/,'')
      const url = name==='sniper.glb' ? 'https://cdn.3dassets.dev/assets/32655/v1/model.glb'
        : name==='kloppenheim_06_puresky.jpg' ? 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/'+name
        : name.endsWith('.glb') ? 'https://mint.gg/free-3d-models/download/'+slug
        : 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+slug+'/'+name.replace('.jpg','_1k.jpg')
      console.error((plain?'':'↓ ')+name)
      const data = execFileSync('curl',['--fail','-sSL','--max-time','90',url],{maxBuffer:24*1024**2})
      assert.equal(createHash('sha256').update(data).digest('hex'),hash,'Source changed: '+name)
      writeFileSync(path,data)
    }
    const data = readFileSync(path)
    assert.equal(createHash('sha256').update(data).digest('hex'),hash,name)
    files.set(name,data)
  }
}

// The pinned GLBs have a single binary chunk, no skin and only translation/scale transforms.
function model(name) {
  const src=files.get(name+'.glb')
  const end=20+src.readUInt32LE(12)
  const gltf=JSON.parse(src.toString('utf8',20,end))
  const view=id=>{
    const v=gltf.bufferViews[id]
    return src.subarray(end+8+(v.byteOffset||0),end+8+(v.byteOffset||0)+v.byteLength)
  }
  const read=id=>{
    const a=gltf.accessors[id], bytes=view(a.bufferView)
    const count={SCALAR:1,VEC2:2,VEC3:3}[a.type]
    const [size,get] = {5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],
      5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']}[a.componentType]
    const stride=gltf.bufferViews[a.bufferView].byteStride || size*count
    return Float32Array.from({length:a.count*count},(_,i)=>{
      const offset=(a.byteOffset||0)+Math.floor(i/count)*stride+i%count*size
      return bytes[get](offset)/(a.normalized ? 32767 : 1)
    })
  }
  const pieces=[]
  function visit(idx,t) {
    const node=gltf.nodes[idx]
    assert.ok(!node.rotation && !node.matrix)
    const center=t.map((x,i)=>x+(node.translation?.[i]||0))
    if (node.mesh!==undefined) {
      const p=gltf.meshes[node.mesh].primitives[0], a=p.attributes
      const xyz=read(a.POSITION).map((x,i)=>x*(node.scale?.[i%3]||1)+center[i%3])
      pieces.push({mesh:node.mesh,xyz,normal:read(a.NORMAL),uv:a.TEXCOORD_0===undefined?null:read(a.TEXCOORD_0),
        indices:Uint32Array.from(read(p.indices)),material:p.material})
    }
    for (const child of node.children||[]) visit(child,center)
  }
  for (const id of gltf.scenes[0].nodes) visit(id,[0,0,0])
  return {pieces,maps:(gltf.images||[]).map(im=>view(im.bufferView))}
}

const groups=new Map()
function bake(group,material,piece,budget=Infinity) {
  const {xyz,uv,normal}=piece
  let idx=piece.indices
  if (idx.length>budget*3) {
    ;[idx]=simplify.simplifyWithAttributes(idx,xyz,3,uv,2,[.05,.05],null,budget*3,.15,['Prune','Permissive'])
  }
  const vertices=[], triangles=[], used=new Map()
  for(const i of idx) {
    if(!used.has(i)) {
      const [x,y,z]=xyz.subarray(i*3,i*3+3)
      const [nx,ny,nz]=normal.subarray(i*3,i*3+3)
      let pos=[x,y,z], norm=[nx,ny,nz], tone=255
      if (material===22) {
        // Point down -Z. Align the imported receiver and bolt with the Blood optic and hands.
        pos=[-(x+.0397166)*1.25,(y-.20444)*1.23,-(z+.3575)]
        norm=[-nx,ny,-nz]
        tone=[79,158,43,52,50][piece.material]
      } else if(material===15 || material===16) {
        // Bring the head centre onto the same hit volume for both body types.
        const head=Math.min(1,Math.max(0,(y-.50)*4.2)) * Math.min(1,Math.max(0,(.26-Math.abs(x))*8))
        const offset=material===15?.162:.200
        pos=[x*(3.72+head*1.04),(y+.948)*2.90+head*(y-.7)*.98,
          (z-offset*head)*3.42+head*(z-offset)*.87]
      } else pos[1]-=piece.low
      const data=Buffer.alloc(16)
      for(let j=0;j<3;j++) {
        data.writeUInt16LE(Math.round(pos[j]*4096)+32768,j*2)
        data[10+j]=Math.round(norm[j]*127)+128
      }
      for(let j=0;j<2;j++) data.writeUInt16LE(Math.round(Math.max(0,Math.min(1,uv?.[i*2+j]||0))*65535),6+j*2)
      data[13]=material
      data[14]=tone
      used.set(i,vertices.length)
      vertices.push(data)
    }
    triangles.push(used.get(i))
  }
  const g=groups.get(group)||{indices:[],vertices:[]}
  for(const i of triangles) g.indices.push(i+g.vertices.length)
  g.vertices.push(...vertices)
  groups.set(group,g)
}

async function build() {
  acquire()
  await simplify.ready
  const atlas=['burned_ground_01','rusty_metal_02','broken_wall'].map(name=>['diff','nor_gl'].map(k=>files.get(name+'_'+k+'.jpg')))
  for(const [name,g,m,budget] of [
    ['scary-monster-creature',8,15,8100],['shambling-zombie-character',9,16,6400],
    ['destroyed-building-ruins',1,17,3500],['ruined-gothic-abbey',2,18,4100],
    ['wrecked-crashed-car',3,19,2250],['gravel-pile',5,20,380],['volcanic-lava-rock',6,21,440]
  ]) {
    const {pieces:[p],maps}=model(name)
    p.low=Math.min(...p.xyz.filter((_,i)=>i%3===1))
    bake(g,m,p,budget)
    if(m<=16) bake(g+8,m,p,1450)
    if(m<=19) atlas.push([maps[0],maps[2]])
  }
  for(const p of model('sniper').pieces) bake(p.mesh===7?29:28,22,p)
  const parts=[Buffer.from('BLT1')]
  for(let g=0;g<32;g++) {
    const {indices,vertices}=groups.get(g)||{indices:[],vertices:[]}
    assert.ok(vertices.length<65536 && indices.length%3===0)
    const header=Buffer.alloc(8)
    header.writeUInt32LE(vertices.length)
    header.writeUInt32LE(indices.length,4)
    parts.push(header,...vertices,Buffer.from(Uint16Array.from(indices).buffer))
    if(indices.length%2) parts.push(Buffer.alloc(2))
    if(indices.length) console.log((plain?'':'◆ ')+'Group '+g+' · '+vertices.length+' vertices · '+indices.length/3+' triangles')
  }
  const packed=gzipSync(Buffer.concat(parts),{level:9})
  writeFileSync('web/ruins.bin',packed)
  console.log((plain?'':'✓ ')+'Meshes '+packed.length+' bytes')
  const sky=await sharp(files.get('kloppenheim_06_puresky.jpg')).resize(3072,1536)
    .extract({left:0,top:0,width:3072,height:768}).webp({quality:84}).toFile('web/sky.webp')
  console.log((plain?'':'✓ ')+'Sky '+sky.size+' bytes')
  for(const [id,name] of ['surfaces','normals'].entries()) {
    const size=id?384:512
    const tiles=await Promise.all(atlas.map(async (maps,i)=>({
      input:await sharp(maps[id]).resize(size,size).png().toBuffer(),left:0,top:size*i
    })))
    const result=await sharp({create:{width:size,height:size*tiles.length,channels:3,background:'black'}})
      .composite(tiles).webp({quality:id?69:76,effort:6}).toFile('web/'+name+'.webp')
    console.log((plain?'':'✓ ')+name+' '+result.size+' bytes')
  }
}
build().catch(error=>{console.error(error);process.exitCode=1})
