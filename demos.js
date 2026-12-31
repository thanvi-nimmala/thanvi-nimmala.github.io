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

  const FONTS = { finder: 'Atkinson+Hyperlegible+Next:wght@400;600;700;800&family=Big+Shoulders+Display:wght@800;900' };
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

  // ---- Real products in a frame --------------------------------------------
  // EcoBites and Cyberfem Networks are not redrawn: the frame holds the thing
  // itself (see _backups/build_embeds.sh) and the cursor clicks its real buttons.
  const framed = (o) => ({
    label: o.label, hint: o.hint,
    css: `.stage{background:${o.bg}}iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:${o.bg}}`,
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
        get k() { return k; },
      };
      return {
        size(w) {
          const m = w < 600 ? 'phone' : 'web', s = o[m]; k = w / s.w;
          f.style.width = s.w + 'px'; f.style.height = s.h + 'px'; f.style.transform = `scale(${k})`; h.stage.style.height = Math.floor(s.h * k) + 'px';
          if (m !== mode) { mode = m; up = false; f.src = s.src; }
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
        .sf .go{flex:1;height:52px;border-radius:99px;background:#bb3e2c;color:#fff;font-weight:700;text-align:center}`,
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
    rebound: { label: 'Rebound: a cancelled flight, from the alert to the trip fixed', lines: [
      [0, 'Day 1 in Lisbon. Everything is on track.'], [2.7, 'Then Hana\u2019s flight is cancelled.'], [5.7, 'What it breaks, most urgent first.'], [9.1, 'New flights, ranked by how much of the trip they save.'],
      [14.5, 'The messages are already drafted. Nothing sends until you approve.'], [19.6, 'Three plans sorted, and everyone knows.']] },
    ecobites: { label: 'EcoBites: one free order, followed on the website and on the driver\u2019s phone', lines: [
      [0, 'One website for finding food, one app for the people who bring it.'], [2.6, 'Amara reserves a box of produce, for free.'], [4.6, 'She picks delivery, and places the order.'], [7.6, 'A driver nearby has the route right away.'],
      [10.4, 'He sees the stops and the distance before he accepts.'], [13.3, 'Her tracking updates as he moves.'], [15.8, 'He checks the box at the pantry, then drives.'], [22.6, 'Delivered, on both screens.']] },
    arts: { label: 'The ArtsConnection redesign: from the home page to a residency, on desktop and phone', lines: [
      [0, 'A school leader lands on the home page.'], [2.7, 'One finder for all 18 programs.'], [7.1, 'One page with grades, length and cost up front.'], [10.4, 'What students learn, and how the ten weeks run.'], [14.4, 'And the same path on a phone.']] },
    cyberfem: { label: 'The Cyberfem Networks exhibition: dialing in, following a thread and opening a work', lines: [
      [0, 'Dial in.'], [4.2, 'Nine works, wired together.'], [6.1, 'Follow a thread, and the works that share it light up.'], [12.1, 'Open a work in its own window.'], [18.1, 'Or browse all nine as an index.']] },
    optika: { label: 'Optika: the logo, the product grid and its edge cases', lines: [
      [0, 'An O and a p that read as a lens.'], [3, 'The brand at work on a product grid.'], [6.5, 'Black and white until you hover.'], [10, 'Four frames across, broken once.'], [13.6, 'Designed for the empty, single and failed results too.'], [17.1, 'One mark, on any color.']] },
  };
  class PfFilm extends HTMLElement {
    connectedCallback() {
      const k = this.getAttribute('kind'), f = FILMS[k]; if (!f) return;
      if (!this.v) {
        const r = this.attachShadow({ mode: 'open' });
        r.innerHTML = `<style>${BASE} video{display:block;width:100%;height:auto;aspect-ratio:1648/1030;cursor:pointer}.bt{display:flex;gap:16px;flex:none}.foot .snd{min-width:92px;text-align:right}</style><video src="./films/${k}.mp4?v=5" poster="./films/${k}.webp?v=3" width="1648" height="1030" loop muted playsinline preload="${REDUCED ? 'none' : 'auto'}" aria-label="${f.label}"></video><div class="foot"><span>${f.lines[0][1]}</span><div class="bt">${f.sound ? '<button type="button" class="snd">Turn on sound</button>' : ''}<button type="button" class="pp">Pause</button></div></div>`;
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
