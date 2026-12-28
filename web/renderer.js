import {vertex,fragment,shadow,fullscreen,sky,composite} from './shaders.js'

function program(gl,vs,fs) {
  const id = gl.createProgram()
  const shaders = [vs,fs].map((source,i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(id,shader)
    gl.deleteShader(shader)
    return shader
  })
  gl.linkProgram(id)
  if (!gl.getProgramParameter(id,gl.LINK_STATUS)) {
    throw Error(shaders.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(id))
  }
  const bindings = {id}
  for (let i=0; i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS); i++) {
    const {name} = gl.getActiveUniform(id,i)
    bindings[name] = gl.getUniformLocation(id,name)
  }
  return bindings
}

function camera(v) {
  const dx = v[3]-v[0], dy = v[4]-v[1], dz = v[5]-v[2]
  const h = Math.hypot(dx,dz), length = Math.hypot(h,dy)
  const x = dx/h, z = dz/h, y = dy/length
  return [-z,0,x, -x*y,h/length,-z*y, dx/length,y,dz/length]
}

// Group 24 spins around local Z and grows as it clears the bore. Project its
// actual end caps in framebuffer pixels so the wake also fits portrait screens.
export function projectWake(frame,basis,w,h,f,muzzle) {
  const {view:v,scene,instances:m}=frame
  if (!scene[24*4+3]) return null
  const j=scene[24*4+2]*16
  function project(x,y,z) {
    const dot=i=>basis[i]*(x-v[0])+basis[i+1]*(y-v[1])+basis[i+2]*(z-v[2])
    const scale=.5*h*f/Math.max(.045,dot(6))
    return [w*.5+dot(0)*scale,h*.5+dot(3)*scale,scale]
  }
  const cap=z=>project(m[j+12]+z*m[j+8],m[j+13]+z*m[j+9],m[j+14]+z*m[j+10])
  const [x,y,scale]=cap(.18), [tx,ty]=cap(-.18)
  const radius=.054*scale*Math.hypot(m[j+8],m[j+9],m[j+10])
  const span=Math.hypot(x-tx,y-ty)
  if (radius<1 || span<radius) return null
  let length=radius*11
  if (muzzle) {
    const [mx,my]=project(...muzzle)
    length=Math.min(length,((mx-x)*(x-tx)+(my-y)*(y-ty))/span)
    if (length<1) return null
  }
  return {base:[x,y],tip:[tx,ty],radius,length}
}

