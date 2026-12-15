const stage = document.querySelector('.tour-stage');
const canvas = stage.querySelector('canvas');
const photo = stage.querySelector('img');
const controls = document.querySelector('.tour-controls');
const help = document.querySelector('#tour-help');
const mobileNote = document.querySelector('.tour-mobile-note');
const stops = [...document.querySelectorAll('.tour-stop')];
const fullTurn = 2 * Math.PI;
let yaw = 0;
let pitch = 0;
let draw;

function panorama(gl, image) {
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error('Panorama shader could not compile.');
    return part;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 screenPoint;
    void main() {
      screenPoint = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec2 screenPoint;
    uniform sampler2D photo;
    uniform vec2 camera;
    uniform float aspect;
    void main() {
      vec3 ray = normalize(vec3(screenPoint * vec2(aspect, 1.0) * 0.65, 1.0));
      float y = cos(camera.y) * ray.y + sin(camera.y) * ray.z;
      float z = cos(camera.y) * ray.z - sin(camera.y) * ray.y;
      float x = cos(camera.x) * ray.x + sin(camera.x) * z;
      z = cos(camera.x) * z - sin(camera.x) * ray.x;
      vec2 uv = vec2(fract(0.5 + atan(x, z) / 6.2831853), 0.5 - asin(clamp(y, -1.0, 1.0)) / 3.14159265);
      gl_FragColor = texture2D(photo, uv);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Panorama shader could not link.');
  gl.useProgram(program);

  const geometry = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  if (gl.getError() !== gl.NO_ERROR) throw new Error('Panorama texture could not load.');

  const camera = gl.getUniformLocation(program, 'camera');
  const aspect = gl.getUniformLocation(program, 'aspect');
  return () => {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const pixelsWide = Math.round(width * scale);
    const pixelsHigh = Math.round(height * scale);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      gl.viewport(0, 0, pixelsWide, pixelsHigh);
    }
    gl.uniform2f(camera, yaw, pitch);
    gl.uniform1f(aspect, width / height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

function markStop(selected) {
  for (const stop of stops) stop.setAttribute('aria-pressed', String(stop === selected));
  mobileNote.textContent = selected?.querySelector('span').textContent ?? '';
}

function selectStop(stop) {
  yaw = Number(stop.dataset.yaw);
  pitch = Number(stop.dataset.pitch);
  markStop(stop);
  if (draw) {
    draw();
  } else {
    // A cropped image keeps the three guided views usable if WebGL is unavailable.
    const offset = Math.min(45, Math.max(0, (yaw / fullTurn + .23) * 100));
    photo.classList.add('is-guided');
    photo.style.setProperty('--tour-offset', `${-offset}%`);
  }
}

function move(horizontal, vertical) {
  yaw = (yaw + horizontal) % fullTurn;
  pitch = Math.max(-1.15, Math.min(1.15, pitch + vertical));
  markStop(null);
  draw();
}

for (const stop of stops) stop.addEventListener('click', () => selectStop(stop));
for (const control of controls.querySelectorAll('[data-turn]')) {
  control.addEventListener('click', () => move(Number(control.dataset.turn) * .42, 0));
}
controls.querySelector('[data-reset]').addEventListener('click', () => selectStop(stops[0]));

const arrows = { ArrowLeft: [-.18, 0], ArrowRight: [.18, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] };
canvas.addEventListener('keydown', event => {
  const direction = arrows[event.key];
  if (!direction || !draw) return;
  event.preventDefault();
  move(...direction);
});

let pointer;
canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!pointer || pointer.id !== event.pointerId || !draw) return;
  const sensitivity = 1.55 / Math.max(canvas.clientHeight, 1);
  move((pointer.x - event.clientX) * sensitivity, (event.clientY - pointer.y) * sensitivity);
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', () => { pointer = undefined; });

function showFallback() {
  draw = undefined;
  canvas.hidden = true;
  photo.hidden = false;
  controls.hidden = true;
  help.hidden = true;
  stage.dataset.mode = 'guided';
  selectStop(stops.find(stop => stop.getAttribute('aria-pressed') === 'true') || stops[0]);
}

function startTour() {
  try {
    const gl = canvas.getContext('webgl', { alpha: false, depth: false });
    if (!gl) return showFallback();
    draw = panorama(gl, photo);
    canvas.hidden = false;
    photo.hidden = true;
    controls.hidden = false;
    help.hidden = false;
    stage.dataset.mode = '360';
    selectStop(stops.find(stop => stop.getAttribute('aria-pressed') === 'true') || stops[0]);
    new ResizeObserver(() => draw?.()).observe(stage);
  } catch {
    showFallback();
  }
}

canvas.addEventListener('webglcontextlost', showFallback);
if (photo.complete && photo.naturalWidth) startTour();
else photo.addEventListener('load', startTour, { once: true });
