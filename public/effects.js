// Н-Мс — полноэкранные эффекты сообщений на canvas (конфетти, сердца, фейерверк, снег, огонь, шарики)
(() => {
'use strict';
const DPR = Math.min(window.devicePixelRatio || 1, 2);
let cv = null; let ctx = null; let W = 0; let H = 0; let raf = 0; let last = 0;
const parts = [];
const emitters = [];

function ensure() {
  if (cv) return;
  cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  document.body.append(cv);
  ctx = cv.getContext('2d');
  resize();
  addEventListener('resize', resize);
}
function resize() {
  if (!cv) return;
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

// эмодзи рисуем один раз в маленький canvas и потом просто копируем
const glyphs = new Map();
function glyph(ch, size) {
  const k = ch + size;
  if (glyphs.has(k)) return glyphs.get(k);
  const c = document.createElement('canvas');
  const s = Math.ceil(size * 1.3 * DPR);
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.font = `${size * DPR}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, s / 2, s / 2 + size * DPR * 0.06);
  glyphs.set(k, c);
  return c;
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const CONFETTI = ['#ff3b5c', '#ffb800', '#2bd67b', '#2aa7ff', '#a35cff', '#ff6ad5', '#ffe14d'];

function add(p) {
  p.age = 0; p.life = p.life || 3; p.rot = p.rot || 0; p.vr = p.vr || 0; p.g = p.g ?? 0; p.drag = p.drag ?? 0;
  p.alpha = 1; parts.push(p);
}

function step(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  ctx.clearRect(0, 0, W, H);
  for (let i = emitters.length - 1; i >= 0; i--) {
    const e = emitters[i];
    e.t += dt; e.acc += dt * e.rate;
    while (e.acc >= 1) { e.acc -= 1; e.spawn(); }
    if (e.t >= e.dur) emitters.splice(i, 1);
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    if (p.age >= p.life || p.y > H + 80 || p.y < -160) { parts.splice(i, 1); if (p.onDie) p.onDie(p); continue; }
    p.vy += p.g * dt;
    if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
    if (p.sway) p.x += Math.sin((p.age + p.phase) * p.sway) * p.swayAmp * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const fade = p.fadeIn ? Math.min(1, p.age / p.fadeIn) : 1;
    const k = 1 - p.age / p.life;
    p.alpha = Math.min(fade, p.fadeOut === false ? 1 : Math.min(1, k * 3));
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    if (p.rot) ctx.rotate(p.rot);
    if (p.kind === 'rect') {
      // конфетти «переворачивается» — сжимаем по одной оси
      const sx = Math.cos(p.age * p.flip);
      ctx.scale(1, sx);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    } else if (p.kind === 'dot') {
      if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = p.glow; }
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, p.r * (p.shrink ? k : 1), 0, 6.283); ctx.fill();
    } else if (p.kind === 'emoji') {
      const s = p.scale ? p.scale(p) : 1;
      const img = glyph(p.ch, p.size);
      const d = (img.width / DPR) * s;
      ctx.drawImage(img, -d / 2, -d / 2, d, d);
    } else if (p.kind === 'flake') {
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * p.r, Math.sin(an) * p.r); }
      ctx.stroke();
    }
    ctx.restore();
  }
  if (parts.length || emitters.length) raf = requestAnimationFrame(step);
  else { raf = 0; cv.classList.remove('on'); }
}
function kick() {
  ensure(); cv.classList.add('on');
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
}

// ─────────── эффекты ───────────
const FX = {
  confetti() {
    for (const side of [0, 1]) {
      for (let i = 0; i < 90; i++) {
        const x = side ? W + 10 : -10; const y = H * rnd(0.55, 0.85);
        const ang = side ? rnd(-2.6, -2.0) : rnd(-1.15, -0.55); const sp = rnd(650, 1250);
        add({ kind: 'rect', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 900, drag: 1.6, w: rnd(6, 11), h: rnd(9, 16),
          color: pick(CONFETTI), vr: rnd(-8, 8), flip: rnd(5, 12), life: rnd(3, 4.6), sway: rnd(2, 4), swayAmp: rnd(20, 60), phase: rnd(0, 6) });
      }
    }
  },
  hearts() {
    const set = ['❤️', '💖', '💗', '💕', '😍', '❤️'];
    emitters.push({ t: 0, dur: 2.2, rate: 32, acc: 0, spawn() {
      add({ kind: 'emoji', ch: pick(set), size: rnd(22, 46), x: rnd(0, W), y: H + 30, vx: rnd(-30, 30), vy: rnd(-260, -420),
        life: rnd(2.6, 4), sway: rnd(1.5, 3), swayAmp: rnd(30, 80), phase: rnd(0, 6), fadeIn: 0.2,
        scale: (p) => 1 + 0.12 * Math.sin(p.age * 9) });
    } });
  },
  fireworks() {
    let n = 0;
    const launch = () => {
      const x = rnd(W * 0.15, W * 0.85); const ty = rnd(H * 0.15, H * 0.4);
      const color = pick(CONFETTI);
      add({ kind: 'dot', x, y: H + 10, vx: rnd(-40, 40), vy: -Math.sqrt(2 * 600 * (H - ty)), g: 600, r: 3, color, glow: 12, life: 3,
        fadeOut: false, onDie: null, sway: 0,
        _target: ty });
      const rocket = parts[parts.length - 1];
      rocket.life = Math.sqrt(2 * (H - ty) / 600) * 0.98;
      rocket.onDie = (p) => {
        const cnt = 70; const sp = rnd(220, 340); const c2 = pick(CONFETTI);
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * 6.283 + rnd(-0.05, 0.05); const s = sp * rnd(0.6, 1);
          add({ kind: 'dot', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 220, drag: 1.4, r: rnd(1.8, 3.2),
            color: i % 3 ? color : c2, glow: 10, life: rnd(1.2, 1.9), shrink: true });
        }
      };
    };
    const iv = setInterval(() => { launch(); if (++n >= 7) clearInterval(iv); kick(); }, 380);
    launch();
  },
  snow() {
    emitters.push({ t: 0, dur: 4, rate: 45, acc: 0, spawn() {
      const big = Math.random() < 0.3;
      add({ kind: big ? 'emoji' : 'flake', ch: '❄️', size: rnd(16, 28), r: rnd(3, 7), x: rnd(-20, W + 20), y: -20,
        vx: rnd(-20, 20), vy: rnd(70, 150), vr: rnd(-1.5, 1.5), life: 9, sway: rnd(1, 2), swayAmp: rnd(20, 50), phase: rnd(0, 6), fadeIn: 0.3 });
    } });
  },
  fire() {
    emitters.push({ t: 0, dur: 2, rate: 140, acc: 0, spawn() {
      const hot = Math.random();
      add({ kind: 'dot', x: rnd(0, W), y: H + 10, vx: rnd(-30, 30), vy: rnd(-380, -650), g: 0, r: rnd(4, 11),
        color: hot < 0.33 ? '#ffd23f' : hot < 0.66 ? '#ff7b00' : '#e8311b', glow: 18, life: rnd(0.8, 1.6), shrink: true, sway: rnd(3, 6), swayAmp: 60, phase: rnd(0, 6) });
    } });
    emitters.push({ t: 0, dur: 1.6, rate: 14, acc: 0, spawn() {
      add({ kind: 'emoji', ch: '🔥', size: rnd(30, 56), x: rnd(0, W), y: H + 30, vx: 0, vy: rnd(-300, -480), life: rnd(1.6, 2.4), fadeIn: 0.1,
        scale: (p) => 1 + 0.15 * Math.sin(p.age * 14) });
    } });
  },
  stars() {
    const set = ['⭐', '✨', '🌟', '💫'];
    for (let i = 0; i < 46; i++) {
      const a = rnd(0, 6.283); const sp = rnd(120, 520);
      add({ kind: 'emoji', ch: pick(set), size: rnd(16, 34), x: W / 2, y: H * 0.45, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 160, drag: 1.5,
        life: rnd(1.4, 2.4), vr: rnd(-3, 3), scale: (p) => Math.min(1, p.age * 6) * (1 + 0.2 * Math.sin(p.age * 12)) });
    }
    for (let i = 0; i < 60; i++) {
      add({ kind: 'dot', x: rnd(0, W), y: rnd(0, H), vx: 0, vy: rnd(-20, -60), r: rnd(1, 2.6), color: pick(['#fff6b0', '#ffd23f', '#ffffff']), glow: 10, life: rnd(1, 2.2), fadeIn: 0.3 });
    }
  },
  balloons() {
    const set = ['🎈', '🎈', '🎈', '🎉', '🥳'];
    emitters.push({ t: 0, dur: 1.6, rate: 18, acc: 0, spawn() {
      add({ kind: 'emoji', ch: pick(set), size: rnd(40, 64), x: rnd(20, W - 20), y: H + 60, vx: rnd(-20, 20), vy: rnd(-200, -330),
        life: 6, sway: rnd(1, 2), swayAmp: rnd(30, 60), phase: rnd(0, 6), vr: rnd(-0.3, 0.3) });
    } });
  },
};

// Маленький «взрыв» эмодзи в точке (реакции, двойной тап)
function burst(x, y, ch = '❤️', n = 12) {
  kick();
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0); const s = rnd(160, 380);
    add({ kind: 'emoji', ch, size: rnd(16, 28), x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 700, drag: 1.2, life: rnd(0.7, 1.1),
      vr: rnd(-4, 4), scale: (p) => Math.min(1, p.age * 8) });
  }
  add({ kind: 'emoji', ch, size: 64, x, y, vx: 0, vy: -60, life: 0.7, scale: (p) => 0.4 + Math.sin(Math.min(1, p.age / 0.35) * 1.6) * 1.1 });
}

function run(name) {
  if (!FX[name]) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ensure(); resize(); FX[name](); kick();
}

// Авто-эффекты по ключевым словам
function detect(text) {
  const t = String(text || '').toLowerCase();
  if (/(с\s*днём\s*рожд|с\s*днем\s*рожд|с\s*др\b|happy\s*birthday|🎂|🥳)/.test(t)) return 'balloons';
  if (/(поздравля|ура+!|🎉|🎊|congrat)/.test(t)) return 'confetti';
  if (/(с\s*новым\s*годом|❄️|☃️|⛄|снег)/.test(t)) return 'snow';
  if (/(люблю тебя|❤️❤️|💖|💕|love you)/.test(t)) return 'hearts';
  if (/(🔥🔥|огонь!|жара!)/.test(t)) return 'fire';
  if (/(🎆|🎇|салют|фейерверк)/.test(t)) return 'fireworks';
  return null;
}

const LIST = [
  ['confetti', '🎊', 'Конфетти'], ['hearts', '💖', 'Сердечки'], ['fireworks', '🎆', 'Салют'],
  ['snow', '❄️', 'Снег'], ['fire', '🔥', 'Огонь'], ['balloons', '🎈', 'Шарики'], ['stars', '🌟', 'Звёзды'],
];

window.NMSFx = { run, burst, detect, LIST };
})();
