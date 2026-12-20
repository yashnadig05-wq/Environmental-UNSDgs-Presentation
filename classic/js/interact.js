/* =========================================================
   Interactive diagrams: SDG map, Venn, systems map,
   vulnerability personas, blueprint filter, timeline,
   indicator gauges, image lightbox.
   Content comes from the group's report.
   ========================================================= */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function wrapText(textEl, lines, x, lh) {
    lines.forEach((ln, i) => el('tspan', { x, dy: i === 0 ? 0 : lh, text: ln }, textEl));
  }
  const $ = s => document.querySelector(s);

  /* ---------------------------------------------------
     SDG MAP
     --------------------------------------------------- */
  const SDG = {
    11: {
      name: 'Sustainable Cities & Communities', lines: ['Sustainable Cities', '& Communities'], role: 'Primary goal', color: '#fd9d24',
      targets: [
        ['11.5', 'Significantly reduce deaths and the number of people affected by disasters, focusing on the poor and people in vulnerable situations.'],
        ['11.7', 'Universal access to safe, inclusive and accessible green and public spaces, especially for women, children, older persons and persons with disabilities.']
      ],
      why: 'Heat is produced by how the city is built. Shade corridors and ward-level heat-risk planning reduce exposure where people live, walk and work.'
    },
    3: {
      name: 'Good Health & Well-being', lines: ['Good Health', '& Well-being'], role: 'Primary goal', color: '#4c9f38',
      targets: [
        ['3.d', 'Strengthen capacity for early warning, risk reduction and management of health risks.']
      ],
      why: 'Heat strain, heatstroke and illness are the direct harm. HAP communication, trained health workers and heat-illness monitoring support 3.d.'
    },
    13: {
      name: 'Climate Action', lines: ['Climate', 'Action'], role: 'Supporting goal', color: '#3f7e44',
      targets: [
        ['13.1', 'Strengthen resilience and adaptive capacity to climate-related hazards and natural disasters.'],
        ['13.3', 'Improve education, awareness and institutional capacity on adaptation, impact reduction and early warning.']
      ],
      why: 'Extreme heat is a climate-related hazard. Our pilot is an adaptation response that builds local resilience and awareness.'
    },
    8: {
      name: 'Decent Work & Economic Growth', lines: ['Decent Work &', 'Economic Growth'], role: 'Supporting goal', color: '#a21942',
      targets: [
        ['8.8', 'Protect labour rights and promote safe and secure working environments for all workers, including those in precarious employment.']
      ],
      why: 'Traffic police, construction workers, vendors and delivery workers face the highest exposure. Water, shaded rest, work–rest schedules and heat protocols make their work safer.'
    }
  };

  function buildSdgMap() {
    const svg = $('#sdgmap');
    if (!svg || svg.dataset.built) return;
    svg.dataset.built = 1;
    svg.innerHTML = '';
    const defs = el('defs', null, svg);
    defs.innerHTML = '<marker id="sdg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a705f"/></marker>';

    const N = {
      c: { x: 450, y: 300, w: 270, h: 130 },
      13: { x: 450, y: 72, w: 250, h: 96 },
      11: { x: 140, y: 300, w: 262, h: 132 },
      3: { x: 760, y: 300, w: 262, h: 132 },
      8: { x: 450, y: 528, w: 250, h: 96 }
    };

    // cross links between goals (outer diamond)
    const cross = [
      { a: 13, b: 11, label: ['Ward heat-risk plans', 'build resilience'], lx: 205, ly: 150 },
      { a: 13, b: 3, label: ['Early warning', '13.3 ↔ 3.d'], lx: 700, ly: 150 },
      { a: 8, b: 3, label: ['Safe work protects', 'health'], lx: 700, ly: 455 },
      { a: 11, b: 8, label: ['Shaded rest points', 'in public space'], lx: 200, ly: 455 }
    ];
    const crossEls = [];
    cross.forEach(k => {
      const A = N[k.a], B = N[k.b];
      const ctrl = [k.lx + (k.lx < 450 ? -30 : 30), k.ly + (k.ly < 300 ? -30 : 30)];
      const p = el('path', { class: 'sdg-cross', d: `M${A.x},${A.y} Q${ctrl[0]},${ctrl[1]} ${B.x},${B.y}` }, svg);
      const t = el('text', { x: k.lx, y: k.ly, 'text-anchor': 'middle', fill: '#c9b7aa', 'font-size': 15, 'font-style': 'italic' }, svg);
      wrapText(t, k.label, k.lx, 18);
      crossEls.push({ p, a: k.a, b: k.b });
    });

    // spokes from the challenge to each goal
    const spokes = {};
    [13, 11, 3, 8].forEach(id => {
      const B = N[id], C0 = N.c;
      let x1 = C0.x, y1 = C0.y, x2 = B.x, y2 = B.y;
      if (id === 13) { y1 = C0.y - C0.h / 2; y2 = B.y + B.h / 2 + 4; }
      if (id === 8) { y1 = C0.y + C0.h / 2; y2 = B.y - B.h / 2 - 4; }
      if (id === 11) { x1 = C0.x - C0.w / 2; x2 = B.x + B.w / 2 + 4; }
      if (id === 3) { x1 = C0.x + C0.w / 2; x2 = B.x - B.w / 2 - 4; }
      const path = el('path', { class: 'sdg-link', d: `M${x1},${y1} L${x2},${y2}`, 'marker-end': 'url(#sdg-arr)' }, svg);
      const dot = el('circle', { class: 'flow-dot', r: 4 }, svg);
      const am = el('animateMotion', { dur: '2.4s', repeatCount: 'indefinite', path: `M${x1},${y1} L${x2},${y2}`, begin: (Math.random() * 2).toFixed(2) + 's' }, dot);
      spokes[id] = path;
    });

    // central challenge
    const c = N.c;
    const cg = el('g', null, svg);
    el('rect', { x: c.x - c.w / 2, y: c.y - c.h / 2, width: c.w, height: c.h, rx: 18, fill: '#2a1a12', stroke: '#f07a2e', 'stroke-width': 2.5 }, cg);
    el('text', { x: c.x, y: c.y - 32, 'text-anchor': 'middle', fill: '#f6b042', 'font-size': 13, 'font-weight': 700, 'letter-spacing': '.14em', text: 'THE CHALLENGE' }, cg);
    el('text', { x: c.x, y: c.y - 4, 'text-anchor': 'middle', fill: '#f6ede5', 'font-size': 22, 'font-weight': 700, 'font-family': 'Georgia, serif', text: 'Ahmedabad urban heat' }, cg);
    el('text', { x: c.x, y: c.y + 22, 'text-anchor': 'middle', fill: '#c9b7aa', 'font-size': 15, text: 'exposure + urban growth' }, cg);
    el('text', { x: c.x, y: c.y + 41, 'text-anchor': 'middle', fill: '#c9b7aa', 'font-size': 15, text: '+ unequal protection' }, cg);

    // goal nodes
    const nodes = {};
    [11, 3, 13, 8].forEach(id => {
      const n = N[id], d = SDG[id];
      const g = el('g', { class: 'sdg-node', 'data-id': id, tabindex: 0, role: 'button', 'aria-label': `SDG ${id} ${d.name}`, style: `--glow:${d.color}` }, svg);
      el('rect', { class: 'box', x: n.x - n.w / 2, y: n.y - n.h / 2, width: n.w, height: n.h, rx: 14, fill: d.color }, g);
      const primary = d.role.startsWith('Primary');
      el('text', { x: n.x - n.w / 2 + 18, y: n.y - n.h / 2 + 26, fill: 'rgba(255,255,255,.85)', 'font-size': 12, 'font-weight': 800, 'letter-spacing': '.12em', text: primary ? 'PRIMARY' : 'SUPPORTING' }, g);
      const tx = n.x - n.w / 2 + (id > 9 ? 92 : 64);
      el('text', { x: n.x - n.w / 2 + 16, y: n.y + (primary ? 24 : 20), fill: '#fff', 'font-size': primary ? 52 : 44, 'font-weight': 800, 'font-family': 'Segoe UI, system-ui, sans-serif', text: id }, g);
      const t = el('text', { x: tx, y: n.y - (primary ? 6 : 4), fill: '#fff', 'font-size': 16, 'font-weight': 700 }, g);
      wrapText(t, d.lines, tx, 19);
      el('text', { x: tx, y: n.y + n.h / 2 - 14, fill: 'rgba(255,255,255,.85)', 'font-size': 13, 'font-weight': 600, text: d.targets.map(t => t[0]).join(' · ') }, g);
      nodes[id] = g;
      const pick = () => selectSdg(id);
      g.addEventListener('click', pick);
      g.addEventListener('keydown', e => { if (e.key === 'Enter') pick(); });
      g.addEventListener('mouseenter', () => highlight(id));
      g.addEventListener('mouseleave', () => highlight(current));
    });

    let current = 11;
    function highlight(id) {
      svg.classList.toggle('dim', !!id);
      Object.entries(spokes).forEach(([k, p]) => p.classList.toggle('hl', +k === id));
      crossEls.forEach(c => c.p.classList.toggle('hl', c.a === id || c.b === id));
    }
    function selectSdg(id) {
      current = id;
      Object.entries(nodes).forEach(([k, g]) => g.classList.toggle('sel', +k === id));
      highlight(id);
      const d = SDG[id];
      const box = $('#sdgDetail');
            box.innerHTML = `<div class="swapper">
        <div class="role" style="color:${d.color === '#a21942' ? '#e0607f' : d.color}">${d.role} · SDG ${id}</div>
        <h3>${d.name}</h3>
        ${d.targets.map(t => `<div class="target"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('')}
        <p class="why">${d.why}</p></div>`;
    }
    selectSdg(11);
  }

  /* ---------------------------------------------------
     VENN: environmental / social / economic
     --------------------------------------------------- */
  const ZONES = {
    E: { lbl: 'Environmental', title: 'Surfaces store heat; vegetation cools', text: 'Roofs, roads and built surfaces reflect, store and release heat. Less shade raises radiant exposure even where average surface temperature does not rise. Vegetation cools, but needs water: heat and water planning must be coordinated.' },
    S: { lbl: 'Social', title: 'Same temperature, different risk', text: 'Traffic police, construction workers, vendors, delivery workers and waste collectors work outdoors for long hours. Poorly ventilated homes offer little escape where cooling is unaffordable. Children, older adults and people with health conditions need extra support.' },
    C: { lbl: 'Economic', title: 'Heat has a price', text: 'Heat reduces work capacity, increases healthcare needs and raises cooling costs. Cool roofs may improve indoor conditions, but cost and roof suitability affect who can adopt them.' },
    ES: { lbl: 'Environment ↔ Society', title: 'Built form turns weather into exposure', text: 'Heat-storing materials and missing shade turn a hot day into high exposure for people without cooling, and night-time surface heat keeps homes warm after sunset.' },
    EC: { lbl: 'Environment ↔ Economy', title: 'Cooling the city costs resources', text: 'Trees need water, soil and maintenance; reflective roofs need money and suitable structures. Green and cool solutions must be budgeted, not assumed.' },
    SC: { lbl: 'Society ↔ Economy', title: 'Rest can cost a day\'s pay', text: '63% of traffic police reported lost wages they linked to heat. If workers lose income when resting, protection becomes a burden, so it should not be left to individuals.' },
    ESC: { lbl: 'All three dimensions', title: 'Unequal protection', text: 'Exposure depends on housing, occupation, shade, water access and time of day. A change in one part (say, more trees) shifts the others (water demand, cost, who benefits). That is why our response is integrated.' }
  };

  function buildVenn() {
    const svg = $('#venn');
    if (!svg || svg.dataset.built) return;
    svg.dataset.built = 1;
    const R = 178;
    const circles = {
      E: { x: 360, y: 210, c: '#46b46f' },
      S: { x: 258, y: 385, c: '#4c9be8' },
      C: { x: 462, y: 385, c: '#f6b042' }
    };
    const cEls = {};
    Object.entries(circles).forEach(([k, v]) => {
      cEls[k] = el('circle', { cx: v.x, cy: v.y, r: R, fill: v.c, 'fill-opacity': .26, stroke: v.c, 'stroke-width': 2, 'stroke-opacity': .7 }, svg);
    });
    // labels
    const L = (x, y, a, b) => { el('text', { class: 't', x, y, text: a }, svg); if (b) el('text', { class: 's', x, y: y + 22, text: b }, svg); };
    L(360, 105, 'Environmental', 'heat-storing surfaces');
    L(185, 470, 'Social', 'who is exposed');
    L(535, 470, 'Economic', 'costs & livelihoods');
    el('text', { class: 's', x: 270, y: 275, text: 'exposure' }, svg);
    el('text', { class: 's', x: 450, y: 275, text: 'cost of cooling' }, svg);
    el('text', { class: 's', x: 360, y: 470, text: 'lost income' }, svg);
    const mark = el('circle', { cx: 360, cy: 330, r: 9, fill: '#fff' }, svg);
    const ring = el('circle', { cx: 360, cy: 330, r: 9, fill: 'none', stroke: '#fff', 'stroke-width': 2 }, svg);
    el('animate', { attributeName: 'r', values: '9;26', dur: '1.6s', repeatCount: 'indefinite' }, ring);
    el('animate', { attributeName: 'opacity', values: '1;0', dur: '1.6s', repeatCount: 'indefinite' }, ring);
    el('text', { class: 's', x: 360, y: 362, text: 'unequal', style: 'fill:#fff;font-weight:700' }, svg);
    el('text', { class: 's', x: 360, y: 380, text: 'protection', style: 'fill:#fff;font-weight:700' }, svg);

    const anchor = { E: [360, 160], S: [190, 420], C: [530, 420], ES: [270, 300], EC: [450, 300], SC: [360, 440], ESC: [360, 330] };

    function zoneAt(p) {
      let k = '';
      ['E', 'S', 'C'].forEach(z => { const c = circles[z]; if (Math.hypot(p.x - c.x, p.y - c.y) <= R) k += z; });
      return k;
    }
    function select(k) {
      if (!k || !ZONES[k]) return;
      Object.entries(cEls).forEach(([z, c]) => {
        const on = k.includes(z);
        c.setAttribute('fill-opacity', on ? .42 : .1);
        c.setAttribute('stroke-opacity', on ? 1 : .3);
        c.setAttribute('stroke-width', on ? 3 : 2);
      });
      const [ax, ay] = anchor[k];
      mark.setAttribute('cx', ax); mark.setAttribute('cy', ay);
      ring.setAttribute('cx', ax); ring.setAttribute('cy', ay);
      const z = ZONES[k];
      const box = $('#ixDetail');
            box.innerHTML = `<div class="swapper"><div class="lbl">${z.lbl}</div><h3>${z.title}</h3><p>${z.text}</p></div>`;
    }
    svg.addEventListener('click', e => {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      select(zoneAt(p.matrixTransform(svg.getScreenCTM().inverse())));
    });
    svg.style.cursor = 'pointer';
    select('ESC');
  }

  /* ---------------------------------------------------
     SYSTEMS MAP
     --------------------------------------------------- */
  const SYS = {
    A: { x: 56, y: 20, t: ['Urban expansion', '& denser built form'], fill: '#3a2a20', d: 'Built-up area grew 130% between 1990 and 2019, replacing bare and uncultivated land with dense built form.' },
    B: { x: 557, y: 20, t: ['Roof, road &', 'land-surface materials'], fill: '#3a2a20', d: 'Tin and concrete roofs, roads and paving absorb, store and release heat, especially at night.' },
    H: { x: 1058, y: 20, t: ['Health & work effects', '(heat strain, illness, lost work)'], fill: '#4a1f1f', d: 'Heat strain, heatstroke, illness, lost work capacity and lost wages: the harm the system produces.' },
    V: { x: 56, y: 240, t: ['Vegetation, shade', '& evapotranspiration'], fill: '#1e3626', d: 'Trees and vegetation provide a cooling service through shade and evapotranspiration, but depend on water and maintenance.' },
    X: { x: 557, y: 240, t: ['Local heat exposure', '(day / night / indoor)'], fill: '#5a2a16', d: 'What people actually experience: roadside WBGT, hot indoor rooms and warm nights. It varies by place and time of day.' },
    U: { x: 1058, y: 240, t: ['Unequal vulnerability', '(age, housing, occupation)'], fill: '#1f2c3d', d: 'The same exposure hurts some people more: outdoor workers, infants, older adults, people with illness and those in poor housing.' },
    L: { x: 557, y: 460, t: ['Local adaptation', '(shade, cool roofs, water, rest, alerts)'], fill: '#1e3626', d: 'Where our blueprint acts: shade, cool roofs, drinking water, rest schedules and early warnings reduce exposure and harm.' }
  };
  const NW = 310, NH = 112;
  const EDGES = [
    { from: 'A', to: 'B', kind: 'drive' },
    { from: 'B', to: 'X', kind: 'drive' },
    { from: 'V', to: 'X', kind: 'cool', label: 'cooling service' },
    { from: 'X', to: 'U', kind: 'drive', label: 'unequal access' },
    { from: 'U', to: 'H', kind: 'harm' },
    { from: 'X', to: 'L', kind: 'cool', label: 'response' },
    { from: 'L', to: 'A', kind: 'cool', label: 'feedback: measure, maintain, revise ward plans', loop: true }
  ];
  const EC = { drive: '#8a7466', harm: '#e5484d', cool: '#46b46f' };

  function sysPath(e) {
    const a = SYS[e.from], b = SYS[e.to];
    const ac = [a.x + NW / 2, a.y + NH / 2], bc = [b.x + NW / 2, b.y + NH / 2];
    if (e.loop) {
      // from left side of L, across, then up into bottom of A
      // round the left edge so it never passes behind another box
      const sx = a.x, sy = a.y + NH / 2;
      const ty = b.y + NH / 2;
      return `M${sx},${sy} L18,${sy} L18,${ty} L${b.x - 6},${ty}`;
    }
    if (Math.abs(ac[1] - bc[1]) < 1) {
      const dir = Math.sign(bc[0] - ac[0]);
      return `M${ac[0] + dir * NW / 2},${ac[1]} L${bc[0] - dir * (NW / 2 + 6)},${bc[1]}`;
    }
    const dir = Math.sign(bc[1] - ac[1]);
    return `M${ac[0]},${ac[1] + dir * NH / 2} L${bc[0]},${bc[1] - dir * (NH / 2 + 6)}`;
  }

  function buildSys() {
    const svg = $('#sysmap');
    if (!svg || svg.dataset.built) return;
    svg.dataset.built = 1;
    const defs = el('defs', null, svg);
    defs.innerHTML = Object.entries(EC).map(([k, c]) =>
      `<marker id="sys-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('');

    const edgeEls = EDGES.map((e, i) => {
      const d = sysPath(e);
      const p = el('path', { class: 'sys-edge', d, stroke: EC[e.kind], 'marker-end': `url(#sys-${e.kind})` }, svg);
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      p.dataset.len = len;
      if (e.label) {
        const mid = p.getPointAtLength(e.loop ? len * 0.14 : len / 2);
        const vertical = !e.loop && Math.abs(p.getPointAtLength(0).x - p.getPointAtLength(len).x) < 1;
        const t = el('text', { class: 'sys-edge-label', x: vertical ? mid.x + 14 : mid.x, y: vertical ? mid.y + 5 : mid.y - 12, 'text-anchor': vertical ? 'start' : 'middle', fill: EC[e.kind], opacity: 0 }, svg);
        if (e.loop) { wrapText(t, ['feedback: measure, maintain,', 'revise ward-level priorities'], mid.x, 18); t.setAttribute('y', mid.y + 30); }
        else t.textContent = e.label;
        e.labelEl = t;
      }
      e.el = p;
      return p;
    });

    const nodeEls = {};
    Object.entries(SYS).forEach(([k, n]) => {
      const g = el('g', { class: 'sys-node', tabindex: 0, role: 'button', 'aria-label': n.t.join(' ') }, svg);
      el('rect', { x: n.x, y: n.y, width: NW, height: NH, rx: 16, fill: n.fill }, g);
      const t = el('text', { x: n.x + NW / 2, y: n.y + NH / 2 - 6, 'text-anchor': 'middle', fill: '#f6ede5', 'font-size': 20, 'font-weight': 700 }, g);
      el('tspan', { x: n.x + NW / 2, text: n.t[0] }, t);
      el('tspan', { x: n.x + NW / 2, dy: 24, 'font-size': 15.5, 'font-weight': 500, fill: '#c9b7aa', text: n.t[1] }, t);
      g.style.opacity = 0;
      nodeEls[k] = g;
      const focus = () => {
        svg.classList.add('sys-dim');
        Object.values(nodeEls).forEach(x => x.classList.remove('sel', 'hl'));
        g.classList.add('sel');
        EDGES.forEach(e => {
          const on = e.from === k || e.to === k;
          e.el.classList.toggle('hl', on);
          if (on) { nodeEls[e.from].classList.add('hl'); nodeEls[e.to].classList.add('hl'); }
        });
        $('#sysInfo').innerHTML = `<h3>${n.t[0]} ${n.t[1]}</h3><p>${n.d}</p>`;
      };
      g.addEventListener('mouseenter', focus);
      g.addEventListener('click', focus);
      g.addEventListener('focus', focus);
    });
    svg.addEventListener('mouseleave', () => {
      svg.classList.remove('sys-dim');
      EDGES.forEach(e => e.el.classList.remove('hl'));
      Object.values(nodeEls).forEach(x => x.classList.remove('sel', 'hl'));
    });

    svg._nodes = nodeEls;
    svg._edges = edgeEls;

    // pulses for "trace the pathway"
    const pulse = el('circle', { class: 'pulse', r: 9, fill: '#fff' }, svg);
    let tracing = false;
    $('#traceBtn').addEventListener('click', () => {
      if (tracing) return;
      tracing = true;
      const order = [0, 1, 3, 4, 2, 5, 6];
      let i = 0;
      const step = () => {
        if (i >= order.length) { pulse.style.opacity = 0; tracing = false; return; }
        const e = EDGES[order[i]];
        const p = e.el, len = +p.dataset.len;
        pulse.setAttribute('fill', e.kind === 'harm' ? '#ff8a8d' : e.kind === 'cool' ? '#8fdcaa' : '#ffd08a');
        nodeEls[e.from].dispatchEvent(new Event('mouseenter'));
        const t0 = performance.now(), dur = e.loop ? 1600 : 900;
        pulse.style.opacity = 1;
        const tick = now => {
          const f = Math.min(1, (now - t0) / dur);
          const pt = p.getPointAtLength(len * f);
          pulse.setAttribute('cx', pt.x); pulse.setAttribute('cy', pt.y);
          if (f < 1) requestAnimationFrame(tick);
          else { i++; setTimeout(step, 150); }
        };
        requestAnimationFrame(tick);
      };
      step();
    });
  }

  function animateSys(slide) {
    const svg = $('#sysmap');
    if (!svg || !svg._nodes) return;
    const nodes = svg._nodes;
    const order = ['A', 'B', 'X', 'U', 'H', 'V', 'L'];
    Object.values(nodes).forEach(n => { n.style.transition = 'none'; n.style.opacity = 0; n.style.transform = 'translateY(14px)'; });
    EDGES.forEach(e => {
      e.el.style.transition = 'none'; e.el.style.strokeDashoffset = e.el.dataset.len;
      if (e.labelEl) { e.labelEl.style.transition = 'none'; e.labelEl.setAttribute('opacity', 0); }
    });
    void svg.getBoundingClientRect();
    order.forEach((k, i) => {
      setTimeout(() => {
        if (!slide.classList.contains('is-active')) return;
        const n = nodes[k];
        n.style.transition = 'opacity .6s ease, transform .7s cubic-bezier(.16,1,.3,1)';
        n.style.opacity = 1; n.style.transform = 'none';
      }, 400 + i * 220);
    });
    EDGES.forEach((e, i) => {
      setTimeout(() => {
        if (!slide.classList.contains('is-active')) return;
        e.el.style.transition = 'stroke-dashoffset .9s ease';
        e.el.style.strokeDashoffset = 0;
        if (e.labelEl) { e.labelEl.style.transition = 'opacity .6s ease .5s'; e.labelEl.setAttribute('opacity', 1); }
      }, 1100 + i * 240);
    });
  }

  /* ---------------------------------------------------
     VULNERABILITY PERSONAS (illustrative)
     --------------------------------------------------- */
  const PERSONAS = [
    { v: [90, 50, 30], l: ['High', 'Medium', 'Low'], why: 'Hours in direct sun at a junction, with limited shade, water and rest at the post.' },
    { v: [75, 95, 20], l: ['High', 'Very high', 'Low'], why: 'A tin roof traps heat indoors; infants are highly sensitive and can\'t act for themselves; unreliable electricity limits cooling.' },
    { v: [20, 30, 85], l: ['Low', 'Low', 'High'], why: 'Indoors with cooling most of the day, and able to avoid the hottest hours.' }
  ];
  function buildVuln() {
    const box = $('#vuln');
    if (!box || box.dataset.built) return;
    box.dataset.built = 1;
    const rows = box.querySelectorAll('.row');
    const colors = ['#f07a2e', '#e5484d', '#46b46f'];
    const show = i => {
      box.querySelectorAll('.who button').forEach((b, j) => b.classList.toggle('on', i === j));
      const p = PERSONAS[i];
      rows.forEach((r, j) => {
        const bar = r.querySelector('i');
        bar.style.width = p.v[j] + '%';
        bar.style.background = colors[j];
        r.querySelector('em').textContent = p.l[j];
      });
      box.querySelector('.why').textContent = p.why;
    };
    box.querySelectorAll('.who button').forEach((b, i) => b.addEventListener('click', () => show(i)));
    box._show = show;
  }

  /* ---------------------------------------------------
     BLUEPRINT FILTER
     --------------------------------------------------- */
  function buildFilter() {
    const f = $('#bpFilter');
    if (!f || f.dataset.built) return;
    f.dataset.built = 1;
    const actions = $('#actions');
    let cur = null;
    f.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      cur = cur === b.dataset.sdg ? null : b.dataset.sdg;
      f.classList.toggle('filtering', !!cur);
      actions.classList.toggle('filtering', !!cur);
      f.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.sdg === cur));
      actions.querySelectorAll('.action').forEach(a => a.classList.toggle('match', !!cur && a.dataset.sdgs.split(' ').includes(cur)));
    }));
  }

  /* ---------------------------------------------------
     IMPLEMENTATION TIMELINE
     --------------------------------------------------- */
  const STAGES = [
    { n: 'Diagnose & co-design', s: 1, e: 2, c: '#f6b042', lead: 'AMC planning and health teams; IMD; ward offices; universities; community and worker groups', out: 'Risk-screening map, baseline measurements, priority sites, consent and maintenance agreements' },
    { n: 'Prepare & procure', s: 3, e: 4, c: '#f39a3a', lead: 'AMC; housing partners and NGOs; employers; procurement teams', out: 'Site plans, safe roof specifications, water/shade designs, worker protocols, communication materials' },
    { n: 'Implement', s: 5, e: 8, c: '#f07a2e', lead: 'AMC contractors; employers; NGOs; resident associations; schools', out: 'Cool-roof installations, shaded rest and water points, shade-route works, heat-safety sessions' },
    { n: 'Monitor & adapt', s: 9, e: 11, c: '#46b46f', lead: 'Health centres; monitoring team; worker and resident representatives', out: 'Operational checks, indoor and worksite readings, service-use records, user feedback' },
    { n: 'Evaluate & scale', s: 12, e: 12, c: '#4c9be8', lead: 'AMC nodal officer and a cross-sector steering group', out: 'Public evaluation, cost review, revised ward plan and a decision on expansion' }
  ];
  function buildGantt() {
    const g = $('#gantt');
    if (!g || g.dataset.built) return;
    g.dataset.built = 1;
    STAGES.forEach((st, i) => {
      const row = document.createElement('div');
      row.className = 'rowg';
      row.style.setProperty('--i', i);
      const span = st.s === st.e ? `Month ${st.s}` : `Months ${st.s}–${st.e}`;
      row.innerHTML = `<div class="nm">${i + 1}. ${st.n}<small>${span}</small></div>
        <div class="bar" style="grid-column:${st.s + 1} / ${st.e + 2};background:${st.c}">${st.e - st.s >= 1 ? span : 'M' + st.s}</div>`;
      row.addEventListener('click', () => pick(i));
      row.addEventListener('mouseenter', () => pick(i));
      g.appendChild(row);
    });
    function pick(i) {
      g.querySelectorAll('.rowg').forEach((r, j) => r.classList.toggle('sel', i === j));
      const st = STAGES[i];
      const box = $('#stageDetail');
      if (box.dataset.cur === String(i)) return;
      box.dataset.cur = i;
            box.innerHTML = `<div class="swapper"><h3 style="color:${st.c}">Stage ${i + 1} · ${st.n}</h3>
        <div class="kv"><b>When</b><span>${st.s === st.e ? 'Month ' + st.s : 'Months ' + st.s + '–' + st.e}</span></div>
        <div class="kv"><b>Lead</b><span>${st.lead}</span></div>
        <div class="kv"><b>Outputs</b><span>${st.out}</span></div></div>`;
    }
    pick(0);
  }

  /* ---------------------------------------------------
     INDICATOR GAUGES
     --------------------------------------------------- */
  function gauges(on) {
    document.querySelectorAll('#indicators .gauge').forEach((g, i) => {
      const val = g.querySelector('.val');
      val.style.stroke = g.dataset.color;
      const pct = +g.dataset.pct;
      if (!on) { val.style.transition = 'none'; val.style.strokeDashoffset = 289; return; }
      setTimeout(() => {
        val.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1)';
        val.style.strokeDashoffset = 289 * (1 - pct / 100);
      }, 700 + i * 120);
    });
  }

  /* ---------------------------------------------------
     LIGHTBOX
     --------------------------------------------------- */
  function buildLightbox() {
    const lb = $('#lightbox');
    document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
      lb.querySelector('img').src = b.dataset.zoom;
      lb.querySelector('p').textContent = b.dataset.caption || '';
      lb.classList.add('on');
    }));
    lb.addEventListener('click', () => lb.classList.remove('on'));
  }

  /* ---------------------------------------------------
     Hooks called by the deck
     --------------------------------------------------- */
  window.Interact = {
    init() {
      buildSdgMap(); buildVenn(); buildSys(); buildVuln(); buildFilter(); buildGantt(); buildLightbox();
    },
    enter(slide) {
      if (slide.querySelector('#sysmap')) animateSys(slide);
      if (slide.querySelector('#indicators')) gauges(true);
      const v = slide.querySelector('#vuln');
      if (v && v._show) { v.querySelectorAll('.meter i').forEach(i => { i.style.transition = 'none'; i.style.width = 0; }); void v.offsetWidth; v.querySelectorAll('.meter i').forEach(i => i.style.transition = ''); setTimeout(() => v._show(0), 900); }
    },
    leave(slide) {
      if (slide.querySelector('#indicators')) gauges(false);
    }
  };
})();
