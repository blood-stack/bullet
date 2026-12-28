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
uniform bool shadowPass;
out vec3 p, n, local, pigment;
out vec2 st;
flat out int material;
void main() {
  local = position;
  material = int(paint.a*255.+.5);
  vec3 posed = position, N = normal;
  if (material==15 || material==16) {
    // Collapse the severed head into the neck in both the color and shadow passes.
    if (model[3].w<0. && local.y>4.38) {
      local = vec3(0.,4.36,0.);
      posed = local;
    }
    // Soft shoulder and hip weights share the existing Blood stride and recoil clock.
    float side = sign(local.x), stride = side*model[0].w;
    float arm = smoothstep(.70,1.10,abs(local.x))*smoothstep(1.10,1.87,local.y);
    float leg = (1.-arm)*(1.-smoothstep(1.84,2.70,local.y));
    float head = smoothstep(4.27,4.91,local.y);
    float sway = model[1].w, shock = model[2].w;
    float angle = arm*(-.38+.33*stride-.28*shock) - leg*.32*stride + head*(.046*sway-.36*shock);
    float c=cos(angle), s=sin(angle);
    mat2 joint=mat2(c,s,-s,c);
    vec2 pivot=mix(vec2(2.27,0.),vec2(4.14,-.18),arm+head);
    posed.yz=joint*(posed.yz-pivot)+pivot;
    N.yz=joint*N.yz;
    float foot=leg*(1.-smoothstep(.18,1.27,local.y));
    posed.y=mix(posed.y,local.y+.105*max(0.,stride),foot);
    posed.x+=smoothstep(1.3,4.8,local.y)*.049*sway;
    posed.y+=.07*(1.-leg)*(abs(stride)-.5);
    posed.z-=.32*shock*smoothstep(2.7,5.,local.y);
  }
  p = (model * vec4(posed,1.)).xyz;
  if (shadowPass) {
    gl_Position=vec4((p.xz+vec2(.94,2.67)*p.y+vec2(0.,110.))/vec2(54.,112.),0.,1.);
    return;
  }
  mat3 m = mat3(model);
  n = normalize(m * (N / max(vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])),vec3(1e-12))));
  st = uv;
  pigment = paint.rgb * paint.rgb;
  if (material==15 || material==16) pigment = mix(vec3(1.,.66,.48),vec3(.55,.28,.21),abs(model[3].w+.5)-.5);
  vec3 v = (p-eye)*basis;
  gl_Position = vec4(v.xy*focal, v.z*(1.+2.*nearZ/600.)-2.*nearZ,v.z);
}`

export const shadow = `#version 300 es
precision mediump float;
out vec4 color;
void main() { color=vec4(1.); }`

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
  float bank = exp(-abs(ray.y)*8.3);
  float heat = .46+.54*max(0.,-ray.z);
  return mix(vec3(.009,.0025,.006),vec3(.16,.046,.033)*heat,bank);
}
// Square-root encoding keeps headroom for firelight on RGBA8 devices.
vec4 encode(vec3 light) { return vec4(sqrt(max(light,vec3(0.)))*.5,1.); }
`

export const sky = `#version 300 es
${common}
in vec2 uv;
uniform sampler2D panorama;
void main() {
  vec3 ray = normalize(basis * vec3((2.*uv-1.)/focal,1.));
  vec2 coord=vec2(.606+atan(ray.x,-ray.z)/6.28318+time*.00018,1.-asin(clamp(ray.y,0.,1.))*.63662);
  vec3 photo=texture(panorama,coord).rgb;
  float clouds=smoothstep(.40,1.,dot(photo,vec3(.45,.45,.10)));
  float d=length(ray-normalize(vec3(-.012,.105,-1.)));
  float corona = exp(-abs(d-.036)*106.);
  float ring = 1.-smoothstep(.0006,.0025,abs(d-.036));
  float fire = .0045/(.003+d*d);
  vec3 sky=mix(vec3(.012,.008,.014),vec3(.42,.083,.041),clouds*clouds);
  sky += vec3(1.,.156,.037)*(fire+.25*exp(-abs(ray.y)*7.))*(.23+clouds*.77);
  if (quality<3) sky*=.77+.41*noise(ray.xy*22.+time*.02);
  sky += vec3(.92,.098,.011)*corona*.6+vec3(2.6,.75,.14)*ring;
  sky *= .009+.991*smoothstep(.0325,.0357,d);
  sky=mix(haze(ray),sky,smoothstep(0.,.078,ray.y));
  color=encode(sky);
}`

