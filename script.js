/* ── Constants ── */
const WIRE_H       = 55;   // ceiling wire height (px)
const PLATE_H      = 14;   // ceiling plate height (px)
const BULB_H       = 180;  // bulb SVG height (px)
const ROPE_REST    = 88;   // rope length at rest (px)
const PULL_TRIGGER = 55;   // min downward pull to toggle light (px)

/* ── Elements ── */
const body          = document.body;
const bulbContainer = document.getElementById('bulbContainer');
const ropeBall      = document.getElementById('ropeBall');
const ropeLine      = document.getElementById('ropeLine');
const label         = document.getElementById('label');
const pullHint      = document.getElementById('pullHint');

/* ── State ── */
let isOn     = true;
let dragging = false;
let dragOffX = 0, dragOffY = 0;
let ballX, ballY;   // current rope ball screen position
let anchorX, anchorY; // bottom of bulb (rope attach point)

/* ── Generate Stars ── */
const starsEl = document.getElementById('stars');
for (let i = 0; i < 65; i++) {
  const s = document.createElement('div');
  s.className = 'star';
  s.style.left = Math.random() * 100 + 'vw';
  s.style.top  = Math.random() * 85  + 'vh';
  s.style.setProperty('--d', (1.5 + Math.random() * 3.5) + 's');
  s.style.animationDelay = (Math.random() * 3) + 's';
  starsEl.appendChild(s);
}

/* ── Helpers ── */

// Get the rope anchor point (bottom of bulb)
function getAnchor() {
  const cx = parseFloat(bulbContainer.style.left) || window.innerWidth / 2;
  const ay = PLATE_H + WIRE_H + BULB_H;
  return { x: cx, y: ay };
}

// Get resting position of the rope ball
function restBallPos(ax, ay) {
  return { x: ax, y: ay + ROPE_REST };
}

// Move bulb horizontally
function placeBulb(x) {
  bulbContainer.style.left = x + 'px';
  bulbContainer.style.transform = 'translateX(-50%)';
}

// Draw the SVG rope line
function drawRope(x1, y1, x2, y2) {
  ropeLine.setAttribute('x1', x1);
  ropeLine.setAttribute('y1', y1);
  ropeLine.setAttribute('x2', x2);
  ropeLine.setAttribute('y2', y2);
  ropeLine.setAttribute('stroke', '#7a4f1e');
  ropeLine.setAttribute('stroke-dasharray', '10 5');
}

// Render rope + ball position
function render() {
  const a = getAnchor();
  anchorX = a.x;
  anchorY = a.y;
  drawRope(anchorX, anchorY, ballX, ballY);
  ropeBall.style.left = ballX + 'px';
  ropeBall.style.top  = ballY + 'px';
}

/* ── Toggle Light ── */
function toggleLight() {
  isOn = !isOn;
  body.classList.toggle('off', !isOn);
  label.textContent = isOn
    ? '✦ Drag the rope ✦'
    : '✦ Drag again to turn on ✦';

  // Swing bulb gently
  const swings = [4, -3, 2, -1, 0];
  let delay = 0;
  swings.forEach(deg => {
    setTimeout(() => {
      bulbContainer.style.transform = `translateX(-50%) rotate(${deg}deg)`;
    }, delay);
    delay += 130;
  });
  setTimeout(() => {
    bulbContainer.style.transform = 'translateX(-50%) rotate(0deg)';
  }, delay);
}

/* ── Spring Ball Back ── */
function springBack() {
  const a = getAnchor();
  const rest = restBallPos(a.x, a.y);

  ropeBall.classList.add('springing');
  ballX = rest.x;
  ballY = rest.y;
  ropeBall.style.left = ballX + 'px';
  ropeBall.style.top  = ballY + 'px';

  // Re-render rope during spring animation
  let frames = 0;
  function springFrame() {
    if (frames++ < 35) {
      render();
      requestAnimationFrame(springFrame);
    }
  }
  requestAnimationFrame(springFrame);

  setTimeout(() => ropeBall.classList.remove('springing'), 520);
}

/* ── Input Helpers ── */
function clientPos(e) {
  if (e.touches) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  return { x: e.clientX, y: e.clientY };
}

/* ── Drag Handlers ── */
function onDown(e) {
  e.preventDefault();
  dragging = true;
  ropeBall.classList.remove('springing');
  if (e.pointerId !== undefined) ropeBall.setPointerCapture(e.pointerId);
  const p = clientPos(e);
  dragOffX = p.x - ballX;
  dragOffY = p.y - ballY;
  pullHint.style.opacity = '0';
}

function onMove(e) {
  if (!dragging) return;
  e.preventDefault();

  const p = clientPos(e);
  const a = getAnchor();

  ballX = p.x - dragOffX;
  ballY = p.y - dragOffY;

  // Clamp: ball cannot go above the rope anchor
  if (ballY < a.y + 8) ballY = a.y + 8;

  // Clamp horizontally within screen bounds
  const margin = 28;
  ballX = Math.max(margin, Math.min(window.innerWidth - margin, ballX));

  // Bulb sways slightly when rope is pulled sideways
  const lateralShift = (ballX - a.x) * 0.22;
  const newBulbX = (window.innerWidth / 2) + lateralShift;
  placeBulb(newBulbX);

  render();
}

function onUp(e) {
  if (!dragging) return;
  dragging = false;

  const a = getAnchor();
  const pullDown = ballY - (a.y + ROPE_REST);

  // Reset bulb back to centre
  placeBulb(window.innerWidth / 2);

  // Toggle if pulled far enough
  if (pullDown >= PULL_TRIGGER) toggleLight();

  springBack();
  setTimeout(() => { pullHint.style.opacity = '0.75'; }, 700);
}

/* ── Event Listeners ── */

// Pointer events (desktop + stylus)
ropeBall.addEventListener('pointerdown',   onDown,  { passive: false });
ropeBall.addEventListener('pointermove',   onMove,  { passive: false });
ropeBall.addEventListener('pointerup',     onUp);
ropeBall.addEventListener('pointercancel', onUp);

// Touch events (mobile fallback)
ropeBall.addEventListener('touchstart', onDown,  { passive: false });
document.addEventListener('touchmove',  onMove,  { passive: false });
document.addEventListener('touchend',   onUp);

/* ── Init ── */
function init() {
  anchorX = window.innerWidth / 2;
  anchorY = PLATE_H + WIRE_H + BULB_H;
  placeBulb(anchorX);
  const rest = restBallPos(anchorX, anchorY);
  ballX = rest.x;
  ballY = rest.y;
  render();
}

window.addEventListener('resize', init);
requestAnimationFrame(init);
