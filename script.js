/* =========================================================
   Still Wanted v2 — board → western street → shops → study puzzle.

   Outside (board + street) is a 3D space made of flat "drawn" planes,
   like a paper diorama. Inside a shop is a flat page.

   1. CONTENT     ← text you will edit
   2. LINES       ← narration subtitles (Korean line + small English line)
   3. ASSETS      ← put your own drawings here later (PNG paths); null = sketch placeholder
   ========================================================= */

/* ---------- 1. CONTENT ---------- */
const CONTENT = {
  games: [ // love: only orders the ads (3 = biggest box), not printed · hours: play time printed on the ad · theme: ad styled to the game's mood
    { name: '페르소나 5 더 로얄', en: 'PERSONA 5 ROYAL', hours: 145, theme: 'p5', love: 3,
      note: '낮에는 평범한 고등학생, 밤에는 마음을 훔치는 괴도단. 145시간을 쏟은, 요즘 가장 좋아하는 게임.' },
    { name: '로블록스', en: 'ROBLOX', theme: 'rbx', love: 2,
      note: '친구들과 함께든 혼자서든, 가볍게 켜기 좋아서 자주 찾은 게임.' },
  ],
  food: { name: '치킨', pieces: 6 },
  comic: { title: '던전밥', cover: 'assets/comic/cover.webp',
    pages: ['assets/comic/p1.webp', 'assets/comic/p2.webp', 'assets/comic/p3.webp'] }, // photos of my own copy, in reading order
  initials: ['Y', 'U', 'J'],
  bounty: '$1000',
  rumors: [
    '소문 하나 — 신문에 실린 게임 광고는 빠짐없이 읽는다더라.',
    '소문 둘 — 단골 식당에서는 늘 같은 메뉴를 시킨다더라.',
    '소문 셋 — 서재에 틀어박혀 만화를 읽는다더라.',
  ],
};

/* ---------- 2. LINES ----------
   Shop lines show only the FIRST time you enter that shop. */
const LINES = {
  intro:   { kr: '이 사람을 본 적 있나요? 얼굴을 기억하는 사람은 아무도 없습니다.', en: 'Have you seen this person? Nobody remembers the face.' },
  street:  { kr: '소문을 따라 거리로 나왔습니다. 문이 열린 가게는 세 곳 — 먼저 신문사부터.', en: 'Follow the rumors down the street. Three doors are open — the Gazette first.' },
  gazette: { kr: '신문에 따르면, 그 사람은 게임을 정말 좋아해서 늘 게임을 한다고 합니다.', en: 'The papers say this person loves games and plays them all the time.' },
  diner:   { kr: '단골 식당입니다. 늘 같은 메뉴를 시킨다던데… 테이블로 다가가 볼까요?', en: 'The usual diner. Always the same order. Walk up to the table.' },
  study:   { kr: '책장은 만화책으로 가득합니다. 그중 한 권은 유난히 닳아 있어요.', en: 'The shelves are full of comics. One of them is worn thin.' },
  end:     { kr: '네, 그게 바로 접니다.', en: "Yes. That's me." },
};

/* ---------- 3. ASSETS ----------
   Draw these yourself later and put the file path here (transparent PNG is best).
   Sizes are the canvas sizes the placeholder uses — keep the same aspect ratio. */
const ASSETS = {
  board: null,          // 1024 × 900  notice board (posts + planks, no posters)
  posterMain: null,     // 420 × 580   your wanted poster
  facadeGazette: null,  // 1024 × 1024 shop front, doorway at x 412–612, y 624–1024
  facadeDiner: null,
  facadeLibrary: null,
  door: null,           // 256 × 512   door leaf
  chicken: 'assets/chicken.png', // 640 × 377  one piece of fried chicken (diner)
};