export function createRenderer(canvas,maps) {
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
  if (!gl) throw Error('WebGL2 unavailable')
  const world = program(gl,vertex,fragment)
  const shade = program(gl,vertex,shadow)
  const clouds = program(gl,fullscreen,sky)
  const finish = program(gl,fullscreen,composite)
  // Eight independent layers keep mip filtering away from atlas borders.
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
  const layers = maps.slice(0,2).map((image,i)=>{
    const side=image.width
    if (image.height!==8*side) throw Error('Invalid material layers')
    const tex=gl.createTexture(), type=gl.TEXTURE_2D_ARRAY
    gl.activeTexture(gl.TEXTURE1+i)
    gl.bindTexture(type,tex)
    gl.texImage3D(type,0,gl.RGBA8,side,side,8,0,gl.RGBA,gl.UNSIGNED_BYTE,image)
    gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(type)
    return tex
  })
  gl.activeTexture(gl.TEXTURE3)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,maps[2])
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.useProgram(clouds.id)
  gl.uniform1i(clouds.panorama,3)
  // The firing lane is flat, so a single projected mask covers all ground shadows.
  const shadowTarget=gl.createFramebuffer(), mask=gl.createTexture()
  gl.activeTexture(gl.TEXTURE4)
  gl.bindTexture(gl.TEXTURE_2D,mask)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,1024,2048)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mask,0)
  gl.useProgram(shade.id)
  gl.uniform1i(shade.shadowPass,1)
  gl.useProgram(world.id)
  gl.uniform1i(world.shadows,4)
  gl.uniform1i(world.surfaces,1)
  gl.uniform1i(world.normals,2)
  gl.activeTexture(gl.TEXTURE0)
  const maxFilter=anisotropy ? gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1
  let lastQuality
  const target = gl.createFramebuffer(), scene = gl.createTexture(), depth = gl.createRenderbuffer()
  gl.bindTexture(gl.TEXTURE_2D,scene)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  const vao = gl.createVertexArray()
  const instances = gl.createBuffer()
  let width, height, uploaded = false
  function upload(frame) {
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,frame.vertices,gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,frame.indices,gl.STATIC_DRAW)
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0)
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12)
    gl.vertexAttribPointer(2,2,gl.FLOAT,false,36,24)
    gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,36,32)
    for (let i=0; i<8; i++) gl.enableVertexAttribArray(i)
    gl.bindBuffer(gl.ARRAY_BUFFER,instances)
    for (let i=4; i<8; i++) gl.vertexAttribDivisor(i,1)
    uploaded = true
  }

  function batch(rows,group) {
    const j = group*4, count = rows[j+1], copies = rows[j+3]
    if (!count || !copies) return
    const offset = rows[j+2]*64
    for (let i=0; i<4; i++) gl.vertexAttribPointer(i+4,4,gl.FLOAT,false,64,offset+i*16)
    gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_INT,rows[j]*4,copies)
  }

  return function draw(frame,w,h,quality) {
    if (lastQuality!==quality && anisotropy) {
      const taps=Math.min(maxFilter,[8,4,2,1,1][quality])
      layers.forEach((_,i)=>{
        gl.activeTexture(gl.TEXTURE1+i)
        gl.texParameterf(gl.TEXTURE_2D_ARRAY,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,taps)
      })
      gl.activeTexture(gl.TEXTURE0)
      lastQuality=quality
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    if (width !== w || height !== h) {
      canvas.width = width = w
      canvas.height = height = h
      gl.viewport(0,0,w,h)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete scene framebuffer')
    }
    const v = frame.view, rows = frame.scene, aspect = w/h, basis = camera(v)
    const cinema = frame.launch || v[7]===1 || v[7]===2
    const f = Math.min(1,aspect/(v[7]===0 && !frame.launch ? .75 : 1))/Math.tan(v[6]*Math.PI/360)
    const flash = v[28]<0 ? 0 : Math.exp(-v[28]*21)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    for (const pass of [clouds,world]) {
      gl.useProgram(pass.id)
      gl.uniformMatrix3fv(pass.basis,false,basis)
      gl.uniform2f(pass.focal,f/aspect,f)
      gl.uniform1i(pass.quality,quality)
      if (pass===clouds) {
        gl.uniform1f(pass.time,v[9])
        gl.drawArrays(gl.TRIANGLES,0,3)
      }
    }
    gl.bindVertexArray(vao)
    if (!uploaded) upload(frame)
    gl.bufferData(gl.ARRAY_BUFFER,frame.instances,gl.STREAM_DRAW)
    if (quality<2) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget)
      gl.viewport(0,0,1024,2048)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(shade.id)
      for (const i of [1,2,3,4,5,6,7,8,9,11,16,17]) batch(rows,i)
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      gl.viewport(0,0,w,h)
      gl.useProgram(world.id)
    }
    gl.uniform1f(world.time,v[9]+v[8])
    gl.uniform3f(world.eye,v[0],v[1],v[2])
    let bore
    if (frame.launch) {
      const gun = rows[28*4+2]*16, m = frame.instances
      const muzzle = i=>m[gun+12+i]-.043*m[gun+4+i]-1.047*m[gun+8+i]
      const x=muzzle(0), y=muzzle(1), z=muzzle(2)
      bore=[x,y,z]
      const flare = .026*Math.max(0,1-3*Math.hypot(v[17]-x,v[18]-y,v[19]-z))
      gl.uniform3f(world.hit,x,y,z)
      gl.uniform4f(world.flash,flare,flare*.35,flare*.07,.009)
    } else {
      gl.uniform3f(world.hit,v[23],v[24],v[25])
      if (cinema) gl.uniform4f(world.flash,1.35*flash,.085*flash,.011*flash,.16)
      else gl.uniform4f(world.flash,.62*flash,.26*flash,.06*flash,.12)
    }
    gl.uniform1f(world.focus,Math.hypot(v[3]-v[0],v[4]-v[1],v[5]-v[2])+.55)
    gl.uniform1i(world.weapon,0)
    gl.uniform1f(world.nearZ,.045)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    for (let i=0; i<(frame.launch ? 32 : 28); i++) if (i!==23) batch(rows,i)
    batch(rows,33)
    gl.enable(gl.BLEND)
    gl.depthMask(false)
    batch(rows,23)
    batch(rows,32)
    gl.depthMask(true)
    gl.disable(gl.BLEND)

    if (!frame.launch && rows[28*4+3]) {
      const gun = 1/Math.tan(50*Math.PI/360)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(world.basis,false,[1,0,0,0,1,0,0,0,-1])
      gl.uniform2f(world.focal,gun/aspect,gun)
      gl.uniform1f(world.nearZ,.009)
      gl.uniform3f(world.eye,0,0,0)
      gl.uniform1i(world.weapon,1)
      for (let i=28; i<32; i++) batch(rows,i)
    }
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,quality<3 ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR)
    if (quality<3) gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(finish.id)
    gl.uniform1i(finish.quality,quality)
    gl.uniform1f(finish.flash,cinema ? flash : 0)
    gl.uniform1i(finish.cinema,+cinema)
    gl.uniform1f(finish.chase,frame.launch ? .28 : cinema && v[28]<0 ? 1 : 0)
    const wake=projectWake(frame,basis,w,h,f,bore)
    if (wake) {
      gl.uniform4f(finish.roundEnds,...wake.base,...wake.tip)
      gl.uniform3f(finish.wake,wake.radius,wake.length,v[9]+v[8])
    } else gl.uniform3f(finish.wake,0,0,0)
    const dx=v[23]-v[0], dy=v[24]-v[1], dz=v[25]-v[2]
    const dot = i => basis[i]*dx+basis[i+1]*dy+basis[i+2]*dz
    const scale = flash ? .5*f/Math.max(.01,dot(6)) : 0
    gl.uniform2f(finish.center,.5+scale*dot(0)/aspect,.5+scale*dot(3))
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}
