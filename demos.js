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
  const A = './demos/', V = '?v=2';
  const KINDS = {};

  const FONTS = { trials: 'JetBrains+Mono:wght@400;500', landing: 'JetBrains+Mono:wght@400;500', finder: 'Atkinson+Hyperlegible+Next:wght@400;600;700;800&family=Big+Shoulders+Display:wght@800;900', contrast: 'Atkinson+Hyperlegible+Next:wght@400;600;700;800&family=Big+Shoulders+Display:wght@800;900' };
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
  const flip = (els, change, k = 1) => {
    const was = new Map(els.map((e) => [e, e.hidden ? null : e.getBoundingClientRect()]));
    change();
    if (REDUCED) return;
    els.forEach((e) => {
      if (e.hidden) return;
      const a = was.get(e), b = e.getBoundingClientRect();
      if (!a) e.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      else if (a.left !== b.left || a.top !== b.top)
        e.animate([{ transform: `translate(${(a.left - b.left) / k}px,${(a.top - b.top) / k}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  };

  // ---- New Craft Society: the capture tool --------------------------------
  // Redrawn state by state from the recording of the shipped tool. Labels in the
  // tool and its panel are copied from that recording.
  {
    // file, x, y, w, h: the arrangement of the board in the recording
    const BOARD = [
      ['vase', 42, 32, 120, 150], ['shell', 200, 0, 95, 92], ['glass', 324, 17, 97, 122], ['mucha', 177, 120, 117, 152],
      ['bouquet', 324, 150, 92, 122], ['photogram', 0, 212, 150, 190], ['poppies', 165, 300, 72, 87], ['fern', 270, 292, 90, 115],
    ];
    const BW = 421, BH = 407, LIFE = 4300;
    const ic = (d) => `<svg viewBox="0 0 18 18">${d}</svg>`;
    const PEN = ic('<path d="M3.500 14.500l.8-3.200 7.800-7.800 2.400 2.400-7.800 7.800z"/>');
    const LINK = ic('<path d="M7.600 10.400a2.600 2.600 0 0 0 3.700 0l2.400-2.400a2.600 2.600 0 0 0-3.700-3.700l-.9.900M10.400 7.600a2.600 2.600 0 0 0-3.700 0L4.300 10a2.600 2.600 0 0 0 3.700 3.700l.9-.9"/>');
    KINDS.capture = {
      label: 'A working model of the New Craft Society capture tool',
      hint: 'Your turn. Drag a box around anything on the board.',
      css: `
        .stage{height:580px;background:#f2f2f2;font-family:-apple-system,BlinkMacSystemFont,Inter,'IBM Plex Sans',sans-serif;color:#1d1d1b;letter-spacing:0;outline:none}
        .board{position:absolute;transform-origin:0 0}.board img{position:absolute;pointer-events:none;object-fit:cover}
        .stage.aim{cursor:crosshair;touch-action:none}
        svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.500;stroke-linecap:round;stroke-linejoin:round}
        .dim{position:absolute;inset:0;z-index:28;background:rgba(0,0,0,0);pointer-events:none;transition:background .2s}
        .aim .dim{background:rgba(0,0,0,.34)}.aim.sel .dim{background:none;transition:none}
        .mq{position:absolute;z-index:29;border:1.500px solid #3f8ae0;background:rgba(150,185,235,.42);box-shadow:0 0 0 2000px rgba(0,0,0,.55);display:none;pointer-events:none}
        .sel .mq{display:block}
        .tip{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:32;background:rgba(38,38,38,.9);color:#fff;border-radius:7px;
          padding:6px 12px;font-size:12px;white-space:nowrap;opacity:0;transition:opacity .2s;pointer-events:none}.aim .tip{opacity:1}
        .tool{position:absolute;right:36px;bottom:44px;z-index:27;width:46px;border-radius:14px;background:#ebe7de;overflow:hidden;
          box-shadow:0 12px 28px rgba(40,36,24,.22),0 2px 6px rgba(40,36,24,.08);transition:width .34s cubic-bezier(.3,1.1,.4,1),opacity .2s}
        .tool.open{width:226px}.panel-on .tool{opacity:0;pointer-events:none}
        .grip{height:0;display:grid;place-items:center;transition:height .3s}.grip::after{content:'';width:28px;height:3px;border-radius:2px;background:#c5c0b4;opacity:0;transition:opacity .2s}
        .tool.has.open .grip{height:14px}.tool.has.open .grip::after{opacity:1}
        .rows{padding:0 6px}.has .rows{padding-top:7px}.has.open .rows{padding-top:0}
        .row{display:block;width:100%;height:34px;margin-bottom:6px;border-radius:9px;background:#fff center/cover;box-shadow:0 0 0 1px rgba(255,255,255,.9),0 0 0 1.500px rgba(0,0,0,.05);animation:in .34s cubic-bezier(.2,.8,.2,1)}
        @keyframes in{from{height:0;margin-bottom:0;opacity:0}}
        .bar{display:flex;justify-content:flex-end;align-items:center;height:46px;width:226px;float:right;padding:0 5px}
        .bar span{width:40px;height:36px;display:grid;place-items:center;color:#5f5b50;opacity:0;transition:opacity .2s}
        .bar .dv{width:1px;height:20px;background:#d3cec2;margin:0 0 0 6px}
        .open .bar span{opacity:1;transition-delay:.08s}
        .plus{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;margin-left:6px;transition:background .15s}
        .open .plus{background:#dad6cb}.plus svg{width:18px;height:18px;stroke:#23221d}
        .stk{position:absolute;right:36px;bottom:102px;z-index:25;display:flex;flex-direction:column-reverse;gap:14px;pointer-events:none}
        .rc{width:226px;height:152px;border-radius:14px;background:#fff center/cover;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.05),0 14px 32px rgba(30,28,20,.26);
          transform-origin:calc(100% - 23px) 100%;transition:transform .45s cubic-bezier(.5,0,.2,1),opacity .35s .1s;animation:pop .32s cubic-bezier(.2,1.1,.4,1)}
        @keyframes pop{from{transform:translateY(16px) scale(.94);opacity:0}}
        .rc.file{transform:scale(.15);opacity:0}
        .pane{position:absolute;right:0;top:0;bottom:0;width:304px;z-index:40;background:#fdfdfd;box-shadow:-2px 0 0 rgba(0,0,0,.06),-10px 0 34px rgba(30,28,20,.12);border-radius:12px 0 0 0;
          transform:translateX(106%);visibility:hidden;transition:transform .4s cubic-bezier(.2,.8,.2,1),visibility 0s .4s;overflow:auto;overscroll-behavior:contain;padding:0 18px 12px;font-size:13px;line-height:1.4}
        .panel-on .pane{transform:none;visibility:visible;transition:transform .4s cubic-bezier(.2,.8,.2,1)}
        .pane::before{content:'';display:block;flex:none;width:34px;height:3px;border-radius:2px;background:#d9d9d7;margin:4px auto 0}
        .top{display:flex;align-items:center;gap:6px;height:46px;margin:0 -8px 4px}.top .sp{flex:1}
        .ib{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;color:#33322f}.ib:hover{background:#f0f0ee}
        .pill{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:99px;box-shadow:inset 0 0 0 1px #dededb;font-size:12.500px;font-weight:600;background:#f4f4f3;white-space:nowrap}
        .pill svg{width:13px;height:13px}
        .lab{font-size:11px;letter-spacing:.09em;color:#6b6b68;font-weight:600;margin:12px 0 7px}
        .proc{text-align:left;display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border-radius:12px;background:#efefee;box-shadow:inset 0 0 0 1px #dfdfdd}
        .proc i,.th{border-radius:7px;background:#fff center/cover;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}.proc i{width:38px;height:30px;flex:none}
        .pane b{font-weight:600;font-size:13.500px;display:block}.pane small{font-size:12px;color:#6b6b68}
        .on{margin-left:auto;width:8px;height:8px;border-radius:50%;background:#2fb24c;flex:none}
        .tree{margin:10px 0 0 8px;padding-left:12px;border-left:1px solid #dcdcda}
        .ses{display:block;width:100%;padding:11px 12px 12px;border-radius:14px;background:#efefee;box-shadow:inset 0 0 0 1px #dfdfdd}.ses:hover,.ses.hv{box-shadow:inset 0 0 0 1px #8d8d8a}
        .ses span{display:flex;align-items:center;gap:8px}.ses small{margin-left:auto}.ses .on{margin:0}
        .ths{display:flex;gap:7px;margin-top:9px}.th{flex:1;height:74px;min-width:0}
        .home{min-height:calc(100% - 7px);display:flex;flex-direction:column}.home>*{flex:none}.sea{margin:auto -8px 0;display:flex;align-items:center;gap:14px;height:46px;padding:0 6px;border-radius:14px;background:#efefee;box-shadow:inset 0 0 0 1px #dfdfdd;color:#6b6b68}
        .sea span{display:flex;gap:12px;padding:8px 11px;border-radius:10px;background:#e2e2e0;color:#33322f}
        .old{padding:11px 2px 0;display:flex;justify-content:space-between;gap:8px}
        .hd{display:flex;align-items:flex-start;gap:6px;margin-bottom:10px}.hd div{flex:1;min-width:0}.hd small{font-size:11px;line-height:1.3;display:block}.hd .pill{height:27px;padding:0 9px;border-radius:9px;font-size:12px}
        .pic{height:186px;border-radius:12px;background:#f2f2f2 center/contain no-repeat;box-shadow:inset 0 0 0 1px #dfdfdd}
        .cm{color:#6b6b68}.drg{font-size:11px;color:#767673;margin:6px 0 10px}
        .wh{display:flex;align-items:center;gap:12px;color:#6b6b68}.wh .lab{flex:1;margin:0}
        .txt{margin:4px 0 0}.pane form{display:flex;gap:8px;margin-top:8px}
        .pane input{flex:1;min-width:0;font:inherit;font-size:13px;padding:8px 11px;border:1px solid #cfcfcc;border-radius:9px;background:#fff;color:inherit}
        .pane form button{padding:0 14px;height:34px;border-radius:99px;background:#15150f;color:#fff;font-weight:600;font-size:12.500px}
        .rel{display:flex;gap:7px}.rel .th{flex:0 0 78px;height:62px}
        button.proc:hover b,button.proc.hv b{text-decoration:underline;text-underline-offset:3px}
        .full{position:absolute;inset:0;z-index:45;background:#151410;color:#e9e7e1;font-size:13px;line-height:1.4;display:flex;flex-direction:column;visibility:hidden;opacity:0;
          clip-path:inset(0 0 0 calc(100% - 304px));transition:clip-path .5s cubic-bezier(.3,.8,.2,1),opacity .2s,visibility 0s .5s}
        .full-on .full{visibility:visible;opacity:1;clip-path:inset(0);transition:clip-path .5s cubic-bezier(.3,.8,.2,1),opacity .2s}
        .full .top{flex:none;margin:0;padding:0 10px}.full .ib{color:#c9c7c0}.full .ib:hover{background:#282725}.full .pill{background:#1b1a16;box-shadow:inset 0 0 0 1px #33322d;color:#e9e7e1}
        .body{flex:1;min-height:0;position:relative;overflow:auto;overscroll-behavior:auto;scrollbar-width:thin;scrollbar-color:#3a3934 transparent}
        .tabs{flex:none;height:56px;border-top:1px solid #1f1e1a;display:flex;align-items:center;justify-content:center;gap:8px}
        .tabs>div{display:flex;gap:2px;padding:4px;border-radius:99px;background:#1b1a16;box-shadow:inset 0 0 0 1px #2f2e29}
        .tabs button{display:flex;align-items:center;gap:7px;height:30px;padding:0 11px;border-radius:99px;font-size:12.500px;font-weight:600;color:#e9e7e1}.tabs button:hover{background:#22211d}
        .tabs svg{width:14px;height:14px}.tabs button[aria-pressed=true]{background:#282725}.tabs.sm button:not([aria-pressed=true]) span{display:none}
        .tabs .fs{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#1b1a16;box-shadow:inset 0 0 0 1px #2f2e29}
        .tl{width:min(690px,100% - 48px);margin:0 auto;padding:6px 0 30px}.sn{display:grid;grid-template-columns:minmax(0,1fr) 206px;column-gap:44px;align-items:center;margin-bottom:22px}
        .sn h4{grid-column:1/-1;font-size:12px;font-weight:400;color:#a5a39c;letter-spacing:.03em;margin:0 0 7px}.sn h4 b{color:#f1efe9;font-weight:600;margin-right:8px}
        .bxs{border-radius:12px;background:#1b1b19;box-shadow:inset 0 0 0 1px #24241f;overflow:hidden}.bxs img{display:block;width:100%;border-radius:4px}
        .bxs.one img{border-radius:12px}.bxs.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px}.bxs.st{display:flex;gap:10px;padding:8px 10px 10px;overflow-x:auto;scrollbar-width:none}
        .bxs figure{margin:0;flex:0 0 31%;font-size:10px;color:#96948c}.bxs figure img{height:86px;object-fit:cover;margin-top:3px}
        .nte{position:relative;font-size:12.500px;color:#a5a39c}.nte::before{content:'';position:absolute;right:calc(100% + 6px);top:50%;width:32px;border-top:1px dashed #3a3934}
        .nte button{color:#a5a39c;font-size:12.500px;padding:6px 0}.nte button:hover{color:#f1efe9}
        .nte input{width:100%;font:inherit;font-size:13px;color:#f1efe9;background:#1b1a16;border:1px solid #4a4842;border-radius:8px;padding:8px 10px}
        .sum{border:1px solid #2b2a26;border-radius:6px;padding:12px 13px;color:#dddbd4}.sum b{display:block;font-size:10.500px;line-height:1.3;letter-spacing:.09em;font-weight:500;color:#b5b3ab;margin-bottom:6px}
        .sum p{position:relative;padding-left:12px;margin-top:5px;line-height:1.38}.sum p::before{content:'';position:absolute;left:1px;top:.6em;width:3px;height:3px;border-radius:50%;background:#77756d}
        .mb{padding:4px 14px 24px}.mb>div:first-child{font-size:11px;letter-spacing:.1em;color:#8f8d85;margin-bottom:12px}.mb>div:first-child b{color:#dddbd4;font-weight:600;padding-right:10px;margin-right:10px;border-right:1px solid #3a3934}
        .mb>div:first-child span{letter-spacing:.03em}.mas{columns:4;column-gap:9px}.mi{position:relative;break-inside:avoid;margin-bottom:9px;border-radius:9px;overflow:hidden}.mi img{display:block;width:100%}
        .mi::after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 25%,rgba(12,11,8,.88));opacity:0;transition:opacity .2s}.mi span{position:absolute;left:11px;bottom:9px;z-index:1;opacity:0;transition:opacity .2s;font-size:11.500px;line-height:1.35;color:#c5c3bc}
        .mi b{display:block;color:#fff;font-weight:600}.mi:hover::after,.mi:hover span,.mi.hv::after,.mi.hv span{opacity:1}
        .cv{position:absolute;inset:0;overflow:hidden;background:#191917 radial-gradient(circle,#2b2b28 1px,transparent 1.300px) 0 0/18px 18px;cursor:grab}
        .wd{position:absolute;left:0;top:0;transform-origin:0 0}.gp{position:absolute;padding:12px;border-radius:12px;border:1px dashed transparent}.gp:hover,.gp.hv{border-color:#45443e}
        .gp em{position:absolute;left:0;bottom:calc(100% + 7px);font-style:normal;font-size:12px;font-weight:600;color:#2a2824;background:#e6e1da;border-radius:99px;padding:4px 11px;white-space:nowrap;opacity:0;transition:opacity .2s}.gp:hover em,.gp.hv em{opacity:1}
        .gp div{display:grid;gap:8px}.gp img{display:block;width:124px;height:84px;object-fit:cover;border-radius:6px;position:relative;touch-action:none;cursor:grab}.gp img.up{z-index:3;box-shadow:0 14px 30px rgba(0,0,0,.6);cursor:grabbing}
        .zm{position:absolute;right:12px;bottom:12px;display:flex;align-items:center;border-radius:9px;background:#1b1a16;box-shadow:inset 0 0 0 1px #2f2e29;font-size:11.500px;color:#b5b3ab}.zm button{display:grid;place-items:center;width:32px;height:30px;font-size:15px;color:#c9c7c0}.zm span{min-width:34px;text-align:center}
        .s .tl{width:auto;margin:0 14px}.s .sn{grid-template-columns:1fr;margin-bottom:26px}.s .nte{margin-top:9px}.s .nte::before{display:none}.s .mas{columns:2}.s .full{clip-path:inset(0 0 0 calc(100% - 286px))}.s.full-on .full{clip-path:inset(0)}
        [hidden]{display:none!important}
        .ky{display:flex;align-items:center;gap:12px;margin-top:12px;font:400 14px/1.3 'IBM Plex Sans',sans-serif;color:rgba(0,0,0,.62)}
        .keys{display:flex;gap:5px}.keys i{font:500 13px/1 'IBM Plex Sans',sans-serif;color:#1a1815;width:34px;height:34px;display:grid;place-items:center;border-radius:8px;background:#fff;
          box-shadow:0 0 0 1px rgba(0,0,0,.14),0 2px 0 rgba(0,0,0,.14);transition:transform .1s,box-shadow .1s,background .1s}
        .keys.hit i,.keys:active i{transform:translateY(2px);box-shadow:0 0 0 1px rgba(0,0,0,.18);background:#e6e1d6}
        .s .tool,.s .stk{right:14px}.s .pane{width:286px}.s .rc{width:186px;height:126px}`,
      html: `<div class="board"></div><div class="stk"></div><div class="dim"></div><div class="mq"></div><div class="tip">drag to capture &middot; space = whole display &middot; esc = cancel</div>
        <div class="tool"><div class="grip"></div><div class="rows"></div><div class="bar">
          <span aria-hidden="true">${PEN}</span><span aria-hidden="true">${ic('<circle cx="9" cy="9" r="4.800"/><path d="M9 2.200v3.200M9 12.600v3.200M2.200 9h3.200M12.600 9h3.200"/>')}</span>
          <span aria-hidden="true">${ic('<circle cx="8" cy="8" r="4.600"/><path d="M11.500 11.500L15 15"/>')}</span><span aria-hidden="true">${ic('<path d="M6.700 6.700a2.400 2.400 0 1 1 3.400 2.300c-.8.4-1.100.9-1.100 1.700M9 13.500v.1"/>')}</span><span class="dv"></span>
          <button type="button" class="plus" aria-label="New capture">${ic('<path d="M9 3.500v11M3.500 9h11"/>')}</button></div></div>
        <div class="pane"><div class="home"><div class="top"><button type="button" class="ib x" aria-label="Close">${ic('<path d="M4.500 4.500l9 9M13.500 4.500l-9 9"/>')}</button><span class="sp"></span><span class="pill">+ New process</span></div>
            <div class="lab" style="margin-top:0">CURRENT PROCESS</div><button type="button" class="proc go" aria-label="Open the Landing process"><i class="t0"></i><span><b>Landing</b><small>21 sessions &middot; Today, 1:20 AM</small></span><span class="on"></span></button>
            <div class="tree"><button type="button" class="ses"><span><b>Capture</b><small>1:20 AM</small><i class="on"></i></span><div class="ths"></div></button>
              <div class="old"><span><b>Untitled figma</b><small>2 captures &middot; 5:54 PM&ndash;5:55 PM &middot; Google Chrome</small></span><small>Aug&nbsp;26</small></div>
              <div class="old"><span><b>Google chrome</b><small>1 capture &middot; 3:19 AM &middot; Google Chrome</small></span><small>Aug&nbsp;26</small></div></div>
            <div class="lab">ALL PROCESSES</div><button type="button" class="proc go" style="background:none;box-shadow:none;padding:0" aria-label="Open Landing, 21 sessions"><i class="t0"></i><span><b>Landing</b><small>21 sessions</small></span></button><div class="sea"><span>${ic('<path d="M2.500 5a1 1 0 0 1 1-1h3.300l1.600 1.800h6.100a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/>')}${ic('<circle cx="9" cy="9" r="6.300"/><path d="M11.800 6.200L10 10l-3.800 1.800L8 8z"/>')}</span>Search anything</div></div>
          <div class="det" hidden><div class="top"><button type="button" class="ib x" aria-label="Close">${ic('<path d="M4.500 4.500l9 9M13.500 4.500l-9 9"/>')}</button><button type="button" class="pill bk" aria-label="Back to processes">${ic('<path d="M10 4L5 9l5 5"/>')}${ic('<path d="M3 8.500L9 3.500l6 5M4.800 7.500V14h8.400V7.500M7.600 14v-3.600h2.800V14"/>')}</button><span class="sp"></span><span class="pill">${ic('<rect x="4" y="8" width="10" height="7" rx="1.500"/><path d="M6.200 8V6a2.800 2.800 0 0 1 5.600 0v2"/>')}Share as</span><span class="ib" aria-hidden="true">${LINK}</span></div>
            <div class="hd"><div><b>capture</b><small>CAPTURE &middot; 1:19 AM &middot; Aug 28 &middot; 5:18 AM</small></div><span class="pill">Iteration &#9662;</span><span class="pill">Iteration &#9662;</span></div>
            <div class="pic"></div><div class="drg">Drag the image out to Figma or Claude</div>
            <div class="wh"><div class="lab">WHY IT&rsquo;S HERE</div>${PEN}<span>&hellip;</span></div><p class="txt">A capture from this flow &mdash; the AI&rsquo;s &ldquo;why it&rsquo;s here&rdquo; summary lands in this space once analysis runs.</p>
            <div class="lab">COMMENTS</div><div class="cm">No comments yet &mdash; be the first.</div><form><input aria-label="Add a comment" placeholder="Add a comment&hellip;" autocomplete="off" maxlength="80"><button type="submit">Comment</button></form>
            <div class="lab">RELATED CARDS</div><div class="rel"></div></div></div>
        <div class="full" role="group" aria-label="The Landing process"><div class="top"><button type="button" class="ib fx" aria-label="Close">${ic('<path d="M4.500 4.500l9 9M13.500 4.500l-9 9"/>')}</button><button type="button" class="pill hm" aria-label="Back to processes">${ic('<path d="M10 4L5 9l5 5"/>')}${ic('<path d="M3 8.500L9 3.500l6 5M4.800 7.500V14h8.400V7.500M7.600 14v-3.600h2.800V14"/>')}</button><button type="button" class="ib sh" aria-label="Shrink back to the panel">${ic('<path d="M3.500 6.500v-3h3M11.500 3.500h3v3M14.500 11.500v3h-3M6.500 14.500h-3v-3"/>')}</button><span class="sp"></span><span class="pill">${ic('<rect x="4" y="8" width="10" height="7" rx="1.500"/><path d="M6.200 8V6a2.800 2.800 0 0 1 5.600 0v2"/>')}Share as</span><span class="ib" aria-hidden="true">${LINK}</span></div>
          <div class="body"></div><div class="tabs"><div><button type="button" data-v="tl" aria-label="Timeline">${ic('<path d="M3.500 5.500h11M3.500 9h11M3.500 12.500h11"/>')}<span>Timeline</span></button><button type="button" data-v="mb" aria-label="Moodboard">${ic('<path d="M2.500 5a1 1 0 0 1 1-1h3.300l1.600 1.800h6.100a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/>')}<span>Moodboard</span></button><button type="button" data-v="cv" aria-label="Canvas">${ic('<path d="M7 3.500l-1.500 11M12.500 3.500L11 14.500M3.500 7h11.500M3 11.500h11.500"/>')}<span>Canvas</span></button></div><span class="fs" aria-hidden="true">${ic('<circle cx="8" cy="8" r="4.600"/><path d="M11.500 11.500L15 15"/>')}</span></div></div>`,
      after: '<div class="ky"><button type="button" class="keys" aria-label="Capture, Command Shift 2"><i>&#8984;</i><i>&#8679;</i><i>2</i></button><span>The hotkey. Press it, then drag.</span></div>',
      make(h) {
        const st = h.stage, board = $(h, '.board'), mq = $(h, '.mq'), tool = $(h, '.tool'), rows = $(h, '.rows'), stk = $(h, '.stk'),
          keys = $(h, '.keys'), pane = $(h, '.pane'), home = $(h, '.home'), det = $(h, '.det'), form = $(h, 'form'), full = $(h, '.full'), body = $(h, '.body'), tabs = $(h, '.tabs');
        let k = 1, ox = 0, oy = 0, drag = null, timers = [], caps = [], n = 0;
        const imgs = BOARD.map(([f, x, y, w, hh]) => {
          const i = new Image(); i.src = A + 'ncs/' + f + '.webp' + V; i.alt = '';
          i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${hh}px`; board.appendChild(i); return i;
        });
        const later = (f, ms) => timers.push(setTimeout(f, ms));
        const aim = (on) => { st.classList.toggle('aim', on); if (!on) { st.classList.remove('sel'); drag = null; } };
        const rect = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
        const show = (r) => { st.classList.add('sel'); mq.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; };
        // the capture is a real one: whatever was under the box, drawn to a canvas
        const snap = (r) => {
          const c = document.createElement('canvas'), q = 2, g = c.getContext('2d');
          c.width = r.w * q; c.height = r.h * q; g.scale(q, q); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, r.w, r.h);
          BOARD.forEach((b, i) => {
            const im = imgs[i]; if (!im.naturalWidth) return;
            const w = b[3], hh = b[4], z = Math.max(w / im.naturalWidth, hh / im.naturalHeight), sw = w / z, sh = hh / z;
            g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, ox + b[1] * k - r.x, oy + b[2] * k - r.y, w * k, hh * k);
          });
          return { src: c.toDataURL('image/jpeg', .88), n: ++n };
        };
        const bg = (e, c) => { e.style.backgroundImage = `url(${c.src})`; return e; };
        const thumb = (c, open) => { const e = document.createElement(open ? 'button' : 'span'); e.className = 'th'; if (open) { e.type = 'button'; e.setAttribute('aria-label', 'Open capture ' + c.n); e.addEventListener('click', () => detail(c)); } return bg(e, c); };
        const file = (cap) => {
          caps.push(cap); if (caps.length > 4) caps.shift();
          const b = document.createElement('button'); b.type = 'button'; b.className = 'row'; bg(b, cap);
          b.setAttribute('aria-label', 'Open the panel at capture ' + cap.n); b.addEventListener('click', () => { h.fresh(); panel(); });
          rows.appendChild(b); while (rows.children.length > 4) rows.firstChild.remove();
          tool.classList.add('has');
        };
        const capture = (r) => {
          aim(false);
          const cap = snap(r), c = document.createElement('div'); c.className = 'rc'; bg(c, cap); stk.appendChild(c);
          h.say('Saved. The receipt says so and asks for nothing.');
          later(() => { c.classList.add('file'); file(cap); }, LIFE);
          later(() => flip([...stk.children].filter((e) => e !== c), () => c.remove()), LIFE + 460);
        };
        const panel = () => {
          if (!caps.length) return;
          tool.classList.remove('open'); st.classList.add('panel-on'); pane.scrollTop = 0; home.hidden = false; det.hidden = true;
          const last = caps[caps.length - 1]; $$(h, '.t0').forEach((e) => bg(e, last));
          const t = $(h, '.ths'); t.textContent = ''; caps.slice(-3).reverse().forEach((c) => t.appendChild(thumb(c)));
          h.say('The panel opens on the process those captures belong to.');
        };
        const detail = (c) => {
          home.hidden = true; det.hidden = false; pane.scrollTop = 0; bg($(h, '.pic'), c); $(h, '.cm').textContent = 'No comments yet \u2014 be the first.';
          const rel = $(h, '.rel'); rel.textContent = ''; caps.slice(0, 3).forEach((x) => rel.appendChild(thumb(x, true)));
          h.say('One capture, with a space held for the summary.');
        };
        const shut = () => st.classList.remove('panel-on', 'full-on');
        // ---- the whole process: timeline, moodboard, canvas ----
        // Sessions from before today are composed from the same eight images, and
        // each change summary describes what differs between those two boards.
        let past = null, notes = {}, zoom = 1, pan = [0, 0];
        const comp = (w, hh, list) => {
          const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * 2; c.height = hh * 2; g.scale(2, 2); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, hh);
          list.forEach(([f, x, y, iw, ih]) => { const im = imgs[BOARD.findIndex((b) => b[0] === f)], z = Math.max(iw / im.naturalWidth, ih / im.naturalHeight), sw = iw / z, sh = ih / z; g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, iw, ih); });
          return { src: c.toDataURL('image/jpeg', .88) };
        };
        const sessions = () => {
          if (!past) {
            const four = ['poppies', 'fern', 'photogram', 'vase'], asp = (f) => { const i = imgs[BOARD.findIndex((b) => b[0] === f)]; return i.naturalWidth / i.naturalHeight; };
            const at = (names) => BOARD.filter((b) => names.includes(b[0])).map(([f, x, y, w, hh]) => [f, 12 + x * .48, 10 + y * .48, w * .48, hh * .48]);
            let x = 14; const row = four.map((f) => { const w = 108 * asp(f), o = [f, x, 56, w, 108]; x += w + 20; return o; });
            past = [
              { n: 'Iteration #20', d: 'Aug 26', lab: 'Untitled figma', t: '5:54 PM', caps: [comp(226, 216, at(four)), comp(226, 216, at([...four, 'shell', 'glass', 'mucha']))],
                sum: ['FROM ONE ROW TO A CLUSTER', 'Pink photogram enlarged, now anchoring the lower left', 'Even row broken into staggered heights', 'Three images added: a shell, a red glass vase, a floral panel'] },
              { n: 'Iteration #19', d: 'Aug 26', lab: 'Google chrome', t: '3:19 AM', caps: [comp(x - 6, 220, row)],
                sum: ['FROM SINGLE IMAGES TO ONE ROW', 'Same four plant studies, now on one board', 'All set to one height with even gaps', 'Light gray background carries over'] },
              { n: 'Research', d: 'Aug 25', lab: 'Research', t: '4:02 PM', caps: four.map((f) => comp(170, 120, [[f, 85 - 50 * asp(f), 10, 100 * asp(f), 100]])) },
            ];
          }
          return [{ n: 'Iteration #21', d: 'Aug 28', lab: 'Capture', t: '1:19 AM', caps, pend: true }, ...past];
        };
        const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
        const pic = (c) => { const i = new Image(); i.src = c.src; i.alt = ''; i.draggable = false; return i; };
        const note = (s) => {
          const n = el('div', 'nte');
          if (s.sum) { n.className = 'nte sum'; n.append(el('b', '', s.sum[0]), ...s.sum.slice(1).map((x) => el('p', '', x))); return n; }
          if (s.pend) { n.textContent = 'Change summary pending \u2014 it appears after this capture syncs.'; return n; }
          const b = el('button', '', notes[s.n] || '+ Add note'); b.type = 'button'; n.append(b);
          b.addEventListener('click', () => {
            const f = el('input'); f.value = notes[s.n] || ''; f.maxLength = 90; f.setAttribute('aria-label', 'Note'); b.replaceWith(f); f.focus({ preventScroll: true });
            const save = () => { if (!f.isConnected) return; notes[s.n] = f.value.trim(); b.textContent = notes[s.n] || '+ Add note'; f.replaceWith(b); };
            f.addEventListener('blur', save); f.addEventListener('keydown', (e) => { if (e.key === 'Enter') f.blur(); e.stopPropagation(); });
          });
          return n;
        };
        const place = () => { const w = $(h, '.wd'); if (w) { w.style.transform = `translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`; $(h, '.zm span').textContent = Math.round(zoom * 100) + '%'; } };
        const VIEWS = {
          tl() {
            const t = el('div', 'tl'); let no = 30 + caps.length;
            sessions().forEach((s) => {
              const r = el('div', 'sn'), hd = el('h4'), k = s.caps.length, b = el('div', 'bxs ' + (k === 1 ? 'one' : k === 2 ? 'two' : 'st')); no -= k;
              hd.append(el('b', '', s.n), `${s.d}\u2002GOOGLE CHROME`);
              s.caps.forEach((c, i) => { if (k < 3) return b.append(pic(c)); const f = el('figure', '', String(no + i + 1)); f.append(pic(c)); b.append(f); });
              r.append(hd, b, note(s)); t.append(r);
            });
            body.append(t); h.say('The full process, newest first, with what changed beside it.');
          },
          mb() {
            const m = el('div', 'mb'), hd = el('div'), g = el('div', 'mas'); hd.append(el('b', '', 'LANDING'), el('span', '', 'Moodboard'));
            sessions().forEach((s) => s.caps.forEach((c) => { const i = el('div', 'mi'), l = el('span'); l.append(el('b', '', 'capture'), `${s.lab} \u00b7 ${s.t}`); i.append(pic(c), l); g.append(i); }));
            m.append(hd, g); body.append(m); h.say('The same captures as a moodboard.');
          },
          cv() {
            const v = el('div', 'cv'), w = el('div', 'wd'), z = el('div', 'zm'), sm = st.classList.contains('s'), at = sm ? [[14, 60], [14, 330], [330, 60], [330, 330]] : [[60, 70], [410, 70], [740, 70], [410, 290]];
            sessions().forEach((s, i) => { const g = el('div', 'gp'), q = el('div'); g.style.left = at[i][0] + 'px'; g.style.top = at[i][1] + 'px'; q.style.gridTemplateColumns = `repeat(${Math.min(2, s.caps.length)},124px)`; q.append(...s.caps.map(pic)); g.append(el('em', '', `${s.lab} \u00b7 ${s.caps.length}`), q); w.append(g); });
            const bt = (t, l, d) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', l); b.addEventListener('click', () => { zoom = Math.max(.4, Math.min(1.6, zoom + d)); place(); }); return b; };
            z.append(bt('\u2212', 'Zoom out', -.1), el('span'), bt('+', 'Zoom in', .1)); v.append(w, z); body.append(v); zoom = sm ? .52 : .87; pan = [0, 0]; place();
            let d = null;
            v.addEventListener('pointerdown', (e) => {
              const im = e.target.tagName === 'IMG' ? e.target : null; if (e.button || e.target.closest('.zm') || (!im && e.pointerType !== 'mouse')) return;
              d = { im, x: e.clientX, y: e.clientY, o: im ? [+im.dataset.x || 0, +im.dataset.y || 0] : pan }; v.setPointerCapture(e.pointerId); if (im) im.classList.add('up');
            });
            v.addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (d.im) shift(d.im, d.o[0] + dx / zoom, d.o[1] + dy / zoom); else { pan = [d.o[0] + dx, d.o[1] + dy]; place(); } });
            const up = () => { if (d && d.im) d.im.classList.remove('up'); d = null; }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
            h.say('Or a canvas, with every capture free to move.');
          },
        };
        const shift = (im, x, y) => { im.dataset.x = x; im.dataset.y = y; im.style.transform = `translate(${x}px,${y}px)`; };
        const view = (v) => {
          body.textContent = ''; body.scrollTop = 0; tabs.classList.toggle('sm', v !== 'tl'); $(h, '.fs').hidden = v !== 'mb';
          $$(h, '.tabs [data-v]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); VIEWS[v]();
        };
        const open = () => { st.classList.add('full-on'); view('tl'); };
        const shrink = () => { st.classList.remove('full-on'); };
        $$(h, '.go').forEach((b) => b.addEventListener('click', open)); $$(h, '.tabs [data-v]').forEach((b) => b.addEventListener('click', () => view(b.dataset.v)));
        $(h, '.hm').addEventListener('click', () => { shrink(); panel(); }); $(h, '.sh').addEventListener('click', shrink); $(h, '.fx').addEventListener('click', () => shut());
        full.addEventListener('keydown', (e) => { if (e.key === 'Escape') { shrink(); e.stopPropagation(); } });
        const pt = (e) => { const b = st.getBoundingClientRect(); return [Math.max(0, Math.min(b.width, e.clientX - b.left)), Math.max(0, Math.min(b.height, e.clientY - b.top))]; };
        const arm = () => { h.fresh(); shut(); tool.classList.remove('open'); aim(true); st.focus({ preventScroll: true }); };

        keys.addEventListener('click', arm); $(h, '.plus').addEventListener('click', arm);
        $$(h, '.x').forEach((b) => b.addEventListener('click', shut));
        $(h, '.ses').addEventListener('click', () => detail(caps[caps.length - 1])); $(h, '.bk').addEventListener('click', panel);
        form.addEventListener('submit', (e) => { e.preventDefault(); const i = $(h, 'input'); if (i.value.trim()) { $(h, '.cm').textContent = i.value.trim(); i.value = ''; } });
        tool.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !h.live && !st.classList.contains('aim') && tool.classList.add('open'));
        tool.addEventListener('pointerleave', () => !h.live && tool.classList.remove('open'));
        tool.addEventListener('focusin', () => !h.live && tool.classList.add('open'));
        tool.addEventListener('focusout', () => !h.live && tool.classList.remove('open'));
        st.tabIndex = -1;
        st.addEventListener('keydown', (e) => {
          if (!st.classList.contains('aim')) return;
          if (e.key === 'Escape') { aim(false); e.preventDefault(); }
          if (e.key === ' ') { capture({ x: 0, y: 0, w: h.w, h: st.clientHeight }); e.preventDefault(); }
        });
        st.addEventListener('pointerdown', (e) => {
          if (e.composedPath().some((x) => x === tool || x === pane || x === full)) return;
          if (e.button || (e.pointerType !== 'mouse' && !st.classList.contains('aim'))) return;
          drag = pt(e); st.setPointerCapture(e.pointerId); st.focus({ preventScroll: true });
        });
        st.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const r = rect(drag, pt(e)); if (r.w + r.h > 8) { shut(); st.classList.add('aim'); show(r); }
        });
        st.addEventListener('pointerup', (e) => { if (!drag) return; const r = rect(drag, pt(e)); drag = null; r.w > 24 && r.h > 24 ? capture(r) : aim(false); });
        st.addEventListener('pointercancel', () => aim(false));

        const autoDrag = async (a, b) => {
          keys.classList.add('hit'); h.say('Command, Shift, 2.'); await h.wait(240); keys.classList.remove('hit'); aim(true);
          await h.wait(240); const p = [ox + a[0] * k, oy + a[1] * k], q = [ox + b[0] * k, oy + b[1] * k];
          await h.move(p[0], p[1], 600); h.say('Drag around the thing worth keeping.'); h.cur.classList.add('dn');
          await h.tween(780, (t) => { const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; h.at = c; h.cur.style.transform = `translate(${c[0] - 3}px,${c[1] - 2}px)`; show(rect(p, c)); });
          await h.wait(160); h.cur.classList.remove('dn'); capture(rect(p, q));
        };
        return {
          size(w) {
            const s = w < 600; st.classList.toggle('s', s);
            k = s ? Math.min(1, (w - 28) / BW) : Math.min(1.08, (w - 340) / BW); ox = s ? 14 : 38; oy = s ? 20 : Math.max(16, (st.clientHeight - BH * k) / 2 - 16);
            board.style.transform = `translate(${ox}px,${oy}px) scale(${k})`;
          },
          release() { timers.forEach(clearTimeout); timers = []; stk.textContent = ''; aim(false); keys.classList.remove('hit'); tool.classList.remove('open'); $$(h, '.hv').forEach((e) => e.classList.remove('hv')); h.cur.classList.remove('dn'); },
          reset() { rows.textContent = ''; caps = []; n = 0; notes = {}; tool.classList.remove('has', 'open'); shut(); h.say('At rest it is one small square, over whatever you are working in.'); },
          async script() {
            await h.wait(1000);
            await h.to($(h, '.plus'), 900); tool.classList.add('open'); h.say('Hover, and it opens into its tools.');
            await h.wait(1500); await h.move(h.w * .5, st.clientHeight * .8, 550); tool.classList.remove('open'); await h.wait(400);
            await autoDrag([28, 6], [312, 252]); await h.wait(1300);
            await autoDrag([222, 100], [432, 286]); await h.wait(1500);
            await autoDrag([-8, 200], [286, 412]); await h.wait(1700);
            h.say('Receipts file themselves into a vertical tray.'); await h.wait(LIFE - 500);
            h.say('Three captures, one small stack.'); await h.wait(1000);
            await h.to($(h, '.plus'), 700); tool.classList.add('open'); h.say('Hover again to see what you kept.'); await h.wait(1500);
            await h.to(rows.children[1], 500); await h.press(); panel(); await h.wait(1900);
            const ses = $(h, '.ses'); await h.to(ses, 700); ses.classList.add('hv'); await h.wait(300); await h.press(); ses.classList.remove('hv'); detail(caps[caps.length - 1]);
            await h.wait(2800);
            await h.to($(h, '.bk'), 650); await h.press(); panel(); await h.wait(700);
            const go = $(h, '.go'); await h.to(go, 550); go.classList.add('hv'); await h.wait(250); await h.press(); go.classList.remove('hv'); open(); await h.wait(2300);
            const far = Math.min(body.scrollHeight - body.clientHeight, 420); await h.move(h.w * .5, st.clientHeight * .5, 400); await h.tween(1900, (e) => { body.scrollTop = far * e; }); await h.wait(1500);
            const tab = (v) => $(h, `.tabs [data-v=${v}]`);
            await h.to(tab('mb'), 650); await h.press(); view('mb'); await h.wait(700);
            const mi = $$(h, '.mi')[2]; await h.to(mi, 600); mi.classList.add('hv'); await h.wait(1700); mi.classList.remove('hv');
            await h.to(tab('cv'), 650); await h.press(); view('cv'); await h.wait(700);
            const gp = $$(h, '.gp')[1], im = gp.querySelector('img:last-child'); await h.to(im, 650); gp.classList.add('hv'); await h.wait(300); h.cur.classList.add('dn'); im.classList.add('up');
            const [cx, cy] = h.at, gx = h.w < 600 ? 60 : 130, gy = h.w < 600 ? -70 : 150;
            await h.tween(1000, (e) => { shift(im, gx * e / zoom, gy * e / zoom); h.at = [cx + gx * e, cy + gy * e]; h.cur.style.transform = `translate(${h.at[0] - 3}px,${h.at[1] - 2}px)`; });
            h.cur.classList.remove('dn'); im.classList.remove('up'); gp.classList.remove('hv'); await h.wait(2200); shut(); await h.wait(500);
          },
        };
      },
    };
  }

  // ---- New Craft Society: the early prototypes -----------------------------
  // Five ways to keep something, each as it was first built. The pill follows its
  // SwiftUI source and Smart Drop its Electron source (sizes, colors, timings,
  // labels, the shake); the two cards follow the wireframes; the voice note
  // follows the recording. The voice note is a sample: no microphone is used.
  {
    const ic = (d, w = 1.4) => `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const I = {
      down: ic('<path d="M9 3.500v11M4.500 10L9 14.500 13.500 10"/>', 2), x: ic('<path d="M5 5l8 8M13 5l-8 8"/>'), chk: ic('<path d="M4 9.500l3.500 3.500L14 5.500"/>', 1.8), right: ic('<path d="M3 9h11M10 5l4 4-4 4"/>'),
      pic: ic('<rect x="2.500" y="3.500" width="13" height="11" rx="2"/><path d="M3 12.500l3.500-3.500 3 3 2-2 3.500 3.500"/><circle cx="11.500" cy="7" r=".9"/>'), dev: ic('<rect x="2.500" y="3.500" width="13" height="8.500" rx="1.500"/><path d="M6.500 15h5M9 12v3"/>'),
      grid: ic('<rect x="3" y="3" width="5" height="6.500" rx="1"/><rect x="3" y="12" width="5" height="3" rx="1"/><rect x="10.500" y="3" width="4.500" height="3" rx="1"/><rect x="10.500" y="8.500" width="4.500" height="6.500" rx="1"/>'), ppl: ic('<circle cx="7" cy="6" r="2.500"/><path d="M2.500 15c0-3 2-4.500 4.500-4.500s4.500 1.500 4.500 4.500M11.500 3.700a2.500 2.500 0 0 1 0 4.600M13 10.800c1.700.6 2.500 2 2.500 4.200"/>'),
      area: ic('<path d="M3 6.500V4.500A1.500 1.500 0 0 1 4.500 3h2M11.500 3h2A1.500 1.500 0 0 1 15 4.500v2M15 11.500v2a1.500 1.500 0 0 1-1.500 1.500h-2M6.500 15h-2A1.500 1.500 0 0 1 3 13.500v-2"/>'), rec: ic('<circle cx="9" cy="9" r="6.300"/><circle cx="9" cy="9" r="2.600" fill="currentColor" stroke="none"/>'),
      wand: ic('<path d="M8.500 8.500l6 6M9 2v2.500M9 13.500V16M2 9h2.500M4 4l1.800 1.800M14 4l-1.800 1.800M4 14l1.800-1.800"/>'), say: '<svg viewBox="0 0 18 18"><path d="M3.500 3.500h11a1 1 0 0 1 1 1V11a1 1 0 0 1-1 1H9l-3.500 3v-3h-2a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1z" stroke-width="1.200" stroke-linejoin="round"/></svg>',
      spark: '<svg viewBox="0 0 18 18"><path d="M9 1.500c.7 4.600 2.200 6.200 7 7.500-4.800 1.300-6.300 2.900-7 7.500-.7-4.600-2.200-6.200-7-7.500 4.800-1.300 6.300-2.900 7-7.500z" fill="currentColor"/></svg>',
    };
    const FILES = [['vase', 'bouquet.jpg', 'Still Life', 92, 112], ['fern', 'fern.webp', 'Fern Study', 74, 104], ['poppies', 'poppies.jpeg', 'Poppies', 84, 104]];
    const AT = [[.09, .07], [.05, .5], [.31, .25]], ATS = [[.07, .05], [.05, .4], [.52, .1]];
    const PLACE = [['NCS App redesign', '\u2192 step 5 \u00b7 Modal states', '#4A90D9', 'dev'], ['Dashboard v2', '\u2192 step 4 \u00b7 Grid layout', '#1D9E75', 'grid'], ['Onboarding flow', '\u2192 step 3 \u00b7 CTA copy', '#7F77DD', 'ppl'], ['NCS App redesign', '\u2192 step 6 \u00b7 Nav patterns', '#4A90D9', 'dev']];
    const INTO = ['VISUAL DIRECTION', 'BRAND REFRESH SPRINT', 'DASHBOARD CONCEPTS'];
    const MODES = [
      ['full', '01', 'Full card', 'Pick a picture, or drag around one, to capture it.'], ['note', '02', 'Note first', 'Pick a picture, or drag around one, to capture it.'], ['pill', '03', 'The pill', 'Hover the pill, then pick how to capture.'],
      ['drop', '', 'Smart drop', 'Pick up the files and shake them.'], ['voice', '', 'Voice note', 'Press the rings to start and stop talking.'],
    ];
    const act = (k, c, t) => `<button type="button" class="ac ${c}" data-a="${c}"><kbd>${k}</kbd>${t}</button>`;
    KINDS.trials = {
      label: 'Five early New Craft Society capture prototypes on one desktop',
      hint: 'Pick a version, and try to keep something with it.',
      css: `
        .stage{height:500px;border-radius:14px;background:#3f6db0;color:#3D3D28;font:13px/1.4 -apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;touch-action:pan-y}
        .stage:focus{outline:none}.stage.aim{cursor:crosshair;touch-action:none}.stage svg{width:100%;height:100%;display:block}
        .wall,.grain{position:absolute;inset:0;background:url(${A}trials/desk.webp?v=1) center/cover}.grain{background:url(${A}trials/grain.webp?v=1);mix-blend-mode:overlay;opacity:.55}
        .fi{position:absolute;display:flex;flex-direction:column;align-items:center;gap:7px;padding:7px!important;border-radius:6px;width:124px;text-align:center!important;-webkit-user-select:none}
        .fi img{border:3px solid #fff;object-fit:cover;box-shadow:0 2px 8px rgba(0,0,0,.3);pointer-events:none}.fi span{font-size:12px;font-weight:600;color:#fff;padding:1px 6px;border-radius:4px;text-shadow:0 1px 3px rgba(0,0,0,.6)}
        .fi:focus-visible{outline-color:#fff!important}.m-drop .fi{cursor:grab;touch-action:none}.m-drop .fi.on{background:rgba(20,30,40,.32);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}.m-drop .fi.on span{background:rgba(214,214,210,.85);color:#33332e;text-shadow:none}
        .gh{pointer-events:none;z-index:30;background:none!important;box-shadow:none!important;opacity:.94;transition:none}.gh span{background:#1f5fd0!important;color:#fff!important}.gh.bk{transition:transform .32s ease-out,opacity .32s}
        .bd{position:absolute;z-index:31;pointer-events:none;min-width:19px;height:19px;border-radius:99px;background:#e2353b;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;left:0;top:0}
        .mq{position:absolute;z-index:20;border:1px solid rgba(255,255,255,.95);background:rgba(128,128,128,.34);pointer-events:none;display:none}.mq i{position:absolute;left:100%;top:100%;margin:3px 0 0 5px;font:10px/1.15 -apple-system,sans-serif;color:#fff;text-shadow:0 0 3px #000}.sel .mq{display:block}
        .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:25}
        .cd{position:absolute;left:50%;bottom:26px;width:min(440px,100% - 28px);transform:translate(-50%,16px) scale(.97);opacity:0;visibility:hidden;z-index:22;border-radius:22px;background:#F7F8F0;box-shadow:0 0 0 1px rgba(107,107,72,.16),0 26px 60px rgba(16,20,10,.42);overflow:hidden;font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;transition:transform .32s cubic-bezier(.2,.9,.3,1.1),opacity .2s,visibility 0s .3s}
        .cd.on{transform:translate(-50%,0);opacity:1;visibility:visible;transition:transform .32s cubic-bezier(.2,.9,.3,1.1),opacity .2s}
        .hd{position:relative;display:flex;gap:14px;align-items:center;padding:26px 20px 18px}.hd .sp{position:absolute;left:15px;top:9px;width:11px;height:11px;color:#5a6332}.hd .br{position:absolute;right:18px;top:11px;font-size:10px;letter-spacing:.04em;color:#77775f}
        .tn{flex:none;width:98px;height:60px;border-radius:9px;background:#ddd center/cover}.tt{font-size:14px;font-weight:500}.in{font-size:10.500px;color:#77775f;margin-top:7px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.in svg{width:10px!important;height:10px!important;color:#5a6332}.in b{font-weight:500;color:#4c5526}
        .cd textarea{display:block;width:100%;border:0;border-top:1px solid #e6e7dc;padding:13px 20px;height:76px;resize:none;background:none;font:12.500px/1.5 'JetBrains Mono',ui-monospace,Menlo,monospace;color:#3D3D28;outline-offset:-3px}.cd textarea::placeholder{color:#85856f;opacity:1}.cd textarea:focus-visible{outline:none;box-shadow:inset 0 0 0 1.500px rgba(107,107,72,.32);border-radius:14px 14px 0 0}
        .ft{display:flex;gap:5px 16px;flex-wrap:wrap;padding:9px 14px;background:#F1EFE3;border-top:1px solid #e6e4d6}.ac{display:flex;align-items:center;gap:6px;font-size:10.500px!important;padding:5px 2px!important;color:#5f5f4b!important;border-radius:5px;white-space:nowrap}.ac kbd{font:9px/1 'JetBrains Mono',ui-monospace,Menlo,monospace;min-width:22px;padding:4px 5px;text-align:center;border-radius:4px;background:#fff;box-shadow:0 0 0 1px #dedccd}.ac.save{color:#22220f!important;font-weight:500}.ac.dismiss{margin-left:auto}.ac:hover,.ac.hv{background:#e4e1d0}
        .cd.blank{background:#F3F1E4;border-radius:16px}.cd.blank .hd{display:none}.cd.blank textarea{border:0;height:112px;padding:20px;font-size:14px}.cd.blank textarea::placeholder{color:#3D3D28}.cd.blank .ft{background:none;border:0}
        .pl{position:absolute;left:50%;bottom:44px;width:116px;height:30px;margin-left:-58px;border-radius:15px;background:#EDEAD8;box-shadow:inset 0 0 0 1px rgba(107,107,72,.12),0 4px 12px rgba(20,20,10,.28);z-index:21;overflow:hidden;display:none;transition:width .35s cubic-bezier(.3,1.3,.5,1),height .35s cubic-bezier(.3,1.3,.5,1),margin .35s cubic-bezier(.3,1.3,.5,1),border-radius .35s,box-shadow .3s}
        .m-pill .pl{display:block}.pl.ex{width:270px;height:52px;margin-left:-135px;margin-bottom:-11px;border-radius:26px}.pl.busy{box-shadow:inset 0 0 0 1px rgba(107,107,72,.55),0 4px 12px rgba(20,20,10,.28)}.pl.gone{visibility:hidden}
        .pl>div{position:absolute;inset:0;display:flex;align-items:center;opacity:0;pointer-events:none;transition:opacity .12s}.pl .co{justify-content:center;gap:6px;font-size:11.500px;font-weight:500;opacity:1}.pl .co svg{width:10px}.pl.ex .co{opacity:0}.pl.ex.p-ready .rd,.pl.ex.p-rec .rc,.pl.ex.p-act .at{opacity:1;pointer-events:auto;transition-delay:.12s}
        .gr{flex:none;width:36px;display:grid;grid-template-columns:repeat(2,2.500px);gap:3px;justify-content:center}.gr i{width:2.500px;height:2.500px;border-radius:50%;background:#6B6B48}.sp1{flex:none;width:1px;height:20px;background:rgba(107,107,72,.3)}
        .rd button{flex:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:9.500px;color:#5b5b3c;white-space:nowrap;transition:transform .15s}.rd button svg{width:16px;height:16px}.rd button:hover,.rd button.hv{color:#22220f;transform:scale(1.08)}.rd button:focus-visible{outline-offset:-4px}
        .rc{justify-content:flex-start}.dot{position:relative;width:9px;height:9px;border-radius:50%;background:#3D3D28;margin-left:62px}.dot::after{content:'';position:absolute;inset:-5.500px;border-radius:50%;background:rgba(61,61,40,.18);animation:pu .8s ease-out infinite}@keyframes pu{to{transform:scale(1.5);opacity:0}}.num{margin-left:auto;margin-right:62px;font-size:23px}
        .at .tb{width:44px;height:30px;border-radius:4px;margin-left:10px;background:#d6d1bf center/cover;box-shadow:0 0 0 1px rgba(107,107,72,.25);position:relative;overflow:hidden}.at.pr .tb::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);animation:sh .9s linear infinite}@keyframes sh{from{transform:translateX(-100%)}to{transform:translateX(120%)}}.at em{font-style:normal;margin-left:auto;margin-right:18px;font-size:12.500px;min-width:80px;text-align:right}
        .ty{position:absolute;width:158px;height:158px;border-radius:24px;padding:14px;background:#EDEAD8;box-shadow:0 0 0 .5px rgba(107,107,72,.18),0 8px 32px rgba(20,20,10,.3);z-index:24;display:none;flex-direction:column;gap:9px;overflow:hidden;font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;transition:width .42s cubic-bezier(.34,1.45,.64,1),height .42s cubic-bezier(.34,1.45,.64,1),border-radius .35s}
        .ty.on{display:flex}.ty.z1{width:174px;height:195px;border-radius:22px}.ty.z2{width:188px;height:228px;border-radius:20px}.ty.z3{width:200px;height:258px;border-radius:18px}.ty.zr{width:210px;height:auto;border-radius:20px}
        .tp{display:flex;align-items:center;gap:7px;font-size:11px;font-weight:500}.tp i{width:16px;height:16px;border-radius:4px;background:#3D3D28;color:#EDEAD8;padding:3px}.tp button{margin-left:auto;width:24px;height:24px;margin-block:-4px;margin-right:-5px;color:#77775f;padding:6px}
        .dz{height:72px;border:1px dashed #a29c88;border-radius:8px;background:rgba(192,186,168,.12);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:10px;color:#6B6B48}.dz svg{width:17px;height:17px}.dz.hot{border-style:solid;border-color:#6B6B48;background:rgba(107,107,72,.1)}
        .ls{display:flex;flex-direction:column;gap:6px}.ls:empty{display:none}.tk{display:flex;align-items:center;gap:8px;font-size:10px;color:#5b5b3c}.tk i{width:12px;height:12px;border-radius:50%;border:1.500px solid #C0BAA8;border-top-color:#6B6B48;animation:sp .7s linear infinite;flex:none}.tk.ok i{animation:none;border:1px solid #6B6B48;padding:1.500px}@keyframes sp{to{transform:rotate(360deg)}}
        .so{display:flex;align-items:center;gap:7px;transition:opacity .35s ease-in,transform .42s cubic-bezier(.4,0,1,1)}.so.fly{opacity:0;transform:translateX(56px) scale(.75)}.so>i{flex:none;width:28px;height:22px;border-radius:3px;padding:4px 7px}.so>svg{width:9px!important;height:9px!important;flex:none;color:#8d8871}.ls b{display:block;font-weight:400;font-size:10px;color:#3D3D28;line-height:1.35}.ls small{display:block;font-size:9px;color:#6f6b57;line-height:1.35}
        .rs{display:flex;gap:7px;padding:6px 8px;border-radius:6px;background:rgba(192,186,168,.15);box-shadow:0 0 0 .5px rgba(107,107,72,.25)}.rs>i{flex:none;width:20px;height:17px;border-radius:3px;padding:2.500px 4px}.rs>span{flex:1;min-width:0}.rs>svg{width:10px!important;height:12px!important;flex:none;color:#6B6B48}
        .bt{display:flex;gap:5px}.bt button{flex:1;font-size:10px;padding:6px 0;border-radius:5px;text-align:center;box-shadow:inset 0 0 0 .5px rgba(107,107,72,.4);color:#5b5b3c}.bt button.ok{background:#3D3D28;color:#EDEAD8}.br2{height:1.500px;background:rgba(192,186,168,.5)}.br2 i{display:block;height:100%;background:#6B6B48;transform-origin:0 0}
        .vo{position:absolute;right:46px;bottom:52px;width:58px;height:94px;border-radius:29px;background:#EDEAD8;box-shadow:0 6px 20px rgba(20,20,10,.3);z-index:21;display:none}.m-voice .vo{display:block}
        .ring{position:absolute;left:5px;top:7px;width:48px;height:48px;border-radius:50%}.ring::before{content:'';position:absolute;inset:3px;border-radius:50%;opacity:.12;background:repeating-radial-gradient(circle,#6B6B48 0 .8px,transparent .8px 2.600px);-webkit-mask:radial-gradient(circle,#000 45%,transparent 72%);mask:radial-gradient(circle,#000 45%,transparent 72%);transition:opacity .25s}.ring:hover::before,.ring.hv::before{opacity:.6}.rec .ring::before{opacity:1;animation:br 1.100s ease-in-out infinite alternate}@keyframes br{from{transform:scale(.84)}to{transform:scale(1.08)}}
        .tog{position:absolute;left:15px;bottom:9px;width:28px;height:28px;padding:5px!important}.tog path{fill:none;stroke:#77775f}.open .tog path{fill:#33331f;stroke:#33331f}
        .tr{position:absolute;right:122px;bottom:62px;width:290px;height:236px;border-radius:13px;background:#EAE6D2;box-shadow:0 12px 40px rgba(20,20,10,.36);z-index:20;display:flex;flex-direction:column;opacity:0;visibility:hidden;transform:translateX(16px);transition:transform .3s cubic-bezier(.2,.9,.3,1.1),opacity .2s,visibility 0s .2s}.open .tr{opacity:1;visibility:visible;transform:none;transition:transform .3s cubic-bezier(.2,.9,.3,1.1),opacity .2s}
        .tr p{flex:1;padding:15px 16px;font-size:14px;line-height:1.45;color:#26261a}.tr p.e{color:#7b775f}.tr div{height:42px;border-top:1px solid rgba(107,107,72,.18);display:flex;align-items:center;gap:7px;padding:0 9px 0 15px;font-size:12px}.tr div u{width:6px;height:6px;border-radius:50%;background:#33331f;animation:bl 1s steps(2) infinite}@keyframes bl{50%{opacity:.25}}.tr button{padding:6px 11px;border-radius:99px;font-size:12px;color:#66624c}.tr button.ok{background:#33331f;color:#EDEAD8}.tr button:first-of-type{margin-left:auto}
        .pk{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;font:400 14px/1.3 'IBM Plex Sans',sans-serif}.pk button{padding:9px 14px;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.16);color:rgba(0,0,0,.72)}.pk button i{font-style:normal;color:rgba(0,0,0,.55);margin-right:7px}.pk button:hover{box-shadow:inset 0 0 0 1px rgba(0,0,0,.45)}.pk button[aria-pressed=true]{background:#1a1815;color:#fff;box-shadow:none}.pk button[aria-pressed=true] i{color:rgba(255,255,255,.7)}
        .s.stage{height:480px}.s .cd{bottom:14px}.s .ft{padding:8px 10px;gap:2px 8px}.s .ac.dismiss{margin-left:0}.s .vo{right:14px;bottom:18px}.s .tr{right:14px;bottom:124px;width:calc(100% - 28px);max-width:290px;height:190px}.s .fi{width:104px;padding:5px!important}
        [hidden]{display:none!important}`,
      html: `<div class="wall"></div><div class="grain"></div><div class="fs"></div><div class="mq"><i></i></div><div class="flash"></div>
        <div class="cd" role="group" aria-label="Capture card"><div class="hd"><span class="sp">${I.spark}</span><span class="br">NCS CAPTURE</span><div class="tn"></div><div><div class="tt"></div><div class="in">${I.spark}FILES INTO <b></b></div></div></div><textarea aria-label="Note" maxlength="160"></textarea>
          <div class="ft">${act('&crarr;', 'save', 'SAVE')}${act('&#8984;K', 'reassign', 'REASSIGN')}${act('&#8984;N', 'new', 'NEW PROJECT')}${act('ESC', 'dismiss', 'DISMISS')}</div></div>
        <div class="pl p-ready"><div class="co">${I.spark}NCS Capture</div><div class="rd"><span class="gr">${'<i></i>'.repeat(6)}</span><span class="sp1"></span><button type="button" data-c="area">${I.area}area</button><span class="sp1"></span><button type="button" data-c="video">${I.rec}video</button><span class="sp1"></span><button type="button" data-c="wand">${I.wand}magic wand</button></div>
          <div class="rc"><span class="gr">${'<i></i>'.repeat(6)}</span><span class="sp1"></span><span class="dot"></span><span class="num"></span></div><div class="at"><span class="gr">${'<i></i>'.repeat(6)}</span><span class="sp1"></span><span class="tb"></span><em></em></div></div>
        <div class="ty" role="group" aria-label="Smart drop"><div class="tp"><i>${I.down}</i>smart drop<button type="button" aria-label="Close">${I.x}</button></div><div class="dz">${I.pic}<span></span></div><div class="ls"></div></div>
        <div class="vc"><div class="tr" role="group" aria-label="Transcript"><p></p><div class="vf"></div></div><div class="vo"><button type="button" class="ring" aria-label="Record"></button><button type="button" class="tog" aria-label="Transcript">${I.say}</button></div></div>`,
      after: '<div class="pk" role="group" aria-label="Prototypes">' + MODES.map(([k, n, t]) => `<button type="button" data-m="${k}" aria-pressed="false">${n ? `<i>${n}</i>` : ''}${t}</button>`).join('') + '</div>',
      make(h) {
        const st = h.stage, q = (s) => $(h, s), mq = q('.mq'), cd = q('.cd'), ta = q('.cd textarea'), pl = q('.pl'), ty = q('.ty'), ls = q('.ls'), dz = q('.dz'), vc = q('.vc'), wall = new Image(); wall.src = A + 'trials/desk.webp?v=1';
        let timers = [], mode = 'full', drag = null, grp = null, into = 0, steps = 0, first = true, put = 0, words = null, anim = null;
        const wait = (ms) => new Promise((ok) => timers.push(setTimeout(ok, ms))), clear = () => { timers.forEach(clearTimeout); timers = []; };
        const fs = FILES.map(([f, name, title, w, hh]) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'fi on'; b.innerHTML = `<img src="${A}ncs/${f}.webp${V}" alt="" width="${w}" height="${hh}" draggable="false"><span>${name}</span>`; b.setAttribute('aria-label', name); q('.fs').append(b); return Object.assign(b, { im: b.firstChild, nm: name, tt: title });
        });
        const box = (e) => { const a = e.getBoundingClientRect(), b = st.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
        const rect = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
        const pt = (e) => { const b = st.getBoundingClientRect(); return [Math.max(0, Math.min(b.width, e.clientX - b.left)), Math.max(0, Math.min(b.height, e.clientY - b.top))]; };
        const show = (r) => { st.classList.add('sel'); mq.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; mq.firstChild.innerHTML = Math.round(r.w) + '<br>' + Math.round(r.h); };
        const cover = (g, im, x, y, w, hh) => { if (!im.naturalWidth) return; const z = Math.max(w / im.naturalWidth, hh / im.naturalHeight), sw = w / z, sh = hh / z; g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, hh); };
        const snap = (r) => {                       // what was really under the box
          const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(2, r.w * 2); c.height = Math.max(2, r.h * 2); g.scale(2, 2); g.translate(-r.x, -r.y); cover(g, wall, 0, 0, st.clientWidth, st.clientHeight);
          const hit = fs.filter((f) => { const b = box(f.im); g.fillStyle = '#fff'; g.fillRect(b.x, b.y, b.w, b.h); cover(g, f.im, b.x + 3, b.y + 3, b.w - 6, b.h - 6); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; });
          return { src: `url(${c.toDataURL('image/jpeg', .86)})`, t: hit.length === 1 ? hit[0].tt : hit.length ? hit.length + ' Images' : 'Desktop' };
        };
        const flash = () => q('.flash').animate([{ opacity: .5 }, { opacity: 0 }], { duration: REDUCED ? 1 : 260 });
        const disarm = () => { drag = null; st.classList.remove('aim', 'sel'); pl.classList.remove('gone'); };

        // 01 and 02: the capture is not kept until the card has been answered
        const card = (r) => {
          disarm(); const s = snap(r); flash(); steps = 0; into = 0; q('.tn').style.backgroundImage = s.src; q('.tt').textContent = s.t; q('.in b').textContent = INTO[0]; ta.value = ''; ta.placeholder = mode === 'full' ? 'Write your note here...' : 'NCS Capture'; cd.classList.toggle('blank', mode === 'note'); cd.classList.add('on');
          if (!h.live && mode === 'note' && matchMedia('(hover:hover)').matches) ta.focus({ preventScroll: true });
          h.say(mode === 'full' ? 'A note, and four choices, before the capture is kept.' : 'No picture of what you caught. Only a blank field, waiting for words.');
        };
        const answer = (a) => {
          if (a === 'reassign') { into = (into + 1) % INTO.length; steps++; q('.in b').textContent = INTO[into]; h.say(mode === 'note' ? `Now it files into ${INTO[into].toLowerCase()}. The card never says so.` : 'Now it is asking you to file it, too.'); }
          else if (a === 'new') { steps++; q('.in b').textContent = 'UNTITLED PROJECT'; h.say('Now there is a project to name.'); }
          else { if (ta.value.trim()) steps++; cd.classList.remove('on'); steps++; h.say(a === 'save' ? (steps > 1 ? `Saved, after ${steps} decisions.` : 'Saved, once you answered the card.') : 'Dismissed, and the capture is gone.'); }
        };
        cd.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) answer(b.dataset.a); });
        cd.addEventListener('keydown', (e) => { const m = e.metaKey || e.ctrlKey, a = e.key === 'Escape' ? 'dismiss' : m && e.key === 'k' ? 'reassign' : e.key === 'Enter' && e.target === ta && !e.shiftKey ? 'save' : null; if (a) { e.preventDefault(); e.stopPropagation(); answer(a); } });

        // 03: IndicatorState, ready to recording to processing to saved
        const phase = (p) => { pl.classList.remove('p-ready', 'p-rec', 'p-act'); pl.classList.add('p-' + p); pl.classList.toggle('busy', p !== 'ready'); if (p !== 'ready') pl.classList.add('ex'); };
        const finish = async (s) => {
          phase('act'); const at = q('.at'), em = q('.at em'); at.classList.add('pr'); q('.at .tb').style.backgroundImage = s.src; for (const d of ['.', '..', '...']) { em.textContent = 'processing' + d; await wait(270); }
          at.classList.remove('pr'); em.textContent = 'saved'; h.say('Saved. Then the pill goes quiet, and you have to trust it.'); await wait(1600); phase('ready'); pl.classList.toggle('ex', !h.live && pl.matches(':hover'));
        };
        const shoot = async (k) => {
          if (!pl.classList.contains('p-ready')) return; clear(); const all = { x: 0, y: 0, w: st.clientWidth, h: st.clientHeight };
          if (k === 'area') { st.classList.add('aim'); pl.classList.add('gone'); h.say('Drag over what you want to keep.'); return; }
          if (k === 'wand') { flash(); return finish(snap(all)); }
          phase('rec'); h.say('Five seconds of video, counted down.'); for (let n = 5; n; n--) { q('.num').textContent = n; await wait(1000); } finish(snap(all));
        };
        pl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !h.live) pl.classList.add('ex'); });
        pl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !h.live && pl.classList.contains('p-ready')) pl.classList.remove('ex'); });
        pl.addEventListener('focusin', () => !h.live && pl.classList.add('ex'));
        pl.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) shoot(b.dataset.c); else if (pl.classList.contains('p-ready')) pl.classList.add('ex'); });

        // Smart drop: pick up, shake, let go over the tray
        const shut = () => { clear(); anim && anim.cancel(); ty.classList.remove('on', 'z1', 'z2', 'z3', 'zr'); ls.textContent = ''; dz.hidden = false; dz.classList.remove('hot'); };
        const tray = (x, y) => { shut(); const w = st.clientWidth, hh = st.clientHeight; ty.style.left = Math.max(8, Math.min(x + 20, w - 218)) + 'px'; ty.style.top = Math.max(8, Math.min(y - 60, hh - 268)) + 'px'; ty.classList.add('on'); };
        const row = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; ls.append(d); return d; };
        const place = async (names) => {
          clear(); ty.classList.remove('z1', 'z2', 'z3'); dz.hidden = true; ls.textContent = ''; h.say('It reads each file\u2026'); const rs = names.map((n) => row('tk', '<i></i>' + n)); for (const r of rs) { await wait(560); r.classList.add('ok'); r.firstChild.innerHTML = I.chk; }
          await wait(200); ls.textContent = ''; h.say('\u2026and decides where each one goes.'); const to = names.map((n, i) => PLACE[(put + i) % PLACE.length]);
          const fl = to.map((p) => row('so', `<i style="background:${p[2]}22;color:${p[2]}">${I.pic}</i>${I.right}<span><b>${p[0]}</b><small>${p[1]}</small></span>`)); for (const f of fl) { await wait(150); f.classList.add('fly'); }
          await wait(480); ls.textContent = ''; ty.classList.add('zr'); put = (put + names.length) % PLACE.length;
          to.forEach((p) => row('rs', `<i style="background:${p[2]}22;color:${p[2]}">${I[p[3]]}</i><span><b>${p[0]}</b><small>${p[1]}</small></span>${I.chk}`)); row('bt', '<button type="button" class="ok">Done</button><button type="button">Undo</button>'); const b = row('br2', '<i></i>').firstChild;
          const over = box(ty); if (over.y + over.h > st.clientHeight - 8) ty.style.top = Math.max(8, st.clientHeight - 8 - over.h) + 'px';
          h.say('Filed, with five seconds to change your mind.'); anim = b.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 5000, fill: 'forwards' }); await wait(5000); shut();
        };
        ls.addEventListener('click', (e) => { const b = e.target.closest('.bt button'); if (b) { h.say(b.className ? 'Placed.' : 'Undone. Nothing was moved.'); shut(); } }); q('.tp button').addEventListener('click', shut);
        const lift = (f, p) => {
          if (!f.classList.contains('on')) fs.forEach((x) => x.classList.toggle('on', x === f)); const on = fs.filter((x) => x.classList.contains('on'));
          grp = { p, on, hist: [], x: p[0], t: performance.now(), open: false, g: on.map((x) => { const c = x.cloneNode(true); c.classList.add('gh'); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); st.append(c); return c; }) };
          grp.b = document.createElement('div'); grp.b.className = 'bd'; grp.b.textContent = on.length; st.append(grp.b); dz.lastElementChild.textContent = `drop ${on.length} file${on.length > 1 ? 's' : ''}`; h.say('Now shake.');
        };
        const over = (p) => { const b = box(ty); return ty.classList.contains('on') && p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h; };
        const carry = (p) => {
          const g = grp, now = performance.now(), dx = p[0] - g.x; g.at = p;
          if (Math.abs(dx) > 4) { g.hist.push({ dx, t: now }); g.x = p[0]; g.hist = g.hist.filter((k) => now - k.t < 500); let n = 0; for (let i = 1; i < g.hist.length; i++) if (Math.sign(g.hist[i].dx) !== Math.sign(g.hist[i - 1].dx)) n++; if (n >= 3 && !g.open) { g.open = true; tray(p[0], p[1]); h.say('A shake opens the tray beside the pointer. Let go over it.'); } }
          const near = over(p); g.g.forEach((c, i) => { c.style.transform = `translate(${p[0] - g.p[0]}px,${p[1] - g.p[1]}px)` + (near ? ' scale(.8)' : ''); }); g.b.style.transform = `translate(${p[0] + 8}px,${p[1] + 8}px)`;
          if (g.open) { dz.classList.toggle('hot', near); ty.classList.remove('z1', 'z2', 'z3'); if (near) ty.classList.add('z' + Math.min(3, g.on.length)); }
        };
        const letgo = (cancel) => {
          if (!grp) return; const g = grp; grp = null; g.b.remove();
          if (!cancel && g.at && over(g.at)) { g.g.forEach((c) => c.remove()); place(g.on.map((x) => x.nm)); return; }
          if (g.open) shut(); g.g.forEach((c) => { c.classList.add('bk'); c.style.transform = 'none'; c.style.opacity = 0; setTimeout(() => c.remove(), 340); }); if (!cancel) h.say(g.open ? 'Let go over the tray to place them.' : 'Pick them up again, and shake.');
        };

        // Voice note
        const NOTE = 'keep the red from this one for the header, the rest can stay quiet'.split(' ');
        const vfoot = (html) => { q('.vf').innerHTML = html; }, vtext = (t) => { const p = q('.tr p'); p.textContent = t || 'Listening\u2026'; p.classList.toggle('e', !t); };
        const talk = async () => { clear(); words = []; vc.classList.add('rec', 'open'); q('.ring').setAttribute('aria-label', 'Stop'); vtext(''); vfoot('<u></u>recording\u2026'); h.say('Say the thought out loud. This is a sample note, your microphone is not used.'); await wait(1300); for (const w of NOTE) { words.push(w); vtext(words.join(' ')); await wait(230 + w.length * 22); } };
        const hush = () => { clear(); vc.classList.remove('rec'); q('.ring').setAttribute('aria-label', 'Record'); vfoot('<button type="button">Discard</button><button type="button" class="ok">Save transcript</button>'); h.say('A transcript to read back, and one more choice to make.'); };
        const vend = () => { clear(); words = null; vc.classList.remove('rec', 'open'); q('.ring').setAttribute('aria-label', 'Record'); };
        q('.ring').addEventListener('click', () => (vc.classList.contains('rec') ? hush() : talk())); q('.tog').addEventListener('click', () => { if (!words) talk(); else vc.classList.toggle('open'); });
        q('.vf').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { h.say(b.className ? 'Saved, as words. What it was about is not attached.' : 'Discarded.'); vend(); } });

        const clean = () => { clear(); disarm(); cd.classList.remove('on'); phase('ready'); pl.classList.remove('ex'); $$(h, '.gh,.bd').forEach((e) => e.remove()); grp = null; shut(); vend(); fs.forEach((f) => f.classList.add('on')); $$(h, '.hv').forEach((e) => e.classList.remove('hv')); };
        const set = (m, quiet) => { clean(); mode = m; MODES.forEach(([k]) => st.classList.toggle('m-' + k, k === m)); $$(h, '.pk button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); if (!quiet) h.say(MODES.find((x) => x[0] === m)[3]); };
        $$(h, '.pk button').forEach((b) => b.addEventListener('click', () => { h.fresh(); set(b.dataset.m); }));

        // the desktop underneath
        const inside = (e) => e.composedPath().some((x) => x === cd || x === pl || x === ty || x === vc); let moved = false;
        st.addEventListener('pointerdown', (e) => {
          if (e.button || inside(e)) return; const f = e.target.closest && e.target.closest('.fi'); moved = false;
          if (mode === 'drop') { if (f) { e.preventDefault(); f.focus({ preventScroll: true }); st.setPointerCapture(e.pointerId); drag = { f, p: pt(e) }; } else fs.forEach((x) => x.classList.remove('on')); return; }
          if (mode === 'voice' || (mode === 'pill' && !st.classList.contains('aim')) || (mode !== 'pill' && e.pointerType !== 'mouse')) return;
          drag = { p: pt(e), f }; e.preventDefault(); st.setPointerCapture(e.pointerId);
        });
        st.addEventListener('pointermove', (e) => {
          if (!drag) return; const p = pt(e), far = Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) > 6; if (far) moved = true; if (!moved) return;
          if (mode === 'drop') { if (!grp) lift(drag.f, drag.p); carry(p); } else { cd.classList.remove('on'); show(rect(drag.p, p)); }
        });
        st.addEventListener('pointerup', (e) => {
          if (!drag) return; const d = drag, p = pt(e); drag = null;
          if (mode === 'drop') { if (grp) letgo(); else pick(d.f); return; }
          const r = rect(d.p, p); if (moved && r.w > 16 && r.h > 16) take(r); else if (d.f) take(box(d.f.im)); else { st.classList.remove('sel'); if (mode === 'pill') disarm(); }
        });
        st.addEventListener('pointercancel', () => { letgo(true); disarm(); });
        const take = (r) => { if (mode === 'pill') { disarm(); const s = snap(r); flash(); finish(s); } else card(r); };
        const pick = (f) => { const b = box(f); fs.forEach((x) => x.classList.toggle('on', x === f)); tray(b.x + b.w - 10, b.y + 60); place([f.nm]); };   // a plain click places one file
        fs.forEach((f) => f.addEventListener('click', (e) => { if (e.pointerType === 'mouse') return; if (mode === 'drop') { if (!e.detail) pick(f); } else if (mode === 'full' || mode === 'note' || st.classList.contains('aim')) take(box(f.im)); }));
        st.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (st.classList.contains('aim')) disarm(); else if (ty.classList.contains('on')) shut(); else return; e.preventDefault(); } });

        // ---- playing itself ----
        const drive = async (x, y, ms, fn) => { const [a, b] = h.at; await h.tween(ms, (t) => { h.at = [a + (x - a) * t, b + (y - b) * t]; h.cur.style.transform = `translate(${h.at[0] - 3}px,${h.at[1] - 2}px)`; fn(h.at); }); };
        const sweep = async (f) => { const b = box(f.im), p = [b.x - 9, b.y - 9]; await h.move(p[0], p[1], 700); h.cur.classList.add('dn'); await drive(b.x + b.w + 9, b.y + b.h + 9, 700, (c) => show(rect(p, c))); await h.wait(140); h.cur.classList.remove('dn'); take(rect(p, h.at)); };
        const hit = async (e, ms = 600) => { await h.to(e, ms); e.classList.add('hv'); await h.wait(180); await h.press(); e.classList.remove('hv'); };
        const ac = (a) => q(`.ac.${a}`), type = async (t) => { for (let i = 1; i <= t.length; i++) { ta.value = t.slice(0, i); await h.wait(46); } };
        const ACT = {
          async full() { await h.wait(700); await sweep(fs[2]); await h.wait(1500); await h.to(ta, 500, .3); await h.press(); await type('the red, for the header'); await hit(ac('reassign'), 500); answer('reassign'); await h.wait(1300); await hit(ac('save'), 500); answer('save'); await h.wait(2000); },
          async note() { await h.wait(700); await sweep(fs[0]); await h.wait(2000); await h.to(ta, 500, .3); await h.press(); await h.wait(1500); await type('um'); await h.wait(700); await hit(ac('dismiss'), 550); answer('dismiss'); await h.wait(2000); },
          async pill() { await h.wait(500); await h.to(pl, 700); pl.classList.add('ex'); await h.wait(900); await hit(q('[data-c=area]'), 450); shoot('area'); await h.wait(300); await sweep(fs[1]); await h.wait(3000); await h.move(h.w * .7, st.clientHeight * .45, 500); await h.to(pl, 600); pl.classList.add('ex'); await h.wait(400); await hit(q('[data-c=video]'), 400); shoot('video'); await h.move(h.w * .72, st.clientHeight * .5, 700); await h.wait(7600); },
          async drop() {
            await h.wait(500); const b = box(fs[2].im); await h.move(b.x + b.w * .5, b.y + b.h * .6, 750); h.cur.classList.add('dn'); await h.wait(150); lift(fs[2], h.at.slice()); const [x, y] = h.at; await drive(x + 40, y + 30, 380, carry); for (const s of [-34, 34, -34, 34, 0]) await drive(x + 40 + s, y + 30, 95, carry);
            if (!grp.open) { grp.open = true; tray(h.at[0], h.at[1]); } await h.wait(500); const t = box(ty); await drive(t.x + 80, t.y + 78, 700, carry); await h.wait(450); h.cur.classList.remove('dn'); letgo(); await h.wait(300); await h.move(Math.min(h.w - 30, t.x + 250), t.y + 60, 500); await h.wait(3600); const ok = q('.bt .ok'); if (ok) { await hit(ok, 500); h.say('Placed.'); } shut(); await h.wait(1300);
          },
          async voice() { await h.wait(500); await hit(q('.ring'), 700); talk(); await h.wait(6900); await hit(q('.ring'), 300); hush(); await h.wait(1700); await hit(q('.vf .ok'), 500); h.say('Saved, as words. What it was about is not attached.'); vend(); await h.wait(1900); },
        };
        set('full', true);
        return {
          size(w) { const s = w < 600; st.classList.toggle('s', s); fs.forEach((f, i) => { const p = (s ? ATS : AT)[i], z = s ? .84 : 1; f.style.left = p[0] * w + 'px'; f.style.top = p[1] * st.clientHeight + 'px'; f.im.style.width = FILES[i][3] * z + 'px'; f.im.style.height = FILES[i][4] * z + 'px'; }); },
          release() { clean(); h.cur.classList.remove('dn'); },
          reset() { clean(); set(mode, true); },
          async script() { let i = MODES.findIndex((m) => m[0] === mode); if (!first) i = (i + 1) % MODES.length; first = false; for (let n = 0; n < MODES.length; n++) { const m = MODES[(i + n) % MODES.length]; set(m[0]); await ACT[m[0]](); } },
        };
      },
    };
  }

  // ---- Rebound: the prototype, on the real screens -------------------------
  // The screens are the final designs, untouched. Only the tappable areas are
  // added, in the coordinates of the 824 by 1834 exports.
  {
    const FW = 824, FH = 1834, src = (n) => './rebound/' + n + '.webp?v=1', BTN = [31, 1680, 762, 130];
    const back = (to) => [[10, 110, 100, 110, to, 'Back']];
    const SC = {
      home: { img: 's01-home', say: 'Day 1 of the trip, everything on track.', hot: [[0, 0, FW, FH, 'alert', 'Continue']] },
      alert: { img: 's02-alert', say: 'Then Hana\u2019s flight is cancelled.', hot: [[505, 1105, 210, 130, 'risk', 'Fix the trip'], [200, 1105, 295, 130, 'issue', 'I\u2019ll handle it myself']] },
      issue: { img: 's02b-issue', say: 'Handle it later, and the issue stays pinned on top.', hot: [[60, 612, 704, 126, 'risk', 'Fix the trip']] },
      risk: { img: 's03-risk', say: 'Step 1. What is at risk, most urgent first.', hot: [[...BTN, 'flights', 'See flight options'], ...back('issue')] },
      flights: { img: 's04-flights', say: 'Step 2. Ranked by how much of the trip each one saves.', hot: [[31, 538, 762, 290, 'tap', 'TAP, TP 573'], [31, 853, 762, 242, 'late', 'Iberia, IB 3127'], ...back('risk')] },
      late: { img: 's04b-late', say: 'Iberia lands after the key box closes, and Hana misses dinner.', hot: [[31, 1688, 762, 120, 'tap', 'Switch to TAP 573'], ...back('flights')] },
      tap: { img: 's05-selected', say: 'TAP saves check-in and Sintra. Dinner moves to 22:30.', hot: [[...BTN, 'updates', 'Continue with TAP'], [31, 853, 762, 242, 'late', 'Iberia, IB 3127'], ...back('flights')] },
      updates: { img: 's06-updates', say: 'Step 3. The messages are drafted. Nothing sends until it is approved.', hot: [[520, 840, 260, 105, '+0', 'Approve the message to Taberna da Rua'], [520, 1255, 260, 105, '+1', 'Approve the message to Ana'], ...back('tap')] },
      ready: { img: 's08-send', say: 'Both approved, ready to send.', hot: [[...BTN, 'done', 'Send 2 updates'], ...back('updates')] },
      done: { img: 's09-done', say: 'Trip fixed. Three of three plans sorted.', hot: [[31, 1560, 762, 115, 'home', 'Back to home']] },
    };
    KINDS.rebound = {
      label: 'The Rebound prototype, from the alert to the fix',
      hint: 'Your turn. Tap through it like the app.',
      css: `
        .stage{background:#e4e1d5;display:grid;place-items:center;padding:30px 0}
        .ph{position:relative;width:326px;aspect-ratio:${FW}/${FH};border-radius:30px;overflow:hidden;background:#fdfaf0;box-shadow:0 0 0 1px rgba(30,50,60,.16),0 24px 50px -22px rgba(30,50,60,.45)}
        .ph img{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .24s}.ph img.on{opacity:1}
        .ph .ov.on{transition:opacity .16s}
        .hs{position:absolute;border-radius:12px;-webkit-tap-highlight-color:transparent}.hs:focus-visible{outline-offset:-2px;outline-color:#1f5582}
        .flash .hs:not(.all):not(.bk){animation:fl .7s}@keyframes fl{30%{background:rgba(63,138,224,.3)}}
        .hs.dn{background:rgba(28,58,66,.1)}`,
      html: '<div class="ph"></div>',
      make(h) {
        const ph = $(h, '.ph'); let cur = null, ok = [false, false];
        const add = (n, cls) => { const i = new Image(); i.src = src(n); i.alt = ''; i.className = cls; i.decoding = 'async'; ph.appendChild(i); return i; };
        const im = Object.fromEntries(Object.entries(SC).map(([k, v]) => [k, add(v.img, '')]));
        // each approved card is the same card from the next screen, cut to its own edges
        const ov = [[534, 968], [989, 1384]].map(([a, b]) => { const i = add('s08-send', 'ov'); i.style.clipPath = `inset(${a / FH * 100}% 0 ${(FH - b) / FH * 100}% 0)`; return i; });
        const go = (id) => {
          if (id[0] === '+') { ok[+id[1]] = true; ov[+id[1]].classList.add('on'); $$(h, '.hs')[+id[1]].disabled = true; if (ok[0] && ok[1]) setTimeout(() => cur === 'updates' && go('ready'), REDUCED ? 0 : 420); return; }
          cur = id; const s = SC[id]; ok = [false, false]; ov.forEach((o) => o.classList.remove('on'));
          Object.entries(im).forEach(([k, i]) => i.classList.toggle('on', k === id)); $$(h, '.hs').forEach((b) => b.remove());
          s.hot.forEach(([x, y, w, hh, to, name]) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'hs' + (w === FW ? ' all' : name === 'Back' ? ' bk' : ''); b.setAttribute('aria-label', name); b.dataset.to = to;
            b.style.cssText = `left:${x / FW * 100}%;top:${y / FH * 100}%;width:${w / FW * 100}%;height:${hh / FH * 100}%`;
            b.addEventListener('click', (e) => { e.stopPropagation(); go(to); }); ph.appendChild(b);
          });
          h.say(s.say);
        };
        ph.addEventListener('click', () => { ph.classList.remove('flash'); ph.offsetWidth; ph.classList.add('flash'); });
        go(REDUCED ? 'flights' : 'home');
        const hot = (to) => $$(h, '.hs').find((b) => b.dataset.to === to);
        const tap = async (to, ms = 750) => { const b = hot(to); await h.to(b, ms); b.classList.add('dn'); await h.press(); b.classList.remove('dn'); go(to); };
        return {
          size(w) { ph.style.width = Math.min(326, w - 28) + 'px'; }, reset() { go('home'); },
          async script() {
            await h.wait(1500); go('alert'); await h.wait(1500); await tap('risk'); await h.wait(2300); await tap('flights'); await h.wait(2300);
            await tap('late'); await h.wait(3000); await tap('tap'); await h.wait(2100); await tap('updates'); await h.wait(1900);
            await tap('+0'); await h.wait(500); await tap('+1', 500); await h.wait(1300); await tap('done'); await h.wait(3400);
          },
        };
      },
    };
  }

  // ---- New Craft Society: the landing page hero ------------------------------
  // The hero as it shipped: drag a box anywhere, the capture lands in the tool,
  // drag it back out onto the page. Captures are redrawn from whatever is under
  // the box, the same way the real page does it, so nothing leaves this one.
  {
    const DOTS = '<span class="dots"><i></i><i></i><i></i></span>', bar = (w, c = '', t = 6) => `<i class="b" style="width:${w};height:${t}px;${c && 'background:' + c}"></i>`;
    KINDS.landing = {
      label: 'The New Craft Society landing page hero, with its working capture demo',
      hint: 'Your turn. Drag a box anywhere, then drag the thumbnail back out.',
      css: `
        .stage{background:#fcfcfb;color:#1a1a18;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(26,26,24,.12);cursor:crosshair;font:400 14px/1.5 -apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif;padding-bottom:14px}
        .m{font-family:'JetBrains Mono',ui-monospace,Menlo,monospace}
        .nav{display:flex;align-items:center;gap:18px;padding:11px 18px;font-size:12px;color:#6d6d66}.nav b{margin-right:auto;font-size:13px;font-weight:600;color:#1a1a18}
        .pl{display:inline-block;border-radius:99px;padding:9px 18px;font-size:13px;font-weight:500;line-height:1.3;border:1px solid rgba(26,26,24,.16);color:#1a1a18}.pl.k{background:#1a1a18;border-color:#1a1a18;color:#fff}.nav .pl{padding:6px 13px;font-size:12px}
        .copy{text-align:center;padding:20px 20px 0}.eb{font-size:10px;letter-spacing:.14em;color:#86867f}
        h3{font-weight:500;font-size:40px;line-height:1.06;letter-spacing:-.035em;color:#C3D1AB;margin:14px auto 14px;max-width:385px}
        .copy p.d{font-size:14.500px;line-height:1.5;color:#6d6d66;max-width:400px;margin:0 auto 18px}.try{font-size:10.500px;font-weight:500;letter-spacing:.1em;color:#4d5a42;margin-top:16px}
        .slot{height:84px}
        .desk{position:relative;margin:0 auto;width:92%;height:348px;border-radius:10px;overflow:hidden;background:#dfe3d6 url(${A}ncs/ridge.webp?v=1) 50% 35%/cover;box-shadow:0 0 0 1px rgba(26,26,24,.08);touch-action:none}
        .mb{position:absolute;inset:0 0 auto;height:28px;display:flex;align-items:center;gap:14px;padding:0 14px;background:rgba(238,242,238,.8);font-size:9.500px;color:#4d5a42;white-space:nowrap}.mb b{font-weight:600}.mb .on{margin-left:auto;padding:2px 8px;border-radius:5px;background:#2f3e26;color:#fff}
        .win{position:absolute;display:flex;flex-direction:column;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px rgba(26,26,24,.08),0 20px 50px rgba(26,26,24,.18)}
        .tt{display:flex;align-items:center;gap:9px;padding:8px 11px;box-shadow:0 1px rgba(26,26,24,.06);font-size:9.500px;color:#86867f;white-space:nowrap}.tt em{font-style:normal;margin-left:auto;font-size:8.500px;padding:2px 7px;border-radius:99px;background:#f1f1ef;color:#4d5a42}
        .dots{display:flex;gap:5px}.dots i{width:8px;height:8px;border-radius:50%;background:#dcb4ab}.dots i+i{background:#e2d3a9}.dots i+i+i{background:#b7c9a5}
        .b{display:block;border-radius:4px;background:#e6e4e0}
        .fg{left:3%;top:46px;width:47%;bottom:26px}.fb{flex:1;display:flex;min-height:0}.rl{width:30px;flex:none;display:flex;flex-direction:column;align-items:center;gap:11px;padding-top:13px;box-shadow:1px 0 rgba(26,26,24,.06)}
        .cv{flex:1;position:relative;background:#f4f4f1}.cv>span{position:absolute;font-size:9px;color:#6d8a64}.cd{position:absolute;width:62%;display:flex;flex-direction:column;gap:8px;padding:11px;background:#fff;border-radius:8px;box-shadow:0 0 0 1px rgba(26,26,24,.08)}.cd.sel{box-shadow:0 0 0 1.500px #6d8a64}.cd div{display:flex;gap:5px}.cd div .b:nth-child(2){margin-left:auto}
        .ds{width:78px;flex:none;display:flex;flex-direction:column;gap:9px;padding:13px 10px;box-shadow:-1px 0 rgba(26,26,24,.06);font-size:8px;letter-spacing:.1em;color:#a0a098}
        .cl{right:3%;top:50px;width:30%;background:#faf9f5}.cb{display:flex;flex-direction:column;gap:10px;padding:12px}.me{align-self:flex-end;max-width:90%;padding:7px 11px;border-radius:11px;background:#2f3e26;color:#fff;font-size:11px;line-height:1.45}.an{width:84%;display:flex;flex-direction:column;gap:6px;padding:10px 11px;border-radius:11px;background:#efefec}.an .b{background:#d3d3ce}
        .co{right:15%;bottom:22px;width:30%}.gr{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:11px}.gr i{aspect-ratio:1/.86;border-radius:6px}
        .fig{text-align:center;font-size:9px;letter-spacing:.1em;color:#86867f;margin-top:12px;padding:0 12px}
        .mq{position:absolute;display:none;z-index:60;pointer-events:none;border:1.500px dashed #2f3e26;border-radius:2px;background:rgba(47,62,38,.04);box-shadow:0 0 0 2000px rgba(26,26,24,.09)}.mq span{position:absolute;right:-1px;top:-23px;font-size:10px;line-height:1.4;padding:2px 6px;border-radius:4px;background:#fcfcfb;color:#2f3e26;border:1px solid rgba(47,62,38,.25);white-space:nowrap}
        .tool{position:absolute;z-index:40;display:flex;flex-direction:column;align-items:center;transform:translateX(-50%);border-radius:15px;background:#f6f6f3;box-shadow:0 0 0 1px rgba(26,26,24,.12),0 10px 26px rgba(26,26,24,.16);cursor:grab;touch-action:none;transition:background .2s,border-radius .2s,box-shadow .2s}
        .tool.op{background:#fff;border-radius:21px;padding:8px 8px 2px;box-shadow:0 0 0 1px rgba(26,26,24,.1),0 18px 44px rgba(26,26,24,.2)}
        .plus{width:52px;height:52px;display:grid;place-items:center;font-size:25px;font-weight:300;line-height:1;color:#6d6d66;cursor:inherit;border-radius:15px}.op .plus{width:48px;height:36px}
        .th{display:none;flex-direction:column;gap:7px;align-items:center}.op .th{display:flex}.no{width:48px;text-align:center;font-size:8.500px;line-height:1.45;color:#6d6d66;padding:3px 0}.more{font-size:10.500px;font-weight:500;color:#4d5a42}
        .tn{width:48px;height:48px;border-radius:11px;background:#fff 50%/cover;box-shadow:0 0 0 1px rgba(26,26,24,.12),0 2px 6px rgba(26,26,24,.1);cursor:grab;touch-action:none;flex:none}.tn.in{animation:tin .45s cubic-bezier(.2,1.4,.4,1)}@keyframes tin{0%{transform:scale(.3);opacity:0}}
        .pc{position:absolute;z-index:30;padding:4px;background:#fff;border-radius:10px;box-shadow:0 0 0 1px rgba(26,26,24,.08),0 14px 34px rgba(26,26,24,.2);cursor:grab;touch-action:none}.pc.up{z-index:70;cursor:grabbing;box-shadow:0 0 0 1px rgba(26,26,24,.08),0 22px 48px rgba(26,26,24,.32)}.pc i{display:block;width:100%;height:100%;border-radius:7px;background:50%/cover}
        .fly{position:absolute;z-index:65;border-radius:6px;pointer-events:none;background:50%/cover;box-shadow:0 10px 30px rgba(26,26,24,.25)}
        .s .nav span:not(.pl){display:none}.s .copy{padding:12px 14px 0}.s h3{font-size:31px;margin:10px auto}.s .copy p.d{font-size:14px}.s .try{font-size:9.500px;letter-spacing:.06em;line-height:1.6}.s .desk{height:318px}
        .s .mb span:not(.on){display:none}.s .fg{width:66%;bottom:44px}.s .ds,.s .cl{display:none}.s .co{right:3%;width:58%;bottom:16px}.s .co .tt{font-size:8.500px}.s .co em{display:none}.s .gr i{aspect-ratio:1/1}.s .fig{font-size:8.500px;letter-spacing:.04em}`,
      html: `<div class="nav"><b>New Craft Society</b><span>Guide</span><span>Log out</span><span class="pl k" data-t="1">Open NCS</span></div>
        <div class="copy"><div class="eb m">NCS CAPTURE — MACOS 13+</div><h3>Your creative process has a memory now.</h3><p class="d">New Craft Society captures the work between the finished pieces — as it happens, without you filing anything.</p><span class="pl k" data-t="1">Open NCS</span> <span class="pl" data-t="1">Test 0.2.23</span><div class="try m">TRY IT — DRAG A BOX ANYWHERE IN THIS SECTION, THEN DRAG &amp; DROP THUMBNAILS</div></div>
        <div class="slot"></div>
        <div class="desk"><div class="mb m"><b>Figma</b><span>File</span><span>Edit</span><span>Object</span><span>View</span><span class="on">NCS ON — ⌘⇧2</span><span>Wed 4:39 PM</span></div>
          <div class="win fg"><div class="tt m">${DOTS}<span>nav-v3 — Figma</span><em>EDITING</em></div><div class="fb"><div class="rl">${bar('12px', '#2f3e26', 12)}${bar('12px', '', 12)}${bar('12px', '', 12)}${bar('12px', '', 12)}</div>
            <div class="cv"><span class="m" style="left:8%;top:6%">nav / v3</span><div class="cd sel" style="left:8%;top:17%"><div>${bar('26px', '#2f3e26', 8)}${bar('17px')}${bar('17px')}${bar('17px', '#c3d1ab')}</div>${bar('70%', '', 9)}${bar('46%')}</div><span class="m" style="left:24%;top:54%;color:#86867f">nav / v2</span><div class="cd" style="left:24%;top:65%"><div>${bar('26px', '#86867f', 8)}${bar('17px')}${bar('17px')}</div>${bar('64%', '', 9)}</div></div>
            <div class="ds m">DESIGN${bar('100%')}${bar('82%')}${bar('64%')}${bar('100%', '#f1f1ef', 18)}${bar('74%')}</div></div></div>
          <div class="win cl"><div class="tt m">${DOTS}<span>Claude</span></div><div class="cb"><div class="me">make the nav feel lighter — fewer borders, more air</div><div class="an">${bar('94%')}${bar('72%')}${bar('84%')}</div></div></div>
          <div class="win co"><div class="tt m">${DOTS}<span>Cosmos — Blue Studies</span><em style="background:#dfe5d3;color:#2f3e26">SAVED</em></div><div class="gr">${['#96a3a8', '#c3d1ab', '#2f3e26', '#dfe5d3', '#a89b8c', '#eceae6'].map((c) => `<i style="background:${c}"></i>`).join('')}</div></div></div>
        <div class="fig m">FIG. 01 — FIGMA, CLAUDE, COSMOS: ANYTHING ON YOUR SCREEN IS CAPTURABLE</div>
        <div class="tool" data-ui><div class="th"><div class="no m">NO CAPTURES YET</div></div><button type="button" class="plus" aria-label="Capture the next window. With a mouse or finger, drag a box instead.">+</button></div><div class="mq"><span class="m"></span></div>`,
      make(h) {
        const st = h.stage, q = (s) => $(h, s), tool = q('.tool'), th = q('.th'), mq = q('.mq'), lbl = q('.mq span'), desk = q('.desk'), sky = new Image(); sky.src = A + 'ncs/ridge.webp?v=1';
        let caps = 0, small = false, spot = null, over = false, flash = false, held = false, turn = 0, drag = null;
        const pt = (e) => { const b = st.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, rel = (el) => { const a = el.getBoundingClientRect(), b = st.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height]; };
        const seat = () => { const [x, y] = spot || [st.clientWidth / 2, q('.slot').offsetTop + 15]; tool.style.left = Math.max(38, Math.min(x, st.clientWidth - 38)) + 'px'; tool.style.top = Math.max(8, Math.min(y, st.clientHeight - tool.offsetHeight - 8)) + 'px'; };
        const show = () => { tool.classList.toggle('op', over || flash || held); seat(); };
        const box = (x0, y0, x1, y1) => { const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0), t = Math.abs(y1 - y0); mq.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${t}px`; lbl.textContent = Math.round(w) + ' × ' + Math.round(t); return [x, y, w, t]; };
        // Draw what is under the box: shapes as they are, words as bars.
        const draw = ([X, Y, W, H]) => {
          const d = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.scale(d, d); c.fillStyle = '#fcfcfb'; c.fillRect(0, 0, W, H);
          const rr = (x, y, w, t, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, t, Math.max(0, Math.min(r, w / 2, t / 2))) : c.rect(x, y, w, t); c.fill(); };
          for (const el of st.querySelectorAll('.nav,.nav *,.copy *,.desk,.desk *,.fig')) {
            const [ex, ey, w, t] = rel(el), x = ex - X, y = ey - Y; if (w < 2 || t < 2 || x > W || y > H || x + w < 0 || y + t < 0) continue;
            const s = getComputedStyle(el), r = parseFloat(s.borderTopLeftRadius) || 0, clip = el.closest('.win') || (el !== desk && el.closest('.desk')), solid = s.backgroundColor !== 'rgba(0, 0, 0, 0)';
            c.save(); if (clip && clip !== el) { const [a, b, cw, ch] = rel(clip); c.beginPath(); c.rect(a - X, b - Y, cw, ch); c.clip(); }
            if (el === desk && sky.naturalWidth) { const k = Math.max(w / sky.naturalWidth, t / sky.naturalHeight), iw = sky.naturalWidth * k, ih = sky.naturalHeight * k; c.beginPath(); c.rect(x, y, w, t); c.clip(); c.drawImage(sky, x + (w - iw) / 2, y + (t - ih) * .35, iw, ih); }
            else if (solid) { if (el.classList.contains('win')) { c.shadowColor = 'rgba(26,26,24,.22)'; c.shadowBlur = 18 * d; c.shadowOffsetY = 6 * d; } c.fillStyle = s.backgroundColor; rr(x, y, w, t, s.borderTopLeftRadius.endsWith('%') ? 99 : r); c.shadowColor = 'transparent'; }
            if (!el.children.length && el.textContent.trim()) {
              const f = parseFloat(s.fontSize), pad = parseFloat(s.paddingLeft) || 0, g = document.createRange(); g.selectNodeContents(el); const b = st.getBoundingClientRect(), rows = []; for (const l of g.getClientRects()) rows.push([l.left - b.left - X, l.top - b.top - Y, l.width, l.height]);
              c.fillStyle = s.color; c.globalAlpha = f > 24 ? .85 : .55; for (const [lx, ly, lw, lt] of rows) rr(lx, ly + (lt - f * .56) / 2, lw, f * .56, f * .28);
            }
            c.restore();
          }
          return cv.toDataURL('image/png');
        };
        const place = (src, w, t, x, y) => {
          const p = document.createElement('div'), k = Math.min((small ? 104 : 148) / Math.max(w, t), 1), pw = Math.round(w * k) + 8, ph = Math.round(t * k) + 8; p.className = 'pc'; p.dataset.ui = ''; p.style.width = pw + 'px'; p.style.height = ph + 'px'; p.innerHTML = '<i></i>'; p.firstChild.style.backgroundImage = `url(${src})`; p.sz = [pw, ph]; st.append(p); put(p, x, y);
          const all = $$(h, '.pc'); if (all.length > 10) all[0].remove(); return p;
        };
        const put = (p, x, y) => { const [w, t] = p.sz; p.style.left = Math.max(4, Math.min(x - w / 2, st.clientWidth - w - 4)) + 'px'; p.style.top = Math.max(4, Math.min(y - t / 2, st.clientHeight - t - 4)) + 'px'; };
        const trim = () => { const t = $$(h, '.tn'), n = Math.max(0, t.length - (small ? 3 : 4)); t.forEach((e, i) => { e.style.display = i < n ? 'none' : ''; }); let m = q('.more'); if (n && !m) { m = document.createElement('div'); m.className = 'more m'; th.prepend(m); } if (m) n ? m.textContent = '+' + n : m.remove(); };
        const snap = (r) => {
          const src = draw(r), [x, y, w, t] = r, b = document.createElement('button'); caps++; b.type = 'button'; b.className = 'tn in'; b.setAttribute('aria-label', `Capture ${caps}. Press to put it on the page.`); b.style.backgroundImage = `url(${src})`; b.cap = [src, w, t];
          const no = q('.no'); if (no) no.remove(); th.append(b); trim(); flash = true; show();
          b.addEventListener('click', (e) => { if (e.detail === 0) { place(src, w, t, st.clientWidth * (.3 + .13 * (turn++ % 4)), desk.offsetTop + desk.clientHeight * .55); h.say('Placed on the page.'); } });
          if (!REDUCED) { const f = document.createElement('div'), [tx, ty] = rel(b); f.className = 'fly'; f.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${t}px;background-image:url(${src})`; st.append(f); f.animate([{ transform: 'none', transformOrigin: '0 0', opacity: 1 }, { transform: `translate(${tx - x}px,${ty - y}px) scale(${48 / w},${48 / t})`, transformOrigin: '0 0', opacity: .5 }], { duration: 420, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.then(() => f.remove(), () => f.remove()); }
          return b;
        };
        const tell = () => h.say(caps === 1 ? 'Captured. It is already in the tool. Now drag it out.' : 'Captured.');
        const clear = () => { mq.style.display = 'none'; const g = q('.pc.up'); if (g) g.classList.remove('up'); drag = null; held = false; };
        st.addEventListener('pointerdown', (e) => {
          if (e.button || drag) return; const el = e.target, [x, y] = pt(e), tn = el.closest('.tn'), pc = el.closest('.pc'), t = el.closest('.tool');
          if (tn) drag = { k: 'out', tn }; else if (pc) { const [a, b, w, i] = rel(pc); drag = { k: 'pc', p: pc, dx: a + w / 2 - x, dy: b + i / 2 - y }; pc.classList.add('up'); } else if (t) drag = { k: 'tool', dx: tool.offsetLeft - x, dy: tool.offsetTop - y };
          else { if (e.pointerType === 'touch' && !el.closest('.desk')) return; if (el.closest('[data-t]')) return; drag = { k: 'box' }; }
          drag.id = e.pointerId; drag.x = x; drag.y = y; if (drag.k !== 'tool' && drag.k !== 'out') e.preventDefault(); try { st.setPointerCapture(e.pointerId); } catch (_) { /* released already */ }
        });
        st.addEventListener('pointermove', (e) => {
          if (!drag || e.pointerId !== drag.id) return; const [x, y] = pt(e), far = Math.hypot(x - drag.x, y - drag.y) > 5; if (!drag.on && !far) return; if (!drag.on) { drag.on = true; if (drag.k === 'box') { flash = false; show(); } if (drag.k === 'out') { held = true; drag.p = place(...drag.tn.cap, x, y); drag.p.classList.add('up'); drag.dx = drag.dy = 0; } }
          if (drag.k === 'box') drag.r = box(drag.x, drag.y, Math.max(0, Math.min(x, st.clientWidth)), Math.max(0, Math.min(y, st.clientHeight))); else if (drag.k === 'tool') { spot = [x + drag.dx, y + drag.dy]; seat(); } else put(drag.p, x + drag.dx, y + drag.dy);
        });
        const end = (e) => {
          if (!drag || e.pointerId !== drag.id) return; const d = drag; clear();
          if (e.type === 'pointercancel') { if (d.k === 'out' && d.p) d.p.remove(); }
          else if (d.k === 'box' && d.r) { if (d.r[2] > 28 && d.r[3] > 22) { snap(d.r); tell(); } else h.say('A little bigger. Drag a box around something.'); }
          else if (d.k === 'out' && d.on) h.say('Dropped. Move it around, or capture something else.');
          else if (d.k === 'tool' && !d.on && e.pointerType !== 'mouse') flash = !flash;
          show();
        };
        st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
        tool.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; show(); } }); tool.addEventListener('pointerleave', () => { over = false; show(); });
        tool.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { held = true; show(); } }); tool.addEventListener('focusout', () => { held = false; show(); });
        const wins = () => $$(h, '.win').filter((w) => w.offsetWidth), pad = (el, a = 8, b = a) => { const [x, y, w, t] = rel(el); return [x - a, y - b, w + 2 * a, t + 2 * b]; };
        q('.plus').addEventListener('click', (e) => { if (e.detail) return; const w = wins(); snap(pad(w[turn++ % w.length], 0)); tell(); });      // the keyboard's way in
        const drawBox = async (r, ms = 900) => { const [x, y, w, t] = r; await h.move(x, y, 750); flash = false; show(); h.cur.classList.add('dn'); await h.tween(ms, (e) => box(x, y, x + Math.max(1, w * e), y + Math.max(1, t * e)) && h.move0(x + w * e, y + t * e)); h.cur.classList.remove('dn'); await h.wait(160); mq.style.display = 'none'; const b = snap(r); tell(); await h.wait(900); return b; };
        const out = async (b, fx, fy) => { held = true; await h.to(b, 650); h.cur.classList.add('dn'); const [x0, y0] = h.at, p = place(...b.cap, x0, y0), x1 = st.clientWidth * fx, y1 = desk.offsetTop + desk.clientHeight * fy; p.classList.add('up'); await h.tween(850, (e) => { const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e; put(p, x, y); h.move0(x, y); }); h.cur.classList.remove('dn'); p.classList.remove('up'); held = false; show(); h.say('Dropped back onto the page.'); await h.wait(1100); };
        h.move0 = (x, y) => { h.at = [x, y]; h.cur.style.transform = `translate(${x - 3}px,${y - 2}px)`; };
        seat();
        return {
          size(w) { small = w < 600; st.classList.toggle('s', small); spot = null; trim(); show(); $$(h, '.pc').forEach((p) => put(p, p.offsetLeft + p.sz[0] / 2, p.offsetTop + p.sz[1] / 2)); },
          reset() { clear(); $$(h, '.pc,.tn,.fly,.more').forEach((e) => e.remove()); if (!q('.no')) th.insertAdjacentHTML('beforeend', '<div class="no m">NO CAPTURES YET</div>'); caps = turn = 0; spot = null; flash = over = false; show(); h.say('Drag a box anywhere on the page.'); },
          release() { clear(); show(); },
          async script() {
            await h.wait(1300); let b = await drawBox(pad(q('.cd.sel'), 14, 22)); await out(b, small ? .3 : .42, small ? .74 : .72);
            b = await drawBox(pad(q('.gr'), 2)); await h.wait(300); b = await drawBox(pad(q('h3'), 10)); await out(b, small ? .68 : .8, small ? .3 : .78); await h.wait(2200);
          },
        };
      },
    };
  }

  // ---- ArtsConnection: the red, before and after ----------------------------
  // The hero is the final design; its button is live. The table is the one from
  // the accessibility check, and every ratio is worked out here with the WCAG formula.
  {
    const RED = { old: '#E83925', now: '#CC2F1C' }, SET = [['Red', RED.old], ['Ink', '#0B3B44'], ['Cream', '#FBF4E9'], ['White', '#FFFFFF'], ['Body', '#2B2B2B'], ['Gray', '#5F6B6D']], ROWS = [5, 4, 3, 2, 1, 0];
    const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), hx = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    const lum = (x) => { const [r, g, b] = rgb(x).map((v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }, two = (n) => n.toFixed(2);
    const pos = (n) => Math.max(0, Math.min(100, (n - 3) / 3 * 100));      // the scale runs from 3 to 6
    KINDS.contrast = {
      label: 'The ArtsConnection hero and color table, with the original red and the new one',
      hint: 'Switch the red, or press any square to read its ratio.',
      css: `
        .stage{background:#fff;color:#0B3B44;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(11,59,68,.16);font:400 14px/1.4 'Atkinson Hyperlegible Next','Atkinson Hyperlegible','IBM Plex Sans',sans-serif}
        .hero{position:relative;aspect-ratio:1960/1080;overflow:hidden;border-radius:12px 12px 0 0;background:#0B3B44 url(${A}arts/hero.webp?v=1) 0 0/100% 100%;container-type:inline-size}
        .cta{position:absolute;left:5.1%;top:82.130%;width:31%;height:10.560%;border-radius:99px;background:var(--r);color:#fff;font-weight:800;font-size:1.590cqw;display:grid;place-items:center;white-space:nowrap}
        .bar{display:grid;grid-template-columns:auto 1fr;gap:18px 28px;align-items:center;padding:18px 20px 16px}
        .sw{display:flex;padding:4px;border-radius:99px;background:#FBF4E9;box-shadow:inset 0 0 0 1px rgba(11,59,68,.14)}.sw button{display:flex;align-items:center;gap:8px;padding:9px 15px 9px 11px;border-radius:99px;font-weight:700;white-space:nowrap;color:#2B2B2B}.sw i{width:16px;height:16px;border-radius:50%;flex:none}
        .sw button[aria-pressed=true]{background:#fff;box-shadow:0 0 0 1.500px #0B3B44}
        .out{display:flex;align-items:center;gap:16px}.big{font:900 44px/1 'Big Shoulders Display',sans-serif;min-width:80px;font-variant-numeric:tabular-nums}.big small{font-size:.5em}.why{flex:1;min-width:0}.why b{display:block;font-size:14px}
        .sc{position:relative;height:18px;margin-top:3px}.sc::before{content:'';position:absolute;left:0;right:0;top:7px;height:4px;border-radius:9px;background:linear-gradient(90deg,#d9dedc 50%,#1F7A80 50%)}.sc i{position:absolute;top:1px;left:var(--p);width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--r);box-shadow:0 0 0 2px #fff,0 0 0 3px #0B3B44}
        .tb{padding:2px 20px 18px}.rw{display:grid;grid-template-columns:128px repeat(6,1fr);align-items:center;border-top:1px solid #dfe5e4;padding:5px 0}.rw>*{justify-self:center}.rw>:first-child{justify-self:start}
        .rw.hd{border:0;font-size:12.500px;font-weight:700;padding-bottom:6px}.nm{display:flex;align-items:center;gap:9px;font-size:13px}.nm i{width:18px;height:18px;border-radius:4px;flex:none;box-shadow:inset 0 0 0 1px rgba(11,59,68,.22)}
        .cl{width:44px;height:32px;border-radius:6px;display:grid;place-items:center;font-weight:800;font-size:14px;position:relative;box-shadow:inset 0 0 0 1px rgba(11,59,68,.2);transition:transform .2s,box-shadow .2s}
        .cl.no{background:linear-gradient(to top right,#eef0ef 48.500%,#fff 48.500% 51.500%,#eef0ef 51.500%)!important;color:transparent!important;box-shadow:none}.cl:hover,.cl.hv{transform:scale(1.1)}.cl.at{box-shadow:0 0 0 2px #fff,0 0 0 4px #0B3B44}.cl.pop{animation:pop .5s cubic-bezier(.3,1.6,.5,1)}@keyframes pop{0%{transform:scale(.4)}}
        .s .hero{aspect-ratio:1170/1280;background-image:url(${A}arts/hero-m.webp?v=1)}.s .cta{left:5.130%;top:81%;width:89.750%;height:12.200%;font-size:4.200cqw}
        .s .bar{grid-template-columns:1fr;padding:14px 14px 12px;gap:14px}.s .sw button{flex:1;justify-content:center;padding:11px 8px}.s .tb{padding:0 12px 14px}.s .rw{grid-template-columns:62px repeat(6,1fr)}.s .rw.hd{font-size:11px}.s .nm{font-size:12px;gap:6px}.s .nm i{width:12px;height:12px}.s .cl{width:35px;height:35px}.off,.s .on{display:none}.s .off{display:inline}`,
      html: `<div class="hero" role="img" aria-label="The home page hero: Teaching artists in every NYC classroom, with one red button."><span class="cta">Bring a program to your school</span></div>
        <div class="bar"><div class="sw" role="group" aria-label="Button red"><button type="button" data-r="old"><i style="background:${RED.old}"></i>Original red</button><button type="button" data-r="now"><i style="background:${RED.now}"></i>New red</button></div>
          <div class="out"><div class="big"></div><div class="why"><b></b><div class="sc" aria-hidden="true"><i></i></div></div></div></div>
        <div class="tb"><div class="rw hd"><span>Text color</span>${SET.map((c, i) => `<span>${c[0]}</span>`).join('')}</div>${ROWS.map((r) => `<div class="rw"><span class="nm"><i data-b="${r}" style="background:${SET[r][1]}"></i><span class="on">On ${SET[r][0].toLowerCase()}</span><span class="off">${SET[r][0]}</span></span>${SET.map((c, i) => `<button type="button" class="cl" data-f="${i}" data-b="${r}">Aa</button>`).join('')}</div>`).join('')}</div>`,
      make(h) {
        const st = h.stage, q = (s) => $(h, s), cells = $$(h, '.cl'); let which = 'old', red = RED.old, go = 0;
        const col = (i) => i ? SET[i][1] : red, R = (c) => ratio(col(+c.dataset.f), col(+c.dataset.b));
        const paint = () => {
          const n = ratio('#FFFFFF', red), ok = n >= 4.5; st.style.setProperty('--r', red); st.style.setProperty('--p', pos(n) + '%'); q('.big').innerHTML = two(n) + '<small> to 1</small>'; q('.why b').textContent = ok ? 'White on this red passes. It needs 4.5.' : 'White on this red fails. It needs 4.5.'; q('.nm i[data-b="0"]').style.background = red;
          cells.forEach((c) => { const v = R(c), no = v < 4.5, was = c.classList.contains('no'); c.style.background = col(+c.dataset.b); c.style.color = col(+c.dataset.f); c.classList.toggle('no', no); if (was && !no && c.dataset.up) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } c.dataset.up = 1; });
        };
        const names = () => cells.forEach((c) => c.setAttribute('aria-label', `${SET[c.dataset.f][0]} text on ${SET[c.dataset.b][0]}: ${two(R(c))} to 1, ${R(c) < 4.5 ? 'fails' : 'passes'}`));
        const set = (w, now) => {
          which = w; $$(h, '.sw button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.r === w))); cells.forEach((c) => c.classList.remove('at'));
          const id = ++go, a = rgb(red), b = rgb(RED[w]), t0 = performance.now(), ms = now || REDUCED ? 0 : 480;
          const step = (t) => { if (id !== go) return; const k = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1; red = k < 1 ? hx(a.map((v, i) => v + (b[i] - v) * k)) : RED[w]; paint(); if (k < 1) requestAnimationFrame(step); else names(); };
          ms ? requestAnimationFrame(step) : step(0);
        };
        const read = (c) => { cells.forEach((x) => x.classList.toggle('at', x === c)); const f = SET[c.dataset.f][0], b = SET[c.dataset.b][0], v = R(c); h.say(f === b ? `${f} on itself. Nothing to read.` : `${f} text on ${b === 'Body' ? 'the body text color' : b.toLowerCase()}: ${two(v)} to 1. ${v < 4.5 ? 'Fails.' : 'Passes.'}`); };
        const tell = (w) => h.say(w === 'now' ? 'A darker red. White passes, and three more pairs with it.' : 'The original red. White text on it falls just short.');
        $$(h, '.sw button').forEach((b) => b.addEventListener('click', () => { set(b.dataset.r); tell(b.dataset.r); })); cells.forEach((c) => c.addEventListener('click', () => read(c)));
        const cell = (f, b) => cells.find((c) => +c.dataset.f === f && +c.dataset.b === b);
        const flick = async (w) => { await h.to(q(`[data-r=${w}]`), 750); await h.press(); set(w); tell(w); }, look = async (f, b) => { const c = cell(f, b); await h.to(c, 700); c.classList.add('hv'); await h.press(); c.classList.remove('hv'); read(c); await h.wait(2000); };
        set('old', true);
        return {
          size(w) { st.classList.toggle('s', w < 600); }, reset() { set('old', true); tell('old'); }, release() { $$(h, '.hv').forEach((e) => e.classList.remove('hv')); },
          async script() { await h.wait(2200); await look(3, 0); await flick('now'); await h.wait(2600); await look(3, 0); await look(0, 2); await flick('old'); await h.wait(1700); await flick('now'); await h.wait(3200); },
        };
      },
    };
  }

  // ---- Real products in a frame --------------------------------------------
  // EcoBites and Cyberfem Networks are not redrawn: the frame holds the thing
  // itself (see _backups/build_embeds.sh) and the cursor clicks its real buttons.
  const framed = (o) => ({
    label: o.label, hint: o.hint,
    css: `.stage{background:${o.bg}}iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:${o.bg}}${o.css || ''}`,
    after: o.after,
    html: `<iframe loading="lazy" title="${o.label}"></iframe>`,
    make(h) {
      const f = $(h, 'iframe'); let mode = null, k = 1, up = false;
      const doc = () => f.contentDocument, win = () => f.contentWindow;
      f.addEventListener('load', () => {
        if (!mode || !doc() || doc().URL === 'about:blank') return;
        // a frame must not pull focus or scroll the case study while the demo is driving
        const P = win().HTMLElement.prototype, focus = P.focus;
        P.focus = function () { if (!h.live) focus.call(this, { preventScroll: true }); };
        for (const t of ['pointerdown', 'click', 'keydown', 'input']) doc().addEventListener(t, (e) => e.isTrusted && h.take(), true);
        up = true;
      });
      const t = {
        get mode() { return mode; }, doc, win,
        async get(sel) { for (;;) { const e = up && doc().querySelector(sel); if (e) return e; await h.wait(90); } },
        async show(e) {                               // scroll the frame, never the page
          let s = e.parentElement; const H = f.clientHeight;
          while (s && s !== doc().body && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(win().getComputedStyle(s).overflowY))) s = s.parentElement;
          if (!s || s === doc().body) s = doc().scrollingElement;
          const r = e.getBoundingClientRect(), d = r.bottom > H - 40 ? r.bottom - H + Math.min(150, H * .2) : r.top < 70 ? r.top - 120 : 0;
          if (!d) return; const y = s.scrollTop; await h.tween(620, (q) => { s.scrollTop = y + d * q; });
        },
        async to(e, ms = 750, fx = .5, fy = .5) { await t.show(e); const r = e.getBoundingClientRect(); await h.move((r.left + r.width * fx) * k, (r.top + r.height * fy) * k, ms); },
        async tap(sel, ms, fx, fy) { const e = typeof sel === 'string' ? await t.get(sel) : sel; await t.to(e, ms, fx, fy); await h.press(); (typeof sel === 'string' ? doc().querySelector(sel) || e : e).click(); return e; },
        get k() { return k; }, get up() { return up; },
      };
      o.wire && o.wire(h, t);
      return {
        size(w) {
          const m = w < 600 ? 'phone' : 'web', s = o[m]; k = w / s.w;
          f.style.width = s.w + 'px'; f.style.height = s.h + 'px'; f.style.transform = `scale(${k})`; h.stage.style.height = Math.floor(s.h * k) + 'px';
          if (m !== mode) { mode = m; up = false; f.src = s.src; o.mode && o.mode(h, m); }
        },
        reset() { if (up) o.reset(t); h.say(o.first); },
        script: () => o.script(h, t),
      };
    },
  });

  KINDS.shelf = framed({
    label: 'The EcoBites prototype, reserving a box of food', hint: 'Your turn. This is the working prototype.', bg: '#faf3e6',
    first: 'You browse food, not pantries.',
    web: { src: A + 'eco-app/index.html?embed=web', w: 1000, h: 780 }, phone: { src: A + 'eco-app/index.html?embed=phone', w: 402, h: 874 },
    reset: (t) => t.win().__ebReset && t.win().__ebReset(),
    async script(h, t) {
      const p = t.mode === 'phone' ? 'p' : 'c';
      await t.get(`[data-demo="${p}-listing-l1"]`); await h.wait(1500);
      await t.tap(`[data-demo="${p}-listing-l1"]`, 900); h.say('How many boxes are left is stated before you commit.'); await h.wait(2400);
      if (p === 'p') { await t.tap('[data-demo="p-method-delivery"]'); h.say('Pickup, or a volunteer driver. Both free.'); await h.wait(1300); await t.tap('[data-demo="p-reserve"]'); }
      else {
        await t.tap('[data-demo="c-reserve"]'); h.say('Pickup, or a volunteer driver. Both free.'); await h.wait(1500);
        await t.tap('[data-demo="c-method-delivery"]'); await h.wait(1100); await t.tap('[data-demo="c-place"]');
      }
      h.say('Reserved. A route goes out to nearby drivers.'); await h.wait(2400);
      await t.tap(`[data-demo="${p}-track"]`); h.say('Tracking moves as the driver does.'); await h.wait(10800);
      h.say('Delivered.'); await h.wait(2600);
    },
  });

  // From the front door, and the branch the shelf demo does not take: pickup.
  KINDS.frontdoor = framed({
    label: 'The EcoBites prototype, from the first page to a reserved box', hint: 'Your turn. This is the working prototype.', bg: '#faf3e6',
    first: 'Amara needs food this week. There is no account wall.',
    web: { src: A + 'eco-app/index.html?embed=start', w: 1280, h: 820 }, phone: { src: A + 'eco-app/index.html?embed=startphone', w: 402, h: 874 },
    reset: (t) => t.win().__ebReset && t.win().__ebReset(),
    async script(h, t) {
      if (t.mode === 'phone') {
        await t.get('[data-demo="p-login-guest"]'); await h.wait(1500);
        await t.tap('[data-demo="p-login-guest"]', 900); h.say('No eligibility check, and no paperwork.'); await h.wait(1500);
        await t.tap('[data-demo="p-cat-produce"]'); h.say('Browsing by what she can actually cook.'); await h.wait(1500);
        await t.tap('[data-demo="p-listing-l1"]'); h.say('A produce box, 1.4 miles away.'); await h.wait(1700);
        await t.tap('[data-demo="p-method-pickup"]'); h.say('Pickup this time. Both ways are free.'); await h.wait(1600);
        await t.tap('[data-demo="p-reserve"]'); h.say('Reserved, for $0.00.'); await h.wait(2200); await t.tap('[data-demo="p-track"]');
      } else {
        await t.get('[data-demo="c-find"]'); await h.wait(1500);
        await t.tap('[data-demo="c-find"]', 900); h.say('Three questions, then you\u2019re in.'); await h.wait(1500);
        await t.tap('[data-demo="c-signup-attest"]'); h.say('One declaration, taken at its word.'); await h.wait(1300);
        await t.tap('[data-demo="c-signup-submit"]'); h.say('No documents, and no waiting to be approved.'); await h.wait(1500);
        await t.tap('[data-demo="c-cat-produce"]'); h.say('Browsing by what she can actually cook.'); await h.wait(1400);
        await t.tap('[data-demo="c-listing-l1"]'); h.say('A produce box, 1.4 miles away.'); await h.wait(1600);
        await t.tap('[data-demo="c-reserve"]'); h.say('Pickup, or a volunteer driver. Both free.'); await h.wait(1300);
        await t.tap('[data-demo="c-method-pickup"]'); h.say('Pickup names the place and shows the map.'); await h.wait(1900);
        await t.tap('[data-demo="c-place"]'); h.say('Reserved, for $0.00.'); await h.wait(2200); await t.tap('[data-demo="c-track"]');
      }
      h.say('No driver needed, so the timeline is shorter.'); await h.wait(3200);
    },
  });

  // One order on both surfaces. Side by side when there is room, and on a small
  // screen one phone that changes hands, with the same order in both.
  const side = (h, t, s) => { t.up && t.win().__ebSide && t.win().__ebSide(s); $$(h, '.pk button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === s))); };
  KINDS.handoff = framed({
    label: 'EcoBites on both sides: Amara\u2019s website and Marcus\u2019s phone, sharing one order', hint: 'Your turn. Order on one side, deliver on the other.', bg: '#fff',
    first: 'One order, two surfaces.',
    web: { src: A + 'eco-app/index.html?embed=split', w: 1480, h: 950 }, phone: { src: A + 'eco-app/index.html?embed=pair', w: 402, h: 874 },
    css: `.pk{display:flex;gap:6px;margin-top:12px;font:400 14px/1.3 'IBM Plex Sans',sans-serif}.pk[hidden]{display:none}.pk button{padding:9px 14px;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.16);color:rgba(0,0,0,.72)}.pk button[aria-pressed=true]{background:#1a1815;color:#fff;box-shadow:none}`,
    after: '<div class="pk" role="group" aria-label="Whose phone" hidden><button type="button" data-s="client" aria-pressed="true">Amara\u2019s phone</button><button type="button" data-s="driver" aria-pressed="false">Marcus\u2019s phone</button></div>',
    wire: (h, t) => { t.side = (s) => side(h, t, s); $$(h, '.pk button').forEach((b) => b.addEventListener('click', () => { side(h, t, b.dataset.s); h.say(b.dataset.s === 'driver' ? 'The driver\u2019s side of the same order.' : 'Amara\u2019s side of the same order.'); })); },
    mode: (h, m) => { const p = $(h, '.pk'); if (p) p.hidden = m !== 'phone'; },
    reset(t) { t.win().__ebReset && t.win().__ebReset(); if (t.mode === 'phone') t.side('client'); },
    async script(h, t) {
      const one = t.mode === 'phone', d = (n) => `[data-demo="${n}"]`, turn = async (s) => { if (one) { side(h, t, s); await h.wait(900); } };
      await t.get(d(one ? 'p-reserve' : 'c-reserve')); if (one) side(h, t, 'client'); await h.wait(1500);
      if (one) { await t.tap(d('p-method-delivery'), 900); h.say('Amara asks for delivery.'); await h.wait(1000); await t.tap(d('p-reserve')); }
      else {
        await t.tap(d('c-reserve'), 900); h.say('Amara reserves on the website\u2026'); await h.wait(1200);
        await t.tap(d('c-method-delivery')); h.say('\u2026and asks for delivery.'); await h.wait(1000); await t.tap(d('c-place'));
      }
      h.say('The order is placed.'); await h.wait(1500); await turn('driver');
      await t.get(d('d-route-first')); h.say('The driver\u2019s phone already has the route.'); await h.wait(1700);
      await t.tap(d('d-route-first')); h.say('Two stops, the distance and the cargo, before accepting.'); await h.wait(1900);
      await t.tap(d('d-accept')); h.say('Accepted.'); await h.wait(1000); await turn('client');
      await t.tap(d(one ? 'p-track' : 'c-track')); h.say('Amara\u2019s tracking page already knows.'); await h.wait(2000); await turn('driver');
      await t.tap(d('d-check-0')); h.say('Cargo checked at the pantry.'); await h.wait(800);
      await t.tap(d('d-confirm-pickup')); await h.wait(1300); await t.tap(d('d-start')); h.say('On the road.'); await h.wait(1600);
      await t.tap(d('d-arrived')); h.say('At the door.'); await h.wait(1200); await t.tap(d('d-complete')); await h.wait(700); await turn('client');
      h.say('Delivered, and Amara is told without asking.'); await h.wait(3400);
    },
  });

  KINDS.network = framed({
    label: 'The Cyberfem Networks exhibition', hint: 'Your turn. This is the exhibition itself.', bg: '#08080a',
    first: 'Nine works, wired to three threads.',
    web: { src: A + 'cyberfem/index.html', w: 1200, h: 952 }, phone: { src: A + 'cyberfem/index.html', w: 390, h: 740 },
    reset(t) { t.doc().querySelectorAll('.win-close').forEach((b) => b.click()); const a = t.doc().querySelector('.hub[aria-pressed="true"]'); a && a.click(); t.doc().scrollingElement.scrollTop = 0; },
    async script(h, t) {
      await t.get('.node'); await h.wait(1300);
      for (const n of ['identity', 'resistance', 'bodies']) {
        await t.tap('.hub-' + n, 800, .5, .3); h.say('Following ' + (n === 'bodies' ? 'networked bodies' : n) + ': ' + t.doc().querySelectorAll('.node:not(.dim)').length + ' of 9 works light up.'); await h.wait(2200);
      }
      const hov = (e, on) => e.dispatchEvent(new (t.win().MouseEvent)(on ? 'mouseenter' : 'mouseleave'));
      const n = await t.get('.node[data-work="my-boyfriend"]'); await t.to(n, 800); hov(n, true); await h.wait(700); await h.press(); n.click(); hov(n, false);
      h.say('Every work opens in a window, with a link to the original.'); await h.wait(2000);
      if (t.mode === 'web') {
        const w = await t.get('.win'), b = w.querySelector('.win-bar'); await t.to(b, 600, .35); h.cur.classList.add('dn');
        const r = w.getBoundingClientRect(), [cx, cy] = h.at, gx = Math.min(180, 1180 - r.right), gy = -20;
        await h.tween(900, (e) => { w.style.left = r.left + gx * e + 'px'; w.style.top = r.top + gy * e + 'px'; h.at = [cx + gx * e * t.k, cy + gy * e * t.k]; h.cur.style.transform = `translate(${h.at[0] - 3}px,${h.at[1] - 2}px)`; });
        h.cur.classList.remove('dn'); await h.wait(1500);
      } else await h.wait(1200);
      await t.tap('.win-close', 600); await h.wait(700);
    },
  });

  // ---- ArtsConnection: the program finder ----------------------------------
  // Rebuilt from the final desktop and mobile designs. Copy is the design's own.
  {
    const G = ['Pre-K', 'K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
    const BAND = { 'Pre-K': [0, 0], 'K\u20132': [1, 3], '3\u20135': [4, 6], '6\u20138': [7, 9], '9\u201312': [10, 13] };
    const ART = { Dance: ['#734270', '#fff', 'Pre-K\u201312', 'dance'], Music: ['#ebba50', '#1a3b44', 'Pre-K\u201312', 'music'], Theater: ['#a8d1d3', '#1a3b44', 'K\u201312', 'theater'], 'Visual & Media': ['#3a7881', '#fff', 'K\u201312', 'visual & media'] };
    const R = [
      ['Dance', 'Creative Movement', 'Pre-K', '2', '10\u201320', 1], ['Dance', 'Hip-Hop Dance', '3', '12', '10\u201320', 0], ['Dance', 'Culturally Specific Dance Forms', '2', '12', '10\u201330', 1],
      ['Dance', 'Dance & Storytelling', 'K', '5', '10', 1], ['Dance', 'Choreography Lab', '6', '12', '15\u201330', 0],
      ['Music', 'Steelpan Ensemble', '4', '12', '15\u201330', 0], ['Music', 'Rhythm & Percussion', 'K', '5', '10\u201320', 1], ['Music', 'Songwriting Workshop', '6', '12', '10\u201315', 1], ['Music', 'Music & Movement', 'Pre-K', '3', '10\u201315', 1],
      ['Theater', 'Story Theater', 'K', '5', '10\u201320', 1], ['Theater', 'Playwriting', '6', '12', '15\u201320', 1], ['Theater', 'Shakespeare in the Classroom', '6', '12', '15\u201330', 1], ['Theater', 'Puppetry', 'K', '5', '10', 1],
      ['Visual & Media', 'Murals & Public Art', '3', '12', '15\u201330', 1], ['Visual & Media', 'Printmaking', 'K', '8', '10\u201315', 1], ['Visual & Media', 'Digital Photography', '6', '12', '10\u201320', 0],
      ['Visual & Media', 'Animation & Stop Motion', '4', '12', '15\u201320', 0], ['Visual & Media', 'Ceramics & Sculpture', 'K', '12', '10\u201320', 1],
    ];
    const e = (v) => v.replace('&', '&amp;'), hex = (c) => `<i class="hx" style="background:${c}"></i>`;
    const tick = (g, v, extra = '') => `<button type="button" role="checkbox" class="ck" data-g="${g}" data-v="${e(v)}" aria-checked="false"><i class="bx"></i>${g === 'art' ? hex(ART[v][0]) : ''}<span>${e(v)}</span>${extra}</button>`;
    KINDS.finder = {
      label: 'The program finder with its filters working',
      hint: 'Your turn. Pick a filter, the list answers straight away.',
      css: `
        .stage{background:#f9f4ea;color:#1a3b44;letter-spacing:0}
        .pg{position:absolute;left:0;top:0;transform-origin:0 0;font:400 15px/1.45 'Atkinson Hyperlegible Next','Atkinson Hyperlegible','IBM Plex Sans',sans-serif;display:flex;gap:28px;padding:0 0 0 32px}
        .hx{width:10px;height:11px;flex:none;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
        .side{width:252px;flex:none;align-self:flex-start;margin-top:28px;background:#fff;border-radius:14px;box-shadow:0 0 0 1px rgba(11,59,68,.1);padding:20px 22px 18px}
        .sh{display:flex;justify-content:space-between;align-items:center}.sh b{font-size:18px;font-weight:700}
        .clr{color:#3a7881;font-weight:700;font-size:14px;padding:6px 0}
        .lb{font-size:12px;font-weight:700;letter-spacing:.1em;color:#4c6166;margin:16px 0 6px}
        .ck{display:flex;align-items:center;gap:10px;width:100%;padding:4px 0;font-size:15.500px}.ck em{margin-left:auto;font-style:normal;color:#5b6d71;font-size:14px}
        .bx{width:19px;height:19px;border:2px solid #1a3b44;border-radius:5px;flex:none;display:grid;place-items:center;background:#fff}
        .ck[aria-checked=true]{font-weight:700}.ck[aria-checked=true] .bx{background:#3a7881;border-color:#3a7881}
        .ck[aria-checked=true] .bx::after,.gb[aria-pressed=true]::before{content:'';width:9px;height:5px;border:solid #fff;border-width:0 0 2px 2px;transform:rotate(-45deg) translate(1px,-1px)}
        .gbs{display:flex;flex-wrap:wrap;gap:7px}.gb{display:inline-flex;align-items:center;gap:7px;padding:7px 14px;border-radius:99px;box-shadow:inset 0 0 0 1.500px #1a3b44;font-weight:700;font-size:14px;background:#fff}
        .gb[aria-pressed=true]{background:#1a3b44;color:#fff}
        .nt{font-size:13px;color:#4c6166;margin-top:16px;line-height:1.4}
        .res{flex:1;min-width:0;overflow:auto;overscroll-behavior:auto;padding:28px 32px 60px 2px;position:relative}
        .rh{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.rh h3{font-size:22px;line-height:1.25;font-weight:700}.rh p{font-size:14px;color:#4c6166;margin-top:3px}
        .srt{font-size:14px;padding:11px 14px;border-radius:9px;background:#fff;box-shadow:inset 0 0 0 1px #8fa3a6;white-space:nowrap;display:flex;gap:34px}
        .jp{display:flex;align-items:center;gap:9px;margin:18px 0 4px;font-weight:700;font-size:14px;color:#4c6166}.jp button{padding:8px 16px;border-radius:99px;background:var(--c);color:var(--t);font-weight:700}
        .sec{padding-top:24px}.sc{display:flex;align-items:center;gap:15px;padding-bottom:13px;border-bottom:3px solid var(--c)}.sc img{width:106px;height:70px;object-fit:cover;border-radius:10px}
        .sc h2{font:900 38px/1 'Big Shoulders Display',sans-serif}.sc p{font-size:14px;color:#4c6166;margin-top:4px}.sc .ab{margin-left:auto;align-self:flex-end;color:#3a7881;font-weight:700;font-size:14px;white-space:nowrap}
        .g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:18px}
        .c{background:#fff;border-radius:12px;border-top:6px solid var(--c);box-shadow:0 0 0 1px rgba(11,59,68,.08);padding:14px 16px 15px;display:flex;flex-direction:column;min-height:186px}
        .c .k{display:flex;align-items:center;gap:7px;font-size:11.500px;letter-spacing:.09em;font-weight:700}.c h4{font-size:18px;line-height:1.2;font-weight:700;margin-top:8px}
        .c p{font-size:13.500px;color:#4c6166;margin-top:6px}.tg{display:flex;gap:6px;margin:9px 0 14px}.tg span{background:#f9f4ea;border-radius:99px;padding:4px 10px;font-size:12.500px;font-weight:700}
        .c .vw{margin-top:auto;color:#3a7881;font-weight:700;font-size:14.500px}
        [hidden]{display:none!important}.no{padding:40px 0;font-size:16px}
        .mb,.sf,.sx{display:none}
        .m .pg{display:block;padding:0;font-size:16px}.m .mb{display:flex;gap:12px;padding:12px 20px;background:#fff;border-bottom:1px solid #dfe3df;height:77px}
        .mb .fb{flex:1;height:52px;border-radius:99px;background:#1a3b44;color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px}
        .mb .srt{flex:1;border-radius:99px;align-items:center;justify-content:space-between;gap:8px;font-weight:700;padding:0 18px;box-shadow:inset 0 0 0 1.500px #1a3b44}
        .m .res{padding:24px 20px 40px;height:calc(100% - 77px)}.m .rh .srt,.m .jp,.m .sc .ab{display:none}.m .g{grid-template-columns:1fr}.m .c{min-height:0}
        .m .side{position:absolute;inset:44px 0 0;width:auto;margin:0;align-self:stretch;z-index:20;border-radius:22px 22px 0 0;padding:20px 20px 0;overflow:auto;transform:translateY(110%);visibility:hidden;transition:transform .34s cubic-bezier(.2,.8,.2,1),visibility 0s .34s}
        .m .sheet .side{transform:none;visibility:visible;transition:transform .34s cubic-bezier(.2,.8,.2,1)}
        .m .pg::after{content:'';position:absolute;inset:0;background:#1a3b44;opacity:0;pointer-events:none;transition:opacity .3s;z-index:10}.m .sheet::after{opacity:.6}
        .m .sh b{font:900 30px/1 'Big Shoulders Display',sans-serif}.m .sh .clr{display:none}.m .sx{display:grid;width:46px;height:46px;border-radius:50%;box-shadow:inset 0 0 0 1.500px #1a3b44;place-items:center;font-size:20px}
        .m .ck{min-height:44px;font-size:16px}.m .bx{width:23px;height:23px}.m .gb{padding:12px 18px;font-size:15px}.m .nt{display:none}
        .m .sf{display:flex;align-items:center;gap:22px;position:sticky;bottom:0;background:#fff;margin:14px -20px 0;padding:12px 20px;border-top:1px solid #dfe3df}.sf .clr{text-decoration:underline;padding-left:14px}
        .sf .go{flex:1;height:52px;border-radius:99px;background:#CC2F1C;color:#fff;font-weight:700;text-align:center}`,
      html: `<div class="pg"><div class="mb"><button type="button" class="fb"><svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M1.500 2h15M4 7h10M6.500 12h5"/></svg>Filters</button><span class="srt">Sort: Art form <i>&#9662;</i></span></div>
        <div class="side" role="group" aria-label="Filter programs"><div class="sh"><b>Filter programs</b><button type="button" class="clr">Clear all</button><button type="button" class="sx" aria-label="Close filters">&times;</button></div>
          <div class="lb">ART FORM</div>${Object.keys(ART).map((a) => tick('art', a, `<em>${R.filter((r) => r[0] === a).length}</em>`)).join('')}
          <div class="lb">GRADE BAND</div><div class="gbs">${Object.keys(BAND).map((b) => `<button type="button" class="gb" data-g="band" data-v="${b}" aria-pressed="false">${b}</button>`).join('')}</div>
          <div class="lb">FORMAT</div>${['Residency', 'Performance', 'Family event'].map((v) => tick('fmt', v)).join('')}
          <div class="lb">SETTING</div>${['School day', 'After school'].map((v) => tick('set', v)).join('')}
          <p class="nt">Results update as soon as you pick a filter.</p><div class="sf"><button type="button" class="clr">Clear all</button><button type="button" class="go"></button></div></div>
        <div class="res"><div class="rh"><div><h3 aria-live="polite"></h3><p></p></div><span class="srt">Sort: By art form <i>&#9662;</i></span></div>
          <div class="jp"><span>Jump to:</span>${Object.entries(ART).map(([a, c]) => `<button type="button" data-j="${e(a)}" style="--c:${c[0]};--t:${c[1]}">${e(a)}</button>`).join('')}</div>
          ${Object.entries(ART).map(([a, c], i) => `<section class="sec" data-a="${e(a)}" style="--c:${c[0]}"><div class="sc"><img src="${A}arts/${i}.webp${V}" alt="" width="212" height="140"><div><h2>${e(a)}</h2><p></p></div><span class="ab">About ${e(c[3])} residencies &rarr;</span></div>
            <div class="g">${R.map((r, n) => r[0] === a ? `<div class="c" data-n="${n}"><span class="k">${hex(c[0])}${e(a).toUpperCase().replace('&AMP;', '&amp;')}</span><h4>${e(r[1])}</h4><p>Grades ${r[2]}\u2013${r[3]} &middot; ${r[4]} sessions</p><div class="tg"><span>${r[5] ? 'School day' : 'After school'}</span><span>Residency</span></div><span class="vw">View program &nbsp;&rarr;</span></div>` : '').join('')}</div></section>`).join('')}
          <div class="no" hidden>No programs match. Take one filter off.</div></div></div>`,
      make(h) {
        const st = h.stage, pg = $(h, '.pg'), res = $(h, '.res'), ch = $$(h, '[data-g]'), cs = $$(h, '.c'), secs = $$(h, '.sec'); let k = 1, m = false;
        const att = (c) => c.dataset.g === 'band' ? 'aria-pressed' : 'aria-checked', isOn = (c) => c.getAttribute(att(c)) === 'true';
        const on = (g) => ch.filter((c) => c.dataset.g === g && isOn(c)).map((c) => c.dataset.v);
        const draw = () => {
          const a = on('art'), b = on('band'), s = on('set'), f = on('fmt'); let n = 0;
          flip([...secs, ...cs], () => {
            cs.forEach((c) => {
              const r = R[c.dataset.n], lo = G.indexOf(r[2]), hi = G.indexOf(r[3]);
              const ok = (!a.length || a.includes(r[0])) && (!b.length || b.some((v) => lo <= BAND[v][1] && hi >= BAND[v][0])) && (!s.length || s.includes(r[5] ? 'School day' : 'After school')) && (!f.length || f.includes('Residency'));
              c.hidden = !ok; n += ok;
            });
            secs.forEach((x) => { const q = x.querySelectorAll('.c:not([hidden])').length; x.hidden = !q; x.querySelector('.sc p').innerHTML = `${q} program${q === 1 ? '' : 's'} &middot; Grades ${ART[x.dataset.a][2]}`; });
            $(h, '.no').hidden = !!n;
          }, k);
          $(h, '.rh h3').textContent = n === 18 ? 'Showing all 18 programs' : `Showing ${n} program${n === 1 ? '' : 's'}`; $(h, '.go').textContent = `Show ${n} program${n === 1 ? '' : 's'}`;
          res.scrollTop = 0;
        };
        const tog = (c, v) => { c.setAttribute(att(c), String(v === undefined ? !isOn(c) : v)); draw(); };
        const get = (v) => ch.find((c) => c.dataset.v === v), clear = () => { ch.forEach((c) => c.setAttribute(att(c), 'false')); draw(); };
        const sheet = (v) => pg.classList.toggle('sheet', v);
        ch.forEach((c) => c.addEventListener('click', () => tog(c))); $$(h, '.clr').forEach((b) => b.addEventListener('click', clear));
        $(h, '.fb').addEventListener('click', () => sheet(true)); $(h, '.sx').addEventListener('click', () => sheet(false)); $(h, '.go').addEventListener('click', () => sheet(false));
        const jump = (y) => res.scrollTo({ top: y, behavior: REDUCED ? 'auto' : 'smooth' });
        $$(h, '[data-j]').forEach((b) => b.addEventListener('click', () => { const x = secs.find((s) => s.dataset.a === b.dataset.j); if (!x.hidden) jump(x.offsetTop); }));
        draw();
        return {
          size(w) {
            m = w < 600; st.classList.toggle('m', m); const W = m ? 390 : 1060, H = m ? 700 : 830; k = w / W;
            pg.style.width = W + 'px'; pg.style.height = H + 'px'; pg.style.transform = `scale(${k})`; st.style.height = Math.floor(H * k) + 'px'; $(h, '.rh p').textContent = `Grouped by art form. ${m ? 'Use Filters' : 'Pick filters'} to narrow the list.`;
          },
          release(taken) { if (taken) { ch.some(isOn) && clear(); } }, reset() { sheet(false); clear(); h.say('All eighteen on the page from the start.'); },
          async script() {
            await h.wait(1500);
            if (m) { await h.to($(h, '.fb'), 800); await h.press(); sheet(true); await h.wait(900); }
            else { await h.tween(1700, (q) => { res.scrollTop = 420 * q; }); await h.wait(500); }
            for (const [v, line] of [['Visual & Media', 'Pick an art form.'], ['6\u20138', 'Pick a grade band. There is no Apply button.'], ['After school', 'Pick a setting, and two programs are left.']]) {
              const c = get(v), sd = $(h, '.side');
              if (m) { const d = c.getBoundingClientRect().bottom - st.getBoundingClientRect().bottom + 110 * k; if (d > 0) { const y = sd.scrollTop; await h.tween(500, (q) => { sd.scrollTop = y + d / k * q; }); } }
              await h.to(c, 750, .3); await h.press(); tog(c, true); h.say(line); await h.wait(1800);
            }
            if (m) { await h.to($(h, '.go'), 600); await h.press(); sheet(false); await h.wait(2400); }
            else { await h.wait(1300); await h.to($(h, '.clr'), 700); await h.press(); clear(); h.say('Clear all, and everything is back.'); await h.wait(1300); }
          },
        };
      },
    };
  }

  customElements.define('pf-demo', PfDemo);

  // ---- Product films: the whole product first, before any of the process ----
  // Each is made in _backups/films/studio (see its README). The line under it
  // follows the picture, so the film reads without sound and needs no text burned in.
  const FILMS = {
    ncs: { label: 'New Craft Society: work scattered across a desktop is captured into one process, shared with the team, and published as a project page', sound: true, lines: [
      [0, 'One landing page, spread across every app you own.'], [4.6, 'Then someone asks how you got here.'], [9.2, 'Press the hotkey, drag, and it\u2019s captured.'], [14.3, 'Now it\u2019s all in one place, in order.'],
      [19.2, 'The same pieces as a moodboard, or a canvas.'], [22.7, 'The team works in it together.'], [27.2, 'Share it as a design process.'], [29.3, 'Now one link answers the question.'], [36, 'And it has its own project page on the website.']] },
    rebound: { label: 'Rebound: a cancelled flight, from the alert to the trip fixed', sound: true, lines: [
      [0, 'Day 1 in Lisbon. Everything is on track.'], [2.7, 'Then Hana\u2019s flight is cancelled.'], [5.7, 'What it breaks, most urgent first.'], [9.1, 'New flights, ranked by how much of the trip they save.'],
      [14.5, 'The messages are already drafted. Nothing sends until you approve.'], [19.6, 'Three plans sorted, and everyone knows.']] },
    ecobites: { label: 'EcoBites: one free order, followed on the website and on the driver\u2019s phone', sound: true, lines: [
      [0, 'One website for finding food, one app for the people who bring it.'], [2.6, 'Amara reserves a box of produce, for free.'], [4.6, 'She picks delivery, and places the order.'], [7.6, 'A driver nearby has the route right away.'],
      [10.4, 'He sees the stops and the distance before he accepts.'], [13.3, 'Her tracking updates as he moves.'], [15.8, 'He checks the box at the pantry, then drives.'], [22.6, 'Delivered, on both screens.']] },
    arts: { v: 7, label: 'The ArtsConnection redesign: from the home page to a residency, on desktop and phone', sound: true, lines: [
      [0, 'A school leader lands on the home page.'], [2.7, 'One finder for all 18 programs.'], [7.1, 'One page with grades, length and cost up front.'], [10.4, 'What students learn, and how the ten weeks run.'], [14.4, 'And the same path on a phone.']] },
    cyberfem: { label: 'The Cyberfem Networks exhibition: dialing in, following a thread and opening a work', sound: true, lines: [
      [0, 'Dial in.'], [4.2, 'Nine works, wired together.'], [6.1, 'Follow a thread, and the works that share it light up.'], [12.1, 'Open a work in its own window.'], [18.1, 'Or browse all nine as an index.']] },
    optika: { label: 'Optika: the logo, the product grid and its edge cases', sound: true, lines: [
      [0, 'An O and a p that read as a lens.'], [3, 'The brand at work on a product grid.'], [6.5, 'Black and white until you hover.'], [10, 'Four frames across, broken once.'], [13.6, 'Designed for the empty, single and failed results too.'], [17.1, 'One mark, on any color.']] },
  };
  class PfFilm extends HTMLElement {
    connectedCallback() {
      const k = this.getAttribute('kind'), f = FILMS[k]; if (!f) return;
      if (!this.v) {
        const r = this.attachShadow({ mode: 'open' });
        r.innerHTML = `<style>${BASE} video{display:block;width:100%;height:auto;aspect-ratio:1648/1030;cursor:pointer}.bt{display:flex;gap:16px;flex:none}.foot .snd{min-width:92px;text-align:right}</style><video src="./films/${k}.mp4?v=${f.v || 6}" poster="./films/${k}.webp?v=${f.v || 3}" width="1648" height="1030" loop muted playsinline preload="${REDUCED ? 'none' : 'auto'}" aria-label="${f.label}"></video><div class="foot"><span>${f.lines[0][1]}</span><div class="bt">${f.sound ? '<button type="button" class="snd">Turn on sound</button>' : ''}<button type="button" class="pp">Pause</button></div></div>`;
        const v = this.v = r.querySelector('video'), line = r.querySelector('span'), b = r.querySelector('.pp'), snd = r.querySelector('.snd'); v.muted = true; this.auto = !REDUCED;
        const paint = () => { b.textContent = v.paused ? 'Play film' : 'Pause'; };
        const flip = () => { this.auto = v.paused; v.paused ? v.play().catch(() => {}) : v.pause(); };
        b.addEventListener('click', flip); v.addEventListener('click', flip); v.addEventListener('play', paint); v.addEventListener('pause', paint); paint();
        // browsers only start a film on its own if it is silent, so the sound waits for a click
        if (snd) snd.addEventListener('click', () => { v.muted = !v.muted; snd.textContent = v.muted ? 'Turn on sound' : 'Mute'; if (!v.muted && v.paused) { this.auto = true; v.play().catch(() => {}); } });
        v.addEventListener('timeupdate', () => { let t = f.lines[0][1]; for (const l of f.lines) if (v.currentTime >= l[0]) t = l[1]; if (line.textContent !== t) line.textContent = t; });
      }
      this.io = new IntersectionObserver((es) => { es[es.length - 1].isIntersecting ? this.auto && this.v.play().catch(() => {}) : this.v.pause(); }, { threshold: .15 });
      // the opening sequence (intro.js) covers the page on arrival: start once it has gone
      const start = () => { if (!this.isConnected) return; document.querySelector('.intro') ? setTimeout(start, 120) : this.io.observe(this.v); };
      setTimeout(start, 60);
    }
    disconnectedCallback() { this.io && this.io.disconnect(); this.v && this.v.pause(); }
  }
  customElements.define('pf-film', PfFilm);
})();
