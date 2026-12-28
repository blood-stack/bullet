export const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 paint;
layout(location=4) in mat4 model;
uniform vec3 eye;
uniform mat3 basis;
uniform vec2 focal;
uniform float nearZ;
out vec3 p, n, local, pigment;
out vec2 st;
flat out int material;
void main() {
  local = position;
  p = (model * vec4(position,1.)).xyz;
  mat3 m = mat3(model);
  n = normalize(m * (normal / max(vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])),vec3(1e-12))));
  st = uv;
  pigment = paint.rgb * paint.rgb;
  material = int(paint.a*255.+.5);
  vec3 v = (p-eye)*basis;
  gl_Position = vec4(v.xy*focal, v.z*(1.+2.*nearZ/600.)-2.*nearZ,v.z);
}`

export const fullscreen = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`

const common = `
precision highp float;
out vec4 color;
uniform mat3 basis;
uniform vec2 focal;
uniform float time;
uniform int quality;
const vec3 cyan = vec3(.035,.72,1.);
const vec3 red = vec3(1.,.026,.085);
float hash(vec2 p) {
  vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 haze(vec3 ray) {
  float bank = exp(-abs(ray.y)*4.);
  return mix(vec3(.007,.012,.049), mix(vec3(.018,.23,.32),vec3(.26,.055,.11),
    smoothstep(-.55,.55,ray.x)),bank);
}
// Square-root encoding keeps headroom for neon on RGBA8 devices.
vec4 encode(vec3 light) { return vec4(sqrt(max(light,vec3(0.)))*.5,1.); }
`

export const sky = `#version 300 es
${common}
in vec2 uv;
void main() {
  vec3 ray = normalize(basis * vec3((2.*uv-1.)/focal,1.));
  vec2 p = ray.xz/(.22+max(ray.y,0.)) + vec2(time*.008,0.);
  float clouds = noise(p*2.)*.65 + noise(p*5.)*.35;
  if (quality < 3) clouds += .14*noise(p*17.);
  vec3 moon = normalize(vec3(-.26,.25,-1.));
  float d = length(ray-moon);
  float glow = .02/(.01+d*d) + 1.8*(1.-smoothstep(.037,.039,d));
  color = encode(haze(ray)*(.5+clouds) + vec3(.40,.82,1.)*glow*(1.-smoothstep(.33,.89,clouds)));
}`

