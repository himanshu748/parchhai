import * as T from 'three'
import { dice } from './lake.js'

// Sunbeams pass through the openings between the buildings. Render at
// horizon depth so opaque objects block the light without a post pass.
export function sunset(scene, uniforms) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      uniforms,
      vertexShader: `varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,.99999,1.);}`,
      fragmentShader: `
    varying vec2 coord;
    uniform vec3 sun;
    uniform float time;
    void main(){
      vec2 p=(coord-sun.xy)*vec2(sun.z,1.);
      float d=length(p);
      float ray=p.x/(abs(p.y)+.095);
      float bands=.5+.26*sin(13.*ray)+.18*sin(42.*ray+.26*time)+.06*sin(77.*ray);
      float beams=smoothstep(.0,.15,-p.y)*smoothstep(.1,.8,-ray)*bands;
      float bloom=.42/(1.+230.*d*d)+.15/(1.+24.*d*d);
      float haze=bloom+.21*beams*(1.-smoothstep(.13,.96,d));
      gl_FragColor=vec4(vec3(1.,.44,.094),haze);
    }`,
    }),
  )
  sky.frustumCulled = false
  sky.layers.set(4)
  sky.renderOrder = -2
  scene.add(sky)
}

// A lotus in the open arch. Golden petals unfurl around the light as
// the last lock rises. Cut the arch against depth, including the Keeper.
export function threshold() {
  const portal = new T.Mesh(
    new T.PlaneGeometry(2.64, 2.8),
    new T.ShaderMaterial({
      uniforms: { age: { value: 1 }, time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
    uniform float age,time;
    void main(){
      float d=length(p);
      float r=d/(.27+.73*age);
      float a=atan(p.y,p.x);
      float lobes=abs(sin(6.*a+.13*time));
      float petals=abs(r-.41-.19*lobes);
      float rays=pow(.5+.5*cos(24.*a),6.);
      float line=min(petals,min(abs(r-.66),abs(r-.70)));
      float filigree=1.-smoothstep(.003,.011,line);
      float shine=.38/(1.+7.*r*r)+1.39/(1.+43.*r*r);
      float dust=(.29*rays+.16*lobes)*(1.-smoothstep(.14,1.,r));
      float veil=shine+dust+filigree*.69;
      vec3 gold=mix(vec3(1.,.4,.06),vec3(1.,.87,.46),min(1.,shine*.69+filigree*.36));
      gl_FragColor=vec4(gold,veil*(1.-smoothstep(.85,1.28,d))*smoothstep(-.86,-.54,p.y));
    }`,
    }),
  )
  portal.position.set(0, 0.77, 0.02)
  return portal
}

// Pinpoints thrown up by the disappearing plinth crest at different
// heights, then fall into the same expanding wave. One draw, no emitters.
export function spray(scene, splash) {
  const seeds = [],
    rand = dice(637)
  for (let i = 0; i < 94; i++) {
    const a = i * 2.39996
    seeds.push(Math.cos(a), Math.sin(a), rand())
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { splash },
      vertexShader: `
      uniform vec3 splash;
      varying float light;
      void main(){
        float seed=position.z;
        float age=clamp((splash.z-.13*seed)/(.45+.42*seed),0.,1.);
        float height=4.*age*(1.-age)*(.14+.72*seed*seed);
        float radius=.51+age*(.72+.47*sin(35.*seed));
        vec2 xz=splash.xy+position.xy*radius;
        gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,-.79+height,xz.y,1.);
        light=smoothstep(.0,.13,age)*(1.-smoothstep(.62,1.,age));
        gl_PointSize=(2.+5.*seed)*light;
      }`,
      fragmentShader: `varying float light;
      void main(){
        vec2 d=gl_PointCoord-.5;
        gl_FragColor=vec4(1.,.74,.34,light*(1.-smoothstep(.0,.24,dot(d,d))));
      }`,
    }),
  )
  points.frustumCulled = false
  points.layers.set(4)
  points.visible = false
  scene.add(points)
  return points
}
