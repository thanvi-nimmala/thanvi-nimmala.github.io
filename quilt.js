// Quilt: her net-art piece, eighteen patches made only of CSS gradients.
//
// At rest this is the original stylesheet, patch for patch, short ones included.
// Under a pointer a patch leans: a radial or conic one moves its centre to the
// pointer, a linear one turns. Clicking swaps the patch for the next pattern in
// the quilt's own set, so nothing appears here that she did not draw.
(() => {
  'use strict';
  if (customElements.get('pf-quilt')) return;   // the runtime executes helmet scripts twice
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = '#541010', Y = '#ffffda', N = '#212230', D = '#280404';

  // x, y in percent and a in degrees are where each pattern rests
  const lin = (c, size) => ({ x: 50, y: 50, a: 180, size, lin: true, css: (x, y, a) => `linear-gradient(${a}deg,${c})` });
  const rad = (c, x = 50, y = 50, shape = '') => ({ x, y, a: 0, css: (x, y) => `radial-gradient(${shape} at ${x}% ${y}%,${c})` });
  const con = (c, a = 0) => ({ x: 50, y: 50, a, css: (x, y, a) => `conic-gradient(from ${a}deg at ${x}% ${y}%,${c})` });
  const SET = [
    lin([Y, R]),                                  // 0
    lin([R, Y], 'height:40%'),                    // 1
    rad([Y, R, N]),                               // 2
    rad([R, Y]),                                  // 3
    rad([N, Y, N]),                               // 4
    rad([Y, R, Y], 20, 90, 'farthest-side'),      // 5
    con([R, Y, N]),                               // 6
    lin([R, Y], 'width:40%'),                     // 7
    con([R, Y, N], 270),                          // 8
    rad([Y, R, Y], 20, 30, 'farthest-side'),      // 9
    rad([Y, R, D], 40, 30, 'closest-side'),       // 10
    rad([N, Y, R]),                               // 11
    lin([R, Y])                                   // 12
  ];
  const LAYOUT = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 2, 1, 2, 5, 10, 11, 3, 12];
  const COLS = 6;

  const CSS = `
    :host{display:block}
    .q{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,1fr);width:100%;aspect-ratio:16/10;
      background-image:linear-gradient(rgb(84,16,16),rgb(255,255,218))}
    button{appearance:none;position:relative;display:block;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:0;
      background:none;cursor:pointer;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    button:focus{outline:none}
    .q button:focus-visible::after{content:'';position:absolute;inset:0;z-index:1;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 5px #1a1815}
    i{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
    .row{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 14px;margin-top:22px;
      font:400 13px/1.5 'IBM Plex Sans',sans-serif;color:rgba(0,0,0,.62)}
    b{font-weight:500;color:#1a1815}
    .row .undo{overflow:visible;font:inherit;color:#456525;text-decoration:underline;text-underline-offset:3px;padding:4px 0}
    .row .undo[hidden]{display:none}
    .row .undo:focus-visible{outline:2px solid #456525;outline-offset:3px}
    .tap{display:none}
    @media (hover:none){.tap{display:inline}.hov{display:none}}`;

  class Quilt extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${CSS}</style><div class="q" role="group" aria-label="Quilt, eighteen patches of CSS gradients in oxblood, cream and ink. Arrow keys move between patches, Enter swaps one."></div>
        <div class="row"><b>Quilt</b><span>CSS gradients, 2025</span><span class="hov">Hover to bend a patch, click to swap it.</span><span class="tap">Tap a patch to swap it.</span><button class="undo" type="button" hidden>Put it back</button></div>`;
      const grid = root.querySelector('.q');
      this.undo = root.querySelector('.undo');
      this.cells = LAYOUT.map((k, n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.tabIndex = n ? -1 : 0;
        b.setAttribute('aria-label', `Patch ${n + 1} of ${LAYOUT.length}`);
        const c = { b, n, k: -1, live: false };
        grid.appendChild(b);
        this.set(c, k, false);
        b.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || STILL) return;
          const r = b.getBoundingClientRect(), p = SET[c.k];
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          if (p.lin) c.to = { x: 50, y: 50, a: p.a + (x - .5) * 150 };
          else c.to = { x: x * 100, y: y * 100, a: p.a };
          this.run(c);
        });
        b.addEventListener('pointerleave', () => { c.to = this.rest(c); this.run(c); });
        b.addEventListener('click', () => {
          this.set(c, (c.k + 1) % SET.length, !STILL);
          this.undo.hidden = this.cells.every((d) => d.k === LAYOUT[d.n]);
        });
        b.addEventListener('focus', () => this.cells.forEach((d) => { d.b.tabIndex = d === c ? 0 : -1; }));
        return c;
      });
      grid.addEventListener('keydown', (e) => {
        const n = this.cells.findIndex((c) => c.b === root.activeElement);
        const col = n % COLS;
        const to = { ArrowRight: col < COLS - 1 && n + 1, ArrowLeft: col > 0 && n - 1, ArrowDown: n + COLS, ArrowUp: n - COLS }[e.key];
        if (to === undefined || n < 0) return;
        e.preventDefault();
        if (to !== false && this.cells[to]) this.cells[to].b.focus();
      });
      this.undo.addEventListener('click', () => {
        this.cells.forEach((c) => { if (c.k !== LAYOUT[c.n]) this.set(c, LAYOUT[c.n], !STILL); });
        this.undo.hidden = true;
        this.cells.find((c) => c.b.tabIndex === 0).b.focus({ preventScroll: true });
      });
    }

    rest(c) { const p = SET[c.k]; return { x: p.x, y: p.y, a: p.a }; }

    // lay pattern k on the patch, faded over whatever is there
    set(c, k, fade) {
      c.k = k;
      c.at = this.rest(c); c.to = this.rest(c);
      const old = [...c.b.children], i = document.createElement('i');
      if (SET[k].size) i.style.cssText = SET[k].size;
      c.i = i;
      this.paint(c);
      c.b.appendChild(i);
      if (!fade) { old.forEach((o) => o.remove()); return; }
      const t = { duration: 320, easing: 'ease-out', fill: 'both' };
      i.animate({ opacity: [0, 1] }, t);
      old.forEach((o) => { o.animate({ opacity: [getComputedStyle(o).opacity, 0] }, t).onfinish = () => o.remove(); });
    }

    paint(c) {
      const f = (v) => Math.round(v * 100) / 100;
      c.i.style.backgroundImage = SET[c.k].css(f(c.at.x), f(c.at.y), f(c.at.a));
    }

    run(c) {
      if (c.live) return;
      c.live = true;
      let last = performance.now();
      const step = (now) => {
        const k = 1 - Math.exp(-(now - last) / 90);
        last = now;
        let far = 0;
        for (const v of ['x', 'y', 'a']) {
          const d = c.to[v] - c.at[v];
          c.at[v] += d * k;
          far = Math.max(far, Math.abs(d));
        }
        if (far < .1) c.at = { ...c.to };
        this.paint(c);
        if (far < .1 || !this.isConnected) c.live = false; else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }
  customElements.define('pf-quilt', Quilt);
})();
