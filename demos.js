// Live demonstrations for the case studies.
//
//   <pf-demo kind="capture"></pf-demo>
//
// Each one plays itself: a drawn cursor works the product through its states on
// a loop, only while it is on screen. Press anything and the cursor lets go and
// it is yours; leave it alone for a while and it picks the loop back up.
//
// These are custom elements with a shadow root on purpose. The page around them
// is React and resyncs class and style on every tick of the clock, but it never
// looks inside a shadow root, so a demo can hold its state on its own elements.
(() => {
  'use strict';
  if (customElements.get('pf-demo')) return;   // the runtime executes helmet scripts twice

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IDLE = 12000;
  const A = './demos/', V = '?v=1';
  const KINDS = {};

  const FONTS = {
    rebound: 'Figtree:wght@400;500;600',
    finder: 'Atkinson+Hyperlegible:wght@400;700&family=Big+Shoulders+Display:wght@800',
    postmark: 'Playfair+Display:wght@600;700',
    network: 'VT323&family=IBM+Plex+Mono:ital,wght@0,400;1,400',
    shelf: 'Hanken+Grotesk:wght@400;500;600',
  };
  const loadFont = (kind) => {
    if (!FONTS[kind] || document.getElementById('pf-font-' + kind)) return;
    const l = document.createElement('link');
    l.id = 'pf-font-' + kind; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + FONTS[kind] + '&display=swap';
    document.head.appendChild(l);
  };

  const BASE = `
    :host{display:block}
    *{box-sizing:border-box;margin:0}
    button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left;letter-spacing:inherit}
    button:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid #1a1815;outline-offset:3px}
    .stage{position:relative;overflow:hidden;user-select:none;-webkit-user-select:none}
    .foot{display:flex;justify-content:space-between;gap:16px;align-items:center;margin-top:8px;min-height:38px;
      font:400 13px/1.4 'IBM Plex Sans',sans-serif;color:rgba(0,0,0,.62)}
    .foot button{flex:none;padding:7px 0;color:#1a1815;text-decoration:underline;text-decoration-color:rgba(0,0,0,.3);text-underline-offset:4px}
    .foot button:hover{text-decoration-color:currentColor}
    .cur{position:absolute;left:0;top:0;width:20px;height:24px;z-index:90;pointer-events:none;opacity:0;transition:opacity .25s}
    .cur svg{display:block;transform-origin:3px 3px;transition:transform .14s}
    .cur.on{opacity:1}.cur.dn svg{transform:scale(.8)}
    img{display:block;-webkit-user-drag:none}
    @media (prefers-reduced-motion:reduce){*{transition-duration:.01ms!important;animation-duration:.01ms!important}}
  `;
  const CURSOR = '<svg viewBox="0 0 20 24" width="20" height="24"><path d="M3 2v16l4.2-3.8 2.7 6.3 3-1.3-2.7-6.1 5.8-.4z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  class PfDemo extends HTMLElement {
    connectedCallback() {
      if (!this.d) this.build();
      this.io = new IntersectionObserver((es) => {
        const e = es[es.length - 1];
        this.vis = e.isIntersecting && (e.intersectionRatio >= .35 || e.intersectionRect.height > innerHeight * .55);
        this.vis ? (this.auto && !this.live && this.play()) : this.halt();
      }, { threshold: [0, .1, .2, .3, .35, .5, .7] });
      this.io.observe(this.stage);
      const measure = () => {
        const w = this.stage.clientWidth;
        if (!w || w === this.w) return;
        const first = !this.w; this.w = w;
        this.d.size && this.d.size(w);
        if (!first && this.live) this.play();
      };
      measure();
      this.ro = new ResizeObserver(() => requestAnimationFrame(measure));
      this.ro.observe(this.stage);
    }
    disconnectedCallback() { this.halt(); clearTimeout(this.idle); this.io.disconnect(); this.ro.disconnect(); }

    build() {
      const kind = this.getAttribute('kind');
      loadFont(kind);
      const def = KINDS[kind];
      this.run = 0; this.auto = !REDUCED; this.live = false; this.vis = false;
      const r = this.attachShadow({ mode: 'open' });
      r.innerHTML = '<style>' + BASE + def.css + '</style><div class="box"><div class="stage" role="group" aria-label="' +
        def.label + '">' + def.html + '<div class="cur" aria-hidden="true">' + CURSOR + '</div></div>' + (def.after || '') +
        '</div><div class="foot"><span class="say"></span><button type="button" class="pp"></button></div>';
      this.stage = r.querySelector('.stage'); this.box = r.querySelector('.box');
      this.cur = r.querySelector('.cur'); this.sayEl = r.querySelector('.say'); this.pp = r.querySelector('.pp');
      this.hint = def.hint; this.w = 0;
      this.d = def.make(this);
      this.label();
      this.say(this.hint);
      this.pp.addEventListener('click', () => {
        clearTimeout(this.idle);
        if (this.live) { this.auto = false; this.halt(); this.d.release && this.d.release(); this.say(this.hint); }
        else { this.auto = true; this.play(); }
        this.label();
      });
      // The first real press takes the demo over. Capture phase, so the demo has
      // let go before the control underneath hears about it.
      const take = (e) => { if (e.isTrusted) this.take(); };
      for (const t of ['pointerdown', 'click', 'keydown', 'input'])
        this.box.addEventListener(t, (e) => { if (t !== 'keydown' || e.key !== 'Tab') take(e); }, true);
      this.box.addEventListener('pointerenter', () => { this.over = true; });
      this.box.addEventListener('pointerleave', () => { this.over = false; });
    }
    label() { this.pp.textContent = this.live ? 'Pause' : 'Play demo'; }
    say(t) { this.sayEl.textContent = t; }

    play() {
      this.live = true; this.run++;
      this.d.release && this.d.release();
      this.d.reset();
      this.label();
      const id = this.run;
      const loop = async () => { while (this.run === id) { await this.d.script(); await this.wait(1200); this.d.reset(); } };
      loop();
    }
    halt() { if (this.live) { this.live = false; this.run++; } this.cur.classList.remove('on', 'dn'); this.label(); }
    take() {
      if (this.live) { this.halt(); this.d.release && this.d.release(true); this.say(this.hint); }
      if (!this.auto) return;                       // paused by hand: stay paused
      clearTimeout(this.idle);
      const back = () => {
        const busy = this.over || this.shadowRoot.activeElement && this.shadowRoot.activeElement.tagName === 'INPUT';
        if (busy) { this.idle = setTimeout(back, 4000); return; }
        if (this.vis && !this.live) this.play();
      };
      this.idle = setTimeout(back, IDLE);
    }
    fresh() { return ++this.run; }                  // cancel whatever sequence is in flight
    // A wait belonging to a cancelled run never resolves, which is what ends it.
    wait(ms) { const id = this.run; return new Promise((ok) => setTimeout(() => this.run === id && ok(), REDUCED ? Math.min(ms, 60) : ms)); }
    frame() { const id = this.run; return new Promise((ok) => requestAnimationFrame((t) => this.run === id && ok(t))); }
    async tween(ms, fn) {
      const t0 = performance.now(); let k = 0;
      if (REDUCED) ms = 1;
      do { const t = await this.frame(); k = Math.min(1, Math.max(0, (t - t0) / ms)); fn(k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2, k); } while (k < 1);
    }
    async move(x, y, ms = 700) {
      const c = this.cur, [x0, y0] = this.at || [this.w * .5, this.stage.clientHeight * .75];
      c.classList.add('on');
      await this.tween(ms, (e) => { this.at = [x0 + (x - x0) * e, y0 + (y - y0) * e]; c.style.transform = `translate(${this.at[0] - 3}px,${this.at[1] - 2}px)`; });
    }
    to(el, ms, fx = .5, fy = .55) {
      const a = el.getBoundingClientRect(), b = this.stage.getBoundingClientRect();
      return this.move(a.left - b.left + a.width * fx, a.top - b.top + a.height * fy, ms);
    }
    async press() { this.cur.classList.add('dn'); await this.wait(150); this.cur.classList.remove('dn'); }
  }

  const $ = (h, s) => h.shadowRoot.querySelector(s);
  const $$ = (h, s) => [...h.shadowRoot.querySelectorAll(s)];
  // Move things in the DOM and animate them from where they were.
  const flip = (els, change) => {
    const was = new Map(els.map((e) => [e, e.hidden ? null : e.getBoundingClientRect()]));
    change();
    if (REDUCED) return;
    els.forEach((e) => {
      if (e.hidden) return;
      const a = was.get(e), b = e.getBoundingClientRect();
      if (!a) e.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      else if (a.left !== b.left || a.top !== b.top)
        e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  };

  // ---- New Craft Society: the capture tool --------------------------------
  // Redrawn from the recording of the shipped tool: the small square at rest,
  // the bar on hover, the dimmed screen while you drag, the receipt, the
  // vertical tray, the open tray, and the summary that turns up afterwards.
  {
    // name, file, x, y, width on a 480-wide board, height/width
    const BOARD = [
      ['Mesh poster', 'mesh', 0, 8, 118, 576/420], ['Greenhouse booklet', 'cover', 0, 184, 118, 1], ['Program finder', 'hero', 0, 316, 150, 272/420],
      ['Wayfinder flyer', 'flyer', 132, 0, 156, 297/420], ['Optika portrait', 'portrait', 132, 124, 132, 497/420], ['Cyberfem splash', 'splash', 164, 300, 148, 262/420],
      ['Wayfinder postcard', 'postcard', 304, 22, 112, 594/420], ['Greenhouse orchid', 'orchid', 278, 194, 138, 344/420],
    ];
    const BW = 416, BH = 414;
    KINDS.capture = {
      label: 'A working model of the New Craft Society capture tool',
      hint: 'Your turn. Drag a box around anything on the board.',
      css: `
        .stage{height:500px;background:#f2f2f2;font-family:'IBM Plex Sans',sans-serif;color:#2b2a26}
        .board{position:absolute;transform-origin:0 0}.board img{position:absolute;pointer-events:none}
        .stage.aim{cursor:crosshair;touch-action:none}
        .dim{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,0);pointer-events:none;transition:background .22s}
        .aim .dim{background:rgba(0,0,0,.46)}.aim.sel .dim{background:none;transition:none}
        .mq{position:absolute;z-index:21;border:1.5px solid #3b82e8;background:rgba(96,150,230,.26);box-shadow:0 0 0 2000px rgba(0,0,0,.46);display:none;pointer-events:none}
        .sel .mq{display:block}
        .tip{position:absolute;left:50%;bottom:18px;transform:translate(-50%,8px);z-index:22;background:rgba(40,40,38,.92);color:#fff;border-radius:8px;
          padding:8px 13px;font-size:12px;line-height:1.3;white-space:nowrap;opacity:0;transition:.2s;pointer-events:none}
        .aim .tip{opacity:1;transform:translate(-50%,0)}
        .keys{position:absolute;right:104px;bottom:37px;z-index:5;display:flex;gap:5px;transition:opacity .2s}
        .aim .keys,.keys:has(~.tool.open){opacity:0;pointer-events:none}
        .keys i{font:500 13px/1 'IBM Plex Sans',sans-serif;width:32px;height:32px;display:grid;place-items:center;border-radius:8px;background:#fff;
          box-shadow:0 0 0 1px rgba(0,0,0,.09),0 2px 0 rgba(0,0,0,.12);transition:transform .1s,box-shadow .1s,background .1s}
        .keys.hit i{transform:translateY(2px);box-shadow:0 0 0 1px rgba(0,0,0,.12);background:#e6e1d6}
        .tool{position:absolute;right:36px;bottom:30px;z-index:30;width:46px;border-radius:15px;background:#ebe7de;overflow:hidden;
          box-shadow:0 0 0 1px rgba(0,0,0,.03),0 10px 26px rgba(40,36,24,.2);transition:width .38s cubic-bezier(.3,1.15,.4,1),box-shadow .2s}
        .aim .tool{filter:brightness(.6)}
        .tool.open{width:226px}
        .grip{height:0;display:grid;place-items:center;transition:height .3s}.grip::after{content:'';opacity:0;transition:opacity .2s;width:28px;height:3px;border-radius:2px;background:#cbc6ba}
        .tool.has .grip{height:0}.tool.has.open .grip{height:14px}.tool.has.open .grip::after{opacity:1}
        .rows{padding:0 7px}.has .rows{padding-top:8px}.has.open .rows{padding-top:0}
        .row{display:block;width:100%;height:32px;margin-bottom:7px;border-radius:9px;background:#fff center/cover;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);
          animation:in .34s cubic-bezier(.2,.8,.2,1)}
        @keyframes in{from{height:0;margin-bottom:0;opacity:0}}
        .bar{display:flex;justify-content:flex-end;align-items:center;height:46px;width:226px;float:right;padding:0 5px}
        .bar span{width:40px;height:36px;display:grid;place-items:center;color:#6d685c;opacity:0;transition:opacity .2s}
        .bar svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
        .open .bar span{opacity:1;transition-delay:.1s}
        .plus{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;margin-left:8px;transition:background .15s}
        .open .plus{background:#dcd7cb}.plus svg{width:18px;height:18px;stroke:#23221d}
        .rc{position:absolute;right:36px;bottom:88px;z-index:25;width:224px;height:150px;border-radius:14px;background:#fff center/cover;
          box-shadow:0 0 0 1px rgba(0,0,0,.05),0 14px 32px rgba(30,28,20,.24);transform-origin:calc(100% - 23px) calc(100% + 10px);
          transition:transform .5s cubic-bezier(.5,0,.2,1),opacity .4s .12s;animation:pop .34s cubic-bezier(.2,1.2,.4,1)}
        @keyframes pop{from{transform:translateY(18px) scale(.92);opacity:0}}
        .rc.file{transform:scale(.14);opacity:0}
        .pane{position:absolute;right:0;top:0;bottom:0;width:290px;z-index:40;background:#fdfdfc;box-shadow:-12px 0 36px rgba(30,28,20,.14);
          transform:translateX(105%);transition:transform .42s cubic-bezier(.2,.8,.2,1);padding:18px;visibility:hidden}
        .pane.on{transform:none;visibility:visible}
        .pane .x{position:absolute;right:10px;top:8px;width:36px;height:36px;display:grid;place-items:center;font-size:20px;line-height:1;color:#6d685c}
        .pane h4{font:500 15px/1.3 'IBM Plex Sans',sans-serif}.pane .meta{font-size:12px;color:#6d685c;margin-top:2px}
        .pane .pic{height:168px;border-radius:12px;background:#f2f2f2 center/contain no-repeat;margin:14px 0 18px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
        .why{font-size:12px;color:#6d685c}.txt{margin-top:8px;font-size:14px;line-height:1.5;min-height:84px}
        .txt.wait::before,.txt.wait::after{content:'';display:block;height:10px;border-radius:5px;margin-bottom:9px;
          background:linear-gradient(90deg,#eceae4,#f7f6f2,#eceae4);background-size:200% 100%;animation:sh 1.1s linear infinite}
        .txt.wait::after{width:62%}@keyframes sh{to{background-position:-200% 0}}
        .txt span{animation:fade .5s}@keyframes fade{from{opacity:0}}
        .s .tool{right:14px;bottom:14px}.s .rc{right:14px;bottom:70px;width:178px;height:120px}.s .keys{right:auto;left:14px;bottom:21px}
        .s .pane{width:262px}`,
      html: `<div class="board"></div><div class="dim"></div><div class="mq"></div><div class="tip">Drag to capture, space for the whole board, esc to cancel</div>
        <button type="button" class="keys" aria-label="Capture, Command Shift 2"><i>&#8984;</i><i>&#8679;</i><i>2</i></button>
        <div class="tool"><div class="grip"></div><div class="rows"></div><div class="bar">
          <span aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M3.5 14.5l.7-3 7.6-7.6 2.3 2.3-7.6 7.6zM9 14.8h5.5"/></svg></span>
          <span aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="4.6"/><path d="M9 2v3.4M9 12.6V16M2 9h3.4M12.6 9H16"/></svg></span>
          <span aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="4.6"/><path d="M11.5 11.5L15 15"/></svg></span>
          <span aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M6.6 6.8a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1 .8-1 1.6M9 13.4v.1"/></svg></span>
          <button type="button" class="plus" aria-label="New capture"><svg viewBox="0 0 18 18"><path d="M9 3v12M3 9h12"/></svg></button></div></div>
        <div class="pane"><button type="button" class="x" aria-label="Close">&times;</button><h4></h4><div class="meta">Saved to the tray</div><div class="pic"></div><div class="why">Why it&rsquo;s here</div><div class="txt"></div></div>`,
      make(h) {
        const st = h.stage, board = $(h, '.board'), mq = $(h, '.mq'), tool = $(h, '.tool'), rows = $(h, '.rows'),
          keys = $(h, '.keys'), pane = $(h, '.pane'), txt = $(h, '.txt'), pic = $(h, '.pic'), meta = $(h, '.pane h4');
        let k = 1, ox = 0, oy = 0, drag = null, timers = [], n = 0;
        const imgs = BOARD.map(([name, f, x, y, w, r]) => {
          const i = new Image(); i.src = A + 'ncs/' + f + '.webp' + V; i.alt = '';
          i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w * r}px`; board.appendChild(i); return i;
        });
        const later = (f, ms) => timers.push(setTimeout(f, ms));
        const aim = (on) => { st.classList.toggle('aim', on); if (!on) { st.classList.remove('sel'); drag = null; } };
        const rect = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
        const show = (r) => { st.classList.add('sel'); mq.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; };
        const place = (b) => [ox + b[2] * k, oy + b[3] * k, b[4] * k, b[4] * b[5] * k];
        // the capture is a real one: whatever was under the box, drawn to a canvas
        const snap = (r) => {
          const c = document.createElement('canvas'), q = 2, g = c.getContext('2d'), got = [];
          c.width = r.w * q; c.height = r.h * q; g.scale(q, q); g.fillStyle = '#f7f7f6'; g.fillRect(0, 0, r.w, r.h);
          BOARD.forEach((b, i) => {
            const [x, y, w, hh] = place(b), ix = Math.min(x + w, r.x + r.w) - Math.max(x, r.x), iy = Math.min(y + hh, r.y + r.h) - Math.max(y, r.y);
            if (ix > 0 && iy > 0 && imgs[i].naturalWidth) { g.drawImage(imgs[i], x - r.x, y - r.y, w, hh); if (ix * iy > w * hh * .18) got.push(b[0]); }
          });
          return { src: c.toDataURL('image/jpeg', .86), got, n: ++n };
        };
        const file = (cap) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'row'; b.style.backgroundImage = `url(${cap.src})`;
          b.setAttribute('aria-label', 'Open capture ' + cap.n); b.addEventListener('click', () => { h.fresh(); open(cap); });
          b._open = () => open(cap); rows.appendChild(b); while (rows.children.length > 4) rows.firstChild.remove();
          tool.classList.add('has');
        };
        const capture = (r, hold = 1500) => {
          aim(false);
          const cap = snap(r), c = document.createElement('div'); c.className = 'rc'; c.style.backgroundImage = `url(${cap.src})`;
          c.style.bottom = st.clientHeight - tool.offsetTop + 12 + 'px';   // always clear of the tray, however tall it is
          st.appendChild(c);
          h.say('Saved. The receipt says so and asks for nothing.');
          later(() => { c.classList.add('file'); file(cap); h.say('Filed into the tray, one on top of the next.'); }, hold);
          later(() => c.remove(), hold + 560);
        };
        const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
        const open = (cap) => {
          pane.classList.add('on'); pic.style.backgroundImage = `url(${cap.src})`;
          meta.textContent = 'Capture ' + cap.n; txt.className = 'txt wait'; txt.textContent = '';
          h.say('The summary arrives on its own, after the capture is safe.');
          clearTimeout(open.t); open.t = setTimeout(() => {
            txt.className = 'txt'; const s = document.createElement('span');
            s.textContent = cap.got.length ? list(cap.got) + (cap.got.length > 1 ? ', saved together from one board.' : ', saved from the board.') : 'An empty patch of the board. Kept anyway.';
            txt.appendChild(s);
          }, 1300); timers.push(open.t);
        };
        const shut = () => pane.classList.remove('on');
        const pt = (e) => { const b = st.getBoundingClientRect(); return [Math.max(0, Math.min(b.width, e.clientX - b.left)), Math.max(0, Math.min(b.height, e.clientY - b.top))]; };

        keys.addEventListener('click', () => { h.fresh(); shut(); aim(true); st.focus({ preventScroll: true }); });
        $(h, '.plus').addEventListener('click', () => { h.fresh(); shut(); aim(true); tool.classList.remove('open'); st.focus({ preventScroll: true }); });
        $(h, '.x').addEventListener('click', shut);
        tool.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !h.live && !st.classList.contains('aim') && tool.classList.add('open'));
        tool.addEventListener('pointerleave', () => !h.live && tool.classList.remove('open'));
        tool.addEventListener('focusin', () => !h.live && tool.classList.add('open'));
        tool.addEventListener('focusout', () => !h.live && tool.classList.remove('open'));
        st.tabIndex = -1; st.style.outline = 'none';
        st.addEventListener('keydown', (e) => {
          if (!st.classList.contains('aim')) return;
          if (e.key === 'Escape') { aim(false); e.preventDefault(); }
          if (e.key === ' ') { capture({ x: ox, y: oy, w: BW * k, h: BH * k }); e.preventDefault(); }
        });
        st.addEventListener('pointerdown', (e) => {
          if (e.composedPath().some((n) => n === tool || n === pane || n === keys)) return;
          if (e.button || (e.pointerType !== 'mouse' && !st.classList.contains('aim'))) return;
          drag = pt(e); st.setPointerCapture(e.pointerId); st.focus({ preventScroll: true });
        });
        st.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const r = rect(drag, pt(e)); if (r.w + r.h > 8) { shut(); st.classList.add('aim'); show(r); }
        });
        const up = (e) => { if (!drag) return; const r = rect(drag, pt(e)); drag = null; r.w > 24 && r.h > 24 ? capture(r) : aim(false); };
        st.addEventListener('pointerup', up); st.addEventListener('pointercancel', () => aim(false));

        const autoDrag = async (a, b) => {
          keys.classList.add('hit'); h.say('Command, Shift, 2.'); await h.wait(260); keys.classList.remove('hit'); aim(true);
          await h.wait(260); const p = [ox + a[0] * k, oy + a[1] * k], q = [ox + b[0] * k, oy + b[1] * k];
          await h.move(p[0], p[1], 620); h.say('Drag around the thing worth keeping.');
          h.cur.classList.add('dn');
          await h.tween(820, (t) => { const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; h.at = c; h.cur.style.transform = `translate(${c[0] - 3}px,${c[1] - 2}px)`; show(rect(p, c)); });
          await h.wait(180); h.cur.classList.remove('dn'); capture(rect(p, q));
        };
        return {
          size(w) {
            const s = w < 600; st.classList.toggle('s', s);
            k = s ? Math.min(1, (w - 28) / BW) : Math.min(1.06, (w - 330) / BW); ox = s ? 14 : 34; oy = s ? 14 : Math.max(14, (500 - BH * k) / 2 - 18);
            board.style.transform = `translate(${ox}px,${oy}px) scale(${k})`;
          },
          release() { timers.forEach(clearTimeout); timers = []; $$(h, '.rc').forEach((e) => e.remove()); aim(false); keys.classList.remove('hit'); tool.classList.remove('open'); if (txt.className !== 'txt') shut(); },
          reset() { rows.textContent = ''; tool.classList.remove('has', 'open'); shut(); n = 0; h.say('At rest it is one small square in the corner.'); },
          async script() {
            await h.wait(1100);
            await h.to($(h, '.plus'), 900); tool.classList.add('open'); h.say('Hover, and it opens into its tools.');
            await h.wait(1500); await h.move(h.w * .55, 380, 600); tool.classList.remove('open'); await h.wait(500);
            await autoDrag([-6, -4], [274, 196]); await h.wait(2300);
            await autoDrag([126, 116], [424, 304]); await h.wait(2300);
            await autoDrag([-8, 176], [270, 412]); await h.wait(2600);
            h.say('Three captures, one vertical stack.'); await h.wait(1100);
            await h.to($(h, '.plus'), 800); tool.classList.add('open'); h.say('Hover again to see what you kept.'); await h.wait(1300);
            const row = rows.children[1]; if (!row) return;
            await h.to(row, 500); await h.press(); tool.classList.remove('open'); row._open();
            await h.wait(4600); shut(); await h.wait(500);
          },
        };
      },
    };
  }

  // ---- Rebound: rank by what it saves -------------------------------------
  {
    const I = {
      ok: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.2"/><path d="M6.8 10.2l2.2 2.2 4.3-4.6"/></svg>',
      mv: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.3l2.8 1.6"/></svg>',
      warn: '<svg viewBox="0 0 20 20"><path d="M10 3.2l7.2 12.9H2.8zM10 8v3.6M10 13.7v.1"/></svg>',
      no: '<svg viewBox="0 0 20 20"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>',
      dinner: '<svg viewBox="0 0 20 20"><path d="M6 3v5a2 2 0 0 0 4 0V3M8 3v14M14 17V3c-1.6 1-2.4 3-2.4 5.4V11H14"/></svg>',
      key: '<svg viewBox="0 0 20 20"><circle cx="6.2" cy="10" r="3.4"/><path d="M9.6 10H18M15 10v3M17.4 10v2"/></svg>',
      sintra: '<svg viewBox="0 0 20 20"><path d="M3 5.5h14v3a1.6 1.6 0 0 0 0 3.2v3H3v-3a1.6 1.6 0 0 0 0-3.2zM10 7.5v5"/></svg>',
    };
    const F = [
      { id: 'tap', t: 'TAP, TP 573', land: 'Lands 21:15 today, direct', cost: '+ €110', eur: 110, keep: 3,
        p: [['mv', 'Moves to 22:30'], ['ok', 'Saved, in time for the key box'], ['ok', 'Saved, no change']], say: 'TAP costs €110 and keeps all three plans.' },
      { id: 'ib', t: 'Iberia, IB 3127', land: 'Lands 22:55, via Madrid', cost: '+ €160', eur: 160, keep: 1,
        p: [['no', 'Too late for the table'], ['warn', 'Tight, the key box closes 23:00'], ['ok', 'Saved, no change']], say: 'Iberia saves Sintra, but check-in gets tight.' },
      { id: 'lh', t: 'Lufthansa, LH 1172', land: 'Lands tomorrow 09:00', cost: 'Free', eur: 0, keep: 0,
        p: [['no', 'Missed'], ['no', 'Missed'], ['no', 'Missed, 4 tickets lost']], say: 'The free flight loses every plan the group had.' },
    ];
    const P = [['dinner', 'Dinner for 4', 'Tonight 20:00'], ['key', 'Apartment check-in', 'Key box until 23:00'], ['sintra', 'Sintra day trip', 'Friday 08:00']];
    KINDS.rebound = {
      label: 'Pick a replacement flight and see which plans it saves',
      hint: 'Your turn. Pick a flight, or change how they are ranked.',
      css: `
        .stage{background:#fdf9ec;padding:30px;font:400 15px/1.4 Figtree,'IBM Plex Sans',sans-serif;color:#1c1c17;letter-spacing:0;display:grid;grid-template-columns:1.15fr 1fr;gap:30px}
        h4{font:500 20px/1.25 Figtree,'IBM Plex Sans',sans-serif}.sub{color:#5d5b51;font-size:14px;margin-top:3px}
        svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
        .seg{display:inline-flex;margin:16px 0 14px;border-radius:99px;box-shadow:inset 0 0 0 1px #c9c5b6}
        .seg button{padding:9px 16px;border-radius:99px;font-size:14px;color:#46443c}.seg [aria-pressed=true]{background:#1f5582;color:#fff}
        .fl{display:flex;gap:13px;align-items:flex-start;width:100%;padding:14px 16px;margin-bottom:10px;border-radius:14px;background:#fffdf5;box-shadow:inset 0 0 0 1px #d8d4c5;transition:background .2s,box-shadow .2s}
        .fl:hover{box-shadow:inset 0 0 0 1px #8b8879}.fl[aria-checked=true]{background:#cbe4fb;box-shadow:inset 0 0 0 2px #1f5582}
        .fl i{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 2px #46443c;flex:none;margin-top:1px}
        .fl[aria-checked=true] i{box-shadow:inset 0 0 0 2px #1f5582,inset 0 0 0 5px #cbe4fb;background:#1f5582}
        .fl b{font-weight:500;display:block}.fl small{font-size:14px;color:#5d5b51}.fl em{margin-left:auto;font-style:normal;white-space:nowrap}
        .tag{display:none;width:max-content;background:#1f5582;color:#fff;font-size:12px;padding:2px 9px;border-radius:99px;margin-bottom:5px}.saves .tag.y{display:block}
        .trip{border-radius:18px;background:#fffdf5;box-shadow:inset 0 0 0 1px #d8d4c5;padding:22px;align-self:start}
        .n{display:flex;align-items:baseline;gap:9px;margin:14px 0 6px}.n strong{font:500 44px/1 Figtree,sans-serif;font-variant-numeric:tabular-nums}
        .pl{display:flex;gap:13px;padding:13px 0;border-top:1px solid #e7e3d5}.pl>svg{margin-top:2px;color:#46443c}
        .pl .s{display:flex;gap:6px;align-items:center;margin-top:5px;font-size:14px;color:#a4411a;transition:color .25s}.pl .s svg{width:17px;height:17px}
        .pl[data-s=ok] .s,.pl[data-s=mv] .s{color:#17694a}.pl[data-s=no] .s{color:#b3261e}
        .pl[data-s=no] b{text-decoration:line-through;text-decoration-color:rgba(179,38,30,.55)}.pl b{font-weight:500}.pl small{font-size:14px;color:#5d5b51;display:block}
        .l{align-self:start}.m.stage{grid-template-columns:1fr;padding:20px 16px;gap:18px}.m .trip{padding:16px}.m .seg{display:flex}.m .seg button{flex:1;text-align:center;padding:9px 6px}`,
      html: `<div class="l"><h4>Pick Hana&rsquo;s new flight</h4><div class="sub">LH 1166, Frankfurt to Lisbon, was cancelled.</div>
        <div class="seg"><button type="button" data-r="cost">Cheapest first</button><button type="button" data-r="saves">What it saves</button></div><div class="fls" role="radiogroup" aria-label="Flights"></div></div>
        <div class="trip"><h4>The group&rsquo;s plans</h4><div class="n"><strong>3</strong><span></span></div><div class="pls"></div></div>`,
      make(h) {
        const st = h.stage, box = $(h, '.fls'), num = $(h, '.n strong'), cap = $(h, '.n span'), seg = $$(h, '.seg button');
        box.innerHTML = F.map((f) => `<button type="button" class="fl" role="radio" data-f="${f.id}"><i></i><span><span class="tag ${f.keep === 3 ? 'y' : ''}">Saves the most</span><b>${f.t}</b><small>${f.land}</small></span><em>${f.cost}</em></button>`).join('');
        $(h, '.pls').innerHTML = P.map((p) => `<div class="pl">${I[p[0]]}<div><b>${p[1]}</b><small>${p[2]}</small><div class="s"></div></div></div>`).join('');
        const cards = [...box.children], pls = $$(h, '.pl');
        const pick = (id) => {
          const f = F.find((x) => x.id === id);
          cards.forEach((c) => c.setAttribute('aria-checked', String(c.dataset.f === id)));
          pls.forEach((p, i) => {
            const [s, t] = f ? f.p[i] : ['warn', 'At risk']; p.dataset.s = s; p.querySelector('.s').innerHTML = (I[s] || '') + t;
            if (f && !REDUCED) p.querySelector('.s').animate([{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 110, fill: 'backwards', easing: 'ease-out' });
          });
          num.textContent = f ? f.keep : 3; cap.textContent = f ? 'of 3 plans safe' : 'plans at risk';
          if (f) h.say(f.say);
        };
        const rank = (r) => {
          seg.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === r))); st.classList.toggle('saves', r === 'saves');
          flip(cards, () => [...cards].sort((a, b) => { const x = F.find((f) => f.id === a.dataset.f), y = F.find((f) => f.id === b.dataset.f); return r === 'saves' ? y.keep - x.keep : x.eur - y.eur; }).forEach((c) => box.appendChild(c)));
        };
        cards.forEach((c) => c.addEventListener('click', () => pick(c.dataset.f)));
        seg.forEach((b) => b.addEventListener('click', () => rank(b.dataset.r)));
        const reset = () => { rank('cost'); pick(null); h.say('Airline apps put the cheapest flight on top.'); };
        reset(); if (REDUCED) { rank('saves'); pick('tap'); h.say(h.hint); }
        return {
          size(w) { st.classList.toggle('m', w < 640); const l = $(h, '.l'), was = st.classList.contains('saves'); l.style.minHeight = ''; st.classList.add('saves'); l.style.minHeight = l.offsetHeight + 'px'; st.classList.toggle('saves', was); }, reset,
          async script() {
            await h.wait(1500);
            await h.to(cards[2], 900, .3); await h.press(); pick('lh'); await h.wait(3000);
            await h.to(seg[1], 800); await h.press(); rank('saves'); h.say('Rebound ranks the same three by what each one saves.'); await h.wait(1900);
            await h.to(cards[1], 700, .3); await h.press(); pick('ib'); await h.wait(2600);
            await h.to(cards[0], 600, .3); await h.press(); pick('tap'); await h.wait(3600);
          },
        };
      },
    };
  }

  // ---- EcoBites: from the shelf to the door --------------------------------
  {
    const L = [
      { id: 'l1', t: 'Fresh Produce Box', by: 'Community Food Bank of NJ', mi: '1.4 mi', left: 18 },
      { id: 'l2', t: 'Artisan Bread & Bakery', by: 'Harvest Hands Pantry', mi: '2.1 mi', left: 24 },
      { id: 'l4', t: 'Ready Meals, Family', by: 'Graceful Plate Kitchen', mi: '4.0 mi', left: 9 },
    ];
    const STEPS = ['Reserved', 'Driver on the way', 'Picked up', 'At the door'];
    KINDS.shelf = {
      label: 'Reserve a box of food and follow it to the door',
      hint: 'Your turn. Reserve anything on the shelf.',
      css: `
        .stage{background:#fbf3e6;padding:26px;font:400 14px/1.4 'Hanken Grotesk','IBM Plex Sans',sans-serif;color:#2b2a24;letter-spacing:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}
        h4{font:700 19px/1.2 'Bricolage Grotesque',sans-serif;margin-bottom:14px}
        .it{display:flex;width:100%;gap:14px;align-items:center;padding:9px;margin-bottom:10px;border-radius:16px;background:#fffdf8;box-shadow:inset 0 0 0 1px #e6dcc8;transition:box-shadow .2s,background .2s}
        .it:hover{box-shadow:inset 0 0 0 1px #b9ab8c}.it[aria-pressed=true]{box-shadow:inset 0 0 0 2px #3f6b3d;background:#f3f4e6}
        .it img{width:92px;height:74px;object-fit:cover;border-radius:10px;flex:none}.it b{font:600 15px/1.25 'Hanken Grotesk',sans-serif;display:block}.it small{font-size:13px;color:#66614f;display:block;margin-top:2px}
        .lf{display:inline-flex;gap:4px;margin-top:6px;font-weight:600;font-size:13px;color:#8a4319}.lf span{display:inline-block;font-variant-numeric:tabular-nums}
        .go{display:block;width:100%;margin-top:14px;padding:14px;border-radius:99px;background:#3f6b3d;color:#fff;text-align:center;font-weight:600;font-size:15px;transition:background .2s,transform .12s}
        .go:hover{background:#335a32}.go.dn{transform:scale(.98)}.go[disabled]{background:#dfe4d0;color:#335a32;cursor:default}
        .rt{display:flex;flex-direction:column}
        .map{border-radius:18px;overflow:hidden;background:#ece3cd;flex:1;min-height:220px;position:relative}
        .map svg{position:absolute;inset:0;width:100%;height:100%}
        .rd{fill:none;stroke:#fbf6ea;stroke-width:11;stroke-linecap:round}.blk{fill:#dcd8b4}
        .base{fill:none;stroke:#c9bfa3;stroke-width:4;stroke-linecap:round;stroke-dasharray:1 10}
        .ln{fill:none;stroke:#3f6b3d;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
        .pin text{font:600 13px 'Hanken Grotesk',sans-serif;fill:#2b2a24}.van{opacity:0;transition:opacity .3s}.van.on{opacity:1}
        ol{list-style:none;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}
        li{font-size:13px;line-height:1.3;color:#7a745f;padding-top:9px;border-top:3px solid #dfd5bf;transition:color .3s,border-color .3s}li.on{color:#2b2a24;border-color:#3f6b3d}
        .m.stage{grid-template-columns:1fr;padding:18px 14px}.m .map{min-height:230px}`,
      html: `<div><h4>On the shelf now</h4><div class="sh"></div><button type="button" class="go">Reserve 1 box, free</button></div>
        <div class="rt"><h4 class="hd">Nothing on its way yet</h4><div class="map"><svg viewBox="0 0 380 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect class="blk" x="118" y="24" width="82" height="62" rx="8"/><rect class="blk" x="232" y="196" width="100" height="70" rx="8"/>
          <path class="rd" d="M-10 105H400M-10 180H400M88-10V310M215-10V310M320-10V310M-10 262H215M215 40H400"/>
          <path class="base" d="M60 224 L88 224 L88 180 L215 180 L215 105 L320 105 L320 72"/><path class="ln" d="M60 224 L88 224 L88 180 L215 180 L215 105 L320 105 L320 72"/>
          <g class="pin"><circle cx="60" cy="224" r="13" fill="#b35f32"/><path d="M54 222h12M55 222v7h10v-7l-2-4h-6z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><text x="28" y="256">Pantry</text></g>
          <g class="pin"><circle cx="320" cy="62" r="13" fill="#2b2a24"/><path d="M314 62l6-5.5 6 5.5M315.500 61v6.500h9V61" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/><text x="284" y="38">Halsey Street</text></g>
          <g class="van"><circle r="15" fill="#fffdf8" stroke="#3f6b3d" stroke-width="2.500"/><path d="M-6.500-3.500h7.500v7h-7.500zM1-1h3l2.500 2.500v2H1z" fill="#3f6b3d"/><circle cx="-3.500" cy="4.200" r="1.800" fill="#fffdf8" stroke="#3f6b3d"/><circle cx="3.200" cy="4.200" r="1.800" fill="#fffdf8" stroke="#3f6b3d"/></g>
        </svg></div><ol>${STEPS.map((s) => '<li>' + s + '</li>').join('')}</ol></div>`,
      make(h) {
        const st = h.stage, sh = $(h, '.sh'), go = $(h, '.go'), ln = $(h, '.ln'), van = $(h, '.van'), hd = $(h, '.hd'), li = $$(h, 'li');
        sh.innerHTML = L.map((l) => `<button type="button" class="it"><img src="${A}eco/${l.id}.webp${V}" alt="" width="480" height="360"><span><b>${l.t.replace('&', '&amp;')}</b><small>${l.by}${l.mi ? ', ' + l.mi : ''}</small><span class="lf"><span></span> left</span></span></button>`).join('');
        const it = [...sh.children]; let sel = 0, left = [];
        const len = ln.getTotalLength(); ln.style.strokeDasharray = len;
        const at = (t) => { const p = ln.getPointAtLength(len * t); van.setAttribute('transform', `translate(${p.x} ${p.y})`); ln.style.strokeDashoffset = len * (1 - t); };
        const step = (n) => li.forEach((e, i) => e.classList.toggle('on', i < n));
        const idle = () => { at(0); van.classList.remove('on'); step(0); hd.textContent = 'Nothing on its way yet'; go.disabled = false; go.textContent = 'Reserve 1 box, free'; };
        const choose = (i) => { sel = i; it.forEach((e, j) => e.setAttribute('aria-pressed', String(i === j))); idle(); };
        const reserve = async () => {
          const l = L[sel], c = it[sel].querySelector('.lf span'); go.disabled = true; go.textContent = 'Reserved, held for you';
          c.textContent = --left[sel]; if (!REDUCED) c.animate([{ transform: 'translateY(-9px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320 });
          step(1); hd.textContent = l.t; h.say('One fewer on the shelf. No application, no waitlist.'); await h.wait(1500);
          step(2); van.classList.add('on'); at(0); h.say('A volunteer nearby claims the route.'); await h.wait(1500);
          step(3); h.say('Picked up from the pantry.'); await h.wait(700);
          await h.tween(3400, (e, k) => at(k)); step(4); hd.textContent = 'Food at the door'; h.say('Delivered the same day.'); go.textContent = 'Delivered';
          await h.wait(1800);
        };
        it.forEach((e, i) => e.addEventListener('click', () => { h.fresh(); choose(i); }));
        go.addEventListener('click', async () => { h.fresh(); await reserve(); choose(sel); h.say(h.hint); });
        const reset = () => { left = L.map((l) => l.left); it.forEach((e, i) => { e.querySelector('.lf span').textContent = left[i]; }); choose(0); h.say('You browse food, not pantries.'); };
        reset();
        return {
          size(w) { st.classList.toggle('m', w < 640); }, reset, release() { choose(sel); },
          async script() {
            await h.wait(1300); await h.to(it[2], 800, .6); await h.press(); choose(2); await h.wait(700);
            await h.to(it[0], 600, .6); await h.press(); choose(0); await h.wait(700);
            await h.to(go, 700); go.classList.add('dn'); await h.press(); go.classList.remove('dn'); await reserve(); await h.wait(1400);
          },
        };
      },
    };
  }

  // ---- Cyberfem Networks: follow a thread ----------------------------------
  {
    const T = { identity: ['IDENTITY', '#ff2bd6', 20, 42], resistance: ['RESISTANCE', '#39ff14', 80, 42], bodies: ['NETWORKED BODIES', '#19e3ff', 50, 74] };
    const W = [
      ['female-extension', 'female_extension', 'Cornelia Sollfrank', 'Female Extension', '1997', 'identity resistance', 37, 13],
      ['glitch-feminism', 'russell', 'Legacy Russell', 'Glitch Feminism', '2012 to 2020', 'identity resistance', 63, 13],
      ['old-boys', 'obn', 'Old Boys Network', 'First Cyberfeminist International', '1997', 'resistance', 90, 14],
      ['my-boyfriend', 'lialina', 'Olia Lialina', 'My Boyfriend Came Back From the War', '1996', 'identity bodies', 33, 58],
      ['mouchette', 'mouchette', 'Martine Neddam', 'Mouchette', '1996 to now', 'identity bodies', 9.500, 72],
      ['brandon', 'brandon', 'Shu Lea Cheang', 'Brandon', '1998 to 1999', 'identity bodies', 24, 88],
      ['all-new-gen', 'all_new_gen', 'VNS Matrix', 'All New Gen', '1993 to 1994', 'bodies resistance', 67, 58],
      ['subrosa', 'subrosa', 'subRosa', 'subRosa', '1998 to now', 'bodies resistance', 90.500, 72],
      ['she-who-sees', 'allahyari', 'Morehshin Allahyari', 'She Who Sees the Unknown', '2016 to 2021', 'bodies resistance', 76, 88],
    ];
    const line = (x1, y1, x2, y2, c, d) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" ${d} vector-effect="non-scaling-stroke"/>`;
    KINDS.network = {
      label: 'The exhibition network: three threads wired to nine works',
      hint: 'Your turn. Follow a thread, or open a work and drag its window.',
      css: `
        .stage{height:580px;background:#0a0a0c radial-gradient(#24242b 1px,transparent 1.500px) 0 0/22px 22px;font:400 13px/1.35 'IBM Plex Mono',monospace;color:#f2f2f2;letter-spacing:0}
        .wr{position:absolute;inset:0;width:100%;height:100%}.wr line{stroke-width:1.500;stroke-dasharray:3 5;opacity:.32;transition:opacity .3s}
        .stage[data-t] .wr line{opacity:.07}.wr line.on,.stage[data-t] .wr line.on{opacity:1;animation:run 1s linear infinite}@keyframes run{to{stroke-dashoffset:-16}}
        .hub{position:absolute;transform:translate(-50%,-50%);z-index:4;font:400 25px/1 VT323,monospace;padding:10px 8px;background:#0a0a0c;white-space:nowrap;color:var(--c);transition:text-shadow .2s,opacity .3s}
        .hub:hover,.hub[aria-pressed=true]{text-shadow:0 0 12px var(--c)}.hub[aria-pressed=true]{box-shadow:0 0 0 1px var(--c)}.stage[data-t] .hub[aria-pressed=false]{opacity:.45}
        .nd{position:absolute;transform:translate(-50%,-50%);z-index:3;width:108px;background:#16161b;border:2px solid;border-color:#5a5a66 #26262d #26262d #5a5a66;padding:4px;text-align:center;transition:opacity .3s,box-shadow .2s}
        .nd img{width:100%;height:58px;object-fit:cover}.nd span{display:block;font-size:12px;line-height:1.25;padding:6px 0 3px;font-style:italic;overflow-wrap:anywhere}
        .nd.dim{opacity:.16}.nd.lit,.nd:hover{box-shadow:0 0 0 1px var(--c,#fff),0 0 18px -2px var(--c,#fff);opacity:1}
        .wn{position:absolute;z-index:20;width:290px;background:#c9c9cf;color:#111;border:2px solid;border-color:#fff #55555e #55555e #fff;box-shadow:0 18px 40px rgba(0,0,0,.6);display:none}
        .wn.on{display:block}.tb{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#ff2bd6;color:#140010;font:400 19px/1 VT323,monospace;padding:3px 3px 3px 9px;cursor:move;touch-action:none}
        .tb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb button{width:28px;height:26px;text-align:center;background:#c9c9cf;color:#111;border:2px solid;border-color:#fff #55555e #55555e #fff}
        .wb{padding:10px}.wb img{width:100%;height:150px;object-fit:cover}.wb b{display:block;font:italic 400 15px/1.3 'IBM Plex Mono',monospace;margin-top:10px}.wb p{margin-top:4px}
        .wb a{display:inline-block;margin-top:10px;color:#7a0064}
        .m.stage{height:470px}.m .nd{width:62px;padding:3px}.m .nd img{height:38px}.m .nd span{display:none}.m .hub{font-size:19px;padding:10px 4px}.m .wn{width:248px}`,
      html: `<svg class="wr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${W.map((w) => w[5].split(' ').map((t) => line(w[6], w[7], T[t][2], T[t][3], T[t][1], `data-t="${t}" data-w="${w[0]}"`)).join('')).join('')}${line(37, 13, 90, 14, '#ffd83b', 'data-w="female-extension" data-b="1"')}</svg>
        ${Object.entries(T).map(([k, t]) => `<button type="button" class="hub" data-k="${k}" aria-pressed="false" style="--c:${t[1]};left:${t[2]}%;top:${t[3]}%">[ ${t[0]} ]</button>`).join('')}
        ${W.map((w) => `<button type="button" class="nd" data-w="${w[0]}" style="left:${w[6]}%;top:${w[7]}%" aria-label="Open ${w[3]}, ${w[2]}"><img src="${A}net/${w[1]}.webp${V}" alt=""><span>${w[3] === 'First Cyberfeminist International' ? 'First International' : w[3]}</span></button>`).join('')}
        <div class="wn" role="dialog" aria-label="Work"><div class="tb"><span></span><button type="button" aria-label="Close">x</button></div><div class="wb"><img alt=""><b></b><p class="a"></p><p class="t"></p><a href="https://thanvinimmala.com/cyberfem-networks/" target="_blank" rel="noopener">See it in the exhibition</a></div></div>`,
      make(h) {
        const st = h.stage, hubs = $$(h, '.hub'), nds = $$(h, '.nd'), ls = $$(h, '.wr line'), wn = $(h, '.wn'), tb = $(h, '.tb');
        let cur = null;
        const follow = (k) => {
          cur = k; k ? st.dataset.t = k : delete st.dataset.t;
          hubs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
          ls.forEach((l) => l.classList.toggle('on', !!k && l.dataset.t === k));
          let n = 0; nds.forEach((b, i) => { const on = !!k && W[i][5].split(' ').includes(k); n += on; b.classList.toggle('lit', on); b.classList.toggle('dim', !!k && !on); b.style.setProperty('--c', k ? T[k][1] : '#fff'); });
          if (k) h.say('Following ' + T[k][0].toLowerCase() + ': ' + n + ' of 9 works light up.');
        };
        const put = (x, y) => { wn.style.left = Math.max(6, Math.min(h.w - wn.offsetWidth - 6, x)) + 'px'; wn.style.top = Math.max(6, Math.min(st.clientHeight - 60, y)) + 'px'; };
        const open = (i) => {
          const w = W[i]; wn.classList.add('on'); $(h, '.tb span').textContent = w[0] + '.html'; $(h, '.wb img').src = A + 'net/' + w[1] + '.webp' + V;
          $(h, '.wb b').textContent = w[3]; $(h, '.wb .a').textContent = w[2] + ', ' + w[4];
          $(h, '.wb .t').textContent = 'Threads: ' + w[5].split(' ').map((t) => T[t][0].toLowerCase()).join(', ');
          const b = nds[i]; put(b.offsetLeft > h.w / 2 ? b.offsetLeft - wn.offsetWidth - 70 : b.offsetLeft + 70, b.offsetTop - 120);
        };
        const shut = () => wn.classList.remove('on');
        hubs.forEach((b) => {
          b.addEventListener('click', () => follow(cur === b.dataset.k ? null : b.dataset.k));
        });
        nds.forEach((b, i) => {
          b.addEventListener('click', () => { h.fresh(); open(i); });
          const wires = (on) => { if (!cur) ls.forEach((l) => l.dataset.w === W[i][0] && l.classList.toggle('on', on)); };
          b.addEventListener('pointerenter', () => wires(true)); b.addEventListener('pointerleave', () => wires(false));
          b.addEventListener('focus', () => wires(true)); b.addEventListener('blur', () => wires(false));
        });
        $(h, '.tb button').addEventListener('click', shut);
        tb.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button')) return;
          const ox = e.clientX - wn.offsetLeft, oy = e.clientY - wn.offsetTop; tb.setPointerCapture(e.pointerId);
          const mv = (v) => put(v.clientX - ox, v.clientY - oy), up = () => { tb.removeEventListener('pointermove', mv); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up); };
          tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up);
        });
        return {
          size(w) { st.classList.toggle('m', w < 640); }, reset() { follow(null); shut(); h.say('Nine works, wired to three threads.'); },
          async script() {
            await h.wait(1200);
            for (const b of hubs) { await h.to(b, 800); await h.press(); follow(b.dataset.k); await h.wait(2100); }
            const i = 6; await h.to(nds[i], 800); await h.press(); open(i); h.say('Every work opens in a window you can drag.'); await h.wait(1300);
            await h.to(tb, 500, .4); h.cur.classList.add('dn'); const x = wn.offsetLeft, y = wn.offsetTop, [cx, cy] = h.at;
            const gx = Math.max(6, h.w * .3) - x, gy = 40 - y;
            await h.tween(1000, (e) => { put(x + gx * e, y + gy * e); h.at = [cx + gx * e, cy + gy * e]; h.cur.style.transform = `translate(${h.at[0] - 3}px,${h.at[1] - 2}px)`; });
            h.cur.classList.remove('dn'); await h.wait(2000);
          },
        };
      },
    };
  }

  // ---- Greenhouse: the mark, one ink at a time -----------------------------
  {
    const INK = [['forest', 'Forest', '#306456'], ['sage', 'Sage', '#acbca4'], ['blush', 'Blush', '#d8987a'], ['brick', 'Brick', '#7a3f37'], ['amber', 'Amber', '#f48722'], ['orange', 'Orange', '#ff5500'], ['line', 'Black line', '#14140f']];
    const ONE = [['Selva', '#014921'], ['Naranja Agria', '#FF5500'], ['Desierto', '#F48722'], ['Cielito Lindo', '#FFBBA6'], ['Chula', '#FFEAD9']];
    const mask = (n) => `-webkit-mask:url(${A}ghs/${n}.webp${V}) center/contain no-repeat;mask:url(${A}ghs/${n}.webp${V}) center/contain no-repeat`;
    KINDS.press = {
      label: 'The Greenhouse mark, separated into its inks',
      hint: 'Your turn. Lift an ink, or slide the plates apart.',
      css: `
        .stage{background:#e8e6db;height:480px;display:grid;place-items:center;font-family:'IBM Plex Sans',sans-serif}
        .sheet{position:relative;width:min(440px,86%);aspect-ratio:1/1.02;background:#fdfcf8;box-shadow:0 1px 2px rgba(40,40,20,.14),0 18px 40px -16px rgba(40,40,20,.35)}
        .sheet::before,.sheet::after{content:'';position:absolute;width:15px;height:15px;top:12px;border-radius:50%;border:1px solid #14140f;opacity:.5;
          background:linear-gradient(#14140f,#14140f) center/1px 25px no-repeat,linear-gradient(#14140f,#14140f) center/25px 1px no-repeat}
        .sheet::before{left:12px}.sheet::after{right:12px}
        .pl{position:absolute;inset:9% 7% 7%;mix-blend-mode:multiply;transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .35s,background .35s}
        .drag .pl{transition:transform .08s linear,opacity .35s,background .35s}.pl.off{opacity:0}
        .cnt{position:absolute;left:18px;bottom:15px;font-size:14px;color:#3a392f}
        .pan{display:grid;grid-template-columns:auto 1fr;gap:10px 18px;align-items:center;padding:16px 0 2px;font:400 14px/1.3 'IBM Plex Sans',sans-serif;color:#1a1815}
        .pan>span{color:rgba(0,0,0,.62)}.pan>div{display:flex;flex-wrap:wrap;gap:6px 14px}
        .ink{display:inline-flex;align-items:center;gap:7px;padding:6px 0;color:rgba(0,0,0,.62)}.ink i{width:18px;height:18px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);transition:box-shadow .15s,opacity .15s}
        .ink:hover{color:#1a1815}.ink[aria-pressed=true]{color:#1a1815}.ink[aria-pressed=false] i{opacity:.32}.one .ink i{opacity:1!important}
        .one .ink[aria-pressed=true] i{box-shadow:0 0 0 2px #fff,0 0 0 4px #1a1815}
        .m.stage{height:390px}.m+.pan{grid-template-columns:1fr;gap:2px}`,
      html: `<div class="sheet"><div class="pl flat off" style="${mask('whole')}"></div>${INK.map((k) => `<div class="pl off" data-i="${k[0]}" style="background:${k[2]};${mask(k[0])}"></div>`).join('')}</div><div class="cnt"></div>`,
      after: `<div class="pan"><span>Every ink</span><div class="all">${INK.map((k) => `<button type="button" class="ink" data-i="${k[0]}" style="--c:${k[2]}"><i></i>${k[1]}</button>`).join('')}</div>
        <span>One colour</span><div class="one">${ONE.map((o) => `<button type="button" class="ink" data-o="${o[1]}" style="--c:${o[1]}"><i></i>${o[0]}</button>`).join('')}</div></div>`,
      make(h) {
        const st = h.stage, sheet = $(h, '.sheet'), flat = $(h, '.flat'), pls = $$(h, '.pl[data-i]'), bi = $$(h, '[data-i].ink'), bo = $$(h, '[data-o]'), cnt = $(h, '.cnt');
        let on = new Set(), one = null;
        const draw = () => {
          pls.forEach((p) => p.classList.toggle('off', one ? p.dataset.i !== 'line' : !on.has(p.dataset.i)));
          flat.classList.toggle('off', !one); if (one) flat.style.background = one;
          bi.forEach((b) => b.setAttribute('aria-pressed', String(!one && on.has(b.dataset.i)))); bo.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.o === one)));
          cnt.textContent = one ? 'One colour and the line' : on.size === 1 ? '1 ink' : on.size + ' inks';
        };
        const slip = (x, y) => pls.forEach((p, i) => { const a = (i - 3) * 13; p.style.transform = x || y ? `translate(${x * a}px,${y * a}px)` : ''; });
        const full = () => { on = new Set(INK.map((k) => k[0])); one = null; };
        const single = (hex) => { one = hex; slip(0, 0); draw(); h.say('The same drawing in ' + ONE.find((o) => o[1] === hex)[0] + ', for vinyl, thread or a sticker.'); };
        bi.forEach((b) => b.addEventListener('click', () => { if (one) { full(); } else on.has(b.dataset.i) ? on.delete(b.dataset.i) : on.add(b.dataset.i); draw(); }));
        bo.forEach((b) => b.addEventListener('click', () => { one === b.dataset.o ? full() : (one = b.dataset.o); draw(); if (one) single(one); }));
        sheet.addEventListener('pointermove', (e) => {
          if (h.live || one) return; const b = sheet.getBoundingClientRect(); sheet.classList.add('drag');
          slip((e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1);
        });
        sheet.addEventListener('pointerleave', () => { if (!h.live) { sheet.classList.remove('drag'); slip(0, 0); } });
        full(); draw();
        return {
          size(w) { st.classList.toggle('m', w < 600); },
          release() { sheet.classList.remove('drag'); slip(0, 0); if (!one) full(); draw(); },
          reset() { on = new Set(); one = null; sheet.classList.remove('drag'); slip(0, 0); draw(); h.say('A blank sheet. Every ink added is one more to pay for.'); },
          async script() {
            await h.wait(900);
            for (const [i, k] of INK.entries()) {
              const p = pls[i]; p.style.transition = 'none'; p.style.transform = `translate(${i % 2 ? 22 : -22}px,-14px)`; p.offsetWidth; p.style.transition = ''; p.style.transform = '';
              on.add(k[0]); draw(); h.say(k[1] + (i === INK.length - 1 ? ' last, to hold it all together.' : '.')); await h.wait(720);
            }
            await h.wait(1200); h.say('Seven plates, each one a separate layer.'); sheet.classList.add('drag');
            await h.tween(2600, (e, t) => slip(Math.sin(t * Math.PI) * 1, Math.sin(t * Math.PI * 2) * .55)); sheet.classList.remove('drag'); slip(0, 0); await h.wait(700);
            for (const o of ONE) { single(o[1]); await h.wait(1150); }
            full(); draw(); h.say('Same flower either way.'); await h.wait(1400);
          },
        };
      },
    };
  }

  // ---- Wayfinder: your name in the postmark --------------------------------
  {
    const RED = '#860a17';
    KINDS.postmark = {
      label: 'A postcard to stamp with your own postmark',
      hint: 'Your turn. Type your name, then stamp the card.',
      css: `
        .stage{aspect-ratio:1200/826;background:#eed0c5 url(${A}way/card.webp${V}) center/cover;cursor:none;touch-action:manipulation}
        .pm{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;mix-blend-mode:multiply}
        .gh{opacity:0;transition:opacity .2s}.gh.on{opacity:.42}
        .st{animation:hit .26s cubic-bezier(.2,.9,.3,1)}@keyframes hit{from{opacity:0;scale:1.35}}
        .go2{transition:opacity .5s;opacity:0!important}
        form{display:flex;align-items:center;gap:14px;padding:16px 0 2px;font:400 14px/1.3 'IBM Plex Sans',sans-serif;color:#1a1815}
        input{flex:1;min-width:0;max-width:300px;font:400 16px/1.2 'IBM Plex Sans',sans-serif;color:#1a1815;padding:10px 12px;border:1px solid rgba(0,0,0,.28);border-radius:0;background:#fff}
        form button{padding:11px 18px;background:${RED};color:#fff}form button:hover{background:#6c0812}label{color:rgba(0,0,0,.62)}
        @media (max-width:560px){label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}`,
      html: '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.900" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter></svg>',
      after: '<form><label for="nm">Your name</label><input id="nm" maxlength="26" autocomplete="off" spellcheck="false" placeholder="Your name"><button type="submit">Stamp it</button></form>',
      make(h) {
        const st = h.stage, input = $(h, 'input'); let name = '', uid = 0, stamps = [], pos = null;
        const mark = (cls) => {
          const id = 'p' + (++uid), n = (name || 'Your name').toUpperCase(), ini = n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('');
          const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          s.setAttribute('viewBox', '0 0 260 260'); s.setAttribute('class', 'pm ' + cls);
          const esc = (t) => t.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
          s.innerHTML = `<defs><path id="${id}a" d="M36 146A95 95 0 1 1 224 146"/><path id="${id}b" d="M21 146A110 110 0 0 0 239 146"/></defs>
            <g fill="none" stroke="${RED}"><circle cx="130" cy="130" r="126" stroke-width="4"/><circle cx="130" cy="130" r="118" stroke-width="1.500"/><circle cx="130" cy="130" r="82" stroke-width="2"/></g>
            <g fill="${RED}" font-family="'Playfair Display',Georgia,serif" font-weight="700" text-anchor="middle"><text font-size="21" letter-spacing=".6"><textPath href="#${id}a" startOffset="50%">2023 ANNUAL CONFERENCE</textPath></text>
            <text class="nm" font-size="25" letter-spacing="1"><textPath href="#${id}b" startOffset="50%">${esc(n)}</textPath></text><text x="130" y="157" font-size="${ini.length > 1 ? 70 : 82}" letter-spacing="-1">${esc(ini)}</text></g>`;
          if (cls === 'st') s.style.filter = 'url(#ink)';
          return s;
        };
        // the name runs on a curve, so a long one just sets smaller to stay on it
        const fit = (s) => { const t = s.querySelector('.nm'), sz = 25 * Math.min(1, 238 / Math.max(1, t.getComputedTextLength())); t.setAttribute('font-size', Math.max(11, sz)); if (sz < 18) t.setAttribute('letter-spacing', '.3'); };
        const D = () => Math.max(100, h.w * .3);
        const put = (s, x, y, r = 0) => { const d = D(); s.style.width = s.style.height = d + 'px'; s.style.transform = `translate(${x - d / 2}px,${y - d / 2}px) rotate(${r}deg)`; };
        let ghost = null;
        const remake = () => { const on = ghost && ghost.classList.contains('on'); ghost && ghost.remove(); ghost = mark('gh' + (on ? ' on' : '')); st.appendChild(ghost); fit(ghost); if (pos) put(ghost, ...pos); };
        const hover = (x, y) => { pos = [x, y]; ghost.classList.add('on'); put(ghost, x, y); };
        const stamp = (x, y) => {
          const s = mark('st'); st.insertBefore(s, ghost); fit(s); put(s, x, y, (Math.sin(uid * 2.7) * 14)); stamps.push(s);
          if (stamps.length > 5) { const o = stamps.shift(); o.classList.add('go2'); setTimeout(() => o.remove(), 520); }
        };
        const xy = (e) => { const b = st.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        st.addEventListener('pointermove', (e) => { if (!h.live && e.pointerType === 'mouse') hover(...xy(e)); });
        st.addEventListener('pointerleave', () => { if (!h.live) ghost.classList.remove('on'); });
        st.addEventListener('click', (e) => { stamp(...xy(e)); h.say('Stamped. Same ring for everyone, whatever the name.'); });
        input.addEventListener('input', () => { name = input.value; remake(); if (!pos) pos = [h.w * .22, st.clientHeight * .25]; hover(...pos); });
        const spots = [[.2, .24], [.82, .2], [.42, .3], [.8, .7], [.18, .74]]; let sp = 0;
        h.shadowRoot.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const [a, b] = spots[sp++ % 5]; stamp(a * h.w, b * st.clientHeight); });
        const clear = () => { stamps.forEach((s) => s.remove()); stamps = []; };
        remake();
        document.fonts && document.fonts.ready.then(() => ghost && fit(ghost));
        const type = async (t) => { for (let i = 1; i <= t.length; i++) { name = input.value = t.slice(0, i); remake(); await h.wait(85); } };
        return {
          size() { if (pos) put(ghost, ...pos); },
          release() { if (h.typed) { name = input.value = ''; h.typed = false; remake(); clear(); } ghost.classList.remove('on'); },
          reset() { clear(); name = input.value = ''; pos = [h.w * .5, st.clientHeight * .5]; remake(); ghost.classList.remove('on'); h.say('One postmark for all eight speakers.'); },
          async script() {
            h.typed = true; const H = st.clientHeight; await h.wait(900);
            for (const [t, x, y, line] of [['Ada Lee', .2, .25, 'A short name sits on the curve.'], ['Your name here', .8, .22, 'So does a longer one.'], ['Maximiliana Castellanos', .17, .76, 'And a very long one. The ring does the fitting.']]) {
              hover(x * h.w, y * H); await type(t); h.say(line); await h.wait(500);
              const [a, b] = pos; await h.tween(420, (e) => hover(a + (x * h.w - a) * e, b + (y * H - b) * e));
              ghost.classList.remove('on'); stamp(x * h.w, y * H); await h.wait(1500);
            }
            await h.wait(1500);
          },
        };
      },
    };
  }

  // ---- ArtsConnection: the finder ------------------------------------------
  {
    const G = ['Pre-K', 'K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
    const BAND = { 'Pre-K': [0, 0], 'K to 2': [1, 3], '3 to 5': [4, 6], '6 to 8': [7, 9], '9 to 12': [10, 13] };
    const ART = { Dance: '#6e3f6f', Music: '#e8b84f', Theater: '#a5d0d3', 'Visual & Media': '#3a7378' };
    const R = [
      ['Dance', 'Creative Movement', 'Pre-K', '2', '10 to 20', 1], ['Dance', 'Hip-Hop Dance', '3', '12', '10 to 20', 0], ['Dance', 'Culturally Specific Dance Forms', '2', '12', '10 to 30', 1],
      ['Dance', 'Dance & Storytelling', 'K', '5', '10', 1], ['Dance', 'Choreography Lab', '6', '12', '15 to 30', 0],
      ['Music', 'Steelpan Ensemble', '4', '12', '15 to 30', 0], ['Music', 'Rhythm & Percussion', 'K', '5', '10 to 20', 1], ['Music', 'Songwriting Workshop', '6', '12', '10 to 15', 1], ['Music', 'Music & Movement', 'Pre-K', '3', '10 to 15', 1],
      ['Theater', 'Story Theater', 'K', '5', '10 to 20', 1], ['Theater', 'Playwriting', '6', '12', '15 to 20', 1], ['Theater', 'Shakespeare in the Classroom', '6', '12', '15 to 30', 1], ['Theater', 'Puppetry', 'K', '5', '10', 1],
      ['Visual & Media', 'Murals & Public Art', '3', '12', '15 to 30', 1], ['Visual & Media', 'Printmaking', 'K', '8', '10 to 15', 1], ['Visual & Media', 'Digital Photography', '6', '12', '10 to 20', 0],
      ['Visual & Media', 'Animation & Stop Motion', '4', '12', '15 to 20', 0], ['Visual & Media', 'Ceramics & Sculpture', 'K', '12', '10 to 20', 1],
    ];
    const chips = (g, a) => a.map((v) => `<button type="button" class="ch" data-g="${g}" data-v="${v.replace('&', '&amp;')}" aria-pressed="false">${g === 'art' ? `<i style="background:${ART[v]}"></i>` : ''}${v.replace('&', '&amp;')}</button>`).join('');
    KINDS.finder = {
      label: 'The program finder with its filters working',
      hint: 'Your turn. Pick a filter, the list answers straight away.',
      css: `
        .stage{background:#f9f3e7;padding:26px;font:400 14px/1.4 'Atkinson Hyperlegible','IBM Plex Sans',sans-serif;color:#1c3a42;letter-spacing:0;display:grid;grid-template-columns:172px 1fr;gap:26px;align-items:start}
        .f>b{display:block;margin:16px 0 8px}.f>b:first-child{margin-top:0}.f>div{display:flex;flex-wrap:wrap;gap:6px}
        .ch{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:99px;background:#fff;box-shadow:inset 0 0 0 1px #9fb0b0;transition:background .15s,color .15s}
        .ch:hover{box-shadow:inset 0 0 0 1.500px #1c3a42}.ch[aria-pressed=true]{background:#1c3a42;color:#fff;box-shadow:none}.ch i{width:9px;height:10px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
        .clr{margin-top:16px;padding:6px 0;text-decoration:underline;text-underline-offset:3px;color:#28666d}
        .hd{display:flex;align-items:baseline;gap:10px;margin-bottom:14px}.hd strong{font:800 32px/1 'Big Shoulders Display',sans-serif}
        .g{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;align-content:start}
        .c{background:#fff;border-radius:9px;border-top:4px solid var(--c);padding:9px 11px 10px;min-height:74px;box-shadow:0 0 0 1px rgba(28,58,66,.07)}
        .c[hidden]{display:none}.c b{display:block;font-size:14px;line-height:1.2}.c small{display:block;font-size:12.500px;line-height:1.35;color:#4b6066;margin-top:4px}
        .no{display:none;padding:24px 0;color:#4b6066}.none .no{display:block;position:absolute}.res{position:relative}.none .no{top:46px}
        .m.stage{grid-template-columns:1fr;height:auto;padding:18px 14px;gap:18px}.m .g{grid-template-columns:1fr 1fr;align-content:start}.c.more{display:none}.m .f>b{margin:10px 0 6px}`,
      html: `<div class="f"><b>Art form</b><div>${chips('art', Object.keys(ART))}</div><b>Grade band</b><div>${chips('band', Object.keys(BAND))}</div><b>Setting</b><div>${chips('set', ['School day', 'After school'])}</div><button type="button" class="clr">Clear all</button></div>
        <div class="res"><div class="hd"><strong></strong><span></span></div><div class="g">${R.map((r) => `<div class="c" style="--c:${ART[r[0]]}"><b>${r[1].replace('&', '&amp;')}</b><small>Grades ${r[2]} to ${r[3]}<br>${r[5] ? 'School day' : 'After school'}</small></div>`).join('')}</div><div class="no">Nothing matches all of those. Take one filter off.</div></div>`,
      make(h) {
        let small = false; const st = h.stage, ch = $$(h, '.ch'), cs = $$(h, '.c'), big = $(h, '.hd strong'), sm = $(h, '.hd span');
        const on = (g) => ch.filter((c) => c.dataset.g === g && c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.v);
        const draw = () => {
          const a = on('art'), b = on('band'), s = on('set'); let n = 0;
          flip(cs, () => cs.forEach((c, i) => {
            const r = R[i], lo = G.indexOf(r[2]), hi = G.indexOf(r[3]);
            const ok = (!a.length || a.includes(r[0])) && (!b.length || b.some((k) => lo <= BAND[k][1] && hi >= BAND[k][0])) && (!s.length || s.includes(r[5] ? 'School day' : 'After school'));
            c.hidden = !ok; n += ok; c.classList.toggle('more', small && ok && n > 6);
          }));
          big.textContent = n; sm.textContent = (n === 18 ? 'programs' : 'of 18 programs match') + (small && n > 6 ? ', first 6 shown' : ''); st.classList.toggle('none', !n);
          return n;
        };
        const tog = (c, v) => { c.setAttribute('aria-pressed', String(v === undefined ? c.getAttribute('aria-pressed') !== 'true' : v)); return draw(); };
        const get = (v) => ch.find((c) => c.dataset.v === v);
        const clear = () => { ch.forEach((c) => c.setAttribute('aria-pressed', 'false')); draw(); };
        ch.forEach((c) => c.addEventListener('click', () => tog(c))); $(h, '.clr').addEventListener('click', clear); draw();
        return {
          size(w) { st.classList.toggle('m', w < 640); small = w < 640; const g = $(h, '.g'), off = cs.map((c) => c.hidden); g.style.minHeight = ''; cs.forEach((c, i) => { c.hidden = false; c.classList.toggle('more', small && i > 5); }); g.style.minHeight = g.offsetHeight + 'px'; cs.forEach((c, i) => { c.hidden = off[i]; }); draw(); }, release(taken) { if (taken) clear(); }, reset() { clear(); h.say('Everything is on the page from the start.'); },
          async script() {
            await h.wait(1600);
            for (const [v, line] of [['6 to 8', 'A principal with a middle school.'], ['After school', 'Something for after the bell.'], ['Visual & Media', 'Three picks, no Apply button, and a short list.']]) {
              const c = get(v); await h.to(c, 800); await h.press(); tog(c, true); h.say(line); await h.wait(2000);
            }
            await h.wait(1400); await h.to($(h, '.clr'), 700, .3); await h.press(); clear(); await h.wait(900);
          },
        };
      },
    };
  }

  customElements.define('pf-demo', PfDemo);
})();
