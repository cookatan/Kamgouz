/* ============================================================================
 * Kamgouz — Observable @d3/gallery Kalitesinde SVG Görselleştirme Motoru (v4.0)
 * ----------------------------------------------------------------------------
 * - 60+ grafik türü için özgün, Catmull-Rom Bezier eğrili, katmanlı Observable
 *   düzeyinde SVG çizimleri (Sankey, Chord, Sunburst, Ridgeline, SPLOM,
 *   Dünya Haritası / 3B Küre, Hexbin, Kontur, Keman, Voronoi, Fillotaksi vb.).
 * - Tüm 174 grafik için canlı hover ipucu + çapraz kılavuz, 23 Animasyon grafiği
 *   için 60fps requestAnimationFrame, 9 Etkileşim grafiği için fırça/zoom/döndürme.
 * - resolveSvgVariables(): İndirilen SVG'lerdeki CSS değişkenlerini gerçek renklere çözer.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.d3GalleryRenderers = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PAL = [
    'var(--d3-c1, #4A8B8C)',
    'var(--d3-c2, #B88A44)',
    'var(--d3-c3, #6DA8A9)',
    'var(--d3-c4, #C99B52)',
    'var(--d3-c5, #8B929B)',
    'var(--d3-c6, #396E6F)',
    'var(--d3-c7, #D4AC6E)'
  ];

  let activeCleanup = null;

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedStr) {
    let s = hashStr(seedStr || 'kamgouz') || 1234567;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      return ((s >>> 0) % 10000) / 10000;
    };
  }

  function catmullRomPath(pts, closed) {
    if (!pts || pts.length < 2) return '';
    if (pts.length === 2) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
    const p = closed ? [pts[pts.length - 1]].concat(pts, [pts[0], pts[1]]) : [pts[0]].concat(pts, [pts[pts.length - 1]]);
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    const end = closed ? p.length - 2 : p.length - 2;
    for (let i = 1; i < end; i++) {
      const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  function frameSVG(w, h, inner, isFull, title) {
    return `<svg class="d3-svg" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title || 'D3 Grafik')}">
      <rect width="${w}" height="${h}" rx="12" fill="var(--d3-bg, #13161A)"/>
      <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="11.5" fill="none" stroke="var(--d3-border, #232830)"/>
      ${inner}
      ${isFull && title ? `<text x="28" y="34" fill="var(--d3-ink, #F2F2EE)" font-size="14" font-weight="600" font-family="ui-sans-serif,system-ui,sans-serif" letter-spacing="0.01em">${esc(title)}</text>` : ''}
    </svg>`;
  }

  function gridAxes(pad, w, h, isFull, xLabels, yLabels) {
    let g = '';
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (ph * i) / 4;
      g += `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="var(--d3-grid, #1B2028)" stroke-width="1"/>`;
      if (isFull && yLabels && yLabels[i] !== undefined) {
        g += `<text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="11" font-family="ui-monospace,monospace">${esc(yLabels[i])}</text>`;
      }
    }
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="var(--d3-axis, #3A424F)"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="var(--d3-axis, #3A424F)"/>`;
    if (isFull && xLabels && xLabels.length) {
      xLabels.forEach((lbl, idx) => {
        const x = pad.l + (pw * (idx + 0.5)) / xLabels.length;
        g += `<text x="${x}" y="${h - pad.b + 20}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="11" font-family="ui-monospace,monospace">${esc(lbl)}</text>`;
      });
    }
    return g;
  }

  function resolveSvgVariables(svgString) {
    if (!svgString) return '';
    let cs = null;
    if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
      cs = getComputedStyle(document.documentElement);
    }
    let out = String(svgString).replace(/var\((--[a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\)/g, (_, varName, fallback) => {
      const val = cs ? cs.getPropertyValue(varName).trim() : '';
      return val || (fallback ? fallback.trim() : '#4A8B8C');
    });
    if (!/xmlns=/.test(out)) {
      out = out.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    }
    return out;
  }

  function renderChart(item, isFull) {
    const w = isFull ? 928 : 320;
    const h = isFull ? 540 : 200;
    const pad = isFull ? { l: 64, r: 38, t: 58, b: 52 } : { l: 20, r: 14, t: 16, b: 18 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const rng = makeRng(item.id);
    const k = item.kind || 'bar';
    const ttl = item.title || '';
    const animCls = (!isFull && item.isAnimated) ? ' d3-thumb-anim' : '';
    let g = '';

    // 1. BARS, WATERFALL, MARIMEKKO, CALENDAR
    if (k === 'diverging-bar' && /waterfall/i.test(ttl)) {
      const n = isFull ? 9 : 7;
      g += gridAxes(pad, w, h, isFull, Array.from({ length: n }, (_, i) => `A${i + 1}`), ['100', '75', '50', '25', '0']);
      const bw = pw / n;
      let cum = 0.25;
      for (let i = 0; i < n; i++) {
        const delta = i === 0 ? 0.25 : i === n - 1 ? -cum : (rng() - 0.42) * 0.26;
        const next = i === n - 1 ? 0 : Math.max(0.08, Math.min(0.92, cum + delta));
        const lo = i === 0 || i === n - 1 ? 0 : Math.min(cum, next);
        const hi = i === 0 ? cum : i === n - 1 ? cum : Math.max(cum, next);
        const yTop = pad.t + ph * (1 - hi);
        const bh = Math.max(4, ph * (hi - lo));
        const col = i === 0 || i === n - 1 ? PAL[4] : (delta >= 0 ? PAL[0] : PAL[1]);
        g += `<rect class="d3-mark" data-label="Adım ${i + 1}" data-val="${(delta * 100).toFixed(1)}" x="${pad.l + i * bw + bw * 0.16}" y="${yTop.toFixed(1)}" width="${(bw * 0.68).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${col}"/>`;
        if (i < n - 1) {
          const cy = pad.t + ph * (1 - (i === 0 ? cum : next));
          g += `<line x1="${(pad.l + i * bw + bw * 0.84).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(pad.l + (i + 1) * bw + bw * 0.16).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="var(--d3-muted, #8B929B)" stroke-dasharray="3,2"/>`;
        }
        cum = i === 0 ? cum : next;
      }
    } else if (k === 'marimekko') {
      const cols = [0.28, 0.24, 0.26, 0.22];
      let cx = pad.l;
      cols.forEach((cw, ci) => {
        const wPx = pw * cw - 3;
        const s1 = 0.25 + rng() * 0.35;
        const s2 = 0.2 + rng() * 0.3;
        const s3 = Math.max(0.1, 1 - s1 - s2);
        const h1 = ph * s1, h2 = ph * s2, h3 = ph * s3;
        g += `<rect class="d3-mark" data-label="Seg ${ci + 1} · A" data-val="${Math.round(s1 * 100)}%" x="${cx.toFixed(1)}" y="${(pad.t + ph - h1).toFixed(1)}" width="${wPx.toFixed(1)}" height="${(h1 - 2).toFixed(1)}" rx="3" fill="${PAL[0]}"/>`;
        g += `<rect class="d3-mark" data-label="Seg ${ci + 1} · B" data-val="${Math.round(s2 * 100)}%" x="${cx.toFixed(1)}" y="${(pad.t + ph - h1 - h2).toFixed(1)}" width="${wPx.toFixed(1)}" height="${(h2 - 2).toFixed(1)}" rx="3" fill="${PAL[1]}"/>`;
        g += `<rect class="d3-mark" data-label="Seg ${ci + 1} · C" data-val="${Math.round(s3 * 100)}%" x="${cx.toFixed(1)}" y="${pad.t.toFixed(1)}" width="${wPx.toFixed(1)}" height="${Math.max(4, h3 - 2).toFixed(1)}" rx="3" fill="${PAL[2]}"/>`;
        cx += pw * cw;
      });
    } else if (k === 'calendar') {
      const weeks = isFull ? 26 : 16;
      const days = 7;
      const cs = Math.min(pw / weeks, ph / days) - 2;
      const ox = pad.l + (pw - weeks * (cs + 2)) / 2;
      const oy = pad.t + (ph - days * (cs + 2)) / 2;
      for (let wk = 0; wk < weeks; wk++) {
        for (let dy = 0; dy < days; dy++) {
          const v = rng();
          const col = v > 0.78 ? PAL[1] : v > 0.45 ? PAL[0] : PAL[2];
          g += `<rect class="d3-mark" data-label="Hafta ${wk + 1} · Gün ${dy + 1}" data-val="${Math.round(v * 100)}" x="${(ox + wk * (cs + 2)).toFixed(1)}" y="${(oy + dy * (cs + 2)).toFixed(1)}" width="${cs.toFixed(1)}" height="${cs.toFixed(1)}" rx="2.5" fill="${col}" fill-opacity="${(0.18 + v * 0.8).toFixed(2)}"/>`;
        }
      }
    } else if (k === 'bar' || k === 'grouped-bar' || k === 'stacked-bar') {
      const n = isFull ? 10 : 7;
      const cats = Array.from({ length: n }, (_, i) => `K${i + 1}`);
      g += gridAxes(pad, w, h, isFull, cats, ['100', '75', '50', '25', '0']);
      const bw = pw / n;
      for (let i = 0; i < n; i++) {
        if (k === 'grouped-bar') {
          const v1 = 0.25 + rng() * 0.7;
          const v2 = 0.2 + rng() * 0.65;
          const h1 = ph * v1, h2 = ph * v2;
          g += `<rect class="d3-mark d3-bar-g1${animCls}" data-idx="${i}" data-label="K${i + 1} · Seri A" data-val="${Math.round(v1 * 100)}" x="${pad.l + i * bw + bw * 0.14}" y="${pad.t + ph - h1}" width="${bw * 0.34}" height="${h1}" rx="3.5" fill="${PAL[0]}"/>`;
          g += `<rect class="d3-mark d3-bar-g2${animCls}" data-idx="${i}" data-label="K${i + 1} · Seri B" data-val="${Math.round(v2 * 100)}" x="${pad.l + i * bw + bw * 0.52}" y="${pad.t + ph - h2}" width="${bw * 0.34}" height="${h2}" rx="3.5" fill="${PAL[1]}"/>`;
        } else if (k === 'stacked-bar') {
          const s1 = 0.2 + rng() * 0.28, s2 = 0.16 + rng() * 0.28, s3 = 0.12 + rng() * 0.22;
          const wCol = bw * 0.68, x0 = pad.l + i * bw + (bw - wCol) / 2;
          const h1 = ph * s1, h2 = ph * s2, h3 = ph * s3;
          g += `<rect class="d3-mark${animCls}" data-label="K${i + 1} · Alt 1" data-val="${Math.round(s1 * 100)}%" x="${x0}" y="${pad.t + ph - h1}" width="${wCol}" height="${h1}" rx="3" fill="${PAL[0]}"/>`;
          g += `<rect class="d3-mark${animCls}" data-label="K${i + 1} · Alt 2" data-val="${Math.round(s2 * 100)}%" x="${x0}" y="${pad.t + ph - h1 - h2}" width="${wCol}" height="${h2}" rx="3" fill="${PAL[1]}"/>`;
          g += `<rect class="d3-mark${animCls}" data-label="K${i + 1} · Alt 3" data-val="${Math.round(s3 * 100)}%" x="${x0}" y="${pad.t + ph - h1 - h2 - h3}" width="${wCol}" height="${h3}" rx="3" fill="${PAL[2]}"/>`;
        } else {
          const v = 0.2 + rng() * 0.75;
          const bh = ph * v;
          g += `<rect class="d3-mark${animCls}" data-label="K${i + 1}" data-val="${Math.round(v * 100)}" x="${pad.l + i * bw + bw * 0.18}" y="${pad.t + ph - bh}" width="${bw * 0.64}" height="${bh}" rx="3.5" fill="${PAL[0]}" fill-opacity="0.92"/>`;
        }
      }
    } else if (k === 'barh' || k === 'diverging-bar') {
      const n = isFull ? 10 : 7;
      g += gridAxes(pad, w, h, isFull, null, null);
      const rh = ph / n;
      const midX = pad.l + pw * (k === 'diverging-bar' ? 0.5 : 0);
      if (k === 'diverging-bar') {
        g += `<line x1="${midX}" y1="${pad.t}" x2="${midX}" y2="${h - pad.b}" stroke="var(--d3-axis, #3A424F)" stroke-width="1.5"/>`;
      }
      for (let i = 0; i < n; i++) {
        const y = pad.t + i * rh + rh * 0.18;
        if (k === 'diverging-bar') {
          const raw = (rng() - 0.45) * 90;
          const bw = (raw / 100) * pw * 0.85;
          const x = bw >= 0 ? midX : midX + bw;
          g += `<rect class="d3-mark${animCls}" data-label="Birim ${i + 1}" data-val="${raw.toFixed(1)}" x="${x}" y="${y}" width="${Math.abs(bw)}" height="${rh * 0.64}" rx="3.5" fill="${bw >= 0 ? PAL[0] : PAL[1]}"/>`;
        } else {
          const frac = 0.22 + rng() * 0.72;
          const bw = pw * frac;
          g += `<g class="d3-race-row" data-idx="${i}" data-base="${frac.toFixed(4)}">`;
          g += `<rect class="d3-mark d3-race-bar${animCls}" data-label="Sıra ${i + 1}" data-val="${Math.round(frac * 100)}" x="${pad.l + 2}" y="${y}" width="${bw}" height="${rh * 0.64}" rx="3.5" fill="${PAL[i % 3]}"/>`;
          if (isFull) {
            g += `<text class="d3-race-lbl" x="${pad.l + bw + 8}" y="${y + rh * 0.44}" fill="var(--d3-ink, #F2F2EE)" font-size="11" font-family="ui-monospace,monospace">G${i + 1} (${Math.round(frac * 100)})</text>`;
          }
          g += `</g>`;
        }
      }

    // 2. LINES, PARALLEL COORDINATES, SLOPE, BUMP, SPARKLINES, CANDLESTICK, BOLLINGER
    } else if (k === 'multi-line' && /parallel/i.test(ttl)) {
      const dims = isFull ? 5 : 4;
      for (let d = 0; d < dims; d++) {
        const ax = pad.l + (pw * d) / (dims - 1);
        g += `<line x1="${ax}" y1="${pad.t}" x2="${ax}" y2="${pad.t + ph}" stroke="var(--d3-axis, #3A424F)" stroke-width="1.6"/>`;
        if (isFull) g += `<text x="${ax}" y="${pad.t + ph + 18}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="11">Boyut ${d + 1}</text>`;
      }
      const rows = isFull ? 22 : 12;
      for (let r = 0; r < rows; r++) {
        const grp = r % 3;
        const pts = [];
        for (let d = 0; d < dims; d++) {
          const val = 0.15 + grp * 0.22 + (rng() - 0.5) * 0.35;
          pts.push({ x: pad.l + (pw * d) / (dims - 1), y: pad.t + ph * (1 - Math.max(0.06, Math.min(0.94, val))) });
        }
        g += `<path class="d3-mark d3-series-line" data-label="Gözlem #${r + 1}" data-val="Grup ${grp + 1}" d="${catmullRomPath(pts)}" fill="none" stroke="${PAL[grp]}" stroke-opacity="0.55" stroke-width="${isFull ? 1.8 : 1.2}"/>`;
      }
    } else if (k === 'sparkline') {
      const rows = isFull ? 5 : 4;
      const rh = ph / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = pad.t + r * rh + rh * 0.16;
        const sh = rh * 0.68;
        const pts = [];
        let val = 0.4 + 0.2 * rng();
        for (let i = 0; i < 20; i++) {
          val = Math.max(0.1, Math.min(0.9, val + (rng() - 0.48) * 0.28));
          pts.push({ x: pad.l + (pw * i) / 19, y: y0 + sh * (1 - val) });
        }
        g += `<line x1="${pad.l}" y1="${y0 + sh}" x2="${pad.l + pw}" y2="${y0 + sh}" stroke="var(--d3-grid, #1B2028)"/>`;
        g += `<path class="d3-anim-line" d="${catmullRomPath(pts)}" fill="none" stroke="${PAL[r % 3]}" stroke-width="2"/>`;
        const last = pts[pts.length - 1];
        g += `<circle class="d3-mark" data-label="Seri ${r + 1}" data-val="${Math.round(val * 100)}" cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.5" fill="${PAL[1]}"/>`;
      }
    } else if (k === 'bump') {
      g += gridAxes(pad, w, h, isFull, ['2020', '2021', '2022', '2023', '2024'], ['1.', '2.', '3.', '4.', '5.']);
      const cols = 5, series = 5;
      const orders = [[0,1,2,3,4], [1,0,3,2,4], [1,2,0,4,3], [2,0,1,3,4], [0,2,1,4,3]];
      for (let s = 0; s < series; s++) {
        const pts = [];
        for (let c = 0; c < cols; c++) {
          const rank = orders[c][s];
          pts.push({ x: pad.l + (pw * c) / (cols - 1), y: pad.t + ph * (0.12 + rank * 0.19) });
        }
        g += `<path class="d3-anim-line d3-series-line" d="${catmullRomPath(pts)}" fill="none" stroke="${PAL[s % PAL.length]}" stroke-width="${isFull ? 3 : 2}"/>`;
        pts.forEach((pt, ci) => {
          g += `<circle class="d3-mark" data-label="Grup ${s + 1} · T${ci + 1}" data-val="Sıra #${orders[ci][s] + 1}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isFull ? 5 : 2.8}" fill="${PAL[s % PAL.length]}" stroke="var(--d3-bg, #13161A)" stroke-width="1.2"/>`;
        });
      }
    } else if (k === 'line' || k === 'multi-line' || k === 'slope' || k === 'candlestick' || k === 'bollinger') {
      g += gridAxes(pad, w, h, isFull, isFull ? ['T1', 'T2', 'T3', 'T4', 'T5'] : null, ['100', '75', '50', '25', '0']);
      const series = k === 'multi-line' || k === 'slope' ? 3 : 1;
      const ptsCount = k === 'slope' ? 2 : (isFull ? 28 : 16);
      if (k === 'bollinger') {
        const upper = [], lower = [], mid = [];
        for (let i = 0; i < ptsCount; i++) {
          const x = pad.l + (pw * i) / (ptsCount - 1);
          const yBase = pad.t + ph * (0.5 + 0.22 * Math.sin(i * 0.45 + rng() * 0.4));
          const band = ph * (0.12 + 0.06 * rng());
          mid.push({ x, y: yBase });
          upper.push(`${x.toFixed(1)},${(yBase - band).toFixed(1)}`);
          lower.unshift(`${x.toFixed(1)},${(yBase + band).toFixed(1)}`);
        }
        g += `<polygon points="${upper.concat(lower).join(' ')}" fill="${PAL[0]}" fill-opacity="0.18"/>`;
        g += `<path class="d3-anim-line" d="${catmullRomPath(mid)}" fill="none" stroke="${PAL[0]}" stroke-width="2.4"/>`;
      } else if (k === 'candlestick') {
        const n = isFull ? 22 : 12;
        const step = pw / n;
        for (let i = 0; i < n; i++) {
          const cx = pad.l + (i + 0.5) * step;
          const o = 0.25 + rng() * 0.5;
          const c = o + (rng() - 0.48) * 0.25;
          const hi = Math.max(o, c) + rng() * 0.12;
          const lo = Math.min(o, c) - rng() * 0.12;
          const sy = v => pad.t + ph * (1 - Math.max(0.05, Math.min(0.95, v)));
          const up = c >= o;
          g += `<line x1="${cx}" y1="${sy(hi)}" x2="${cx}" y2="${sy(lo)}" stroke="${up ? PAL[0] : PAL[1]}" stroke-width="1.5"/>`;
          g += `<rect class="d3-mark" data-label="Gün ${i + 1}" data-val="${(c * 100).toFixed(1)}" x="${cx - step * 0.28}" y="${sy(Math.max(o, c))}" width="${step * 0.56}" height="${Math.max(3, Math.abs(sy(o) - sy(c)))}" rx="2" fill="${up ? PAL[0] : PAL[1]}"/>`;
        }
      } else {
        for (let s = 0; s < series; s++) {
          const pts = [];
          let val = 0.3 + 0.4 * rng();
          for (let i = 0; i < ptsCount; i++) {
            val = Math.max(0.1, Math.min(0.9, val + (rng() - 0.48) * 0.24));
            pts.push({ x: pad.l + (pw * i) / (ptsCount - 1), y: pad.t + ph * (1 - val), val });
          }
          const isMissing = /missing/i.test(ttl) && s === 0 && pts.length > 10;
          if (isMissing) {
            const pA = pts.slice(0, Math.floor(pts.length * 0.42));
            const pB = pts.slice(Math.floor(pts.length * 0.62));
            g += `<line x1="${pA[pA.length - 1].x.toFixed(1)}" y1="${pA[pA.length - 1].y.toFixed(1)}" x2="${pB[0].x.toFixed(1)}" y2="${pB[0].y.toFixed(1)}" stroke="var(--d3-muted, #8B929B)" stroke-dasharray="4,4" stroke-width="1.5"/>`;
            g += `<path class="d3-anim-line d3-series-line" d="${catmullRomPath(pA)}" fill="none" stroke="${PAL[0]}" stroke-width="${isFull ? 2.6 : 2}"/>`;
            g += `<path class="d3-anim-line d3-series-line" d="${catmullRomPath(pB)}" fill="none" stroke="${PAL[0]}" stroke-width="${isFull ? 2.6 : 2}"/>`;
          } else {
            g += `<path class="d3-anim-line d3-series-line${animCls}" data-series="${s}" d="${catmullRomPath(pts)}" fill="none" stroke="${PAL[s % PAL.length]}" stroke-width="${isFull ? 2.6 : 2}" stroke-linecap="round"/>`;
          }
          pts.filter((_, idx) => k === 'slope' || idx % 3 === 0).forEach((pt, idx) => {
            g += `<circle class="d3-mark" data-label="Seri ${s + 1} · T${idx + 1}" data-val="${(pt.val * 100).toFixed(1)}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isFull ? 4 : 2.3}" fill="${PAL[s % PAL.length]}"/>`;
          });
        }
      }

    // 3. AREAS, STREAMGRAPH, RIDGELINE, HORIZON, BAND
    } else if (k === 'ridgeline') {
      const bands = isFull ? 7 : 5;
      const ptsCount = isFull ? 32 : 20;
      for (let l = 0; l < bands; l++) {
        const yBase = pad.t + ph * (0.2 + (l / bands) * 0.78);
        const mu = 0.28 + ((l * 0.13) % 0.48);
        const pts = [];
        for (let i = 0; i < ptsCount; i++) {
          const rx = i / (ptsCount - 1);
          const d = Math.exp(-Math.pow((rx - mu) / 0.14, 2)) + 0.35 * Math.exp(-Math.pow((rx - (1 - mu)) / 0.12, 2));
          pts.push({ x: pad.l + pw * rx, y: yBase - ph * 0.2 * d });
        }
        const pathD = `${catmullRomPath(pts)} L${(pad.l + pw).toFixed(1)},${yBase.toFixed(1)} L${pad.l.toFixed(1)},${yBase.toFixed(1)} Z`;
        g += `<path class="d3-mark d3-area-poly${animCls}" data-label="Grup ${l + 1}" data-val="Yoğunluk" d="${pathD}" fill="${PAL[l % 3]}" fill-opacity="0.72" stroke="var(--d3-bg, #13161A)" stroke-width="1.4"/>`;
      }
    } else if (k === 'horizon') {
      const rows = isFull ? 4 : 3;
      const rh = ph / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = pad.t + r * rh + 4;
        const bh = rh - 8;
        g += `<rect x="${pad.l}" y="${y0}" width="${pw}" height="${bh}" rx="4" fill="var(--d3-grid, #1B2028)"/>`;
        for (let tier = 0; tier < 3; tier++) {
          const pts = [];
          for (let i = 0; i <= 18; i++) {
            const rx = i / 18;
            const v = Math.max(0, Math.sin(rx * Math.PI * 2.5 + r + rng() * 0.4) * 0.5 + 0.4 - tier * 0.25);
            pts.push({ x: pad.l + pw * rx, y: y0 + bh * (1 - v) });
          }
          const d = `${catmullRomPath(pts)} L${(pad.l + pw).toFixed(1)},${(y0 + bh).toFixed(1)} L${pad.l.toFixed(1)},${(y0 + bh).toFixed(1)} Z`;
          g += `<path d="${d}" fill="${PAL[tier % 2]}" fill-opacity="${0.28 + tier * 0.22}"/>`;
        }
      }
    } else if (k === 'area' || k === 'stacked-area' || k === 'streamgraph' || k === 'band') {
      g += gridAxes(pad, w, h, isFull, isFull ? ['2020', '2021', '2022', '2023', '2024'] : null, null);
      const layers = k === 'area' ? 1 : (k === 'streamgraph' ? 5 : 3);
      const ptsCount = isFull ? 28 : 16;
      for (let l = 0; l < layers; l++) {
        const topPts = [], botPts = [];
        for (let i = 0; i < ptsCount; i++) {
          const x = pad.l + (pw * i) / (ptsCount - 1);
          const wave = 0.12 + 0.18 * rng() + 0.1 * Math.sin(i * 0.45 + l * 0.9);
          const yTop = k === 'streamgraph'
            ? pad.t + ph * 0.5 - ph * wave * (0.25 + l * 0.2)
            : pad.t + ph * (1 - Math.min(0.92, wave * (k === 'area' ? 2.1 : 1) + l * 0.2));
          const yBot = k === 'streamgraph'
            ? pad.t + ph * 0.5 + ph * wave * (0.25 + l * 0.18)
            : pad.t + ph;
          topPts.push({ x, y: yTop });
          botPts.unshift({ x, y: yBot });
        }
        const dTop = catmullRomPath(topPts);
        const dBot = botPts.map(p => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        g += `<path class="d3-mark d3-area-poly${animCls}" data-layer="${l}" data-label="Katman ${l + 1}" data-val="Alan Serisi" d="${dTop} ${dBot} Z" fill="${PAL[l % PAL.length]}" fill-opacity="0.38" stroke="${PAL[l % PAL.length]}" stroke-width="1.6"/>`;
      }

    // 4. SPLOM, VIOLIN, CONTOUR, HEXBIN, SCATTER, BUBBLE, BEESWARM, QQ, HISTOGRAM, HEATMAP
    } else if (k === 'splom') {
      const n = 3;
      const cellW = pw / n, cellH = ph / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const x0 = pad.l + c * cellW + 4, y0 = pad.t + r * cellH + 4;
          const cw = cellW - 8, ch = cellH - 8;
          g += `<rect x="${x0}" y="${y0}" width="${cw}" height="${ch}" rx="4" fill="var(--d3-grid, #1B2028)" stroke="var(--d3-border, #232830)"/>`;
          if (r === c) {
            for (let b = 0; b < 6; b++) {
              const bh = ch * (0.25 + 0.6 * Math.exp(-Math.pow((b - 2.5) / 1.5, 2)));
              g += `<rect x="${x0 + 4 + (b * (cw - 8)) / 6}" y="${y0 + ch - bh - 2}" width="${(cw - 12) / 6}" height="${bh}" rx="1.5" fill="${PAL[0]}" fill-opacity="0.78"/>`;
            }
          } else {
            for (let p = 0; p < 12; p++) {
              const rx = 0.15 + 0.7 * rng();
              const ry = 0.15 + 0.7 * (rx * 0.65 + rng() * 0.35);
              g += `<circle class="d3-mark d3-pt" data-label="Matris (${r + 1},${c + 1})" data-val="(${Math.round(rx * 100)}; ${Math.round(ry * 100)})" cx="${(x0 + rx * cw).toFixed(1)}" cy="${(y0 + (1 - ry) * ch).toFixed(1)}" r="${isFull ? 3 : 1.9}" fill="${PAL[p % 2]}"/>`;
            }
          }
        }
      }
    } else if (k === 'violin') {
      g += gridAxes(pad, w, h, isFull, ['Grup A', 'Grup B', 'Grup C', 'Grup D'].slice(0, isFull ? 4 : 3), null);
      const groups = isFull ? 4 : 3;
      const gw = pw / groups;
      for (let i = 0; i < groups; i++) {
        const cx = pad.l + (i + 0.5) * gw;
        const left = [], right = [];
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const y = pad.t + ph * (0.1 + t * 0.8);
          const wFrac = (Math.exp(-Math.pow((t - 0.38) / 0.22, 2)) + 0.45 * Math.exp(-Math.pow((t - 0.72) / 0.16, 2))) * gw * 0.32;
          right.push({ x: cx + wFrac, y });
          left.unshift({ x: cx - wFrac, y });
        }
        g += `<path class="d3-mark" data-label="Grup ${i + 1}" data-val="Keman Yoğunluğu" d="${catmullRomPath(right.concat(left), true)}" fill="${PAL[i % 3]}" fill-opacity="0.45" stroke="${PAL[i % 3]}" stroke-width="1.8"/>`;
        g += `<rect x="${cx - 4}" y="${pad.t + ph * 0.35}" width="8" height="${ph * 0.3}" rx="2" fill="var(--d3-ink, #F2F2EE)" fill-opacity="0.85"/>`;
      }
    } else if (k === 'contour') {
      const cx1 = pad.l + pw * 0.38, cy1 = pad.t + ph * 0.48;
      const cx2 = pad.l + pw * 0.68, cy2 = pad.t + ph * 0.52;
      for (let ring = 6; ring >= 1; ring--) {
        const rx = (pw * 0.065) * ring;
        const ry = (ph * 0.07) * ring;
        const pts = [];
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          const wobble = 1 + 0.14 * Math.sin(ang * 2 + ring);
          const cx = ring < 4 ? cx1 : (cx1 + cx2) / 2;
          const cy = ring < 4 ? cy1 : (cy1 + cy2) / 2;
          pts.push({ x: cx + Math.cos(ang) * rx * wobble, y: cy + Math.sin(ang) * ry * wobble });
        }
        g += `<path class="d3-mark" data-label="Kontur Seviye ${7 - ring}" data-val="Yoğunluk: ${(7 - ring) * 15}%" d="${catmullRomPath(pts, true)}" fill="${PAL[ring % 2]}" fill-opacity="0.18" stroke="${PAL[ring % 2]}" stroke-width="1.6"/>`;
      }
    } else if (k === 'hexbin') {
      const r = isFull ? 24 : 13;
      const dx = r * 1.732, dy = r * 1.5;
      const cols = Math.floor(pw / dx), rows = Math.floor(ph / dy);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const hx = pad.l + col * dx + (row % 2 ? dx / 2 : 0) + r;
          const hy = pad.t + row * dy + r;
          if (hx + r > pad.l + pw || hy + r > pad.t + ph) continue;
          const distC = Math.hypot((hx - (pad.l + pw / 2)) / pw, (hy - (pad.t + ph / 2)) / ph);
          const v = Math.max(0.1, 1 - distC * 1.8 + (rng() - 0.5) * 0.35);
          const pts = Array.from({ length: 6 }, (_, i) => {
            const ang = (Math.PI / 3) * i - Math.PI / 6;
            return `${(hx + (r - 1.5) * Math.cos(ang)).toFixed(1)},${(hy + (r - 1.5) * Math.sin(ang)).toFixed(1)}`;
          }).join(' ');
          g += `<polygon class="d3-mark" data-label="Altıgen (${row + 1},${col + 1})" data-val="${Math.round(v * 60)} nokta" points="${pts}" fill="${v > 0.6 ? PAL[1] : PAL[0]}" fill-opacity="${Math.min(0.95, v).toFixed(2)}" stroke="var(--d3-bg, #13161A)" stroke-width="1"/>`;
        }
      }
    } else if (k === 'scatter' || k === 'bubble' || k === 'beeswarm' || k === 'dot-plot' || k === 'interactive-brush' || k === 'qq') {
      g += gridAxes(pad, w, h, isFull, null, null);
      if (k === 'qq') {
        g += `<line x1="${pad.l}" y1="${pad.t + ph}" x2="${pad.l + pw}" y2="${pad.t}" stroke="${PAL[1]}" stroke-dasharray="5,4" stroke-width="1.8"/>`;
      }
      if (k === 'dot-plot') {
        const rows = isFull ? 8 : 6;
        const rh = ph / rows;
        for (let i = 0; i < rows; i++) {
          const y = pad.t + (i + 0.5) * rh;
          const x1 = pad.l + pw * (0.18 + rng() * 0.35);
          const x2 = pad.l + pw * (0.55 + rng() * 0.35);
          g += `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--d3-axis, #3A424F)" stroke-width="2"/>`;
          g += `<circle class="d3-mark" data-label="Kategori ${i + 1} · A" data-val="${Math.round((x1 - pad.l) / pw * 100)}" cx="${x1.toFixed(1)}" cy="${y.toFixed(1)}" r="${isFull ? 5.5 : 3.2}" fill="${PAL[0]}"/>`;
          g += `<circle class="d3-mark" data-label="Kategori ${i + 1} · B" data-val="${Math.round((x2 - pad.l) / pw * 100)}" cx="${x2.toFixed(1)}" cy="${y.toFixed(1)}" r="${isFull ? 5.5 : 3.2}" fill="${PAL[1]}"/>`;
        }
      } else {
        const n = isFull ? 54 : 26;
        for (let i = 0; i < n; i++) {
          const rx = i / n;
          const cx = k === 'qq' ? pad.l + pw * rx : pad.l + pw * (0.08 + 0.84 * rng());
          const cy = k === 'qq'
            ? pad.t + ph * (1 - Math.max(0.05, Math.min(0.95, rx + (rng() - 0.5) * 0.08)))
            : k === 'beeswarm'
              ? pad.t + ph * 0.5 + (rng() - 0.5) * ph * 0.52 * Math.exp(-Math.pow((cx - pad.l - pw * 0.5) / (pw * 0.4), 2))
              : pad.t + ph * (0.1 + 0.8 * rng());
          const r = k === 'bubble' ? (isFull ? 7 + rng() * 20 : 3.5 + rng() * 8) : (isFull ? 5 : 2.9);
          g += `<circle class="d3-mark d3-pt${animCls}" data-idx="${i}" data-label="Gözlem #${i + 1}" data-val="(${((cx - pad.l) / pw * 100).toFixed(1)}; ${((1 - (cy - pad.t) / ph) * 100).toFixed(1)})" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${PAL[i % 3]}" fill-opacity="0.78" stroke="var(--d3-bg, #13161A)" stroke-width="0.9"/>`;
        }
        if (k === 'interactive-brush') {
          g += `<rect class="d3-live-brush" x="${pad.l + pw * 0.28}" y="${pad.t + ph * 0.2}" width="${pw * 0.36}" height="${ph * 0.45}" rx="6" fill="${PAL[0]}" fill-opacity="0.14" stroke="${PAL[0]}" stroke-dasharray="4,3"/>`;
        }
      }
    } else if (k === 'histogram' || k === 'kde' || k === 'boxplot') {
      g += gridAxes(pad, w, h, isFull, null, null);
      if (k === 'histogram' || k === 'kde') {
        const bins = isFull ? 16 : 10;
        const bw = pw / bins;
        const curve = [];
        for (let i = 0; i < bins; i++) {
          const z = (i - bins / 2) / (bins * 0.24);
          const d = Math.exp(-0.5 * z * z) * (0.75 + 0.25 * rng());
          const bh = ph * d * 0.88;
          if (k === 'histogram') {
            g += `<rect class="d3-mark d3-hist-bin" data-bin="${i}" data-label="Aralık ${i + 1}" data-val="${Math.round(d * 100)}" x="${pad.l + i * bw + 1.5}" y="${pad.t + ph - bh}" width="${bw - 3}" height="${bh}" rx="3" fill="${PAL[0]}" fill-opacity="0.58" stroke="${PAL[0]}" stroke-width="0.9"/>`;
          }
          curve.push({ x: pad.l + (i + 0.5) * bw, y: pad.t + ph - bh });
        }
        if (k === 'kde') {
          const fillD = `${catmullRomPath(curve)} L${curve[curve.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${curve[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z`;
          g += `<path d="${fillD}" fill="${PAL[0]}" fill-opacity="0.28"/>`;
        }
        g += `<path d="${catmullRomPath(curve)}" fill="none" stroke="${PAL[1]}" stroke-width="2.4"/>`;
      } else {
        const groups = isFull ? 4 : 3;
        const gw = pw / groups;
        for (let i = 0; i < groups; i++) {
          const cx = pad.l + (i + 0.5) * gw;
          const q1 = pad.t + ph * (0.55 + rng() * 0.12), q3 = pad.t + ph * (0.22 + rng() * 0.12), med = (q1 + q3) / 2;
          g += `<line x1="${cx}" y1="${q3 - ph * 0.12}" x2="${cx}" y2="${q1 + ph * 0.12}" stroke="var(--d3-muted, #8B929B)" stroke-width="1.6"/>`;
          g += `<rect class="d3-mark" data-label="Grup ${i + 1}" data-val="Medyan ≈ ${Math.round((1 - (med - pad.t) / ph) * 100)}" x="${cx - gw * 0.22}" y="${q3}" width="${gw * 0.44}" height="${q1 - q3}" rx="4" fill="${PAL[i % 3]}" fill-opacity="0.48" stroke="${PAL[i % 3]}" stroke-width="1.7"/>`;
          g += `<line x1="${cx - gw * 0.22}" y1="${med}" x2="${cx + gw * 0.22}" y2="${med}" stroke="var(--d3-ink, #F2F2EE)" stroke-width="2.2"/>`;
        }
      }
    } else if (k === 'heatmap') {
      const cols = isFull ? 10 : 6, rows = isFull ? 7 : 5;
      const cw = pw / cols, ch = ph / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = rng();
          g += `<rect class="d3-mark" data-label="Hücre (${r + 1},${c + 1})" data-val="${(v * 100).toFixed(0)}%" x="${pad.l + c * cw + 1.5}" y="${pad.t + r * ch + 1.5}" width="${cw - 3}" height="${ch - 3}" rx="3" fill="${v > 0.65 ? PAL[1] : PAL[0]}" fill-opacity="${(0.2 + v * 0.78).toFixed(2)}"/>`;
        }
      }

    // 5. HIERARCHIES: TREEMAP, ICICLE, INDENTED TREE, CIRCLE PACK, SUNBURST, DENDROGRAM, RADIAL TREE
    } else if (k === 'treemap' || k === 'icicle') {
      if (k === 'icicle') {
        const depths = [
          [[0, 1, PAL[0], 'Kök']],
          [[0, 0.56, PAL[0], 'Dal A'], [0.56, 0.44, PAL[1], 'Dal B']],
          [[0, 0.32, PAL[2], 'Alt 1'], [0.32, 0.24, PAL[0], 'Alt 2'], [0.56, 0.26, PAL[1], 'Alt 3'], [0.82, 0.18, PAL[3], 'Alt 4']],
          [[0, 0.18, PAL[0], 'Yaprak 1'], [0.18, 0.14, PAL[2], 'Yaprak 2'], [0.32, 0.24, PAL[4], 'Yaprak 3'], [0.56, 0.14, PAL[3], 'Yaprak 4'], [0.70, 0.30, PAL[1], 'Yaprak 5']]
        ];
        const colW = pw / depths.length;
        depths.forEach((col, ci) => {
          col.forEach(([y0, h0, fill, lbl], idx) => {
            g += `<rect class="d3-mark d3-tree-rect${animCls}" data-label="${lbl}" data-val="${Math.round(h0 * 100)}%" x="${(pad.l + ci * colW + 1.5).toFixed(1)}" y="${(pad.t + ph * y0 + 1.5).toFixed(1)}" width="${(colW - 3).toFixed(1)}" height="${(ph * h0 - 3).toFixed(1)}" rx="3" fill="${fill}" fill-opacity="0.82"/>`;
          });
        });
      } else {
        const rects = [
          [0, 0, 0.52, 0.58, PAL[0], 'Ana Dal A'],
          [0.53, 0, 0.47, 0.34, PAL[1], 'Ana Dal B'],
          [0.53, 0.36, 0.24, 0.64, PAL[2], 'Alt Dal C'],
          [0.78, 0.36, 0.22, 0.36, PAL[3], 'Alt Dal D'],
          [0.78, 0.74, 0.22, 0.26, PAL[4], 'Alt Dal E'],
          [0, 0.6, 0.26, 0.4, PAL[1], 'Alt Dal F'],
          [0.27, 0.6, 0.25, 0.4, PAL[0], 'Alt Dal G']
        ];
        rects.forEach(([rx, ry, rw, rh, col, lbl], idx) => {
          g += `<rect class="d3-mark d3-tree-rect${animCls}" data-idx="${idx}" data-label="${lbl}" data-val="${Math.round(rw * rh * 1000)}" x="${pad.l + pw * rx}" y="${pad.t + ph * ry}" width="${pw * rw - 3}" height="${ph * rh - 3}" rx="5" fill="${col}" fill-opacity="0.8" stroke="var(--d3-bg, #13161A)" stroke-width="1.5"/>`;
        });
      }
    } else if (k === 'indented-tree') {
      const items = [
        [0, 'Kök Düğüm', 0.95], [1, 'Alt Modül A', 0.62], [2, 'Yaprak A1', 0.38],
        [2, 'Yaprak A2', 0.24], [1, 'Alt Modül B', 0.52], [2, 'Yaprak B1', 0.34]
      ];
      const rh = ph / items.length;
      items.forEach(([lvl, lbl, bar], idx) => {
        const y = pad.t + idx * rh + rh * 0.5;
        const x = pad.l + lvl * (isFull ? 36 : 16) + 12;
        g += `<circle cx="${x}" cy="${y}" r="4" fill="${PAL[lvl % 3]}"/>`;
        if (lvl > 0) g += `<line x1="${x - (isFull ? 24 : 10)}" y1="${y}" x2="${x - 5}" y2="${y}" stroke="var(--d3-axis, #3A424F)"/>`;
        g += `<rect class="d3-mark" data-label="${lbl}" data-val="${Math.round(bar * 100)}" x="${x + 12}" y="${y - 6}" width="${(pw * 0.45 * bar).toFixed(1)}" height="12" rx="3" fill="${PAL[lvl % 3]}" fill-opacity="0.72"/>`;
      });
    } else if (k === 'circle-pack') {
      const cx = w / 2, cy = h / 2 + (isFull ? 10 : 0), R = Math.min(pw, ph) * 0.45;
      g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${PAL[0]}" fill-opacity="0.1" stroke="${PAL[0]}" stroke-width="1.5"/>`;
      const parents = [
        [cx - R * 0.38, cy - R * 0.15, R * 0.42, PAL[0], 'Küme A'],
        [cx + R * 0.36, cy - R * 0.22, R * 0.36, PAL[1], 'Küme B'],
        [cx + R * 0.22, cy + R * 0.36, R * 0.32, PAL[2], 'Küme C'],
        [cx - R * 0.28, cy + R * 0.44, R * 0.24, PAL[3], 'Küme D']
      ];
      parents.forEach(([px, py, pr, col, lbl]) => {
        g += `<circle class="d3-mark d3-node${animCls}" data-label="${lbl}" data-val="Kapsayıcı" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr.toFixed(1)}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.4"/>`;
        for (let c = 0; c < 3; c++) {
          const ang = c * 2.1 + 0.4;
          const cr = pr * (0.28 + c * 0.05);
          const lx = px + Math.cos(ang) * (pr * 0.42), ly = py + Math.sin(ang) * (pr * 0.42);
          g += `<circle class="d3-mark" data-label="${lbl} · ${c + 1}" data-val="${Math.round(cr)}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${cr.toFixed(1)}" fill="${col}" fill-opacity="0.72"/>`;
        }
      });
    } else if (k === 'dendrogram') {
      const x0 = pad.l + 16, x1 = pad.l + pw * 0.36, x2 = pad.l + pw * 0.68, x3 = pad.l + pw - 16;
      const cy = pad.t + ph / 2;
      const l1 = [pad.t + ph * 0.24, pad.t + ph * 0.76];
      const l2 = [pad.t + ph * 0.12, pad.t + ph * 0.36, pad.t + ph * 0.64, pad.t + ph * 0.88];
      const l3 = Array.from({ length: 8 }, (_, i) => pad.t + ph * (0.06 + i * 0.125));
      const link = (ax, ay, bx, by, col) => {
        const mx = (ax + bx) / 2;
        return `<path d="M${ax},${ay} C${mx},${ay} ${mx},${by} ${bx},${by}" fill="none" stroke="${col}" stroke-width="1.6" stroke-opacity="0.75"/>`;
      };
      l1.forEach((y, i) => { g += link(x0, cy, x1, y, PAL[0]); });
      l2.forEach((y, i) => { g += link(x1, l1[Math.floor(i / 2)], x2, y, PAL[i % 2]); });
      l3.forEach((y, i) => { g += link(x2, l2[Math.floor(i / 2)], x3, y, PAL[i % 3]); });
      [[x0, cy]].concat(l1.map(y => [x1, y]), l2.map(y => [x2, y]), l3.map(y => [x3, y])).forEach(([nx, ny], idx) => {
        g += `<circle class="d3-mark d3-node${animCls}" data-label="Düğüm ${idx + 1}" data-val="Hiyerarşi" cx="${nx}" cy="${ny}" r="${isFull ? 4.5 : 2.6}" fill="${PAL[idx % 2]}"/>`;
      });
    } else if (k === 'radial-tree') {
      const cx = w / 2, cy = h / 2 + (isFull ? 10 : 0), R = Math.min(pw, ph) * 0.44;
      const branches = 6, leaves = 18;
      for (let b = 0; b < branches; b++) {
        const ba = (b / branches) * Math.PI * 2;
        const bx = cx + Math.cos(ba) * R * 0.5, by = cy + Math.sin(ba) * R * 0.5;
        g += `<path d="M${cx},${cy} Q${(cx + bx) / 2},${(cy + by) / 2} ${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="${PAL[0]}" stroke-width="1.8"/>`;
        for (let l = 0; l < 3; l++) {
          const la = ba + (l - 1) * 0.28;
          const lx = cx + Math.cos(la) * R, ly = cy + Math.sin(la) * R;
          g += `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${PAL[1]}" stroke-opacity="0.7" stroke-width="1.4"/>`;
          g += `<circle class="d3-mark" data-label="Dal ${b + 1}.${l + 1}" data-val="Yaprak" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${isFull ? 4.2 : 2.3}" fill="${PAL[l % 2]}"/>`;
        }
      }
      g += `<circle cx="${cx}" cy="${cy}" r="5" fill="${PAL[0]}"/>`;

    // 6. NETWORKS: SANKEY, ARC, CHORD, EDGE BUNDLING, FORCE
    } else if (k === 'sankey') {
      const leftNodes = [[0.05, 0.35], [0.46, 0.25], [0.76, 0.2]];
      const rightNodes = [[0.08, 0.28], [0.42, 0.32], [0.8, 0.16]];
      const lx = pad.l + 14, rx = pad.l + pw - 26;
      const flows = [[0, 0, 0.16, 0], [0, 1, 0.14, 1], [1, 1, 0.15, 0], [1, 2, 0.1, 2], [2, 0, 0.1, 1], [2, 2, 0.08, 3]];
      flows.forEach(([li, ri, thick, ci], idx) => {
        const y1 = pad.t + ph * (leftNodes[li][0] + leftNodes[li][1] * 0.45);
        const y2 = pad.t + ph * (rightNodes[ri][0] + rightNodes[ri][1] * 0.45);
        const mx = (lx + rx) / 2;
        const sw = Math.max(4, ph * thick * 0.42);
        g += `<path class="d3-mark" data-label="Akış ${li + 1} → ${ri + 1}" data-val="${Math.round(thick * 100)} birim" d="M${lx + 12},${y1.toFixed(1)} C${mx},${y1.toFixed(1)} ${mx},${y2.toFixed(1)} ${rx},${y2.toFixed(1)}" fill="none" stroke="${PAL[ci % PAL.length]}" stroke-opacity="0.48" stroke-width="${sw.toFixed(1)}"/>`;
      });
      leftNodes.forEach(([y, hh], i) => {
        g += `<rect class="d3-mark" data-label="Kaynak ${i + 1}" data-val="${Math.round(hh * 100)}" x="${lx}" y="${(pad.t + ph * y).toFixed(1)}" width="12" height="${(ph * hh).toFixed(1)}" rx="3" fill="${PAL[0]}"/>`;
      });
      rightNodes.forEach(([y, hh], i) => {
        g += `<rect class="d3-mark" data-label="Hedef ${i + 1}" data-val="${Math.round(hh * 100)}" x="${rx}" y="${(pad.t + ph * y).toFixed(1)}" width="12" height="${(ph * hh).toFixed(1)}" rx="3" fill="${PAL[1]}"/>`;
      });
    } else if (k === 'arc') {
      const n = isFull ? 14 : 9;
      const yBase = pad.t + ph * 0.84;
      const xs = Array.from({ length: n }, (_, i) => pad.l + (pw * (i + 0.5)) / n);
      for (let i = 0; i < n; i++) {
        const j = (i + 2 + Math.floor(rng() * 4)) % n;
        if (i === j) continue;
        const x1 = xs[i], x2 = xs[j], rad = Math.abs(x2 - x1) / 2;
        const d = `M${x1.toFixed(1)},${yBase} A${rad.toFixed(1)},${rad.toFixed(1)} 0 0,${x2 > x1 ? 1 : 0} ${x2.toFixed(1)},${yBase}`;
        g += `<path class="d3-mark" data-label="Bağ ${i + 1} ↔ ${j + 1}" data-val="Uzaklık ${Math.abs(j - i)}" d="${d}" fill="none" stroke="${PAL[i % 3]}" stroke-opacity="0.62" stroke-width="${isFull ? 1.8 : 1.2}"/>`;
      }
      xs.forEach((x, i) => {
        g += `<circle class="d3-mark" data-label="Düğüm ${i + 1}" data-val="Sıra" cx="${x.toFixed(1)}" cy="${yBase}" r="${isFull ? 5 : 3}" fill="${PAL[i % 2]}"/>`;
      });
    } else if (k === 'chord' || k === 'edge-bundling') {
      const cx = w / 2, cy = h / 2 + (isFull ? 10 : 0), R = Math.min(pw, ph) * 0.44;
      const n = k === 'chord' ? 6 : 16;
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, a };
      });
      for (let i = 0; i < n; i++) {
        const j = (i + 2 + Math.floor(rng() * (n / 2))) % n;
        g += `<path class="d3-mark" data-label="Akış ${i + 1} → ${j + 1}" data-val="${Math.round(18 + rng() * 45)}" d="M${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} Q${cx},${cy} ${pts[j].x.toFixed(1)},${pts[j].y.toFixed(1)}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="${k === 'chord' ? (isFull ? 6 : 3.2) : (isFull ? 1.8 : 1.1)}" stroke-opacity="0.58"/>`;
      }
      if (k === 'chord') {
        pts.forEach((p, i) => {
          const a0 = p.a - 0.38, a1 = p.a + 0.38;
          g += `<path d="M${(cx + Math.cos(a0) * R).toFixed(1)},${(cy + Math.sin(a0) * R).toFixed(1)} A${R},${R} 0 0,1 ${(cx + Math.cos(a1) * R).toFixed(1)},${(cy + Math.sin(a1) * R).toFixed(1)}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="${isFull ? 10 : 6}"/>`;
        });
      } else {
        pts.forEach((p, i) => {
          g += `<circle class="d3-mark" data-label="Modül ${i + 1}" data-val="Bağ" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isFull ? 4 : 2.3}" fill="${PAL[i % 2]}"/>`;
        });
      }

    // 7. RADIAL: PIE, DONUT, SUNBURST, RADIAL BAR, RADAR
    } else if (k === 'radar') {
      const cx = w / 2, cy = h / 2 + (isFull ? 10 : 0), R = Math.min(pw, ph) * 0.42;
      for (let ring = 1; ring <= 4; ring++) {
        const rr = (R * ring) / 4;
        const hex = Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
        }).join(' ');
        g += `<polygon points="${hex}" fill="none" stroke="var(--d3-grid, #1B2028)" stroke-width="1.2"/>`;
      }
      for (let s = 0; s < 2; s++) {
        const poly = Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const v = 0.35 + rng() * 0.6;
          return `${(cx + Math.cos(a) * R * v).toFixed(1)},${(cy + Math.sin(a) * R * v).toFixed(1)}`;
        }).join(' ');
        g += `<polygon class="d3-mark" data-label="Profil ${s + 1}" data-val="Çok Değişkenli" points="${poly}" fill="${PAL[s]}" fill-opacity="0.28" stroke="${PAL[s]}" stroke-width="2"/>`;
      }
    } else if (k === 'pie' || k === 'donut' || k === 'sunburst' || k === 'radial-bar') {
      const cx = w / 2, cy = h / 2 + (isFull ? 10 : 0), R = Math.min(pw, ph) * 0.44;
      const rings = k === 'sunburst' ? 3 : (k === 'radial-bar' ? 4 : 1);
      g += `<g class="d3-radial-group${animCls}" data-cx="${cx}" data-cy="${cy}">`;
      const weights = [0.28, 0.22, 0.18, 0.14, 0.1, 0.08];
      for (let rg = 0; rg < rings; rg++) {
        const rad = R * (1 - rg * 0.24);
        let aCur = -Math.PI / 2;
        weights.forEach((wt, i) => {
          const span = wt * Math.PI * 2 * (k === 'radial-bar' ? (0.45 + rng() * 0.5) : 0.96);
          const aNext = aCur + span;
          const x1 = cx + Math.cos(aCur) * rad, y1 = cy + Math.sin(aCur) * rad;
          const x2 = cx + Math.cos(aNext) * rad, y2 = cy + Math.sin(aNext) * rad;
          const lg = span > Math.PI ? 1 : 0;
          g += `<path class="d3-mark d3-slice" data-ring="${rg}" data-slice="${i}" data-label="Dilim ${i + 1}" data-val="%${Math.round(wt * 100)}" d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${rad},${rad} 0 ${lg},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${PAL[(i + rg) % PAL.length]}" fill-opacity="${0.84 - rg * 0.14}" stroke="var(--d3-bg, #13161A)" stroke-width="1.6"/>`;
          aCur += wt * Math.PI * 2;
        });
      }
      if (k === 'donut' || k === 'sunburst' || k === 'radial-bar') {
        g += `<circle cx="${cx}" cy="${cy}" r="${R * 0.36}" fill="var(--d3-bg, #13161A)"/>`;
      }
      g += `</g>`;

    // 8. MAPS: ORTHOGRAPHIC GLOBE, WORLD CONTINENTS, FLIGHT ROUTES, SPIKE & BUBBLE MAPS
    } else if (k === 'choropleth' || k === 'cartogram' || k === 'spike-map' || k === 'bubble-map' || k === 'geo-projection') {
      const isGlobe = /world tour|orthographic|versor|solar|tissot/i.test(ttl);
      g += `<g class="d3-geo-group${animCls}">`;
      if (isGlobe) {
        const cx = w / 2, cy = h / 2 + (isFull ? 8 : 0), R = Math.min(pw, ph) * 0.44;
        g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--d3-grid, #1B2028)" stroke="${PAL[0]}" stroke-width="1.6"/>`;
        for (let m = -2; m <= 2; m++) {
          g += `<ellipse cx="${cx}" cy="${cy}" rx="${Math.max(12, Math.abs(m) * R * 0.35)}" ry="${R}" fill="none" stroke="var(--d3-axis, #3A424F)" stroke-width="0.9"/>`;
        }
        g += `<line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="var(--d3-axis, #3A424F)" stroke-width="0.9"/>`;
      } else {
        for (let gline = 1; gline <= 3; gline++) {
          const gy = pad.t + (ph * gline) / 4;
          g += `<line x1="${pad.l}" y1="${gy}" x2="${pad.l + pw}" y2="${gy}" stroke="var(--d3-grid, #1B2028)" stroke-dasharray="2,3"/>`;
        }
      }
      const blobs = [
        [[0.12, 0.22], [0.28, 0.18], [0.34, 0.36], [0.24, 0.54], [0.16, 0.44]],
        [[0.26, 0.58], [0.36, 0.62], [0.32, 0.86], [0.22, 0.78]],
        [[0.44, 0.2], [0.68, 0.16], [0.84, 0.28], [0.78, 0.52], [0.54, 0.48], [0.46, 0.34]],
        [[0.48, 0.5], [0.62, 0.52], [0.6, 0.78], [0.48, 0.72]],
        [[0.74, 0.64], [0.88, 0.66], [0.86, 0.82], [0.72, 0.78]]
      ];
      blobs.forEach((poly, idx) => {
        const pts = poly.map(([px, py]) => `${(pad.l + pw * px).toFixed(1)},${(pad.t + ph * py).toFixed(1)}`).join(' ');
        g += `<polygon class="d3-mark d3-geo-poly" data-idx="${idx}" data-label="Bölge ${idx + 1}" data-val="Endeks: ${40 + idx * 12}" points="${pts}" fill="${PAL[idx % 3]}" fill-opacity="${0.26 + rng() * 0.42}" stroke="${PAL[0]}" stroke-width="1.1"/>`;
      });
      if (k === 'bubble-map' || k === 'spike-map' || k === 'cartogram') {
        for (let i = 0; i < 8; i++) {
          const cx = pad.l + pw * (0.18 + rng() * 0.68), cy = pad.t + ph * (0.22 + rng() * 0.58);
          if (k === 'spike-map') {
            const sh = 16 + rng() * (isFull ? 70 : 28);
            g += `<polygon class="d3-mark" data-label="Konum ${i + 1}" data-val="${Math.round(sh * 10)}" points="${cx - 4},${cy} ${cx},${cy - sh} ${cx + 4},${cy}" fill="${PAL[1]}" fill-opacity="0.88"/>`;
          } else {
            g += `<circle class="d3-mark d3-pt${animCls}" data-idx="${i}" data-label="Merkez ${i + 1}" data-val="${Math.round(20 + rng() * 80)}" cx="${cx}" cy="${cy}" r="${isFull ? 8 + rng() * 16 : 3.5 + rng() * 7}" fill="${PAL[i % 2]}" fill-opacity="0.62" stroke="${PAL[0]}"/>`;
          }
        }
      }
      g += `</g>`;

    // 9. FORCE, VORONOI, DELAUNAY, SPIRAL (PHYLLOTAXIS / ULAM), GEAR, ORBIT, ESSAY
    } else if (k === 'spiral') {
      const cx = w / 2, cy = h / 2 + (isFull ? 8 : 0);
      const golden = Math.PI * (3 - Math.sqrt(5));
      const count = isFull ? 160 : 75;
      for (let i = 1; i < count; i++) {
        const a = i * golden;
        const r = Math.sqrt(i / count) * Math.min(pw, ph) * 0.44;
        g += `<circle class="d3-mark" data-label="Tohum #${i}" data-val="${Math.round(r)}" cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="${isFull ? 4 : 2.3}" fill="${PAL[i % 3]}"/>`;
      }
    } else if (k === 'gear' || k === 'orbit') {
      const cx = w / 2, cy = h / 2 + (isFull ? 8 : 0), R = Math.min(pw, ph) * 0.4;
      for (let ring = 1; ring <= 3; ring++) {
        const rr = R * (ring / 3);
        g += `<circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" fill="none" stroke="${PAL[ring % 2]}" stroke-dasharray="${ring === 2 ? '4,3' : 'none'}" stroke-width="1.6"/>`;
        const a = ring * 1.4;
        g += `<circle class="d3-mark d3-pt${animCls}" data-label="Yörünge ${ring}" data-val="${Math.round(rr)}" cx="${(cx + Math.cos(a) * rr).toFixed(1)}" cy="${(cy + Math.sin(a) * rr).toFixed(1)}" r="${isFull ? 8 : 4.5}" fill="${PAL[ring % 2]}"/>`;
      }
      g += `<circle cx="${cx}" cy="${cy}" r="${isFull ? 12 : 6}" fill="${PAL[1]}"/>`;
    } else {
      const nodes = [];
      const count = isFull ? 18 : 10;
      for (let i = 0; i < count; i++) {
        nodes.push({ x: pad.l + pw * (0.1 + 0.8 * rng()), y: pad.t + ph * (0.12 + 0.76 * rng()), r: isFull ? 7.5 : 4.5 });
      }
      for (let i = 0; i < count; i++) {
        const j = (i + 1 + Math.floor(rng() * 3)) % count;
        g += `<line class="d3-edge" x1="${nodes[i].x.toFixed(1)}" y1="${nodes[i].y.toFixed(1)}" x2="${nodes[j].x.toFixed(1)}" y2="${nodes[j].y.toFixed(1)}" stroke="${PAL[i % 2]}" stroke-opacity="0.48" stroke-width="${isFull ? 1.8 : 1.1}"/>`;
      }
      nodes.forEach((n, i) => {
        g += `<circle class="d3-mark d3-node${animCls}" data-idx="${i}" data-label="Düğüm #${i + 1}" data-val="Derece: ${2 + (i % 4)}" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r.toFixed(1)}" fill="${PAL[i % 3]}" fill-opacity="0.9" stroke="${PAL[i % 3]}" stroke-width="1.4"/>`;
      });
    }

    if (isFull) {
      g += `<line class="d3-cross-x" x1="0" y1="${pad.t}" x2="0" y2="${h - pad.b}" stroke="var(--d3-c1, #4A8B8C)" stroke-dasharray="3,3" stroke-opacity="0" pointer-events="none"/>`;
      g += `<line class="d3-cross-y" x1="${pad.l}" y1="0" x2="${w - pad.r}" y2="0" stroke="var(--d3-c1, #4A8B8C)" stroke-dasharray="3,3" stroke-opacity="0" pointer-events="none"/>`;
    }

    return frameSVG(w, h, g, isFull, isFull ? `${item.titleTR} (${item.title})` : null);
  }

  function renderThumbnailSVG(item) {
    return renderChart(item, false);
  }

  function renderFullChartSVG(item) {
    return renderChart(item, true);
  }

  function attachStageBehavior(stageEl, item) {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
    if (!stageEl || !item) return;

    const svg = stageEl.querySelector('svg');
    if (!svg) return;

    let rafId = null;
    let playing = true;
    let progress = 0;
    let winUpHandler = null;

    const tip = document.createElement('div');
    tip.className = 'd3-tooltip';
    tip.style.display = 'none';
    stageEl.appendChild(tip);

    const crossX = svg.querySelector('.d3-cross-x');
    const crossY = svg.querySelector('.d3-cross-y');

    const toSvgPt = (clientX, clientY) => {
      const rect = svg.getBoundingClientRect();
      const vb = svg.viewBox.baseVal;
      const x = ((clientX - rect.left) / rect.width) * vb.width + vb.x;
      const y = ((clientY - rect.top) / rect.height) * vb.height + vb.y;
      return { x, y, relX: clientX - rect.left, relY: clientY - rect.top };
    };

    const onMove = e => {
      const pt = toSvgPt(e.clientX, e.clientY);
      if (crossX && crossY) {
        crossX.setAttribute('x1', pt.x.toFixed(1));
        crossX.setAttribute('x2', pt.x.toFixed(1));
        crossX.setAttribute('stroke-opacity', '0.45');
        crossY.setAttribute('y1', pt.y.toFixed(1));
        crossY.setAttribute('y2', pt.y.toFixed(1));
        crossY.setAttribute('stroke-opacity', '0.45');
      }
      const mark = e.target && e.target.closest ? e.target.closest('.d3-mark') : null;
      if (mark) {
        const lbl = mark.getAttribute('data-label') || item.titleTR;
        const val = mark.getAttribute('data-val') || '';
        tip.innerHTML = `<strong>${esc(lbl)}</strong>${val ? `<span>${esc(val)}</span>` : ''}`;
        tip.style.display = 'block';
        tip.style.left = `${Math.min(stageEl.clientWidth - 180, Math.max(10, pt.relX + 14))}px`;
        tip.style.top = `${Math.max(10, pt.relY - 36)}px`;
      } else {
        tip.style.display = 'none';
      }
    };
    const onLeave = () => {
      tip.style.display = 'none';
      if (crossX) crossX.setAttribute('stroke-opacity', '0');
      if (crossY) crossY.setAttribute('stroke-opacity', '0');
    };
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerleave', onLeave);

    if (item.isAnimated) {
      const bar = document.createElement('div');
      bar.className = 'd3-stage-toolbar';
      bar.innerHTML = `
        <div class="d3-toolbar-left">
          <span class="d3-mode-badge">CANLI ANİMASYON</span>
          <button type="button" class="k-btn k-btn-sm" id="d3AnimToggle">Duraklat</button>
          <button type="button" class="k-btn k-btn-sm k-btn-ghost" id="d3AnimReset">Sıfırla</button>
        </div>
        <div class="d3-toolbar-right">
          <span class="d3-phase-readout" id="d3PhaseReadout">Dönem: 2020 · %0</span>
          <input type="range" min="0" max="1000" value="0" class="d3-scrub-slider" id="d3ScrubSlider" aria-label="Animasyon zaman çizelgesi" />
        </div>
      `;
      stageEl.insertBefore(bar, svg);

      const toggleBtn = bar.querySelector('#d3AnimToggle');
      const resetBtn = bar.querySelector('#d3AnimReset');
      const slider = bar.querySelector('#d3ScrubSlider');
      const readout = bar.querySelector('#d3PhaseReadout');

      const raceRows = Array.from(svg.querySelectorAll('.d3-race-row'));
      const animLines = Array.from(svg.querySelectorAll('.d3-anim-line'));
      animLines.forEach(ln => {
        try {
          const len = ln.getTotalLength ? ln.getTotalLength() : 900;
          ln.dataset.len = String(len);
          ln.style.strokeDasharray = `${len}`;
        } catch {}
      });
      const pts = Array.from(svg.querySelectorAll('.d3-pt')).map(c => ({
        el: c, cx0: parseFloat(c.getAttribute('cx')), cy0: parseFloat(c.getAttribute('cy')), r0: parseFloat(c.getAttribute('r'))
      }));
      const treeRects = Array.from(svg.querySelectorAll('.d3-tree-rect')).map(r => ({
        el: r, w0: parseFloat(r.getAttribute('width'))
      }));
      const radialGroup = svg.querySelector('.d3-radial-group');
      const nodes = Array.from(svg.querySelectorAll('.d3-node')).map(n => ({
        el: n, cx0: parseFloat(n.getAttribute('cx')), cy0: parseFloat(n.getAttribute('cy'))
      }));
      const geoGroup = svg.querySelector('.d3-geo-group');
      const g1Bars = Array.from(svg.querySelectorAll('.d3-bar-g1')).map(b => ({
        el: b, x0: parseFloat(b.getAttribute('x'))
      }));

      const applyFrame = p => {
        const theta = p * Math.PI * 2;
        const yr = Math.round(2020 + p * 5);
        readout.textContent = `Dönem: ${yr} · %${Math.round(p * 100)}`;
        if (document.activeElement !== slider) slider.value = String(Math.round(p * 1000));

        if (raceRows.length) {
          const scored = raceRows.map((row, idx) => {
            const base = parseFloat(row.dataset.base || '0.5');
            const val = Math.max(0.15, Math.min(0.94, base + 0.25 * Math.sin(theta + idx * 1.1)));
            return { row, idx, val };
          });
          scored.sort((a, b) => b.val - a.val);
          const rowH = 43;
          scored.forEach((entry, rank) => {
            const rect = entry.row.querySelector('.d3-race-bar');
            const lbl = entry.row.querySelector('.d3-race-lbl');
            const bw = 826 * entry.val;
            if (rect) rect.setAttribute('width', bw.toFixed(1));
            if (lbl) {
              lbl.setAttribute('x', (64 + bw + 8).toFixed(1));
              lbl.textContent = `G${entry.idx + 1} (${Math.round(entry.val * 100)})`;
            }
            const dy = (rank - entry.idx) * rowH;
            entry.row.setAttribute('transform', `translate(0, ${dy.toFixed(1)})`);
          });
        }
        animLines.forEach(ln => {
          const len = parseFloat(ln.dataset.len || '900');
          ln.style.strokeDashoffset = `${(len * (1 - p)).toFixed(1)}`;
        });
        pts.forEach((pt, idx) => {
          const dx = Math.sin(theta + idx * 0.6) * 22;
          const dy = Math.cos(theta + idx * 0.4) * 16;
          pt.el.setAttribute('cx', (pt.cx0 + dx).toFixed(1));
          pt.el.setAttribute('cy', (pt.cy0 + dy).toFixed(1));
          pt.el.setAttribute('r', Math.max(3, pt.r0 * (0.82 + 0.28 * Math.sin(theta + idx))).toFixed(1));
        });
        treeRects.forEach((tr, idx) => {
          const sc = 0.85 + 0.15 * Math.sin(theta + idx * 0.9);
          tr.el.setAttribute('width', Math.max(12, tr.w0 * sc).toFixed(1));
        });
        if (radialGroup) {
          const cx = radialGroup.dataset.cx || '464';
          const cy = radialGroup.dataset.cy || '280';
          radialGroup.setAttribute('transform', `rotate(${(p * 360).toFixed(1)} ${cx} ${cy})`);
        }
        nodes.forEach((nd, idx) => {
          nd.el.setAttribute('cx', (nd.cx0 + Math.sin(theta + idx) * 14).toFixed(1));
          nd.el.setAttribute('cy', (nd.cy0 + Math.cos(theta + idx * 1.3) * 12).toFixed(1));
        });
        if (geoGroup) {
          const s = 1 + 0.08 * Math.sin(theta);
          const tx = Math.sin(theta) * 16;
          geoGroup.setAttribute('transform', `translate(${tx.toFixed(1)}, 0) scale(${s.toFixed(3)})`);
        }
        g1Bars.forEach(b => {
          b.el.setAttribute('x', (b.x0 + Math.sin(theta) * 8).toFixed(1));
        });
      };

      const step = () => {
        if (playing) {
          progress = (progress + 0.0045) % 1;
          applyFrame(progress);
        }
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);

      toggleBtn.addEventListener('click', () => {
        playing = !playing;
        toggleBtn.textContent = playing ? 'Duraklat' : 'Oynat';
      });
      resetBtn.addEventListener('click', () => {
        progress = 0;
        applyFrame(0);
      });
      slider.addEventListener('input', () => {
        playing = false;
        toggleBtn.textContent = 'Oynat';
        progress = Number(slider.value) / 1000;
        applyFrame(progress);
      });
    }

    if (item.isInteractive) {
      svg.style.touchAction = 'none';
      const bar = document.createElement('div');
      bar.className = 'd3-stage-toolbar';
      bar.innerHTML = `
        <div class="d3-toolbar-left">
          <span class="d3-mode-badge">ETKİLEŞİM MODU</span>
          <span class="d3-phase-readout" id="d3InterStatus">Grafik üzerinde sürükleyin veya tıklayın</span>
        </div>
        <div class="d3-toolbar-right">
          <button type="button" class="k-btn k-btn-sm k-btn-ghost" id="d3InterReset">Görünümü Sıfırla</button>
        </div>
      `;
      stageEl.insertBefore(bar, svg);
      const statusEl = bar.querySelector('#d3InterStatus');
      const resetBtn = bar.querySelector('#d3InterReset');

      const k = item.kind;
      if (k === 'interactive-brush' || k === 'splom') {
        const circles = Array.from(svg.querySelectorAll('.d3-pt'));
        let brush = svg.querySelector('.d3-live-brush');
        if (!brush) {
          brush = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          brush.setAttribute('class', 'd3-live-brush');
          brush.setAttribute('fill', 'var(--d3-c1, #4A8B8C)');
          brush.setAttribute('fill-opacity', '0.14');
          brush.setAttribute('stroke', 'var(--d3-c1, #4A8B8C)');
          brush.setAttribute('stroke-dasharray', '4,3');
          brush.setAttribute('rx', '6');
          svg.appendChild(brush);
        }
        let start = null;
        svg.addEventListener('pointerdown', e => {
          start = toSvgPt(e.clientX, e.clientY);
          brush.setAttribute('x', start.x);
          brush.setAttribute('y', start.y);
          brush.setAttribute('width', 0);
          brush.setAttribute('height', 0);
        });
        svg.addEventListener('pointermove', e => {
          if (!start) return;
          const cur = toSvgPt(e.clientX, e.clientY);
          const x = Math.min(start.x, cur.x), y = Math.min(start.y, cur.y);
          const bw = Math.abs(cur.x - start.x), bh = Math.abs(cur.y - start.y);
          brush.setAttribute('x', x); brush.setAttribute('y', y);
          brush.setAttribute('width', bw); brush.setAttribute('height', bh);
          let count = 0;
          circles.forEach(c => {
            const cx = parseFloat(c.getAttribute('cx')), cy = parseFloat(c.getAttribute('cy'));
            const inside = cx >= x && cx <= x + bw && cy >= y && cy <= y + bh;
            c.setAttribute('fill-opacity', inside ? '0.95' : '0.15');
            if (inside) count++;
          });
          statusEl.textContent = `Seçilen Gözlem: ${count} / ${circles.length}`;
        });
        winUpHandler = () => { start = null; };
        window.addEventListener('pointerup', winUpHandler);
        resetBtn.addEventListener('click', () => {
          circles.forEach(c => c.setAttribute('fill-opacity', '0.78'));
          brush.setAttribute('width', 0); brush.setAttribute('height', 0);
          statusEl.textContent = 'Seçim sıfırlandı';
        });
      } else if (k === 'histogram') {
        const bins = Array.from(svg.querySelectorAll('.d3-hist-bin'));
        bins.forEach(b => {
          b.style.cursor = 'pointer';
          b.addEventListener('click', () => {
            b.classList.toggle('d3-bin-active');
            const activeCount = bins.filter(x => x.classList.contains('d3-bin-active')).length;
            bins.forEach(x => x.setAttribute('fill-opacity', activeCount === 0 || x.classList.contains('d3-bin-active') ? '0.88' : '0.2'));
            statusEl.textContent = activeCount ? `Aktif Filtre: ${activeCount} aralık (%${Math.round((activeCount / bins.length) * 100)})` : 'Tüm aralıklar gösteriliyor';
          });
        });
        resetBtn.addEventListener('click', () => {
          bins.forEach(x => { x.classList.remove('d3-bin-active'); x.setAttribute('fill-opacity', '0.6'); });
          statusEl.textContent = 'Filtre sıfırlandı';
        });
      } else if (k === 'multi-line') {
        const lines = Array.from(svg.querySelectorAll('.d3-series-line'));
        svg.addEventListener('pointermove', e => {
          const pt = toSvgPt(e.clientX, e.clientY);
          const pct = Math.max(0, Math.min(100, Math.round(((pt.x - 64) / 826) * 100)));
          statusEl.textContent = `Endeks Konumu: %${pct} (= 100 taban)`;
          lines.forEach((ln, idx) => {
            ln.setAttribute('stroke-width', idx === Math.floor((pct / 34) % lines.length) ? '3.4' : '2.2');
          });
        });
        resetBtn.addEventListener('click', () => {
          lines.forEach(ln => ln.setAttribute('stroke-width', '2.6'));
          statusEl.textContent = 'Endeks sıfırlandı';
        });
      } else if (k === 'choropleth' || k === 'sunburst') {
        const targets = Array.from(svg.querySelectorAll('.d3-geo-poly, .d3-slice'));
        targets.forEach(t => {
          t.style.cursor = 'pointer';
          t.addEventListener('click', () => {
            if (k === 'choropleth' && t.getBBox) {
              const bb = t.getBBox();
              svg.setAttribute('viewBox', `${Math.max(0, bb.x - 40)} ${Math.max(0, bb.y - 30)} ${bb.width + 80} ${bb.height + 60}`);
            }
            statusEl.textContent = `Odak: ${t.getAttribute('data-label') || 'Bölge'} (${t.getAttribute('data-val') || ''})`;
          });
        });
        resetBtn.addEventListener('click', () => {
          svg.setAttribute('viewBox', '0 0 928 540');
          statusEl.textContent = 'Görünüm sıfırlandı';
        });
      } else {
        let scale = 1, tx = 0, ty = 0, dragging = false, prev = null;
        const innerGroup = svg.querySelector('.d3-geo-group') || svg.querySelector('.d3-area-poly');
        svg.addEventListener('wheel', e => {
          e.preventDefault();
          scale = Math.max(0.6, Math.min(3.5, scale + (e.deltaY < 0 ? 0.12 : -0.12)));
          svg.setAttribute('viewBox', `${(928 * (1 - 1 / scale)) / 2 + tx} ${(540 * (1 - 1 / scale)) / 2 + ty} ${(928 / scale).toFixed(1)} ${(540 / scale).toFixed(1)}`);
          statusEl.textContent = `Yakınlaştırma: ${scale.toFixed(2)}x`;
        }, { passive: false });
        svg.addEventListener('pointerdown', e => { dragging = true; prev = { x: e.clientX, y: e.clientY }; });
        svg.addEventListener('pointermove', e => {
          if (!dragging || !prev) return;
          tx -= (e.clientX - prev.x) * 0.7;
          ty -= (e.clientY - prev.y) * 0.7;
          prev = { x: e.clientX, y: e.clientY };
          if (innerGroup && k === 'geo-projection') {
            innerGroup.setAttribute('transform', `translate(${(-tx * 0.4).toFixed(1)}, ${(-ty * 0.4).toFixed(1)})`);
          } else {
            svg.setAttribute('viewBox', `${(928 * (1 - 1 / scale)) / 2 + tx} ${(540 * (1 - 1 / scale)) / 2 + ty} ${(928 / scale).toFixed(1)} ${(540 / scale).toFixed(1)}`);
          }
          statusEl.textContent = `Konum: (${Math.round(tx)}, ${Math.round(ty)}) · ${scale.toFixed(2)}x`;
        });
        winUpHandler = () => { dragging = false; prev = null; };
        window.addEventListener('pointerup', winUpHandler);
        resetBtn.addEventListener('click', () => {
          scale = 1; tx = 0; ty = 0;
          svg.setAttribute('viewBox', '0 0 928 540');
          if (innerGroup) innerGroup.removeAttribute('transform');
          statusEl.textContent = 'Görünüm sıfırlandı';
        });
      }
    }

    activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerleave', onLeave);
      if (winUpHandler) window.removeEventListener('pointerup', winUpHandler);
    };
  }

  return {
    renderThumbnailSVG,
    renderFullChartSVG,
    attachStageBehavior,
    resolveSvgVariables
  };
});
