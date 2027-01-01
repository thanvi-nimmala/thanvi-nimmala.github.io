// Three of her 2026 studies, running live: Motion Grid, Hands and Letter Field.
//
// The drawings, colours, timing and words are hers, carried over unchanged from
// the originals. What is added is what a page needs: a pause, a still frame for
// reduced motion, and no work at all while the piece is off screen.
(() => {
  'use strict';
  if (customElements.get('pf-study')) return;   // the runtime executes helmet scripts twice
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = '"Space Mono",ui-monospace,monospace';

  const CSS = `
    :host{display:block}
    .s{position:relative}
    canvas{display:block}
    .row{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 14px;margin-top:22px;
      font:400 13px/1.5 'IBM Plex Sans',sans-serif;color:rgba(0,0,0,.62)}
    b{font-weight:500;color:#1a1815}
    .row button{appearance:none;margin:0;padding:4px 0;border:0;background:none;cursor:pointer;font:inherit;color:#456525;
      text-decoration:underline;text-underline-offset:3px}
    .row button[aria-pressed=true]{color:#1a1815;text-decoration:none;font-weight:500}
    .row button:focus-visible{outline:2px solid #456525;outline-offset:3px}
    .set{display:inline-flex;flex-wrap:wrap;gap:0 14px}
    .tap{display:none}
    @media (hover:none){.tap{display:inline}.hov{display:none}}
    .grid{background:#0b0b0c;padding:28px;transition:background .4s;display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
    .grid canvas{width:100%;aspect-ratio:1;border-radius:2px}
    .hands{background:#f4f3f0;padding:6% 0}
    .hands .st{position:relative;margin:0 auto}
    .hands pre{position:absolute;left:0;top:0;transform-origin:0 0;margin:0;font:400 5px/1 ${MONO};letter-spacing:0;white-space:pre;
      background:linear-gradient(180deg,#f6cfe8 0%,#ff7bb0 24%,#ff2f83 48%,#f0125f 74%,#c60a50 100%);
      -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
    .hands canvas{position:absolute;left:0;top:0;width:100%;height:100%}
    .letters{background:#e7ead0}
    .letters canvas{width:100%;aspect-ratio:16/10;touch-action:pan-y}
    @media (hover:hover){.letters canvas{cursor:none}}
    @media (max-width:640px){.grid{grid-template-columns:repeat(4,1fr);gap:8px;padding:12px}.letters canvas{aspect-ratio:4/5}}`;

  const fit = (cv) => {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    const W = Math.round(w * d), H = Math.round(h * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    return [c, w, h];
  };

  // ---------------------------------------------------------- Motion Grid
  const grid = (host) => {
    const TAU = Math.PI * 2;
    const N = (x) => { const v = Math.sin(x * 127.1) * 43758.545; return v - Math.floor(v); };
    const PAL = {
      chalk: { bg: '#0b0b0c', fg: 'rgba(236,234,227,0.9)', dim: 'rgba(236,234,227,0.32)', page: '#0b0b0c' },
      ink: { bg: '#f0e8d4', fg: 'rgba(42,37,29,0.85)', dim: 'rgba(42,37,29,0.3)', page: '#e7ddc4' },
      blue: { bg: '#182150', fg: 'rgba(226,236,252,0.92)', dim: 'rgba(150,183,235,0.4)', page: '#111838' }
    };
    const MIX = ['chalk','blue','ink','chalk','blue','ink','chalk','blue','chalk','ink','blue','chalk','ink','blue','chalk','chalk','ink','blue','chalk','blue'];
    const SPEED = [0.9,0.5,0.7,0.6,1.1,0.8,0.45,0.7,1.3,0.6,0.9,0.75,1.0,0.85,0.55,1.2,0.65,0.8,0.7,1.0];
    const spark = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.closePath(); };
    const D = [
      // 1 torus wireframe
      (c, s, t, P) => { const m = s/2, R1 = s*0.27, r2 = s*0.125, rx = 0.9 + 0.3*Math.sin(t*0.2), rz = t*0.15;
        const pt = (u, v) => { let x = (R1 + r2*Math.cos(v))*Math.cos(u), y = (R1 + r2*Math.cos(v))*Math.sin(u), z = r2*Math.sin(v);
          const x1 = x*Math.cos(rz) - y*Math.sin(rz), y1 = x*Math.sin(rz) + y*Math.cos(rz);
          return [m + x1, m + y1*Math.cos(rx) - z*Math.sin(rx)]; };
        c.strokeStyle = P.fg; c.lineWidth = 0.7;
        for (let i = 0; i < 16; i++) { c.globalAlpha = 0.55; c.beginPath();
          for (let j = 0; j <= 40; j++) { const [x, y] = pt(i/16*TAU, j/40*TAU); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        for (let j = 0; j < 10; j++) { c.globalAlpha = 0.35; c.beginPath();
          for (let i = 0; i <= 72; i++) { const [x, y] = pt(i/72*TAU, j/10*TAU); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.globalAlpha = 1; },
      // 2 wobbling contour rings
      (c, s, t, P) => { const m = s/2; c.strokeStyle = P.fg; c.lineWidth = 0.8;
        for (let k = 0; k < 9; k++) { const base = s*0.06 + k/9*s*0.38; c.globalAlpha = 0.3 + 0.6*(k/9);
          c.beginPath();
          for (let j = 0; j <= 120; j++) { const a = j/120*TAU;
            const w = Math.sin(a*3 + t*0.5 + k*0.4)*0.5 + Math.sin(a*5 - t*0.3)*0.3;
            const r = base*(1 + 0.13*w*(k/9));
            const x = m + r*Math.cos(a), y = m + r*Math.sin(a); j ? c.lineTo(x, y) : c.moveTo(x, y); }
          c.closePath(); c.stroke(); }
        c.globalAlpha = 1; },
      // 3 wireframe funnel disk (kept)
      (c, s, t, P) => { const m = s/2, rings = 9, spokes = 20;
        const pt = (u, v) => { const r = s*0.05 + u*s*0.4, a = v + t*0.25;
          const dip = s*0.17*Math.exp(-((u*3)**2));
          return [m + r*Math.cos(a), m + r*Math.sin(a)*0.32 - dip + s*0.06]; };
        c.strokeStyle = P.fg; c.lineWidth = 0.7;
        for (let i = 0; i <= rings; i++) { c.globalAlpha = 0.3 + 0.6*(i/rings); c.beginPath();
          for (let j = 0; j <= 72; j++) { const [x, y] = pt(i/rings, j/72*TAU); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.globalAlpha = 0.5;
        for (let j = 0; j < spokes; j++) { c.beginPath();
          for (let i = 0; i <= rings; i++) { const [x, y] = pt(i/rings, j/spokes*TAU); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.globalAlpha = 1; },
      // 4 meridian sphere (kept)
      (c, s, t, P) => { const m = s/2, R = s*0.34;
        c.strokeStyle = P.dim; c.lineWidth = 1; c.beginPath();
        c.moveTo(m, m - s*0.47); c.lineTo(m, m + s*0.47); c.moveTo(m - s*0.47, m); c.lineTo(m + s*0.47, m); c.stroke();
        c.strokeStyle = P.fg;
        c.beginPath(); c.arc(m, m, R, 0, TAU); c.stroke();
        for (let k = 0; k < 7; k++) { const ph = k/7*Math.PI + t*0.22, rx = Math.abs(R*Math.cos(ph));
          c.globalAlpha = 0.2 + 0.65*Math.abs(Math.sin(ph));
          c.beginPath(); c.ellipse(m, m, Math.max(rx, 0.4), R, 0, 0, TAU); c.stroke(); }
        c.globalAlpha = 1; c.fillStyle = P.fg;
        for (const [x, y, r] of [[m, m - R, s*0.02], [m, m + R, s*0.02], [m, m, s*0.028], [m - s*0.47, m, s*0.014], [m + s*0.47, m, s*0.014]]) { spark(c, x, y, r*1.9); c.fill(); } },
      // 5 fibonacci dot sphere
      (c, s, t, P) => { const m = s/2, R = s*0.36, n = 300, ga = 2.39996;
        c.fillStyle = P.fg;
        for (let i = 0; i < n; i++) { const y = 1 - 2*i/(n - 1), r = Math.sqrt(Math.max(0, 1 - y*y)), a = i*ga + t*0.3;
          const z = r*Math.sin(a), d = z*0.5 + 0.5;
          c.globalAlpha = 0.12 + 0.75*d;
          c.beginPath(); c.arc(m + r*Math.cos(a)*R, m + y*R, 0.6 + 1.3*d, 0, TAU); c.fill(); }
        c.globalAlpha = 0.4; c.strokeStyle = P.dim; c.lineWidth = 1;
        c.beginPath(); c.arc(m, m, R, 0, TAU); c.stroke(); c.globalAlpha = 1; },
      // 6 perspective dot ocean
      (c, s, t, P) => { c.fillStyle = P.fg; const rows = 16, cols = 22;
        for (let i = 0; i < rows; i++) { const f = i/(rows - 1), y0 = s*0.22 + f*f*s*0.62, sc = 0.25 + f*0.75;
          for (let j = 0; j < cols; j++) { const x = s/2 + (j - (cols - 1)/2)*s*0.05*(0.4 + sc);
            const w = Math.sin(j*0.55 + t*1.1 + i*0.5)*Math.cos(i*0.4 - t*0.6);
            c.globalAlpha = 0.22 + 0.68*f;
            c.beginPath(); c.arc(x, y0 + w*s*0.02*(0.5 + f), (0.5 + 1.3*f)*(0.8 + 0.35*w), 0, TAU); c.fill(); } }
        c.globalAlpha = 1; },
      // 7 spirograph hypotrochoid
      (c, s, t, P) => { const m = s/2, R = s*0.34, r = R*0.42, d = R*0.78, q = (R - r)/r, sc = 0.72;
        c.save(); c.translate(m, m); c.rotate(t*0.06);
        c.strokeStyle = P.fg; c.lineWidth = 0.8; c.globalAlpha = 0.85; c.beginPath();
        for (let j = 0; j <= 900; j++) { const u = j/900*TAU*7;
          const x = ((R - r)*Math.cos(u) + d*Math.cos(q*u + t*0.15))*sc;
          const y = ((R - r)*Math.sin(u) - d*Math.sin(q*u + t*0.15))*sc;
          j ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.stroke(); c.restore(); c.globalAlpha = 1; },
      // 8 hourglass double cone
      (c, s, t, P) => { const m = s/2, H = s*0.32, R = s*0.3;
        c.strokeStyle = P.dim; c.lineWidth = 1; c.setLineDash([3, 4]);
        c.beginPath(); c.moveTo(m, m - s*0.46); c.lineTo(m, m + s*0.46); c.stroke(); c.setLineDash([]);
        for (const g of [-1, 1]) {
          c.strokeStyle = P.fg; c.lineWidth = 0.8;
          for (let k = 1; k <= 5; k++) { const v = k/5; c.globalAlpha = 0.3 + 0.5*v;
            c.beginPath(); c.ellipse(m, m + g*H*v, R*v, R*v*0.18, 0, 0, TAU); c.stroke(); }
          c.globalAlpha = 0.55;
          for (let j = 0; j < 12; j++) { const a = j/12*TAU + t*0.3*g;
            c.beginPath(); c.moveTo(m, m);
            c.lineTo(m + R*Math.cos(a), m + g*H + R*Math.sin(a)*0.18); c.stroke(); } }
        c.globalAlpha = 1; c.fillStyle = P.fg; spark(c, m, m, s*0.022); c.fill(); },
      // 9 topographic drift rings
      (c, s, t, P) => { const m = s/2; c.strokeStyle = P.fg; c.lineWidth = 0.75;
        for (let k = 1; k <= 10; k++) { const base = k/10*s*0.4; c.globalAlpha = 0.9 - k*0.055;
          c.beginPath();
          for (let j = 0; j <= 140; j++) { const a = j/140*TAU;
            const r = base*(1 + 0.16*Math.sin(a*2 + k*1.3 + t*0.4) + 0.09*Math.sin(a*4 - k*0.8 - t*0.25));
            const x = m + r*Math.cos(a), y = m + r*Math.sin(a); j ? c.lineTo(x, y) : c.moveTo(x, y); }
          c.closePath(); c.stroke(); }
        c.globalAlpha = 1; },
      // 10 rose curve (kept)
      (c, s, t, P) => { const m = s/2, R = s*0.4, k = 3.5 + 1.5*Math.sin(t*0.09);
        c.save(); c.translate(m, m); c.rotate(t*0.05);
        c.strokeStyle = P.fg; c.lineWidth = 0.9; c.globalAlpha = 0.85; c.beginPath();
        for (let j = 0; j <= 700; j++) { const u = j/700*TAU*2, r = R*Math.cos(k*u);
          const x = r*Math.cos(u), y = r*Math.sin(u); j ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.stroke(); c.restore(); c.globalAlpha = 1; },
      // 11 constellation orbits
      (c, s, t, P) => { const m = s/2, n = 14, pos = [];
        for (let i = 0; i < n; i++) { const r = s*(0.08 + 0.36*N(i*5.1)), w = (N(i*2.7) - 0.5)*0.9, o = N(i*9.3)*TAU;
          pos.push([m + r*Math.cos(o + t*w), m + r*Math.sin(o + t*w)]); }
        c.strokeStyle = P.dim; c.lineWidth = 0.7;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], d = Math.sqrt(dx*dx + dy*dy);
          if (d < s*0.24) { c.globalAlpha = (1 - d/(s*0.24))*0.8;
            c.beginPath(); c.moveTo(pos[i][0], pos[i][1]); c.lineTo(pos[j][0], pos[j][1]); c.stroke(); } }
        c.globalAlpha = 1; c.fillStyle = P.fg;
        for (const [x, y] of pos) { c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); } },
      // 12 gravity-well grid (kept)
      (c, s, t, P) => { const n = 12, mg = s*0.08, w = s - 2*mg;
        const cx = s/2 + Math.cos(t*0.3)*s*0.1, cy = s/2 + Math.sin(t*0.3)*s*0.1;
        const amp = s*0.09*(1 + 0.3*Math.sin(t*0.9)), sg = s*0.18;
        const warp = (x, y) => { const dx = x - cx, dy = y - cy, q = Math.sqrt(dx*dx + dy*dy) + 0.001;
          const f = amp*Math.exp(-(q*q)/(2*sg*sg)); return [x - dx/q*f, y - dy/q*f]; };
        c.strokeStyle = P.fg; c.lineWidth = 0.7; c.globalAlpha = 0.75;
        for (let i = 0; i <= n; i++) { c.beginPath();
          for (let j = 0; j <= 40; j++) { const [x, y] = warp(mg + i/n*w, mg + j/40*w); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
          c.beginPath();
          for (let j = 0; j <= 40; j++) { const [x, y] = warp(mg + j/40*w, mg + i/n*w); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.globalAlpha = 1; },
      // 13 mobius ribbon
      (c, s, t, P) => { const m = s/2, R = s*0.3, w = s*0.085, rz = t*0.2;
        const pt = (u, q) => { const rr = R + q*w*Math.cos(u/2 + t*0.3);
          const x = rr*Math.cos(u), y = rr*Math.sin(u), z = q*w*Math.sin(u/2 + t*0.3);
          const x1 = x*Math.cos(rz) - y*Math.sin(rz), y1 = x*Math.sin(rz) + y*Math.cos(rz);
          return [m + x1, m + y1*0.55 - z*0.9]; };
        c.strokeStyle = P.fg; c.lineWidth = 0.7;
        for (let q = -1; q <= 1.01; q += 0.4) { c.globalAlpha = 0.6; c.beginPath();
          for (let j = 0; j <= 150; j++) { const [x, y] = pt(j/150*TAU*2, q); j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.globalAlpha = 0.3; c.strokeStyle = P.dim;
        for (let j = 0; j < 30; j++) { const u = j/30*TAU*2;
          const [x0, y0] = pt(u, -1), [x1, y1] = pt(u, 1);
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
        c.globalAlpha = 1; },
      // 14 concentric dot rings
      (c, s, t, P) => { const m = s/2; c.fillStyle = P.fg;
        for (let k = 1; k <= 8; k++) { const r = k/8*s*0.42, cnt = 6*k, w = (k % 2 ? 1 : -1)*1.4/k;
          const pulse = 0.5 + 0.5*Math.sin(t*1.3 - k*0.7);
          c.globalAlpha = 0.3 + 0.6*pulse;
          for (let j = 0; j < cnt; j++) { const a = j/cnt*TAU + t*w;
            c.beginPath(); c.arc(m + r*Math.cos(a), m + r*Math.sin(a), 0.8 + 1.1*pulse, 0, TAU); c.fill(); } }
        c.globalAlpha = 1; },
      // 15 squircle morph rings
      (c, s, t, P) => { const m = s/2; c.strokeStyle = P.fg; c.lineWidth = 0.9;
        for (let k = 0; k < 9; k++) { const r = s*0.06 + k/9*s*0.37, f = 0.5 + 0.5*Math.sin(t*0.6 - k*0.5), p = 2 + 6*f;
          c.globalAlpha = 0.35 + 0.55*(k/9); c.beginPath();
          for (let j = 0; j <= 100; j++) { const a = j/100*TAU, co = Math.cos(a), si = Math.sin(a);
            const rr = r/Math.pow(Math.pow(Math.abs(co), p) + Math.pow(Math.abs(si), p), 1/p);
            j ? c.lineTo(m + rr*co, m + rr*si) : c.moveTo(m + rr*co, m + rr*si); }
          c.closePath(); c.stroke(); }
        c.globalAlpha = 1; },
      // 16 helix dots
      (c, s, t, P) => { const m = s/2, n = 40;
        c.strokeStyle = P.dim; c.lineWidth = 0.6;
        for (let i = 0; i < n; i += 3) { const y = s*0.12 + i/(n - 1)*s*0.76, a = i*0.4 + t*0.9;
          c.globalAlpha = 0.3;
          c.beginPath(); c.moveTo(m + Math.sin(a)*s*0.22, y); c.lineTo(m + Math.sin(a + Math.PI)*s*0.22, y); c.stroke(); }
        c.fillStyle = P.fg;
        for (let str = 0; str < 2; str++) for (let i = 0; i < n; i++) {
          const y = s*0.12 + i/(n - 1)*s*0.76, a = i*0.4 + t*0.9 + str*Math.PI, z = Math.cos(a), d = z*0.5 + 0.5;
          c.globalAlpha = 0.18 + 0.72*d;
          c.beginPath(); c.arc(m + Math.sin(a)*s*0.22, y, 0.9 + 1.5*d, 0, TAU); c.fill(); }
        c.globalAlpha = 1; },
      // 17 phyllotaxis pulse (kept)
      (c, s, t, P) => { const m = s/2; c.fillStyle = P.fg;
        for (let i = 1; i < 240; i++) { const r = s*0.0295*Math.sqrt(i), a = i*2.39996 + t*0.05;
          const pulse = 0.5 + 0.5*Math.sin(t*1.6 - r*0.09);
          c.globalAlpha = 0.35 + 0.6*pulse;
          c.beginPath(); c.arc(m + r*Math.cos(a), m + r*Math.sin(a), 0.6 + 1.6*pulse, 0, TAU); c.fill(); }
        c.globalAlpha = 1; },
      // 18 chladni nodal dots (kept)
      (c, s, t, P) => { const mg = s*0.1, w = s - 2*mg, n = 26;
        const a = 2.5 + 1.3*Math.sin(t*0.11), b = 3.5 + 1.3*Math.sin(t*0.07 + 2);
        c.fillStyle = P.fg;
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
          const x = i/n, y = j/n;
          const v = Math.sin(a*Math.PI*x)*Math.sin(b*Math.PI*y) + Math.sin(b*Math.PI*x)*Math.sin(a*Math.PI*y);
          const q = Math.max(0, 1 - Math.abs(v))**3;
          if (q > 0.05) { c.globalAlpha = q*0.95;
            c.beginPath(); c.arc(mg + x*w, mg + y*w, 0.5 + q*1.3, 0, TAU); c.fill(); } }
        c.globalAlpha = 1; },
      // 19 atom shells
      (c, s, t, P) => { const m = s/2; c.lineWidth = 0.9;
        for (let k = 0; k < 3; k++) { const rot = k*Math.PI/3 + t*0.05;
          c.strokeStyle = P.dim; c.globalAlpha = 0.8;
          c.beginPath(); c.ellipse(m, m, s*0.4, s*0.14, rot, 0, TAU); c.stroke();
          const a = t*(0.9 + k*0.35) + k*2.1;
          const x = s*0.4*Math.cos(a), y = s*0.14*Math.sin(a);
          c.globalAlpha = 1; c.fillStyle = P.fg;
          c.beginPath(); c.arc(m + x*Math.cos(rot) - y*Math.sin(rot), m + x*Math.sin(rot) + y*Math.cos(rot), 2.6, 0, TAU); c.fill(); }
        c.fillStyle = P.fg; spark(c, m, m, s*0.03); c.fill(); },
      // 20 breathing eye lens
      (c, s, t, P) => { const m = s/2; c.strokeStyle = P.fg; c.lineWidth = 0.8;
        for (let k = 0; k < 12; k++) { const f = k/11, breathe = 0.55 + 0.45*Math.sin(t*0.7 - f*2.2);
          c.globalAlpha = 0.25 + 0.6*(1 - f);
          c.beginPath(); c.ellipse(m, m, s*0.44*(0.15 + 0.85*f), s*0.44*(0.15 + 0.85*f)*breathe, 0, 0, TAU); c.stroke(); }
        c.globalAlpha = 1; c.fillStyle = P.fg; c.beginPath(); c.arc(m, m, 2.2, 0, TAU); c.fill(); }
    ];
    const box = host.stage;
    box.className = 's grid';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Motion Grid, twenty square tiles of moving line and dot drawings in chalk, ink and blueprint colours');
    const cvs = D.map(() => box.appendChild(document.createElement('canvas')));
    let key = null;
    const set = document.createElement('span');
    set.className = 'set';
    set.setAttribute('role', 'group');
    set.setAttribute('aria-label', 'Palette');
    [['Mixed', null], ['Chalk', 'chalk'], ['Ink', 'ink'], ['Blueprint', 'blue']].forEach(([t, k]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t;
      b.setAttribute('aria-pressed', String(k === key));
      b.addEventListener('click', () => {
        key = k;
        [...set.children].forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
        box.style.background = key ? PAL[key].page : '';
        host.still();
      });
      set.appendChild(b);
    });
    host.row.insertBefore(set, host.btn);
    return (T) => cvs.forEach((cv, i) => {
      const [c, s] = fit(cv), P = PAL[key || MIX[i]];
      c.fillStyle = P.bg; c.fillRect(0, 0, s, s);
      c.globalAlpha = 1; c.setLineDash([]);
      D[i](c, s, T * SPEED[i] + i * 13.7, P);
    });
  };

  // ---------------------------------------------------------- Hands
  const ART = `                                                                                   =+.
                                                                                 -##=
                                                                       =:       *%+=
                                                                      -*:     -++==
                                                                      *+:   :%*:--
                                                                     ++=:  %@#*%*.
                                                                    :%*#-.@@%@@#++-
                                                                    +#@@@@@@@+--=**=:
                                                                   .@@@@@@@@+::=+%%*+:
                                                                   #@@@@@@@*-:-++*@@@%+.
                                                                 .+%@@@@@@@*==-    :@@@=
                                                           .-+#@@@@@@@@@%#+++++++=++@@@%=::::. .:
                                                     .-+#%@@@@%%@@@@%#**+=:..:==-::-=+++++=++++#%-
                                                 .+#@@@@%#*+++=*%@@@%*++**#%%@%**##%%@@@%#***+=.
                                               :%@@#*+++++===--=*%@@%#%@@@@-.
                                              #@@#=--=++*++=--:-=*#%@@@@@#
                                            -@@@%*+==+#%@%%**+==++###**+%+
                                           *@@@%###%@@@@@@@@@@@@@%###*++*:                                                                                        .:::::.
                                         .@@@@@%#@@@@@@@@@@@@@@@@@@@@%#+=:                                                                                     .+%#+--::.
                                        +@@@@@%%%@@@@@@@:  :*@@@@@@@@@@@*+-:.                                                                                .*@%*+=-::....    .  .
                                       @@@@@%###%@@@@@%.          ..:+%@@@@###=                                                                             +@@@%#*=:: .---:....   ..:::.
                                     :@@@@%##*#%%%%%%#-                 :%@@@@@*:                                                                         .@@@@@%#+:   :**++-::....  ...::---:.
                                    +@@@@%#**####++*+=                    .#@@@@#:                                                                       -@@@@%#*=:.  .+%@@@@#=:...........::--=+=-:.
                                   #@@@@@#*##**+===+=:                       *@@@*                                                                      *@@#@@#+=-.  .*@%@@@@@@%*=-::::::.....:::::-=+==
                                  @@@@@%#***++----==-                          *@+                                                                    :@@%=#@@#+=:.:=%@@@@@@@@@@@@#*+==-:::..........:::
                                -@@@@@%#*+++=-::::--                                                                                                 #@%=:-@@@@*==+%@@@-  -#@@@@@@@%#*+=---:::.::...:...
                              .%@@@@@%#*++==-::::--                                                                                                :@@#=:.*@@@@%#%@@@@@=     .*@@@@@@@%*+==-----::......
                             +@@@@@@%**++==-:::--=.                                                                                               -@@#*-=*@@@#**@@@@@@%.         -*@@@@@@%*++====-:-::..
                           .@@@@@@@##**++=--::-=+.                                                                                               *@@%###%@@@@++#@@@@@@*              =%@@@@@%#*+===---::
                          #@@@@@@@#**+++==--:-=+-                                                                                              :@@@@@@@@@@@@%*#@@@@@@*                  :+@@@@@@%#*++++=
                        =@@@@@@@@#**+====---==+-                                                                                              #@@@@@@@@@@@@#--*@@@@@= :*@@=.                -@@@@@@@%#*+
                      :@@@@@@@@@%#*+===---==+*=                                                                                             :@@@@@@@@@@@@@*++%@@@@@@@@@@@@%-                   =@@@@@@@@
                    :%@@@@@@@@@@#*+====-==++*=                                                .=++=---:::..                                 *@@@@@=-@@@@@*+#%@@@@@@@@@@@=                         +@@@@@
                   #@@@@@@@@@@@@#*+=====++*#+                                              .=+++*++=----:::::.                              #@@@@: :@@@@@@+:  +@@+:.                                .*@@
                 -@@@@@@@@@@@@@%*+++==++**#+                                            :+#*+=+#@@@*=--:...::--::.                          %@@@@.  @@@@@@@@@@@@@%:                                    .
                #@@@@@@@@@@@@@%#*+++++***#+                                           .%@@%%@@@@@@@#%%#+-:::::-====++=:                     *@@@%   :#@@@@@@@@@@+
              .@@@@@@@@@@@@@@@#*******+#%=                                          :#@@@@@@@@%%%**+*%@#+==--:-===+**##*+=-.                *@@@#       .=#@@%=
             :@@@@@@@@@@@@@@@%###*****%%-                                          -@@@@@@@@*+++***=--++==++======+#####*#%%%#*=.           =@@@+
            *@@@@@@@@@@@@@@@@%%%##**#%%:                                           .+@@@@@#+=+++==-:----=***#*+===*%%%**+**#%@@%%**+=-.     :@@@.
          =@@@@@@@@@@@@@@@@@@@%%%#%@@*.                                          =%@@@%@@@%*++*+==---=+##%@@%*+==*###**+====*###%###*#%%#+=-::.
       .=@@@@@@@@@@@@@@@@@@@@@%%%%@@=                                         :#@@@###%@@@@@%#**++=-+%@%@@%*+=+*@@@@##*+=---=+*###*++===+*#%%**+=-::.
    :+@@@@@@@@@@@@@@@@@@%%%@@%%%@@#:                                        =@@@%%##@@@@@@@@@#++*#%@@@@@@#+=+#@@@@@@@@@%+=+=++++*#*=-:::::-=====--------:..
+%@@@@@@@@@@@@@@@@@@@@@%%%#%##%@@*                                        *@@@@@@@@@@@%#*%@@@@@@@@%%@@#*+=+#@@@%++*@@@@@@%#***##*+=-::....  ...::::::::-::--:-.
@@@@@@@@@@@@@@@@@@@@@@@%%#%%%@@@-                                        @@@@@@@@@@@#*#@@@@%*#@@@@@@*+**%@@@@+       .=%@@@@@@@%*+=---:...     .......::..:::::--:.
*******######%%@@@@@@@@%%%%@@@#.                                        .@@@@@@%#%@@@@@#***#%@@%*++#@@@@@+:              .=#@@@@@@%#**=---:..     .. ........:::::::::.
++++++++*#**###%@@@@@@@@%@@@@-                                           %@@##@@@@@%*+#%@@@@*==#%@%#=:                        :*@@@@@@@%#*+=--:......... ..  .........:-::.
====+++*******##%%@@@@@@@@@=                                             @@@@@@@*#@@@@@@#*#@@%+-.                                 -*@@@@@@@@%#+-:::-:::.....      ... ..:::--::.
+++++++********#%@@@@@@@+:                                                . :@@@%#+-@@@@%+-.                                          :+%@@@@@@@%**+==---:::..          ......:::::.......
+++++**+***#%%%@@@@@%-.                                                                                                                   .=#@@@@@@@@%**+===--:...         ..........:::..:---:.
+++++*+*###%@@@@@@=                                                                                                 .                          .-+%@@@@@@@@%%#*==--::.........::::..::::::--======-:.
=====++*#%@@@@@+.                                                                                                  :                                 .-+%@@@@@@@@@%#*==--::::----::::::::::--===+=====-:
++++**#%@@@@#:                                                                                                    .=:=      --.                            .-#@@@@@@@@@@%#+**++==--:::::::--========++++
###%%@@@@*:                                                                                                       =..:      %+:.                                .-*@@@@@@@@@@@@%#*===--:::--======++++**
%@@@@@*-                                                                                               .....     == :       +#-=                                     .:+@@@@@@@@@@@%#*==--===++++++*****
@@#=                                                                                         ...:-=*#%%##*#%@@@@@@=+#:     .%= =                                         :=%@@@@@@@@@@@#******+*******#*
.                                                                                     .:...  .+###%#+=+====+*@@@@- :+#*##**@= :+.                                            .-*@@@@@@@@@@@@@%%%%###%%%#
                                                                                .::..      .=*=-:-=--:::..:-**+*=  -@@@@@@@* .*%@@:                                               .-+@@@@@@@@@@@@@@@@@@%
                                                                        ..::----:.       .... .:=*#*+=-:.. .-:.:. :+#@@@@%*++%@@@@                                                     :+@@@@@@@@@@@@@@@
--::::.                                                     ...::-------::::..         .....::+%@@@@@@@@@%*++=-::--:.*#==+@@@@#+:                                                         .-*@@@@@@@@@@@
.............                                 .::::::::::--::::.:... ...         . ...:-=**#%@@@@@@@@@@@@@@@@@@@#+=::=#@@@@#            .-:.                                                  :+@@@@@@@@
....             ...:...            :-----======--::::.::..                   .:::--+#@@@@@%######%@@@@@@@@@@@@@@@#++@@@%=+*+-.       -#%%##-                                                     :*@@@@
:::....             ...:::-====+++=+=-::::-:::::....:....               ..::-==+*%@@@@@*:             .:-+#@@@@@@@@@@@@*=-=--=+*+=++*##%@@*.                                                         .*@
:::::::::......            ...::.................. ...             ..::-=++#%@@@@@@*:                         -*@@@@@@@@@@###***===+#@@@+                                                       ..:....:
::::::::::....... ......:........ ....         ...             .::-=+*#@@@@@@@%=.                                   .:-=#@@@@@@@@@@@@@-                                                   :==+*+=-:.  ..
====----::::...:.....::.:::::........        . ...........:-==+**#@@@@@@@@+.                                                .=*@@@@@%%#*+-.                                             -#%*#*=-::......
****+=====----:::::::::::----::.....      .....::::---=+*#%@@@@@@@@@@*-                                                             :+@@@#+=.                                         :%%**#*==-:..  ...
@%%%######***++=======+++**+--:::...::.:::::--==++*#@@@@@@@@@@@%+-                                                                      :+#*.                                        *@#+***##=:..     .
@@@@@@@@@@@@@@@@@@@@@@@@@@@@%*+=======++**#%%@@@@@@@@@@@@#=.                                                                                                                       .%@%#*#@@%=:.   .....
@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@*=:                                                                                                                             .@@@#%@@@*=:.     ..::
+=-:::::::---=+***#%@@@@@@@@@@@@@@@@@@@@@@@%+-.                                                                                                                                  :@@@@@@@%*=-.    ...:--
                              :-=-:.                                                                                                                                            -@@@@@@@#+=-.     .::-=*
                                                                                                                                                                               =@@@@@@#*+=-.     .::-=#@
                                                                                                                                                                              =@@@@@@%*+=-.. ...::-=*@@@
                                                                                                                                                                             -@@@@@%#++=-....::-==+#@@=:
                                                                                                        --:==                                                               :@@@@@#*+=-:.....-=+**#*:
                                                                                                      +@+.-#                                                               -@@@@%*+==--...:--=***#-
                                                                                                     @@*-**                                                               -@@@@@#*=-:::..::-+++*%:
                                                                                           .        @@+:=#        ..                                                     -@@@@@@*+--....:-==*#%%:
                                                                                        .. :#*:    +@*. *:     .*+:                                                     .@@@@@@#*=:...::-=+**%*.
                                                                                         -+++=--   @*  :=     *@+::.                                                    @@@@@@#+=:...:-=+**#%-
                                                                                           =@+:..-@*   :    :@@=::                                                     #@@@@@%*=-:..:-++**#@:
                                                                                             @#--@@-       #@*-:-.                                                   .+@@@@@%*=-::-:-=*+*@%.
                                                                                            .@@#=@@=  .  -@%=:..                                                     -@@@@@@*+-::::--=+#@+
                                                                                            -@@=-@@#  = @@*-:=-    .:...                                            .@@@@@@#=:::::--=+%@:
                                                                                     :.     -@@%**#+.-%@@@+==:   :*+-:.                                             @@@@@@*=:...:--=+@#
                                                                                     ==.::  +@@@@@%#*%@@@*=+- :#@#++=.                                             %@@@@@*=:   .::-#@=
                                                                                      -#=--.-@@@@@@@@@#: .=**@@%%%%:                                              +@@@@@%=:    .:=%@-
                                                                                       @@%+*@@@@@@@@@@#=:+@@%*%@@=                                               :@@@@@@#-.   .:+@%
                                                                                       %@@@@@#%@@@@@@@@%==**#@%:                                                 @@@@@@%+-.:..-*@%
                                                                                       @@@@@%..*@@@@@@@*-:+@#.                                                 .@@@@@@%*=:  :-*@*
                                                                                       @@@@%:  -%@@@@@@+*%@=                                                   @@@@@@%*=:..:-+@+
                                                                                      .@@@@+-: .*@@@@@=-+#*.                                                  *@@@@@%*=:...-+@*
                                                                                       :@@@@%+--%@@@@#---=+:                                                 -@@@@@@#=:. .=*@#
                                                                                        =@@@@@*@@@@@*=-:::*-                                                .@@@@@@%*=: .-*@*
                                                                                         =@@@@@@@@@@#+=--+#*                                                #@@@@@@@+:...+%*
                                                                                           @@@@@@@@@@*-:::==                                               =@@@%@@@%-:..-%*
                                                                                            :@@@@#=-:.   .=+                                              =@@@%#@@%+-:. *%
                                                                                            .==.         .=-                                             -@@@@*#%%=:--. @-
                                                                                         .:.            .-+                                             =@@@@#*+*+:.:.  %-
                                                                                      :-:             -#@@=                                           .%@@@@+**++-.     -%
                                                                                   :=-.           .+@@@@+                                            :@@@@@#@@#=-::.     %
                                                                                .-=:.            =%@@@%.                                            -@@@@@@@@#+-:::.    :%
                                                                             .---..            .=#@@@.                                            .%@@@@@#@@%+-+=..    :#
                                                                           :=-:..             -*%@@-                                             +@@@@@@##@@+=#=..    -%.
                                                                        .--.           .  ..:=#@@+                                            .*@@@@@@@@##@++@+     =*=
                                                                      -=:.              .-=+*@@@.                                          .+@@@@@@@@@%#***#@+    =@=
                                                                    -*=:               .:=*#@@=                                         :-%@@@%#@@%***+--#@@*:. :*+.
                                                                  -*+=-:.           .:-=*@@@@.                                     ..-+*@@@@@@@@*-. :*@@@@@#=-=-#:
                                                                =*++=-::..          -+#%@@@#                                    =@@@@#*%@@@@@@#+=+*%@@@@%=...:+*
                                                              =#*++==:..         .:=#@@@@@:                                  .+%@@@@@@%@@%#%@@@@@%#+:  :-.:=*#=
                                                            +%#*+=-:.          :-=*@@@@@=                                   @@@*%@@@@@%@@@@@@%=.          ..
                                                          .@@%*==-:           :=*%@@@@#                                     -+==@@@@@@@%*=-.
                                                         +@@*=---:          .-+#@@@@@#                                           ...
                                                        @@@+-..::.        .:=*@@@@@@+
                                                      .@@@@%+=::         :=*%@@@@@@*
                                                      @@@@@@@#+-..    .:=*%@@@@@@@*
                                                     .@@@@@@@@%*==-::-+#%@@@@@@@@#
                                                     .@@@@@@@@%%*#+=+*%@@@@@@@@@%
                                                     .@@@@@@@@@%%@#*%@@@@@@@@@@@.
                                                      @@@@@@@@@@@@%#@@@@@@@@@@@.
                                                      @@@@@@@%%@@@@%@@@@@@@@@@.
                                                      @@@@@@@%##%#%%##%%%%%@@+
                                                      @@@@@@@%##%%%****#####%=
                                                      @@@@@@@%%####*++++**###-
                                                      %@@@@@@@%####*++++*##*#=
                                                      @@@@@@@@@####**+++++**#+
                                                      #@@@@@@@@%###*++==++*#*+
                                                      %@@@@@@@@%%%##*+===+*###-
                                                      #@@@@@@@@@@@%##*+=++*#*#-
                                                      *@@@@@@@@@@%@##*+===***#*
                                                      -@@@@@@@@@@@%%#+=-==+**##
                                                      .@@@@@@@@@@@%#*+====+*###.
                                                       @@@@@@@@@@@%%**+===**%#%-
                                                       @@@@@@@@@@@@%##*++=+#%%#+
                                                       @@@@@@@@@@@@@%##*+++*##**.
                                                       @@@@@@@@@@@@@@%#*++**##**-
                                                       *@@@@@@@@@@@@@@%*++++*++*=
                                                       :@@@@@@@@@@@@@@%#*+=+*+=+*.
                                                        @@@@@@@@@@@@@@%*+=-==-=+*-
                                                        %@@@@@@@@@@@@@%*=:.::-=+*+
                                                        -@@@@@@@@@@@@@%*-:..:-=+**:
                                                         @@@@@@@@@@@@@%*=. .:-=**#+
                                                         *@@@@@@@@@@@@%+-.  .:-+*##:
                                                          @@@@@@@@@@@@#+-.  .:-=++*=
                                                          +@@@@@@@@@@@%*=.  .:-=++++.
                                                           @@@@@@@@@@@%#+-...:-+++++=
                                                           #@@@@@@@@@@@#+-:.:-==+++==-
                                                           %@@@@@@@@@@@%*=-::--===++==.
                                                           @@@@@@@@@@@@@#+-::---====---
                                                          .@@@@@@@@@@@@%#+-:::--=-=---=-
                                                          +@@@@@@@@@@@@@#+-::::---=---=*:
                                                          @@@@@@@@@@@@@@#+-:...::-----=*+
                                                         -@@@@@@@@@@@@@%#+-:.....:::::-++
                                                         @@@@@@@@@@@@@@@#+-::..:::::-:-+*:`;
  const ANCHORS = [
    { x: 0.34, y: 0.09 }, { x: 0.42, y: 0.12 }, { x: 0.30, y: 0.11 },
    { x: 0.77, y: 0.27 }, { x: 0.82, y: 0.25 },
    { x: 0.38, y: 0.35 }, { x: 0.35, y: 0.37 },
    { x: 0.59, y: 0.41 }, { x: 0.64, y: 0.43 }, { x: 0.60, y: 0.39 },
    { x: 0.45, y: 0.54 }, { x: 0.49, y: 0.53 }, { x: 0.53, y: 0.55 }, { x: 0.42, y: 0.57 },
    { x: 0.62, y: 0.73 }, { x: 0.60, y: 0.75 }
  ];
  const POOL = ["NCS","design","collaboration","community","creatives","create","imagine","craft","sketch","pixel","designer","studio","process","archive","curious","tactile","expressive","layered","intuitive","collab","music","coding","playing","loved","together","make","build","dream","form","motion","story","system","nuanced","atmospheric","minimal","conceptual","poetic","structured","symbolic","sensory","refined","subtle","editorial","archival","lucid","unspoken","ritualistic","emotion-led","innovation","ethereal","connection","kinetic","resonance","gesture","fluid","organic","synergy","emergent","luminous","weave","threshold","gestural","collective","dialogue","texture","cadence","liminal"];
  const hands = (host) => {
    const box = host.stage;
    box.className = 's hands';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Hands, five reaching arms drawn in pink ASCII characters with blue words appearing on threads from the fingertips');
    box.innerHTML = '<div class="st"><pre aria-hidden="true"></pre><canvas></canvas></div>';
    const st = box.firstChild, pre = st.firstChild, cv = st.lastChild;
    pre.textContent = ART;
    const lay = () => {
      const w0 = pre.offsetWidth, h0 = pre.offsetHeight;
      if (!w0) return;
      const w = Math.min(box.clientWidth * .92, 640), k = w / w0;
      st.style.width = w + 'px'; st.style.height = h0 * k + 'px';
      pre.style.transform = `scale(${k})`;
    };
    new ResizeObserver(lay).observe(box);
    new ResizeObserver(lay).observe(pre);          // Space Mono landing late changes the width
    lay();
    // her timings, kept on the piece's own clock so a pause holds every word
    const rnd = Math.random, size = 12, blue = '#3aa0ff';
    const slots = Array.from({ length: 20 }, (_, i) => ({ o: 0, vis: false, label: '', at: .12 + i * .09 + rnd() * .16 }));
    let links = [], webAt = .48, last = 0;
    const spawn = (s, T) => {
      const a = ANCHORS[Math.floor(rnd() * ANCHORS.length)], ang = rnd() * Math.PI * 2, d = .05 + rnd() * .11;
      const used = new Set(slots.map((x) => x.label)), free = POOL.filter((w) => !used.has(w));
      s.label = free[Math.floor(rnd() * free.length)];
      s.ax = a.x; s.ay = a.y;
      s.fx = Math.min(.97, Math.max(.03, a.x + Math.cos(ang) * d * 1.15));
      s.fy = Math.min(.985, Math.max(.015, a.y + Math.sin(ang) * d));
      s.vis = true; s.at = T + .9 + rnd() * 1.7;
    };
    const W0 = () => st.clientWidth;
    const gap = (s) => Math.min(72, s.label.length * size * .3 + 12);
    return (T) => {
      const dt = Math.min(.1, Math.max(0, T - last)); last = T;
      const live = W0() < 420 ? 10 : 20;            // a phone holds half as many words
      for (const [i, s] of slots.entries()) {
        if (T >= s.at && (s.vis || i < live)) { if (s.vis) { s.vis = false; s.at = T + .28 + rnd() * .42; } else spawn(s, T); }
        s.o = host.held ? +s.vis : Math.min(1, Math.max(0, s.o + (s.vis ? dt : -dt) / .26));
      }
      if (T >= webAt) {
        webAt = T + .48;
        const v = slots.filter((s) => s.vis).sort(() => rnd() - .5);
        links = v.slice(1, 1 + Math.min(5, Math.floor(v.length / 3))).map((s, i) => [v[i], s]);
      }
      const [c, W, H] = fit(cv);
      c.clearRect(0, 0, W, H);
      c.strokeStyle = c.fillStyle = blue;
      c.font = `400 ${size}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const s of slots) {
        if (!s.o || !s.label) continue;
        // a word near the edge moves in rather than being cut
        const half = c.measureText(s.label).width / 2;
        const x = Math.min(W - half, Math.max(half, s.fx * W)), y = s.fy * H, ax = s.ax * W, ay = s.ay * H;
        const dx = x - ax, dy = y - ay, L = Math.hypot(dx, dy) || 1, g = Math.max(0, Math.min(gap(s), L - 2));
        const ex = x - dx / L * g, ey = y - dy / L * g;
        c.globalAlpha = .42 * s.o; c.lineWidth = .7;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
        c.globalAlpha = .75 * s.o;
        c.beginPath(); c.arc(ex, ey, 1.5, 0, 7); c.fill();
        c.globalAlpha = .95 * s.o; c.fillText(s.label, x, y);
        s.x = x; s.y = y;
      }
      c.lineWidth = .6;
      for (const [a, b] of links) {
        if (!a.vis || !b.vis) continue;
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
        const ga = Math.min(gap(a), L * .45), gb = Math.min(gap(b), L * .45);
        if (L <= ga + gb + 6) continue;
        c.globalAlpha = .18 * Math.min(a.o, b.o);
        c.beginPath(); c.moveTo(a.x + dx / L * ga, a.y + dy / L * ga); c.lineTo(b.x - dx / L * gb, b.y - dy / L * gb); c.stroke();
      }
      c.globalAlpha = 1;
    };
  };

  // ---------------------------------------------------------- Letter Field
  const letters = (host) => {
    const box = host.stage;
    box.className = 's letters';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Letter Field, drifting clusters of the letters N, C and S over a grainy green and sand gradient');
    const cv = box.appendChild(document.createElement('canvas'));
    const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
    const lerp = (a, b, t) => a + (b - a) * t, fade = (t) => t * t * (3 - 2 * t);
    const noise = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
      const face = (k) => lerp(lerp(hash(X, Y, k), hash(X + 1, Y, k), u), lerp(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
      return lerp(face(Z), face(Z + 1), w);
    };
    const WORD = 'NCS', FG = '#20331a';
    const BLOBS = [
      { c: '74,104,56', a: .55, rf: .75, sx: .30, sy: .28, seed: 1.3 },    // mid green
      { c: '44,74,40', a: .55, rf: .60, sx: .62, sy: .55, seed: 7.1 },     // deep green
      { c: '150,176,108', a: .50, rf: .85, sx: .20, sy: .72, seed: 3.7 },  // soft green
      { c: '214,190,132', a: .48, rf: .80, sx: .80, sy: .22, seed: 5.2 },  // warm sand
      { c: '190,160,108', a: .38, rf: .65, sx: .78, sy: .82, seed: 9.4 },  // tan
      { c: '223,231,200', a: .55, rf: .70, sx: .45, sy: .50, seed: 11.8 }  // pale wash
    ];
    const G = 180, tile = document.createElement('canvas');
    tile.width = tile.height = G;
    const tc = tile.getContext('2d'), px = tc.createImageData(G, G);
    for (let i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = 90 + Math.random() * 110; px.data[i + 3] = 255; }
    tc.putImageData(px, 0, 0);
    const m = { x: 0, y: 0, on: false };
    const move = (e) => { const r = cv.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; m.on = true; host.still(); };
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerdown', move);
    const off = () => { m.on = false; host.still(); };
    cv.addEventListener('pointerleave', off);
    cv.addEventListener('pointercancel', off);
    return (T) => {
      const t = T * .18, [c, w, h] = fit(cv), big = Math.max(w, h);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#e7ead0'; c.fillRect(0, 0, w, h);
      for (const b of BLOBS) {
        const x = (b.sx + (noise(b.seed, 0, t * .6) - .5) * .5) * w, y = (b.sy + (noise(0, b.seed, t * .6) - .5) * .5) * h;
        const g = c.createRadialGradient(x, y, 0, x, y, b.rf * big * (.85 + .15 * Math.sin(t * 4 + b.seed)));
        g.addColorStop(0, `rgba(${b.c},${b.a})`); g.addColorStop(1, `rgba(${b.c},0)`);
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      c.save();
      c.globalCompositeOperation = 'overlay'; c.globalAlpha = .5;
      c.translate(-Math.random() * G, -Math.random() * G);
      c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(0, 0, w + G, h + G);
      c.restore();
      const cell = w < 500 ? 22 : Math.max(30, Math.round(Math.min(w, h) / 26));
      const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
      const ox = (w - cols * cell) / 2 + cell / 2, oy = (h - rows * cell) / 2 + cell / 2, R = cell * 4.2;
      c.fillStyle = FG; c.font = `700 ${Math.round(cell * .62)}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const x = ox + k * cell, y = oy + r * cell;
        const n = noise(k * .17, r * .17, t) + .12 * Math.sin(t * 6 + k * .2 + r * .13);
        let thr = .52;
        if (m.on) { const d = Math.hypot(x - m.x, y - m.y); if (d < R) thr -= (1 - d / R) * .42; }
        if (n > thr) c.fillText(WORD[(k + r) % 3], x, y);
      }
      if (m.on) { c.beginPath(); c.arc(m.x, m.y, cell * .13, 0, 7); c.fillStyle = '#f4f4ec'; c.fill(); }
    };
  };

  const KIND = {
    grid: { make: grid, name: 'Motion Grid', meta: 'Canvas, 2026', at: 4 },
    hands: { make: hands, name: 'Hands', meta: 'ASCII and canvas, 2026', at: 3 },
    letters: { make: letters, name: 'Letter Field', meta: 'Canvas, 2026', at: 6,
      tip: '<span class="hov">Move over it to gather the letters.</span><span class="tap">Touch it to gather the letters.</span>' }
  };

  class Study extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) this.build();
      this.io.observe(this);
      document.addEventListener('visibilitychange', this.go);
    }
    disconnectedCallback() {
      this.io.disconnect(); this.seen = false;
      cancelAnimationFrame(this.raf); this.raf = 0;
      document.removeEventListener('visibilitychange', this.go);
    }
    build() {
      const k = KIND[this.getAttribute('kind')];
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${CSS}</style><div></div><div class="row"><b>${k.name}</b><span>${k.meta}</span>${k.tip || ''}<button type="button" class="pp"></button></div>`;
      this.stage = root.querySelector('div');
      this.row = root.querySelector('.row');
      this.btn = root.querySelector('.pp');
      this.held = STILL; this.T = 0; this.raf = 0; this.seen = false;
      this.go = this.go.bind(this);
      this.draw = k.make(this);
      const label = () => { this.btn.textContent = this.held ? 'Play' : 'Pause'; };
      label();
      this.btn.addEventListener('click', () => { this.held = !this.held; label(); this.go(); });
      // a held piece opens on a composed frame, not on its empty first one
      if (this.held) for (let t = 0; t <= k.at; t += .05) { this.T = t; if (k.make === hands) this.draw(t); }
      this.io = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; this.still(); this.go(); });
      new ResizeObserver(() => this.still()).observe(this.stage);
      document.fonts.load(`400 12px "Space Mono"`).then(() => this.still(), () => {});
      document.fonts.load(`700 12px "Space Mono"`).then(() => this.still(), () => {});
    }
    // redraw the frame we are holding, for a resize or a change made while paused
    still() { if (!this.raf && this.draw && this.stage.clientWidth) this.draw(this.T); }
    go() {
      if (this.raf || this.held || !this.seen || document.hidden) return;
      let last = performance.now();
      const step = (now) => {
        if (this.held || !this.seen || document.hidden) { this.raf = 0; return; }
        this.T += Math.min(.1, Math.max(0, now - last) / 1000); last = now;
        this.draw(this.T);
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    }
  }
  customElements.define('pf-study', Study);
})();
