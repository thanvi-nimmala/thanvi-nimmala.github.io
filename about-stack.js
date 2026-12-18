/* About: a stack of photographs that deals itself. Press the front card, or
   drag and let go, and it springs round to the back while the rest step
   forward; every few seconds it does this on its own. Every card is a small
   spring, so a click never waits for the last one to finish and a drag that
   is let go keeps its speed. Enter and the arrow keys work too.
   Original vanilla code after the idea of bencho.dev's Card Swap block
   (https://bencho.dev/blocks/card-swap). The page is not React, so it is
   rebuilt here rather than pasted. */
(function () {
  if (window.__abStackInit) return;
  window.__abStackInit = true;

  const PHOTOS = [
    ['01-hi',          'Hi, it’s me',      'Thanvi smiling, close up, in front of an ivy wall', '#f0b7a4'],
    ['02-still-life',  'Still life',       'A small framed painting of yellow flowers in a vase, on a gallery wall', '#f4d77e'],
    ['03-stacks',      'In the stacks',    'Thanvi reaching for a book between tall library shelves', '#ec9f97'],
    ['04-spring',      'Spring',           'A tree covered in pale pink blossoms', '#f3b9d2'],
    ['05-gallery',     'Gallery wall',     'A misty blue painting in a gold frame, hung in a museum', '#a7c2e6'],
    ['06-steps',       'On the steps',     'Thanvi sitting on stone steps under an arched wooden door', '#9fc6bd'],
    ['07-vessel',      'The Vessel, NYC',  'Looking up through the copper stairways of the Vessel in New York', '#eab07f'],
    ['08-me',          'Me again',         'Thanvi smiling, in a brown sweater', '#e2bf9c']
  ];
  const EVERY = 7000;                    // ms between swaps on its own
  const SHOWN = 4;                       // cards visible in the stack
  const STEP = { x: 50, y: 24, z: 40 };  // each card behind: right, up, back
  const SPRING = { k: 210, c: 21 };      // stiffness, damping: a little overshoot
  const LIFT = 150;                      // ms a released card stays on top before ducking behind
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width:520px)');

  function target(i) {
    const n = Math.min(i, SHOWN - 1), s = small.matches ? 0.6 : 1;
    return { x: n * STEP.x * s, y: -n * STEP.y * s, z: -n * STEP.z, r: 0 };
  }

  function build(root) {
    root.dataset.ready = '1';
    const glow = document.createElement('div');
    glow.className = 'ab-glow';
    glow.setAttribute('aria-hidden', 'true');
    root.appendChild(glow);
    const cards = PHOTOS.map(([file, cap, alt, tint], k) => {
      const el = document.createElement('figure');
      el.className = 'ab-card';
      el.innerHTML = `<img src="./about/stack/${file}.webp?v=1" alt="${alt}" width="900" height="1200" ${k > 2 ? 'loading="lazy"' : ''} decoding="async" draggable="false"><figcaption>${cap}</figcaption>`;
      root.appendChild(el);
      const t = target(k);
      return { el, alt, tint, x: t.x, y: t.y, z: t.z, r: t.r, vx: 0, vy: 0, vz: 0, vr: 0, held: false, liftUntil: 0 };
    });
    const hint = document.createElement('div');
    hint.className = 'ab-stack-hint';
    hint.textContent = 'Tap or drag the photo';
    root.appendChild(hint);

    let order = cards.slice();
    let timer = 0, hover = false, raf = 0, last = 0;

    function paint(c) {
      c.el.style.transform = `translate3d(${c.x}px,${c.y}px,${c.z}px) rotate(${c.r}deg) skewY(5deg)`;
    }

    function restack(now) {
      order.forEach((c, i) => {
        // a card on its way to the back stays above the others for a moment,
        // so it is seen leaving rather than vanishing
        c.el.style.zIndex = String(c.held || c.liftUntil > now ? 100 : order.length - i);
        c.el.style.opacity = i < SHOWN ? '1' : '0';
        const front = i === 0;
        c.el.classList.toggle('is-front', front);
        c.el.tabIndex = front ? 0 : -1;
        c.el.setAttribute('aria-hidden', front ? 'false' : 'true');
        if (front) {
          glow.style.backgroundColor = c.tint;
          c.el.setAttribute('role', 'button');
          c.el.setAttribute('aria-label', c.alt + '. Press for the next photo.');
        } else {
          c.el.removeAttribute('role');
          c.el.removeAttribute('aria-label');
        }
      });
    }

    function frame(now) {
      const dt = Math.min(0.032, (now - (last || now)) / 1000) || 0.016;
      last = now;
      let moving = false;
      order.forEach((c, i) => {
        if (c.held) { moving = true; return; }
        const t = target(i);
        for (const a of ['x', 'y', 'z', 'r']) {
          const v = 'v' + a;
          const f = -SPRING.k * (c[a] - t[a]) - SPRING.c * c[v];
          c[v] += f * dt;
          c[a] += c[v] * dt;
          if (Math.abs(c[a] - t[a]) > 0.15 || Math.abs(c[v]) > 0.15) moving = true;
          else { c[a] = t[a]; c[v] = 0; }
        }
        paint(c);
      });
      restack(now);
      if (moving || order.some(c => c.liftUntil > now)) raf = requestAnimationFrame(frame);
      else { raf = 0; last = 0; }
    }
    function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    function settleNow() {
      order.forEach((c, i) => { Object.assign(c, target(i), { vx: 0, vy: 0, vz: 0, vr: 0, liftUntil: 0 }); paint(c); });
      restack(0);
    }

    // send the front card to the back; v is the speed it leaves with
    function next(v) {
      const c = order[0];
      const hadFocus = document.activeElement === c.el;
      order = order.slice(1).concat(c);
      if (reduce.matches) { settleNow(); }
      else {
        c.held = false;
        c.vx = v ? v.x : -260; c.vy = v ? v.y : 900; c.vr = v ? v.x / 30 : -18;
        c.liftUntil = performance.now() + LIFT;
        restack(performance.now());
        kick();
      }
      if (hadFocus) order[0].el.focus({ preventScroll: true });
    }

    function schedule() {
      clearTimeout(timer);
      if (reduce.matches) return;
      timer = setTimeout(() => {
        if (!document.body.contains(root)) return;   // page left
        if (!hover && !drag && !document.hidden && !root.contains(document.activeElement)) next();
        schedule();
      }, EVERY);
    }

    // press, or drag and let go. The card follows the pointer with a little
    // give, and is let go with the speed it was moving at.
    let drag = null;
    root.addEventListener('pointerdown', e => {
      if (e.button > 0 || !e.target.closest('.ab-card')) return;
      const c = order[0];
      drag = { c, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: c.x, oy: c.y, moved: 0,
               px: e.clientX, py: e.clientY, pt: performance.now(), vx: 0, vy: 0 };
      c.held = true; c.vx = c.vy = c.vr = 0;
      try { root.setPointerCapture(e.pointerId); } catch (_) {}
      c.el.classList.add('is-drag');
      restack(performance.now());
      e.preventDefault();
    });
    root.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      const now = performance.now(), dt = Math.max(1, now - drag.pt);
      // smoothed pointer speed, px/s
      drag.vx = drag.vx * 0.6 + ((e.clientX - drag.px) / dt * 1000) * 0.4;
      drag.vy = drag.vy * 0.6 + ((e.clientY - drag.py) / dt * 1000) * 0.4;
      drag.px = e.clientX; drag.py = e.clientY; drag.pt = now;
      const give = d => d * 0.8;                          // a touch of resistance
      const c = drag.c;
      c.x = drag.ox + give(dx); c.y = drag.oy + give(dy); c.r = give(dx) / 16;
      paint(c);
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      d.c.held = false;
      d.c.el.classList.remove('is-drag');
      const speed = Math.hypot(d.vx, d.vy);
      if (d.moved < 6) next();                               // a press
      else if (d.moved > 70 || speed > 600) next({ x: d.vx * 0.8, y: d.vy * 0.8 });  // thrown
      else { d.c.vx = d.vx * 0.5; d.c.vy = d.vy * 0.5; kick(); }                    // springs home
      schedule();
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
    root.addEventListener('keydown', e => {
      if (e.target !== order[0].el) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault(); next(); schedule();
      }
    });
    root.addEventListener('pointerenter', () => { hover = true; });
    root.addEventListener('pointerleave', () => { hover = false; });
    small.addEventListener('change', kick);

    order.forEach(paint);
    restack(0);
    schedule();
  }

  // How I work: the line draws itself in from the left when it comes into
  // view, and each step lights up as the line reaches its dot.
  function reveal(ol) {
    ol.dataset.ready = '1';
    ol.querySelectorAll('.ab-step').forEach((li, i) => li.style.setProperty('--i', i));
    if (reduce.matches || !('IntersectionObserver' in window)) { ol.classList.add('is-in'); return; }
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { ol.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(ol);
  }

  function scan() {
    const root = document.querySelector('.ab-stack');
    if (root && !root.dataset.ready) build(root);
    const ol = document.querySelector('.ab-steps');
    if (ol && !ol.dataset.ready) reveal(ol);
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
