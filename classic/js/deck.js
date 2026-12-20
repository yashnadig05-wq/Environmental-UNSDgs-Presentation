/* =========================================================
   Deck engine: navigation, step reveals, tabs, counters,
   scaling, notes, timer, fullscreen, ember background.
   ========================================================= */
(function () {
  'use strict';

  const stage = document.getElementById('stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const MAIN = slides.filter(s => !s.dataset.title.startsWith('Appendix')).length;
  let idx = 0, step = 0;

  /* ---------- scaling: fit the 1600×900 stage ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.position = 'absolute';
    stage.style.left = '50%';
    stage.style.top = '50%';
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- counters ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const sep = el.dataset.sep === '1';
    const format = v => {
      const s = v.toFixed(dec);
      return sep ? Number(s).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s;
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = format(target); return; }
    const t0 = performance.now(), dur = 1500;
    el.textContent = format(0);
    const tick = now => {
      const f = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - f, 3);
      el.textContent = format(target * e);
      if (f < 1) requestAnimationFrame(tick);
    };
    setTimeout(() => requestAnimationFrame(tick), 350);
  }
  const runCounters = root => root.querySelectorAll('[data-count]').forEach(countUp);

  /* ---------- steps (fragments & tabs) ---------- */
  const maxStep = s => parseInt(s.dataset.steps || '0', 10);

  function applyStep(s, n, animate) {
    s.dataset.step = n;
    s.querySelectorAll('.frag').forEach(f => {
      const on = n >= parseInt(f.dataset.step, 10);
      if (on && !f.classList.contains('on') && animate) runCounters(f);
      f.classList.toggle('on', on);
    });
    if (s.dataset.tabs) {
      s.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', +t.dataset.tab === n));
      s.querySelectorAll('.panel').forEach(p => {
        const on = +p.dataset.panel === n;
        if (on && !p.classList.contains('on') && animate) {
          p.querySelectorAll('[data-chart]').forEach(c => Charts.render(c));
          runCounters(p);
        }
        p.classList.toggle('on', on);
      });
    }
  }

  /* ---------- go to slide ---------- */
  function show(i, st, fromKey) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    const prev = slides[idx];
    const changed = i !== idx || !prev.classList.contains('is-active');
    if (changed) {
      prev.classList.remove('is-active');
      if (window.Interact) Interact.leave(prev);
      slides.forEach((s, j) => s.classList.toggle('is-past', j < i));
      const cur = slides[i];
      idx = i;
      step = st == null ? 0 : st;
      applyStep(cur, step, false);
      void cur.offsetWidth;               // restart CSS animations
      Charts.renderAll(cur);
      cur.classList.add('is-active');
      // counters in visible content only
      cur.querySelectorAll('[data-count]').forEach(c => {
        const hiddenFrag = c.closest('.frag:not(.on)');
        const hiddenPanel = c.closest('.panel:not(.on)');
        if (!hiddenFrag && !hiddenPanel) countUp(c);
      });
      if (window.Interact) Interact.enter(cur);
      history.replaceState(null, '', '#' + (i + 1));
    } else {
      step = st;
      applyStep(slides[idx], step, true);
    }
    updateChrome();
  }

  function next() {
    const s = slides[idx];
    if (step < maxStep(s)) show(idx, step + 1);
    else if (idx < slides.length - 1) show(idx + 1, 0);
  }
  function prev() {
    if (step > 0) show(idx, step - 1);
    else if (idx > 0) show(idx - 1, maxStep(slides[idx - 1]));
  }

  // tabs are clickable too
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    const s = t.closest('.slide');
    if (slides.indexOf(s) === idx) show(idx, +t.dataset.tab);
  }));

  /* ---------- chrome ---------- */
  const countEl = document.getElementById('count');
  const progress = document.getElementById('progress');
  const notesPanel = document.getElementById('notesPanel');

  function updateChrome() {
    const s = slides[idx];
    const isApp = idx >= MAIN;
    countEl.innerHTML = `<b>${isApp ? 'A' : idx + 1}</b> / ${MAIN}`;
    const total = Math.max(1, MAIN - 1);
    progress.style.width = Math.min(100, (idx / total) * 100) + '%';
    const n = s.querySelector('.notes');
    document.getElementById('notesTitle').textContent = `Speaker notes · ${isApp ? 'Appendix' : idx + 1} · ${s.dataset.title}`;
    document.getElementById('notesBody').innerHTML = n ? n.innerHTML : '<p>No notes for this slide.</p>';
    document.title = `${isApp ? 'A' : idx + 1}. ${s.dataset.title.replace(/&amp;/g, '&')}: The Heat Within`;
  }

  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }

  /* ---------- 8-minute timer ---------- */
  const timerEl = document.getElementById('timer');
  let t0 = null, tInt = null;
  function renderTimer() {
    const sec = Math.floor((Date.now() - t0) / 1000);
    const m = Math.floor(sec / 60), s = sec % 60;
    timerEl.innerHTML = `${m}:${String(s).padStart(2, '0')}<small>/ 8:00</small>`;
    timerEl.classList.toggle('warn', sec >= 420 && sec < 480);
    timerEl.classList.toggle('over', sec >= 480);
  }
  function toggleTimer() {
    if (timerEl.classList.toggle('on')) {
      if (!t0) t0 = Date.now();
      renderTimer();
      tInt = setInterval(renderTimer, 500);
    } else clearInterval(tInt);
  }
  timerEl.addEventListener('click', () => { t0 = Date.now(); renderTimer(); });

  /* ---------- input ---------- */
  const help = document.getElementById('help');
  const lightbox = document.getElementById('lightbox');
  const hint = document.getElementById('hint');
  let hinted = false;
  const dismissHint = () => { if (!hinted) { hinted = true; hint.classList.add('gone'); } };
  setTimeout(dismissHint, 7000);

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'Escape') { help.classList.remove('on'); notesPanel.classList.remove('on'); lightbox.classList.remove('on'); return; }
    if (lightbox.classList.contains('on')) { lightbox.classList.remove('on'); return; }
    dismissHint();
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
      if (k === 'Enter' && document.activeElement && document.activeElement !== document.body) return;
      e.preventDefault(); next();
    }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0, 0);
    else if (k === 'End') show(MAIN - 1, 0);
    else if (/^[0-9]$/.test(k)) { const n = k === '0' ? 10 : +k; if (n <= MAIN) show(n - 1, 0); }
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === 'n' || k === 'N') notesPanel.classList.toggle('on');
    else if (k === 't' || k === 'T') toggleTimer();
    else if (k === '?' || k === 'h' || k === 'H') help.classList.toggle('on');
  });
  help.addEventListener('click', () => help.classList.remove('on'));

  document.getElementById('btnNext').addEventListener('click', next);
  document.getElementById('btnPrev').addEventListener('click', prev);
  document.getElementById('btnFull').addEventListener('click', toggleFull);
  document.getElementById('btnNotes').addEventListener('click', () => notesPanel.classList.toggle('on'));
  document.getElementById('btnHelp').addEventListener('click', () => help.classList.toggle('on'));

  // swipe on touch screens
  let tx = null, ty = null;
  document.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (tx == null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    tx = null;
  }, { passive: true });

  /* ---------- ember background ---------- */
  (function embers() {
    const cv = document.getElementById('embers');
    const ctx = cv.getContext('2d');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let W, H, dpr;
    const P = [];
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    }
    size(); addEventListener('resize', size);
    for (let i = 0; i < 46; i++) P.push(spawn(true));
    function spawn(any) {
      return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: (Math.random() * 1.8 + .6) * dpr, v: (Math.random() * .35 + .12) * dpr, a: Math.random() * .5 + .15, w: Math.random() * Math.PI * 2 };
    }
    function frame() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        P.forEach((p, i) => {
          p.y -= p.v; p.w += .01; p.x += Math.sin(p.w) * .3 * dpr;
          if (p.y < -10) P[i] = spawn(false);
          ctx.beginPath();
          ctx.fillStyle = `rgba(246, ${140 + (i % 5) * 15}, 66, ${p.a})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      requestAnimationFrame(frame);
    }
    frame();
  })();

  // typing #4 in the address bar (or a link) jumps to that slide
  window.addEventListener('hashchange', () => {
    const n = parseInt((location.hash || '').slice(1), 10);
    if (Number.isFinite(n) && n - 1 !== idx) show(n - 1, 0);
  });

  /* ---------- start ---------- */
  Interact.init();
  const fromHash = parseInt((location.hash || '').slice(1), 10);
  const start = Number.isFinite(fromHash) ? fromHash - 1 : 0;
  slides[0].classList.remove('is-active');
  idx = start;
  slides[idx].classList.remove('is-active');
  show(start, 0);
})();
