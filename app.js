const tileImage = document.querySelector('.wire-source');
const artwork = document.querySelector('.artwork');
const mosaicCanvas = document.getElementById('mosaic');
const mosaicContext = mosaicCanvas.getContext('2d');
const settledCanvas = document.createElement('canvas');
const settledContext = settledCanvas.getContext('2d');
const stage = document.getElementById('stage');
const particles = document.querySelector('.particles');
const soundtrack = document.getElementById('soundtrack');
const soundToggle = document.getElementById('sound-toggle');
const MUSIC_START = 0;
const MUSIC_END = 29;
let musicRequested = false;
let unlockListenerActive = false;

function removeUnlockListeners() {
  if (!unlockListenerActive) return;
  unlockListenerActive = false;
  document.removeEventListener('pointerdown', handleFirstGesture);
  document.removeEventListener('keydown', handleFirstGesture);
}

function handleFirstGesture(event) {
  if (event.target instanceof Element && event.target.closest('#sound-toggle, #replay')) return;
  removeUnlockListeners();
  void playMusicSegment();
}

function armUnlockListeners() {
  if (unlockListenerActive) return;
  unlockListenerActive = true;
  document.addEventListener('pointerdown', handleFirstGesture);
  document.addEventListener('keydown', handleFirstGesture);
}

function stopMusicSegment() {
  removeUnlockListeners();
  if (!soundtrack.paused) soundtrack.pause();
  soundtrack.currentTime = MUSIC_START;
  musicRequested = false;
  soundToggle.textContent = '♪  PLAY MUSIC';
  soundToggle.setAttribute('aria-label', 'Play music');
}

async function playMusicSegment() {
  musicRequested = true;
  if (soundtrack.readyState >= 1) {
    soundtrack.currentTime = MUSIC_START;
  }
  try {
    await soundtrack.play();
    removeUnlockListeners();
    soundToggle.textContent = '♪  STOP MUSIC';
    soundToggle.setAttribute('aria-label', 'Stop music');
  } catch (error) {
    musicRequested = false;
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      armUnlockListeners();
      soundToggle.textContent = '♪  TAP ANYWHERE FOR MUSIC';
      soundToggle.setAttribute('aria-label', 'Tap anywhere to play music; autoplay was blocked by your browser');
      return;
    }
    console.error('Unable to play the soundtrack:', error);
    soundToggle.textContent = '♪  MUSIC ERROR';
    soundToggle.setAttribute('aria-label', 'Music could not be played; see the browser console');
  }
}

soundToggle.addEventListener('click', () => {
  if (musicRequested && !soundtrack.paused) stopMusicSegment();
  else void playMusicSegment();
});

soundtrack.addEventListener('timeupdate', () => {
  if (!soundtrack.paused && soundtrack.currentTime >= MUSIC_END) stopMusicSegment();
});
soundtrack.addEventListener('ended', stopMusicSegment);

const BUILD_DURATION = 16000;
const ROW_STAGGER = 14500;
let sceneStarted = 0;
let assemblyFrame = 0;
let tiles = [];
let fit = null;
let cssWidth = 0;
let cssHeight = 0;

for (let i = 0; i < 42; i++) {
  const spark = document.createElement('i');
  spark.className = 'spark';
  spark.style.left = `${Math.random() * 100}%`;
  spark.style.top = `${Math.random() * 100}%`;
  spark.style.setProperty('--t', `${5 + Math.random() * 8}s`);
  spark.style.setProperty('--d', `${-Math.random() * 12}s`);
  particles.appendChild(spark);
}

