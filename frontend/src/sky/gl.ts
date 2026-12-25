// WebGL layer: atmosphere, Milky Way, horizon and stars.
import type { Mat, Vec } from "../astro/sky.ts";
import { STARS } from "../data/index.ts";
import milkyWayUrl from "../data/milkyway.webp";
import { skyLight, starColor } from "./light.ts";
import type { View } from "./view.ts";

const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

const SKY_VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const SKY_FS = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 centre;uniform float scale,height,dpr;
uniform vec3 R,U,F,sun,moon,zen,hor,glow;
uniform vec3 e0,e1,e2;
uniform float sunAlt,moonGlow,milky,ground,town,air;
uniform sampler2D mw;
${NOISE}
float ridge(float az){
 return .018+.012*sin(az*2.+.6)+.009*sin(az*5.+2.1)+.005*sin(az*11.+.4);
}
float trees(float az){
 vec3 q=vec3(cos(az),sin(az),0.);
 float n=noise(q*26.)*.5+noise(q*70.)*.3+noise(q*190.)*.2;
 return .001+.009*sin(az*3.+4.)*sin(az*1.+1.)+.017*n;
}
void main(){
 vec2 s=vec2(gl_FragCoord.x/dpr,height-gl_FragCoord.y/dpr);
 vec2 q=vec2(s.x-centre.x,centre.y-s.y)/(2.*scale);
 float d=dot(q,q);
 vec3 v=(R*q.x*2.+U*q.y*2.+F*(1.-d))/(1.+d);
 float up=max(v.z,0.);
 float az=atan(-v.y,v.x);

 float low=exp(-up*4.2);
 vec3 c=mix(zen,hor,low);
 vec2 sh=normalize(sun.xy+1e-5),vh=normalize(v.xy+1e-5);
 float side=dot(sh,vh);
 float near=max(dot(v,sun),0.);
 float band=exp(-up*(6.5-2.5*smoothstep(-12.,0.,sunAlt)));
 c+=glow*(pow(max(side*.5+.5,0.),4.)*band*.62)*smoothstep(-17.,-4.,sunAlt)*(1.-.75*smoothstep(0.,12.,sunAlt));
 c+=vec3(1.,.93,.8)*pow(near,64.)*.45*smoothstep(-3.,4.,sunAlt);
 // The pink Belt of Venus over the Earth's shadow, opposite the Sun.
 float belt=smoothstep(-8.,-3.,sunAlt)*(1.-smoothstep(-1.,3.,sunAlt));
 c+=vec3(.42,.2,.24)*belt*pow(max(-side,0.),1.5)*exp(-pow((up-.2)/.09,2.));
 // Moonlight and town glow.
 float m=max(dot(v,moon),0.);
 c+=vec3(.045,.065,.11)*moonGlow*(.45+.55*low)+vec3(.2,.24,.32)*moonGlow*(pow(m,220.)*.55+pow(m,22.)*.16);
 c+=vec3(.12,.095,.075)*town*exp(-up*5.5);
 c*=air;

 if(milky>.001){
  vec3 e=vec3(dot(e0,v),dot(e1,v),dot(e2,v));
  vec2 t=vec2(atan(e.y,e.x)/6.2831853,.5-asin(clamp(e.z,-1.,1.))/3.1415927);
  t.x=fract(t.x);
  float w=texture2D(mw,t).r;
  if(w>.004){
   float n=noise(e*9.)*.5+noise(e*21.)*.28+noise(e*47.)*.16+noise(e*110.)*.08;
   float b=w*(.35+1.25*n);b=b*b*1.1+b*.42;
   b*=mix(1.,.35,low);b=b/(1.+1.15*b);
   c+=mix(vec3(.42,.52,.78),vec3(.95,.78,.62),smoothstep(.25,1.,w))*b*milky*1.25;
  }
 }

 if(ground>.5){
  float px=1./(scale*dpr);
  float far=ridge(az),tr=trees(az);
  vec3 lit=hor*air+vec3(.12,.095,.075)*town*.5+vec3(.05,.07,.11)*moonGlow;
  float a=smoothstep(far+px,far-px,v.z);
  c=mix(c,lit*.36+vec3(.004,.007,.014),a);
  float b=smoothstep(tr+px*1.2,tr-px*1.2,v.z);
  vec3 soil=lit*.1+vec3(.004,.006,.011);
  c=mix(c,mix(soil,soil*.45,clamp(-v.z*1.6,0.,1.)),b);
 }
 // Dither, or the dark gradients band.
 c+=(hash(vec3(gl_FragCoord.xy*.73,1.7))-.5)/190.;
 gl_FragColor=vec4(c,1.);
}`;

const STAR_VS = `
precision highp float;
attribute vec3 p;attribute vec4 col;attribute vec2 ms;
uniform vec3 m0,m1,m2,up;uniform vec2 centre,size;
uniform float scale,dpr,limit,time,twinkle,ground,gain;
varying vec4 c;varying float core;
void main(){
 vec3 q=vec3(dot(m0,p),dot(m1,p),dot(m2,p));
 float alt=dot(up,p);
 float air=.2*(min(1./(max(alt,0.)+.025),25.)-1.);
 float mag=ms.x+(ground>.5?air:0.);
 float a=clamp((limit-mag)/1.5,0.,1.);
 if(q.z<-.7||a<=0.||(ground>.5&&alt<-.01)){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 float k=2.*scale/(1.+q.z);
 vec2 s=centre+vec2(q.x,-q.y)*k;
 gl_Position=vec4(s.x/size.x*2.-1.,1.-s.y/size.y*2.,0.,1.);
 float b=max(0.,limit-mag),big=max(0.,min(limit,5.5)-mag);
 float r=(.72+.2*big+.05*big*big)*gain;
 float f=1.-twinkle*(.5-.5*sin(time*(5.+ms.y*6.)+ms.y*40.)*sin(time*3.1+ms.y*90.))*(1.-smoothstep(0.,.75,alt))*.75;
 core=r*dpr;
 gl_PointSize=max(3.,core*(big>2.5?11.:5.));
 core=core/gl_PointSize;
 c=vec4(col.rgb,a*f*min(1.,.5+.2*b));
}`;
const STAR_FS = `
precision mediump float;
varying vec4 c;varying float core;
void main(){
 float d=length(gl_PointCoord-.5);
 float disc=1.-smoothstep(core*.55,core*1.15,d);
 float halo=(exp(-d*d*70.)*.42+exp(-d*d*16.)*.1)*(1.-smoothstep(.36,.5,d));
 float a=disc+halo*smoothstep(.0,.6,c.a);
 vec3 rgb=mix(c.rgb,vec3(1.),disc*.45);
 gl_FragColor=vec4(rgb*a*c.a,0.);
}`;

export interface SkyFrame {
  view: View;
  /** J2000 to horizon. */
  matrix: Mat;
  sun: Vec;
  sunAlt: number;
  moon: Vec;
  /** Illuminated fraction when the Moon is up, else 0. */
  moonGlow: number;
  milky: number;
  ground: boolean;
  /** 0 to 1. */
  town: number;
  atmosphere: number;
  limit: number;
  seconds: number;
  twinkle: boolean;
}

type Uniforms = Record<string, WebGLUniformLocation | null>;

export class SkyGl {
  private sky: { program: WebGLProgram; u: Uniforms };
  private star: { program: WebGLProgram; u: Uniforms };
  private quad: WebGLBuffer;
  private stars: WebGLBuffer;
  private texture: WebGLTexture;
  private textureReady = false;

  static create(canvas: HTMLCanvasElement, redraw: () => void): SkyGl | null {
    try {
      const gl = canvas.getContext("webgl", {
        alpha: false, antialias: false, powerPreference: "low-power",
      });
      return gl ? new SkyGl(gl, redraw) : null;
    } catch (e) {
      console.warn("Roofless: WebGL is not available", e);
      return null;
    }
  }

  private constructor(private gl: WebGLRenderingContext, redraw: () => void) {
    gl.getExtension("OES_standard_derivatives");
    this.sky = this.program(SKY_VS, SKY_FS);
    this.star = this.program(STAR_VS, STAR_FS);
    this.quad = this.buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const data = new Float32Array(STARS.length * 8);
    STARS.forEach((s, i) => {
      const c = starColor(s.bv);
      data.set([...s.v, ...c, s.mag, (Math.sin(i * 12.9898) * 43758.5453) % 1], i * 8);
    });
    this.stars = this.buffer(data);
    this.texture = gl.createTexture()!;
    const img = new Image();
    img.onload = () => {
      if (gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      this.textureReady = true;
      redraw();
    };
    img.src = milkyWayUrl;
  }

  private buffer(data: Float32Array) {
    const gl = this.gl, b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  private program(vs: string, fs: string) {
    const gl = this.gl, program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src.trim());
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed to compile");
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? "Shaders failed to link");
    const u: Uniforms = {};
    const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(program, i)!;
      u[name] = gl.getUniformLocation(program, name);
    }
    return { program, u };
  }

  draw(f: SkyFrame, dpr: number) {
    const { gl } = this, { view: v } = f;
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

    let { program, u } = this.sky;
    gl.useProgram(program);
    gl.disable(gl.BLEND);
    const light = skyLight(f.sunAlt);
    gl.uniform2f(u.centre, v.cx, v.cy);
    gl.uniform1f(u.scale, v.scale);
    gl.uniform1f(u.height, v.height);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform3fv(u.R, v.r);
    gl.uniform3fv(u.U, v.u);
    gl.uniform3fv(u.F, v.f);
    gl.uniform3fv(u.sun, f.sun);
    gl.uniform3fv(u.moon, f.moon);
    gl.uniform3fv(u.zen, light.zenith);
    gl.uniform3fv(u.hor, light.horizon);
    gl.uniform3fv(u.glow, light.glow);
    // Rows of the inverse rotation: horizon back to J2000.
    const m = f.matrix;
    gl.uniform3f(u.e0, m[0][0], m[1][0], m[2][0]);
    gl.uniform3f(u.e1, m[0][1], m[1][1], m[2][1]);
    gl.uniform3f(u.e2, m[0][2], m[1][2], m[2][2]);
    gl.uniform1f(u.sunAlt, f.sunAlt);
    gl.uniform1f(u.moonGlow, f.moonGlow);
    gl.uniform1f(u.milky, this.textureReady ? f.milky : 0);
    gl.uniform1f(u.ground, f.ground ? 1 : 0);
    gl.uniform1f(u.town, f.town);
    gl.uniform1f(u.air, f.atmosphere);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(u.mw, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(p);

    ({ program, u } = this.star);
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const row = (a: Vec): Vec => [0, 1, 2].map(
      (i) => a[0] * m[0][i] + a[1] * m[1][i] + a[2] * m[2][i],
    ) as Vec;
    gl.uniform3fv(u.m0, row(v.r));
    gl.uniform3fv(u.m1, row(v.u));
    gl.uniform3fv(u.m2, row(v.f));
    gl.uniform3fv(u.up, m[2]);
    gl.uniform2f(u.centre, v.cx, v.cy);
    gl.uniform2f(u.size, v.width, v.height);
    gl.uniform1f(u.scale, v.scale);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.limit, f.limit);
    gl.uniform1f(u.time, f.seconds % 1000);
    gl.uniform1f(u.twinkle, f.twinkle ? 1 : 0);
    gl.uniform1f(u.ground, f.ground ? 1 : 0);
    gl.uniform1f(u.gain, Math.min(1.35, Math.max(0.8, v.width / 1100)));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.stars);
    for (const [name, size, offset] of [["p", 3, 0], ["col", 3, 12], ["ms", 2, 24]] as const) {
      const a = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, 32, offset);
    }
    gl.drawArrays(gl.POINTS, 0, STARS.length);
    for (const name of ["p", "col", "ms"])
      gl.disableVertexAttribArray(gl.getAttribLocation(program, name));
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
