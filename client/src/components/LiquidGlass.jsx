import { useEffect, useRef } from 'react';

// Liquid glass drawn with WebGL over a panel. It rebuilds what sits behind
// the panel (the page colour, the live dot hands and the page text) into one
// picture and shows it through a glass slab: in place and lightly tinted in
// the middle, bent and split into colour along the rounded edge,
// with a highlight along the top-left edge. Without WebGL the panel keeps its
// plain CSS frost.

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;     // panel size, css px
uniform vec4 uPanel;    // panel x, y, w, h on screen
uniform vec4 uSrc;      // picture of the page behind: x, y, w, h on screen
uniform float uRadius;
uniform float uDpr;

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

const vec3 PAGE = vec3(0.969, 0.969, 0.961);

vec3 src(vec2 local) {
  vec2 uv = (uPanel.xy + local - uSrc.xy) / uSrc.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return PAGE;
  return texture2D(uTex, uv).rgb;
}

vec3 frosted(vec2 q, float r) {
  vec3 c = src(q) * 0.2;
  c += (src(q + vec2(r, 0.0)) + src(q - vec2(r, 0.0)) + src(q + vec2(0.0, r)) + src(q - vec2(0.0, r))) * 0.12;
  c += (src(q + vec2(r, r)) + src(q - vec2(r, r)) + src(q + vec2(r, -r)) + src(q - vec2(r, -r))) * 0.08;
  return c;
}

void main() {
  vec2 local = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 c = uSize * 0.5;
  vec2 p = local - c;
  vec2 b = uSize * 0.5;
  float d = sdBox(p, b, uRadius);
  if (d > 0.5) { gl_FragColor = vec4(0.0); return; }

  // Outward normal of the rim.
  vec2 e = vec2(0.75, 0.0);
  vec2 n = normalize(vec2(
    sdBox(p + e.xy, b, uRadius) - sdBox(p - e.xy, b, uRadius),
    sdBox(p + e.yx, b, uRadius) - sdBox(p - e.yx, b, uRadius)
  ) + 1e-5);

  float bevel = min(24.0, min(uSize.x, uSize.y) * 0.5);
  float t = clamp(-d / bevel, 0.0, 1.0);       // 0 at the rim, 1 inside

  // Seen straight through: what's behind stays exactly where it really is,
  // so it lines up with the page outside the card. Only a thin band along
  // the edge bends it, like the rounded edge of a glass slab. The bend fades
  // to zero at both ends of that band, so nothing jumps at the border.
  float lens = sin(3.14159 * t) * pow(1.0 - t, 0.6);
  vec2 off = -n * lens * 10.0;
  float blur = mix(0.4, 0.9, t);
  vec3 col;
  col.r = frosted(local + off * 1.25, blur).r;
  col.g = frosted(local + off, blur).g;
  col.b = frosted(local + off * 0.75, blur).b;

  // A light milky tint so the card's own text still reads.
  col = mix(col, vec3(1.0), mix(0.06, 0.2, smoothstep(0.0, 1.0, t)));

  // Light catching the curved rim, brighter at the top left; a soft shade
  // on the opposite edge.
  float lightDir = clamp(dot(n, normalize(vec2(-0.7, -1.0))), 0.0, 1.0);
  float spec = pow(1.0 - t, 5.0) * (0.2 + 0.8 * lightDir);
  float shade = pow(1.0 - t, 3.0) * clamp(dot(n, normalize(vec2(0.6, 1.0))), 0.0, 1.0) * 0.08;
  vec3 rgb = col + vec3(spec * 0.7) - vec3(shade);

float aa = 1.0 - smoothstep(-0.5, 0.5, d);
  gl_FragColor = vec4(rgb * aa, aa);
}
`;

function shader(gl, type, code) {
  const s = gl.createShader(type);
  gl.shaderSource(s, code);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

// Draws the visible text of `root` onto a transparent canvas at the exact
// screen spots it sits, word by word, in its own font and colour.
function drawText(root, VW, VH, dpr) {
  const layer = document.createElement('canvas');
  layer.width = Math.round(VW * dpr);
  layer.height = Math.round(VH * dpr);
  const ctx = layer.getContext('2d');
  ctx.scale(dpr, dpr);
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!el || el.closest('.cta, svg, [aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'visible' || cs.display === 'none' || +cs.opacity === 0) continue;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = ctx.measureText('Hg');
    const asc = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.8;
    const desc = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * 0.2;
    const text = node.textContent;
    for (const w of text.matchAll(/\S+/g)) {
      range.setStart(node, w.index);
      range.setEnd(node, w.index + w[0].length);
      const r = range.getClientRects()[0];
      if (!r || r.bottom < 0 || r.top > VH) continue;
      ctx.fillText(w[0], r.left, r.top + (r.height - asc - desc) / 2 + asc);
    }
  }
  return layer;
}

export default function LiquidGlass() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const hands = document.getElementById('hands');
    const page = document.querySelector('main') || document.body;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
    if (!gl) return;

    const vs = shader(gl, gl.VERTEX_SHADER, VERT);
    const fs = shader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const u = (n) => gl.getUniformLocation(prog, n);
    const uSize = u('uSize');
    const uPanel = u('uPanel');
    const uSrc = u('uSrc');
    const uRadius = u('uRadius');
    const uDpr = u('uDpr');
    gl.uniform1i(u('uTex'), 0);

    // The picture of what is behind the panel, rebuilt each frame from the
    // page colour, the live hands and a text layer drawn once on open (the
    // page can't scroll while the card is open, so the text stays put).
    const dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    const VW = window.innerWidth;
    const VH = window.innerHeight;
    const scene = document.createElement('canvas');
    scene.width = Math.round(VW * dpr0);
    scene.height = Math.round(VH * dpr0);
    const sx = scene.getContext('2d');
    const words = drawText(page, VW, VH, dpr0);

    const panelEl = canvas.parentElement;
    panelEl.dataset.glass = 'on';
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = dpr0;
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);

      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.fillStyle = '#f7f7f5';
      sx.fillRect(0, 0, scene.width, scene.height);
      if (hands?.width) {
        const hr = hands.getBoundingClientRect();
        sx.drawImage(hands, hr.left * dpr, hr.top * dpr, hr.width * dpr, hr.height * dpr);
      }
      sx.drawImage(words, 0, 0);
      sx.fillStyle = 'rgba(247, 247, 245, .3)'; // the popup's backdrop tint
      sx.fillRect(0, 0, scene.width, scene.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);

      gl.uniform2f(uSize, r.width, r.height);
      gl.uniform4f(uPanel, r.left, r.top, r.width, r.height);
      gl.uniform4f(uSrc, 0, 0, VW, VH);
      // Follow the panel's live corner radius (it morphs from a pill).
      const rad = parseFloat(getComputedStyle(panelEl).borderTopLeftRadius) || 0;
      gl.uniform1f(uRadius, Math.min(rad, r.width / 2, r.height / 2));
      gl.uniform1f(uDpr, dpr);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      // Free GPU objects but keep the context (StrictMode remounts reuse it).
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      delete panelEl.dataset.glass;
    };
  }, []);

  return <canvas className="lg-canvas" ref={ref} aria-hidden="true" />;
}