function configureMosaic() {
  cssWidth = artwork.clientWidth;
  cssHeight = artwork.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  mosaicCanvas.width = Math.round(cssWidth * ratio);
  mosaicCanvas.height = Math.round(cssHeight * ratio);
  mosaicContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  settledCanvas.width = mosaicCanvas.width;
  settledCanvas.height = mosaicCanvas.height;
  settledContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  settledContext.clearRect(0, 0, cssWidth, cssHeight);

  const scale = Math.min(cssWidth / tileImage.naturalWidth, cssHeight / tileImage.naturalHeight);
  fit = {
    scale,
    x: (cssWidth - tileImage.naturalWidth * scale) / 2,
    y: (cssHeight - tileImage.naturalHeight * scale) / 2,
    width: tileImage.naturalWidth * scale,
    height: tileImage.naturalHeight * scale,
  };

  const columns = Math.max(28, Math.round(fit.width / 15));
  const rows = Math.ceil(columns * tileImage.naturalHeight / tileImage.naturalWidth);
  const tileWidth = tileImage.naturalWidth / columns;
  const tileHeight = tileImage.naturalHeight / rows;
  tiles = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const sx = column * tileWidth;
      const sy = row * tileHeight;
      const targetX = fit.x + sx * fit.scale;
      const targetY = fit.y + sy * fit.scale;
      tiles.push({
        sx, sy, sw: tileWidth + .25, sh: tileHeight + .25,
        x: targetX, y: targetY,
        w: tileWidth * fit.scale, h: tileHeight * fit.scale,
        fromX: targetX + (Math.random() - .5) * cssWidth * .8,
        fromY: targetY - 65 - Math.random() * cssHeight * .38,
        rotation: (Math.random() - .5) * 1.5,
        delay: row / Math.max(1, rows - 1) * ROW_STAGGER + column / columns * 130 + Math.random() * 100,
        duration: 850 + Math.random() * 450,
        settled: false,
      });
    }
  }
}

function easeOutBack(value) {
  const c = 1.45;
  return 1 + (1 + c) * (value - 1) ** 3 + c * (value - 1) ** 2;
}

function drawMosaic(now) {
  const elapsed = now - sceneStarted;
  mosaicContext.clearRect(0, 0, cssWidth, cssHeight);
  mosaicContext.drawImage(settledCanvas, 0, 0, cssWidth, cssHeight);

  if (elapsed >= BUILD_DURATION) {
    mosaicContext.drawImage(tileImage, 0, 0, tileImage.naturalWidth, tileImage.naturalHeight, fit.x, fit.y, fit.width, fit.height);
    stage.classList.add('assembled');
    assemblyFrame = 0;
    return;
  }

  for (const tile of tiles) {
    const localTime = elapsed - tile.delay;
    if (localTime <= 0 || tile.settled) continue;
    const progress = Math.min(1, localTime / tile.duration);
    if (progress >= 1) {
      const gap = .15;
      settledContext.drawImage(tileImage, tile.sx, tile.sy, tile.sw, tile.sh, tile.x + gap/2, tile.y + gap/2, Math.max(1,tile.w-gap), Math.max(1,tile.h-gap));
      tile.settled = true;
      continue;
    }

    const ease = easeOutBack(progress);
    const x = tile.fromX + (tile.x - tile.fromX) * ease;
    const y = tile.fromY + (tile.y - tile.fromY) * ease;
    const gap = 1.4;
    mosaicContext.save();
    mosaicContext.globalAlpha = Math.min(1, progress * 2.2);
    mosaicContext.translate(x + tile.w/2, y + tile.h/2);
    mosaicContext.rotate(tile.rotation * (1-progress));
    mosaicContext.scale(.5 + .5 * Math.min(1,ease), .5 + .5 * Math.min(1,ease));
    mosaicContext.shadowColor = '#72ffe6';
    mosaicContext.shadowBlur = 16;
    mosaicContext.drawImage(tileImage, tile.sx, tile.sy, tile.sw, tile.sh, -tile.w/2+gap/2, -tile.h/2+gap/2, Math.max(1,tile.w-gap), Math.max(1,tile.h-gap));
    mosaicContext.restore();
  }
  assemblyFrame = requestAnimationFrame(drawMosaic);
}

function startScene() {
  cancelAnimationFrame(assemblyFrame);
  stage.classList.remove('assembled');
  configureMosaic();
  sceneStarted = performance.now();
  assemblyFrame = requestAnimationFrame(drawMosaic);
  void playMusicSegment();
}

function restartCaption() {
  const caption = document.querySelector('.caption');
  caption.style.animation = 'none';
  void caption.offsetWidth;
  caption.style.animation = '';
}

function bootWhenReady() {
  if (!tileImage.naturalWidth) return;
  startScene();
}

if (tileImage.complete) bootWhenReady();
else tileImage.addEventListener('load', bootWhenReady, { once: true });

window.addEventListener('resize', () => {
  if (!tileImage.naturalWidth) return;
  cancelAnimationFrame(assemblyFrame);
  configureMosaic();
  assemblyFrame = requestAnimationFrame(drawMosaic);
});

document.getElementById('replay').addEventListener('click', () => {
  restartCaption();
  startScene();
});
