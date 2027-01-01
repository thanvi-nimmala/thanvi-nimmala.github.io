// Landing: a rail of type beside a grid of project cards, after jennwchoi.com.
//
// The left rail says who she is and where to go and stays put; the work scrolls
// past it as two staggered columns of cards. Clicking a cover morphs it into the
// case-study hero (View Transitions), and coming back shrinks it into the card it
// came from, with the grid scrolled where you left it.
//
// This owns its DOM outright, and lives OUTSIDE <x-dc>, because the runtime is
// React: DOM injected into a React-managed subtree left the reconciler trying to
// removeChild nodes it no longer owned, which blanked the page on view changes.
// `#stage-root` is a sibling of <x-dc>, so React never sees it.
//
// index.html renders an empty `#stage-root`; everything below builds it, and
// shows it only while the home view is up.
(() => {
  'use strict';
  if (window.__showcaseInit) return;   // the runtime executes helmet scripts twice
  window.__showcaseInit = true;

  // Two shelves. Work is the hired-designer case: a brief, a team, a result.
  // Play is the work that answers to nobody, made because it was interesting.
  // They share the rail and the grid; only the list changes.
  const WORK = [
    // Each card shows the thing itself rather than a cover: the ones that are
    // better in motion play, the one that is about a composed page holds still.
    { title: 'New Craft Society', blurb: 'a tool that makes design process visible. 100+ beta signups',
      accent: '#456525', year: '2026', page: 'ncs', skills: ['ux','systems','research'], tags: ['Design tooling', '0\u21921'],
      media: { kind: 'video', ar: 1.5, src: './deck/card-ncs-home.mp4?v=2', poster: './deck/card-ncs-home-poster.webp?v=2' } },
    { title: 'Rebound', blurb: 'a travel app that saves the whole group trip when one flight is cancelled',
      // the app's own primary, sampled from the build: calm blue on warm paper
      accent: '#1f5585', year: '2026', page: 'reb', skills: ['ux','systems','research'], tags: ['Travel', '0→1'],
      media: { kind: 'image', ar: 1.5, src: './rebound/card.webp?v=1' } },
    { title: 'ArtsConnection', blurb: 'a redesign that gets NYC schools to the right arts program',
      accent: '#cc2f1c', year: '2026', page: 'arts', skills: ['ux','research','a11y'], tags: ['Nonprofit', 'Responsive web'],
      media: { kind: 'image', ar: 1.5, src: './arts/card-arts.webp?v=3' } },
    { title: 'Optika', blurb: 'a prescription eyewear brand built from the mark up, with a style guide to hold it',
      // the brand's own oxblood, the primary in its style guide
      accent: '#6f0406', year: '2026', page: 'opt', skills: ['brand','systems','a11y'], tags: ['Brand identity', 'Design system'],
      media: { kind: 'image', ar: 1.5, src: './optika/card-optika.webp?v=2' } },
    { title: 'EcoBites', blurb: 'free food from nearby pantries, reserved on any device and driven over by a neighbour',
      accent: '#0d7049', year: '2024', page: 'eco', skills: ['ux','research','a11y'], tags: ['Civic tech', 'Two-sided service'],
      // the two surfaces as they actually look: the shelf you browse on the web,
      // and the route a driver claims on their phone, one order apart
      media: { kind: 'image', ar: 1.5, src: './eco/card-ecobites.webp?v=2' } }
  ];
  const PLAY = [
    { title: 'Motion Grid', blurb: 'twenty small drawings that never hold still',
      // the blueprint tile
      accent: '#182150', year: '2026', page: 'grid', skills: [], tags: ['Motion', 'Canvas'],
      media: { kind: 'image', ar: 1.5, src: './studies/card-grid.webp?v=1' } },
    { title: 'Hands', blurb: 'five reaching arms typed out in ASCII',
      // the deepest pink, where the gradient ends
      accent: '#c60a50', year: '2026', page: 'hands', skills: [], tags: ['ASCII', 'Motion'],
      media: { kind: 'image', ar: 1.5, src: './studies/card-hands.webp?v=1' } },
    { title: 'Letter Field', blurb: 'three letters that gather around your cursor',
      // the forest green the letters are set in
      accent: '#20331a', year: '2026', page: 'letters', skills: [], tags: ['Typography', 'Motion'],
      media: { kind: 'image', ar: 1.5, src: './studies/card-letters.webp?v=1' } },
    { title: 'Cyberfem Networks', blurb: 'an exhibition that could only exist on the web',
      accent: '#8a1f6a', year: '2025', page: 'net', skills: [], tags: ['Curation', 'Net art'],
      media: { kind: 'video', ar: 1.5, src: './netart/card-netart.mp4?v=4',
               poster: './netart/card-netart-poster.webp?v=4' } },
    { title: 'Quilt', blurb: 'eighteen patches sewn out of CSS gradients',
      // the oxblood every patch is cut from
      accent: '#541010', year: '2025', page: 'quilt', skills: [],
      tags: ['Net art', 'CSS'],
      media: { kind: 'image', ar: 1.5, src: './quilt/card-quilt.webp?v=1' } },
    { title: 'Mesh', blurb: 'a poster built from one blend and one mirror',
      // the red-violet of the blend where it runs densest
      accent: '#9c3f8c', year: '2022', page: 'mesh', skills: [],
      tags: ['Typography', 'Poster'],
      // the sheet whole on its own lilac, the way a poster sits on a wall
      media: { kind: 'image', ar: 1.5, src: './mesh/card-mesh.webp?v=1' } }
  ];
  // The filter above the grid, for someone scanning for one kind of work. Each
  // project lists its keys in `skills`, taken from the Role and Skills lines of
  // its own case study, so a filter never claims more than the page shows.
  const FILTERS = [
    { k: 'all', t: 'All' },
    { k: 'ux', t: 'UX design' },
    { k: 'brand', t: 'Brand identity' },
    { k: 'systems', t: 'Design systems' },
    { k: 'research', t: 'Research' },
    { k: 'a11y', t: 'Accessibility' }
  ];
  const ALL = WORK.concat(PLAY);
  const SHELF = { work: WORK, play: PLAY };

  const SECTIONS = [
    { t: 'Work', href: '#top', view: 'work' },
    { t: 'About', href: '#about' },
    { t: 'Play', href: '#play', view: 'play' },
    { t: 'R\u00e9sum\u00e9', href: '#resume' }
  ];
  const LINKS = [
    { t: 'Email', href: 'mailto:thanvi.nimmala@gmail.com' },
    { t: 'LinkedIn', href: 'https://www.linkedin.com/in/thanvi-nimmala/', ext: true }
  ];

  const st = { filter: 'all', hover: null, el: null, accent: null, scroll: { work: 0, play: 0 } };
  window.__stage = st;

  // The hash is the authority, not a DOM marker: hashchange fires before the
  // runtime has re-rendered, so reading the DOM there still reports the old view
  // and the landing would sit over the next one until the next frame. These are
  // the same values the page component treats as home.
  const HOME = ['', '#', '#top', '#work'];
  // #archive was this shelf's name for a while; links sent then still work
  const PLAY_HASH = ['#play', '#archive'];
  // which shelf a hash puts on the stage, or null for a view the runtime owns
  const shelfOf = (h) =>
    HOME.includes(h) ? 'work' : PLAY_HASH.includes(h) ? 'play' : null;

  // ---- build ---------------------------------------------------------------

  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  // ---- the watcher -----------------------------------------------------------
  //
  // A small flower beside the name that looks at the pointer, after the
  // eye tracker on bencho.dev, rewritten here as plain DOM because this file is
  // not React. The eyes are points on a sphere, not stickers sliding across a
  // disc: looking left turns the face, so each eye travels along the curve and
  // narrows as it turns away. One turn (yaw, pitch) is sprung toward the
  // pointer and both eyes are read off it, so they can never disagree. It
  // relaxes to face you when the pointer leaves, blinks now and then, and
  // says something when clicked.
  const EYE = { size: 58, follow: 0.06, damp: 0.78 };
  const eyeState = { yaw: 0, pitch: 0, vy: 0, vp: 0, ty: 0, tp: 0, blinkAt: 0, el: null, running: false };
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // What it says when clicked, in order, then round again. Short enough to
  // read before it goes, and each one points somewhere useful.
  const LINES = [
    'Hi! I&rsquo;ve been watching your cursor.',
    'Looking for something specific? Try the filters.',
    'Thanvi designed and coded this whole site.',
    'Her r&eacute;sum&eacute; is under R&eacute;sum&eacute;, with a PDF.',
    'I&rsquo;m a flower, so I can&rsquo;t email. You can, though.',
    'Okay, back to watching.'
  ];

  function nameRow() {
    const row = el('div', 'lx-name-row');
    row.appendChild(el('div', 'lx-name', 'Thanvi Nimmala'));
    const ball = el('button', 'lx-eye');
    ball.type = 'button';
    ball.setAttribute('aria-label', 'Say hi to the flower');
    ball.style.setProperty('--s', EYE.size + 'px');
    // six petals around a face, in the lilies' magenta
    const petals = [0, 1, 2, 3, 4, 5].map((i) =>
      '<ellipse cx="50" cy="24" rx="15" ry="23" transform="rotate(' + (i * 60) + ' 50 50)"/>').join('');
    ball.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs>' +
      '<radialGradient id="lx-fl-p" cx="50%" cy="50%" r="50%"><stop offset=".3" stop-color="#953c73"/><stop offset="1" stop-color="#e9bfd6"/></radialGradient>' +
      '<radialGradient id="lx-fl-c" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e4cf"/></radialGradient></defs>' +
      '<g class="pe" fill="url(#lx-fl-p)">' + petals + '</g>' +
      '<circle cx="50" cy="50" r="25" fill="url(#lx-fl-c)" stroke="rgba(92,18,67,.18)" stroke-width="1"/></svg>' +
      '<i></i><i></i>';
    const say = el('div', 'lx-say');
    say.setAttribute('role', 'status');
    say.setAttribute('aria-live', 'polite');
    let n = 0, t = 0;
    ball.addEventListener('click', () => {
      say.innerHTML = LINES[n++ % LINES.length];
      say.classList.add('on');
      eyeState.blinkAt = performance.now();      // a blink as it starts talking
      clearTimeout(t);
      t = setTimeout(() => say.classList.remove('on'), 4200);
    });
    const wrap = el('div', 'lx-eye-wrap');
    wrap.append(ball, say);
    row.appendChild(wrap);
    eyeState.el = ball;
    eyeState.eyes = ball.querySelectorAll('i');
    eyeState.petals = ball.querySelector('.pe');
    drawEyes(performance.now());
    if (!eyeState.running && !still) { eyeState.running = true; requestAnimationFrame(eyeTick); }
    return row;
  }

  function drawEyes(now) {
    const b = eyeState.el;
    if (!b) return;
    const R = EYE.size * 0.17;              // radius of the sphere the eyes sit on
    const base = 0.32;                     // each eye's longitude when facing you
    const blink = now < eyeState.blinkAt + 140 ? 0.12 : 1;
    eyeState.eyes.forEach((e, i) => {
      const lon = (i ? base : -base) + eyeState.yaw;
      const lat = eyeState.pitch;
      const x = R * Math.sin(lon) * Math.cos(lat);
      const y = R * Math.sin(lat);
      const sx = Math.max(0.25, Math.cos(lon));   // foreshortened as it turns away
      const sy = Math.max(0.3, Math.cos(lat)) * blink;
      e.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' +
        sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
    });
    // the ball itself leans a little the way it looks
    b.style.transform = 'translate(' + (eyeState.yaw * 2).toFixed(2) + 'px,' + (eyeState.pitch * 2).toFixed(2) + 'px)';
    // the petals swing a few degrees the way it looks, as a flower would turn
    if (eyeState.petals) eyeState.petals.setAttribute('transform', 'rotate(' + (eyeState.yaw * 14).toFixed(2) + ' 50 50)');
  }

  function eyeTick(now) {
    const s = eyeState;
    if (s.el && s.el.isConnected) {
      // a spring with a little overshoot, so it lands with a bounce
      s.vy = (s.vy + (s.ty - s.yaw) * EYE.follow) * EYE.damp;
      s.vp = (s.vp + (s.tp - s.pitch) * EYE.follow) * EYE.damp;
      s.yaw += s.vy; s.pitch += s.vp;
      // a blink every few seconds, at no fixed rhythm
      if (now > s.blinkAt + 2500 && Math.random() < 0.005) s.blinkAt = now;
      drawEyes(now);
    }
    requestAnimationFrame(eyeTick);
  }

  window.addEventListener('pointermove', (e) => {
    const b = eyeState.el;
    if (!b || !b.isConnected) return;
    const r = b.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const depth = 260;                     // how far behind the screen the pointer is treated as being
    eyeState.ty = Math.max(-0.7, Math.min(0.7, Math.atan2(dx, depth)));
    eyeState.tp = Math.max(-0.55, Math.min(0.55, Math.atan2(dy, depth)));
    if (still) drawEyes(performance.now());
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { eyeState.ty = 0; eyeState.tp = 0; });

  function build(stage, view) {
    stage.innerHTML = '';
    const projects = SHELF[view];

    const clock = el('div', 'lx-clock');

    const rail = el('div', 'lx-rail');
    rail.append(
      nameRow(),
      el('div', 'lx-line', 'Product designer who prototypes in code'),
      el('div', 'lx-bio', 'I work 0&#8594;1, most recently as Product Design Lead on ' +
        'New Craft Society at CoCreate. Currently looking for full-time design work.'),
      el('div', 'lx-lbl', 'SECTIONS')
    );

    let n = 0;
    const row = (item, arrow) => {
      const a = el('a', item.view === view ? 'on' : '',
        '<span class="n">' + String(++n).padStart(2, '0') + '.</span>' +
        '<span class="t"></span><span class="x">' + arrow + '</span>');
      a.querySelector('.t').textContent = item.t;
      a.href = item.href;
      if (item.ext) { a.target = '_blank'; a.rel = 'noopener'; }
      rail.appendChild(a);
    };
    SECTIONS.forEach((x) => row(x, '&#8594;'));
    rail.appendChild(el('div', 'lx-lbl', 'LINKS'));
    LINKS.forEach((x) => row(x, '&#8599;'));
    rail.appendChild(el('div', 'lx-sig', '&copy;2026 Designed and coded by Thanvi'));

    // One grid, filled in list order: across the row, then down. It used to be
    // two column elements packed 1-3 left and 2-4 right, which is how a masonry
    // of mixed heights has to fall, but that put the third card above the
    // second once the grid collapsed to one column on a phone, and the covers no
    // longer have mixed heights anyway (they are all about 3:2 since the one
    // portrait card left). So the list order is now the reading order at every
    // width, and the list is the only place to change it.
    const grid = el('div', 'lx-grid');
    // only offer a filter that has something behind it on this shelf
    const offer = FILTERS.filter((f) => f.k === 'all' || projects.some((p) => p.skills.includes(f.k)));
    const bar = el('div', 'lx-filter');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Filter projects');
    if (offer.length > 2) grid.appendChild(bar);
    const cards = projects.map((p, i) => {
      const m = p.media;
      const inner = m.kind === 'video'
        ? '<video src="' + m.src + '" poster="' + m.poster + '" autoplay muted="true" ' +
          'loop="true" playsinline preload="metadata"></video>'
        : '<img src="' + m.src + '" alt="" loading="lazy">';
      const pills = '<span class="lx-pills">' +
        p.tags.map((t) => '<span></span>').join('') + '</span>';
      const a = el('a', 'lx-card',
        '<span class="gi-cover" style="aspect-ratio:' + m.ar + '">' + inner + pills + '</span>' +
        '<span class="lx-foot"><span class="lx-title"></span><span class="lx-year"></span></span>');
      a.href = '#' + p.page;
      a.dataset.i = i;
      a.querySelectorAll('.lx-pills span').forEach((el2, n) => { el2.textContent = p.tags[n]; });
      a.querySelector('.lx-title').textContent = p.title + ': ' + p.blurb;
      a.querySelector('.lx-year').textContent = p.year;
      // the page's accent follows whichever project is under the pointer
      // Safari wants the property as well as the attribute before it will autoplay,
      // and a card below the fold is left paused until it is scrolled into view
      const v = a.querySelector('video');
      if (v) { v.muted = true; playWhenSeen(v); }
      a.addEventListener('pointerenter', () => { st.hover = p; syncAccent(true); });
      grid.appendChild(a);
      return a;
    });

    const apply = (k) => {
      st.filter = k;
      bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      cards.forEach((a, i) => { a.hidden = k !== 'all' && !projects[i].skills.includes(k); });
    };
    offer.forEach((f) => {
      const b = el('button', '', '<span></span><i></i>');
      b.type = 'button';
      b.dataset.k = f.k;
      b.querySelector('span').textContent = f.t;
      b.querySelector('i').textContent = f.k === 'all' ? projects.length
        : projects.filter((p) => p.skills.includes(f.k)).length;
      b.addEventListener('click', () => apply(f.k));
      bar.appendChild(b);
    });
    apply(offer.some((f) => f.k === st.filter) ? st.filter : 'all');

    const wrap = el('div', 'lx');
    wrap.append(rail, grid);
    stage.append(clock, wrap);

    st.el = { stage, wrap, rail, grid, cards, clock };
    st.hover = projects[0];        // the shelf's own colour before anything is hovered
    stage.__view = view;
    tickClock();
  }

  const seen = window.IntersectionObserver && new IntersectionObserver((rows) => {
    rows.forEach((r) => {
      if (!r.isIntersecting) return;
      const go = r.target.play();
      if (go && go.catch) go.catch(() => {});
    });
  }, { rootMargin: '200px' });
  function playWhenSeen(v) {
    if (seen) seen.observe(v);
    const go = v.play();
    if (go && go.catch) go.catch(() => {});
  }

  // the local time, top right, as on jennwchoi.com
  function tickClock() {
    const c = st.el && st.el.clock;
    if (!c) return;
    // motion.js decodes mono text under the pointer; writing the time mid-decode
    // would fight it, and the next tick catches up anyway
    if (c.matches(':hover')) return;
    c.textContent = 'New York, ' + new Date().toLocaleTimeString('en-US', {
      timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit'
    });
  }
  setInterval(tickClock, 1000);

  // ---- accent ---------------------------------------------------------------

  // Each project carries its own accent, and the page takes it: the case study
  // uses it, and on the landing it follows the card under the pointer. Hues are
  // hand-spread to stay at least 53 degrees apart; the raw dominants put EcoBites
  // and Catalogue only 15 apart, which read as the same colour.
  //
  // The scroll-spy rewrites the hash to #s1, #s2 … while you read a case study, so
  // an unrecognised hash leaves the accent where it was rather than resetting it.
  function syncAccent(force) {
    const h = location.hash.replace('#', '');
    const byPage = ALL.find((x) => x.page === h);
    const p = byPage || (force || shelfOf(location.hash) ? st.hover : null);
    if (!p || p.accent === st.accent) return;
    st.accent = p.accent;
    document.documentElement.style.setProperty('--accent', p.accent);
    // --accent-rgb has to move with it, or any rgba() tint keeps the previous
    // project's hue. It drifted out of sync once already.
    document.documentElement.style.setProperty('--accent-rgb',
      [1, 3, 5].map((i) => parseInt(p.accent.substr(i, 2), 16)).join(','));
  }

  // Chrome records a scroll offset against every history entry (including the
  // ones a hash change creates) and restores it about a second after the view
  // swaps, which undoes any reset we do at navigation time. We keep the offset
  // ourselves (the landing in st.scroll, every other view at its top), so take
  // the browser out of it.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  // Which view a hash names, or null if it names something inside the current one.
  // The case-study scroll-spy rewrites the hash to #s3, #e4 and so on as you read,
  // and an index link points at the same: neither is a change of page.
  const PAGES = new Set(ALL.map((p) => p.page));
  function pageOf(hash) {
    const shelf = shelfOf(hash);
    if (shelf) return shelf;
    const h = hash.replace('#', '');
    if (PAGES.has(h)) return h;
    if (h === 'about') return 'about';
    return null;
  }

  function sync() {
    syncAccent();
    const shelf = shelfOf(location.hash);
    document.documentElement.classList.toggle('on-landing', !!shelf);
    const root = document.getElementById('stage-root');
    if (!root) return null;

    // Arriving at a view puts you at its top. Browsers keep the scroll offset
    // across a hash change, so without this you land halfway down a case study
    // you have never seen, at whatever depth you left the last one.
    const page = pageOf(location.hash);
    if (page && page !== st.page) {
      if (st.page !== undefined) window.scrollTo(0, 0);
      st.page = page;
    }

    if (shelf) {
      // the shelves share one stage, so switching between them rebuilds the grid
      const arriving = root.hidden || root.__view !== shelf;
      if (root.__view !== shelf) build(root, shelf);
      root.hidden = false;
      if (arriving) root.scrollTop = st.scroll[shelf];   // back where it was left
    } else if (!root.hidden) {
      root.hidden = true;               // another view is up
    }
    return root;
  }

  window.addEventListener('hashchange', sync);

  // Clicking a card is a plain hash navigation; all this does is remember where
  // the grid was so the way back lands in the same place.
  const stageRoot = document.getElementById('stage-root');
  stageRoot.addEventListener('click', (e) => {
    const a = e.target.closest('.lx-card');
    if (a && stageRoot.__view) st.scroll[stageRoot.__view] = stageRoot.scrollTop;
  });

  // The runtime rewrites the hash itself (the case-study scroll-spy), and those
  // writes do not always arrive as a hashchange, so the hash is re-read on a
  // frame clock. sync() is a few property reads when nothing has moved.
  const loop = () => { sync(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  // Build once up front rather than waiting on the first animation frame. A tab
  // loaded in the background gets no frames until it is focused, and the landing
  // should not depend on that to exist.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();
})();
