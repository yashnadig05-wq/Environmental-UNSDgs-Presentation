/* =========================================================
   Charts: hand-built SVG, no libraries, so the deck works
   offline. Every number below is copied from the group's
   sources (named next to each data block).
   ========================================================= */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const C = {
    s1: '#e76624',      // series 1 (orange)
    s2: '#338ced',      // series 2 (blue)
    neutral: '#8f7d70',
    text: '#f6ede5',
    text2: '#c9b7aa',
    text3: '#8f7d70'
  };

  /* ---------- tiny helpers ---------- */
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'style' && typeof attrs[k] === 'object') Object.assign(n.style, attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const fmt = (v, d = 1) => Number(v).toFixed(d);

  function svgPoint(svg, evt) {
    const p = svg.createSVGPoint();
    p.x = evt.clientX; p.y = evt.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }

  // Shared tooltip + data-table plumbing
  function frame(container, w, h, table) {
    container.innerHTML = '';
    const svg = el('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, container);
    const tip = document.createElement('div');
    tip.className = 'tip';
    container.appendChild(tip);

    if (table) {
      const btn = document.createElement('button');
      btn.className = 'data-btn';
      btn.type = 'button';
      btn.textContent = 'Data table';
      btn.addEventListener('click', () => {
        const on = container.classList.toggle('show-table');
        btn.textContent = on ? 'Chart' : 'Data table';
      });
      const wrap = document.createElement('div');
      wrap.className = 'data-table';
      let html = '<table><thead><tr>' + table.head.map(x => `<th>${x}</th>`).join('') + '</tr></thead><tbody>';
      html += table.rows.map(r => '<tr>' + r.map(x => `<td>${x}</td>`).join('') + '</tr>').join('');
      wrap.innerHTML = html + '</tbody></table>';
      container.appendChild(btn);
      container.appendChild(wrap);
    }

    const showTip = (html, x, y) => {
      tip.innerHTML = html;
      tip.classList.add('on');
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let left = x + 16, top = y - th - 12;
      if (left + tw > w) left = x - tw - 16;
      if (top < 0) top = y + 16;
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    };
    const hideTip = () => tip.classList.remove('on');
    return { svg, showTip, hideTip };
  }

  function lineLen(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return Math.ceil(L) + 2;
  }

  /* =======================================================
     1 · Monthly temperatures, Ahmedabad 2010–2019
     Source: Mohanty et al. (2022), Climate of Ahmedabad,
     IMD, Table 10 (temperature) and Table 13 (rainfall)
     ======================================================= */
  const CLIMATE = {
    m: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    max: [27.9, 31.1, 35.9, 39.8, 42.2, 39.4, 34.1, 32.5, 33.4, 35.6, 32.9, 29.1],
    min: [12.3, 15.2, 19.6, 24.5, 27.5, 28.1, 26.2, 25.4, 24.9, 22.2, 17.9, 13.7],
    hi: [34.8, 37.8, 43.0, 44.6, 48.0, 45.0, 41.0, 36.2, 38.7, 39.4, 37.4, 35.6],
    hiDate: ['25 Jan 2017', '24 Feb 2015', '21 Mar 2010', '18 Apr 2010', '20 May 2016', '5 Jun 2014', '21 Jul 2019', '30 Aug 2015', '22 Sep 2018', '6 Oct 2017', '3 Nov 2017', '31 Dec 2015'],
    rain: [1.49, 0.02, 3.07, 4.59, 1.03, 59.01, 338.93, 215.91, 145.96, 21.98, 3.6, 1.37]
  };

  function climate(container) {
    const W = 900, H = 410, m = { l: 52, r: 118, t: 26, b: 40 };
    const D = CLIMATE;
    const { svg, showTip, hideTip } = frame(container, W, H, {
      head: ['Month', 'Mean max °C', 'Mean min °C', 'Highest °C (date)', 'Avg rain mm'],
      rows: D.m.map((mo, i) => [mo, fmt(D.max[i]), fmt(D.min[i]), `${fmt(D.hi[i])} (${D.hiDate[i]})`, D.rain[i]])
    });
    const x = lin(0, 11, m.l + 20, W - m.r - 10);
    const y = lin(5, 50, H - m.b, m.t);

    // pre-monsoon band (IMD: March–June hot and extremely dry)
    el('rect', { class: 'band fade-in', x: x(2) - 24, y: m.t, width: x(5) - x(2) + 48, height: H - m.b - m.t, rx: 8, style: { '--dd': '.2s' } }, svg);
    el('text', { class: 'band-label fade-in', x: x(3.5), y: H - m.b - 14, 'text-anchor': 'middle', text: 'HOT & EXTREMELY DRY (MAR–JUN)', style: { '--dd': '.4s' } }, svg);

    // grid + axes
    const g = el('g', { class: 'grid' }, svg);
    const ax = el('g', { class: 'axis' }, svg);
    for (let v = 10; v <= 50; v += 10) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
      el('text', { x: m.l - 10, y: y(v) + 5, 'text-anchor': 'end', text: v + '°' }, ax);
    }
    D.m.forEach((mo, i) => el('text', { x: x(i), y: H - m.b + 24, 'text-anchor': 'middle', text: mo }, ax));

    // record highs: neutral open dots (context, not a series colour)
    D.hi.forEach((v, i) => el('circle', { class: 'pop', cx: x(i), cy: y(v), r: 4.5, fill: 'none', stroke: C.text3, 'stroke-width': 2, style: { '--dd': (1.6 + i * 0.05) + 's' } }, svg));
    el('text', { class: 'dlabel sm fade-in', x: x(4) + 12, y: y(48) + 4, text: '48.0° record · 20 May 2016', style: { '--dd': '2.2s' } }, svg);

    // lines
    const series = [
      { k: 'max', c: C.s1, name: 'Mean maximum', dd: '.3s' },
      { k: 'min', c: C.s2, name: 'Mean minimum', dd: '.6s' }
    ];
    series.forEach(s => {
      const pts = D[s.k].map((v, i) => [x(i), y(v)]);
      const len = lineLen(pts);
      el('path', {
        class: 'draw', d: 'M' + pts.map(p => p.join(',')).join('L'),
        fill: 'none', stroke: s.c, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
        style: { '--len': len, '--dd': s.dd }
      }, svg);
      // direct end label
      const last = pts[pts.length - 1];
      el('text', { class: 'dlabel fade-in', x: last[0] + 12, y: last[1] + 5, text: s.name, style: { '--dd': '2s' } }, svg);
    });
    // peak label
    el('text', { class: 'dlabel fade-in', x: x(4), y: y(42.2) + 26, 'text-anchor': 'middle', text: '42.2°', style: { '--dd': '2s' } }, svg);

    // legend for the dots (the lines are direct-labelled)
    const lg = el('g', { class: 'fade-in', style: { '--dd': '2.2s' } }, svg);
    el('circle', { cx: W - m.r + 18, cy: H - m.b + 20, r: 4.5, fill: 'none', stroke: C.text3, 'stroke-width': 2 }, lg);
    el('text', { class: 'lbl', x: W - m.r + 28, y: H - m.b + 25, text: 'Highest recorded' }, lg);

    // crosshair layer
    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: '#6b584c', 'stroke-width': 1.5, opacity: 0 }, svg);
    const dots = series.map(s => el('circle', { r: 6, fill: s.c, stroke: '#1c1411', 'stroke-width': 2, opacity: 0 }, svg));
    const hit = el('rect', { class: 'hit', x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b }, svg);
    hit.addEventListener('mousemove', e => {
      const p = svgPoint(svg, e);
      const i = Math.max(0, Math.min(11, Math.round((p.x - x(0)) / (x(1) - x(0)))));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', 1);
      dots[0].setAttribute('cx', x(i)); dots[0].setAttribute('cy', y(D.max[i])); dots[0].setAttribute('opacity', 1);
      dots[1].setAttribute('cx', x(i)); dots[1].setAttribute('cy', y(D.min[i])); dots[1].setAttribute('opacity', 1);
      showTip(`<div class="hd">${D.m[i]} (2010–19)</div>
        <span class="sw" style="background:${C.s1}"></span>Mean max <b>${fmt(D.max[i])}°C</b><br>
        <span class="sw" style="background:${C.s2}"></span>Mean min <b>${fmt(D.min[i])}°C</b><br>
        <span class="sw" style="border:2px solid ${C.text3}"></span>Highest <b>${fmt(D.hi[i])}°C</b> · ${D.hiDate[i]}<br>
        <span class="muted">Avg rainfall ${D.rain[i]} mm</span>`, x(i), y(D.max[i]));
    });
    hit.addEventListener('mouseleave', () => { hideTip(); cross.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0)); });
  }

  /* =======================================================
     2 · Land cover 1990 → 2019 (km², study area)
     Source: Chaturvedi et al. (2022), Table 4
     ======================================================= */
  const LAND = [
    { k: 'Built-up', a: 132.45, b: 305.24 },
    { k: 'Vegetation', a: 161.03, b: 226.60 },
    { k: 'Others (bare / uncultivated)', a: 641.49, b: 357.47 },
    { k: 'Water bodies', a: 9.47, b: 11.24 }
  ];

  function landcover(container) {
    const W = 820, H = 400, m = { l: 230, r: 40, t: 46, b: 40 };
    const pct = d => ((d.b - d.a) / d.a * 100);
    const { svg, showTip, hideTip } = frame(container, W, H, {
      head: ['Land-cover class', '1990 km²', '2019 km²', 'Change'],
      rows: LAND.map(d => [d.k, fmt(d.a, 2), fmt(d.b, 2), (pct(d) > 0 ? '+' : '') + Math.round(pct(d)) + '%'])
    });
    const x = lin(0, 700, m.l, W - m.r);
    const rowH = (H - m.t - m.b) / LAND.length;

    // legend
    el('circle', { cx: m.l, cy: 16, r: 7, fill: C.neutral }, svg);
    el('text', { class: 'lbl', x: m.l + 14, y: 21, text: '1990' }, svg);
    el('circle', { cx: m.l + 80, cy: 16, r: 7, fill: C.s1 }, svg);
    el('text', { class: 'lbl', x: m.l + 94, y: 21, text: '2019' }, svg);

    const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    for (let v = 0; v <= 700; v += 100) {
      el('line', { x1: x(v), x2: x(v), y1: m.t - 6, y2: H - m.b }, g);
      el('text', { x: x(v), y: H - m.b + 24, 'text-anchor': 'middle', text: v }, ax);
    }
    el('text', { class: 'lbl', x: W - m.r, y: H - 2, 'text-anchor': 'end', text: 'km²' }, svg);

    el('defs', null, svg).innerHTML = `<marker id="lc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.s1}"/></marker>`;

    LAND.forEach((d, i) => {
      const cy = m.t + rowH * i + rowH / 2;
      const highlight = i === 0;
      el('text', { x: m.l - 18, y: cy + 6, 'text-anchor': 'end', class: 'dlabel', text: d.k, style: { fontWeight: highlight ? 700 : 500, fill: highlight ? C.text : C.text2 } }, svg);
      const x1 = x(d.a), x2 = x(d.b);
      const dir = Math.sign(x2 - x1) || 1;
      const len = Math.abs(x2 - x1);
      if (len > 24) {
        el('line', {
          class: 'draw', x1: x1 + dir * 9, y1: cy, x2: x2 - dir * 11, y2: cy, stroke: C.s1, 'stroke-width': 3, 'marker-end': 'url(#lc-arrow)',
          style: { '--len': len, '--dd': (0.6 + i * 0.2) + 's' }
        }, svg);
      }
      el('circle', { class: 'pop', cx: x1, cy, r: 8, fill: C.neutral, stroke: '#1c1411', 'stroke-width': 2, style: { '--dd': (0.3 + i * 0.2) + 's' } }, svg);
      el('circle', { class: 'pop', cx: x2, cy, r: 9, fill: C.s1, stroke: '#1c1411', 'stroke-width': 2, style: { '--dd': (1.4 + i * 0.2) + 's' } }, svg);
      const p = pct(d);
      const shrank = d.b < d.a;
      el('text', { class: 'dlabel fade-in', x: shrank ? x2 - 18 : Math.max(x1, x2) + 18, y: cy + 5, 'text-anchor': shrank ? 'end' : 'start', text: `${Math.round(d.b)} km²  (${p > 0 ? '+' : '−'}${Math.abs(Math.round(p))}%)`, style: { '--dd': (1.8 + i * 0.2) + 's', fontWeight: highlight ? 700 : 600 } }, svg);
      el('text', { class: 'dlabel sm fade-in', x: x1, y: cy - 16, 'text-anchor': 'middle', text: Math.round(d.a), style: { '--dd': (0.6 + i * 0.2) + 's' } }, svg);

      const hit = el('rect', { class: 'hit', x: 0, y: cy - rowH / 2, width: W, height: rowH }, svg);
      hit.addEventListener('mousemove', e => {
        const pt = svgPoint(svg, e);
        showTip(`<div class="hd">${d.k}</div>
          <span class="sw" style="background:${C.neutral}"></span>1990 <b>${fmt(d.a, 2)} km²</b><br>
          <span class="sw" style="background:${C.s1}"></span>2019 <b>${fmt(d.b, 2)} km²</b><br>
          Change <b>${p > 0 ? '+' : ''}${fmt(p, 1)}%</b>`, pt.x, pt.y);
      });
      hit.addEventListener('mouseleave', hideTip);
    });
  }

  /* =======================================================
     3 · Surface urban heat-island intensity
     Source: Mohammad et al. (2019), Sensors 19(17):3701,
     mean SUHII 2003–2018
     ======================================================= */
  const SUHI = [
    { k: 'Summer · day', icon: '☀️', v: -0.63 },
    { k: 'Winter · day', icon: '🌤', v: 0.37 },
    { k: 'Summer · night', icon: '🌙', v: 1.84 },
    { k: 'Winter · night', icon: '🌙', v: 3.19 }
  ];

  function suhi(container) {
    const W = 760, H = 330, m = { l: 200, r: 70, t: 40, b: 40 };
    const { svg, showTip, hideTip } = frame(container, W, H, {
      head: ['Season · time', 'Mean SUHII (°C)'],
      rows: SUHI.map(d => [d.k, (d.v > 0 ? '+' : '') + fmt(d.v, 2)])
    });
    const x = lin(-1.5, 3.5, m.l, W - m.r);
    const rowH = (H - m.t - m.b) / SUHI.length;

    el('text', { class: 'lbl', x: x(0) - 8, y: 18, 'text-anchor': 'end', text: '← city cooler', style: { fill: C.s2 } }, svg);
    el('text', { class: 'lbl', x: x(0) + 8, y: 18, text: 'city hotter than surroundings →', style: { fill: C.s1 } }, svg);

    const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    for (let v = -1; v <= 3; v += 1) {
      if (v !== 0) el('line', { x1: x(v), x2: x(v), y1: m.t - 6, y2: H - m.b }, g);
      el('text', { x: x(v), y: H - m.b + 24, 'text-anchor': 'middle', text: (v > 0 ? '+' : '') + v + '°C' }, ax);
    }

    SUHI.forEach((d, i) => {
      const cy = m.t + rowH * i + rowH / 2;
      const bh = 34;
      const x0 = x(0), x1 = x(d.v);
      const neg = d.v < 0;
      el('text', { x: m.l - 20, y: cy + 6, 'text-anchor': 'end', class: 'dlabel', text: `${d.icon}  ${d.k}` }, svg);
      el('rect', {
        class: 'grow-x', x: Math.min(x0, x1), y: cy - bh / 2, width: Math.abs(x1 - x0), height: bh, rx: 4,
        fill: neg ? C.s2 : C.s1, style: { '--ox': neg ? 'right' : 'left', '--dd': (0.3 + i * 0.25) + 's' }
      }, svg);
      el('text', {
        class: 'dlabel fade-in', x: neg ? x1 - 10 : x1 + 10, y: cy + 6, 'text-anchor': neg ? 'end' : 'start',
        text: (d.v > 0 ? '+' : '−') + fmt(Math.abs(d.v), 2) + '°C', style: { '--dd': (1 + i * 0.25) + 's' }
      }, svg);
      const hit = el('rect', { class: 'hit', x: 0, y: cy - rowH / 2, width: W, height: rowH }, svg);
      hit.addEventListener('mousemove', e => {
        const pt = svgPoint(svg, e);
        showTip(`<div class="hd">${d.k}</div>Mean surface heat-island intensity <b>${d.v > 0 ? '+' : '−'}${fmt(Math.abs(d.v), 2)}°C</b><br><span class="muted">${neg ? 'Dry, bare rural land is hotter than the city' : 'City surfaces hotter than surroundings'}</span>`, pt.x, pt.y);
      });
      hit.addEventListener('mouseleave', hideTip);
    });
    el('line', { class: 'zero', x1: x(0), x2: x(0), y1: m.t - 10, y2: H - m.b }, svg);
  }

  /* =======================================================
     4 · Traffic police WBGT, June–July 2015
     Source: Raval et al. (2018), IJOEM 22(3), Table 1
     ======================================================= */
  const WBGT = [
    ['15 Jun', 32.4, 34.9, 1], ['16 Jun', 32.5, 36.1, 1], ['17 Jun', 32.1, 34.9, 1], ['18 Jun', 31.5, 35.4, 1],
    ['22 Jun', 30.6, 33.8, 2], ['23 Jun', 30.1, 32.4, 2], ['25 Jun', 31.9, 33.9, 2],
    ['29 Jun', 30.9, 32.7, 3], ['30 Jun', 32.0, 33.9, 3], ['1 Jul', 34.0, 35.7, 3], ['2 Jul', 32.9, 34.5, 3],
    ['6 Jul', 30.7, 32.2, 4], ['7 Jul', 29.2, 32.1, 4], ['8 Jul', 31.5, 34.7, 4], ['9 Jul', 31.0, 34.1, 4],
    ['13 Jul', 33.0, 34.7, 5], ['14 Jul', 32.4, 34.4, 5], ['15 Jul', 32.7, 35.4, 5],
    ['20 Jul', 28.8, 29.5, 6], ['21 Jul', 32.2, 35.3, 6]
  ];

  function wbgt(container) {
    const W = 930, H = 380, m = { l: 52, r: 70, t: 36, b: 58 };
    const REF = 30;
    const { svg, showTip, hideTip } = frame(container, W, H, {
      head: ['Date (2015)', 'Average WBGT °C', 'Maximum WBGT °C', 'vs 30°C reference'],
      rows: WBGT.map(d => [d[0], fmt(d[1]), fmt(d[2]), d[1] > REF ? 'above' : 'below'])
    });

    // slot positions with a small gap between study weeks
    const xs = [];
    let cx = m.l + 26;
    WBGT.forEach((d, i) => {
      if (i > 0 && d[3] !== WBGT[i - 1][3]) cx += 16;
      xs.push(cx);
      cx += 38;
    });
    const scaleX = (W - m.r - 20 - m.l) / (cx - m.l);
    const X = i => m.l + (xs[i] - m.l) * scaleX;
    const bw = 22;
    const y = lin(27, 37, H - m.b, m.t);

    const g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    for (let v = 28; v <= 36; v += 2) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
      el('text', { x: m.l - 10, y: y(v) + 5, 'text-anchor': 'end', text: v + '°' }, ax);
    }

    // legend
    el('rect', { x: m.l + 4, y: 4, width: 14, height: 14, rx: 3, fill: C.s1 }, svg);
    el('text', { class: 'lbl', x: m.l + 24, y: 16, text: 'Daily average above ref.' }, svg);
    el('rect', { x: m.l + 196, y: 4, width: 14, height: 14, rx: 3, fill: C.neutral }, svg);
    el('text', { class: 'lbl', x: m.l + 216, y: 16, text: 'below ref.' }, svg);
    el('line', { x1: m.l + 300, x2: m.l + 320, y1: 11, y2: 11, stroke: C.text, 'stroke-width': 2.5 }, svg);
    el('text', { class: 'lbl', x: m.l + 328, y: 16, text: 'daily max' }, svg);
    el('line', { class: 'ref', x1: m.l + 418, x2: m.l + 444, y1: 11, y2: 11 }, svg);
    el('text', { class: 'lbl', x: m.l + 452, y: 16, text: '30°C reference (ACGIH)' }, svg);

    WBGT.forEach((d, i) => {
      const xc = X(i);
      const above = d[1] > REF;
      const top = y(Math.max(d[1], REF)), bot = y(Math.min(d[1], REF));
      el('rect', {
        class: 'grow-y', x: xc - bw / 2, y: top, width: bw, height: Math.max(2, bot - top), rx: 3,
        fill: above ? C.s1 : C.neutral, style: { '--oy': above ? 'bottom' : 'top', '--dd': (0.3 + i * 0.05) + 's' }
      }, svg);
      el('line', { class: 'fade-in', x1: xc - bw / 2 - 2, x2: xc + bw / 2 + 2, y1: y(d[2]), y2: y(d[2]), stroke: C.text, 'stroke-width': 2.5, 'stroke-linecap': 'round', style: { '--dd': (1.4 + i * 0.03) + 's' } }, svg);
      const hit = el('rect', { class: 'hit', x: xc - 19, y: m.t, width: 38, height: H - m.t - m.b }, svg);
      hit.addEventListener('mousemove', () => {
        showTip(`<div class="hd">${d[0]} 2015 · week ${d[3]}</div>Average WBGT <b>${fmt(d[1])}°C</b><br>Maximum WBGT <b>${fmt(d[2])}°C</b><br><span class="muted">${above ? '+' : ''}${fmt(d[1] - REF)}°C vs 30°C reference</span>`, xc, y(d[2]));
      });
      hit.addEventListener('mouseleave', hideTip);
    });

    // week labels
    for (let w = 1; w <= 6; w++) {
      const idx = WBGT.map((d, i) => d[3] === w ? i : -1).filter(i => i >= 0);
      const mid = (X(idx[0]) + X(idx[idx.length - 1])) / 2;
      el('text', { class: 'lbl', x: mid, y: H - m.b + 22, 'text-anchor': 'middle', text: `Week ${w}` }, svg);
      el('text', { class: 'lbl', x: mid, y: H - m.b + 40, 'text-anchor': 'middle', text: `${WBGT[idx[0]][0]}–${WBGT[idx[idx.length - 1]][0]}`, style: { fontSize: '12px' } }, svg);
    }

    // reference line on top
    el('line', { class: 'ref', x1: m.l, x2: W - m.r, y1: y(REF), y2: y(REF) }, svg);
    el('text', { class: 'ref-label', x: W - m.r + 8, y: y(REF) + 5, text: '30°C' }, svg);
  }

  /* =======================================================
     5 · Traffic police: symptoms and lost wages
     Source: Raval et al. (2018), Results (n = 16)
     ======================================================= */
  const SYMPTOMS = [
    { k: 'Heavy sweating', v: 94, t: 'h' },
    { k: 'Intense thirst', v: 94, t: 'h' },
    { k: 'Dry mouth', v: 81, t: 'h' },
    { k: 'Loss of work capacity', v: 69, t: 'h' },
    { k: 'Lost wages (missed work)', v: 63, t: 'e' },
    { k: 'Loss of coordination', v: 56, t: 'h' }
  ];

  function symptoms(container) {
    const W = 700, H = 250, m = { l: 210, r: 60, t: 30, b: 8 };
    const { svg, showTip, hideTip } = frame(container, W, H, {
      head: ['Reported by traffic police', '% of participants', 'Dimension'],
      rows: SYMPTOMS.map(d => [d.k, d.v + '%', d.t === 'e' ? 'Economic' : 'Health / social'])
    });
    const x = lin(0, 100, m.l, W - m.r);
    const rowH = (H - m.t - m.b) / SYMPTOMS.length;

    el('rect', { x: m.l, y: 4, width: 14, height: 14, rx: 3, fill: C.s1 }, svg);
    el('text', { class: 'lbl', x: m.l + 20, y: 16, text: 'Health symptom' }, svg);
    el('rect', { x: m.l + 150, y: 4, width: 14, height: 14, rx: 3, fill: C.s2 }, svg);
    el('text', { class: 'lbl', x: m.l + 170, y: 16, text: 'Economic effect' }, svg);

    SYMPTOMS.forEach((d, i) => {
      const cy = m.t + rowH * i + rowH / 2;
      const c = d.t === 'e' ? C.s2 : C.s1;
      el('text', { x: m.l - 14, y: cy + 5, 'text-anchor': 'end', class: 'dlabel', text: d.k, style: { fontSize: '14.5px', fontWeight: d.t === 'e' ? 700 : 500, fill: d.t === 'e' ? C.text : C.text2 } }, svg);
      el('rect', { x: m.l, y: cy - 11, width: x(100) - m.l, height: 22, rx: 4, fill: '#2a1f1a' }, svg);
      el('rect', { class: 'grow-x', x: m.l, y: cy - 11, width: x(d.v) - m.l, height: 22, rx: 4, fill: c, style: { '--dd': (0.5 + i * 0.12) + 's' } }, svg);
      el('text', { class: 'dlabel fade-in', x: x(d.v) + 8, y: cy + 5, text: d.v + '%', style: { '--dd': (1.2 + i * 0.12) + 's', fontSize: '14px' } }, svg);
      const hit = el('rect', { class: 'hit', x: 0, y: cy - rowH / 2, width: W, height: rowH }, svg);
      hit.addEventListener('mousemove', e => {
        const pt = svgPoint(svg, e);
        showTip(`<div class="hd">${d.k}</div><b>${d.v}%</b> of traffic police participants<br><span class="muted">${d.t === 'e' ? 'Wages lost from not being able to come to work, perceived as due to heat' : 'Self-reported at baseline (April–early June 2015)'}</span>`, pt.x, pt.y);
      });
      hit.addEventListener('mouseleave', hideTip);
    });
  }

  /* =======================================================
     6 · Heat Action Plan evaluation, deaths avoided / year
     Source: Hess et al. (2018), 1,190 (95% CI 162–2,218)
     ======================================================= */
  function hap(container) {
    const W = 640, H = 120, m = { l: 20, r: 30, t: 40, b: 30 };
    const { svg, showTip, hideTip } = frame(container, W, H, null);
    const x = lin(0, 2500, m.l, W - m.r);
    const cy = 58;
    const ax = el('g', { class: 'axis' }, svg);
    for (let v = 0; v <= 2500; v += 500) {
      el('line', { x1: x(v), x2: x(v), y1: cy + 22, y2: cy + 28, stroke: '#4a372d' }, ax);
      el('text', { x: x(v), y: H - 6, 'text-anchor': 'middle', text: v.toLocaleString('en-IN') }, ax);
    }
    el('line', { x1: m.l, x2: W - m.r, y1: cy + 22, y2: cy + 22, stroke: '#4a372d' }, svg);
    el('rect', { class: 'grow-x', x: x(162), y: cy - 6, width: x(2218) - x(162), height: 12, rx: 6, fill: 'rgba(231,102,36,.35)', style: { '--ox': 'center', '--dd': '.6s' } }, svg);
    el('line', { class: 'fade-in', x1: x(162), x2: x(162), y1: cy - 14, y2: cy + 14, stroke: C.s1, 'stroke-width': 2.5, style: { '--dd': '1.2s' } }, svg);
    el('line', { class: 'fade-in', x1: x(2218), x2: x(2218), y1: cy - 14, y2: cy + 14, stroke: C.s1, 'stroke-width': 2.5, style: { '--dd': '1.2s' } }, svg);
    el('circle', { class: 'pop', cx: x(1190), cy, r: 10, fill: C.s1, stroke: '#1c1411', 'stroke-width': 3, style: { '--dd': '1s' } }, svg);
    el('text', { class: 'dlabel fade-in', x: x(1190), y: cy - 20, 'text-anchor': 'middle', text: '≈ 1,190 deaths avoided per year', style: { '--dd': '1.3s' } }, svg);
    el('text', { class: 'dlabel sm fade-in', x: x(162), y: cy - 20, 'text-anchor': 'middle', text: '162', style: { '--dd': '1.4s' } }, svg);
    el('text', { class: 'dlabel sm fade-in', x: x(2218), y: cy - 20, 'text-anchor': 'middle', text: '2,218', style: { '--dd': '1.4s' } }, svg);
    const hit = el('rect', { class: 'hit', x: 0, y: 0, width: W, height: H }, svg);
    hit.addEventListener('mousemove', e => {
      const pt = svgPoint(svg, e);
      showTip('<div class="hd">Heat Action Plan evaluation</div>Estimate <b>1,190</b> average annualised deaths avoided<br>95% confidence interval <b>162 – 2,218</b><br><span class="muted">Hess et al. (2018); before/after design</span>', pt.x, pt.y);
    });
    hit.addEventListener('mouseleave', hideTip);
  }

  const REG = { climate, landcover, suhi, wbgt, symptoms, hap };

  window.Charts = {
    render(container) {
      const fn = REG[container.dataset.chart];
      if (fn) fn(container);
    },
    renderAll(root) {
      root.querySelectorAll('[data-chart]').forEach(c => this.render(c));
    }
  };
})();
