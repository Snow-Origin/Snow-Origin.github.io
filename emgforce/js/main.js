import { apply, toggle, currentLang, t } from './i18n.js';

const DATA = 'static/data';
const $ = (id) => document.getElementById(id);
const FAMILY = getComputedStyle(document.documentElement).getPropertyValue('--family').trim() || 'Inter, sans-serif';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- layered performance: V4 → V3 → V2 → V1 ----------
// Radar axes are metric types shared by the levels; each level is one layer that fills only the axes it reports.
// Errors are flipped so outer is better: angle axes run 100° → 0°, the force axis 2 N → 0.
// score maps a raw value to the 0–1 radius; tick labels a ring radius in the axis's own unit (N and % only on the outer ring).
const RINGS = 5;
const lower = (max, unit, outerOnly) => ({
  score: (v) => Math.max(0, 1 - v / max),
  tick: (s) => `${+(max * (1 - s)).toFixed(1)}${!outerOnly || s === 1 ? unit : ''}`,
});
const AXES = [
  { key: 'f1', score: (v) => v, tick: (s) => s.toFixed(1) },
  { key: 'ap', score: (v) => v, tick: (s) => s.toFixed(1) },
  { key: 'force', ...lower(2, ' N', true) },
  { key: 'lt30', score: (v) => v, tick: (s) => `${Math.round(s * 100)}${s === 1 ? '%' : ''}` },
  { key: 'dir', ...lower(100, '°') },
  { key: 'azimuth', ...lower(100, '°') },
  { key: 'tilt', ...lower(100, '°') },
];
// metrics: [radar axis, results.json key, format]; the same list feeds the radar layer and the level's tiles.
const LEVELS = [
  { id: 'v4', color: '#7c3aed', metrics: [['f1', 'v3_f1', 'f3'], ['tilt', 'v4_tilt', 'deg'], ['azimuth', 'v4_azimuth', 'deg'], ['force', 'v4_normal_all', 'N3']] },
  { id: 'v3', color: '#2563eb', metrics: [['dir', 'v3_dir', 'deg'], ['lt30', 'v3_lt30', 'pct'], ['force', 'v3_all', 'N3']] },
  { id: 'v2', color: '#d97706', metrics: [['dir', 'v2_dir', 'deg'], ['lt30', 'v2_lt30', 'pct'], ['force', 'v2_all', 'N']] },
  { id: 'v1', color: '#059669', metrics: [['f1', 'finger_f1', 'f3'], ['ap', 'finger_ap', 'f3'], ['force', 'v1_all', 'N']] },
];
const STEP_MS = 1900, HOLD_MS = 2600, RESET_MS = 650, IDLE_MS = 15000;

let metrics = null, radar = null;
let step = -1, complete = false, playing = !REDUCED, inView = false, timer = 0, idle = 0;

function fmt(kind, v) {
  if (kind === 'f3') return v.toFixed(3);
  if (kind === 'deg') return `${v.toFixed(1)}°`;
  if (kind === 'N') return `${v.toFixed(2)} N`;
  if (kind === 'N3') return `${v.toFixed(3)} N`;
  return `${Math.round(v * 100)}%`;
}

const levelImage = (id) => `static/images/level-${id}.${currentLang()}.jpg`;
const preloadLevels = () => LEVELS.forEach((L) => { new Image().src = levelImage(L.id); });
const isActive = (li) => li === step && !complete;
const metricOn = (L, axis) => L.metrics.find(([a]) => a === axis);
const layerData = (L, li) => AXES.map((a) => { const m = metricOn(L, a.key); return m && li <= step ? a.score(metrics[m[1]]) : 0; });
const hex = (c, alpha) => `${c}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

// Unit normal of axis i pointing clockwise, and the distance that puts a w×h box just clear of the axis line.
function axisNormal(r, i) {
  const e = r.getPointPositionForValue(i, 1);
  return [-(e.y - r.yCenter) / r.drawingArea, (e.x - r.xCenter) / r.drawingArea];
}
const clearance = ([nx, ny], w, h, gap) => gap + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2;

// Every ring is labelled on every axis, on the clockwise side of the axis line (layer edges run along the axes);
// the centre is each axis's worst end. Drawn over the layers, under the value pills.
const axisTicks = {
  id: 'axisTicks',
  afterDatasetsDraw(chart) {
    const { ctx } = chart, r = chart.scales.r, H = r.drawingArea < 140 ? 9 : 10;
    ctx.save();
    ctx.font = `600 ${H}px ${FAMILY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'; ctx.fillStyle = '#64748b';
    AXES.forEach((a, i) => {
      const n = axisNormal(r, i);
      for (let k = 1; k <= RINGS; k++) {
        const text = a.tick(k / RINGS), p = r.getPointPositionForValue(i, k / RINGS);
        const off = clearance(n, ctx.measureText(text).width, H, 4), x = p.x + n[0] * off, y = p.y + n[1] * off;
        ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
      }
    });
    ctx.restore();
  },
};

