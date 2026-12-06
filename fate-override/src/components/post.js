// Post-processing in one pass: depth-of-field (gather blur on CoC), colour grade
// (lift/gamma/gain, saturation, contrast, split-tone), vignette, film grain, flash.
import * as THREE from "three";

export const GRADES = {
  noir:      { lift: [0.0, 0.01, 0.025], gamma: [1.0, 1.0, 0.97], gain: [1.08, 1.0, 0.9], sat: 0.82, con: 1.12 },
  day_cool:  { lift: [0.0, 0.01, 0.02], gamma: [1.0, 1.0, 1.0], gain: [1.0, 1.02, 1.04], sat: 0.95, con: 1.06 },
  winter:    { lift: [0.0, 0.01, 0.03], gamma: [1.0, 1.0, 0.98], gain: [0.95, 1.0, 1.08], sat: 0.8, con: 1.08 },
  day_warm:  { lift: [0.01, 0.0, 0.0], gamma: [0.98, 1.0, 1.02], gain: [1.06, 1.02, 0.94], sat: 1.0, con: 1.07 },
  london:    { lift: [0.0, 0.012, 0.012], gamma: [1.0, 0.99, 1.0], gain: [0.98, 1.0, 0.98], sat: 0.78, con: 1.1 },
  warm_end:  { lift: [0.015, 0.008, 0.0], gamma: [0.98, 1.0, 1.02], gain: [1.08, 1.02, 0.9], sat: 0.95, con: 1.08 },
};

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 res; uniform float cNear; uniform float cFar;
uniform float focus; uniform float aperture; uniform float maxBlur;
uniform vec3 lift; uniform vec3 gamma; uniform vec3 gain; uniform float sat; uniform float con;
uniform float vig; uniform float grain; uniform float frame; uniform vec3 flash; uniform float redTint; uniform float bw; uniform float exposure;
float linDepth(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return (2.0 * cNear * cFar) / (cFar + cNear - z * (cFar - cNear)); }
float coc(float d){ return clamp(abs(d - focus) / max(d, 0.01) * aperture, 0.0, 1.0); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + frame * 0.618) * 43758.5453); }
void main(){
  float d = linDepth(vUv);
  float c = coc(d);
  vec3 col = texture2D(tColor, vUv).rgb;
  if (c > 0.02) {
    vec2 px = maxBlur * c / res;
    vec3 acc = col; float wsum = 1.0;
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.39996; float r = sqrt((float(i) + 0.5) / 16.0);
      vec2 o = vec2(cos(a), sin(a)) * r * px;
      vec2 uv2 = vUv + o;
      float c2 = coc(linDepth(uv2));
      float w = (c2 >= c * 0.5) ? 1.0 : 0.35;   // limit sharp foreground bleeding into blur
      acc += texture2D(tColor, uv2).rgb * w; wsum += w;
    }
    col = acc / wsum;
  }
  // tone map (ACES fit) + linear -> sRGB, then grade in display space
  col *= exposure;
  col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  col = mix(12.92 * col, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  col = max(vec3(0.0), col * gain + lift * (1.0 - col));
  col = pow(col, 1.0 / gamma);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, sat * (1.0 - bw));
  col = (col - 0.5) * con + 0.5;
  col = mix(col, col * vec3(1.25, 0.55, 0.55) + vec3(0.06, 0.0, 0.0), redTint);
  vec2 q = vUv - 0.5; q.x *= res.x / res.y;
  col *= 1.0 - vig * smoothstep(0.35, 1.05, length(q));
  col += (hash(vUv * res) - 0.5) * grain;
  col += flash;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export class Post {
  constructor(renderer, W, H) {
    this.renderer = renderer;
    const dt = new THREE.DepthTexture(W, H); dt.type = THREE.UnsignedIntType;
    this.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthTexture: dt, type: THREE.HalfFloatType });
    this.rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.rt.texture }, tDepth: { value: dt }, res: { value: new THREE.Vector2(W, H) },
        cNear: { value: 0.05 }, cFar: { value: 200 }, focus: { value: 3 }, aperture: { value: 0.0 }, maxBlur: { value: 14 },
        lift: { value: new THREE.Vector3() }, gamma: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) },
        sat: { value: 1 }, con: { value: 1 }, vig: { value: 0.45 }, grain: { value: 0.035 }, frame: { value: 0 },
        flash: { value: new THREE.Vector3() }, redTint: { value: 0 }, bw: { value: 0 }, exposure: { value: 1.0 },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.qScene = new THREE.Scene(); this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  render(scene, camera, o) {
    const u = this.mat.uniforms, g = GRADES[o.grade] || GRADES.noir;
    u.cNear.value = camera.near; u.cFar.value = camera.far;
    u.focus.value = o.focus; u.aperture.value = o.aperture ?? 0; u.maxBlur.value = o.maxBlur ?? 14;
    u.lift.value.fromArray(g.lift); u.gamma.value.fromArray(g.gamma); u.gain.value.fromArray(g.gain);
    u.sat.value = g.sat; u.con.value = g.con; u.vig.value = o.vig ?? 0.45; u.frame.value = o.frame % 977;
    u.flash.value.fromArray(o.flash || [0, 0, 0]); u.redTint.value = o.redTint || 0; u.exposure.value = o.exposure ?? 1.0; u.bw.value = o.bw || 0;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.qScene, this.qCam);
  }
}
