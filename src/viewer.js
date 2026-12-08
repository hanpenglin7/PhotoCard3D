/**
 * Build a self-contained 3D card HTML string.
 * @param {object} opts
 * @param {string} opts.title
 * @param {string} opts.frontDataUrl  data URL (webp/png/jpeg)
 * @param {string} opts.backDataUrl
 * @param {number} opts.width
 * @param {number} opts.height
 * @param {boolean} opts.portraitRotate  cover upright via rotateZ 90deg
 * @param {boolean} opts.confetti
 * @param {string} opts.coverLabel
 * @param {string} opts.textLabel
 */
export function buildViewerHtml(opts) {
  const title = escapeHtml(opts.title || "Photo Card");
  const W = Math.max(1, Math.round(opts.width));
  const H = Math.max(1, Math.round(opts.height));
  const ar = (W / H).toFixed(6);
  const portrait = !!opts.portraitRotate;
  const confetti = opts.confetti !== false;
  const coverLabel = escapeHtml(opts.coverLabel || "Front");
  const textLabel = escapeHtml(opts.textLabel || "Back");
  const front = opts.frontDataUrl;
  const back = opts.backDataUrl;
  const initRz = portrait ? 90 : 0;
  const cardWidthCss = portrait
    ? `min(76vh, calc(88vw * ${ar}), 780px)`
    : `min(90vw, calc(62vh * ${ar}), 780px)`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#140e0b">
<title>${title}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; height: 100%; background: #140e0b; overflow: hidden;
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    font-weight: 700; color: #fff;
  }
  #viewport {
    position: fixed; inset: 0; touch-action: none;
    user-select: none; -webkit-user-select: none;
    cursor: grab; overflow: hidden;
  }
  #scene {
    position: absolute; inset: 0;
    perspective: 1800px; perspective-origin: 50% 45%; overflow: visible;
  }
  #viewport.dragging { cursor: grabbing; }
  #wood {
    position: absolute; inset: -8%;
    background:
      radial-gradient(ellipse at 30% 20%, rgba(90,55,30,.35), transparent 55%),
      linear-gradient(180deg, #2a1a12 0%, #1a100c 45%, #120c09 100%);
    background-image:
      repeating-linear-gradient(90deg, rgba(255,220,180,.035) 0 1px, transparent 1px 7px),
      repeating-linear-gradient(0deg, rgba(0,0,0,.12) 0 2px, transparent 2px 11px),
      linear-gradient(180deg, #2a1a12, #120c09);
    filter: brightness(0.9) contrast(1.05);
    pointer-events: none;
  }
  #vignette {
    position: absolute; inset: 0; pointer-events: none;
    background:
      radial-gradient(ellipse 48% 40% at 50% 44%, rgba(255, 236, 214, 0.14), transparent 62%),
      radial-gradient(ellipse 130% 100% at 50% 48%, transparent 36%, rgba(0, 0, 0, 0.62) 100%);
  }
  #world {
    --tx: 0px; --ty: 0px; --s: 1; --rx: 10deg; --ry: -24deg; --rz: ${initRz}deg; --bob: 0px;
    position: absolute; left: 50%; top: 44%;
    width: ${cardWidthCss};
    aspect-ratio: ${W} / ${H};
    transform-style: preserve-3d;
    transform: translate(-50%, -50%) translate(var(--tx), var(--ty)) scale(var(--s));
  }
  #card {
    position: absolute; inset: 0; transform-style: preserve-3d;
    transform: translateY(var(--bob)) rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(var(--rz));
    border-radius: 10px;
  }
  .edge, .face { position: absolute; inset: 0; border-radius: 10px; }
  .edge {
    background: linear-gradient(180deg, #f7f7f6 0%, #c8ccd1 46%, #8e949b 52%, #e6e8eb 100%);
    -webkit-mask-image: url("${front}");
    mask-image: url("${front}");
    -webkit-mask-size: 100% 100%; mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
  }
  .e1 { transform: translateZ(-1.2px); }
  .e2 { transform: translateZ(0px); }
  .e3 { transform: translateZ(1.2px); }
  .face { backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
  .front { transform: translateZ(2.4px); }
  .back { transform: rotateY(180deg) translateZ(2.4px); }
  .face img {
    width: 100%; height: 100%; display: block;
    object-fit: fill; pointer-events: none; -webkit-user-drag: none;
  }
  footer {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 4;
    padding: 0 16px calc(16px + env(safe-area-inset-bottom));
    text-align: center; pointer-events: none;
  }
  #hint {
    display: inline-block; margin: 12px 0 0; padding: 4px 12px;
    border-radius: 999px; background: rgba(0, 0, 0, 0.38); color: #fff;
    font-size: 14px; letter-spacing: 0.06em; transition: opacity .8s ease;
  }
  #hint.dim { opacity: 0.8; }
  .btns { display: flex; gap: 10px; justify-content: center; }
  button {
    pointer-events: auto; appearance: none; cursor: pointer;
    min-height: 40px; padding: 8px 20px; border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.72);
    background: rgba(0, 0, 0, 0.35); color: #fff;
    font: inherit; font-size: 16px; letter-spacing: 0.04em;
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  button:hover { background: rgba(255,255,255,0.12); }
  button:active { transform: scale(0.97); }
  button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
  noscript p { color: #fff; text-align: center; padding-top: 30vh; }
</style>
</head>
<body>
<div id="viewport">
  <div id="wood"></div>
  <div id="vignette"></div>
  <div id="scene">
    <div id="world">
      <div id="card">
        <div class="edge e1"></div>
        <div class="edge e2"></div>
        <div class="edge e3"></div>
        <div class="face front"><img alt="Front" draggable="false" src="${front}"></div>
        <div class="face back"><img alt="Back" draggable="false" src="${back}"></div>
      </div>
    </div>
  </div>
  <footer>
    <div class="btns">
      <button type="button" id="cover">${coverLabel}</button>
      <button type="button" id="text">${textLabel}</button>
    </div>
    <p id="hint"></p>
  </footer>
</div>
<noscript><p>Open this card in a browser.</p></noscript>
<script>
(function () {
  var PORTRAIT = ${portrait ? "true" : "false"};
  var CONFETTI = ${confetti ? "true" : "false"};
  var viewport = document.getElementById('viewport');
  var world = document.getElementById('world');
  var hint = document.getElementById('hint');
  var coverBtn = document.getElementById('cover');
  var textBtn = document.getElementById('text');

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  hint.textContent = fine
    ? 'Drag to flip · Scroll to zoom · Double-click to flip'
    : 'Drag to flip · Pinch to zoom · Double-tap to flip';
  setTimeout(function () { hint.classList.add('dim'); }, 4600);

  var rx = 10, ry = -24, rz = PORTRAIT ? 90 : 0, scale = 1, tx = 0, ty = 0, bob = 0;
  var mode = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'free' : 'intro';
  if (mode === 'free') { rx = 6; ry = -12; }
  var introT0 = performance.now();
  var idleT0 = 0;
  var anim = null;
  var vyaw = 0, vpitch = 0;
  var pts = new Map();
  var pinch = null;
  var gesture = null;
  var lastTap = 0;
  var MAX_X = 64;

  function isBack(angle) {
    var a = ((angle % 360) + 360) % 360;
    return a >= 90 && a < 270;
  }

  function rollFor(angle) {
    if (!PORTRAIT) return 0;
    var a = ((angle % 360) + 360) % 360;
    var dist = Math.min(a, 360 - a);
    var u = (dist - 45) / 90;
    if (u < 0) u = 0;
    if (u > 1) u = 1;
    u = u * u * (3 - 2 * u);
    return 90 * (1 - u);
  }

  function clampX() {
    if (rx > MAX_X) { rx = MAX_X; vpitch = 0; }
    if (rx < -MAX_X) { rx = -MAX_X; vpitch = 0; }
  }

  function clampPan() {
    var maxX = Math.max(0, (scale - 1) * world.offsetWidth * 0.55);
    var maxY = Math.max(0, (scale - 1) * world.offsetHeight * 0.55);
    if (tx > maxX) tx = maxX;
    if (tx < -maxX) tx = -maxX;
    if (ty > maxY) ty = maxY;
    if (ty < -maxY) ty = -maxY;
  }

  function apply() {
    world.style.setProperty('--tx', tx.toFixed(2) + 'px');
    world.style.setProperty('--ty', ty.toFixed(2) + 'px');
    world.style.setProperty('--s', String(scale));
    world.style.setProperty('--rx', rx.toFixed(3) + 'deg');
    world.style.setProperty('--ry', ry.toFixed(3) + 'deg');
    rz = rollFor(ry);
    world.style.setProperty('--rz', rz.toFixed(3) + 'deg');
    world.style.setProperty('--bob', bob.toFixed(2) + 'px');
  }

  function anchorPoint(clientX, clientY) {
    var rect = viewport.getBoundingClientRect();
    return {
      x: clientX - rect.left - rect.width * 0.5,
      y: clientY - rect.top - rect.height * 0.45
    };
  }

  function zoomAt(clientX, clientY, next) {
    next = Math.max(0.7, Math.min(3.2, next));
    var p = anchorPoint(clientX, clientY);
    var lx = (p.x - tx) / scale;
    var ly = (p.y - ty) / scale;
    scale = next;
    tx = p.x - lx * scale;
    ty = p.y - ly * scale;
    clampPan();
  }

  function takeControl() {
    if (mode === 'intro' || mode === 'idle') mode = 'free';
  }

  function animateTo(target, ms) {
    anim = {
      from: { rx: rx, ry: ry, scale: scale, tx: tx, ty: ty },
      to: {
        rx: target.rx != null ? target.rx : rx,
        ry: target.ry != null ? target.ry : ry,
        scale: target.scale != null ? target.scale : scale,
        tx: target.tx != null ? target.tx : tx,
        ty: target.ty != null ? target.ty : ty
      },
      t0: performance.now(),
      ms: ms
    };
    mode = 'anim';
  }

  function nearest(current, target) {
    var turns = Math.round((current - target) / 360);
    return target + turns * 360;
  }

  function showFace(targetRy) {
    takeControl();
    animateTo({ rx: 0, ry: nearest(ry, targetRy), scale: 1, tx: 0, ty: 0 }, 1400);
  }

  function showCover() { showFace(0); }
  function showText() { showFace(180); }

  function flip() {
    if (isBack(ry)) showCover();
    else showText();
  }

  coverBtn.addEventListener('click', function (e) { e.stopPropagation(); showCover(); });
  textBtn.addEventListener('click', function (e) { e.stopPropagation(); showText(); });

  function centroid() {
    var x = 0, y = 0, n = 0;
    pts.forEach(function (p) { x += p.x; y += p.y; n++; });
    return { x: x / n, y: y / n, n: n };
  }
  function span() {
    var a = [];
    pts.forEach(function (p) { a.push(p); });
    if (a.length < 2) return 0;
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  }

  viewport.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    takeControl();
    if (mode === 'anim') mode = 'free';
    vyaw = 0; vpitch = 0;
    if (pts.size === 1) {
      gesture = { rx: rx, ry: ry, x: e.clientX, y: e.clientY, moved: 0, t0: performance.now(), multi: false, last: performance.now() };
      mode = 'drag';
      viewport.classList.add('dragging');
    } else {
      if (gesture) gesture.multi = true;
      var c = centroid();
      pinch = { dist: span(), cx: c.x, cy: c.y, scale: scale, tx: tx, ty: ty };
      mode = 'pinch';
    }
  });

  viewport.addEventListener('pointermove', function (e) {
    if (!pts.has(e.pointerId)) return;
    var prev = pts.get(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && mode === 'drag' && gesture && !gesture.multi) {
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      gesture.moved += Math.hypot(dx, dy);
      var now = performance.now();
      var dt = Math.max(8, now - gesture.last);
      gesture.last = now;
      var dyaw = -dx * 0.42;
      var dpitch = dy * 0.28;
      ry += dyaw;
      rx += dpitch;
      clampX();
      vyaw = dyaw / dt * 16;
      vpitch = dpitch / dt * 16;
    } else if (pts.size >= 2 && pinch) {
      var c = centroid();
      var d = span();
      if (pinch.dist > 0) {
        var next = pinch.scale * (d / pinch.dist);
        zoomAt((pinch.cx + c.x) / 2, (pinch.cy + c.y) / 2, next);
      }
      tx += c.x - pinch.cx;
      ty += c.y - pinch.cy;
      pinch.cx = c.x; pinch.cy = c.y; pinch.dist = d; pinch.scale = scale;
      clampPan();
    }
  });

  function endPointer(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0) {
      viewport.classList.remove('dragging');
      pinch = null;
      if (gesture && !gesture.multi && gesture.moved < 8) {
        rx = gesture.rx; ry = gesture.ry;
        var now = performance.now();
        if (now - gesture.t0 < 350 && now - lastTap < 320) {
          lastTap = 0; flip();
        } else {
          lastTap = now; mode = 'free';
        }
      } else if (gesture && !gesture.multi && (Math.abs(vyaw) > 0.35 || Math.abs(vpitch) > 0.35)) {
        vyaw = Math.max(-14, Math.min(14, vyaw));
        vpitch = Math.max(-10, Math.min(10, vpitch));
        mode = 'inertia';
      } else {
        mode = 'free';
      }
      gesture = null;
    } else if (pts.size === 1) {
      var only = null;
      pts.forEach(function (p) { only = p; });
      pinch = null;
      gesture = { rx: rx, ry: ry, x: only.x, y: only.y, moved: 40, t0: performance.now(), multi: true, last: performance.now() };
      mode = 'drag';
    }
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  viewport.addEventListener('wheel', function (e) {
    e.preventDefault();
    takeControl();
    if (mode === 'anim' || mode === 'inertia' || mode === 'idle' || mode === 'intro') mode = 'free';
    var factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.03 : 0.00115));
    zoomAt(e.clientX, e.clientY, scale * factor);
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    var used = true;
    if (e.key === 'ArrowLeft') { takeControl(); mode = 'free'; ry -= 8; }
    else if (e.key === 'ArrowRight') { takeControl(); mode = 'free'; ry += 8; }
    else if (e.key === 'ArrowUp') { takeControl(); mode = 'free'; rx -= 6; clampX(); }
    else if (e.key === 'ArrowDown') { takeControl(); mode = 'free'; rx += 6; clampX(); }
    else if (e.key === '+' || e.key === '=' || e.key === 'Add') {
      takeControl(); mode = 'free';
      zoomAt(viewport.clientWidth / 2, viewport.clientHeight * 0.45, scale * 1.12);
    } else if (e.key === '-' || e.key === 'Subtract') {
      takeControl(); mode = 'free';
      zoomAt(viewport.clientWidth / 2, viewport.clientHeight * 0.45, scale / 1.12);
    } else if (e.key === 'Enter' || e.key === 'f' || e.key === 'F') flip();
    else if (e.key === '0' || e.key === 'Home') showCover();
    else used = false;
    if (used) e.preventDefault();
  });

  viewport.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function ease(k) {
    return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  }

  function frame(now) {
    if (mode === 'intro') {
      var k = Math.min(1, (now - introT0) / 1500);
      var e = 1 - Math.pow(1 - k, 3);
      ry = -24 + (-12 - (-24)) * e;
      rx = 10 + (6 - 10) * e;
      bob = Math.sin(now / 700) * 6;
      if (k === 1) { mode = 'idle'; idleT0 = now; }
    } else if (mode === 'idle') {
      var t = (now - idleT0) / 1000;
      ry = -12 + Math.sin(t * 0.65) * 5;
      rx = 6 + Math.sin(t * 0.45) * 2;
      bob = Math.sin(now / 700) * 6;
    } else if (mode === 'anim' && anim) {
      var k2 = Math.min(1, (now - anim.t0) / anim.ms);
      var e2 = ease(k2);
      rx = anim.from.rx + (anim.to.rx - anim.from.rx) * e2;
      ry = anim.from.ry + (anim.to.ry - anim.from.ry) * e2;
      scale = anim.from.scale + (anim.to.scale - anim.from.scale) * e2;
      tx = anim.from.tx + (anim.to.tx - anim.from.tx) * e2;
      ty = anim.from.ty + (anim.to.ty - anim.from.ty) * e2;
      bob += (0 - bob) * 0.12;
      if (k2 === 1) { mode = 'free'; anim = null; }
    } else if (mode === 'inertia') {
      ry += vyaw; rx += vpitch; clampX();
      vyaw *= 0.94; vpitch *= 0.92;
      bob += (0 - bob) * 0.12;
      if (Math.abs(vyaw) < 0.04 && Math.abs(vpitch) < 0.04) mode = 'free';
    } else {
      bob += (0 - bob) * 0.12;
    }
    apply();
    requestAnimationFrame(frame);
  }
  apply();
  requestAnimationFrame(frame);

  function celebrate() {
    if (!CONFETTI) return;
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function fit() {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    var colors = ['#ffe14a', '#ff4b6e', '#ffffff', '#ffb703', '#ff8fab', '#ffd166', '#f72585'];
    var parts = [];
    function shoot(side) {
      var ox = side < 0 ? 0 : window.innerWidth;
      for (var i = 0; i < 101; i++) {
        var ang = side < 0
          ? (-1.15 + Math.random() * 1.45)
          : (Math.PI + 1.15 - Math.random() * 1.45);
        var speed = 8 + Math.random() * 15;
        var emoji = Math.random() < 0.16;
        parts.push({
          x: ox + side * (6 + Math.random() * 18),
          y: window.innerHeight * (0.18 + Math.random() * 0.62),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          g: 0.16 + Math.random() * 0.1,
          w: emoji ? 18 + Math.random() * 10 : 7 + Math.random() * 8,
          h: 4 + Math.random() * 9,
          rot: Math.random() * 6.28,
          vr: (Math.random() - 0.5) * 0.28,
          color: colors[(Math.random() * colors.length) | 0],
          emoji: emoji
        });
      }
    }
    shoot(-1); shoot(1);
    setTimeout(function () { shoot(-1); shoot(1); }, 260);
    var t0 = performance.now();
    function tick(now) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var alive = false;
      for (var i = 0; i < parts.length; i++) {
        var q = parts[i];
        if (q.y > window.innerHeight + 60) continue;
        alive = true;
        q.vy += q.g; q.x += q.vx; q.y += q.vy; q.vx *= 0.992; q.rot += q.vr;
        var fade = 1;
        if (q.y > window.innerHeight - 70) {
          fade = Math.max(0, 1 - (q.y - (window.innerHeight - 70)) / 130);
        }
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot);
        ctx.globalAlpha = fade;
        if (q.emoji) {
          ctx.font = q.w + 'px sans-serif';
          ctx.fillText('\uD83C\uDF89', -q.w * 0.45, q.w * 0.35);
        } else {
          ctx.fillStyle = q.color;
          ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
        }
        ctx.restore();
      }
      if (alive && now - t0 < 16000) requestAnimationFrame(tick);
      else canvas.remove();
    }
    requestAnimationFrame(tick);
  }
  celebrate();
})();
</script>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