// Value pills for the active level only, beside each of its vertices on the side away from the ticks.
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart) {
    if (step < 0 || complete) return;
    const { ctx } = chart, r = chart.scales.r, L = LEVELS[step];
    ctx.save();
    ctx.font = `700 12px ${FAMILY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    chart.getDatasetMeta(step).data.forEach((p, i) => {
      const m = metricOn(L, AXES[i].key);
      if (!m) return;
      const text = fmt(m[2], metrics[m[1]]), w = ctx.measureText(text).width + 12, n = axisNormal(r, i);
      const off = clearance(n, w, 18, 8), x = p.x - n[0] * off, y = p.y - n[1] * off;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
      ctx.fillStyle = L.color; ctx.fillText(text, x, y);
    });
    ctx.restore();
  },
};

function datasets() {
  return LEVELS.map((L, li) => ({
    data: layerData(L, li), fill: true,
    borderColor: L.color,
    borderWidth: isActive(li) ? 3 : 1.6,
    backgroundColor: hex(L.color, isActive(li) ? 0.2 : 0.07),
    pointBackgroundColor: L.color, pointBorderColor: '#fff', pointBorderWidth: 2,
    pointRadius: AXES.map((a) => (metricOn(L, a.key) && li <= step ? (isActive(li) ? 5.5 : 3.5) : 0)),
    pointHoverRadius: 0,
    order: isActive(li) ? 0 : 1,
  }));
}

function buildRadar() {
  if (radar) radar.destroy();
  radar = new Chart($('radar'), {
    type: 'radar',
    data: { labels: AXES.map((a) => t(`axis.${a.key}`).split('\n')), datasets: datasets() },
    options: {
      responsive: true, maintainAspectRatio: true, aspectRatio: 1,
      animation: { duration: REDUCED ? 0 : 900, easing: 'easeOutCubic' },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { r: {
        min: 0, max: 1, ticks: { display: false, stepSize: 1 / RINGS },
        grid: { color: '#e2e8f0' }, angleLines: { color: '#e2e8f0' },
        pointLabels: {
          padding: 12,
          font: (c) => ({ family: FAMILY, size: 13, weight: step >= 0 && !complete && metricOn(LEVELS[step], AXES[c.index].key) ? '700' : '500' }),
          color: (c) => {
            const a = AXES[c.index].key;
            if (step >= 0 && !complete && metricOn(LEVELS[step], a)) return LEVELS[step].color;
            return LEVELS.some((L, li) => li <= step && metricOn(L, a)) ? '#334155' : '#cbd5e1';
          },
        },
      } },
    },
    plugins: [axisTicks, valueLabels],
  });
}

function updateRadar() {
  datasets().forEach((d, i) => Object.assign(radar.data.datasets[i], d));
  radar.update();
}

function renderLegend() {
  $('radar-legend').innerHTML = LEVELS.map((L, i) => `<button type="button" data-i="${i}" style="--c:${L.color}"><i></i>${L.id.toUpperCase()} ${t(`level.${L.id}.name`)}</button>`).join('');
  $('radar-legend').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.i))));
}

// Vertical accordion: every level's interpretation is rendered once; only the open one is expanded.
function renderList() {
  const m = metrics;
  $('layer-list').innerHTML = LEVELS.map((L, i) => `<div class="layer-item" style="--c:${L.color}">
      <button type="button" class="layer-head" role="tab" data-i="${i}" aria-controls="layer-body-${i}">
        <span class="tag">${L.id.toUpperCase()}</span>
        <span class="layer-name"><b>${t(`level.${L.id}.name`)}</b><small>${t(`level.${L.id}.sub`)}</small></span>
        <span class="bar"><i></i></span>
      </button>
      <div class="layer-body" id="layer-body-${i}" role="tabpanel"><div class="layer-clip"><div class="layer-content">
        <div class="spec">${t(`level.${L.id}.spec`).split('|').map((s) => `<span>${s}</span>`).join('')}</div>
        <p class="layer-line">${t(`level.${L.id}.line`)}</p>
        <div class="layer-img"><img src="${levelImage(L.id)}" alt="${L.id.toUpperCase()} · ${t(`level.${L.id}.name`)}"></div>
        <div class="tiles" style="--n:${L.metrics.length}">${L.metrics.map(([, k, f]) => `<div class="tile"><b data-v="${m[k]}" data-f="${f}">${fmt(f, m[k])}</b><span>${t(`tile.${k}`, { b: m.v2_dir_baseline.toFixed(1) })}</span></div>`).join('')}</div>
      </div></div></div>
    </div>`).join('');
  $('layer-list').querySelectorAll('.layer-head').forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.i))));
}

// barMs > 0 runs the active level's progress bar over that duration; otherwise bars are static.
// While the radar resets (step -1) V4 is already open, so the panel height never jumps.
function paintList(barMs) {
  const open = Math.max(step, 0);
  $('layer-list').querySelectorAll('.layer-item').forEach((el, i) => {
    el.classList.toggle('open', i === open);
    el.classList.toggle('done', complete || i < step);
    el.classList.toggle('active', isActive(i));
    el.querySelector('.layer-head').setAttribute('aria-selected', String(i === open));
    const bar = el.querySelector('.bar i');
    bar.style.transition = 'none';
    if (isActive(i) && barMs) {
      bar.style.width = '0%'; void bar.offsetWidth;
      bar.style.transition = `width ${barMs}ms linear`; bar.style.width = '100%';
    } else bar.style.width = i <= step ? '100%' : '0%';
  });
  $('radar-legend').querySelectorAll('button').forEach((b, i) => {
    b.classList.toggle('on', complete || i <= step);
    b.classList.toggle('active', isActive(i));
  });
}

function countUp(items) {
  const t0 = performance.now(), dur = 700;
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
    items.forEach((b) => { b.textContent = fmt(b.dataset.f, Number(b.dataset.v) * e); });
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function show(i, barMs) {
  step = i; complete = false;
  updateRadar(); paintList(barMs);
  if (!REDUCED) countUp($('layer-list').children[i].querySelectorAll('.tile b'));
}

// Autoplay: each level dwells STEP_MS, all layers hold HOLD_MS, then they collapse and the loop restarts.
function advance() {
  clearTimeout(timer);
  if (!playing || !inView) return;
  if (step < 0) { show(0, STEP_MS); timer = setTimeout(advance, STEP_MS); return; }
  if (complete) {
    step = -1; complete = false;
    updateRadar(); paintList(0);
    timer = setTimeout(advance, RESET_MS); return;
  }
  if (step < LEVELS.length - 1) { show(step + 1, STEP_MS); timer = setTimeout(advance, STEP_MS); return; }
  complete = true; updateRadar(); paintList(0);
  timer = setTimeout(advance, HOLD_MS);
}

function resume() {
  clearTimeout(timer);
  if (!playing || !inView) return;
  if (step < 0 || complete) { advance(); return; }
  paintList(STEP_MS); timer = setTimeout(advance, STEP_MS);
}

// A picked level shows all layers up to it, with it highlighted.
function pick(i) {
  playing = false; clearTimeout(timer); clearTimeout(idle);
  show(i, 0);
  if (!REDUCED) idle = setTimeout(() => { playing = true; resume(); }, IDLE_MS);
}

// ---------- demo gallery (bare-hand clips) ----------
let demos = [], current = null;

function videoSrc(item) { return `static/videos/${item.id}.${item.videoLang || currentLang()}.mp4`; }

function renderStrip() {
  const lang = currentLang();
  $('case-strip').innerHTML = demos.map((d) => `<button type="button" class="case${current && d.id === current.id ? ' active' : ''}" data-id="${d.id}">
      <img src="static/images/${d.id}.jpg" alt="" loading="lazy" draggable="false"><span><b>${d.task[lang]}</b>${t('demo.subject')} ${d.subject}</span></button>`).join('');
  $('case-strip').querySelectorAll('.case').forEach((b) => b.addEventListener('click', () => {
    if (!dragged) select(demos.find((d) => d.id === b.dataset.id));
  }));
}

function select(item) {
  current = item;
  const video = $('demo-video');
  video.src = videoSrc(item);
  video.play().catch(() => {});
  $('demo-caption').textContent = `${t('demo.subject')} ${item.subject} · ${item.task[currentLang()]}`;
  renderStrip();
}

// Mouse drag scrolls the strip sideways (touch already scrolls natively); a drag does not count as a click.
let dragFrom = null, dragged = false;
const strip = $('case-strip');
strip.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  dragFrom = { x: e.clientX, left: strip.scrollLeft }; dragged = false;
});
window.addEventListener('pointermove', (e) => {
  if (!dragFrom) return;
  const dx = e.clientX - dragFrom.x;
  if (Math.abs(dx) > 5) { dragged = true; strip.classList.add('dragging'); }
  if (dragged) strip.scrollLeft = dragFrom.left - dx;
});
window.addEventListener('pointerup', () => {
  if (!dragFrom) return;
  dragFrom = null; strip.classList.remove('dragging');
  setTimeout(() => { dragged = false; }, 0);  // let the click that ends a drag see dragged = true first
});

// ---------- boot ----------
function setHero() {
  const v = $('hero-video');
  v.src = 'static/videos/hero.zh.mp4';
  v.play().catch(() => {});
}

function rerender() {
  apply(); setHero(); preloadLevels();
  if (metrics) { buildRadar(); renderLegend(); renderList(); paintList(0); resume(); }
  if (current) select(current);
}

$('lang').addEventListener('click', () => { toggle(); rerender(); });

const revealer = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('visible'); revealer.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));

apply(); setHero(); preloadLevels();
Promise.all([fetch(`${DATA}/results.json`).then((r) => r.json()), fetch(`${DATA}/demos.json`).then((r) => r.json())])
  .then(([res, dem]) => {
    metrics = res.metrics;
    buildRadar(); renderLegend(); renderList(); paintList(0);
    if (REDUCED) { step = LEVELS.length - 1; complete = true; updateRadar(); paintList(0); }
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) resume(); else clearTimeout(timer);
    }, { threshold: 0.3 }).observe($('layer-panel'));
    demos = dem.clips; select(demos[0]);
  })
  .catch((err) => console.error('EmgForce-4D page failed to load data:', err));