export const fragment = `#version 300 es
${common}
in vec3 p, n, local, pigment;
in vec2 st;
flat in int material;
uniform vec3 eye, hit;
uniform vec4 flash;
uniform bool weapon;
uniform float focus;
uniform highp sampler2DArray surfaces, normals;
uniform sampler2D shadows;

vec3 lamp(vec3 N, vec3 V, vec3 L, vec3 base, vec3 spec, float rough) {
  vec3 H = normalize(L+V);
  float nh = max(dot(N,H),0.), nl = max(dot(N,L),0.), nv = max(dot(N,V),0.);
  float a = rough*rough, k = rough*.5;
  float d = nh*nh*(a-1.)+1.;
  vec3 fresnel = spec+(1.-spec)*pow(1.-max(0.,dot(H,V)),5.);
  return nl*(base + fresnel*a/(12.57*d*d*mix(nl,1.,k)*mix(nv,1.,k)));
}
vec3 detail(vec3 N, vec2 uv, float layer, float strength) {
  // Derive tangent space from the actual projected triangles, including sloped rubble.
  vec3 a=dFdx(p), b=dFdy(p);
  vec2 ta=dFdx(uv), tb=dFdy(uv);
  vec3 u=cross(b,N), v=cross(N,a);
  vec3 T=u*ta.x+v*tb.x, B=u*ta.y+v*tb.y;
  float scale=inversesqrt(max(1e-15,max(dot(T,T),dot(B,B))));
  vec3 delta=texture(normals,vec3(uv,layer)).xyz*2.-1.;
  return normalize(N+strength*(T*delta.x+B*delta.y)*scale);
}
vec3 floorLight(vec3 base, vec3 V, vec3 N) {
  vec2 q=p.xz;
  float patchiness=noise(q*.21)+.23*noise(q*.89);
  float scar=abs(noise(q*.14+noise(q*.44)*.3)-.515);
  float small=1.-smoothstep(.004,.026,scar);
  float magma=small*smoothstep(.57,.77,noise(q*.28))*.088;
  float wet=smoothstep(.46,.83,patchiness);
  vec3 R=reflect(-V,N);
  float streak=exp(-abs(R.x+.01)*10.)*max(0.,-R.z);
  float trail=smoothstep(.04,.34,abs(N.z));
  float shade=0.;
  vec2 uv=(q+vec2(0.,110.))/vec2(108.,224.)+.5;
  if (quality<2 && all(lessThan(abs(uv-.5),vec2(.499)))) shade=texture(shadows,uv).r;
  float patches=noise(q*.063)+noise(q*.33)*.42;
  float soot=smoothstep(.53,1.01,patches+.11*noise(q*2.1));
  base*=mix(vec3(.55,.41,.36),vec3(1.3,1.26,1.30),soot);
  if(quality<3) base*=.59+texture(surfaces,vec3(q.yx*.073,2.)).rgb*.80;
  vec3 lit=base*(.42+patches*.72)*vec3(.95,.73,.65)*(.23+.77*max(0.,dot(N,normalize(vec3(-.18,.65,-1.)))));
  lit+=vec3(.53,.087,.026)*streak*(.07+.93*wet)*(.08+.92*trail);
  return lit*mix(1.,.16,shade)+vec3(1.,.09,.01)*magma;
}
void main() {
  int m = material;
  if (m==10) {
    color = vec4(.005,.01,.015,.84*(1.-smoothstep(.04,.5,length(st-.5))));
    return;
  }
  if (m==12) {
    color = vec4(.97,.41,.09,.62);
    return;
  }
  vec3 V = normalize(eye-p), N = normalize(n);
  float dist = length(eye-p);
  vec3 base = pigment;
  bool undead = m==15 || m==16;
  bool architecture = m>=17 && m<=21;
  bool flesh = m==5 || m==11 || undead;
  bool metal = m==4 || m==8 || m==22;
  vec2 texUV = st;
  float layer = -1.;
  if (m==1) { texUV=p.xz*.19+noise(p.xz*.11)*.15; layer=0.; }
  if (m==25) { texUV=(p.xy+p.z*vec2(.27,-.54))*.055; layer=2.; }
  if (m==13 || m==20 || m==21) {
    texUV = abs(N.y)>.6 ? p.xz : (abs(N.z)>.55 ? p.xy : p.zy);
    texUV *= .16;
    layer= m==20 ? 0. : 2.;
  }
  if (m>=15 && m<=19) layer=float(m-12);
  if (metal || m==9 || m==6 || m==5 || m==11) {
    texUV = local.xy+local.z*vec2(.68,.46);
    texUV *= weapon || m==8 ? 5.3 : .97;
    layer=1.;
  }
  vec3 texel=vec3(1.);
  if (layer>=0.) {
    texel=texture(surfaces,vec3(texUV,layer)).rgb;
    if (quality<3) N=detail(N,texUV,layer,undead?.8:(metal?.24:.94));
    if (undead) {
      float ash = dot(texel,vec3(.3,.54,.16));
      base *= mix(vec3(.084,.012,.009),vec3(.66,.211,.137),smoothstep(.09,.89,ash));
      base *= .37+1.32*texel;
      if (m==16) base *= mix(vec3(1.),vec3(.44,.69,.8),smoothstep(.03,.18,texel.b-texel.r));
    } else if (architecture && m<=19) base=texel*texel*vec3(.49,.35,.28);
    else if (m==1 || m==20 || m==21) base=texel*texel*vec3(.84,.76,.68);
    else base *= .45+1.15*texel;
  }
  bool hero = flesh || metal || m==6 || m==9 || m==7;
  vec2 surface = local.xy+local.z*vec2(.56,.81);
  float grain = 0.;
  if (quality<4 && (hero || m==13)) {
    vec2 tex = surface;
    float freq = weapon ? 760. : (hero ? 95. : 7.);
    grain = noise(tex*freq)-.5;
    float ridges = noise(tex*vec2(1.,.12)*freq + grain*.53)-.5;
    base *= 1.+grain*.34+ridges*(flesh?.95:.38);
    if (flesh || m==6) {
      float tissue = noise(tex*13. + ridges*.24);
      base *= .45+1.01*tissue;
      base *= mix(vec3(.42,.12,.09),vec3(1.),smoothstep(.014,.078,abs(tissue-.31)));
    }
    N = normalize(N+vec3(ridges,grain,0.)*(flesh?.21:.08));
  }
  if (m==9) {
    float weave=sin(surface.x*1720.)*sin(surface.y*1820.);
    base*=.86+.14*weave;
  }
  float edge = pow(1.-clamp(dot(N,V),0.,1.),3.);
  float rough = metal ? .22+.14*texel.g : (flesh || m==7 ? .34 : .65);
  vec3 spec = metal ? mix(vec3(.14),base,.68) : vec3(hero?.046:.018);
  vec3 albedo = base*(metal?.44:1.);
  vec3 light = albedo*mix(vec3(.035,.012,.009),vec3(.17,.105,.09),N.y*.5+.5);
  vec3 key = normalize(vec3(-.57,.78,.14));
  light += vec3(.54,.38,.31)*lamp(N,V,key,albedo,spec,rough);
  if (hero) {
    vec3 backlight = normalize(vec3(-.64,.4,-.65));
    light += 1.5*ember*lamp(N,V,backlight,albedo,spec,rough);
    light += 1.75*red*lamp(N,V,normalize(vec3(.91,.09,-.47)),albedo,spec,rough);
    light += mix(ember,red,smoothstep(-.3,.3,N.x))*edge*(metal?.093:(m==9?.02:.095));
    if (undead) {
      light *= vec3(.55,.88,.81);
      light += vec3(.83,.52,.44)*lamp(N,V,key,base,vec3(.022),.39);
      vec2 socket=vec2(abs(local.x)-.19,local.y-5.10);
      socket.y=(socket.y-.30*socket.x)*1.7;
      float eyes=1.-smoothstep(.027,.097,length(socket));
      float front=smoothstep(.25,.40,local.z);
      light*=1.-.8*front*(1.-smoothstep(.02,.16,length(socket)));
      light+=vec3(1.,.29,.018)*front*eyes*(2.+3.*texel.r);
      light+=vec3(.31,.062,.031)*base*max(0.,N.y+.3);
      light+=vec3(.55,.13,.058)*pow(max(0.,dot(N,normalize(vec3(.2,.61,-.91)))),2.7);
      light*=.7+.66*texel.r;
      if (quality<3) {
        vec2 skin=local.xy+local.z*vec2(.61,.51);
        float veins=noise(skin*28.+noise(skin*5.)*2.);
        light*=.68+.64*veins;
      }
    }
    if (metal) {
      vec3 r = reflect(-V,N);
      float strip = pow(max(0.,1.-abs(r.y-.52)),30.);
      float rim = pow(max(0.,1.-abs(r.x+.57)),22.);
      if (m==8) {
        // Fade subpixel lathe marks as the camera pulls away.
        float cut = local.z*1990.;
        float groove = .89+.11*sin(cut+grain*.87)*(1.-smoothstep(1.4,3.14,fwidth(cut)));
        light = .26*light+base*(.13+.2*N.y);
        light += vec3(1.,.57,.24)*(strip*1.6+rim*.32+.5*max(0.,r.y));
        light *= groove;
        light += vec3(.93,.33,.09)*.29*exp(-abs(r.y+.76)*38.);
        light += vec3(.99,.67,.4)*.13*pow(max(0.,1.-abs(r.y+.46)),10.);
      } else {
        light *= vec3(.4,.70,.79)*(.56+1.4*texel.g);
        float wear=smoothstep(.57,.81,texel.r+grain*.24);
        light += vec3(.25,.24,.23)*(strip*.35+.10*max(0.,r.y))*(.36+texel.g+.5*wear)+red*rim*.12;
        light+=vec3(.14,.12,.10)*edge*(.24+.41*wear);
        light *= .35+.65*smoothstep(-.82,.34,N.y);
      }
    }
    if (m==9) {
      float seam=abs(fract(local.z*11.+.035*noise(local.xy*47.))-.5);
      light=light*vec3(.23,.56,.76)*(.72+.65*texel.g)+base*(.14+.54*max(0.,N.y));
      light*=.54+.46*smoothstep(.015,.12,seam);
    }
    if (m==7) {
      vec2 lens = vec2(local.x,local.y-.105)/.046;
      float radius = length(lens);
      vec2 q = lens*(1.+.75*radius*radius);
      float horizon = -.16+.48*noise(vec2(q.x*3.6,2.))+.12*noise(vec2(q.x*14.,7.));
      float reflection = smoothstep(horizon-.04,horizon+.03,q.y+.15*q.x);
      float shine = exp(-10.*length(lens+vec2(.43,-.59)));
      light = vec3(.007,.004,.006)+red*(.025+.14*radius*radius*radius);
      light += vec3(.9,.23,.07)*shine+ember*.19*reflection*(1.-smoothstep(.1,.84,q.y));
      light += ember*.53*exp(-abs(length(lens-vec2(-.22,.31))-.129)*86.);
      light += red*.19*pow(max(0.,1.-abs(q.y+.48*q.x-.1)),24.);
    }
    if (m==11) light += base*.32;
    if (m==5 || m==6) {
      light += vec3(.16,.09,.056)*max(0.,N.y)*(.25+edge);
      light += vec3(.32,.027,.004)*pow(max(0.,dot(N,normalize(vec3(-.32,.15,-.89)))),2.);
    }
  } else {
    light += mix(ember,red,smoothstep(-2.,2.,p.x))*base*.19;
    if (m==1 && n.y>.7) light = floorLight(base,V,N);
    if (m==3) light=base*2.;
    if (architecture || m==13) {
      float noiseMask = noise(p.xz*.42+p.y*.14);
      light *= .43+noiseMask*.95;
      light += vec3(.96,.22,.061)*base*pow(max(0.,dot(N,normalize(vec3(-.18,.46,-1.)))),2.);
      light += ember*base*(.12+.28*noiseMask)*exp(-abs(p.y)*.23);
      light *= .49+.51*smoothstep(.1,2.8,p.y);
      if (m==21) light*=vec3(.38,.41,.45);
    }
    if (m==25) {
      float dust=smoothstep(19.,57.,p.y+17.*(noise(p.xz*.041)-.5));
      float slope=smoothstep(.16,.78,N.y+texel.r*.3-.22);
      float glint=max(0.,dot(N,normalize(vec3(-.86,.59,-.14))));
      vec3 rock=mix(vec3(.025,.019,.024),vec3(.45,.33,.29),dust*slope);
      light=rock*(.4+.92*texel.g)*(.4+glint*vec3(1.56,.92,.75));
    }
    if (m==26 || m==27) light=base*(.23+max(0.,N.y))*(.39+.82*noise(p.xy*2.6));
    if (m==24) {
      vec2 flame=vec2(p.x+p.z*.6,p.y*.60-time*2.4);
      float taper=smoothstep(.46,.99,abs(st.x-.5)*2.)+1.-smoothstep(0.,.82,st.y);
      float swirl=noise(flame*.87)+.51*noise(flame*1.66);
      flame.x+=.66*swirl;
      float tongues=noise(flame*vec2(2.8,1.24))+.52*noise(flame*vec2(6.,2.7))+.29*noise(flame*9.);
      float heat=.47*swirl+.71*tongues-.95*taper-p.y*.094;
      if (heat<.42 || n.y>.65) discard;
      heat=clamp((heat-.42)*1.46,0.,1.4);
      light=vec3(.32,.012,.002)+vec3(2.1,.093,.004)*heat+vec3(.45,.43,.078)*pow(heat,4.);
    }
  }
  if (!weapon) {
    vec3 delta = p-hit;
    light += flash.rgb/(flash.a+dot(delta,delta));
    float fog = 1.-exp(-max(dist-12.,0.)*.0032);
    if (m==3 || m==24 || hero) fog *= .24;
    vec3 mist = haze(-V);
    if (m==1) fog *= .31;
    if (m==25 || m==26) fog *= (m==26?.42:.96)-.36*smoothstep(0.,55.,p.y);
    if (architecture || m==13 || m==1) {
      float smoke = smoothstep(62.,180.,dist)*exp(-abs(p.y-4.)*.077);
      mist += vec3(.25,.054,.014)*smoke*(.12+.88*noise(p.xy*.079+p.z*.032-time*.02));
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
uniform vec4 roundEnds;
uniform vec3 wake; // radius, clear length (pixels), simulation seconds
vec3 decode(vec3 c) { return c*c*4.; }
vec3 glow(vec2 d,float mip) {
  vec3 c = decode(textureLod(scene,uv+d,mip).rgb);
  return max(c-.21,vec3(0.));
}
vec3 flight(vec3 image) {
  vec2 axis = roundEnds.xy-roundEnds.zw;
  float span = length(axis);
  axis /= span;
  vec2 normal = vec2(-axis.y,axis.x);
  vec2 p = (gl_FragCoord.xy-roundEnds.xy)*mat2(axis,normal)/wake.x;
  float reach = wake.y/wake.x;
  float age = p.x/reach;
  float side = abs(p.y);
  float aa = 1./wake.x;
  // Refract the backdrop at the bow wave, leaving the copper jacket sharp.
  float nose = p.x+span/wake.x+.13;
  if (nose>0. && nose<7. && side<5.) {
    float band = side-sqrt(nose*(.91+.14*nose));
    float fade = smoothstep(.05,.65,nose)*(1.-smoothstep(1.3,6.8,nose));
    float arc = fade*exp(-abs(band)*6.);
    if (quality<3 && arc>.01) {
      vec2 shift = normal*sign(p.y)*(.13*wake.x)/vec2(textureSize(scene,0));
      image = mix(image,decode(textureLod(scene,uv+shift,1.).rgb),arc*.65);
    }
    image += vec3(.21,.083,.036)*arc*exp(-abs(band)*15.);
  }
  if (side>2.5 || p.x<-.5 || age>1.) return image;
  float fade = smoothstep(0.,1.8,reach)*(1.-smoothstep(.08,1.,age));
  float t = wake.z*28.;
  float wave = noise(vec2(p.x*1.6-t,p.y*3.))-.5;
  float d = abs(p.y+.16*wave*age);
  float width = .126-.10*age+.055*wave;
  float core = exp(-d/max(width,aa));
  float halo = exp(-side*2.8);
  float twist = .41*sin(1.8*p.x-1.6*t+.65*wave)*(1.-age);
  float thread = exp(-abs(p.y-twist-.21*wave)/(.026+aa));
  vec3 light = vec3(3.,1.32,.32)*core+ember*(.34*halo+.30*thread);
  return image+light*fade*smoothstep(-.22,.05,p.x);
}
void main() {
  vec2 delta = uv-center;
  vec4 source = textureLod(scene,uv,0.);
  vec3 image = decode(source.rgb);
  if (quality<3) {
    if (cinema) image = mix(image,decode(textureLod(scene,uv,2.).rgb),source.a*.93);
    vec2 px = 1./vec2(textureSize(scene,0));
    if(quality<=1 && !cinema) {
      vec3 h=textureLod(scene,uv+vec2(px.x,0.),0.).rgb+textureLod(scene,uv-vec2(px.x,0.),0.).rgb;
      vec3 v=textureLod(scene,uv+vec2(0.,px.y),0.).rgb+textureLod(scene,uv-vec2(0.,px.y),0.).rgb;
      vec3 avg=(h+v)*.25;
      float contrast=length(avg-source.rgb);
      image=mix(image,decode(avg),.34*smoothstep(.029,.15,contrast));
    }
    vec3 halo = glow(vec2(0),3.);
    for(int i=0;i<4;i++){
      vec2 dir = vec2(i<2?-1.:1.,i%2==0?-1.:1.);
      halo += glow(dir*px*5.,3.);
      if(quality==0) halo += glow(dir*px*17.,5.);
    }
    image += halo*.115;
  }
  float rush = chase*.045+flash*.14;
  if(rush>.001 && quality<4) {
    vec3 streak = vec3(0.);
    for (int i=1;i<=5;i++) streak += decode(textureLod(scene,uv-delta*rush*float(i)*.2,0.).rgb);
    float blur = smoothstep(.09,.47,length(delta))*.84;
    image = mix(image,streak*.2,wake.x>0. ? blur*source.a : blur);
  }
  if (wake.x>0.) image=flight(image);
  image += flash*vec3(.51,.035,.007)*exp(-length(delta)*4.);
  vec2 q = uv*2.-1.;
  image *= 1.-.35*dot(q,q);
  image *= .86;
  vec3 mapped = image*(2.51*image+.03)/(image*(2.43*image+.59)+.14);
  color = vec4(sqrt(clamp(mapped,0.,1.))+(hash(gl_FragCoord.xy)-.5)*.011,1.);
}`
