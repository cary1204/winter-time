const canvas = document.getElementById('snow');
const ctx = canvas.getContext('2d');

const FLAKE_COUNT = 40;
const MAX_ANGLE = 60;
const MARGIN = 60;
const MAX_SHARPNESS = 1; // 1 = smooth , 2 = crisper 

const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

const rand = (min, max) => Math.random() * (max - min) + min;

let width = 0;
let height = 0;
let dpr = 1;
let flakes = [];
let targetAngle = 0;
let currentAngle = 0;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, MAX_SHARPNESS);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function makeFlake() {
  const depth = rand(0.3, 1);
  return {
    x: rand(-MARGIN, width + MARGIN),
    y: rand(-MARGIN, height + MARGIN),
    depth,
    size: 2 + depth * 9,
    speed: 17 + depth * 55,
    opacity: 0.25 + depth * 0.5,
    swayOffset: rand(0, Math.PI * 2),
    swaySpeed: rand(0.4, 1.2),
    spin: rand(-0.6, 0.6),
    rotation: rand(0, Math.PI * 2),
  };
}

// snow
const SPRITE = 64;
const ARM = 29;

function makeSprites() {
  const flake = document.createElement('canvas');
  flake.width = flake.height = SPRITE;
  const f = flake.getContext('2d');
  f.translate(SPRITE / 2, SPRITE / 2);
  f.strokeStyle = '#fff';
  f.lineCap = 'round';
  f.lineWidth = ARM / 7;
  f.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    f.rotate(Math.PI / 3);
    f.moveTo(0, 0);
    f.lineTo(0, -ARM);
    f.moveTo(0, -ARM * 0.6);
    f.lineTo(-ARM * 0.25, -ARM * 0.85);
    f.moveTo(0, -ARM * 0.6);
    f.lineTo(ARM * 0.25, -ARM * 0.85);
  }
  f.stroke();

  const dot = document.createElement('canvas');
  dot.width = dot.height = SPRITE;
  const d = dot.getContext('2d');
  d.fillStyle = '#fff';
  d.beginPath();
  d.arc(SPRITE / 2, SPRITE / 2, SPRITE / 2, 0, Math.PI * 2);
  d.fill();

  return { flake, dot };
}

const sprites = makeSprites();

function drawFlake(flake) {
  ctx.globalAlpha = flake.opacity;

  if (flake.size < 6) {
    const s = flake.size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(sprites.dot, flake.x - s / 2, flake.y - s / 2, s, s);
    return;
  }

  const cos = Math.cos(flake.rotation) * dpr;
  const sin = Math.sin(flake.rotation) * dpr;
  ctx.setTransform(cos, sin, -sin, cos, flake.x * dpr, flake.y * dpr);
  const size = SPRITE * (flake.size / ARM);
  ctx.drawImage(sprites.flake, -size / 2, -size / 2, size, size);
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  currentAngle += (targetAngle - currentAngle) * Math.min(1, dt * 3);
  const slant = Math.tan((currentAngle * Math.PI) / 180);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  for (const flake of flakes) {
    const sway = Math.sin(now / 1000 * flake.swaySpeed + flake.swayOffset) * 12;

    flake.y += flake.speed * dt;
    flake.x += (flake.speed * slant + sway * flake.depth) * dt;
    flake.rotation += flake.spin * dt;
    if (flake.y > height + MARGIN) {
      flake.y = -MARGIN;
      flake.x = rand(-MARGIN, width + MARGIN);
    }
    if (flake.x > width + MARGIN) flake.x = -MARGIN;
    if (flake.x < -MARGIN) flake.x = width + MARGIN;

    drawFlake(flake);
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

// tilt
function handleTilt(e) {
  if (e.gamma == null) return;
  const isPortrait = !screen.orientation || screen.orientation.angle % 180 === 0;
  const gamma = isPortrait ? e.gamma : 0;
  targetAngle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, gamma));
}

// start
if (!prefersReducedMotion) {
  resize();
  flakes = Array.from({ length: FLAKE_COUNT }, makeFlake);
  window.addEventListener('resize', resize);

  requestAnimationFrame(frame);

  if ('DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', handleTilt);

    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      document.addEventListener(
        'pointerup',
        () => {
          DeviceOrientationEvent.requestPermission().catch(() => {
          });
        },
        { once: true }
      );
    }
  }
}