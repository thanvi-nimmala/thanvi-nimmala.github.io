// What's in my purse????
//
// A rebuild of her 2025 net art page. Every object is modelled and rendered
// from scratch (sources in _drafts/purse-src), and the bunny, paper and
// windows are drawn here. Nothing is found footage.
(() => {
  'use strict';
  if (customElements.get('pf-purse')) return;   // the runtime executes helmet scripts twice
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = '?v=1', SRC = (n) => './purse/' + n + '.webp' + V;
  const NF = 16, COLS = 4, FPS = 9;             // gif speed, on purpose
  const WW = 3560, WH = 800;                    // the floor, in its own units
  const rnd = (a, b) => a + Math.random() * (b - a);

  //       name          label                x     y    size  turn
  const THINGS = [
    ['puddle',      'Chrome puddle',      2330, 665, 700,   0],
    ['rose',        'Chrome tulip',       1010, 190, 350,  16],
    ['butterfly',   'Purple butterfly',    775, 265, 210, -12],
    ['lipstick',    'Lipstick',            845, 590, 270,  38],
    ['chocolate',   'Gold foil chocolate', 1120, 650, 210,  -8],
    ['perfume',     'Heart perfume',      1385, 215, 310,  14],
    ['star',        'Chrome star',        1215, 395, 130,   8],
    ['coin',        'Gold heart coin',    1395, 655, 165,   0],
    ['pomegranate', 'Pomegranate',        1640, 525, 340, -14],
    ['planet',      'Pink planet',        1880, 200, 340,   0],
    ['flower',      'Pink flower',        2000, 590, 300,  10],
    ['can',         'Can of tears',       2290, 300, 340,  12],
    ['hand',        'Chrome hand',        3030, 480, 480, -16],
    ['mini',        'A smaller purse',    3350, 330, 270,   8]
  ];
  const SCRAPS = [[1130, 505, 'dont look', -6], [1660, 300, 'this is private', 5], [2330, 520, 'why is it wet in here', -3],
    [2790, 690, 'hold this', 6], [3230, 560, "that's everything. i think.", -4]];

  // the bunny, one letter per pixel
  const BUN = ['....kk...kk.....', '...kwwk.kwwk....', '...kwpk.kwpk....', '...kwpk.kwpk....', '...kwpkkkwpk....', '...kwwwwwwwk....',
    '..kwwwwwwwwwk...', '..kwkwwwwkwwk...', '..kwwwppwwwwk...', '..kpwwwwwwpwk...', '...kwwwwwwwkkk..', '..kwwwwwwwwwwwk.', '..kwwwwwwwwwwwwk', '..kwwkwwwwkwwwwk', '..kwwkwwwwkwwwk.', '...kk.kkkk.kkk..'];
  const INK = { k: '#6b2746', w: '#fff6ee', p: '#ff9cc4' };
  const pixels = (rows) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' +
    rows.map((r, y) => [...r].map((c, x) => INK[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${INK[c]}"/>` : '').join('')).join('') + '</svg>') + '")';
  const px = (l, c) => l.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('');
  const WALL = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" shape-rendering="crispEdges">' +
    px([[36, 24, 4, 20], [28, 32, 20, 4], [168, 92, 4, 4], [164, 96, 4, 4], [172, 96, 4, 4], [168, 100, 4, 4], [84, 180, 4, 12], [80, 184, 12, 4], [208, 204, 4, 4], [120, 40, 4, 4]], '#ffc9e2') + '</svg>') + '")';

  const CSS = `
    :host{display:block;color:#4a1230}
    *{box-sizing:border-box}
    .v{position:relative;height:clamp(560px,calc(100vh - 150px),820px);overflow:hidden;background:#f3e2e2 ${WALL}}
    .sc{position:absolute;inset:0;z-index:0;overflow-x:auto;overflow-y:hidden;cursor:grab;scrollbar-color:#ff8fc6 #f9d3e4;overscroll-behavior-x:contain}
    .sc:focus-visible{outline:3px solid #b0135f;outline-offset:-3px}
    .sc.pan{cursor:grabbing}
    .w{position:relative;height:100%;overflow:hidden}
    .w>canvas,.fx{position:absolute;left:0;top:0;pointer-events:none}
    .fx{width:100%;height:100%;z-index:9}
    .t{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
    .t i{display:block;width:100%;height:100%;background-repeat:no-repeat;pointer-events:none}
    .t.go{transition:transform .7s cubic-bezier(.3,1.35,.5,1)}
    .t.in{visibility:hidden;transition:transform .35s ease-in,visibility 0s .35s}
    .t:active{cursor:grabbing}
    .t:focus{outline:none}
    .t:focus-visible{outline:3px dashed #b0135f;outline-offset:2px}
    .bag{cursor:pointer}.bag:active{cursor:pointer}
    .bag.shk i{animation:shk .45s}
    .bag.yum i{animation:yum .4s}
    @keyframes shk{20%{transform:rotate(-7deg)}45%{transform:rotate(6deg)}70%{transform:rotate(-4deg)}}
    @keyframes yum{40%{transform:scale(1.07,.93)}70%{transform:scale(.96,1.05)}}
    .hop i{animation:hop .5s}@keyframes hop{50%{transform:translateY(-60%)}}
    .hd{position:absolute;margin:0;pointer-events:none}
    .hd i{display:block;width:100%;height:100%}
    .hd span,.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    .sp{position:absolute;margin:0;white-space:nowrap;font:400 15px/1.3 'Space Mono',ui-monospace,monospace;color:#a3154c;pointer-events:none}
    .job{width:250px;padding:18px 18px 20px;background:#fffdfb;box-shadow:3px 4px 0 rgba(163,21,76,.16);text-align:left;font:400 11px/1.5 Arial,Helvetica,sans-serif;color:#2a1a20}
    .job b{display:block;text-align:center;font-size:13px;margin-bottom:10px}
    .job em{display:block;font-style:normal;font-weight:700;background:#ffdcec;margin:10px 0 6px;padding:2px 6px}
    .job s{display:flex;gap:6px;text-decoration:none;margin-top:4px}.job s:after{content:'';flex:1;border-bottom:1px solid #2a1a20;margin-bottom:3px}
    .job u{text-decoration:none;display:block;margin-top:4px}
    .win{position:absolute;z-index:8;width:248px;padding:3px;background:#fbd3e6;border:2px solid;border-color:#fff #b0558a #b0558a #fff;box-shadow:0 0 0 1px #7a2550;font:400 13px/1.45 'Space Mono',ui-monospace,monospace;color:#4a1230}
    .bar{display:flex;align-items:center;gap:6px;padding:3px 3px 3px 7px;background:linear-gradient(90deg,#b0135f,#7c4bd0);color:#fff;font-weight:700;font-size:12px;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none}
    .bar span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .win button{appearance:none;margin:0;border:2px solid;border-color:#fff #b0558a #b0558a #fff;background:#fbd3e6;color:#4a1230;font:inherit;padding:4px 12px;cursor:pointer}
    .win button:active{border-color:#b0558a #fff #fff #b0558a}
    .win button:focus-visible,.win input:focus-visible{outline:2px solid #4a1230;outline-offset:1px}
    .bar button{flex:none;width:24px;height:24px;padding:0;font-size:12px;line-height:1}
    .bd{padding:12px 10px 10px}.bd p{margin:0}
    .bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .win input{width:100%;margin-top:10px;padding:5px 7px;border:2px solid;border-color:#b0558a #fff #fff #b0558a;border-radius:0;background:#fff;font:400 16px/1.3 'Space Mono',monospace;color:#4a1230}
    .nest{position:relative;height:120px;margin-top:10px;background:#f3e2e2 ${WALL};overflow:hidden}
    .nest .nb{position:absolute;right:8px;bottom:4px;width:96px;height:96px;border:0;background:none;padding:0}
    .nest .nb i,.nest .ni{display:block;background-repeat:no-repeat}.nest .nb i{width:96px;height:96px}
    .nest .ni{position:absolute;width:64px;height:64px}
    .row{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 16px;margin:18px 22px 0;font:400 13px/1.5 'IBM Plex Sans',sans-serif;color:rgba(0,0,0,.62)}
    .row button{appearance:none;margin:0;padding:4px 0;border:0;background:none;cursor:pointer;font:inherit;color:#456525;text-decoration:underline;text-underline-offset:3px}
    .row button:focus-visible{outline:2px solid #456525;outline-offset:3px}
    @media (prefers-reduced-motion:reduce){.t.go,.t.in{transition:none}.bag.shk i,.bag.yum i,.hop i{animation:none}}`;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const frame = (i, k) => { i.style.backgroundPosition = `${(k % COLS) / (COLS - 1) * 100}% ${Math.floor(k / COLS) / (NF / COLS - 1) * 100}%`; };

  class Purse extends HTMLElement {
    connectedCallback() {
      if (this.R) { this.watch(); return; }
      const R = this.R = this.attachShadow({ mode: 'open' });
      R.append(el('style', '', CSS));
      const v = this.v = el('div', 'v'), sc = this.sc = el('div', 'sc'), w = this.w = el('div', 'w');
      sc.tabIndex = 0; sc.setAttribute('role', 'region'); sc.setAttribute('aria-label', "What's in my purse, scrolls sideways");
      this.smear = el('canvas'); this.fx = el('canvas', 'fx'); this.say = el('div', 'sr'); this.say.setAttribute('aria-live', 'polite');
      w.append(this.smear); sc.append(w); v.append(sc, this.fx);
      this.things = {}; this.bits = []; this.strokes = []; this.wins = []; this.top = 3; this.n = {};
      this.ttl = el('h1', 'hd', `<i style="background-image:url(${SRC('title')});background-size:${COLS * 100}% ${NF / COLS * 100}%"></i><span>What's in my purse????</span>`);
      w.append(this.ttl);
      this.scraps = SCRAPS.map(([x, y, t, r]) => { const p = el('p', 'sp', t); p.p = [x, y, r]; w.append(p); return p; });
      // the bag first, so everything else lies on top of it
      this.add('bag', "My purse. Shake it out", 400, 515, 640, 52, SRC('purse'), 1);
      for (const [n, l, x, y, s, r] of THINGS) this.add(n, l, x, y, s, r, SRC(n), NF);
      const j = this.add('job', 'Job application', 2700, 350, 250, -9);
      j.b.classList.add('job');
      j.b.innerHTML = '<b>JOB APPLICATION</b><em>ABOUT YOU</em><s>Name</s><s>Star sign</s><u>Position applied for: mermaid</u><em>EXPERIENCE</em><u>Have you ever worked before?<br>&#9744; yes &nbsp;&#9744; emotionally</u><u>Reason for leaving: it was raining</u><em>REFERENCES</em><u>1. the moon</u><s>2.</s>';
      const b = this.add('bunny', 'Pixel bunny', 2085, 92, 76, 0, null, 0);
      b.i.style.cssText = `background:${pixels(BUN)} center/contain no-repeat`;
      const row = el('div', 'row', '<span>Click things, drag them around, or put them back in the purse.</span>');
      this.btn = el('button'); this.btn.type = 'button'; this.btn.onclick = () => this.setPaused(!this.paused);
      const re = el('button', '', 'Start over'); re.type = 'button'; re.onclick = () => this.reset();
      row.append(this.btn, re); R.append(v, row, this.say);
      this.setPaused(STILL);
      this.pan(); this.trail();
      this.layout(); this.hello(); this.watch();
    }
    watch() {
      this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.v);
      this.io = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; this.wake(); }); this.io.observe(this.v);
      this.vis = () => this.wake(); document.addEventListener('visibilitychange', this.vis);
    }
    disconnectedCallback() {
      this.ro?.disconnect(); this.io?.disconnect(); document.removeEventListener('visibilitychange', this.vis);
      cancelAnimationFrame(this.raf); this.raf = 0; this.seen = false;
    }

    // ------------------------------------------------------------ the floor
    add(n, label, x, y, size, rot, src, frames) {
      const b = el('button', 't' + (n === 'bag' ? ' bag' : '')), i = el('i');
      b.type = 'button'; b.setAttribute('aria-label', label);
      if (n !== 'job') b.append(i);
      if (src) { i.style.backgroundImage = `url(${src})`; i.style.backgroundSize = frames > 1 ? `${COLS * 100}% ${NF / COLS * 100}%` : '100% 100%'; }
      const o = this.things[n] = { n, b, i, home: [x, y, rot], x, y, size, rot, frames: frames || 1, k: (Math.random() * NF) | 0, s: 1, f: 1 };
      if (frames > 1) frame(i, STILL ? 0 : o.k);
      this.w.append(b); this.grab(o); return o;
    }
    put(o) {
      const u = this.u; let w = o.size * u, h = o.n === 'puddle' ? w / 2 : w;
      if (o.n === 'job') { w = 250; h = o.h || (o.h = o.b.offsetHeight); }
      else { o.b.style.width = w + 'px'; o.b.style.height = h + 'px'; }
      const s = o.s * o.f * (o.n === 'job' ? u : 1);
      o.b.style.transform = `translate(${o.x * u - w / 2}px,${o.y * u - h / 2}px) rotate(${o.rot}deg) scale(${s})`;
    }
    layout() {
      const H = this.sc.clientHeight, W = this.sc.clientWidth; if (!H) return;
      const u = this.u = H / WH, slim = W < 700, bag = this.things.bag;
      const at = this.sc.scrollLeft / (this.lastU || u); this.lastU = u;
      this.w.style.width = WW * u + 'px';
      // on a phone the bag and the title shrink to fit the first screen
      bag.size = slim ? 500 : 640; bag.x = slim ? 265 : 400; bag.y = slim ? 440 : 515;
      const tw = slim ? Math.min(500, W / u - 24) : 680, t = this.ttl.style;
      t.left = (slim ? 12 : 40) * u + 'px'; t.top = (slim ? 30 : -18) * u + 'px'; t.width = tw * u + 'px'; t.height = tw / 2 * u + 'px';
      for (const k in this.things) this.put(this.things[k]);
      for (const p of this.scraps) { p.style.transform = `translate(${p.p[0] * u}px,${p.p[1] * u}px) rotate(${p.p[2]}deg)`; }
      const c = this.smear; c.width = Math.round(WW * u); c.height = Math.round(H); this.ink = c.getContext('2d');
      const d = Math.min(devicePixelRatio || 1, 2); this.fx.width = W * d; this.fx.height = this.v.clientHeight * d; this.fc = this.fx.getContext('2d'); this.fc.setTransform(d, 0, 0, d, 0, 0);
      if (!this.strokes.length) this.swipe();
      else this.strokes.forEach((s) => this.paint(s, 1, 1));
      this.sc.scrollLeft = at * u;
      for (const win of this.wins) this.keep(win);
      if (this.hi && !this.hi.moved) this.place(this.hi, W < 1060 * u + 262 ? W - 262 : 1060 * u, W < 1060 * u + 262 ? H - 190 : 330 * u);
    }
    // the swipe of lipstick that was there when you got here
    swipe() { const p = []; for (let i = 0; i <= 14; i++) p.push([728 + Math.sin(i * .35) * 16, 385 + i * 18]); this.strokes.push(p); this.paint(p, 1, 1); }
    // A flat slanted bullet leaves a ribbon: streaks side by side with a wet edge.
    // Each point keeps its own sideways direction, so the ribbon bends and never splits.
    paint(p, from, last) {
      const c = this.ink, u = this.u; c.lineCap = 'round';
      for (let i = Math.max(1, from); i < p.length; i++) { if (p[i][2] != null) continue;
        const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = -(b[1] - a[1]) / l, y = (b[0] - a[0]) / l;
        if (a[2] == null) { a[2] = x; a[3] = y; } else { x = a[2] * .6 + x * .4; y = a[3] * .6 + y * .4; const m = Math.hypot(x, y); if (m < .05) { x = a[2]; y = a[3]; } else { x /= m; y /= m; } }
        b[2] = x; b[3] = y; }
      const line = (o, w, col, rag) => { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath();
        const at = (q, d) => [(q[0] + q[2] * o + q[3] * d) * u, (q[1] + q[3] * o - q[2] * d) * u];
        for (let i = Math.max(1, from); i < p.length; i++) { c.moveTo(...at(p[i - 1], i === 1 ? -rag : 0)); c.lineTo(...at(p[i], last && i === p.length - 1 ? rag : 0)); } c.stroke(); };
      for (let k = -12; k <= 12; k++) { const n = Math.sin(k * 12.9) * .5 + .5; line(k * 2, 4, `rgb(${186 + n * 26 | 0},${4 + n * 16 | 0},${44 + n * 20 | 0})`, n * 20 + (12 - Math.abs(k)) * 1.2); }
      line(-17, 3.5, 'rgb(236,84,120)', 2); line(-18, 1.4, 'rgb(255,190,206)', -6); line(23, 2.5, 'rgb(140,2,40)', 2);
    }

    // ------------------------------------------------------------ hands on
    grab(o) {
      const b = o.b; let s = null;
      b.addEventListener('pointerdown', (e) => {
        if (e.button) return; e.stopPropagation();
        s = { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, go: false }; this.moved = false;
        if (o.n !== 'bag') { b.setPointerCapture(e.pointerId); b.style.zIndex = ++this.top; }
      });
      b.addEventListener('pointermove', (e) => {
        if (!s || o.n === 'bag') return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (!s.go) { if (Math.hypot(dx, dy) < 6) return; s.go = true; b.classList.remove('go'); o.held = true; if (o.n === 'lipstick') this.strokes.push([this.tip(o)]); }
        o.x = Math.max(20, Math.min(WW - 20, s.ox + dx / this.u)); o.y = Math.max(20, Math.min(WH - 20, s.oy + dy / this.u));
        this.put(o); this.draw(o);
      });
      const end = (e) => { if (!s) return; this.moved = s.go; s = null; o.held = false; if (this.moved && e.type === 'pointerup' && this.onBag(o)) this.stash(o); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      b.addEventListener('click', (e) => { e.stopPropagation(); if (this.moved && e.detail) { this.moved = false; return; } this.moved = false; this.act(o); });
      b.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || o.n === 'bag') return;
        e.preventDefault(); e.stopPropagation(); b.classList.remove('go');
        if (o.n === 'lipstick') this.strokes.push([this.tip(o)]);
        o.x = Math.max(20, Math.min(WW - 20, o.x + d[0] * 24)); o.y = Math.max(20, Math.min(WH - 20, o.y + d[1] * 24)); this.put(o); this.draw(o);
        if (this.onBag(o)) { this.stash(o); this.things.bag.b.focus({ preventScroll: true }); } else b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    }
    tip(o) { const a = (o.rot + 24 - 90) * Math.PI / 180; return [o.x + Math.cos(a) * 112, o.y + Math.sin(a) * 112]; }
    draw(o) { if (o.n !== 'lipstick') return; const p = this.strokes[this.strokes.length - 1], q = this.tip(o), z = p[p.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) < 5) return; p.push(q); this.paint(p, p.length - 1); if (this.strokes.length > 400) this.strokes.splice(0, 100); }
    onBag(o) { const b = this.things.bag; return Math.hypot(o.x - b.x, o.y - b.y) < b.size * .3; }
    stash(o) {
      const b = this.things.bag; o.b.classList.add('go', 'in'); o.x = b.x; o.y = b.y; o.s = .1; o.in = true; this.put(o); this.kick('yum');
      const n = Object.values(this.things).filter((t) => t.in).length; this.tell(`${o.b.getAttribute('aria-label')} is back in the purse. ${n} in there now.`);
    }
    kick(c) { const b = this.things.bag.b; b.classList.remove('shk', 'yum'); void b.offsetWidth; b.classList.add(c); }
    fly(o, x, y, rot) { o.b.classList.remove('in'); o.b.classList.add('go'); o.x = x; o.y = y; if (rot != null) o.rot = rot; this.put(o); }
    pan() {
      const sc = this.sc; let s = null;
      sc.addEventListener('pointerdown', (e) => { if (e.button || e.pointerType === 'touch' || e.offsetY > sc.clientHeight) return; s = [e.clientX, sc.scrollLeft]; });
      const mv = (e) => { if (!s) return; if (!(e.buttons & 1)) { s = null; sc.classList.remove('pan'); return; } sc.classList.add('pan'); sc.scrollLeft = s[1] - (e.clientX - s[0]); };
      sc.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) sc.addEventListener(k, () => { s = null; sc.classList.remove('pan'); });
    }

    // ------------------------------------------------------------ glitter
    trail() {
      let lx = 0, ly = 0;
      this.v.addEventListener('pointermove', (e) => {
        const r = this.v.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; this.mouse = [x, y];
        if (this.paused || e.pointerType === 'touch' || Math.hypot(x - lx, y - ly) < 26) return; lx = x; ly = y; this.glit(x, y, 1, 12);
      });
      this.v.addEventListener('pointerleave', () => { this.mouse = null; });
    }
    glit(x, y, n, spread, up) {
      if (this.paused) return;
      for (let i = 0; i < n && this.bits.length < 160; i++) this.bits.push({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-.6, .6) * (up || 1), vy: rnd(-.9, .5) * (up || 1), a: 1, p: (rnd(1, 4) | 0) + 1, c: ['#ff5fae', '#ffffff', '#b18cff', '#ff9ccb'][rnd(0, 4) | 0] });
      this.wake();
    }
    at(o) { const r = o.b.getBoundingClientRect(), q = this.v.getBoundingClientRect(); return [r.left + r.width / 2 - q.left, r.top + r.height / 2 - q.top]; }

    // ------------------------------------------------------------ little windows
    tell(t) { this.say.textContent = t; }
    win(id, title, html, btns, near) {
      const old = this.wins.find((w) => w.id2 === id); let x, y;
      if (old) { x = old.px; y = old.py; this.shut(old); }
      const w = el('div', 'win'); w.id2 = id; w.setAttribute('role', 'group'); w.setAttribute('aria-label', title);
      const bar = el('div', 'bar'), tt = el('span'), xx = el('button', '', 'x'), bd = el('div', 'bd');
      tt.textContent = title; xx.type = 'button'; xx.setAttribute('aria-label', 'Close'); xx.onclick = () => this.shut(w);
      bar.append(tt, xx); bd.innerHTML = html; w.append(bar, bd); w.bd = bd;
      if (btns) { const t = el('div', 'bt'); for (const [l, f] of btns) { const b = el('button'); b.type = 'button'; b.textContent = l; b.onclick = () => f(w); t.append(b); } bd.append(t); }
      w.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.shut(w); });
      let s = null;
      bar.addEventListener('pointerdown', (e) => { if (e.target === xx) return; s = [e.clientX - w.px, e.clientY - w.py]; bar.setPointerCapture(e.pointerId); this.v.insertBefore(w, this.fx); });
      bar.addEventListener('pointermove', (e) => { if (s) { w.moved = true; this.place(w, e.clientX - s[0], e.clientY - s[1]); } });
      for (const k of ['pointerup', 'pointercancel']) bar.addEventListener(k, () => { s = null; });
      while (this.wins.length >= 4) this.shut(this.wins[0]);
      this.v.insertBefore(w, this.fx); this.wins.push(w);
      if (x == null) { const c = near ? this.at(near) : [this.v.clientWidth / 2, this.v.clientHeight / 2]; x = c[0] + 30; y = c[1] - 30; }
      this.place(w, x, y); this.tell(title + '. ' + bd.textContent); return w;
    }
    place(w, x, y) { w.px = Math.max(6, Math.min(this.v.clientWidth - w.offsetWidth - 6, x)); w.py = Math.max(6, Math.min(this.v.clientHeight - w.offsetHeight - 20, y)); w.style.left = w.px + 'px'; w.style.top = w.py + 'px'; }
    keep(w) { this.place(w, w.px, w.py); }
    shut(w) { w.remove(); this.wins = this.wins.filter((q) => q !== w); if (w === this.hi) this.hi = null; }
    hello() {
      const go = (w) => { this.shut(w); this.kick('shk'); this.sc.scrollTo({ left: 620 * this.u, behavior: STILL ? 'auto' : 'smooth' }); };
      this.hi = this.win('hi', 'purse.exe', '<p>Are you sure you want to look?</p>', [['yes', go], ['also yes', go]]);
      this.layout();
    }

    // ------------------------------------------------------------ what each thing does
    act(o) {
      const n = o.n, k = this.n[n] = (this.n[n] || 0) + 1, P = (t) => `<p>${t}</p>`, one = (l) => l[(k - 1) % l.length];
      const [cx, cy] = this.at(o);
      if (n === 'bag') {
        this.kick('shk'); const inn = Object.values(this.things).filter((t) => t.in);
        this.glit(cx + 90, cy, 14, 40, 3);
        if (inn.length) { inn.forEach((t) => { t.s = 1; t.in = false; this.fly(t, t.home[0], t.home[1]); }); this.tell('Everything fell out again.'); return; }
        const e = this.nope = (this.nope || 0) + 1;
        this.win('bag', 'bottom of purse', P(['You shook it. Lint.', 'More lint.', 'One bobby pin. It has always been here.', 'A receipt, too faded to read.', 'Please stop shaking me.'][(e - 1) % 5]), null, o); return;
      }
      if (n === 'lipstick') { this.win(n, 'lipstick', P('Shade: Oxblood Feelings.<br>Drag me. I write on everything.'), [['wipe it off', (w) => { this.strokes = [[[-99, -99]]]; this.ink.clearRect(0, 0, this.smear.width, this.smear.height); this.shut(w); }]], o); return; }
      if (n === 'perfume') { this.glit(cx, cy - o.size * this.u * .42, 46, 26, 4); this.win(n, 'eau de purse', P(one(['Top note: cherry.', 'Heart note: static.', "Base note: somebody else's hoodie."])), null, o); return; }
      if (n === 'coin') { o.fast = 26; this.win(n, 'heads or hearts', P(Math.random() < .5 ? 'Hearts. Text them.' : 'Also hearts. Text them twice.'), [['flip again', () => this.act(o)]], o); return; }
      if (n === 'chocolate') {
        this.win(n, 'the last one', P('There is only one left.'), [['eat it', (w) => { o.s = .02; o.b.classList.add('go'); this.put(o); this.glit(cx, cy, 20, 30, 2); w.bd.innerHTML = P('Gone. No regrets.');
          clearTimeout(o.back); o.back = setTimeout(() => { if (!o.in) { o.s = 1; this.put(o); } if (w.isConnected) { w.bd.innerHTML = P('Wait. There was another one.'); this.tell(w.bd.textContent); } }, 2600); }], ['save it', (w) => this.shut(w)]], o); return;
      }
      if (n === 'pomegranate') {
        const e = this.seeds = Math.min(6, (this.seeds || 0) + 1); this.glit(cx, cy, 8, 50, 2);
        this.win(n, 'seeds eaten: ' + e, P(e === 6 ? 'Six seeds. Six months down here. See you in spring.' : `You ate ${['', 'one seed', 'two', 'three', 'four', 'five'][e]}. That is ${['', 'one month', 'two months', 'three months', 'four months', 'five months'][e]} at the bottom of my purse.`), e === 6 ? [['spring!', (w) => { this.seeds = 0; this.shut(w); }]] : [['another', () => this.act(o)]], o); return;
      }
      if (n === 'rose') { o.fast = 16; this.win(n, 'from: unknown', P(one(['It is chrome so it cannot die.', 'It also cannot grow. We have talked about it.'])), null, o); return; }
      if (n === 'flower') { this.glit(cx, cy, 10, 40, 2); this.win(n, 'petal ' + k, P(k % 2 ? 'loves me' : 'loves me not'), [['pull another', () => this.act(o)]], o); return; }
      if (n === 'butterfly') { this.glit(cx, cy, 10, 30, 2); const v = this.sc.scrollLeft / this.u, W = this.sc.clientWidth / this.u; this.fly(o, Math.min(WW - 90, v + rnd(.15, .85) * W), rnd(120, 560), rnd(-30, 30)); this.tell('The butterfly moved.'); return; }
      if (n === 'star') {
        const w = this.win(n, 'make a wish', P('It goes to the bottom of the purse. Nobody will read it.'), null, o), f = el('form'); f.innerHTML = '<input aria-label="Your wish" maxlength="80" autocomplete="off"><div class="bt"><button>wish</button></div>'; w.bd.append(f);
        f.onsubmit = (e) => { e.preventDefault(); this.kick('yum'); const c = this.at(o); this.glit(c[0], c[1], 40, 20, 4); w.bd.innerHTML = P('Okay. It is in there with the lint.'); this.tell(w.bd.textContent); }; this.keep(w); return;
      }
      if (n === 'planet') { this.win(n, 'planet', P('Population: one bunny.<br>Weather: pink.'), null, o); this.hop(); return; }
      if (n === 'bunny') { this.hop(); this.win(n, 'bunny', P(one(['hi', 'hi again', 'i live here', 'do you have any snacks'])), null, o); return; }
      if (n === 'can') { const p = this.things.puddle; p.f = Math.min(1.4, p.f + .08); p.b.classList.add('go'); this.put(p); this.win(n, 'tears, lightly sparkling', P(p.f < 1.4 ? 'You spilled some. The puddle got bigger.' : 'That is as big as the puddle gets. Are you okay?'), null, o); return; }
      if (n === 'puddle') { this.glit(cx, cy, 20, 90, 2); this.win(n, 'puddle', P(one(['Something in here leaked.', 'It is either perfume or a portal.'])), null, o); return; }
      if (n === 'job') { this.win(n, 'get a job', P('Submit application?'), [['submit', (w) => { w.bd.innerHTML = P('Thank you for your interest. We will keep your purse on file.'); this.tell(w.bd.textContent); }], ['lie down', (w) => this.shut(w)]], o); return; }
      if (n === 'hand') { this.steal(o); return; }
      if (n === 'mini') this.nest(o, 1);
    }
    hop() { const b = this.things.bunny.b; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
    // the hand takes whatever is closest and puts it back where it found it
    steal(h) {
      if (h.busy) return;
      const pool = Object.values(this.things).filter((t) => !t.in && !['hand', 'bag', 'puddle', 'job', 'bunny'].includes(t.n)).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
      const t = pool[0]; if (!t) { this.win('hand', 'hand', '<p>Nothing left to take.</p>', null, h); return; }
      h.busy = true; const at = [h.x, h.y]; h.b.style.zIndex = ++this.top; this.fly(h, t.x, t.y + 130);
      const wait = STILL ? 0 : 750;
      setTimeout(() => { this.fly(h, at[0], at[1]); t.b.style.zIndex = this.top++; h.b.style.zIndex = this.top; this.fly(t, at[0] - 40, at[1] - 150);
        setTimeout(() => { this.stash(t); h.busy = false; this.win('hand', 'hand', `<p>Mine now. (It is back in the purse.)</p>`, null, h); }, wait); }, wait);
    }
    nest(o, d) {
      const own = ["my purse's purse", "my purse's purse's purse", 'a very small purse', 'a purse for ants'][d - 1];
      if (!own) { this.win('nest5', 'the smallest purse', '<p>One pixel of glitter. Worth it.</p>', null, o); return; }
      const w = this.win('nest' + d, own, `<p>${["What's in here????", 'Another one.', 'Keep going.', 'Almost.'][d - 1]}</p>`, null, o), q = el('div', 'nest');
      const pick = [['star', 'coin'], ['flower', 'chocolate'], ['coin', 'butterfly'], ['star', 'star']][d - 1];
      pick.forEach((n, i) => { const s = el('i', 'ni'); s.style.cssText = `left:${12 + i * 62}px;top:${14 + i * 30}px;background-image:url(${SRC(n)});background-size:400% 400%`; q.append(s); });
      const b = el('button', 'nb', `<i style="background-image:url(${SRC('mini')});background-size:400% 400%"></i>`); b.type = 'button'; b.setAttribute('aria-label', 'Open the smaller purse');
      b.onclick = () => this.nest(null, d + 1); q.append(b); w.bd.append(q); this.keep(w);
      if (d > 1) { const p = this.wins[this.wins.length - 2]; if (p) this.place(w, p.px + 26, p.py + 30); }
    }
    reset() {
      for (const w of [...this.wins]) this.shut(w);
      for (const k in this.things) { const t = this.things[k]; clearTimeout(t.back); t.s = t.f = 1; t.in = false; if (k !== 'bag') this.fly(t, ...t.home); }
      this.strokes = []; this.n = {}; this.seeds = this.nope = 0; this.sc.scrollLeft = 0; this.layout(); this.hello();
    }

    // ------------------------------------------------------------ time
    setPaused(p) { this.paused = p; this.btn.textContent = p ? 'Play' : 'Pause'; if (p) { this.bits = []; if (this.fc) this.fc.clearRect(0, 0, 9999, 9999); } this.wake(); }
    wake() {
      if (this.seen && !this.paused && !document.hidden) { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame((t) => this.tick(t)); } }
      else { cancelAnimationFrame(this.raf); this.raf = 0; }
    }
    tick(t) {
      this.raf = requestAnimationFrame((q) => this.tick(q)); this.T = t;
      if (t - (this.last || 0) >= 1000 / FPS) {
        this.last = t; const l = this.sc.scrollLeft, W = this.sc.clientWidth;
        this.tk = (this.tk || 0) + 1; if (this.tk % 2) frame(this.ttl.firstChild, (this.tk >> 1) % NF);
        for (const k in this.things) { const o = this.things[k]; if (o.frames < 2 || o.in) continue; const x = o.x * this.u, r = o.size * this.u; if (x + r < l || x - r > l + W) continue;
          if (o.fast) { o.fast--; o.k += 2; } else o.k++; frame(o.i, o.k % NF); }
        // the hand leans toward you
        const h = this.things.hand; if (this.mouse && !h.held && !h.busy && !h.in) { const c = this.at(h); if (c[0] > -200 && c[0] < W + 200) { const a = Math.max(-38, Math.min(38, Math.atan2(this.mouse[0] - c[0], 260) * 57.3)); h.rot += (a - h.rot) * .25; h.b.classList.remove('go'); this.put(h); } }
        if (Math.random() < .12) this.glit(rnd(0, W), rnd(0, this.v.clientHeight), 1, 0);
      }
      const c = this.fc; if (!c || (!this.bits.length && !this.dirty)) return; c.clearRect(0, 0, this.v.clientWidth, this.v.clientHeight); this.dirty = this.bits.length;
      for (const b of this.bits) { b.x += b.vx; b.y += b.vy; b.vy += .02; b.a -= .018; const p = b.p, x = Math.round(b.x), y = Math.round(b.y); c.globalAlpha = Math.max(0, b.a); c.fillStyle = b.c; c.fillRect(x - p / 2, y - p * 2, p, p * 4); c.fillRect(x - p * 2, y - p / 2, p * 4, p); }
      c.globalAlpha = 1; this.bits = this.bits.filter((b) => b.a > 0);
    }
  }
  customElements.define('pf-purse', Purse);
})();
