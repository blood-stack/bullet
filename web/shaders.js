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
const vec3 ember = vec3(1.,.129,.022);
const vec3 red = vec3(1.,.009,.003);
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
  float bank = exp(-abs(ray.y)*5.8);
  float heat = .46+.54*max(0.,-ray.z);
  return mix(vec3(.004,.002,.003),vec3(.115,.010,.005)*heat,bank);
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
  vec3 moon = normalize(vec3(.008,.157,-1.));
  float d = length(ray-moon);
  float glow = .004/(.004+d*d) + 1.1*(1.-smoothstep(.030,.031,d));
  glow *= .18+.82*smoothstep(.025,.027,d);
  color = encode(haze(ray)*(.5+clouds) + vec3(1.,.13,.012)*glow*(1.-smoothstep(.33,.89,clouds)));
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
  float seed = floor(grid.y) + 11.*floor(p.z/25.) + step(0.,p.x)*7.;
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
  vec3 tint = mix(red,vec3(1.,.3,.062),step(.64,hash(floor(cell/vec2(6.,12.)))));
  return tint*pane*step(.71,lit)*(.02+.21*lit)*abs(1.-N.y*N.y);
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
  float streaks = exp(-1.2*studs)*(.4+.38*sin(q.y*.7));
  float slick = smoothstep(.18,.75,pool+ripple*.4);
  float seams = step(.025,min(abs(mod(q.x,4.)-2.),abs(mod(q.y,6.)-3.)));
  vec3 reflection = mix(ember,red,smoothstep(-7.,5.,q.x))*(signs*.68+streaks*.19);
  float furnace = exp(-.12*abs(q.x+2.8*ripple))*smoothstep(0.,90.,-q.y);
  reflection += vec3(.22,.026,.009)*furnace;
  return (reflection + vec3(.006,.004,.004))*(.2+slick*.9+grain*.4+ripple*.23)*
    (.47+.53*seams)*(1.-smoothstep(.1,.95,V.y));
}
void main() {
  int m = material;
  if (m==10) {
    color = vec4(.005,.01,.015,.84*(1.-smoothstep(.04,.5,length(st-.5))));
    return;
  }
  if (m==12) {
    color = vec4(.69,.47,.36,.18);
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
    base *= 1.+grain*.34+ridges*(flesh?.95:.38);
    if (flesh || m==6) {
      float tissue = noise(tex*13. + ridges*.24);
      base *= .28+1.08*tissue;
      base *= mix(vec3(.42,.12,.09),vec3(1.),smoothstep(.014,.078,abs(tissue-.31)));
    }
    N = normalize(N+vec3(ridges,grain,0.)*(flesh?.21:.08));
  }
  float edge = pow(1.-clamp(dot(N,V),0.,1.),3.);
  float rough = metal ? .18 : (flesh || m==7 ? .26 : .52);
  vec3 spec = metal ? mix(vec3(.14),base,.68) : vec3(hero?.046:.018);
  vec3 albedo = base*(metal?.44:1.);
  vec3 light = albedo*mix(vec3(.035,.012,.009),vec3(.17,.105,.09),N.y*.5+.5);
  vec3 key = normalize(vec3(-.57,.78,.14));
  light += vec3(.54,.38,.31)*lamp(N,V,key,albedo,spec,rough);
  if (hero) {
    vec3 backlight = normalize(vec3(-.64,.4,-.65));
    light += 1.5*ember*lamp(N,V,backlight,albedo,spec,rough);
    light += 1.75*red*lamp(N,V,normalize(vec3(.91,.09,-.47)),albedo,spec,rough);
    light += mix(ember,red,smoothstep(-.3,.3,N.x))*edge*(metal?.21:.26);
    if (metal) {
      vec3 r = reflect(-V,N);
      float strip = pow(max(0.,1.-abs(r.y-.52)),30.);
      float rim = pow(max(0.,1.-abs(r.x+.57)),22.);
      if (m==8) {
        float groove = .87 + .13*sin(local.z*1990.+grain*.87);
        light = (.26*light+base*(.13+.2*N.y))*groove;
        light += vec3(1.,.63,.28)*(strip*1.6+rim*.32+.5*max(0.,r.y));
        light += vec3(.99,.67,.4)*.13*pow(max(0.,1.-abs(r.y+.46)),10.);
      } else {
        light *= vec3(.5,.74,.82);
        light += vec3(.32,.31,.31)*(strip*.72+.14*max(0.,r.y)) + red*rim*.27;
        light *= .35+.65*smoothstep(-.82,.34,N.y);
      }
    }
    if (m==7) {
      vec2 lens = vec2(local.x,local.y-.105)/.046;
      float radius = length(lens);
      vec2 q = lens*(1.+.75*radius*radius);
      float horizon = .16+.4*hash(vec2(floor(12.*q.x),3.));
      float buildings = smoothstep(horizon-.04,horizon+.03,q.y+.15*q.x);
      float shine = exp(-10.*length(lens+vec2(.43,-.59)));
      light = vec3(.007,.004,.006)+red*(.025+.14*radius*radius*radius);
      light += vec3(.9,.23,.07)*shine+ember*.19*buildings*(1.-smoothstep(.1,.84,q.y));
      light += red*.28*pow(max(0.,1.-abs(q.y+.48*q.x-.1)),24.);
    }
    if (m==11) light += base*.32;
    if (m==5 || m==6) {
      light += vec3(.16,.09,.056)*max(0.,N.y)*(.25+edge);
      light += vec3(.32,.027,.004)*pow(max(0.,dot(N,normalize(vec3(-.32,.15,-.89)))),2.);
    }
  } else {
    light += mix(ember,red,smoothstep(-2.,2.,p.x))*base*.19;
    if (m==1 && N.y>.7) light = .14*light+road(V,grain);
    if (m==2) light += facade(N);
    if (m==3) light = base * (p.y<6. && p.y>2. ? 3.6 : .75);
    if (m==14) {
      float frame = step(.479,max(abs(st.x-.5),abs(st.y-.5)));
      float lit = .36+.51*hash(floor(p.xz/24.));
      light = base*(.007+max(frame,glyph(st))*lit)*(.92+.08*sin(st.y*410.));
    }
  }
  if (!weapon) {
    vec3 delta = p-hit;
    light += vec3(1.,.063,.008)*flash*1.35/(.16+dot(delta,delta));
    float fog = 1.-exp(-max(dist-12.,0.)*.0039);
    if (m==3 || m==14 || hero) fog *= .42;
    vec3 mist = haze(-V);
    if (m==1) fog *= .42;
    if (m==2 || m==13 || m==1) {
      float smoke = smoothstep(62.,180.,dist)*exp(-abs(p.y-4.)*.077);
      mist += vec3(.35,.067,.019)*smoke*(.45+.55*noise(p.xy*.12+p.z*.032));
    }
    light = mix(light,mist,fog);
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
    image += halo*.14;
  }
  float rush = chase*.045+flash*.14;
  if(rush>.001 && quality<4) {
    vec3 streak = vec3(0.);
    for (int i=1;i<=5;i++) streak += decode(textureLod(scene,uv-delta*rush*float(i)*.2,0.).rgb);
    image = mix(image,streak*.2,smoothstep(.09,.47,length(delta))*.84);
  }
  image += flash*vec3(.51,.035,.007)*exp(-length(delta)*4.);
  vec2 q = uv*2.-1.;
  image *= 1.-.35*dot(q,q);
  image *= .86;
  vec3 mapped = image*(2.51*image+.03)/(image*(2.43*image+.59)+.14);
  color = vec4(sqrt(clamp(mapped,0.,1.))+(hash(gl_FragCoord.xy)-.5)*.011,1.);
}`
