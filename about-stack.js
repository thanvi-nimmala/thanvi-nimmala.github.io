/* About: a stack of photographs that deals itself. The front card drops away
   and goes to the back while the rest step forward, every few seconds, or
   sooner if you press it, fling it, or use Enter / the arrow keys.
   Original vanilla code after the idea of bencho.dev's Card Swap block
   (https://bencho.dev/blocks/card-swap). The page is not React, so it is
   rebuilt here rather than pasted. */
(function () {
  if (window.__abStackInit) return;
  window.__abStackInit = true;

  const PHOTOS = [
    ['01-hi',          'Hi, it’s me',      'Thanvi smiling, close up, in front of an ivy wall'],
    ['02-still-life',  'Still life',       'A small framed painting of yellow flowers in a vase, on a gallery wall'],
    ['03-stacks',      'In the stacks',    'Thanvi reaching for a book between tall library shelves'],
    ['04-spring',      'Spring',           'A tree covered in pale pink blossoms'],
    ['05-gallery',     'Gallery wall',     'A misty blue painting in a gold frame, hung in a museum'],
    ['06-steps',       'On the steps',     'Thanvi sitting on stone steps under an arched wooden door'],
    ['07-vessel',      'The Vessel, NYC',  'Looking up through the copper stairways of the Vessel in New York'],
    ['08-me',          'Me again',         'Thanvi smiling, in a brown sweater']
  ];
  const EVERY = 7000;              // ms between swaps
  const SHOWN = 4;                 // cards visible in the stack
  const STEP = { x: 34, y: 30, z: 70 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function slot(i) {
    if (i >= SHOWN) i = SHOWN - 1;
    const s = matchMedia('(max-width:520px)').matches ? 0.75 : 1;
    return `translate3d(${i * STEP.x * s}px,${-i * STEP.y * s}px,${-i * STEP.z}px) skewY(-4deg)`;
  }

  function build(root) {
    root.dataset.ready = '1';
    const cards = PHOTOS.map(([file, cap, alt], k) => {
      const fig = document.createElement('figure');
      fig.className = 'ab-card';
      fig.innerHTML = `<img src="./about/stack/${file}.webp?v=1" alt="${alt}" width="900" height="1200" ${k > 2 ? 'loading="lazy"' : ''} decoding="async"><figcaption>${cap}</figcaption>`;
      root.appendChild(fig);
      return fig;
    });
    const hint = document.createElement('div');
    hint.className = 'ab-stack-hint';
    hint.textContent = 'Tap or drag the photo';
    root.appendChild(hint);

    let order = cards.slice();
    let busy = false, timer = 0, hover = false;

    function layout() {
      order.forEach((c, i) => {
        c.style.zIndex = String(order.length - i);
        c.style.transform = slot(i);
        c.style.opacity = i < SHOWN ? '1' : '0';
        const front = i === 0;
        c.classList.toggle('is-front', front);
        c.tabIndex = front ? 0 : -1;
        c.setAttribute('aria-hidden', front ? 'false' : 'true');
        if (front) {
          c.setAttribute('role', 'button');
          c.setAttribute('aria-label', c.querySelector('img').alt + '. Press for the next photo.');
        } else {
          c.removeAttribute('role');
          c.removeAttribute('aria-label');
        }
      });
    }

    function swap(dir) {
      if (busy) return;
      const front = order[0];
      const hadFocus = document.activeElement === front;
      order = order.slice(1).concat(front);
      if (reduce.matches) { layout(); if (hadFocus) order[0].focus(); return; }
      busy = true;
      // drop the front card out of the stack, then send it round the back
      front.style.transition = 'transform .38s cubic-bezier(.5,0,.75,0),opacity .3s .08s';
      front.style.transform = `translate3d(${(dir || 0) * 40}px,55%,40px) rotate(${(dir || 0) * 6}deg) skewY(-4deg)`;
      front.style.opacity = '0';
      setTimeout(() => {
        front.style.zIndex = '0';
        front.style.transition = '';
        layout();
        if (hadFocus) order[0].focus();
        setTimeout(() => { busy = false; }, 420);
      }, 380);
      // the others step forward straight away
      order.slice(0, -1).forEach((c, i) => {
        c.style.zIndex = String(order.length - i);
        c.style.transform = slot(i);
        c.style.opacity = i < SHOWN ? '1' : '0';
      });
    }

    function schedule() {
      clearTimeout(timer);
      if (reduce.matches) return;
      timer = setTimeout(() => {
        if (!document.body.contains(root)) return;   // page left
        if (!hover && !document.hidden && root.contains(document.activeElement) === false) swap(1);
        schedule();
      }, EVERY);
    }

    // press or fling the front card
    let drag = null;
    root.addEventListener('pointerdown', e => {
      const c = order[0];
      if (busy || !c.contains(e.target) || e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0, id: e.pointerId };
      c.setPointerCapture(e.pointerId);
      c.classList.add('is-drag');
    });
    root.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
      order[0].style.transform = `translate3d(${drag.dx}px,${drag.dy}px,20px) rotate(${drag.dx / 18}deg) skewY(-4deg)`;
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const c = order[0], d = drag; drag = null;
      c.classList.remove('is-drag');
      const dist = Math.hypot(d.dx, d.dy), dt = performance.now() - d.t;
      const fling = dist / Math.max(dt, 1) > 0.5;
      if (dist < 6 || dist > 90 || fling) swap(Math.sign(d.dx) || 1);
      else c.style.transform = slot(0);
      schedule();
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
    root.addEventListener('keydown', e => {
      if (e.target !== order[0]) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault(); swap(1); schedule();
      }
    });
    root.addEventListener('pointerenter', () => { hover = true; });
    root.addEventListener('pointerleave', () => { hover = false; });

    layout();
    schedule();
  }

  function scan() {
    const root = document.querySelector('.ab-stack');
    if (root && !root.dataset.ready) build(root);
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scan(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
