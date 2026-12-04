// Геометрия форм тела мормышки.
// Профиль: точки [t, r], где t — доля длины от «узкого» конца (у крючка) к толстому,
// r — доля максимального радиуса. len — длина тела в толщинах, bend — изгиб тела (радианы).
export const SHAPE_GEOMETRY = {
  kaplya: {
    len: 2.3,
    bend: 0,
    prof: [[0, .30], [.12, .42], [.35, .68], [.6, .93], [.76, 1], [.87, .93], [.94, .76], [.98, .5], [.995, .26], [1, 0]],
  },
  uralka: {
    len: 3.3,
    bend: 0.85,
    prof: [[0, .32], [.15, .47], [.42, .74], [.7, .95], [.82, 1], [.9, .93], [.95, .77], [.985, .5], [.997, .25], [1, 0]],
  },
  muravey: {
    len: 3.0,
    bend: 0.22,
    prof: [[0, .32], [.07, .5], [.17, .7], [.26, .66], [.34, .48], [.42, .5], [.56, .86], [.72, 1], [.85, .95], [.93, .76], [.98, .48], [.996, .24], [1, 0]],
  },
  gvozdik: {
    len: 3.6,
    bend: 0,
    prof: [[0, .38], [.07, .6], [.16, .84], [.28, .96], [.5, 1], [.86, 1], [.93, .9], [.975, .64], [.995, .3], [1, 0]],
  },
};

// Плавная интерполяция профиля (Catmull-Rom по r)
export function sampleProfile(shapeId, n = 64) {
  const g = SHAPE_GEOMETRY[shapeId] || SHAPE_GEOMETRY.kaplya;
  const p = g.prof;
  const out = [];
  for (let i = 0; i <= n; i++) {
    // равномерно по t, но гуще у скруглённого конца
    const u = i / n;
    const t = 1 - Math.pow(1 - u, 1.6);
    out.push([t, interp(p, t)]);
  }
  return out;
}

function interp(p, t) {
  let i = 0;
  while (i < p.length - 2 && p[i + 1][0] < t) i++;
  const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
  const span = p2[0] - p1[0] || 1;
  const s = Math.min(1, Math.max(0, (t - p1[0]) / span));
  const s2 = s * s, s3 = s2 * s;
  const r = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * s + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3);
  return Math.max(0, r);
}

// Изгиб точки (x вдоль оси, y поперёк) по дуге: тело «провисает» к толстому концу
export function bendPoint(x, y, L, bend) {
  if (!bend) return [x, y, 0];
  const R = L / bend;
  const th = x / R;
  return [(R + y) * Math.sin(th), -R + (R + y) * Math.cos(th), th];
}

// SVG-силуэт формы для иконок (вид сбоку), viewBox 0 0 100 40
export function shapeSilhouette(shapeId) {
  const g = SHAPE_GEOMETRY[shapeId] || SHAPE_GEOMETRY.kaplya;
  const prof = sampleProfile(shapeId, 40);
  const L = g.len;
  const top = [], bot = [];
  for (const [t, r] of prof) {
    const x = t * L;
    top.push(bendPoint(x, r * 0.5, L, g.bend));
    bot.push(bendPoint(x, -r * 0.5, L, g.bend));
  }
  const pts = [...top, ...bot.reverse()];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sc = Math.min(64 / (maxX - minX), 30 / (maxY - minY));
  const ox = 30 + (64 - (maxX - minX) * sc) / 2, oy = 20;
  const cy = (minY + maxY) / 2;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(ox + (p[0] - minX) * sc).toFixed(1)} ${(oy - (p[1] - cy) * sc).toFixed(1)}`).join(' ') + 'Z';
  const sx = ox, sy = oy - (top[0][1] - cy) * sc + 2;
  return `<svg viewBox="0 0 100 40" aria-hidden="true"><path d="M${sx} ${sy} L${sx - 9} ${sy} " stroke="currentColor" stroke-width="1.2" fill="none" opacity=".55"/><path d="M${sx - 9} ${sy} C${sx - 18} ${sy} ${sx - 22} ${sy + 9} ${sx - 16} ${sy + 13} C${sx - 12} ${sy + 15} ${sx - 8} ${sy + 12} ${sx - 7} ${sy + 9}" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".55"/><circle cx="${sx - 12}" cy="${sy - .5}" r="4.2" fill="var(--accent)"/><path d="${d}" fill="currentColor"/></svg>`;
}
