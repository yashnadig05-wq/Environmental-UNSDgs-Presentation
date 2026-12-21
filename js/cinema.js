/* =========================================================
   THE HEAT WITHIN · cinematic presentation engine
   Scenes with click steps, kinetic type, count-ups, charts,
   film grain, a timecode timer and presenter tools.
   No libraries: works offline and on GitHub Pages.
   ========================================================= */
(function () {
  'use strict';

  const stage = document.getElementById('stage');
  const scenes = [...document.querySelectorAll('.scene')];
  const MAIN = scenes.filter(s => !s.dataset.appendix).length;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, step = 0, autoTimer = null, leaveTimer = null;

  /* ---------- fit the 1920×1080 stage to the window ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.setProperty('--s', s);
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- kinetic type: split into masked words ---------- */
  function splitWords(el) {
    let i = 0;
    (function walk(node) {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const parts = ch.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    })(el);
  }
  document.querySelectorAll('.kt').forEach(splitWords);

  /* ---------- count-up numbers ---------- */
  function fmt(v, el) {
    const dec = +(el.dataset.dec || 0);
    let s = Math.abs(v).toFixed(dec);
    if (el.dataset.sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '−' : '') + (el.dataset.prefix || '') + s + (el.dataset.suffix || '');
  }
  function runCount(el) {
    const to = +el.dataset.to, dur = +(el.dataset.dur || 1500);
    const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    if (reduce) { el.textContent = fmt(to, el); return; }
    el.textContent = fmt(0, el);
    const token = Symbol(); el._tok = token;
    setTimeout(() => {
      const t0 = performance.now();
      (function tick(t) {
        if (el._tok !== token) return;
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(to * e, el);
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }, delay);
  }

  /* ---------- charts ---------- */
  function svgEl(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(n);
    return n;
  }
  function climateChart(svg) {
    const MAX = [27.9, 31.1, 35.9, 39.8, 42.2, 39.4, 34.1, 32.5, 33.4, 35.6, 32.9, 29.1];
    const MIN = [12.3, 15.2, 19.6, 24.5, 27.5, 28.1, 26.2, 25.4, 24.9, 22.2, 17.9, 13.7];
    const M = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    const x = i => 80 + i * (680 / 11), y = t => 460 - (t - 10) / 36 * 420;
    svgEl('rect', { x: 60, y: y(43), width: 720, height: y(41) - y(43), fill: 'rgba(255,182,39,.16)' }, svg);
    svgEl('text', { x: 780, y: y(43) - 10, 'text-anchor': 'end', class: 'lbl', fill: '#ffb627', text: 'Yellow alert 41–43°C', style: 'fill:#ffb627' }, svg);
    [20, 30, 40].forEach(t => {
      svgEl('line', { x1: 60, x2: 780, y1: y(t), y2: y(t), stroke: 'rgba(255,255,255,.12)' }, svg);
      svgEl('text', { x: 50, y: y(t) + 6, 'text-anchor': 'end', text: t + '°' }, svg);
    });
    M.forEach((m, i) => svgEl('text', { x: x(i), y: 505, 'text-anchor': 'middle', text: m }, svg));
    const path = (arr, color) => svgEl('path', { class: 'ln', d: arr.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join(' '), stroke: color }, svg);
    path(MIN, '#4aa8ff'); path(MAX, '#ff5a1f');
    svgEl('circle', { class: 'dot', cx: x(4), cy: y(42.2), r: 10, fill: '#ff5a1f', stroke: '#0b0806', 'stroke-width': 4 }, svg);
    svgEl('text', { class: 'dot', x: x(4), y: y(42.2) - 22, 'text-anchor': 'middle', text: '42.2° May', style: 'fill:#f6efe7;font-weight:700' }, svg);
    svgEl('text', { class: 'dot lbl', x: x(11) + 12, y: y(29.1) + 6, text: 'Max', style: 'fill:#ff5a1f' }, svg);
    svgEl('text', { class: 'dot lbl', x: x(11) + 12, y: y(13.7) + 6, text: 'Min', style: 'fill:#4aa8ff' }, svg);
  }
  function wbgtChart(svg) {
    const V = [32.4, 32.5, 32.1, 31.5, 30.6, 30.1, 31.9, 30.9, 32.0, 34.0, 32.9, 30.7, 29.2, 31.5, 31.0, 33.0, 32.4, 32.7, 28.8, 32.2];
    const x = i => 80 + i * (720 / 19), y = v => 410 - (v - 28) / 7 * 370;
    [28, 30, 32, 34].forEach(t => {
      svgEl('line', { x1: 60, x2: 810, y1: y(t), y2: y(t), stroke: 'rgba(255,255,255,.1)' }, svg);
      svgEl('text', { x: 46, y: y(t) + 6, 'text-anchor': 'end', text: t + '°' }, svg);
    });
    svgEl('line', { x1: 60, x2: 810, y1: y(30), y2: y(30), stroke: '#f6efe7', 'stroke-width': 2.5, 'stroke-dasharray': '10 8' }, svg);
    svgEl('text', { x: 810, y: y(30) + 34, 'text-anchor': 'end', text: '30°C safe-work limit', style: 'fill:#f6efe7;font-weight:700' }, svg);
    V.forEach((v, i) => svgEl('circle', { class: 'd', cx: x(i), cy: y(v), r: 12, fill: v > 30 ? '#ff5a1f' : '#4aa8ff', style: `--i:${i}` }, svg));
    svgEl('text', { x: x(0), y: 450, 'text-anchor': 'middle', text: '15 Jun' }, svg);
    svgEl('text', { x: x(19), y: 450, 'text-anchor': 'middle', text: '21 Jul' }, svg);
    svgEl('text', { x: x(9.5), y: 450, 'text-anchor': 'middle', text: 'daily average WBGT · 20 sampled days', style: 'fill:rgba(246,239,231,.45)' }, svg);
  }
  function systemsMap(host) {
    const W = 420, H = 128, CX = [170, 750, 1330], RY = [330, 560, 790];
    const N = {
      A: [0, 0, 'Urban expansion', 'denser built form, +130% built-up', '#ff8a3d', 0, 900],
      B: [1, 0, 'Heat-storing surfaces', 'roofs, roads, paving', '#ff8a3d', 0, 1500],
      X: [1, 1, 'Local heat exposure', 'day · night · indoor', '#ffb627', 1, 400],
      V: [0, 1, 'Vegetation & shade', 'cooling service', '#3ccf8e', 1, 1000],
      U: [2, 1, 'Unequal vulnerability', 'age, housing, occupation', '#4aa8ff', 2, 600],
      H: [2, 0, 'Health & work effects', 'heat strain, illness, lost wages', '#ff5a4a', 2, 1300],
      L: [1, 2, 'Local adaptation', 'shade, cool roofs, water, rest, alerts', '#3ccf8e', 3, 600]
    };
    Object.entries(N).forEach(([k, n]) => {
      const d = document.createElement('div');
      d.className = 'node r-scale';
      d.dataset.in = n[5];
      d.style.cssText = `left:${CX[n[0]]}px; top:${RY[n[1]]}px; --c:${n[4]}; --d:${n[6]}ms`;
      d.innerHTML = `<b>${n[2]}</b><span>${n[3]}</span>`;
      host.appendChild(d);
    });
    const svg = svgEl('svg', { class: 'edges', viewBox: '0 0 1920 1080' }, host);
    const defs = svgEl('defs', {}, svg);
    ['#ff8a3d', '#ff5a4a', '#3ccf8e', '#ffb627'].forEach(c => {
      const m = svgEl('marker', { id: 'ah' + c.slice(1), viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
      svgEl('path', { d: 'M0 0 L10 5 L0 10 z', fill: c }, m);
    });
    const mid = (c) => CX[c] + W / 2, rowMid = r => RY[r] + H / 2;
    const E = [
      ['M590 394 L742 394', '#ff8a3d', 0, 1300],
      [`M${mid(1)} 458 L${mid(1)} 552`, '#ff8a3d', 1, 0],
      ['M590 624 L742 624', '#3ccf8e', 1, 1400, 'cooling service', 666, 606],
      ['M1170 624 L1322 624', '#ffb627', 2, 0, 'unequal access', 1250, 606],
      [`M${mid(2)} 560 L${mid(2)} 466`, '#ff5a4a', 2, 1000],
      [`M${mid(1)} 688 L${mid(1)} 782`, '#3ccf8e', 3, 0, 'response', 1050, 742],
      ['M750 854 L118 854 L118 394 L162 394', '#3ccf8e', 3, 1300, 'feedback: measure · maintain · revise ward plans', 140, 900]
    ];
    E.forEach(e => {
      const p = svgEl('path', { d: e[0], stroke: e[1], 'marker-end': `url(#ah${e[1].slice(1)})`, 'data-in': e[2], style: `--d:${e[3]}ms` }, svg);
      if (e[4]) svgEl('text', { x: e[5], y: e[6], 'text-anchor': e[5] < 200 ? 'start' : 'middle', fill: e[1], 'data-in': e[2], style: `--d:${e[3] + 300}ms`, text: e[4] }, svg);
      p.dataset.in = e[2];
    });
  }
  document.querySelectorAll('.climate-chart').forEach(climateChart);
  document.querySelectorAll('.wbgt').forEach(wbgtChart);
  const sm = document.getElementById('sysmap'); if (sm) systemsMap(sm);
  // measure path lengths for line-draw animation
  requestAnimationFrame(() => document.querySelectorAll('path.ln').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength()))));

  /* ---------- film grain ---------- */
  (function grain() {
    const g = document.getElementById('grain'); if (!g || reduce) return;
    const frames = [];
    for (let f = 0; f < 5; f++) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d'), img = ctx.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      ctx.putImageData(img, 0, 0); frames.push(`url(${c.toDataURL()})`);
    }
    let k = 0;
    setInterval(() => { g.style.backgroundImage = frames[k = (k + 1) % frames.length]; }, 90);
  })();

  /* ---------- preload background images ---------- */
  document.querySelectorAll('[style*="background-image"]').forEach(el => {
    const m = /url\(([^)]+)\)/.exec(el.getAttribute('style')); if (m) { const im = new Image(); im.src = m[1]; }
  });

  /* ---------- step engine ---------- */
  function stepsOf(s) { return +(s.dataset.steps || 1); }
  /* "cuts" are the steps a key press lands on (a new screen); the steps
     between them build up the same screen on their own, every data-build ms */
  function cutsOf(s) {
    return s.dataset.cuts ? s.dataset.cuts.split(',').map(Number) : [...Array(stepsOf(s)).keys()];
  }
  function goStep(st) {
    step = st; applyStep(scenes[cur], step);
    history.replaceState(null, '', '#' + (cur + 1) + (step ? '.' + step : ''));
    renderNotes();
  }
  function applyStep(s, st) {
    s.dataset.step = st;
    s.querySelectorAll('[data-in]').forEach(el => {
      const a = +el.dataset.in, b = el.dataset.out !== undefined ? +el.dataset.out : Infinity;
      const up = el.parentElement && el.parentElement.closest('[data-in]');
      const parentOk = !up || !s.contains(up) || up.classList.contains('in');
      const vis = parentOk && st >= a && st < b, was = el.classList.contains('in');
      el.classList.toggle('in', vis);
      if (vis && !was) {
        if (el.classList.contains('count')) runCount(el);
        el.querySelectorAll('.count:not([data-in])').forEach(runCount);
      }
    });
    const wide = (s.dataset.wide || '').split(',').filter(Boolean).map(Number);
    stage.classList.toggle('wide', wide.includes(st));
    clearTimeout(autoTimer);
    if (s.dataset.auto) {
      const [as, ms] = s.dataset.auto.split(':').map(Number);
      if (as === st) autoTimer = setTimeout(() => { if (scenes[cur] === s && step === st) next(); }, ms);
    }
    if (s.dataset.build && st + 1 < stepsOf(s) && !cutsOf(s).includes(st + 1)) {
      autoTimer = setTimeout(() => { if (scenes[cur] === s && step === st) goStep(st + 1); }, +s.dataset.build);
    }
    updateHud();
  }
  function reset(s) {
    s.querySelectorAll('[data-in]').forEach(el => el.classList.remove('in'));
  }
  function show(i, st, dir) {
    i = Math.max(0, Math.min(scenes.length - 1, i));
    const target = scenes[i];
    if (i !== cur) {
      const old = scenes[cur];
      clearTimeout(leaveTimer);
      scenes.forEach(s => { if (s !== old && s !== target) s.classList.remove('on', 'enter', 'leave'); });
      if (old) {
        old.classList.remove('enter'); old.classList.add('leave'); old.classList.remove('on');
        leaveTimer = setTimeout(() => { old.classList.remove('leave'); reset(old); }, 950);
      }
      reset(target);
      target.classList.remove('leave');
      target.classList.add('on', 'enter');
      void target.offsetWidth;
      cur = i;
      if (dir > 0 && old && !reduce) { const lk = document.getElementById('leak'); lk.classList.remove('go'); void lk.offsetWidth; lk.classList.add('go'); }
      if (dir > 0 && i > 0) startTimer(false);
    }
    step = Math.max(0, Math.min(stepsOf(target) - 1, st));
    requestAnimationFrame(() => applyStep(target, step));
    history.replaceState(null, '', '#' + (i + 1) + (step ? '.' + step : ''));
    renderNotes();
  }
  function next() {
    const s = scenes[cur], c = cutsOf(s).find(c => c > step);
    if (c !== undefined) goStep(c);
    else if (cur < scenes.length - 1) show(cur + 1, 0, 1);
  }
  function prev() {
    const s = scenes[cur], here = Math.max(...cutsOf(s).filter(c => c <= step));
    if (here > 0) goStep(here - 1);   // previous screen, fully built
    else if (cur > 0) show(cur - 1, stepsOf(scenes[cur - 1]) - 1, -1);
  }

  /* ---------- HUD: scene label + scrubber ---------- */
  const scrub = document.getElementById('scrub');
  for (let k = 1; k < MAIN; k++) { const t = document.createElement('span'); t.className = 'tick'; t.style.left = (k / MAIN * 100) + '%'; scrub.appendChild(t); }
  function updateHud() {
    const s = scenes[cur];
    const no = s.dataset.appendix ? 'APPX' : 'SC.' + String(cur + 1).padStart(2, '0');
    document.getElementById('scLabel').innerHTML = `<b>${no}</b>${s.dataset.label}`;
    const p = s.dataset.appendix ? 1 : (cur + (step + 1) / stepsOf(s)) / MAIN;
    scrub.querySelector('.fill').style.width = (p * 100) + '%';
    scrub.querySelector('.head').style.left = (p * 100) + '%';
  }

  /* ---------- timecode timer (8-minute talk) ---------- */
  const tc = document.getElementById('tc'), tcText = document.getElementById('tcText');
  let t0 = null, raf = null;
  function startTimer(force) {
    if (t0 !== null && !force) return;
    t0 = performance.now(); tc.classList.add('run');
    cancelAnimationFrame(raf);
    (function tick() {
      const ms = performance.now() - t0, sec = Math.floor(ms / 1000);
      const ff = Math.floor((ms % 1000) / (1000 / 24));
      const p = n => String(n).padStart(2, '0');
      tcText.textContent = `${p(Math.floor(sec / 3600))}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}:${p(ff)}`;
      tc.classList.toggle('warn', sec >= 420 && sec < 480); tc.classList.toggle('over', sec >= 480);
      raf = requestAnimationFrame(tick);
    })();
  }
  function resetTimer() { cancelAnimationFrame(raf); t0 = null; tc.classList.remove('run', 'warn', 'over'); tcText.textContent = '00:00:00:00'; }
  tc.addEventListener('click', e => { e.stopPropagation(); t0 === null ? startTimer(true) : resetTimer(); });

  /* ---------- notes & help ---------- */
  const notesPanel = document.getElementById('notesPanel'), help = document.getElementById('help');
  function renderNotes() {
    const s = scenes[cur], n = s.querySelector('.notes');
    const ps = n ? [...n.querySelectorAll('p')] : [];
    const hi = Math.min(ps.length - 1, Math.round(step * (ps.length - 1) / Math.max(1, stepsOf(s) - 1)));
    notesPanel.innerHTML = `<h5>Speaker notes · ${s.dataset.label} · screen ${cutsOf(s).filter(c => c <= step).length} of ${cutsOf(s).length}</h5>` +
      ps.map((p, k) => `<p class="${k === hi ? 'now' : ''}">${p.innerHTML}</p>`).join('');
  }

  /* ---------- input ---------- */
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0, 0, -1);
    else if (k === 'End') show(MAIN - 1, 0, 1);
    else if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (i < MAIN) show(i, 0, i > cur ? 1 : -1); }
    else if (k === 'a' || k === 'A') show(scenes.length - 1, 0, 1);
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
    else if (k === 'n' || k === 'N') notesPanel.classList.toggle('open');
    else if (k === 't' || k === 'T') { t0 === null ? startTimer(true) : resetTimer(); }
    else if (k === '?') help.classList.toggle('open');
    else if (k === 'Escape') { help.classList.remove('open'); notesPanel.classList.remove('open'); }
  });
  document.getElementById('viewport').addEventListener('click', e => { if (!e.target.closest('#tc')) next(); });
  help.addEventListener('click', () => help.classList.remove('open'));
  let tx = null;
  document.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); }
  });

  /* ---------- start ---------- */
  function fromHash() {
    const m = /^#(\d+)(?:\.(\d+))?$/.exec(location.hash);
    if (!m) return null;
    return [+m[1] - 1, +(m[2] || 0)];
  }
  window.addEventListener('hashchange', () => { const h = fromHash(); if (h && (h[0] !== cur || h[1] !== step)) show(h[0], h[1], h[0] > cur ? 1 : -1); });
  const h = fromHash();
  show(h ? h[0] : 0, h ? h[1] : 0, 0);
})();