export const fragment = `#version 300 es
${common}
in vec3 p, n, local, pigment;
in vec2 st;
flat in int material;
uniform vec3 eye, hit;
uniform float flash;
uniform bool weapon;
uniform float focus;

vec3 lamp(vec3 N, vec3 V, vec3 L, vec3 base, vec3 spec, float rough) {
  vec3 H = normalize(L+V);
  float nh = max(dot(N,H),0.), nl = max(dot(N,L),0.), nv = max(dot(N,V),0.);
  float a = rough*rough, k = rough*.5;
  float d = nh*nh*(a-1.)+1.;
  vec3 fresnel = spec+(1.-spec)*pow(1.-max(0.,dot(H,V)),5.);
  return nl*(base + fresnel*a/(12.57*d*d*mix(nl,1.,k)*mix(nv,1.,k)));
}
float glyph(vec2 uv) {
  vec2 grid = uv*vec2(1.,4.);
  vec2 q = fract(grid);
  vec2 c = floor(q*7.);
  float seed = floor(grid.y);
  float stroke = max(step(.53,hash(vec2(c.x,seed)))*mod(c.x,2.),
                     step(.43,hash(vec2(seed+31.,c.y)))*mod(c.y,2.));
  return stroke*step(.1,min(q.x,q.y))*step(max(q.x,q.y),.9);
}
vec3 facade(vec3 N) {
  vec2 q = vec2(abs(N.x)>.5?p.z:p.x,p.y)/vec2(1.9,3.1);
  vec2 cell = floor(q);
  float lit = hash(cell+floor(p.xz*.04));
  vec2 window = abs(fract(q)-.5);
  float pane = step(max(window.x*2.5,window.y*4.),1.);
  vec3 tint = mix(cyan,vec3(1.,.35,.14),step(.84,hash(floor(cell/vec2(6.,12.)))));
  return tint*pane*step(.62,lit)*(.12+.62*lit)*abs(1.-N.y*N.y);
}
vec3 road(vec3 V, float grain) {
  // Mirror the paired banks of signals across the rain-disturbed road.
  vec2 q = p.xz;
  float ripple = noise(q*vec2(1.7,11.))-.5;
  float pool = noise(q*.54);
  vec2 mirror = q-V.xz*9./max(V.y,.025);
  mirror += (grain+2.*ripple)*vec2(5.,11.);
  float stripe = abs(mod(mirror.y+24.+13.5,27.)-13.5);
  float signs = exp(-.15*abs(abs(mirror.x)-37.)-.16*stripe);
  float studs = abs(abs(q.x+ripple*.76)-9.);
  studs = min(studs,abs(abs(q.x+ripple)-22.));
  float reflection = signs + exp(-1.3*studs)*(.45+.42*sin(q.y*.7));
  vec3 tint = mix(cyan,red,smoothstep(-4.,4.,q.x));
  return (tint*reflection + vec3(.028,.095,.14)*(.5+pool))*
         (.45+pool+grain*.6+ripple*.7)*(1.-smoothstep(.1,.95,V.y));
}
void main() {
  int m = material;
  if (m==10) {
    color = vec4(.005,.01,.015,.84*(1.-smoothstep(.04,.5,length(st-.5))));
    return;
  }
  if (m==12) {
    color = vec4(.53,.77,.91,.24);
    return;
  }
  vec3 V = normalize(eye-p), N = normalize(n);
  float dist = length(eye-p);
  vec3 base = pigment;
  bool flesh = m==5 || m==11;
  bool metal = m==4 || m==8;
  bool hero = flesh || metal || m==6 || m==9 || m==7;
  vec2 surface = local.xy+local.z*vec2(.56,.81);
  float grain = 0.;
  if (quality<4 && (hero || m==1 || m==13)) {
    vec2 tex = m==1 ? p.xz : surface;
    float freq = weapon ? 760. : (hero ? 95. : 7.);
    grain = noise(tex*freq)-.5;
    float ridges = noise(tex*vec2(1.,.12)*freq + grain*.53)-.5;
    base *= 1.+grain*.28+ridges*(flesh?.65:.24);
    N = normalize(N+vec3(ridges,grain,0.)*(flesh?.21:.08));
  }
  float edge = pow(1.-clamp(dot(N,V),0.,1.),3.);
  float rough = metal ? .18 : (flesh || m==7 ? .26 : .52);
  vec3 spec = metal ? mix(vec3(.27),base,.68) : vec3(hero?.058:.025);
  vec3 albedo = base*(metal?.56:1.);
  vec3 light = albedo*mix(vec3(.095,.09,.15),vec3(.37,.5,.68),N.y*.5+.5);
  light += vec3(.91,.92,1.)*lamp(N,V,normalize(vec3(-.35,.79,.58)),albedo,spec,rough);
  vec3 rim = mix(cyan,red,smoothstep(-.3,.3,N.x));
  if (hero) {
    light += 2.1*cyan*lamp(N,V,normalize(vec3(-.91,.34,-.31)),albedo,spec,rough);
    light += 2.6*red*lamp(N,V,normalize(vec3(.81,.19,-.63)),albedo,spec,rough);
    light += rim*edge*(metal?.85:.48);
    if (metal) {
      vec3 r = reflect(-V,N);
      float strip = pow(max(0.,1.-abs(r.y-.46)),18.);
      light += (m==8 ? vec3(1.,.54,.13) : vec3(.42,.65,.76))*(strip*2.4+.25*max(0.,r.y));
    }
    if (m==7) {
      vec2 lens = st-.5;
      float shine = 1.-smoothstep(.005,.14,length(lens+vec2(.21,.24)));
      light = mix(vec3(.009,.014,.038),vec3(.03,.49,.57),smoothstep(.21,.5,length(lens)));
      light += vec3(.5,.81,1.)*shine + red*.6*pow(max(0.,1.-abs(lens.y+.6*lens.x-.1)),14.);
    }
    if (m==11) light += base*.62;
  } else {
    light += mix(cyan,red,smoothstep(-2.,2.,p.x))*base*.43;
    if (m==1 && N.y>.7) light += road(V,grain);
    if (m==2) light += facade(N);
    if (m==3) light = base*3.2;
    if (m==14) {
      float frame = step(.474,max(abs(st.x-.5),abs(st.y-.5)));
      light = base*(.11+max(frame,glyph(st))*2.75)*(.91+.09*sin(st.y*410.));
    }
  }
  if (!weapon) {
    vec3 delta = p-hit;
    light += vec3(1.,.18,.024)*flash*4./(.15+dot(delta,delta));
    float fog = 1.-exp(-max(dist-7.,0.)*.0052);
    if (m==3 || m==14 || hero) fog *= .58;
    light = mix(light,haze(-V),fog);
  }
  color = encode(light);
  color.a = smoothstep(focus,focus+3.,dist);
}`

export const composite = `#version 300 es
${common}
in vec2 uv;
uniform sampler2D scene;
uniform float flash, chase;
uniform bool cinema;
uniform vec2 center;
vec3 decode(vec3 c) { return c*c*4.; }
vec3 glow(vec2 d,float mip) {
  vec3 c = decode(textureLod(scene,uv+d,mip).rgb);
  return max(c-.21,vec3(0.));
}
void main() {
  vec2 delta = uv-center;
  vec4 source = textureLod(scene,uv,0.);
  vec3 image = decode(source.rgb);
  if (quality<3) {
    if (cinema) image = mix(image,decode(textureLod(scene,uv,2.).rgb),source.a*.93);
    vec2 px = 1./vec2(textureSize(scene,0));
    vec3 halo = glow(vec2(0),3.);
    for(int i=0;i<4;i++){
      vec2 dir = vec2(i<2?-1.:1.,i%2==0?-1.:1.);
      halo += glow(dir*px*5.,3.);
      if(quality==0) halo += glow(dir*px*17.,5.);
    }
    image += halo*.17;
  }
  float rush = chase*.045+flash*.14;
  if(rush>.001 && quality<4) {
    vec3 streak = vec3(0.);
    for (int i=1;i<=5;i++) streak += decode(textureLod(scene,uv-delta*rush*float(i)*.2,0.).rgb);
    image = mix(image,streak*.2,smoothstep(.09,.47,length(delta))*.84);
  }
  image += flash*vec3(.92,.28,.085)*exp(-length(delta)*4.);
  vec2 q = uv*2.-1.;
  image *= 1.-.26*dot(q,q);
  image *= 1.15;
  vec3 mapped = image*(2.51*image+.03)/(image*(2.43*image+.59)+.14);
  color = vec4(sqrt(clamp(mapped,0.,1.))+(hash(gl_FragCoord.xy)-.5)*.011,1.);
}`