(() => {
  'use strict';

  /* ---------- helpers ---------- */
  const $ = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#2b241c', PAPER2 = '#e0d3b8';
  // final look (Mood 02): dark brown ground, tan ink lines
  const DARK = '#1d1813', MID = '#6e5c43', MIDL = '#9c8662', TAN = '#c4ab80', SKY = '#cbbd9e';
  const HT = { lo: 0.2, hi: 0.95 };      // brightness range mapped onto dark → mid → tan
  const INK_LINES = { from: 0.45, to: 0.97 }; // within a tone step: below "from" stays a solid form, above it ink lines grow
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = t => t * t * (3 - 2 * t);
  const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));

  /* shared by the three dark rooms (SVG strings) */
  const f = v => v.toFixed(1);
  const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;
  // line patterns <id>1 … <id>7: a dark vertical line 1/8 … 7/8 of the pitch wide (8/8 would be solid dark)
  const linePats = (id, pitch = 8) => Array.from({ length: 7 }, (_, i) => `<pattern id="${id}${i + 1}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse">
    <rect width="${(i + 1) * pitch / 8}" height="${pitch}" fill="${DARK}" shape-rendering="crispEdges"/></pattern>`).join('');
  // a pool of light: rings of ever wider dark lines around an ellipse, then solid dark out to `outer` (a path)
  const RINGS = [0.6, 0.69, 0.77, 0.84, 0.9, 0.96, 1.02, 1.08];
  const lightPool = (id, [cx, cy, rx, ry], outer) => RINGS.map((a, i) => {
    const b = RINGS[i + 1];
    return `<path d="${b ? ell(cx, cy, rx * b, ry * b) : outer}${ell(cx, cy, rx * a, ry * a)}" fill-rule="evenodd" fill="${b ? `url(#${id}${i + 1})` : DARK}"/>`;
  }).join('');
  // scroll inside a room → smoothed progress 0..1 → pose(p), redrawn only when it changes; reset() once the room closes
  function scrollDriver(roomEl, pose, reset = () => {}) {
    let target = 0, cur = -1, shown = -1, last = performance.now();
    roomEl.addEventListener('scroll', () => {
      const max = roomEl.scrollHeight - roomEl.clientHeight;
      target = max > 0 ? clamp(roomEl.scrollTop / max) : 0;
    }, { passive: true });
    (function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (roomEl.hidden) { if (cur >= 0) { cur = shown = -1; target = 0; reset(); } return; }
      cur = cur < 0 ? target : cur + (target - cur) * (reduce ? 1 : Math.min(1, dt * 6));
      const q = Math.round(cur * 1e4);
      if (q !== shown) { shown = q; pose(cur); }
    })(last);
    return { redraw: () => { shown = -1; } };
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function tween(ms, fn) {
    if (reduce) ms = 1;
    return new Promise(done => {
      const t0 = performance.now();
      (function step(now) {
        const t = clamp((now - t0) / ms);
        fn(ease(t), t);
        if (t < 1) requestAnimationFrame(step); else done();
      })(t0);
    });
  }

  /* ---------- UI: subtitles, clues ---------- */
  /* Subtitles run one after another: a line stays up at least long enough to be read (readMs),
     and a line that comes in earlier waits in a queue instead of cutting the current one off.
     opt.tag: lines with the same tag replace each other (e.g. the chicken count) instead of piling up. */
  const SUB_FADE = 200; // keep in step with .sub { transition: opacity .2s }
  const SUB_SPEED = 1.5; // every subtitle stays up 1.5× shorter than the times written at each say()
  const readMs = kr => clamp(1400 + kr.length * 85, 2200, 9000);
  const subQ = [];
  let subCur = null, subTimer = 0, subSwapping = false;
  function subShow(line) {
    const el = $('sub');
    subCur = line;
    line.at = performance.now();
    el.textContent = line.kr; // Korean only: the English line (en) is no longer shown
    el.style.opacity = 1;
    subPlan();
  }
  function subPlan() { // when should the current line go: at the end of its hold, or once read if another is waiting
    clearTimeout(subTimer);
    if (!subCur) return;
    const left = subCur.at + (subQ.length ? subCur.min : subCur.hold) - performance.now();
    subTimer = setTimeout(subNext, Math.max(0, left));
  }
  function subNext() {
    if (subSwapping) return;
    subSwapping = true;
    clearTimeout(subTimer);
    $('sub').style.opacity = 0;
    setTimeout(() => {
      subSwapping = false;
      subCur = null;
      if (subQ.length) subShow(subQ.shift());
    }, reduce ? 0 : SUB_FADE);
  }
  function say(kr, en, hold = 5200, opt = {}) {
    const line = { kr, tag: opt.tag || null, min: readMs(kr) / SUB_SPEED };
    line.hold = Math.max(hold / SUB_SPEED, line.min);
    if (subCur && !subSwapping && subCur.kr === kr) { subCur.at = performance.now(); subPlan(); return; } // already up: just keep it longer
    if (subQ.some(q => q.kr === kr)) return;                                                              // already waiting
    if (subCur && !subSwapping && line.tag && subCur.tag === line.tag) { // same kind of line (a running count): swap the text in place
      $('sub').textContent = kr;
      Object.assign(subCur, line, { at: performance.now() });
      subPlan();
      return;
    }
    const same = line.tag ? subQ.findIndex(q => q.tag === line.tag) : -1;
    if (same >= 0) subQ[same] = line; else subQ.push(line);
    if (!subCur && !subSwapping) subShow(subQ.shift());
    else subPlan();
  }
  function hush() { // leaving a room: drop what was still waiting and fade the current line
    subQ.length = 0;
    if (subCur) subNext();
  }
  // a line tied to what you're looking at / doing right now: it cuts in instead of waiting its turn,
  // so it never shows up after you've already moved on
  function sayNow(kr, hold) {
    if (subCur && !subSwapping && subCur.kr === kr) { say(kr, null, hold); return; } // already up: keep it
    hush();
    say(kr, null, hold);
  }
  // hover lines (easter eggs): every time you hover, but not again while it's up / waiting or right after
  function sayOnHover(el, line) {
    let last = -Infinity;
    el.addEventListener('mouseenter', () => {
      const now = performance.now();
      if (now - last < 6000) return;
      last = now;
      sayNow(line, readMs(line) + 600);
    });
  }
  function narrate(key) {
    const L = LINES[key];
    if (L) say(L.kr, L.en, 6500);
  }

  const tip = $('tip');
  function showTip(text, x, y) {
    if (!text) { tip.hidden = true; return; }
    tip.textContent = text;
    tip.classList.toggle('q', text === '?'); // poster hover: a round "?" badge instead of a label
    tip.hidden = false;
    tip.style.left = Math.max(12, Math.min(x + 16, innerWidth - tip.offsetWidth - 12)) + 'px';
    tip.style.top = Math.max(12, Math.min(y + 18, innerHeight - tip.offsetHeight - 12)) + 'px';
  }

  /* ---------- sketch kit (canvas pencil) ---------- */
  function pencil(o, seed, ws = 1) { // ws: width scale (thicker ink so it survives the halftone)
    const r = rng(seed);
    const j = a => (r() - 0.5) * a;
    const pen = {
      r,
      line(x1, y1, x2, y2, { w = 2.2, passes = 2, jit = 2.2, alpha = 0.85, color = INK } = {}) {
        w *= ws;
        o.save();
        o.strokeStyle = color; o.lineCap = 'round';
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        for (let p = 0; p < passes; p++) {
          o.globalAlpha = alpha * (0.55 + r() * 0.45);
          o.lineWidth = w * (0.6 + r() * 0.7);
          const over = 1 + r() * 4;
          const ax = x1 - ux * over + j(jit), ay = y1 - uy * over + j(jit);
          const bx = x2 + ux * over + j(jit), by = y2 + uy * over + j(jit);
          const bend = Math.min(len * 0.02, 4) + jit;
          o.beginPath();
          o.moveTo(ax, ay);
          o.quadraticCurveTo((ax + bx) / 2 - uy * j(bend * 2), (ay + by) / 2 + ux * j(bend * 2), bx, by);
          o.stroke();
        }
        o.restore();
      },
      rect(x, y, w, h, opt) {
        pen.line(x, y, x + w, y, opt); pen.line(x + w, y, x + w, y + h, opt);
        pen.line(x + w, y + h, x, y + h, opt); pen.line(x, y + h, x, y, opt);
      },
      hatch(x, y, w, h, { gap = 9, alpha = 0.45, lw = 1.2, cross = false, slope = 0.75 } = {}) {
        o.save();
        o.beginPath(); o.rect(x, y, w, h); o.clip();
        const opt = { w: lw, passes: 1, jit: 1.2, alpha };
        for (let t = -h * slope; t < w; t += gap * (0.8 + r() * 0.4)) pen.line(x + t, y + h, x + t + h * slope, y, opt);
        if (cross) for (let t = 0; t < w + h * slope; t += gap * (0.8 + r() * 0.4)) pen.line(x + t, y + h, x + t - h * slope, y, opt);
        o.restore();
      },
      bars(x, y, w, h, lh = 14, alpha = 0.45) {
        o.save(); o.fillStyle = INK; o.globalAlpha = alpha;
        for (let yy = y; yy < y + h - 4; yy += lh) {
          const ww = yy + lh * 2 > y + h || r() < 0.15 ? w * (0.3 + r() * 0.4) : w * (0.85 + r() * 0.15);
          o.fillRect(x, yy, ww, lh * 0.32);
        }
        o.restore();
      },
    };
    return pen;
  }
  function fitText(o, text, font, maxW, size) {
    o.font = font(size);
    const w = o.measureText(text).width;
    if (w > maxW) o.font = font(size * maxW / w);
  }
  // text with a stroke in its own colour: thick enough to survive the 8px halftone
  function bold(o, s, x, y) {
    const m = /([\d.]+)px/.exec(o.font), px = m ? parseFloat(m[1]) : 20;
    o.save();
    o.lineJoin = 'round'; o.lineWidth = px * 0.1; o.strokeStyle = o.fillStyle;
    o.strokeText(s, x, y);
    o.restore();
    o.fillText(s, x, y);
  }
  const RYE = s => `${s}px Rye, Georgia, serif`;
  const HANGUL = s => `${s}px "Black Han Sans", "Nanum Myeongjo", sans-serif`; // chunky strokes survive the halftone

  function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return c;
  }

  /* ---------- drawings (placeholders for your own art) ----------
     Poster palette: each colour lands squarely on one tone of the street shader
     (P_DARK → dark, P_MID → mid, P_LIGHT → tan), so the poster reads as solid shapes first.
     Ink lines only appear where a colour sits between two of these (the soft edge shading). */
  const P_DARK = '#2b241c', P_MID = '#a89a80', P_LIGHT = '#fbf6ec';

  /* head and shoulders in a hat: solid silhouette, face hidden */
  function portrait(o, fx, fy, fw, fh, p) {
    const cx = fx + fw / 2;
    o.save();
    o.beginPath(); o.rect(fx, fy, fw, fh); o.clip();
    o.fillStyle = P_LIGHT; o.fillRect(fx, fy, fw, fh);
    const g = o.createLinearGradient(0, fy + fh * 0.5, 0, fy + fh); // shade toward the bottom of the frame
    g.addColorStop(0, 'rgba(190,176,150,0)'); g.addColorStop(1, 'rgba(190,176,150,1)');
    o.fillStyle = g; o.fillRect(fx, fy, fw, fh);

    o.fillStyle = P_DARK;
    o.beginPath(); o.ellipse(cx, fy + fh * 1.06, fw * 0.46, fh * 0.34, 0, 0, 7); o.fill();    // shoulders
    o.fillRect(cx - fw * 0.065, fy + fh * 0.56, fw * 0.13, fh * 0.2);                         // neck
    o.beginPath(); o.ellipse(cx, fy + fh * 0.47, fw * 0.15, fh * 0.185, 0, 0, 7); o.fill();   // head
    for (const s of [-1, 1]) { o.beginPath(); o.ellipse(cx + s * fw * 0.15, fy + fh * 0.49, fw * 0.03, fh * 0.045, 0, 0, 7); o.fill(); }

    const tall = p.hat === 1, crown = fh * (tall ? 0.25 : 0.2), brim = fw * (tall ? 0.4 : 0.35);
    o.save(); o.translate(cx, fy + fh * 0.31); o.rotate(p.hat === 2 ? -0.1 : 0);
    o.beginPath(); o.ellipse(0, 0, brim, fh * 0.05, 0, 0, 7); o.fill();
    o.beginPath();
    o.moveTo(-fw * 0.17, 0); o.lineTo(-fw * 0.15, -crown);
    o.quadraticCurveTo(0, -crown + fh * 0.06, fw * 0.15, -crown);
    o.lineTo(fw * 0.17, 0); o.closePath(); o.fill();
    o.fillStyle = P_MID; o.fillRect(-fw * 0.166, -fh * 0.065, fw * 0.332, fh * 0.035);      // hat band
    o.restore();

    o.fillStyle = P_MID;                                                                       // bandana
    o.beginPath(); o.moveTo(cx - fw * 0.13, fy + fh * 0.71); o.lineTo(cx + fw * 0.13, fy + fh * 0.71); o.lineTo(cx, fy + fh * 0.87); o.closePath(); o.fill();
    o.strokeStyle = P_MID; o.lineWidth = fw * 0.025;                                           // coat lapels
    o.beginPath();
    o.moveTo(cx - fw * 0.27, fy + fh * 0.8); o.lineTo(cx - fw * 0.07, fy + fh);
    o.moveTo(cx + fw * 0.27, fy + fh * 0.8); o.lineTo(cx + fw * 0.07, fy + fh);
    o.stroke();

    if (p.kind === 'main') { // torn hole over the face only — the head outline stays
      const r = rng(4), px = cx, py = fy + fh * 0.47, rw = fw * 0.105, rh = fh * 0.13;
      o.beginPath();
      for (let a = 0; a < 6.28; a += 0.4) { const k = 0.75 + r() * 0.35; o.lineTo(px + Math.cos(a) * rw * k, py + Math.sin(a) * rh * k); }
      o.closePath(); o.fillStyle = P_LIGHT; o.fill();
      o.fillStyle = P_DARK; o.font = RYE(fh * 0.16); o.textAlign = 'center'; o.textBaseline = 'middle';
      o.fillText('?', px, py + fh * 0.012);
    } else { // outlaw mask
      o.fillStyle = P_MID; o.fillRect(cx - fw * 0.16, fy + fh * 0.42, fw * 0.32, fh * 0.065);
    }
    o.restore();
    o.strokeStyle = P_DARK; o.lineWidth = fw * 0.03; o.strokeRect(fx, fy, fw, fh);
  }

  function drawPoster(o, W, H, p) {
    const pen = pencil(o, p.seed, 1.6);
    const ink = { w: 2.4, passes: 1, jit: 1.2, alpha: 1, color: P_DARK };
    o.fillStyle = P_LIGHT; o.fillRect(0, 0, W, H);
    const g = o.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.68); // aged edges
    g.addColorStop(0, 'rgba(184,170,144,0)'); g.addColorStop(1, 'rgba(184,170,144,1)');
    o.fillStyle = g; o.fillRect(0, 0, W, H);
    pen.rect(W * 0.035, W * 0.035, W * 0.93, H - W * 0.07, ink);
    pen.rect(W * 0.055, W * 0.055, W * 0.89, H - W * 0.11, Object.assign({}, ink, { w: 1 }));
    o.fillStyle = P_DARK; o.textAlign = 'center'; o.textBaseline = 'alphabetic';

    if (p.kind === 'notice') {
      fitText(o, p.title, RYE, W * 0.8, W * 0.15);
      bold(o, p.title, W / 2, H * 0.17);
      pen.line(W * 0.15, H * 0.22, W * 0.85, H * 0.22, ink);
      o.save(); o.strokeStyle = P_DARK; o.lineWidth = W * 0.04;
      o.beginPath(); o.arc(W / 2, H * 0.42, W * 0.17, Math.PI * 0.85, Math.PI * 2.15, false); o.stroke(); // horseshoe
      o.restore();
      pen.bars(W * 0.14, H * 0.62, W * 0.72, H * 0.26, 26, 1);
      return;
    }

    const main = p.kind === 'main';
    if (main) { o.font = RYE(W * 0.07); bold(o, 'STILL', W / 2, H * 0.085); }
    fitText(o, 'WANTED', RYE, W * 0.84, W * 0.21);
    bold(o, 'WANTED', W / 2, H * (main ? 0.2 : 0.17));

    const fw = W * 0.62, fh = fw * 0.95, fx = (W - fw) / 2, fy = H * (main ? 0.25 : 0.22);
    portrait(o, fx, fy, fw, fh, p);

    o.fillStyle = P_DARK; o.textAlign = 'center'; o.textBaseline = 'alphabetic';
    let y = fy + fh + W * 0.11;
    if (main) {
      fitText(o, 'NAME UNKNOWN', RYE, W * 0.72, W * 0.075); bold(o, 'NAME UNKNOWN', W / 2, y);
      y += W * 0.09;
      o.font = RYE(W * 0.06); bold(o, 'REWARD', W / 2, y);
      y += W * 0.17;
      fitText(o, CONTENT.bounty, RYE, W * 0.8, W * 0.17); bold(o, CONTENT.bounty, W / 2, y);
    } else {
      const tag = `REWARD ${p.reward}`;
      fitText(o, tag, RYE, W * 0.62, W * 0.075); bold(o, tag, W / 2, y);
      pen.bars(W * 0.16, y + W * 0.06, W * 0.68, H - y - W * 0.14, 24, 1);
    }
  }

  function drawBoard(o, W, H) {
    const pen = pencil(o, 77, 1.8);
    const r = pen.r;
    o.clearRect(0, 0, W, H);
    for (const px of [110, 914]) {
      o.fillStyle = PAPER2; o.fillRect(px - 20, 110, 40, H - 110);
      pen.hatch(px - 20, 110, 40, H - 110, { gap: 7, alpha: 0.4 });
      pen.rect(px - 20, 110, 40, H - 110, { w: 2.6 });
    }
    // roof
    o.beginPath(); o.moveTo(24, 162); o.lineTo(1000, 162); o.lineTo(956, 70); o.lineTo(68, 70); o.closePath();
    o.fillStyle = '#d6c7a7'; o.fill();
    o.save(); o.clip(); pen.hatch(24, 70, 976, 92, { gap: 7, alpha: 0.35 }); o.restore();
    pen.line(24, 162, 1000, 162, { w: 3.4 }); pen.line(68, 70, 956, 70, { w: 2.6 });
    pen.line(24, 162, 68, 70, { w: 2.4 }); pen.line(1000, 162, 956, 70, { w: 2.4 });
    o.fillStyle = INK; o.textAlign = 'center'; o.textBaseline = 'alphabetic';
    fitText(o, "SHERIFF'S NOTICES", RYE, 720, 50); bold(o, "SHERIFF'S NOTICES", W / 2, 136);
    // plank panel (mid-dark so the posters stand out)
    o.fillStyle = '#7e6e56'; o.fillRect(60, 176, 904, 534);
    const sg = o.createLinearGradient(0, 176, 0, 300);
    sg.addColorStop(0, 'rgba(25,20,15,.7)'); sg.addColorStop(1, 'rgba(25,20,15,0)');
    o.fillStyle = sg; o.fillRect(60, 176, 904, 124);
    for (let y = 176 + 44; y < 710; y += 44 + r() * 6) pen.line(60, y, 964, y + (r() - 0.5) * 4, { w: 1.4, passes: 1, alpha: 0.5 });
    for (let k = 0; k < 40; k++) { const x = 70 + r() * 880, y = 180 + r() * 520; pen.line(x, y, x + 14 + r() * 30, y + (r() - 0.5) * 3, { w: 1, passes: 1, alpha: 0.25 }); }
    pen.hatch(60, 176, 904, 534, { gap: 16, alpha: 0.12 });
    pen.rect(60, 176, 904, 534, { w: 3.4 });
    pen.line(40, 724, 984, 724, { w: 6 });
    // old scraps behind the posters
    [[120, 210, 120, 150, -0.08], [690, 600, 140, 90, 0.06], [420, 640, 110, 70, -0.04], [820, 220, 100, 130, 0.07]].forEach(([x, y, w, h, a], k) => {
      o.save(); o.translate(x, y); o.rotate(a);
      o.fillStyle = '#e9dfc8'; o.fillRect(0, 0, w, h);
      pencil(o, 90 + k).bars(w * 0.12, h * 0.2, w * 0.76, h * 0.68, 11, 0.35);
      pencil(o, 95 + k).rect(0, 0, w, h, { w: 1.4, alpha: 0.6 });
      o.restore();
    });
    // grass tufts
    for (let k = 0; k < 30; k++) { const x = 40 + r() * 944, y = H - 4; pen.line(x, y, x + (r() - 0.5) * 16, y - 10 - r() * 22, { w: 1.6, passes: 1, alpha: 0.6 }); }
  }

  /* shop front. Doorway sits at x 412–612, y 624–1024 (see ASSETS) */
  function drawFacade(o, W, H, f) {
    const pen = pencil(o, f.seed * 13 + 1, 2.2);
    const r = pen.r;
    o.clearRect(0, 0, W, H);
    // shops with a Korean name get a taller sign so the Korean can be large enough to stay clean
    const bodyTop = f.tall ? 250 : 330, frontTop = Math.max(24, bodyTop - (f.kr ? 260 : 190));
    const L = 40, R = W - 40, fl = 110, fr = W - 110;
    const shape = () => {
      o.beginPath();
      o.moveTo(L, H); o.lineTo(L, bodyTop); o.lineTo(fl, bodyTop); o.lineTo(fl, frontTop);
      o.lineTo(fr, frontTop); o.lineTo(fr, bodyTop); o.lineTo(R, bodyTop); o.lineTo(R, H); o.closePath();
    };
    shape(); o.fillStyle = f.tone || '#bcab8a'; o.fill();
    o.save(); shape(); o.clip();
    for (let x = L + 30; x < R; x += 32 + r() * 10) pen.line(x, frontTop, x + (r() - 0.5) * 4, H, { w: 1.1, passes: 1, alpha: 0.32, jit: 1.5 });
    for (let k = 0; k < 30; k++) { const x = L + r() * (R - L), y = frontTop + r() * (H - frontTop); pen.line(x, y, x + (r() - 0.5) * 5, y + 8 + r() * 14, { w: 1, passes: 1, alpha: 0.28 }); }
    pen.hatch(R - 130, frontTop, 130, H - frontTop, { gap: 11, alpha: 0.2 });
    o.restore();
    [[L, H, L, bodyTop], [L, bodyTop, fl, bodyTop], [fl, bodyTop, fl, frontTop], [fl, frontTop, fr, frontTop],
      [fr, frontTop, fr, bodyTop], [fr, bodyTop, R, bodyTop], [R, bodyTop, R, H]].forEach(s => pen.line(...s, { w: 3.2 }));
    pen.line(fl - 14, frontTop + 14, fr + 14, frontTop + 14, { w: 5 });
    pen.line(fl - 6, frontTop + 28, fr + 6, frontTop + 28, { w: 2 });

    // sign
    const sx = fl + 50, sw = fr - fl - 100, sy = frontTop + 46, sh = bodyTop - frontTop - 70;
    // solid light board + solid dark letters: both land on one shader tone, so no stripes through the text
    o.fillStyle = P_LIGHT; o.fillRect(sx, sy, sw, sh);
    pen.rect(sx, sy, sw, sh, { w: 3, alpha: 1, passes: 1 }); pen.rect(sx + 9, sy + 9, sw - 18, sh - 18, { w: 1.4, alpha: 1, passes: 1 });
    o.fillStyle = P_DARK; o.textAlign = 'center'; o.textBaseline = 'middle';
    if (f.kr) {
      fitText(o, f.sign, RYE, sw - 80, sh * 0.36); bold(o, f.sign, W / 2, sy + sh * 0.3);
      pen.line(sx + sw * 0.3, sy + sh * 0.53, sx + sw * 0.7, sy + sh * 0.53, { w: 1.6, alpha: 1, passes: 1, color: P_DARK });
      fitText(o, f.kr, HANGUL, sw - 120, sh * 0.36); o.fillText(f.kr, W / 2, sy + sh * 0.76);
    } else {
      fitText(o, f.sign, RYE, sw - 80, sh * 0.6); bold(o, f.sign, W / 2, sy + sh * 0.53);
    }

    // awning + posts
    const aw = bodyTop + (H - bodyTop) * 0.36;
    o.beginPath(); o.moveTo(L - 20, aw + 26); o.lineTo(R + 20, aw + 26); o.lineTo(R - 10, aw - 34); o.lineTo(L + 10, aw - 34); o.closePath();
    o.fillStyle = '#d6c7a7'; o.fill();
    o.save(); o.clip(); pen.hatch(L - 20, aw - 34, R - L + 40, 60, { gap: 7, alpha: 0.45 }); o.restore();
    pen.line(L - 20, aw + 26, R + 20, aw + 26, { w: 3 }); pen.line(L + 10, aw - 34, R - 10, aw - 34, { w: 2.4 });
    pen.line(L - 20, aw + 26, L + 10, aw - 34, { w: 2 }); pen.line(R + 20, aw + 26, R - 10, aw - 34, { w: 2 });
    for (const px of [L + 22, R - 22]) {
      o.fillStyle = PAPER2; o.fillRect(px - 11, aw + 26, 22, H - aw - 26);
      pen.hatch(px - 11, aw + 26, 22, H - aw - 26, { gap: 6, alpha: 0.4 });
      pen.rect(px - 11, aw + 26, 22, H - aw - 26, { w: 2.2 });
    }

    // deep shadow under the porch roof, fading toward the ground
    const porch = o.createLinearGradient(0, aw + 26, 0, H);
    porch.addColorStop(0, 'rgba(25,20,15,.78)'); porch.addColorStop(1, 'rgba(25,20,15,.45)');
    o.fillStyle = porch; o.fillRect(L, aw + 26, R - L, H - aw - 26);

    const win = (x, y, w, h, kind) => {
      o.fillStyle = '#3e352a'; o.fillRect(x, y, w, h);
      pen.hatch(x, y, w, h, { gap: 5, alpha: 0.5, cross: true });
      if (kind === 'books') {
        for (let bx = x + 8; bx < x + w - 14; bx += 14 + r() * 8) {
          const bh = h * (0.25 + r() * 0.12);
          o.fillStyle = r() < 0.5 ? '#efe6cf' : '#bfae8a'; o.fillRect(bx, y + h - 6 - bh, 11, bh);
          pen.rect(bx, y + h - 6 - bh, 11, bh, { w: 1.2, passes: 1 });
        }
      } else if (kind === 'food') {
        o.fillStyle = '#efe6cf'; o.beginPath(); o.ellipse(x + w * 0.5, y + h * 0.78, w * 0.3, h * 0.07, 0, 0, 7); o.fill();
      } else {
        o.fillStyle = 'rgba(239,230,207,.85)';
        o.beginPath(); o.moveTo(x, y); o.lineTo(x + w * 0.4, y); o.lineTo(x, y + h * 0.8); o.closePath(); o.fill();
        o.beginPath(); o.moveTo(x + w, y); o.lineTo(x + w * 0.6, y); o.lineTo(x + w, y + h * 0.8); o.closePath(); o.fill();
      }
      pen.rect(x - 8, y - 8, w + 16, h + 16, { w: 3 }); pen.rect(x, y, w, h, { w: 1.8 });
      pen.line(x + w / 2, y, x + w / 2, y + h, { w: 2.4 }); pen.line(x, y + h / 2, x + w, y + h / 2, { w: 2.4 });
      pen.line(x - 18, y + h + 14, x + w + 18, y + h + 14, { w: 4 });
    };
    if (f.tall) [196, 456, 716].forEach(x => win(x, bodyTop + 50, 112, aw - bodyTop - 110, f.win));
    const wy = aw + 80, wh = H - wy - 150;
    win(120, wy, 230, wh, f.win);
    win(W - 350, wy, 230, wh, f.win);

    // doorway
    const dx = 412, dw = 200, dy = H - 400;
    if (f.enter) {
      o.fillStyle = '#3a3026'; o.fillRect(dx, dy, dw, 400);
      const g = o.createRadialGradient(dx + dw / 2, H - 110, 10, dx + dw / 2, H - 110, 260);
      g.addColorStop(0, 'rgba(232,196,128,.9)'); g.addColorStop(1, 'rgba(232,196,128,0)');
      o.fillStyle = g; o.fillRect(dx, dy, dw, 400);
      pen.hatch(dx, dy, dw, 400, { gap: 6, alpha: 0.35 });
    } else {
      o.fillStyle = '#d9c9a6'; o.fillRect(dx, dy, dw, 400);
      pen.rect(dx + 22, dy + 26, dw - 44, 150, { w: 2 }); pen.rect(dx + 22, dy + 200, dw - 44, 170, { w: 2 });
      pen.hatch(dx, dy, dw, 400, { gap: 10, alpha: 0.2 });
      o.save(); o.translate(dx + dw / 2, dy + 130); o.rotate(-0.12);
      o.fillStyle = '#f2ead8'; o.fillRect(-70, -22, 140, 44); pencil(o, f.seed).rect(-70, -22, 140, 44, { w: 2 });
      o.fillStyle = INK; o.font = RYE(24); o.textBaseline = 'middle'; bold(o, 'CLOSED', 0, 2);
      o.restore();
    }
    pen.rect(dx - 14, dy - 14, dw + 28, 414, { w: 3.4 });
    pen.line(dx - 44, H - 8, dx + dw + 44, H - 8, { w: 4 });
    pen.line(L - 20, H - 3, R + 20, H - 3, { w: 4 });
  }

  function drawDoor(o, W, H) {
    const pen = pencil(o, 5);
    o.fillStyle = '#dccdaa'; o.fillRect(0, 0, W, H);
    for (let x = 32; x < W; x += 32) pen.line(x, 0, x, H, { w: 1, passes: 1, alpha: 0.3 });
    pen.rect(24, 30, W - 48, H * 0.38, { w: 2.4 });
    pen.rect(24, H * 0.48, W - 48, H * 0.44, { w: 2.4 });
    pen.hatch(24, H * 0.48, W - 48, H * 0.44, { gap: 10, alpha: 0.18 });
    o.fillStyle = INK; o.beginPath(); o.arc(W - 40, H * 0.47, 9, 0, 7); o.fill();
    pen.rect(3, 3, W - 6, H - 6, { w: 4 });
  }

  function drawGround(o, W, H) {
    const pen = pencil(o, 31);
    const r = pen.r;
    // dirt road: light in the middle, dark toward the boardwalks
    const g = o.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.2, '#5a4f40'); g.addColorStop(0.5, '#a39377'); g.addColorStop(0.8, '#5a4f40');
    o.fillStyle = g; o.fillRect(0, 0, W, H);
    // boardwalks under the shops (in the porch shadow)
    for (const [u0, u1] of [[0.215, 0.3], [0.7, 0.785]]) {
      o.fillStyle = '#4a4034'; o.fillRect(W * u0, 0, W * (u1 - u0), H);
      for (let y = 0; y < H; y += 20) pen.line(W * u0, y, W * u1, y, { w: 1.2, passes: 1, alpha: 0.45, jit: 1 });
      pen.line(W * u0, 0, W * u0, H, { w: 2.4, passes: 1 }); pen.line(W * u1, 0, W * u1, H, { w: 2.4, passes: 1 });
    }
    // wheel ruts
    for (const u of [0.4, 0.45, 0.55, 0.6]) {
      o.save(); o.strokeStyle = INK; o.globalAlpha = 0.35; o.lineWidth = 2;
      o.beginPath(); o.moveTo(W * u, 0);
      for (let y = 0; y <= H; y += 32) o.lineTo(W * u + Math.sin(y / 70 + u * 9) * 4, y);
      o.stroke(); o.restore();
    }
    for (let k = 0; k < 140; k++) { const x = W * (0.31 + r() * 0.38), y = r() * H; pen.line(x, y, x + 3 + r() * 8, y + (r() - 0.5) * 2, { w: 1, passes: 1, alpha: 0.3 }); }
  }

  /* plain plank wall that joins the shop fronts into one row (2048 × 320 ≈ 36.5 × 5.7 units) */
  function drawStreetWall(o, W, H) {
    const pen = pencil(o, 21, 1.6);
    const r = pen.r;
    o.fillStyle = '#a8977a'; o.fillRect(0, 0, W, H);
    for (let x = 14; x < W; x += 14 + r() * 4) pen.line(x, 0, x + (r() - 0.5) * 2, H, { w: 1, passes: 1, alpha: 0.35, jit: 1 });
    const g = o.createLinearGradient(0, H * 0.45, 0, H); // shade toward the ground, like the porch shadow
    g.addColorStop(0, 'rgba(25,20,15,0)'); g.addColorStop(1, 'rgba(25,20,15,.75)');
    o.fillStyle = g; o.fillRect(0, 0, W, H);
    o.fillStyle = INK; o.fillRect(0, 0, W, 10);    // roof line
    o.fillRect(0, H - 6, W, 6);                     // sill
  }

  function drawRidge(o, W, H) {
    const pen = pencil(o, 12);
    const r = pen.r;
    o.clearRect(0, 0, W, H);
    let x = 0, y = H * 0.6;
    const pts = [[0, y]];
    while (x < W) { x += 60 + r() * 140; y = H * (0.25 + r() * 0.5); pts.push([x, y]); }
    o.beginPath(); o.moveTo(0, H);
    pts.forEach(([px, py]) => o.lineTo(px, py));
    o.lineTo(W, H); o.closePath();
    o.fillStyle = 'rgba(120,104,82,.9)'; o.fill();
    o.save(); o.clip(); pen.hatch(0, 0, W, H, { gap: 9, alpha: 0.25 }); o.restore();
    for (let k = 1; k < pts.length; k++) pen.line(...pts[k - 1], ...pts[k], { w: 2.2 });
  }

  /* ---------- 3D world ---------- */
  if (!window.THREE) { $('loading').textContent = '3D 라이브러리를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  const cvs = $('stage');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); }
  catch (e) { $('loading').textContent = '이 브라우저에서는 3D 화면을 표시할 수 없어요.'; return; }
  renderer.setClearColor(SKY);
  const scene = new THREE.Scene();
  scene.background = new THREE.CanvasTexture(canvas(4, 256, (o, W, H) => { // darker high up, light at the horizon
    const g = o.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6f6250'); g.addColorStop(0.55, '#b3a283'); g.addColorStop(1, SKY);
    o.fillStyle = g; o.fillRect(0, 0, W, H);
  }));
  scene.fog = new THREE.Fog(SKY, 14, 44);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);

  /* Mood 02, in two layers:
     1. FORM — every pixel snaps to one of three solid tones (dark / mid / tan), so objects
        read as filled shapes with crisp edges.
     2. INK LINES — only where the brightness sits between two tones (shading, shadows,
        gradients) do square vertical lines of the next tone appear, one per PITCH px,
        their width following how far it has moved toward that tone. Flat areas stay solid. */
  const rt = new THREE.WebGLRenderTarget(2, 2);
  const post = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(2, 2) }, uPitch: { value: 8 },
      uC0: { value: new THREE.Color(DARK) }, uC1: { value: new THREE.Color(MID) }, uC2: { value: new THREE.Color(TAN) },
    },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tScene; uniform vec2 uRes; uniform float uPitch; uniform vec3 uC0, uC1, uC2;
      float tone(vec2 p){
        float l = dot(texture2D(tScene, p / uRes).rgb, vec3(0.299, 0.587, 0.114));
        return clamp((l - ${HT.lo.toFixed(2)}) / ${(HT.hi - HT.lo).toFixed(2)}, 0.0, 1.0) * 1.999; // 0..2 = dark..mid..tan
      }
      void main(){
        vec2 px = gl_FragCoord.xy;
        float b = tone(px);                       // this pixel: which solid tone (the form)
        float band = floor(b);
        vec3 lo = band < 0.5 ? uC0 : uC1;
        vec3 hi = band < 0.5 ? uC1 : uC2;
        // ink lines: one column per PITCH, width from a sample at the column centre (square blocks)
        float col = floor(px.x / uPitch);
        vec2 c = vec2((col + 0.5) * uPitch, (floor(px.y / (uPitch * 0.5)) + 0.5) * uPitch * 0.5);
        float bc = tone(c);
        float f = floor(bc) == band ? fract(bc) : fract(b);
        float cov = smoothstep(${INK_LINES.from.toFixed(2)}, ${INK_LINES.to.toFixed(2)}, f);
        float w = floor(uPitch * cov + 0.5);
        float on = step(0.5, w) * step(abs(px.x - (col + 0.5) * uPitch), w * 0.5);
        gl_FragColor = vec4(mix(lo, hi, on), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  function texture(c, assetPath) {
    let t;
    if (assetPath) t = new THREE.TextureLoader().load(assetPath);
    else t = new THREE.CanvasTexture(c);
    t.anisotropy = maxAniso;
    return t;
  }
  function flatMat(map, extra) {
    return new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }, extra));
  }
  const inkLine = new THREE.LineBasicMaterial({ color: INK });
  function outlined(geo, color) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), inkLine));
    return m;
  }

  // Hover/click targets are fixed, invisible planes (one per poster / door). The visible poster and
  // door leaf move on hover, so picking them directly would make the hover flicker on and off.
  const hitMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  function hitbox(parent, item, w, h, x, y, z, rotZ = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hitMat);
    m.visible = false; // not drawn, still hit by the raycaster
    m.position.set(x, y, z);
    m.rotation.z = rotZ;
    m.userData.item = item;
    parent.add(m);
    hitboxes.push(m);
  }
  const hitboxes = [];    // things you can hover/click
  const occluders = [];   // things that block the pointer
  const posters = [];
  const doors = [];
  let boardGroup = null;
  const SHOP_SIZE = 8.4; // width = height of a side-street shop front
  const SHOP_NAME = { gazette: '신문사', diner: '식당', study: '서재' };

  function buildWorld() {
    // ground
    const gt = texture(canvas(512, 512, drawGround));
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(1, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 64), new THREE.MeshBasicMaterial({ map: gt }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -12);
    scene.add(ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ color: '#4f4538' }));
    far.rotation.x = -Math.PI / 2; far.position.set(0, -0.01, -10);
    scene.add(far);

    // mountains
    const ridge = new THREE.Mesh(new THREE.PlaneGeometry(110, 12),
      new THREE.MeshBasicMaterial({ map: texture(canvas(2048, 256, drawRidge)), transparent: true, fog: false, depthWrite: false }));
    ridge.position.set(0, 4, -58);
    scene.add(ridge);

    // notice board, angled toward the street
    const board = new THREE.Group();
    board.position.set(-3.0, 0, 6);
    board.rotation.y = 0.3;
    scene.add(board);
    const bw = 5.4, bh = 4.75;
    const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), flatMat(texture(canvas(1024, 900, drawBoard), ASSETS.board)));
    boardMesh.position.y = bh / 2;
    board.add(boardMesh);
    occluders.push(boardMesh);

    const P = [
      // rumor: subtitle shown after clicking (close-up) — what this poster is about · reward: printed on the poster
      { kind: 'main', x: 0, y: 2.45, w: 1.16, rot: 0.01, seed: 52, rumor: '죄목 불명 — 이름도 얼굴도 아는 사람이 없다. 얼굴 부분은 누군가 찢어 갔다.' },
      { kind: 'rumor', no: 1, hat: 1, x: -1.72, y: 2.9, w: 0.76, rot: 0.06, seed: 53, reward: '$200', rumor: '소도둑 잭 — 한밤중에 목장의 소 열두 마리를 몰고 달아났다.' },
      { kind: 'rumor', no: 2, hat: 2, x: 1.7, y: 2.85, w: 0.78, rot: -0.05, seed: 54, reward: '$500', rumor: '은행 강도 빌 — 대낮에 은행 금고를 털어 금화 자루를 들고 사라졌다.' },
      { kind: 'rumor', no: 3, x: 1.5, y: 1.55, w: 0.62, rot: 0.08, seed: 55, reward: '$80', rumor: '마차 도둑 맥 — 우편 마차를 세우고 편지 자루를 통째로 훔쳐 갔다.' },
      { kind: 'notice', title: 'LOST HORSE', x: -1.5, y: 1.52, w: 0.62, rot: -0.07, seed: 56, rumor: '잃어버린 말을 찾습니다 — 이름은 “내일”. 늘 늦게 온다고 함.' },
    ];
    boardGroup = board;
    P.forEach((p, k) => {
      const h = p.w * 1.38;
      const c = canvas(630, 870, (o, W, H) => drawPoster(o, W, H, p));
      // pinned at the top edge: on hover the sheet tilts and sways as one stiff piece (no bending)
      const pivot = new THREE.Group();
      pivot.position.set(p.x - Math.sin(p.rot) * h / 2, p.y + Math.cos(p.rot) * h / 2, 0.03 + k * 0.004);
      pivot.rotation.z = p.rot;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.w, h), flatMat(texture(c, p.kind === 'main' ? ASSETS.posterMain : null)));
      mesh.position.y = -h / 2;
      pivot.add(mesh);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(p.w, h), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.16, depthWrite: false }));
      shadow.position.set(p.x + 0.05, p.y - 0.07, 0.02 + k * 0.004);
      shadow.rotation.z = p.rot;
      board.add(shadow, pivot);
      const item = { type: 'poster', p, pivot, shadow, z0: pivot.position.z, h, amp: 0, target: 0 };
      posters.push(item);
      hitbox(board, item, p.w, h, p.x, p.y, item.z0 + 0.001, p.rot);
    });

    // shops: side -1 = left, +1 = right. Fronts sit edge to edge (SHOP_SIZE apart) so each side is one
    // continuous row of buildings; the street wall behind them fills whatever is left.
    const SHOPS = [
      { side: -1, z: -1, sign: 'GENERAL STORE', seed: 1 },
      { side: -1, z: -1 - SHOP_SIZE, sign: 'GAZETTE', kr: '신문사', id: 'gazette', seed: 2, tone: '#d2c19e', asset: ASSETS.facadeGazette },
      { side: -1, z: -1 - SHOP_SIZE * 2, sign: 'SALOON', seed: 3, tone: '#a8977a' },
      { side: -1, z: -1 - SHOP_SIZE * 3, sign: 'HOTEL', seed: 4 },
      { side: 1, z: -5.2, sign: 'BANK', seed: 5, tone: '#a8977a' },
      { side: 1, z: -5.2 - SHOP_SIZE, sign: 'SHERIFF', seed: 7 },
      { side: 1, z: -5.2 - SHOP_SIZE * 2, sign: 'FOOD', kr: '식당', id: 'diner', seed: 6, win: 'food', tone: '#d2c19e', asset: ASSETS.facadeDiner },
      { side: 0, z: -40, sign: 'LIBRARY', kr: '서재', id: 'study', seed: 9, tall: true, win: 'books', size: 10.5, tone: '#d2c19e', asset: ASSETS.facadeLibrary },
    ];
    const doorTex = texture(canvas(256, 512, drawDoor), ASSETS.door);
    SHOPS.forEach(f => {
      const S = f.size || SHOP_SIZE;
      const g = new THREE.Group();
      g.position.set(f.side * 4.6, 0, f.z);
      g.rotation.y = f.side < 0 ? Math.PI / 2 : f.side > 0 ? -Math.PI / 2 : 0;
      scene.add(g);
      const fc = canvas(1024, 1024, (o, W, H) => drawFacade(o, W, H, Object.assign({ enter: !!f.id }, f)));
      const facade = new THREE.Mesh(new THREE.PlaneGeometry(S, S), flatMat(texture(fc, f.asset)));
      facade.position.y = S / 2;
      g.add(facade);
      occluders.push(facade);
      if (!f.id) return;
      const dw = 200 / 1024 * S, dh = 400 / 1024 * S;
      const hinge = new THREE.Group();
      hinge.position.set((412 / 1024 - 0.5) * S, 0, 0.05);
      g.add(hinge);
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(dw, dh), flatMat(doorTex));
      leaf.position.set(dw / 2, dh / 2, 0);
      hinge.add(leaf);
      const item = { type: 'door', id: f.id, group: g, hinge, dw, dh, S, open: 0, target: 0, z: f.z, side: f.side };
      doors.push(item);
      hitbox(g, item, dw, dh, hinge.position.x + dw / 2, dh / 2, 0.06);
    });

    // street wall: one continuous plank wall behind each row of shops, up to the shops' roof line,
    // so no sky shows through between or beside the fronts
    // (only along the shops themselves — past the last shop the road to the library stays open)
    const wallH = (1 - 330 / 1024) * SHOP_SIZE;
    const wallTex = texture(canvas(2048, 320, drawStreetWall));
    for (const side of [-1, 1]) {
      const row = SHOPS.filter(f => f.side === side).map(f => f.z);
      const wallZ0 = Math.max(...row) + SHOP_SIZE / 2, wallZ1 = Math.min(...row) - SHOP_SIZE / 2, wallLen = wallZ0 - wallZ1;
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(wallLen, wallH), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.DoubleSide }));
      wall.position.set(side * 4.75, wallH / 2, (wallZ0 + wallZ1) / 2);
      wall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(wall);
      occluders.push(wall);
    }

    // props: barrels, trough, telegraph poles + wires
    [[-3.7, -5.4], [3.8, -9.9], [-3.9, -15.2], [3.6, -19.6], [-3.6, -25]].forEach(([x, z], k) => {
      const b = outlined(new THREE.CylinderGeometry(0.34, 0.3, 0.82, 14), k % 2 ? '#8c7a5e' : '#76664e');
      b.position.set(x, 0.41, z);
      scene.add(b);
    });
    const trough = outlined(new THREE.BoxGeometry(0.5, 0.45, 1.7), '#76664e');
    trough.position.set(3.7, 0.23, 0.6);
    scene.add(trough);
    const poleMat = '#3b3127';
    for (const side of [-1, 1]) {
      const tops = [];
      for (const z of [9, -3, -15, -26]) {
        const x = side * 3.25;
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 5.6, 0.13), new THREE.MeshBasicMaterial({ color: poleMat }));
        pole.position.set(x, 2.8, z);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: poleMat }));
        bar.position.set(x, 5.25, z);
        scene.add(pole, bar);
        tops.push(z);
      }
      for (const dxw of [-0.55, 0.55]) {
        for (let k = 1; k < tops.length; k++) {
          const a = v3(side * 3.25 + dxw, 5.3, tops[k - 1]), b = v3(side * 3.25 + dxw, 5.3, tops[k]);
          const mid = a.clone().lerp(b, 0.5); mid.y -= 0.7;
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
          scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), inkLine));
        }
      }
    }
  }

  /* ---------- camera along the street ---------- */
  const BOARD_C = v3(-3.0, 2.45, 6), BOARD_N = v3(Math.sin(0.3), 0, Math.cos(0.3));
  const KEYS = [
    { s: 0, pos: BOARD_C.clone().addScaledVector(BOARD_N, 3.4).setY(2.45), look: BOARD_C.clone() },
    { s: 0.15, pos: v3(0.9, 2.5, 13.2), look: v3(0.2, 2.0, -6) },
    { s: 1, pos: v3(0.4, 2.6, -27), look: v3(0, 4.2, -40) },
  ];
  const cam = { s: 0, target: 0, focus: 0, focusPos: v3(), focusLook: v3() };
  let facing = null; // open shop the view is currently turned toward
  const tmpC = v3(), mouse = { x: 0, y: 0 }; // mouse: -0.5..0.5 from screen centre, drives the parallax

  const FACE_SIGMA = 2.2, FACE_REACH = 4.8; // how wide (in street units) the turn toward a shop is
  function basePose(s, pos, look) { // straight walk down the street, no turning
    let k = 0;
    while (k < KEYS.length - 2 && s > KEYS[k + 1].s) k++;
    const a = KEYS[k], b = KEYS[k + 1], t = smooth(clamp((s - a.s) / (b.s - a.s)));
    pos.lerpVectors(a.pos, b.pos, t);
    look.lerpVectors(a.look, b.look, t);
  }

  /* Each open shop is one scroll stop: scrolling into it stops the walk with the view facing the shop;
     the next scroll leaves it in one go (to where the view faces the road again). */
  const stops = [];
  function buildStops() {
    const p = v3(), l = v3();
    for (const d of doors) {
      if (!d.side) continue;
      const zc = d.z + 0.6, st = { door: d, s: 0, sIn: 0, sOut: 1 };
      let best = Infinity;
      for (let s = 0.15; s <= 1; s += 0.0005) {
        basePose(s, p, l);
        if (Math.abs(p.z - zc) < best) { best = Math.abs(p.z - zc); st.s = s; }
        if (p.z > zc + FACE_REACH) st.sIn = s;                  // last point before the turn starts
        if (p.z > zc - FACE_REACH) st.sOut = Math.min(1, s + 0.0005); // first point after it ends
      }
      stops.push(st);
    }
    stops.sort((a, b) => a.s - b.s);
  }

  function pathPose(s, pos, look) {
    basePose(s, pos, look);
    // walking past an open shop, the view turns to face it head-on (and steps back across the street
    // so the whole front fits). Keep scrolling and it turns back to the road.
    facing = null;
    let best = 0, near = null;
    for (const d of doors) { // only the nearest open shop pulls the view
      if (!d.side) continue;
      const g = smooth(clamp(1.25 * Math.exp(-Math.pow(pos.z - (d.z + 0.6), 2) / (2 * FACE_SIGMA * FACE_SIGMA)))) * clamp((s - 0.15) * 8);
      if (g > best) { best = g; near = d; }
    }
    if (near && best > 0.001) {
      // aim at the middle of the whole front (door at the bottom, sign at the top) and back off to the
      // far side of the street so both fit in the frame
      near.group.localToWorld(tmpC.set((412 / 1024 - 0.5) * near.S + near.dw / 2, near.S * 0.48, 0));
      pos.x = lerp(pos.x, -near.side * 3.5, best);
      pos.y = lerp(pos.y, near.S * 0.38, best);
      look.lerp(tmpC, best * 0.97);
      if (best > 0.6) facing = near;
    }
  }

  function doorPose(d, pos, look) {
    d.group.localToWorld(look.set((412 / 1024 - 0.5) * d.S + d.dw / 2, d.dh * 0.55, 0));
    tmpC.set(0, 0, 1).applyQuaternion(d.group.quaternion);
    pos.copy(look).addScaledVector(tmpC, d.S * 0.4);
    pos.y += 0.1;
  }

  /* ---------- rooms ----------
     Room drawings are written in the old paper palette and converted by paint():
     light colours → tan line tones t1…t9 (wider line = lighter), dark → solid dark. */
  const NS = 'http://www.w3.org/2000/svg';
  // form first: every fill becomes one solid tone; the hatch/cross overlays then add the ink lines on top
  const TONE = {
    '#f3ecdc': TAN, '#efe6cf': TAN, '#ece3d0': TAN,
    '#e0d3b8': MIDL, '#d9cbb0': MIDL, '#d4c19c': MIDL, '#cdbd9c': MIDL,
    '#bfae8a': MID, '#7a6b55': MID, '#c9b99a': MID,
  };
  const isDark = c => c === '#2b241c' || c === '#3a3026';
  function paint(s) {
    s = s.replace(/<text\b[^>]*>/g, t => t.replace(/fill="(#[0-9a-f]{6})"/i, (m, c) => `fill="${isDark(c.toLowerCase()) ? DARK : TAN}"`));
    s = s.replace(/fill="#f6e6bf"/gi, 'fill="url(#glow)"');
    s = s.replace(/fill="(#[0-9a-f]{6})"/gi, (m, c) => {
      c = c.toLowerCase();
      return TONE[c] ? `fill="${TONE[c]}"` : isDark(c) ? `fill="${DARK}"` : m;
    });
    return s.replace(/stroke="(#[0-9a-f]{6})"/gi, (m, c) => `stroke="${c.toLowerCase() === '#ece3d0' ? TAN : DARK}"`);
  }

  const visited = new Set();
  let room = null, busy = false, paused = false;

  /* finished a shop (read the paper / emptied the plate): a line points at where to go next.
     It's said again once you're back on the street, since leaving the room hushes it. */
  const finished = new Set();
  let nextPending = false;
  function nextLine() {
    if (!finished.has('gazette')) return '이제 신문사에 들러 볼까요? 소문은 신문에서 시작됐대요.';
    if (!finished.has('diner')) return '이제 단골 식당에 가 볼까요? 거리의 다른 문도 열려 있어요.';
    return '이제 마지막, 서재로 가 볼까요? 모은 글자를 맞춰 볼 차례예요.';
  }
  function finish(id) {
    if (finished.has(id)) return;
    finished.add(id);
    nextPending = true;
    say(nextLine(), null, 6000);
  }

  function hotspot(el, label, onClick) {
    el.classList.add('hot');
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', label);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(e); } });
  }
  const controllerSVG = paint(`<svg viewBox="0 0 120 70" aria-hidden="true"><g><path d="M30 12 H90 A26 26 0 0 1 90 64 Q78 64 70 52 H50 Q42 64 30 64 A26 26 0 0 1 30 12Z" fill="url(#hatch)" stroke="#2b241c" stroke-width="3"/><path d="M22 38 H42 M32 28 V48" stroke="#2b241c" stroke-width="5"/><circle cx="84" cy="32" r="5" fill="#2b241c"/><circle cx="96" cy="44" r="5" fill="#2b241c"/></g></svg>`);

  /* game-mood ad art. p5: a red-and-black calling card — a burst of rays behind the title, which is
     cut-out "ransom note" letters (each its own little box, font and tilt), plus a plain domino mask. */
  function p5Art(ad) {
    const r = rng(505);
    const fonts = ['var(--west)', 'Georgia, serif', '"Black Han Sans", sans-serif', 'var(--mono)'];
    const word = w => [...w].map((ch, i) => {
      if (ch === ' ') return '<i class="sp"></i>';
      const style = ['a', 'b', 'c'][Math.floor(r() * 3)];
      return `<i class="${style}" style="font-family:${fonts[(i + Math.floor(r() * 4)) % 4]};transform:rotate(${((r() - 0.5) * 14).toFixed(1)}deg) translateY(${((r() - 0.5) * 6).toFixed(1)}px)">${ch}</i>`;
    }).join('');
    const [w1, ...rest] = (ad.en || ad.name).split(' ');
    return `<span class="p5-burst" aria-hidden="true"></span>
      <svg class="p5-mask" viewBox="0 0 120 50" aria-hidden="true"><path d="M4 14 Q30 2 60 14 Q90 2 116 14 Q114 38 86 42 Q70 44 60 30 Q50 44 34 42 Q6 38 4 14Z M24 22 Q34 16 46 24 Q36 32 24 22Z M96 22 Q86 16 74 24 Q84 32 96 22Z" fill="#111" fill-rule="evenodd"/></svg>
      <span class="p5-title" aria-hidden="true"><span>${word(w1)}</span><span>${word(rest.join(' '))}</span></span>
      <span class="p5-tag" aria-hidden="true">TAKE YOUR HEART</span>`;
  }

  /* rbx: Roblox — everything is blocks. One tilted square block (with a square cut in the middle)
     and the title set in chunky square tiles, leaning the same ~15° the game's blocks lean. */
  function rbxArt(ad) {
    const block = (x, y, s, a, fill) => `<g transform="translate(${x} ${y}) rotate(${a})">
      <path d="M${-s / 2} ${-s / 2}h${s}v${s}h${-s}z M${-s / 7} ${-s / 7}v${s * 2 / 7}h${s * 2 / 7}v${-s * 2 / 7}z" fill="${fill}" fill-rule="evenodd" stroke="#1d1813" stroke-width="3"/></g>`;
    const title = [...(ad.en || ad.name)].map((ch, i) => `<i style="transform:rotate(${i % 2 ? -15 : -9}deg)">${ch}</i>`).join('');
    return `<svg class="rbx-blocks" viewBox="0 0 80 80" aria-hidden="true">${block(40, 40, 50, -15, '#1d1813')}</svg>
      <span class="rbx-title" aria-hidden="true">${title}</span>`;
  }

  function buildGazette() {
    const ads = CONTENT.games.slice().sort((a, b) => b.love - a.love);
    ads.forEach((ad, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ad' + (k === 0 ? ' big' : '') + (ad.theme ? ` ad-${ad.theme}` : '');
      // everything about the game is printed in the ad itself; clicking only zooms in on it (buildGazetteRoom)
      const art = ad.theme === 'p5' ? p5Art(ad) : ad.theme === 'rbx' ? rbxArt(ad) : (k < 2 ? controllerSVG : '');
      b.innerHTML = `<span class="no">No.${k + 1}</span>${art}<span class="name kr"></span>
        ${ad.hours ? `<span class="hours">${ad.hours} HOURS PLAYED</span>` : ''}
        <span class="note kr"></span>`;
      b.querySelector('.name').textContent = ad.name;
      b.querySelector('.note').textContent = ad.note;
      b.setAttribute('aria-label', `광고 No.${k + 1} ${ad.name} 크게 보기`);
      $(`adSlot${k + 1}`).appendChild(b);
    });
    sayOnHover($('eggJ'), "갈고리 모양 글자 조각… 'J'일까?");
    buildGazetteRoom();
  }

  /* ---------- gazette room: same mood as the diner (dark ground, tan forms, vertical ink lines, one lamp).
     Scrolling raises your eye from desk height until you look down onto the editor's desk; the folded
     paper on it can then be clicked, and the page (#gzOpen) unrolls sideways between two rolls into a flat page. ---------- */
  let closeGazettePaper = () => false; // set below; returns true if it closed something (used by Esc / exit)
  function buildGazetteRoom() {
    const roomEl = $('room-gazette'), svg = $('gazetteArt'), openEl = $('gzOpen');
    const W = 1280, H = 896, CX = 640;
    const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const mix = (A, B, t) => A.map((v, i) => (Array.isArray(v) ? mix(v, B[i], t) : lerp(v, B[i], t)));
    const poly = pts => pts.map(q => `${f(q[0])},${f(q[1])}`).join(' ');
    // a point (u across, v back→front) inside a quad [back-left, back-right, front-right, front-left]
    const inQuad = (Q, u, v) => lerpP(lerpP(Q[0], Q[1], u), lerpP(Q[3], Q[2], u), v);
    const sub = (Q, u0, u1, v0, v1) => [inQuad(Q, u0, v0), inQuad(Q, u1, v0), inQuad(Q, u1, v1), inQuad(Q, u0, v1)];

    // desk key poses: LOW = entering (eye level, the top is a thin strip), HIGH = after scrolling (looking down)
    const LOW = { top: [[330, 498], [950, 498], [1090, 556], [190, 556]] };
    const HIGH = { top: [[360, 322], [920, 322], [1150, 640], [130, 640]] };
    const LIGHT = [CX, 500, 660, 350];

    // ---- the print shop in the dark: press, type cases, papers drying on a line, window ----
    const typeCase = (x, y) => {
      let s = `<rect x="${x}" y="${y}" width="230" height="250" fill="${DARK}"/>`;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
        const dx = x + 12 + c * 72, dy = y + 12 + r * 39;
        s += `<rect x="${dx}" y="${dy}" width="62" height="30" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
          <rect x="${dx + 25}" y="${dy + 12}" width="12" height="5" fill="${DARK}"/>`;
      }
      return s;
    };
    const drying = [[700, 120, 74, 96], [790, 124, 64, 88], [870, 118, 78, 100]].map(([x, y, w, h], k) =>
      `<g transform="rotate(${k % 2 ? 2 : -2} ${x + w / 2} ${y})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
        <rect x="${x + 8}" y="${y + 10}" width="${w - 16}" height="10" fill="${DARK}"/>
        ${[30, 42, 54, 66, 78].map(yy => `<rect x="${x + 8}" y="${y + yy}" width="${(w - 20) * (yy % 24 ? 1 : 0.6)}" height="4" fill="${MID}"/>`).join('')}
        <path d="M${x + w / 2 - 4} ${y - 6} v12 M${x + w / 2 + 4} ${y - 6} v12" stroke="${DARK}" stroke-width="3"/></g>`).join('');
    const room = `
      <rect width="${W}" height="${H}" fill="${MID}"/>
      ${Array.from({ length: 28 }, (_, k) => `<rect x="${k * 48}" y="0" width="6" height="520" fill="${DARK}"/>`).join('')}
      <rect width="${W}" height="46" fill="${DARK}"/>
      <rect y="452" width="${W}" height="16" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
      <rect y="520" width="${W}" height="${H - 520}" fill="${DARK}"/>
      <!-- the hand press: frame, platen, big wheel -->
      <g fill="${DARK}" stroke="${DARK}" stroke-width="4">
        <path d="M60 520 V170 h40 v40 h140 v-40 h40 V520 h-40 V300 h-140 V520z"/>
        <rect x="90" y="300" width="160" height="26" fill="${MIDL}"/>
        <rect x="120" y="210" width="100" height="70" fill="${MIDL}"/>
        <rect x="40" y="380" width="260" height="30"/>
      </g>
      <circle cx="350" cy="300" r="78" fill="none" stroke="${DARK}" stroke-width="12"/>
      <path d="M350 222 V378 M272 300 H428 M295 245 L405 355 M405 245 L295 355" stroke="${DARK}" stroke-width="6"/>
      <circle cx="350" cy="300" r="14" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
      <!-- papers pegged on a line to dry -->
      <path d="M660 112 Q800 130 980 110" fill="none" stroke="${DARK}" stroke-width="3"/>
      ${drying}
      <!-- type case cabinet -->
      ${typeCase(1010, 200)}
      <!-- window, night outside -->
      <rect x="490" y="150" width="150" height="200" fill="${DARK}" stroke="${DARK}" stroke-width="12"/>
      <rect x="500" y="160" width="130" height="180" fill="url(#gzL5)"/>
      <path d="M565 150 V350 M490 250 H640" stroke="${DARK}" stroke-width="8"/>
      <!-- the hanging lamp the light comes from -->
      <path d="M${CX} 46 V98" stroke="${DARK}" stroke-width="4"/>
      <path d="M${CX - 32} 98 h64 l22 38 h-108z" fill="${DARK}"/>
      <rect x="${CX - 40}" y="136" width="80" height="6" fill="${TAN}"/>
      <rect width="${W}" height="${H}" fill="url(#gzL6)"/>`; // the room stays in shade: it is only the backdrop

    svg.innerHTML = `
      <defs>${linePats('gzL')}</defs>
      <rect width="${W}" height="${H}" fill="${DARK}"/>
      ${room}
      <g id="gzDesk" stroke-linecap="square" stroke-linejoin="miter"></g>
      <g class="gz-paper" id="gzPaper"></g>
      <g pointer-events="none">${lightPool('gzL', LIGHT, `M-20 -20H${W + 20}V${H + 20}H-20Z`)}</g>`;
    const deskG = svg.querySelector('#gzDesk'), paperG = svg.querySelector('#gzPaper');

    function drawDesk(c) {
      const top = mix(LOW.top, HIGH.top, c);
      const [, , fr, fl] = top;
      const ink = `stroke="${DARK}" stroke-width="6"`;
      const lip = lerp(22, 30, c); // thickness of the desk top's front edge
      const fla = [fl[0], fl[1] + lip], fra = [fr[0], fr[1] + lip];
      // front panel down to the floor, with two drawers
      const panel = [fla, fra, [fr[0] - 20, H + 20], [fl[0] + 20, H + 20]];
      const dw = fr[0] - fl[0], dy = fla[1] + 26, dh = lerp(70, 90, c);
      const drawer = (u0, u1) => `<rect x="${f(fl[0] + dw * u0)}" y="${f(dy)}" width="${f(dw * (u1 - u0))}" height="${f(dh)}" fill="${MIDL}" ${ink}/>
        <rect x="${f(fl[0] + dw * (u0 + u1) / 2 - 18)}" y="${f(dy + dh / 2 - 5)}" width="36" height="10" fill="${DARK}"/>`;
      const seams = [0.3, 0.62].map(t => { const a = inQuad(top, 0, t), b = inQuad(top, 1, t); return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }).join('');
      // inkwell + quill, and a loose stack of old papers, sitting on the top
      const s = lerp(0.55, 1, c);
      const iw = inQuad(top, 0.84, 0.5), st = sub(top, 0.06, 0.24, 0.3, 0.78);
      deskG.innerHTML = `
        <polygon points="${poly(panel)}" fill="${MID}" ${ink}/>
        ${drawer(0.08, 0.44)}${drawer(0.56, 0.92)}
        <polygon points="${poly([fl, fr, fra, fla])}" fill="${MID}" ${ink}/>
        <polygon points="${poly(top)}" fill="${MIDL}"/>
        <path d="${seams}" stroke="${MID}" stroke-width="4"/>
        <polygon points="${poly(top)}" fill="none" ${ink}/>
        <polygon points="${poly(st.map(([x, y]) => [x + 6, y + 6]))}" fill="${MID}" stroke="${DARK}" stroke-width="3"/>
        <polygon points="${poly(st)}" fill="${TAN}" stroke="${DARK}" stroke-width="3"/>
        <g transform="translate(${f(iw[0])} ${f(iw[1])}) scale(${f(s)})">
          <path d="M-22 0 h44 v-30 q0 -10 -12 -10 h-20 q-12 0 -12 10z" fill="${DARK}"/>
          <rect x="-10" y="-48" width="20" height="10" fill="${DARK}"/>
          <path d="M4 -44 L58 -128 q10 4 2 22 L10 -40z" fill="${TAN}" stroke="${DARK}" stroke-width="3"/>
        </g>`;
      // the folded paper, in the light, slightly turned
      const P = sub(top, 0.33, 0.67, 0.2, 0.82).map(([x, y], i) => [x + [6, -4, 8, -6][i], y]);
      const line = (u0, u1, v0, v1, fill) => `<polygon points="${poly(sub(P, u0, u1, v0, v1))}" fill="${fill}"/>`;
      let cols = '';
      [[0.08, 0.46], [0.54, 0.92]].forEach(([u0, u1], c2) => {
        for (let k = 0; k < 8; k++) { // text lines; every third one ends short, like a paragraph end
          const v = 0.36 + k * 0.075;
          if (c2 === 1 && v < 0.64) continue; // right column top: the picture box
          cols += line(u0, u1 - (k % 3 === 2 ? 0.14 : 0), v, v + 0.03, MID);
        }
      });
      // centre line between the two columns: starts at the second dark bar (not through the masthead)
      const fold0 = inQuad(P, 0.5, 0.28), fold1 = inQuad(P, 0.5, 0.95);
      paperG.innerHTML = `
        <polygon points="${poly(P.map(([x, y]) => [x + 10, y + 10]))}" fill="${DARK}" opacity=".55"/>
        <polygon points="${poly(P)}" fill="${TAN}" stroke="${DARK}" stroke-width="5"/>
        ${line(0.08, 0.92, 0.07, 0.2, DARK)}
        ${line(0.08, 0.92, 0.25, 0.28, DARK)}
        ${cols}
        ${line(0.54, 0.92, 0.36, 0.62, `url(#gzL3)`)}
        <path d="M${f(fold0[0])} ${f(fold0[1])}L${f(fold1[0])} ${f(fold1[1])}" stroke="${MIDL}" stroke-width="4"/>`;
    }

    // ---- scroll → pose: the desk rises into view; once it has, the paper can be opened ----
    let landed = false, landSaid = false;
    scrollDriver(roomEl, p => {
      drawDesk(smooth(clamp(p / 0.85)));
      if (p >= 0.84 === landed) return;
      landed = !landed;
      svg.classList.toggle('landed', landed);
      // what to do now beats the entry line: show it at once instead of waiting behind it
      if (landed && !landSaid) { landSaid = true; hush(); say('책상 위에 오늘 자 신문이 접혀 있어요. 눌러서 펼쳐 보세요.', null, 4200); }
    }, () => { landed = false; svg.classList.remove('landed'); });

    // ---- open / close the paper ----
    let closeTimer = 0;
    function openPaper() {
      if (!landed || !openEl.hidden) return;
      clearTimeout(closeTimer);
      openEl.hidden = false;
      openEl.scrollTop = 0;
      void openEl.offsetWidth; // start from the rolled-up state so the transition runs
      openEl.classList.add('open');
      $('gzClose').focus({ preventScroll: true });
    }
    // ---- ads: like the wanted posters, clicking one moves the view in on it — the whole page zooms so that
    // ad fills the middle of the screen. Any click (or Esc) steps back out. ----
    const sheet = openEl.querySelector('.gz-sheet');
    let focused = null;
    function zoomTo(ad) {
      sheet.style.transform = ''; // measure the page at rest
      const sr = sheet.getBoundingClientRect(), r = ad.getBoundingClientRect();
      const s = Math.min(2.6, innerWidth * 0.86 / r.width, innerHeight * 0.8 / r.height);
      const ax = r.left + r.width / 2 - sr.left, ay = r.top + r.height / 2 - sr.top; // ad centre inside the page
      return `translate(${f(innerWidth / 2 - sr.left - s * ax)}px, ${f(innerHeight / 2 - sr.top - s * ay)}px) scale(${s.toFixed(3)})`;
    }
    function focusAd(ad) {
      focused = ad;
      openEl.classList.add('ad-zoom');
      sheet.style.transition = 'none';
      const t = zoomTo(ad);
      void sheet.offsetWidth;
      sheet.style.transition = '';
      sheet.style.transform = t;
    }
    function unfocusAd() {
      if (!focused) return false;
      focused = null;
      sheet.style.transform = '';
      setTimeout(() => { if (!focused) openEl.classList.remove('ad-zoom'); }, reduce ? 0 : 900);
      return true;
    }
    sheet.querySelectorAll('.ad').forEach(ad => ad.addEventListener('click', () => focusAd(ad)));
    // while zoomed in, the next click anywhere only steps back out
    openEl.addEventListener('click', e => { if (focused) { e.stopPropagation(); unfocusAd(); } }, true);
    addEventListener('resize', () => { if (focused) { sheet.style.transition = 'none'; sheet.style.transform = zoomTo(focused); void sheet.offsetWidth; sheet.style.transition = ''; } });

    function closePaper(instant) {
      if (openEl.hidden) return false;
      if (unfocusAd() && !instant) return true; // Esc: first step back out of the zoomed ad
      if (instant) { openEl.classList.remove('ad-zoom'); sheet.style.transform = ''; }
      openEl.classList.remove('open');
      clearTimeout(closeTimer);
      if (instant) openEl.hidden = true;
      else closeTimer = setTimeout(() => { openEl.hidden = true; }, reduce ? 0 : 1100);
      if (!instant) finish('gazette'); // read the paper and folded it: on to the next shop
      return true;
    }
    closeGazettePaper = closePaper;
    hotspot(paperG, '신문 펼치기', e => {
      if (e.type === 'click' && e.detail > 0) paperG.blur();
      openPaper();
    });
    $('gzClose').addEventListener('click', () => closePaper());
    openEl.addEventListener('click', e => { if (e.target === openEl) closePaper(); }); // click outside the page
  }

  /* ---------- diner: a dark room, a table under one light (Mood 02: dark ground, tan forms, vertical ink lines).
     Scrolling raises your eye from table height until you look down onto it; then the plate (hall service —
     no hands, just the dish) slides out of the dark at the far end of the table toward you.
     One 1280 × 896 SVG holds it all. The light is a halftone: rings of dark vertical lines that widen
     until they close into solid dark. ---------- */
  function buildDiner() {
    const roomEl = $('room-diner'), svg = $('dinerArt');
    const W = 1280, H = 896, CX = 640;

    // table key poses. LOW = entering: eye level, the top is a thin tilted strip.
    // HIGH = after scrolling: the eye has risen and looks down onto the top (sketch 2).
    // The room and the light never move; only the table changes with the viewpoint.
    // top: back-left, back-right, front-right, front-left · th: thickness of the front edge
    // legs: [top-left x, top-right x, top y, bottom-left x, bottom-right x]
    const LOW = {
      top: [[300, 482], [980, 482], [1140, 548], [140, 548]], th: 36,
      legs: [[320, 344, 520, 322, 346], [936, 960, 520, 938, 962], [154, 192, 584, 158, 196], [1088, 1126, 584, 1084, 1122]],
    };
    const HIGH = {
      top: [[330, 330], [950, 330], [1190, 648], [90, 648]], th: 42,
      legs: [[350, 374, 690, 352, 376], [906, 930, 690, 904, 928], [104, 156, 690, 116, 168], [1124, 1176, 690, 1112, 1164]],
    };
    const LIGHT = [CX, 500, 700, 360]; // centre x, y, radius x, y of the pool of light (fixed)
    // where the dish starts (far end of the table, in the dark) and where it stops (table centre, HIGH pose)
    const DISH_FROM = { y: 368, s: 0.45 }, DISH_TO = { y: 478, s: 0.86 };

    // ---- the saloon in the dark: walls, back bar, window. Only slivers of it survive the dark lines. ----
    function shelf(x0, x1, y, seed) {
      const r = rng(seed);
      let s = `<rect x="${x0 - 10}" y="${y}" width="${x1 - x0 + 20}" height="10" fill="${MID}" stroke="${DARK}" stroke-width="3"/>`, x = x0;
      while (x < x1 - 16) {
        if (r() < 0.2) { s += `<path d="M${f(x)} ${y} l3 -24 h16 l3 24z" fill="${DARK}"/>`; x += 28; continue; }
        const w = 13 + r() * 9, h = 36 + r() * 34, nk = 5 + r() * 2;
        s += `<rect x="${f(x)}" y="${f(y - h * 0.64)}" width="${f(w)}" height="${f(h * 0.64)}" fill="${DARK}"/>
          <rect x="${f(x + w / 2 - nk / 2)}" y="${f(y - h)}" width="${f(nk)}" height="${f(h * 0.4)}" fill="${DARK}"/>
          <rect x="${f(x + 3)}" y="${f(y - h * 0.56)}" width="3" height="${f(h * 0.36)}" fill="${MIDL}"/>`;
        x += w + 5 + r() * 12;
      }
      return s;
    }
    const sconce = (x, y) => `<path d="M${x - 4} ${y + 24} v20 h8 v-20z M${x - 16} ${y + 24} h32" fill="${DARK}" stroke="${DARK}" stroke-width="4"/>
      <path d="M${x - 13} ${y + 22} q-2 -26 13 -34 q15 8 13 34z" fill="${MIDL}" stroke="${DARK}" stroke-width="3"/>
      <rect x="${x - 3}" y="${y - 4}" width="6" height="14" fill="${TAN}"/>`;
    const room = `
      <rect width="${W}" height="${H}" fill="${MID}"/>
      ${Array.from({ length: 28 }, (_, k) => `<rect x="${k * 48}" y="0" width="6" height="520" fill="${DARK}"/>`).join('')}
      <rect width="${W}" height="46" fill="${DARK}"/>
      <rect y="452" width="${W}" height="16" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
      <rect y="520" width="${W}" height="${H - 520}" fill="${DARK}"/>
      <!-- back bar: arched mirror frame, bottle shelves, mounted horns -->
      <path d="M24 452 V180 Q220 108 416 180 V452Z" fill="${DARK}"/>
      <path d="M44 452 V192 Q220 130 396 192 V452Z" fill="${MID}" stroke="${MIDL}" stroke-width="3"/>
      ${shelf(50, 390, 262, 11)}${shelf(50, 390, 352, 12)}${shelf(50, 390, 442, 13)}
      <g fill="${MIDL}" stroke="${DARK}" stroke-width="4"><path d="M120 92 q-46 -6 -70 -40 q34 22 72 22 z M320 92 q46 -6 70 -40 q-34 22 -72 22 z"/>
        <path d="M118 74 h204 v18 h-204z"/><path d="M200 66 h40 l-6 52 h-28z"/></g>
      <!-- small framed portrait -->
      <rect x="806" y="150" width="70" height="88" fill="${MIDL}" stroke="${DARK}" stroke-width="8"/>
      <ellipse cx="841" cy="196" rx="18" ry="26" fill="${DARK}"/>
      <!-- window with curtains, night outside -->
      <rect x="968" y="128" width="210" height="270" fill="${DARK}" stroke="${DARK}" stroke-width="12"/>
      <rect x="980" y="140" width="186" height="246" fill="url(#dnL5)"/>
      <path d="M1073 128 V398 M968 262 H1178" stroke="${DARK}" stroke-width="8"/>
      <path d="M940 112 q30 150 -4 300 h60 q-28 -150 6 -300z M1206 112 q-30 150 4 300 h-60 q28 -150 -6 -300z" fill="${MIDL}" stroke="${DARK}" stroke-width="4"/>
      <path d="M920 108 H1226" stroke="${DARK}" stroke-width="10"/>
      ${sconce(520, 270)}${sconce(1240, 300)}
      <!-- the hanging lamp the light comes from -->
      <path d="M${CX} 46 V98" stroke="${DARK}" stroke-width="4"/>
      <path d="M${CX - 32} 98 h64 l22 38 h-108z" fill="${DARK}"/>
      <rect x="${CX - 40}" y="136" width="80" height="6" fill="${TAN}"/>
      <rect width="${W}" height="${H}" fill="url(#dnL6)"/>`; // the room stays in shade: it is only the backdrop

    // ---- the dish: the plate is drawn here, the chicken is your drawing (ASSETS.chicken, 640 × 377) ----
    const PIECES = [ // x, y, rotate, size, mirror — a loose heap, not rows: uneven spacing and angles,
      // pieces overlapping, and the last one lying on top of the others in the middle
      [-30, -60, 16, 0.86, -1], [86, -44, -9, 0.98, 1], [-124, -14, -24, 0.92, 1],
      [128, 20, 30, 0.84, -1], [-56, 32, 5, 1, -1], [24, -8, -15, 1.08, 1],
    ].slice(0, CONTENT.food.pieces);
    const CW = 172, CH = CW * 377 / 640;
    const dish = `
      <path d="${ell(14, 34, 268, 112)}" fill="url(#dnL6)"/>
      <path d="${ell(0, 14, 252, 118)}" fill="${MID}" stroke="${DARK}" stroke-width="5"/>
      <path d="${ell(0, 0, 252, 118)}" fill="${TAN}" stroke="${DARK}" stroke-width="5"/>
      <path d="${ell(0, -2, 178, 80)}" fill="url(#dnL2)"/>
      <path d="${ell(0, 8, 172, 72)}" fill="${TAN}"/>
      <path d="${ell(0, -2, 178, 80)}" fill="none" stroke="${MID}" stroke-width="3"/>
      <text x="0" y="22" text-anchor="middle" font-family="Rye" font-size="66" fill="${DARK}" id="plateU" opacity="0">${CONTENT.initials[1]}</text>
      ${PIECES.map(([x, y, a, k, m]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k * m} ${k})"><g class="chicken">
        <image href="${ASSETS.chicken}" x="${-CW / 2}" y="${f(-CH / 2)}" width="${CW}" height="${f(CH)}"/></g></g>`).join('')}
      <g class="steam" id="steam" fill="none" stroke="${TAN}" stroke-width="5" stroke-linecap="square">
        <path d="M-70 -110 q16 -24 0 -48 q-16 -24 0 -48"/><path d="M0 -124 q16 -24 0 -48 q-16 -24 0 -48"/><path d="M70 -110 q16 -24 0 -48 q-16 -24 0 -48"/>
      </g>`;

    svg.innerHTML = `
      <defs>${linePats('dnL')}</defs>
      <rect width="${W}" height="${H}" fill="${DARK}"/>
      ${room}
      <g id="dnTable" stroke-linecap="square" stroke-linejoin="miter"></g>
      <g id="dnDish" opacity="0"><g class="dish-in" id="dnDishIn">${dish}</g></g>
      <g pointer-events="none">${lightPool('dnL', LIGHT, `M-20 -20H${W + 20}V${H + 20}H-20Z`)}</g>`;

    const tableG = svg.querySelector('#dnTable');
    const dishG = svg.querySelector('#dnDish'), dishIn = svg.querySelector('#dnDishIn');
    const mix = (A, B, t) => A.map((v, i) => (Array.isArray(v) ? mix(v, B[i], t) : lerp(v, B[i], t)));
    const poly = pts => pts.map(q => `${f(q[0])},${f(q[1])}`).join(' ');
    const along = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

    function drawTable(c) {
      const top = mix(LOW.top, HIGH.top, c), th = lerp(LOW.th, HIGH.th, c), legs = mix(LOW.legs, HIGH.legs, c);
      const [bl, br, fr, fl] = top, frD = [fr[0], fr[1] + th], flD = [fl[0], fl[1] + th];
      let s = '';
      const ink = `stroke="${DARK}" stroke-width="6"`;
      // back legs darker (further away); then the front edge, the top, its plank seams, and the top's outline last
      legs.forEach(([tl, tr, ty, lb, rb], i) => {
        s += `<polygon points="${poly([[tl, ty], [tr, ty], [rb, H + 20], [lb, H + 20]])}" fill="${i < 2 ? DARK : MID}" ${ink}/>`;
      });
      const seams = [0.24, 0.47, 0.7].map(t => { const a = along(bl, br, t), b = along(fl, fr, t); return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }).join('');
      tableG.innerHTML = `${s}<polygon points="${poly([fl, fr, frD, flD])}" fill="${MID}" ${ink}/>
        <polygon points="${poly(top)}" fill="${MIDL}"/>
        <path d="${seams}" stroke="${MID}" stroke-width="4"/>
        <polygon points="${poly(top)}" fill="none" ${ink}/>`;
    }
    // ---- scroll → pose: the eye rises over the table, then the dish slides out of the dark toward you ----
    const eo = t => 1 - Math.pow(1 - t, 3);
    let eaten = 0, landed = false, landSaid = false;
    scrollDriver(roomEl, p => {
      const d = clamp((p - 0.62) / 0.28), e = eo(d);
      drawTable(smooth(clamp(p / 0.6)));
      dishG.setAttribute('opacity', d > 0 ? 1 : 0);
      dishG.setAttribute('transform', `translate(${CX} ${f(lerp(DISH_FROM.y, DISH_TO.y, e))}) scale(${f(lerp(DISH_FROM.s, DISH_TO.s, e))})`);
      if (e >= 0.98 === landed) return; // counts as landed once it looks settled, not only at the very bottom
      landed = !landed;
      svg.classList.toggle('landed', landed);
      if (!landed) return;
      dishIn.classList.remove('clink'); void dishIn.getBBox(); dishIn.classList.add('clink');
      if (!landSaid && eaten < PIECES.length) { landSaid = true; hush(); say(`늘 먹던 ${CONTENT.food.name}${(CONTENT.food.name.charCodeAt(CONTENT.food.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 나왔어요. 한 조각씩 눌러 보세요.`, 'Your usual. Go on, one piece at a time.', 4200); }
    }, () => { landed = false; svg.classList.remove('landed'); });

    // ---- eating ----
    const steam = svg.querySelector('#steam');
    svg.querySelectorAll('.chicken').forEach(ch => hotspot(ch, `${CONTENT.food.name} 한 조각`, e => {
      if (e.type === 'click' && e.detail > 0) ch.blur(); // mouse click: don't leave it focused
      if (ch.classList.contains('gone') || !landed) return;
      ch.classList.add('gone');
      eaten++;
      if (eaten === PIECES.length) { // each piece just vanishes quietly; only the empty plate gets a line
        steam.classList.add('gone');
        svg.querySelector('#plateU').setAttribute('opacity', 1);
        say(`접시가 비었습니다. 바닥에 '${CONTENT.initials[1]}'라고 적혀 있네요.`, 'The plate is empty.');
        finish('diner');
      }
    }));
  }

  /* Mood 02 for a flat image (the same two layers as the street's post shader, on a 2D canvas):
     the picture is cropped to w × h, every pixel snaps to dark / mid / tan, and where the brightness sits
     between two tones square vertical ink lines of the next tone appear, one per `pitch` px. Returns a PNG URL. */
  // img: an <img> or a <canvas>. keepAlpha: see-through stays see-through (a cut-out layer, e.g. a figure)
  function moodify(img, w, h, pitch, lo = HT.lo, hi = HT.hi, keepAlpha = false) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), o = c.getContext('2d');
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(w / iw, h / ih); // cover-crop, centred
    o.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
    const d = o.getImageData(0, 0, w, h), px = d.data, tone = new Float32Array(w * h);
    const alpha = keepAlpha ? Uint8Array.from({ length: w * h }, (_, i) => (px[i * 4 + 3] > 110 ? 255 : 0)) : null;
    for (let i = 0; i < w * h; i++) // 0..2 = dark..mid..tan
      tone[i] = clamp(((0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255 - lo) / (hi - lo)) * 1.999;
    const C = [DARK, MID, TAN].map(hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)));
    const half = pitch / 2;
    for (let y = 0; y < h; y++) {
      const cy = Math.min(h - 1, Math.floor((Math.floor(y / half) + 0.5) * half));
      for (let x = 0; x < w; x++) {
        const i = y * w + x, b = tone[i], band = Math.floor(b), col = Math.floor(x / pitch);
        const bc = tone[cy * w + Math.min(w - 1, Math.floor((col + 0.5) * pitch))]; // sample at the column centre
        const fr = Math.floor(bc) === band ? bc - band : b - band;
        const lw = Math.floor(pitch * smooth(clamp((fr - INK_LINES.from) / (INK_LINES.to - INK_LINES.from))) + 0.5);
        const t = C[band + (lw >= 1 && Math.abs(x + 0.5 - (col + 0.5) * pitch) <= lw / 2 ? 1 : 0)];
        px.set([t[0], t[1], t[2], alpha ? alpha[i] : 255], i * 4);
      }
    }
    o.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
  }

  /* ---------- the worn comic, taken off the shelf: a real book in front of you.
     Faces, in reading order: cover · title page · the photographed pages · the last page (the first initial).
     Each leaf carries two faces (front / back) and is hinged at the spine. Like the printed manga it reads
     right to left: unread leaves lie on the LEFT, and turning a page swings the left leaf over to the right.
     Closed, the cover sits alone in the middle; opening it slides the book over so the spread is centred. ---------- */
  let closeComicBook = () => false; // set below; returns true if it closed something (used by Esc / exit)
  let openComicBook = () => {};
  function buildComicBook() {
    const openEl = $('cbOpen'), book = $('cbook');
    const { title, pages, cover } = CONTENT.comic;
    const page = (inner, cls = 'cb-paper') => `<div class="cb-face ${cls}">${inner}</div>`;
    const faces = [
      page(`<img alt="${title} 1권 표지" draggable="false">`, 'cb-cover'),
      page(`<div class="cb-titlepage"><b class="kr">${title}</b><span class="mono">1</span></div>`),
      ...pages.map((src, k) => page(`<img src="${src}" alt="${title} ${k + 1}쪽" draggable="false">`)),
      page(`<div class="cb-last"><b class="cb-sign">${CONTENT.initials[0]}</b></div>`),
    ];
    if (faces.length % 2) faces.push(page('')); // every leaf needs a back
    let html = '<div class="cb-board" aria-hidden="true"></div>';
    for (let k = 0; k < faces.length; k += 2) html += `<div class="cb-leaf"><div class="cb-side front">${faces[k]}</div><div class="cb-side back">${faces[k + 1]}</div></div>`;
    book.innerHTML = html;
    const els = [...book.querySelectorAll('.cb-leaf')];
    // the cover photo is redrawn in the site's look (a brighter range than the street: the photo is mostly mid-tones)
    const src = new Image();
    src.onload = () => { book.querySelector('.cb-cover img').src = moodify(src, 600, 900, 10, 0.16, 0.72); };
    src.src = cover;

    let turned = 0, settle = 0; // turned: how many leaves have gone over to the right
    function layout() { // left stack: the next unread leaf on top · right stack: the last one turned on top
      els.forEach((el, k) => { el.classList.toggle('over', k < turned); el.style.zIndex = k < turned ? 10 + k : 10 + els.length - k; });
      book.classList.toggle('closed', turned === 0);
      book.classList.toggle('done', turned === els.length);
    }
    function turn(d) {
      const k = d > 0 ? turned : turned - 1;
      if (k < 0 || k >= els.length) return;
      turned += d;
      layout();
      els[k].style.zIndex = 100; // above both stacks while it swings
      clearTimeout(settle);
      settle = setTimeout(layout, reduce ? 0 : 900);
      if (turned === els.length) setTimeout(() => sayNow(`책 맨 뒤에 '${CONTENT.initials[0]}'라고 적혀 있어요.`, 4200), reduce ? 0 : 700);
    }
    // closed: any click opens the cover · then the left half reads on (closes the book at the end), the right half goes back
    book.addEventListener('click', e => {
      const r = book.getBoundingClientRect();
      if (turned && e.clientX >= r.left + r.width / 2) turn(-1);
      else if (turned < els.length) turn(1);
      else closeBook();
    });

    let closeTimer = 0;
    function openBook() {
      if (!openEl.hidden) return;
      clearTimeout(closeTimer);
      turned = 0;
      layout();
      openEl.hidden = false;
      void openEl.offsetWidth; // start from the closed state so the transition runs
      openEl.classList.add('open');
      $('cbClose').focus({ preventScroll: true });
      sayNow('표지를 눌러 펼쳐 보세요. 왼쪽 쪽을 누르면 넘어갑니다.', 3600);
    }
    function closeBook(instant) {
      if (openEl.hidden) return false;
      openEl.classList.remove('open');
      clearTimeout(closeTimer);
      const done = () => { openEl.hidden = true; turned = 0; layout(); };
      if (instant || reduce) done(); else closeTimer = setTimeout(done, 600);
      $('wornBook').focus({ preventScroll: true });
      return true;
    }
    openComicBook = openBook;
    closeComicBook = closeBook;
    $('cbClose').addEventListener('click', () => closeBook());
    openEl.addEventListener('click', e => { if (e.target === openEl) closeBook(); }); // click outside the book
    openEl.addEventListener('keydown', e => { // RTL: ← reads on, → goes back
      if (e.key === 'ArrowLeft' && turned < els.length) turn(1);
      if (e.key === 'ArrowRight') turn(-1);
    });
  }

  /* ---------- study: one dark room you look around (Mood 02, like the gazette and the diner).
     The whole room is one wide 3600 × 896 drawing in three bays, each under its own lamp:
       A  0–1200     reading corner (coat stand, armchair, side table)
       B  1200–2400  the comic bookshelf (worn book + easter eggs)
       C  2400–3600  the desk with the letter puzzle, the window above it
     Scrolling turns your view across the room: the drawing pans sideways (#studyPan), the two pillars in
     front (#studyFront) pan a little faster so the room has depth. Each bay holds still for a while. ---------- */
  const puzzle = { order: [2, 0, 1], pick: -1, solved: false };
  let studyGoDesk = () => {}; // set below: turns the view to the desk (used by the finale)

  function buildStudyRoom() {
    const roomEl = $('room-study'), svg = $('studyArt'), front = $('studyFront'), pan = $('studyPan');
    const winEl = $('win');
    const W = 3600, H = 896;
    const BAY = [600, 1800, 3000]; // centre x of each bay (and of its lamp's pool of light)
    const FLOOR = 620;             // wall meets floor
    const ink = (w = 5) => `stroke="${DARK}" stroke-width="${w}"`;
    // ---- drawing helpers: pencil-ish wood grain, line shading, cast shadows ----
    const R = rng(7);
    const wav = (x0, y0, len, amp, vertical) => { // one jittery grain stroke
      let d = `M${f(x0)} ${f(y0)}`;
      const n = Math.max(2, Math.round(len / 36));
      for (let i = 1; i <= n; i++) {
        const t = i / n, o = (R() - 0.5) * amp * 2;
        d += vertical ? ` L${f(x0 + o)} ${f(y0 + len * t)}` : ` L${f(x0 + len * t)} ${f(y0 + o)}`;
      }
      return d;
    };
    const grain = (x, y, w, h, gap = 10, col = MID, sw = 2) => { // horizontal grain inside a box
      let d = '';
      for (let yy = y + gap * 0.7; yy < y + h - 3; yy += gap * (0.7 + R() * 0.6)) {
        const s = x + R() * w * 0.25, e = x + w - R() * w * 0.25;
        d += wav(s, yy, e - s, 1.4, false) + ' ';
      }
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    };
    const grainV = (x, y, w, h, n = 2, col = MID, sw = 2) => { // vertical grain (wall planks, posts)
      let d = '';
      for (let i = 0; i < n; i++) { const xx = x + 8 + R() * (w - 16), s = y + R() * h * 0.2; d += wav(xx, s, h * (0.6 + R() * 0.35), 1.3, true) + ' '; }
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    };
    const lines = (x, y, w, h, n) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#stL${n})"/>`; // shading
    const shadow = (cx, cy, rx, ry, n = 6) => `<path d="${ell(cx, cy, rx, ry)}" fill="url(#stL${n})"/>`;      // cast shadow
    const nail = (x, y, c = DARK) => `<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${c}"/>`;
    const pull = (x, y) => `<path d="M${x - 12} ${y} q12 14 24 0" fill="none" stroke="${TAN}" stroke-width="4"/><path d="M${x - 12} ${y} q12 14 24 0" fill="none" ${ink(1.5)}/>
      <circle cx="${x - 12}" cy="${y}" r="4" fill="${TAN}" ${ink(1.5)}/><circle cx="${x + 12}" cy="${y}" r="4" fill="${TAN}" ${ink(1.5)}/>`;
    // hanging lamp: chain, canopy, fluted shade with a lit rim
    const lamp = cx => `
      <path d="M${cx - 22} 46 h44 v8 h-44z" fill="${MID}" ${ink(3)}/>
      ${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${cx}" cy="${60 + i * 7}" rx="${i % 2 ? 2 : 4}" ry="4" fill="none" ${ink(2.5)}/>`).join('')}
      <path d="M${cx - 10} 98 h20 l4 8 h-28z" fill="${DARK}"/>
      <path d="M${cx - 34} 106 h68 l30 36 h-128z" fill="${DARK}"/>
      <path d="M${cx - 20} 108 l-14 32 M${cx} 108 v32 M${cx + 20} 108 l14 32" stroke="${MID}" stroke-width="3"/>
      <path d="${ell(cx, 142, 64, 7)}" fill="${TAN}" ${ink(3)}/>
      <path d="M${cx - 12} 148 q12 14 24 0z" fill="${TAN}"/>`;

    // ---- the room shell: plank wall with nails, crown moulding, wainscot panels, baseboard, floorboards ----
    let planks = '', px = 0;
    while (px < W) {
      const pw = 42 + R() * 26;
      planks += `<rect x="${f(px)}" y="46" width="5" height="${440 - 46}" fill="${DARK}"/>
        ${grainV(px + 5, 66, pw - 5, 360, 2, DARK, 1.6)}${nail(px + pw / 2, 78)}${nail(px + pw / 2, 420)}
        ${R() < 0.12 ? `<path d="${ell(px + pw / 2, 200 + R() * 160, 6, 3)}" fill="none" ${ink(2)}/>` : ''}`;
      px += pw;
    }
    let panels = '';
    for (let x = 12; x < W - 100; x += 180) {
      panels += `<rect x="${x}" y="474" width="156" height="104" fill="${MIDL}" ${ink(3)}/>
        <rect x="${x + 14}" y="488" width="128" height="76" fill="${MID}" ${ink(2)}/>
        <path d="M${x + 14} 564 V488 H${x + 142}" fill="none" stroke="${TAN}" stroke-width="2"/>
        ${lines(x + 14, 552, 128, 12, 3)}`;
    }
    let floor = `<rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="${DARK}"/>`;
    const FROWS = [620, 642, 668, 700, 740, 790, 850, 920];
    for (let i = 1; i < FROWS.length; i++) {
      const y0 = FROWS[i - 1], y1 = FROWS[i], bl = 160 + i * 70;
      floor += `<path d="M0 ${y1} H${W}" stroke="${MID}" stroke-width="2"/>`;
      for (let x = (i % 2) * bl / 2 + R() * 60; x < W; x += bl * (0.8 + R() * 0.5)) floor += `<path d="M${f(x)} ${y0} V${y1}" stroke="${MID}" stroke-width="2"/>`;
      if (y1 - y0 > 28) floor += grain(0, y0, W, y1 - y0, 16, MID, 1.2);
    }
    const shell = `
      <rect width="${W}" height="${H}" fill="${MID}"/>
      ${planks}
      <rect width="${W}" height="46" fill="${DARK}"/>
      <rect y="46" width="${W}" height="16" fill="${MIDL}" ${ink(3)}/>
      ${Array.from({ length: Math.ceil(W / 24) }, (_, k) => `<rect x="${k * 24 + 6}" y="62" width="12" height="8" fill="${DARK}"/>`).join('')}
      ${lines(0, 70, W, 18, 2)}
      <rect y="440" width="${W}" height="16" fill="${MIDL}" ${ink(3)}/><path d="M0 446 H${W}" stroke="${TAN}" stroke-width="2"/>
      ${lines(0, 456, W, 12, 4)}
      <rect y="456" width="${W}" height="134" fill="${MID}"/>
      ${panels}
      <rect y="590" width="${W}" height="30" fill="${MIDL}" ${ink(3)}/><path d="M0 596 H${W}" stroke="${TAN}" stroke-width="2"/>${lines(0, 606, W, 14, 3)}
      ${floor}
      ${lines(0, FLOOR, W, 18, 6)}
      ${[1200, 2400].map(x => `<rect x="${x - 26}" y="0" width="52" height="${FLOOR}" fill="${DARK}"/>`).join('')}`;

    // ---- bay A: reading corner — rug, wingback chair, side table with an oil lamp, coat stand, framed comic, wall clock ----
    const r = rng(94);
    const rug = (() => {
      const P = [[380, 690], [820, 690], [910, 806], [290, 806]];
      const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      const q = (u, v) => mid(mid(P[0], P[1], u), mid(P[3], P[2], u), v);
      const quad = (u0, u1, v0, v1) => [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)].map(p => p.map(f).join(',')).join(' ');
      let s = `<polygon points="${quad(0, 1, 0, 1)}" fill="${MIDL}" ${ink(4)}/>
        <polygon points="${quad(0.03, 0.97, 0.1, 0.9)}" fill="${MID}" ${ink(2)}/>
        <polygon points="${quad(0.06, 0.94, 0.2, 0.8)}" fill="${MIDL}"/>`;
      // stepped diamonds down the middle, zigzag bands top and bottom (a Navajo-style weave)
      [0.3, 0.5, 0.7].forEach((u, k) => {
        const c = q(u, 0.5), a = q(u - 0.09, 0.5), b = q(u + 0.09, 0.5), t = q(u, 0.24), bt = q(u, 0.76);
        s += `<polygon points="${[t, b, bt, a].map(p => p.map(f).join(',')).join(' ')}" fill="${k === 1 ? TAN : DARK}" ${ink(2)}/>`;
        s += `<polygon points="${[q(u, 0.36), q(u + 0.045, 0.5), q(u, 0.64), q(u - 0.045, 0.5)].map(p => p.map(f).join(',')).join(' ')}" fill="${k === 1 ? DARK : TAN}"/>`;
        void c;
      });
      for (let i = 0; i < 16; i++) {
        const u0 = 0.06 + i * 0.055;
        s += `<polygon points="${[q(u0, 0.13), q(u0 + 0.0275, 0.18), q(u0 + 0.055, 0.13)].map(p => p.map(f).join(',')).join(' ')}" fill="${TAN}"/>`;
        s += `<polygon points="${[q(u0, 0.87), q(u0 + 0.0275, 0.82), q(u0 + 0.055, 0.87)].map(p => p.map(f).join(',')).join(' ')}" fill="${TAN}"/>`;
      }
      for (let v = 0.06; v < 1; v += 0.06) { // fringe on the short ends
        const a = q(0, v), b = q(1, v);
        s += `<path d="M${f(a[0])} ${f(a[1])} l-14 2 M${f(b[0])} ${f(b[1])} l14 2" ${ink(2)}/>`;
      }
      return s;
    })();
    const chair = `
      ${shadow(560, 708, 210, 20, 6)}
      <!-- wingback: back with tufting, wings, rolled arms with nailheads, seat cushion, skirt, turned legs -->
      <path d="M440 600 V360 Q440 302 484 296 Q560 270 636 296 Q680 302 680 360 V600Z" fill="${MIDL}" ${ink(6)}/>
      ${[330, 380, 430, 480].map((y, j) => [0, 1, 2, 3].map(i => {
        const x = 476 + i * 56 + (j % 2 ? 28 : 0);
        return x < 664 ? `<path d="M${x - 14} ${y - 22} L${x} ${y} L${x + 14} ${y - 22}" fill="none" stroke="${MID}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="${DARK}"/>` : '';
      }).join('')).join('')}
      <path d="M440 360 Q398 368 400 440 L408 526 H440Z" fill="${MID}" ${ink(5)}/>${lines(400, 380, 40, 146, 3)}
      <path d="M680 360 Q722 368 720 440 L712 526 H680Z" fill="${MIDL}" ${ink(5)}/>
      <rect x="452" y="528" width="216" height="52" fill="${TAN}" ${ink(5)}/><path d="M460 554 H660" stroke="${MIDL}" stroke-width="3"/>
      <path d="M394 624 V516 Q394 484 428 484 Q462 484 462 516 V624Z" fill="${MID}" ${ink(6)}/>${lines(394, 500, 68, 124, 3)}
      <path d="${ell(428, 506, 26, 20)}" fill="${MIDL}" ${ink(4)}/><path d="M428 506 m-10 0 a10 8 0 1 1 10 8" fill="none" ${ink(2.5)}/>
      <path d="M658 624 V516 Q658 484 692 484 Q726 484 726 516 V624Z" fill="${MIDL}" ${ink(6)}/>
      <path d="${ell(692, 506, 26, 20)}" fill="${TAN}" ${ink(4)}/><path d="M692 506 m-10 0 a10 8 0 1 1 10 8" fill="none" ${ink(2.5)}/>
      ${[540, 560, 580, 600].map(y => nail(400, y, TAN) + nail(720, y, TAN)).join('')}
      <rect x="388" y="600" width="344" height="50" fill="${MID}" ${ink(6)}/>
      ${Array.from({ length: 15 }, (_, i) => nail(404 + i * 22, 612, TAN)).join('')}
      <path d="M392 650 h336" stroke="${DARK}" stroke-width="4"/>
      ${[414, 706].map(x => `<path d="M${x - 9} 650 h18 l-3 12 q8 8 0 16 l-4 22 h-4 l-4 -22 q-8 -8 0 -16z" fill="${MIDL}" ${ink(3)}/>`).join('')}`;
    const sideTable = `
      ${shadow(880, 706, 90, 12, 6)}
      <path d="M874 570 h12 l4 28 q12 16 0 30 l-4 50 h-12 l-4 -50 q-12 -14 0 -30z" fill="${MIDL}" ${ink(3)}/>
      <path d="M880 676 q-30 4 -52 26 M880 676 q30 4 52 26 M880 676 v28" fill="none" ${ink(6)}/>
      <path d="${ell(880, 568, 94, 22)}" fill="${MID}" ${ink(4)}/>
      <path d="${ell(880, 556, 94, 22)}" fill="${MIDL}" ${ink(4)}/>${grain(800, 540, 160, 30, 9, MID, 1.6)}
      <!-- stack of comics, page edges showing -->
      <rect x="812" y="530" width="86" height="16" fill="${TAN}" ${ink(2.5)}/><path d="M816 535 h74 M816 540 h74" stroke="${MIDL}" stroke-width="1.5"/>
      <rect x="818" y="514" width="80" height="16" fill="${MID}" ${ink(2.5)}/><path d="M822 519 h68 M822 524 h68" stroke="${MIDL}" stroke-width="1.5"/>
      <g transform="rotate(-5 856 506)"><rect x="808" y="498" width="88" height="16" fill="${TAN}" ${ink(2.5)}/><rect x="808" y="498" width="12" height="16" fill="${DARK}"/></g>
      <!-- oil lamp: base, glass font, collar, tall chimney, flame -->
      <path d="${ell(930, 544, 22, 6)}" fill="${MID}" ${ink(2.5)}/>
      <path d="M916 542 q-6 -26 14 -34 q20 8 14 34z" fill="${MIDL}" ${ink(2.5)}/>
      <rect x="922" y="500" width="16" height="8" fill="${DARK}"/>
      <path d="M924 500 q-8 -14 0 -26 q-4 -12 0 -24 h12 q4 12 0 24 q8 12 0 26z" fill="${TAN}" ${ink(2.5)}/>
      <path d="M930 488 q-5 -8 0 -16 q5 8 0 16z" fill="${DARK}"/>`;
    const coatStand = `
      ${shadow(200, 704, 70, 9, 6)}
      <path d="M196 140 h8 v548 h-8z" fill="${MIDL}" ${ink(3)}/>
      ${[200, 330, 470, 620].map(y => `<path d="${ell(200, y, 9, 5)}" fill="${MID}" ${ink(2.5)}/>`).join('')}
      <circle cx="200" cy="132" r="12" fill="${MIDL}" ${ink(3)}/>
      <path d="M200 690 q-30 2 -54 16 M200 690 q30 2 54 16 M200 690 v18" fill="none" ${ink(7)}/>
      <path d="M200 162 q-30 -2 -34 -22 M200 162 q30 -2 34 -22" fill="none" ${ink(5)}/>
      <!-- cowboy hat on the left hook -->
      <path d="M118 142 q48 -14 96 0 q-6 10 -48 12 q-42 -2 -48 -12z" fill="${MID}" ${ink(3)}/>
      <path d="M140 140 q-2 -30 10 -40 q16 8 32 0 q12 10 10 40z" fill="${MIDL}" ${ink(3)}/>
      <path d="M166 104 v12" stroke="${MID}" stroke-width="3"/><rect x="140" y="128" width="52" height="8" fill="${DARK}"/>
      <!-- long duster coat on the right hook: collar, lapels, folds, buttons -->
      <path d="M222 150 q36 10 40 60 l14 230 q4 70 -4 130 h-86 q-10 -60 -4 -130 l10 -230 q4 -50 30 -60z" fill="${MIDL}" ${ink(4)}/>
      ${lines(240, 210, 34, 360, 2)}
      <path d="M212 168 l18 60 l16 -60 M230 228 v320 M206 300 q-4 120 -6 250 M256 300 q6 120 8 250 M244 420 q4 80 2 150" fill="none" stroke="${MID}" stroke-width="3"/>
      <path d="M212 168 l18 60 l16 -60" fill="none" ${ink(3)}/>
      ${[260, 310, 360].map(y => `<circle cx="236" cy="${y}" r="4" fill="${DARK}"/>`).join('')}`;
    const comicFrame = (() => { // framed comic page: bevelled frame on a wire from a nail
      let s = `<path d="M810 136 L716 172 M810 136 L904 172" ${ink(2)}/>${nail(810, 136)}
        <rect x="696" y="166" width="228" height="178" fill="${DARK}"/>
        <rect x="704" y="174" width="212" height="162" fill="${MID}" ${ink(2)}/><path d="M704 336 V174 H916" fill="none" stroke="${MIDL}" stroke-width="3"/>
        <rect x="716" y="186" width="188" height="138" fill="${TAN}" ${ink(2)}/>`;
      [[722, 192, 86, 58], [814, 192, 84, 58], [722, 256, 56, 62], [784, 256, 114, 62]].forEach(([x, y, w, h], k) => {
        s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k === 3 ? 'url(#stL3)' : MIDL}" ${ink(2.5)}/>`;
      });
      return s + `<path d="${ell(752, 222, 12, 14)}" fill="${DARK}"/><path d="M836 208 h44 v18 h-44z" fill="${TAN}" ${ink(1.5)}/>`;
    })();
    const clock = `
      <!-- regulator wall clock: crest, dial, glass door with pendulum, drop finial -->
      <path d="M996 150 q44 -40 88 0z" fill="${MIDL}" ${ink(3)}/>
      <rect x="992" y="150" width="96" height="236" fill="${MID}" ${ink(4)}/>${grainV(992, 150, 96, 236, 2, DARK, 1.4)}
      <circle cx="1040" cy="200" r="34" fill="${TAN}" ${ink(4)}/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${f(1040 + Math.sin(a) * 28)} ${f(200 - Math.cos(a) * 28)} L${f(1040 + Math.sin(a) * 24)} ${f(200 - Math.cos(a) * 24)}" ${ink(2)}/>`; }).join('')}
      <path d="M1040 200 L1040 178 M1040 200 L1056 208" ${ink(3)}/><circle cx="1040" cy="200" r="3" fill="${DARK}"/>
      <rect x="1006" y="246" width="68" height="124" fill="${DARK}"/>${lines(1006, 246, 68, 124, 2)}
      <path d="M1040 250 V332" stroke="${TAN}" stroke-width="2"/><circle cx="1040" cy="342" r="13" fill="${TAN}" ${ink(2)}/>
      <path d="M1026 386 h28 l-14 22z" fill="${MIDL}" ${ink(3)}/>`;
    const bayA = `${rug}${coatStand}${comicFrame}${clock}${chair}${sideTable}`;

    // ---- bay B: the comic bookshelf — cornice, fluted posts, plinth; books of every kind; a library ladder ----
    const SX0 = 1460, SX1 = 2140, ST = 160, ROWS = [290, 420, 550, 680];
    const tones = [TAN, MIDL, MID, TAN, MIDL];
    const book = (x, sy, bw, bh, k) => { // one standing book: spine bands, a label, title marks
      const fill = tones[k % tones.length], hatch = k % 4 === 1 ? `<rect x="${f(x)}" y="${f(sy - bh)}" width="${f(bw)}" height="${f(bh)}" fill="url(#stL${2 + (k % 3)})"/>` : '';
      const contra = fill === MID ? TAN : DARK;
      const ly = sy - bh * (0.62 + (k % 3) * 0.05);
      return `<rect x="${f(x)}" y="${f(sy - bh)}" width="${f(bw)}" height="${f(bh)}" fill="${fill}" ${ink(2.5)}/>${hatch}
        <path d="M${f(x)} ${f(sy - bh + 8)} h${f(bw)} M${f(x)} ${f(sy - bh + 13)} h${f(bw)} M${f(x)} ${f(sy - 9)} h${f(bw)} M${f(x)} ${f(sy - 14)} h${f(bw)}" stroke="${contra}" stroke-width="1.6"/>
        ${bw > 22 && k % 2 ? `<rect x="${f(x + 4)}" y="${f(ly)}" width="${f(bw - 8)}" height="16" fill="${contra}"/><path d="M${f(x + 8)} ${f(ly + 8)} h${f(bw - 16)}" stroke="${fill}" stroke-width="2"/>`
          : `<path d="M${f(x + bw / 2)} ${f(ly)} v${f(bh * 0.28)}" stroke="${contra}" stroke-width="2" stroke-dasharray="6 4"/>`}`;
    };
    let books = '', worn = '', egg = '';
    ROWS.forEach((sy, row) => {
      let x = SX0 + 30, k = row * 7;
      while (x < SX1 - 56) {
        if (row === 1 && !worn && x > 1760) {
          worn = `<g class="worn" id="wornBook"><g>
            <rect x="${f(x)}" y="${sy - 112}" width="42" height="112" fill="${TAN}" ${ink(3)}/>
            <path d="M${f(x)} ${sy - 100} h42 M${f(x)} ${sy - 95} h42 M${f(x)} ${sy - 17} h42 M${f(x)} ${sy - 12} h42" ${ink(2)}/>
            <path d="M${f(x + 3)} ${sy - 112} q4 6 0 14 M${f(x + 39)} ${sy - 90} q-5 8 0 16 M${f(x + 6)} ${sy - 40} q5 6 0 12" fill="none" stroke="${MID}" stroke-width="2"/>
            <rect x="${f(x + 8)}" y="${sy - 74}" width="26" height="30" fill="${MIDL}" ${ink(2)}/></g></g>`;
          x += 46; continue;
        }
        if (row === 2 && !egg && x > 1930) {
          egg = `<g class="egg"><g>
            <rect x="${f(x + 4)}" y="${sy - 64}" width="26" height="40" fill="${TAN}" ${ink(2)}/>
            <path d="M${f(x + 9)} ${sy - 57} h16 M${f(x + 9)} ${sy - 51} h11" stroke="${DARK}" stroke-width="2"/>
            <path d="M${f(x + 8)} ${sy - 30} l18 0 l-4 -14z" fill="${MIDL}" ${ink(2)}/><circle cx="${f(x + 17)}" cy="${sy - 35}" r="1.8" fill="${DARK}"/></g>
            <!-- secret recipe note (a cheese wedge on it), hidden behind the tilting book -->
            <g class="egg-book" id="eggRecipe"><rect class="hit" x="${f(x - 6)}" y="${sy - 116}" width="46" height="116" fill="transparent"/><g><rect x="${f(x)}" y="${sy - 110}" width="34" height="110" fill="${MID}" ${ink(3)}/>
            <path d="M${f(x)} ${sy - 98} h34 M${f(x)} ${sy - 93} h34 M${f(x)} ${sy - 16} h34 M${f(x)} ${sy - 11} h34" stroke="${TAN}" stroke-width="2"/>
            <rect x="${f(x + 6)}" y="${sy - 70}" width="22" height="18" fill="${TAN}"/></g></g></g>`;
          x += 38; continue;
        }
        const roll = r();
        if (roll < 0.07 && x < SX1 - 150) { // a short stack lying flat
          const n = 2 + Math.floor(r() * 3);
          let y = sy;
          for (let i = 0; i < n; i++) {
            const w = 64 + r() * 24, h = 14 + r() * 6, xx = x + (r() - 0.5) * 8;
            books += `<rect x="${f(xx)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${tones[(k + i) % 5]}" ${ink(2.5)}/>
              <path d="M${f(xx + 6)} ${f(y - h / 2)} h${f(w - 12)}" stroke="${MID}" stroke-width="1.5"/>`;
            y -= h;
          }
          x += 96; k++; continue;
        }
        if (roll < 0.1 && x < SX1 - 100) { // a little potted cactus between the books
          books += `<path d="M${f(x + 6)} ${sy} l-4 -26 h40 l-4 26z" fill="${MIDL}" ${ink(2.5)}/><rect x="${f(x)}" y="${sy - 32}" width="44" height="8" fill="${MID}" ${ink(2)}/>
            <path d="M${f(x + 16)} ${sy - 32} v-46 q0 -8 6 -8 q6 0 6 8 v46z M${f(x + 16)} ${sy - 58} h-8 v-14 q0 -6 4 -6 q4 0 4 6z M${f(x + 28)} ${sy - 50} h8 v-12 q0 -6 -4 -6 q-4 0 -4 6z" fill="${MID}" ${ink(2.5)}/>`;
          x += 50; k++; continue;
        }
        const bw = 16 + r() * 22, bh = 72 + r() * 36;
        if (r() < 0.06) { // leaning book
          books += `<g transform="rotate(-11 ${f(x + bw)} ${sy})">${book(x, sy, bw, bh, k)}</g>`;
          x += bw + 16;
        } else { books += book(x, sy, bw, bh, k); x += bw + 1.5; }
        k++;
      }
    });
    const ladder = (() => {
      const A = [1318, 744], B = [1400, 186], C = [1384, 744], D = [1464, 186];
      let s = `${lines(1300, 744, 130, 12, 5)}
        <polygon points="${A[0] - 6},${A[1]} ${A[0] + 6},${A[1]} ${B[0] + 6},${B[1]} ${B[0] - 6},${B[1]}" fill="${MIDL}" ${ink(3)}/>
        <polygon points="${C[0] - 6},${C[1]} ${C[0] + 6},${C[1]} ${D[0] + 6},${D[1]} ${D[0] - 6},${D[1]}" fill="${MIDL}" ${ink(3)}/>`;
      for (let t = 0.1; t < 0.97; t += 0.12) {
        const a = [lerp(A[0], B[0], t), lerp(A[1], B[1], t)], b = [lerp(C[0], D[0], t), lerp(C[1], D[1], t)];
        s += `<rect x="${f(a[0] + 4)}" y="${f(a[1] - 5)}" width="${f(b[0] - a[0] - 8)}" height="9" fill="${TAN}" ${ink(2.5)}/>`;
      }
      return s;
    })();
    const bayB = `
      <path d="M${SX0 - 16} 736 L${SX1 + 16} 736 L${SX1 + 60} 760 L${SX0 - 50} 760Z" fill="url(#stL6)"/>
      <!-- cabinet: cornice with dentils, fluted side posts, back boards, shelves with shadow under each, plinth + feet -->
      <rect x="${SX0 - 34}" y="${ST - 46}" width="${SX1 - SX0 + 68}" height="12" fill="${MID}" ${ink(4)}/>
      <rect x="${SX0 - 26}" y="${ST - 34}" width="${SX1 - SX0 + 52}" height="22" fill="${MIDL}" ${ink(4)}/>
      ${Array.from({ length: Math.floor((SX1 - SX0 + 40) / 22) }, (_, i) => `<rect x="${SX0 - 16 + i * 22}" y="${ST - 28}" width="10" height="10" fill="${DARK}"/>`).join('')}
      <rect x="${SX0 - 14}" y="${ST - 12}" width="${SX1 - SX0 + 28}" height="12" fill="${MID}" ${ink(3)}/>
      <rect x="${SX0 + 24}" y="${ST}" width="${SX1 - SX0 - 48}" height="${ROWS[3] - ST}" fill="${MID}"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M${SX0 + 24 + i * 58} ${ST} V${ROWS[3]}" stroke="${DARK}" stroke-width="3"/>`).join('')}
      ${lines(SX0 + 24, ST, SX1 - SX0 - 48, ROWS[3] - ST, 3)}
      ${[ST, ...ROWS.slice(0, 3).map(y => y + 16)].map(y => lines(SX0 + 24, y, SX1 - SX0 - 48, 20, 6)).join('')}
      ${[SX0 + 24, SX1 - 48].map(x => lines(x, ST, 24, ROWS[3] - ST, 5)).join('')}
      ${ROWS.map(y => `<rect x="${SX0}" y="${y}" width="${SX1 - SX0}" height="16" fill="${MIDL}" ${ink(3)}/>${grain(SX0, y, SX1 - SX0, 16, 6, MID, 1.4)}<path d="M${SX0} ${y + 2} H${SX1}" stroke="${TAN}" stroke-width="2"/>`).join('')}
      ${[SX0, SX1 - 24].map(x => `<rect x="${x}" y="${ST}" width="24" height="${ROWS[3] + 16 - ST}" fill="${MIDL}" ${ink(4)}/>
        <path d="M${x + 8} ${ST + 10} V${ROWS[3] + 6} M${x + 16} ${ST + 10} V${ROWS[3] + 6}" stroke="${MID}" stroke-width="2.5"/>`).join('')}
      <rect x="${SX0 - 10}" y="${ROWS[3] + 16}" width="${SX1 - SX0 + 20}" height="26" fill="${MID}" ${ink(4)}/><path d="M${SX0 - 10} ${ROWS[3] + 22} H${SX1 + 10}" stroke="${MIDL}" stroke-width="2"/>
      ${[SX0, SX1 - 30].map(x => `<rect x="${x}" y="${ROWS[3] + 42}" width="30" height="14" fill="${MIDL}" ${ink(3)}/>`).join('')}
      ${books}${worn}${egg}
      ${ladder}
      <!-- easter eggs: hat on top, spider in the corner, mouse by the baseboard -->
      <g transform="translate(1340 68)"><g class="egg egg-hat" id="eggHat"><rect class="hit" x="630" y="0" width="140" height="64" fill="transparent"/><g>
        <path d="M640 46 q60 -14 120 0 q-8 12 -60 13 q-52 -1 -60 -13z" fill="${DARK}"/><path d="M672 46 L676 14 Q700 24 724 14 L728 46Z" fill="${DARK}"/>
        <path d="M676 38 h48" stroke="${MID}" stroke-width="5"/></g></g></g>
      <g transform="translate(1294 110)"><g class="egg egg-spider" id="eggSpider">
        <rect class="hit" x="190" y="20" width="72" height="160" fill="transparent"/>
        <path d="M190 70 l36 30 M262 70 l-36 30 M226 66 v34" stroke="${TAN}" stroke-width="1" opacity=".7"/>
        <path class="thread" d="M226 66 V150" stroke="${TAN}" stroke-width="1.5"/>
        <g class="sp"><circle cx="226" cy="156" r="9" fill="${DARK}"/><circle cx="226" cy="145" r="5" fill="${DARK}"/><path d="M214 150 l-10 -8 M214 158 l-12 2 M214 164 l-9 9 M238 150 l10 -8 M238 158 l12 2 M238 164 l9 9" stroke="${DARK}" stroke-width="2"/></g>
      </g></g>
      <g transform="translate(1110 -70)"><g class="egg egg-mouse" id="eggMouse">
        <path d="M1150 690 V650 Q1150 628 1172 628 Q1194 628 1194 650 V690Z" fill="${DARK}"/>
        <g class="m"><ellipse cx="1150" cy="680" rx="20" ry="11" fill="${MIDL}" ${ink(2)}/><circle cx="1136" cy="670" r="6" fill="${MIDL}" ${ink(2)}/><circle cx="1132" cy="679" r="2" fill="${DARK}"/><path d="M1170 682 q20 4 24 -8" fill="none" ${ink(2)}/></g>
        <rect class="hit" x="1100" y="620" width="124" height="74" fill="transparent"/>
      </g></g>`;

    // ---- bay C: the writing desk under the window (the window itself is the HTML #win laid over this spot) ----
    const WIN = { x: 2880, y: 70, w: 240 }; // its height follows from the 3 : 4 aspect (keep in step with .study-pan .wall-window)
    const WB = WIN.y + WIN.w * 4 / 3; // window bottom
    const curtain = (x, dir) => { // tied-back curtain hanging from the rod; dir -1 = left side, 1 = right side
      const o = x, t = o + dir * 70;
      return `<path d="M${o} 40 L${t} 40 Q${t + dir * 6} 200 ${o + dir * 30} 300 Q${t + dir * 10} 380 ${t} ${WB + 60} L${o} ${WB + 60} Q${o - dir * 4} 380 ${o + dir * 16} 300 Q${o - dir * 8} 200 ${o} 40Z" fill="${MIDL}" ${ink(4)}/>
        <path d="M${o + dir * 22} 48 Q${o + dir * 30} 180 ${o + dir * 26} 296 M${o + dir * 46} 48 Q${o + dir * 50} 180 ${o + dir * 34} 296 M${o + dir * 26} 310 Q${o + dir * 30} 400 ${o + dir * 22} ${WB + 56} M${o + dir * 46} 310 Q${o + dir * 54} 400 ${o + dir * 52} ${WB + 56}" fill="none" stroke="${MID}" stroke-width="3"/>
        <path d="M${o + dir * 8} 292 q${dir * 22} 14 ${dir * 44} 0" fill="none" stroke="${TAN}" stroke-width="5"/>`;
    };
    const map = `<g transform="rotate(-2 3320 240)">
        <path d="M3226 150 l40 4 l30 -4 l40 3 l50 -3 l30 4 l-2 40 l4 50 l-3 40 l2 34 l-44 2 l-40 -3 l-50 3 l-36 -2 l-20 2 l2 -40 l-4 -46 l3 -44z" fill="${TAN}" ${ink(3)}/>
        <path d="M3240 300 q40 -40 80 -20 t90 -60" fill="none" stroke="${MID}" stroke-width="4"/>
        <path d="M3250 200 l14 -22 l14 22 M3274 206 l12 -18 l12 18 M3360 186 l16 -24 l16 24" fill="${MIDL}" ${ink(2)}/>
        <path d="M3262 260 q30 -30 60 -10 q30 20 60 -30" fill="none" ${ink(2.5)} stroke-dasharray="7 6"/>
        <path d="M3376 214 l12 12 M3388 214 l-12 12" ${ink(4)}/>
        ${nail(3232, 158)}${nail(3414, 158)}</g>`;
    const wallShelf = `<g transform="translate(-50 0)">
      <rect x="2560" y="276" width="230" height="14" fill="${MIDL}" ${ink(3)}/>${lines(2560, 290, 230, 10, 5)}
      <path d="M2580 290 v30 l26 -30z M2770 290 v30 l-26 -30z" fill="${MID}" ${ink(2.5)}/>
      <path d="M2584 276 v-46 q0 -8 8 -8 h20 q8 0 8 8 v46z" fill="${MIDL}" ${ink(2.5)}/><rect x="2588" y="240" width="28" height="18" fill="${TAN}" ${ink(1.5)}/><rect x="2590" y="216" width="24" height="8" fill="${DARK}"/>
      <path d="M2634 276 v-34 q0 -8 8 -8 h16 q8 0 8 8 v34z" fill="${MID}" ${ink(2.5)}/><rect x="2638" y="250" width="24" height="14" fill="${TAN}" ${ink(1.5)}/>
      <rect x="2684" y="214" width="18" height="62" fill="${TAN}" ${ink(2.5)}/><rect x="2702" y="222" width="16" height="54" fill="${MID}" ${ink(2.5)}/>
      <g transform="rotate(14 2738 276)"><rect x="2722" y="216" width="16" height="60" fill="${MIDL}" ${ink(2.5)}/></g></g>`;
    const pedestal = (x0) => { // three drawers with brass pulls, panel side, plinth
      let s = `<rect x="${x0}" y="600" width="320" height="160" fill="${MID}" ${ink(5)}/>`;
      [604, 656, 708].forEach(y => {
        s += `<rect x="${x0 + 14}" y="${y + 6}" width="292" height="40" fill="${MIDL}" ${ink(3)}/>
          <path d="M${x0 + 14} ${y + 46} V${y + 6} H${x0 + 306}" fill="none" stroke="${TAN}" stroke-width="2"/>${pull(x0 + 160, y + 22)}`;
      });
      return s + `<rect x="${x0 - 6}" y="760" width="332" height="16" fill="${MIDL}" ${ink(4)}/>`;
    };
    const bayC = `
      <!-- curtain rod, casing with corner blocks, sill on brackets -->
      ${curtain(2840, -1)}${curtain(3160, 1)}
      <rect x="${WIN.x - 30}" y="${WIN.y - 24}" width="${WIN.w + 60}" height="${WB - WIN.y + 48}" fill="${MIDL}" ${ink(4)}/>
      ${grainV(WIN.x - 30, WIN.y - 24, 30, WB - WIN.y + 48, 1, MID, 1.6)}${grainV(WIN.x + WIN.w, WIN.y - 24, 30, WB - WIN.y + 48, 1, MID, 1.6)}
      ${[[WIN.x - 30, WIN.y - 24], [WIN.x + WIN.w, WIN.y - 24]].map(([x, y]) => `<rect x="${x}" y="${y}" width="30" height="24" fill="${MID}" ${ink(3)}/><circle cx="${x + 15}" cy="${y + 12}" r="6" fill="none" ${ink(2)}/>`).join('')}
      <rect x="${WIN.x - 6}" y="${WIN.y - 6}" width="${WIN.w + 12}" height="${WB - WIN.y + 12}" fill="${DARK}"/>
      <rect x="${WIN.x - 46}" y="${WB + 18}" width="${WIN.w + 92}" height="16" fill="${MIDL}" ${ink(4)}/><path d="M${WIN.x - 46} ${WB + 22} h${WIN.w + 92}" stroke="${TAN}" stroke-width="2"/>
      ${[WIN.x - 20, WIN.x + WIN.w + 4].map(x => `<path d="M${x} ${WB + 34} h16 v10 q0 14 -16 14z" fill="${MID}" ${ink(2.5)}/>`).join('')}
      <path d="M2760 40 H3240" ${ink(6)}/><circle cx="2760" cy="40" r="8" fill="${MID}" ${ink(3)}/><circle cx="3240" cy="40" r="8" fill="${MID}" ${ink(3)}/>
      ${map}${wallShelf}
      <!-- the desk: two drawer pedestals, knee-hole in shadow, apron with a centre drawer, a thick moulded top -->
      <path d="M2560 776 L3440 776 L3500 800 L2500 800Z" fill="url(#stL6)"/>
      ${pedestal(2584)}${pedestal(3096)}
      <rect x="2904" y="600" width="192" height="176" fill="${DARK}"/>${lines(2904, 600, 192, 176, 6)}
      <rect x="2560" y="560" width="880" height="40" fill="${MID}" ${ink(6)}/>
      <path d="M2560 566 H3440" stroke="${TAN}" stroke-width="2"/>
      <rect x="2930" y="566" width="140" height="28" fill="${MIDL}" ${ink(3)}/><path d="M2996 574 h8 v6 l-4 8 l-4 -8z" fill="${DARK}"/>
      <polygon points="2640,500 3360,500 3440,560 2560,560" fill="${MIDL}" ${ink(6)}/>
      ${[0.2, 0.36, 0.52, 0.7, 0.86].map(t => { const y = lerp(500, 560, t), x0 = lerp(2640, 2560, t), x1 = lerp(3360, 3440, t); return `<path d="${wav(x0 + 30 + R() * 80, y, x1 - x0 - 140 - R() * 80, 1.2, false)}" fill="none" stroke="${MID}" stroke-width="2"/>`; }).join('')}
      <polygon points="2640,500 3360,500 3440,560 2560,560" fill="none" ${ink(6)}/>
      <!-- oil lamp, inkwell with quill, an open ledger -->
      ${shadow(2706, 520, 34, 6, 5)}
      <path d="${ell(2700, 516, 28, 7)}" fill="${MID}" ${ink(2.5)}/>
      <path d="M2682 514 q-8 -34 18 -44 q26 10 18 44z" fill="${MIDL}" ${ink(2.5)}/><path d="M2690 492 q10 -8 20 0" fill="none" stroke="${TAN}" stroke-width="2"/>
      <rect x="2690" y="462" width="20" height="10" fill="${DARK}"/>
      <path d="M2692 462 q-10 -18 0 -34 q-5 -16 0 -32 h16 q5 16 0 32 q10 16 0 34z" fill="${TAN}" ${ink(2.5)}/>
      <path d="M2700 446 q-6 -10 0 -20 q6 10 0 20z" fill="${DARK}"/>
      <path d="M2766 520 h30 v-24 q0 -8 -8 -8 h-14 q-8 0 -8 8z" fill="${DARK}"/><rect x="2774" y="482" width="14" height="8" fill="${MID}"/>
      <path d="M2782 488 L2836 404 q12 2 6 22 L2788 490z" fill="${TAN}" ${ink(2.5)}/><path d="M2800 466 l14 -4 M2808 452 l14 -4 M2816 438 l14 -4" stroke="${MID}" stroke-width="2"/>
      <g transform="rotate(-3 3290 520)">
        <polygon points="3214,512 3290,506 3290,540 3206,546" fill="${TAN}" ${ink(2.5)}/><polygon points="3290,506 3366,512 3374,546 3290,540" fill="${TAN}" ${ink(2.5)}/>
        ${[516, 522, 528, 534].map(y => `<path d="M3222 ${y} l60 -4 M3298 ${y - 4} l60 4" stroke="${MID}" stroke-width="1.6"/>`).join('')}
        <path d="M3290 506 v34" ${ink(3)}/></g>
      <g id="tileLayer"></g>`;

    // ---- light: each bay has its own pool; rings of widening dark lines, clipped to the bay ----
    const LIGHT = [[BAY[0], 470, 540, 390], [BAY[1], 440, 545, 420], [BAY[2], 470, 540, 400]];
    const shade = LIGHT.map((l, b) => `<g clip-path="url(#stClip${b})">${lightPool('stL', l, `M${b * 1200 - 20} -20h1240V${H + 20}h-1240Z`)}</g>`).join('');
    const clips = [0, 1, 2].map(b => `<clipPath id="stClip${b}"><rect x="${b * 1200}" y="-20" width="1200" height="${H + 40}"/></clipPath>`).join('');
    svg.innerHTML = `
      <defs>${linePats('stL')}${clips}</defs>
      ${shell}
      ${bayA}${bayB}${bayC}
      ${lamp(BAY[0])}${lamp(BAY[1])}
      <g pointer-events="none">${shade}</g>`;
    // ---- the view out of the window (seen only in the finale): a desert sunset in the same three tones.
    //      Lined sky darkening upward, a low sun cut by cloud strips, two ranges of mesas, a trail running
    //      out to the horizon, saguaros, and the person (#person) standing on the trail with a long shadow. ----
    // Drawn the way the wanted poster is: on a canvas, in plain brightness (soft gradients, pencil strokes,
    // aged edges), then moodify() turns it into the three tones + ink lines — the lines come from the shading,
    // so their widths vary like on the poster instead of a fixed stripe pattern.
    // Two layers: the land, and the person (a cut-out on top, so it can fade in and walk off).
    const VW = 240, VH = 320, VK = 4;          // drawn at 4× so it stays crisp when the view walks up to the window
    const VPITCH = 16;                          // ink-line pitch on the 960 × 1280 canvas (≈ the street's 8px once zoomed in)
    // a warm grey of brightness l (0 dark … 1 light): where l lands decides solid tone vs. ink lines in moodify
    const L = (l, a = 1) => { const v = clamp(l) * 255; return `rgba(${Math.min(255, v * 1.05) | 0},${v | 0},${v * 0.88 | 0},${a})`; };
    const grad = (o, y0, y1, stops) => { const g = o.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, l]) => g.addColorStop(t, L(l))); return g; };
    const shape = (o, pts, fill) => { o.beginPath(); pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath(); o.fillStyle = fill; o.fill(); };
    const viewCanvas = draw => canvas(VW * VK, VH * VK, o => { o.scale(VK, VK); draw(o); });

    const land = viewCanvas(o => {
      const pen = pencil(o, 41, 0.42), thin = { passes: 2, jit: 0.7, alpha: 1, color: L(0.1) };
      // sky: dark at the top, opening up to the glow over the horizon
      o.fillStyle = grad(o, 0, 214, [[0, 0.38], [0.3, 0.56], [0.62, 0.74], [0.86, 0.86], [1, 0.92]]);
      o.fillRect(0, 0, VW, 214);
      // the low sun: a solid light disc with a soft halo around it (the halo becomes a ring of fine lines)
      const halo = o.createRadialGradient(120, 176, 40, 120, 176, 70);
      halo.addColorStop(0, L(0.93)); halo.addColorStop(1, L(0.93, 0));
      o.fillStyle = halo; o.fillRect(0, 100, VW, 120);
      o.fillStyle = L(1); o.beginPath(); o.arc(120, 176, 40, 0, 7); o.fill();
      o.save(); o.strokeStyle = L(0.5); o.lineWidth = 2.4; o.beginPath(); o.arc(120, 176, 40, 0, 7); o.stroke(); o.restore();
      // cloud strips across the sun, inked like the poster's rules
      [[62, 108, 150], [126, 186, 150], [84, 114, 162], [136, 176, 162], [48, 100, 188], [150, 194, 186]]
        .forEach(([x0, x1, y]) => pen.line(x0, y, x1, y, { w: 7.5, passes: 2, jit: 0.8, alpha: 1, color: L(0.1) }));
      // birds
      [[44, 70, 6], [62, 58, 5], [190, 92, 6]].forEach(([x, y, s]) => {
        pen.line(x, y, x + s, y - s * 0.8, thin); pen.line(x + s, y - s * 0.8, x + s * 2, y, thin);
      });
      // far range: flat-topped mesas, lit from behind — lighter toward the top (haze), shadowed faces darker
      shape(o, [[0, 214], [10, 214], [16, 196], [52, 196], [58, 214], [96, 214], [100, 204], [118, 204], [122, 214], [168, 214], [176, 190], [218, 190], [226, 214], [VW, 214], [VW, 238], [0, 238]],
        grad(o, 188, 238, [[0, 0.8], [1, 0.66]]));
      shape(o, [[16, 196], [52, 196], [58, 214], [34, 214]], grad(o, 196, 214, [[0, 0.62], [1, 0.54]]));
      shape(o, [[176, 190], [218, 190], [226, 214], [198, 214]], grad(o, 190, 214, [[0, 0.62], [1, 0.54]]));
      // near range: buttes with strata
      shape(o, [[0, 230], [30, 230], [38, 212], [74, 212], [84, 232], [150, 232], [158, 220], [182, 220], [190, 236], [VW, 236], [VW, 262], [0, 262]],
        grad(o, 212, 262, [[0, 0.6], [1, 0.46]]));
      shape(o, [[38, 212], [74, 212], [84, 232], [58, 232]], grad(o, 212, 232, [[0, 0.44], [1, 0.36]]));
      [[40, 72, 218], [44, 78, 224], [160, 184, 226], [6, 28, 240], [196, 232, 244]].forEach(([x0, x1, y]) => pen.line(x0, y, x1, y, { w: 2, passes: 1, jit: 0.5, alpha: 1, color: L(0.12) }));
      // desert floor: darkening toward you
      o.fillStyle = grad(o, 248, VH, [[0, 0.62], [0.35, 0.5], [1, 0.38]]);
      o.fillRect(0, 248, VW, VH - 248);
      // the trail out to the horizon, bright where it meets the sun
      shape(o, [[116, 248], [124, 248], [178, VH], [62, VH]], grad(o, 248, VH, [[0, 0.98], [0.5, 0.86], [1, 0.76]]));
      pen.line(116, 249, 62, VH, { w: 1.8, passes: 2, jit: 0.6, alpha: 0.9, color: L(0.3) });
      pen.line(124, 249, 178, VH, { w: 1.8, passes: 2, jit: 0.6, alpha: 0.9, color: L(0.3) });
      pen.line(118, 258, 104, VH, { w: 1.4, passes: 1, jit: 0.6, alpha: 0.7, color: L(0.55) });
      pen.line(122, 258, 140, VH, { w: 1.4, passes: 1, jit: 0.6, alpha: 0.7, color: L(0.55) });
      // ground hatching, heavier near the bottom edge
      pen.hatch(0, 286, 62, 34, { gap: 4, alpha: 0.4, lw: 1.3, slope: 0.4 });
      pen.hatch(178, 280, 62, 40, { gap: 4, alpha: 0.4, lw: 1.3, slope: -0.4 });
      // scrub
      [[20, 272], [200, 266], [34, 300], [214, 304], [88, 262], [160, 270]].forEach(([x, y]) => {
        o.fillStyle = L(0.12); o.beginPath(); o.moveTo(x - 8, y); o.quadraticCurveTo(x - 4, y - 10, x, y - 2); o.quadraticCurveTo(x + 4, y - 10, x + 8, y); o.closePath(); o.fill();
      });
      // saguaros: solid ink, a thin rim of light on the side facing the sun
      const saguaro = (x, y, s, flip) => {
        o.save(); o.translate(x, y); o.scale(s * flip, s);
        o.fillStyle = L(0.1);
        const arm = (pts) => { o.beginPath(); pts.forEach(([px, py], i) => (i ? o.lineTo(px, py) : o.moveTo(px, py))); o.closePath(); o.fill(); };
        o.beginPath(); o.moveTo(-7, 0); o.lineTo(-7, -78); o.quadraticCurveTo(-7, -87, 0, -87); o.quadraticCurveTo(7, -87, 7, -78); o.lineTo(7, 0); o.closePath(); o.fill();
        arm([[-7, -34], [-19, -34], [-25, -40], [-25, -62], [-20, -68], [-15, -62], [-15, -46], [-7, -46]]);
        arm([[7, -46], [17, -46], [23, -52], [23, -66], [18, -72], [13, -66], [13, -56], [7, -56]]);
        o.strokeStyle = L(0.6); o.lineWidth = 1.6; o.lineCap = 'round';
        o.beginPath(); o.moveTo(5, -4); o.lineTo(5, -78); o.moveTo(21, -52); o.lineTo(21, -65); o.stroke();
        o.restore();
      };
      saguaro(30, 300, 0.95, -1); saguaro(212, 284, 0.7, 1);
      // aged edges, like the poster: the corners sink into shade (they turn into thicker lines)
      const age = o.createRadialGradient(VW / 2, VH * 0.55, VH * 0.34, VW / 2, VH * 0.55, VH * 0.78);
      age.addColorStop(0, L(0.3, 0)); age.addColorStop(1, L(0.3, 0.55));
      o.fillStyle = age; o.fillRect(0, 0, VW, VH);
    });

    const figure = viewCanvas(o => {
      const pen = pencil(o, 77, 0.42);
      // long shadow toward you, fading out
      shape(o, [[110, 287], [130, 287], [152, VH], [94, VH]], grad(o, 287, VH, [[0, 0.32], [1, 0.48]]));
      o.fillStyle = L(0.1);
      // legs
      shape(o, [[107, 289], [110, 258], [114, 258], [116, 289]], L(0.1));
      shape(o, [[126, 289], [123, 258], [119, 258], [117, 289]], L(0.1));
      // duster coat
      o.beginPath(); o.moveTo(120, 206); o.quadraticCurveTo(104, 208, 100, 226); o.lineTo(93, 274);
      o.quadraticCurveTo(106, 280, 120, 280); o.quadraticCurveTo(134, 280, 147, 274); o.lineTo(140, 226); o.quadraticCurveTo(136, 208, 120, 206); o.fill();
      // head + hat: same build as the poster's portrait (brim, curved crown, a mid-tone band)
      o.beginPath(); o.ellipse(120, 198, 8, 9, 0, 0, 7); o.fill();
      o.beginPath(); o.ellipse(120, 192, 19, 3.6, 0, 0, 7); o.fill();
      o.beginPath(); o.moveTo(110.5, 192); o.lineTo(112, 178); o.quadraticCurveTo(120, 182, 128, 178); o.lineTo(129.5, 192); o.closePath(); o.fill();
      o.fillStyle = L(0.62); o.fillRect(110.8, 187.4, 18.4, 2.4);
      // bandana + backlit rim along the coat and seams (the sun is behind)
      shape(o, [[113, 207], [127, 207], [120, 216]], L(0.62));
      const rim = { w: 1.5, passes: 1, jit: 0.4, alpha: 1, color: L(0.66) };
      pen.line(120, 216, 120, 276, rim);
      pen.line(108, 226, 102, 270, rim); pen.line(132, 226, 138, 270, rim);
      pen.line(100.5, 227, 94, 272, { ...rim, color: L(0.8) }); pen.line(139.5, 227, 146, 272, { ...rim, color: L(0.8) });
    });

    const outsideEl = winEl.querySelector('.outside');
    const viewImg = (src, cls, id) => Object.assign(document.createElement('img'), { src, className: cls, alt: '', draggable: false, ...(id ? { id } : {}) });
    outsideEl.replaceChildren(
      viewImg(moodify(land, VW * VK, VH * VK, VPITCH), 'win-view'),
      viewImg(moodify(figure, VW * VK, VH * VK, VPITCH, HT.lo, HT.hi, true), 'win-view person', 'person'));

    // the puzzle tiles sit above the shade so they stay readable
    const tileLayer = svg.querySelector('#tileLayer');
    svg.appendChild(tileLayer);
    // foreground: two dark pillars between the bays, panning a little faster than the room
    front.innerHTML = [1200, 2400].map(x => `<rect x="${x - 70}" y="0" width="140" height="${H}" fill="${DARK}"/>
      <rect x="${x - 70}" y="0" width="12" height="${H}" fill="${MID}"/>`).join('');

    // ---- easter eggs + the worn book (same behaviour as before) ----
    const wornEl = $('wornBook');
    hotspot(wornEl, '닳은 책', () => { showTip(null); openComicBook(); });
    // no title on the spine: hovering it shows the same bare "?" as the wanted posters
    wornEl.addEventListener('pointermove', e => showTip('?', e.clientX, e.clientY));
    wornEl.addEventListener('pointerleave', () => showTip(null));
    const eggLine = { eggRecipe: '책 뒤에 쪽지가 숨어 있어요. "비밀 레시피 — 뭐든 모짜렐라 치즈를 올리면 된다."', eggHat: '누군가 모자를 두고 갔네요. 아직 따뜻합니다.', eggSpider: '…거미도 이 집 단골인가 봐요.', eggMouse: '찍찍. 생쥐가 지켜보고 있었어요.' };
    Object.entries(eggLine).forEach(([id, line]) => {
      const el = $(id);
      sayOnHover(el, line); // every hover, not only the first (a line covered by another used to be lost for good)
      // same hover as the worn book: a bare "?" beside the cursor
      el.addEventListener('pointermove', e => showTip('?', e.clientX, e.clientY));
      el.addEventListener('pointerleave', () => showTip(null));
    });

    // ---- puzzle tiles on the desk ----
    const TX = 2870, TY = 500; // first slot centre; slots are 130 apart
    const tiles = CONTENT.initials.map((letter, i) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'tile');
      g.innerHTML = `<rect x="-46" y="-40" width="104" height="96" fill="${DARK}" opacity=".6"/>
        <rect class="face" x="-52" y="-48" width="104" height="96" fill="${TAN}" ${ink(4)}/>
        <rect x="-42" y="-38" width="84" height="76" fill="none" ${ink(2)}/>
        <text x="0" y="22" text-anchor="middle" font-family="Rye" font-size="62" fill="${DARK}">${letter}</text>`;
      tileLayer.appendChild(g);
      hotspot(g, `글자 조각 ${letter}`, () => pickTile(i));
      return g;
    });
    const layout = () => tiles.forEach((t, i) => {
      const slot = puzzle.order.indexOf(i), up = puzzle.pick === slot;
      t.style.transform = `translate(${TX + slot * 130}px, ${up ? TY - 24 : TY}px)`;
      t.classList.toggle('picked', up);
    });
    layout();
    function pickTile(i) {
      if (puzzle.solved || roomEl.classList.contains('locked')) return;
      const slot = puzzle.order.indexOf(i);
      if (puzzle.pick < 0 || puzzle.pick === slot) { puzzle.pick = puzzle.pick === slot ? -1 : slot; layout(); return; }
      const a = puzzle.pick;
      puzzle.pick = -1;
      [puzzle.order[a], puzzle.order[slot]] = [puzzle.order[slot], puzzle.order[a]];
      layout();
      if (puzzle.order.join('') === '012') setTimeout(finale, 600);
    }
    // the window opens → the view walks up to it: scale around the window's spot on screen (with the
    // view turned to the desk) and slide it to the middle, until the window fills most of the height
    const zoomEl = $('studyZoom');
    function zoomToWindow() {
      const { s, vw, oy } = size;
      const WIN_C = { x: WIN.x + WIN.w / 2, y: WIN.y + WIN.w * 4 / 3 / 2, h: WIN.w * 4 / 3 };
      const off = clamp(BAY[2] - vw / 2, 0, W - vw);                // the desk bay's view, as in the scroll pose
      const cx = (WIN_C.x - off) * s, cy = WIN_C.y * s + oy;        // window centre on screen
      const k = clamp(innerHeight * 0.72 / (WIN_C.h * s), 1.2, 4);  // window ends up ~72% of the screen tall
      const tx = innerWidth / 2 - cx * k, ty = innerHeight / 2 - cy * k;
      zoomEl.style.transform = `translate(${f(tx)}px, ${f(ty)}px) scale(${k.toFixed(3)})`;
    }
    function finale() {
      puzzle.solved = true;
      svg.classList.add('tiles-solved');
      tiles.forEach((t, k) => setTimeout(() => { t.style.transition = 'transform .9s, opacity .9s'; t.style.opacity = 0; t.style.transform += ' translateY(30px)'; }, k * 120));
      studyGoDesk();
      setTimeout(() => { winEl.classList.add('open'); zoomToWindow(); }, 500);
      setTimeout(() => { $('person').classList.add('in'); sayNow(LINES.end.kr, 6500); }, 1900);
      setTimeout(() => $('person').classList.add('away'), 4600);
      setTimeout(() => { $('end').hidden = false; $('restart').focus(); }, 9600);
    }

    // ---- scroll → progress (smoothed) → where the view is turned ----
    // each bay holds still for a stretch of the scroll; between them the view turns smoothly
    const KEYS = [[0, 0], [0.12, 0], [0.42, 1], [0.58, 1], [0.88, 2], [1, 2]]; // [progress, bay]
    const bayAt = p => { const i = Math.max(1, KEYS.findIndex(([k]) => p <= k)), [p0, b0] = KEYS[i - 1], [p1, b1] = KEYS[i]; return lerp(b0, b1, smooth(clamp((p - p0) / (p1 - p0)))); };
    let here = -1, size = { s: 1, vw: 1, oy: 0 };
    const said = new Set(); // lines already said this visit
    function arrive(bay) { // first time you face the shelf / the desk on this visit
      const locked = roomEl.classList.contains('locked'), key = bay === 2 && locked ? 'early' : bay;
      if (bay === 0 || said.has(key)) return;
      said.add(key);
      if (bay === 1) sayNow('유난히 닳은 책 한 권이 보여요. 눌러서 꺼내 보세요.', 4200);
      else sayNow(locked ?'퍼즐을 맞추기엔 아직 이른 것 같아요… 다른 가게부터 둘러보세요.' : '책상 위에 글자 조각이 놓여 있어요. 두 개를 차례로 누르면 자리가 바뀝니다.', 4800);
    }
    const driver = scrollDriver(roomEl, p => {
      const b = bayAt(p);
      const off = clamp(lerp(BAY[0], BAY[2], b / 2) - size.vw / 2, 0, W - size.vw); // left edge of the view, in drawing units
      pan.style.transform = `translate3d(${f(-off * size.s)}px, ${f(size.oy)}px, 0)`;
      front.style.transform = `translate3d(${f((0.175 * (W - size.vw) - 1.35 * off) * size.s)}px, ${f(size.oy)}px, 0)`;
      const at = Math.abs(b - Math.round(b)) < 0.04 ? Math.round(b) : -1;
      if (at !== here && (here = at) >= 0) arrive(at);
    }, () => { here = -1; said.clear(); zoomEl.style.transform = ''; }); // left the room: step back from the window
    function measure() { // fill the height (or the width on very wide screens)
      const s = Math.max(innerHeight / H, innerWidth / W);
      for (const el of [pan, front]) Object.assign(el.style, { width: `${f(W * s)}px`, height: `${f(H * s)}px` });
      size = { s, vw: innerWidth / s, oy: (innerHeight - H * s) / 2 };
      driver.redraw();
    }
    measure();
    addEventListener('resize', measure);
    studyGoDesk = () => roomEl.scrollTo({ top: roomEl.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }
  $('restart').addEventListener('click', () => location.reload());

  /* enter / exit */
  const ROOM_EL = { gazette: $('room-gazette'), diner: $('room-diner'), study: $('room-study') };
  async function enter(d) {
    if (busy) return;
    busy = true;
    setHover(null);
    doorPose(d, cam.focusPos, cam.focusLook);
    d.target = 1.3;
    await tween(1000, e => { cam.focus = e; });
    $('fade').classList.add('on');
    await sleep(460);
    room = d;
    const el = ROOM_EL[d.id];
    el.hidden = false;
    el.scrollTop = 0;
    $('place').textContent = SHOP_NAME[d.id];
    paused = true;
    const first = !visited.has(d.id);
    visited.add(d.id);
    document.body.classList.add('in-room');
    $('fade').classList.remove('on');
    hush(); // street lines still up or waiting would push the room's own lines back
    if (first) narrate(d.id);
    if (d.id === 'study') {
      const ready = visited.has('gazette') && visited.has('diner');
      el.classList.toggle('locked', !ready);
      if (!first) say('스크롤하면 방 안을 둘러볼 수 있어요.', null, 3600);
    }
  }
  async function exit() {
    if (!room || !busy) return;
    $('fade').classList.add('on');
    await sleep(460);
    ROOM_EL[room.id].hidden = true;
    hush(); // the room's waiting lines don't belong on the street
    closeGazettePaper(true);
    closeComicBook(true);
    document.body.classList.remove('in-room');
    paused = false;
    const d = room;
    room = null;
    $('fade').classList.remove('on');
    d.target = 0;
    await tween(900, e => { cam.focus = 1 - e; });
    busy = false;
    updateHint(true);
    if (nextPending) { nextPending = false; say(nextLine(), null, 6000); } // back on the street: where to next
  }
  document.querySelectorAll('.room .exit').forEach(b => b.addEventListener('click', exit));

  /* ---------- poster close-up: the camera walks up to the poster; click anywhere else to step back ---------- */
  let zoomed = null, gazetteSaid = false;
  function posterPose(it, pos, look) {
    boardGroup.localToWorld(look.set(it.p.x, it.p.y, it.z0));
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const dist = Math.max((it.h / 0.74) / 2 / half, (it.p.w / 0.86) / 2 / (half * camera.aspect));
    pos.copy(look).addScaledVector(BOARD_N, dist);
    look.y -= it.h * 0.05; // poster sits a little high, clear of the subtitle
  }
  async function zoomIn(it) {
    if (busy || zoomed) return;
    busy = true;
    setHover(null);
    zoomed = it;
    hush(); // whatever was up (or waiting) belongs to the board, not to this poster
    posterPose(it, cam.focusPos, cam.focusLook);
    await tween(950, e => { cam.focus = e; });
    busy = false;
    // the poster's line stays up for as long as the poster is close; stepping back takes it away
    if (zoomed === it) say(it.p.rumor, null, 600000);
    updateHint(true);
  }
  async function zoomOut(next) {
    if (!zoomed || busy) return;
    busy = true;
    hush(); // the poster's line leaves with the poster
    await tween(800, e => { cam.focus = 1 - e; });
    zoomed = null;
    busy = false;
    updateHint(true);
    if (next) zoomIn(next); // clicked another poster: go straight to it
  }

  /* ---------- input: scroll / keys / touch walk the street ---------- */
  let introShown = true, streetSaid = false;
  let atStop = null, stopLock = 0;
  function addScroll(dy) {
    if (busy || zoomed || !dy) return;
    const now = performance.now();
    if (now < stopLock) return; // swallow the rest of the flick that brought us here
    if (atStop) { // one scroll: leave the shop and face the road again
      cam.target = dy > 0 ? atStop.sOut : atStop.sIn;
      atStop = null;
      stopLock = now + 350;
      return;
    }
    const from = cam.target, to = clamp(from + dy);
    const passed = stops.filter(st => (dy > 0 ? from < st.s && to >= st.s : from > st.s && to <= st.s));
    if (passed.length) { // walked into a shop: stop facing it
      atStop = dy > 0 ? passed[0] : passed[passed.length - 1];
      cam.target = atStop.s;
      stopLock = now + 500;
    } else cam.target = to;
    if (introShown && cam.target > 0.005) { introShown = false; $('intro').classList.add('out'); }
  }
  addEventListener('wheel', e => {
    if (room) return;
    e.preventDefault();
    if (busy) return;
    if (zoomed) { if (e.deltaY > 0) zoomOut(); return; }
    addScroll(e.deltaY * (e.deltaMode === 1 ? 0.012 : 0.00045));
  }, { passive: false });
  let touchY = null;
  cvs.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchY = e.clientY; });
  addEventListener('pointerup', () => { touchY = null; });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (closeGazettePaper() || closeComicBook()) { /* folded the paper / put the comic back */ }
      else if (room) exit();
      else if (zoomed) zoomOut();
      return;
    }
    if (room || e.target.closest && e.target.closest('button, [role=button]')) return;
    if (zoomed) { if (['ArrowDown', 'PageDown', ' ', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); zoomOut(); } return; }
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); addScroll(0.06); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); addScroll(-0.06); }
  });

  /* hover: while the pointer rests on a poster or door it keeps moving (sway / creak);
     the moment the pointer leaves, it settles back and stops. Re-checked every frame in updateHover(),
     because scrolling and the mouse parallax move the camera under a still pointer. */
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, touch: false };
  let hovered = null;
  function pickAt(x, y) {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects([...hitboxes, ...occluders], false)[0];
    return hit && hit.object.userData.item ? hit.object.userData.item : null;
  }
  function label(item) {
    return item.type === 'poster' ? '?' : null; // posters: "?" badge · doors: no label (they creak open on hover)
  }
  function setHover(item) {
    if (hovered === item) return;
    if (hovered) hovered.target = 0;
    hovered = item;
    if (item) item.target = item.type === 'door' ? 0.42 : 1;
  }
  function updateHover() {
    if (!pointer.inside || pointer.touch || busy || room) {
      setHover(null); cvs.classList.remove('hot'); showTip(null);
      return;
    }
    const item = pickAt(pointer.x, pointer.y);
    if (zoomed) { // close-up: everything except the poster is the way back
      setHover(null);
      cvs.classList.toggle('hot', item !== zoomed);
      showTip(null);
      return;
    }
    setHover(item);
    cvs.classList.toggle('hot', !!item);
    showTip(item ? label(item) : null, pointer.x, pointer.y);
  }
  cvs.addEventListener('pointermove', e => {
    Object.assign(pointer, { x: e.clientX, y: e.clientY, inside: true, touch: e.pointerType === 'touch' });
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
    if (touchY !== null) { addScroll((touchY - e.clientY) * 0.0016); touchY = e.clientY; }
  });
  cvs.addEventListener('pointerleave', () => { pointer.inside = false; mouse.x = mouse.y = 0; updateHover(); });
  cvs.addEventListener('click', e => {
    if (busy) return;
    const item = pickAt(e.clientX, e.clientY);
    if (zoomed) { if (item !== zoomed) zoomOut(item && item.type === 'poster' ? item : null); return; }
    if (!item) return;
    if (item.type === 'door') enter(item);
    else zoomIn(item);
  });

  function updateHint(force) {
    const s = cam.s;
    // no on-screen instructions: only subtitles speak
    $('place').textContent = s < 0.12 ? '수배 포스터 게시판' : '서부 가게거리';
    // leaving the board: its lines stay behind, the street line comes in right away
    if (!streetSaid && s > 0.22) { streetSaid = true; hush(); narrate('street'); }
    // walking up to the Gazette: point at it with a subtitle
    const gz = doors.find(d => d.id === 'gazette');
    if (gz && !gazetteSaid && !visited.has('gazette') && camera.position.z < gz.z + 6.5) {
      gazetteSaid = true;
      say('왼쪽, 신문사 문이 열려 있어요. 신문부터 읽어 볼까요?', 'The Gazette is open on your left. Start with the papers.', 6000);
    }
  }

  /* ---------- loop ---------- */
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 68 : 52;
    camera.updateProjectionMatrix();
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    rt.setSize(w, h);
    post.uniforms.uRes.value.set(w, h);
    post.uniforms.uPitch.value = Math.round((innerWidth < 640 ? 6 : 8) * dpr);
  }
  addEventListener('resize', resize);

  const pos = v3(), look = v3(), side = v3();
  // board height (local units) of the dark strip between the panel top (3.82) and the main poster top (3.25)
  const INTRO_Y = 3.53;
  let introGone = false;
  $('intro').addEventListener('transitionend', () => { if ($('intro').classList.contains('out')) introGone = true; });
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (paused) return;

    cam.s += (cam.target - cam.s) * (reduce ? 1 : Math.min(1, dt * 5));
    if (Math.abs(cam.target - cam.s) < 1e-4) cam.s = cam.target;
    pathPose(cam.s, pos, look);
    side.copy(look).sub(pos).cross(camera.up).normalize();
    pos.addScaledVector(side, mouse.x * 0.35 * (1 - cam.focus));
    look.addScaledVector(side, mouse.x * 0.5 * (1 - cam.focus));
    look.y -= mouse.y * 0.5 * (1 - cam.focus);
    if (cam.focus > 0) { pos.lerp(cam.focusPos, cam.focus); look.lerp(cam.focusLook, cam.focus); }
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    if (!introGone) { // keep the opening title in the dark strip above the main poster
      boardGroup.localToWorld(tmpC.set(0, INTRO_Y, 0.05)).project(camera);
      $('intro').style.top = ((1 - tmpC.y) / 2 * innerHeight).toFixed(1) + 'px';
    }
    updateHover();
    if (!busy) updateHint();

    const t = now / 1000;
    for (const d of doors) { // hovered door stands ajar and keeps creaking back and forth
      const want = d.target + (d === hovered ? 0.07 * Math.sin(t * 2.6) : 0);
      d.open += (want - d.open) * Math.min(1, dt * 7);
      d.hinge.rotation.y = d.open;
    }
    for (const it of posters) { // hover: the flat sheet lifts off the board and sways stiffly from its top pin
      it.amp += (it.target - it.amp) * Math.min(1, dt * 6);
      if (it.amp < 0.001 && it.target === 0) it.amp = 0;
      const a = it.amp;
      it.pivot.position.z = it.z0 + a * 0.07;
      it.pivot.rotation.x = -a * (0.15 + 0.05 * Math.sin(t * 1.7 + it.p.seed));
      it.pivot.rotation.z = it.p.rot + a * 0.045 * Math.sin(t * 2.2 + it.p.seed);
      it.shadow.material.opacity = 0.16 + a * 0.14;
    }
    if (window.__raw) { renderer.render(scene, camera); return; } // debug: see the scene before the halftone
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  /* ---------- start ---------- */
  const fontsReady = document.fonts
    ? Promise.race([
      Promise.all([document.fonts.load('40px Rye'), document.fonts.load('800 40px "Nanum Myeongjo"', '가나다신문사식당서재'), document.fonts.load('14px "IBM Plex Mono"'), document.fonts.load('40px "Black Han Sans"', '신문사식당서재')]),
      new Promise(r => setTimeout(r, 2500)),
    ])
    : Promise.resolve();
  fontsReady.catch(() => {}).then(() => {
    buildWorld();
    buildStops();
    buildGazette();
    buildDiner();
    buildStudyRoom();
    buildComicBook();
    resize();
    requestAnimationFrame(frame);
    $('loading').classList.add('out');
    updateHint(true);
    setTimeout(() => narrate('intro'), 900);
    setTimeout(() => { introShown = false; $('intro').classList.add('out'); }, 2600);
    if (/[?&]debug/.test(location.search)) window.__still = { cam, camera, doors, stops, enter, exit, visited, scene, posters, renderer, rt, post };
  });
})();
