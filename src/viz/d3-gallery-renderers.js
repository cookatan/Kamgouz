/* ============================================================================
 * Kamgouz — Observable @d3/gallery Yayın Kalitesinde SVG Motoru (v7.2)
 * ----------------------------------------------------------------------------
 * - 174 grafiğin tamamını IAYB.d3Adapter üzerinden gerçek verilerle çizer.
 * - Observable Plot / Mike Bostock / Edward Tufte yayın standartları:
 *   * Tableau 10 / Observable 10 dengeli renk paleti (tek seride steelblue)
 *   * Pürüzsüz RGB interpolasyonlu Sequential (YlGnBu) & Diverging (RdBu) skalalar
 *   * Gerçek d3.ticks benzeri "nice" yuvarlak eksen ölçekleri
 *   * Y ekseni üstte yatay (↑ Başlık), ince solid yatay grid, tabular-nums
 *   * Doğrudan veri etiketleri, renk skalası çubuğu, kontrast-duyarlı metin
 *   * Açık/koyu tema ve A4 PDF/rapor baskısı için eksiksiz değişken çözümleme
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

  // Observable @d3/gallery standard Tableau 10 palette (balanced, colorblind-aware)
  const OBS_PAL = [
    '#4E79A7', '#F28E2B', '#E15759', '#76B7B2', '#59A14F',
    '#EDC948', '#B07AA1', '#FF9DA7', '#9C755F', '#BAB0AC'
  ];
  const PRIMARY_STEEL = '#4E79A7';
  const ACCENT_AMBER = '#E15759';
  const ACCENT_ORANGE = '#F28E2B';
  const FONT_SANS = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

  // Continuous Sequential (YlGnBu / Observable Blues-Teal) & Diverging (RdBu) stops
  const SEQ_STOPS = [
    [240, 249, 232], [204, 235, 197], [168, 221, 181], [123, 204, 196],
    [78, 179, 211], [43, 140, 190], [8, 104, 172], [8, 64, 129]
  ];
  const DIV_STOPS = [
    [178, 24, 43], [214, 96, 77], [244, 165, 130], [247, 247, 247],
    [146, 197, 222], [67, 147, 195], [33, 102, 172]
  ];

  let activeCleanup = null;
  let uidSeq = 0;

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtNum(v) {
    if (!Number.isFinite(v)) return '0';
    const abs = Math.abs(v);
    if (abs >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
    if (abs >= 10000) return `${(v / 1000).toFixed(1)}k`;
    if (abs >= 1000) return Math.round(v).toLocaleString('tr-TR');
    if (abs >= 100 || Math.abs(v - Math.round(v)) < 1e-6) return Math.round(v).toString();
    if (abs >= 10) return Number(v.toFixed(1)).toString();
    return Number(v.toFixed(2)).toString();
  }

  function rgbToHex(r, g, b) {
    const c = x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
    return `#${c(r)}${c(g)}${c(b)}`;
  }

  function interpStops(stops, t) {
    const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5));
    const idx = u * (stops.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(stops.length - 1, i0 + 1);
    const f = idx - i0;
    const a = stops[i0], b = stops[i1];
    return rgbToHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  }

  function seqColor(t) {
    return interpStops(SEQ_STOPS, t);
  }

  function divColor(v) {
    // v in [-1, 1]
    return interpStops(DIV_STOPS, (Math.max(-1, Math.min(1, v)) + 1) / 2);
  }

  function contrastText(hex) {
    const h = String(hex || '#4E79A7').replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) || 0;
    const g = parseInt(h.slice(2, 4), 16) || 0;
    const b = parseInt(h.slice(4, 6), 16) || 0;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.56 ? '#111827' : '#F8FAFC';
  }

  function niceStep(span, count) {
    const raw = Math.abs(span) / Math.max(1, count);
    if (!Number.isFinite(raw) || raw === 0) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const err = raw / mag;
    if (err >= 7.5) return 10 * mag;
    if (err >= 3.5) return 5 * mag;
    if (err >= 1.5) return 2 * mag;
    return mag;
  }

  function niceTicks(minV, maxV, count) {
    if (!Number.isFinite(minV) || !Number.isFinite(maxV)) return [0, 1];
    if (minV === maxV) return [minV];
    const step = niceStep(maxV - minV, count || 5);
    const start = Math.ceil(minV / step - 1e-9) * step;
    const out = [];
    for (let v = start; v <= maxV + step * 1e-6 && out.length < 16; v += step) {
      out.push(Math.abs(v) < 1e-10 ? 0 : v);
    }
    return out.length ? out : [minV, maxV];
  }

  function niceExtent(arr, padPct, zeroFloor) {
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (Number.isFinite(v)) {
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
    }
    if (!Number.isFinite(mn)) return [0, 1];
    if (zeroFloor && mn > 0) mn = 0;
    if (mn === mx) return [mn - 1, mx + 1];
    const sp = (mx - mn) * (padPct ?? 0.06);
    const lo = zeroFloor && mn === 0 ? 0 : mn - sp;
    const hi = mx + sp;
    const step = niceStep(hi - lo, 5);
    return [
      zeroFloor && mn === 0 ? 0 : Math.floor(lo / step) * step,
      Math.ceil(hi / step) * step
    ];
  }

  function catmullRomPath(pts, closed) {
    if (!pts || pts.length < 2) return '';
    if (pts.length === 2) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
    const p = closed ? [pts[pts.length - 1]].concat(pts, [pts[0], pts[1]]) : [pts[0]].concat(pts, [pts[pts.length - 1]]);
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < p.length - 2; i++) {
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

  function getAdapter() {
    return globalThis.IAYB && globalThis.IAYB.d3Adapter;
  }

  // Continuous horizontal color bar legend (Observable Plot style)
  function renderColorRamp(x, y, width, stops, minLabel, maxLabel, title) {
    const gid = `d3ramp_${++uidSeq}`;
    const stopTags = stops.map((rgb, i) =>
      `<stop offset="${((i / (stops.length - 1)) * 100).toFixed(1)}%" stop-color="${rgbToHex(rgb[0], rgb[1], rgb[2])}"/>`
    ).join('');
    return `
      <defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="0">${stopTags}</linearGradient></defs>
      <g class="d3-color-ramp">
        ${title ? `<text x="${x}" y="${y - 4}" fill="var(--d3-muted, #8B929B)" font-size="9.5" font-weight="600" font-family="${FONT_SANS}">${esc(title)}</text>` : ''}
        <rect x="${x}" y="${y}" width="${width}" height="8" rx="2" fill="url(#${gid})" stroke="var(--d3-border, #232830)" stroke-width="0.6"/>
        <text x="${x}" y="${y + 18}" text-anchor="start" fill="var(--d3-muted, #8B929B)" font-size="9" font-family="${FONT_MONO}">${esc(minLabel)}</text>
        <text x="${x + width}" y="${y + 18}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="9" font-family="${FONT_MONO}">${esc(maxLabel)}</text>
      </g>`;
  }

  function frameSVG(w, h, inner, isFull, b, item, legendItems, extraDefs) {
    let header = '';
    let footer = '';
    if (isFull && b) {
      const titleText = (item && item.titleTR) ? item.titleTR : b.shortTitle;
      const subText = `${b.shortTitle} · n = ${b.n}${b.colsSummary ? ' · ' + b.colsSummary : ''}`;
      header += `<text x="28" y="27" fill="var(--d3-ink, #F2F2EE)" font-size="14.5" font-weight="700" letter-spacing="-0.01em" font-family="${FONT_SANS}">${esc(titleText)}</text>`;
      header += `<text x="28" y="43" fill="var(--d3-muted, #8B929B)" font-size="11" font-family="${FONT_SANS}">${esc(subText)}</text>`;

      if (legendItems && legendItems.length) {
        const items = legendItems.slice(0, 6);
        let lx = w - 28;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          const lbl = String(it.label).slice(0, 15);
          const tw = Math.min(126, lbl.length * 6.2 + 22);
          lx -= tw;
          if (lx < 320) break;
          header += `<rect x="${lx}" y="19" width="9" height="9" rx="2" fill="${it.color}"/>` +
            `<text x="${lx + 13}" y="27" fill="var(--d3-muted, #8B929B)" font-size="10.5" font-weight="500" font-family="${FONT_SANS}">${esc(lbl)}</text>`;
        }
      }
      footer = `<text x="28" y="${h - 10}" fill="var(--d3-muted, #8B929B)" fill-opacity="0.78" font-size="9.5" font-family="${FONT_SANS}">Kamgouz · Veri: ${esc(b.shortTitle)} (n=${b.n})</text>`;
    }

    return `<svg class="d3-svg" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(b ? b.subtitle : 'D3 Grafik')}">
      ${extraDefs ? `<defs>${extraDefs}</defs>` : ''}
      <rect width="${w}" height="${h}" rx="${isFull ? 8 : 6}" fill="var(--d3-bg, #13161A)"/>
      ${isFull ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="7.5" fill="none" stroke="var(--d3-border, #232830)"/>` : ''}
      ${header}
      ${inner}
      ${footer}
    </svg>`;
  }

  // Observable Plot style minimal axes: subtle solid horizontal gridlines, no heavy Y spine, top-left ↑ Y title
  function drawAxes(pad, w, h, isFull, xDomain, yDomain, xTitle, yTitle, opts) {
    opts = opts || {};
    let g = '';
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    if (yDomain) {
      const yT = niceTicks(yDomain[0], yDomain[1], isFull ? 5 : 3);
      yT.forEach(val => {
        const t = (val - yDomain[0]) / Math.max(1e-9, yDomain[1] - yDomain[0]);
        if (t < -0.01 || t > 1.01) return;
        const y = pad.t + ph * (1 - t);
        g += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${w - pad.r}" y2="${y.toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-width="${Math.abs(val) < 1e-9 ? 1 : 0.75}" stroke-opacity="${Math.abs(val) < 1e-9 ? 0.9 : 0.75}"/>`;
        g += `<text x="${pad.l - 8}" y="${(y + 3.2).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}" font-family="${FONT_MONO}">${fmtNum(val)}</text>`;
      });
    }

    if (xDomain) {
      const xT = niceTicks(xDomain[0], xDomain[1], isFull ? 6 : 3);
      xT.forEach(val => {
        const t = (val - xDomain[0]) / Math.max(1e-9, xDomain[1] - xDomain[0]);
        if (t < -0.01 || t > 1.01) return;
        const x = pad.l + pw * t;
        if (opts.vGrid) {
          g += `<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.65" stroke-opacity="0.6"/>`;
        }
        g += `<line x1="${x.toFixed(1)}" y1="${h - pad.b}" x2="${x.toFixed(1)}" y2="${h - pad.b + 4}" stroke="var(--d3-axis, #3A424F)" stroke-width="0.9"/>`;
        g += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}" font-family="${FONT_MONO}">${fmtNum(val)}</text>`;
      });
    }

    // Clean baseline only on X axis (Observable / Tufte standard)
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="var(--d3-axis, #3A424F)" stroke-width="1"/>`;

    if (isFull && yTitle) {
      g += `<text x="${pad.l}" y="${pad.t - 10}" text-anchor="start" fill="var(--d3-muted, #8B929B)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">↑ ${esc(yTitle)}</text>`;
    }
    if (isFull && xTitle) {
      g += `<text x="${w - pad.r}" y="${h - 24}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${esc(xTitle)} →</text>`;
    }
    return g;
  }

  // ---------------- GERÇEK VERİ ÇİZİM FONKSİYONLARI ----------------

  function renderScatter(w, h, pad, isFull, item, b) {
    const pts = b.points;
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const szDom = niceExtent(pts.map(p => p.size), 0);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const grpList = [...new Set(pts.map(p => p.g))].slice(0, 8);
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol, { vGrid: true });

    const maxPts = isFull ? pts.length : Math.min(pts.length, 140);
    const step = Math.max(1, Math.floor(pts.length / maxPts));
    const useShapes = item.id.includes('with-shapes');
    for (let i = 0; i < pts.length; i += step) {
      const p = pts[i];
      const cx = pad.l + ((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * pw;
      const cy = pad.t + ph * (1 - (p.y - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      const gi = Math.max(0, grpList.indexOf(p.g));
      const col = grpList.length <= 1 ? PRIMARY_STEEL : OBS_PAL[gi % OBS_PAL.length];
      let r = isFull ? 4.1 : 2.5;
      if (item.kind === 'bubble') {
        const st = (p.size - szDom[0]) / Math.max(1e-6, szDom[1] - szDom[0]);
        r = (isFull ? 4.5 : 2.2) + Math.sqrt(Math.max(0, st)) * (isFull ? 16 : 7.5);
      }
      const tip = `${b.gCol}: ${p.g} | ${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}`;
      if (useShapes && gi % 3 === 1) {
        inner += `<rect class="d3-mark" x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" fill="${col}" fill-opacity="0.78" stroke="var(--d3-bg, #13161A)" stroke-width="0.7" data-tip="${esc(tip)}"/>`;
      } else if (useShapes && gi % 3 === 2) {
        inner += `<polygon class="d3-mark" points="${cx.toFixed(1)},${(cy - r * 1.15).toFixed(1)} ${(cx + r * 1.1).toFixed(1)},${(cy + r).toFixed(1)} ${(cx - r * 1.1).toFixed(1)},${(cy + r).toFixed(1)}" fill="${col}" fill-opacity="0.78" stroke="var(--d3-bg, #13161A)" stroke-width="0.7" data-tip="${esc(tip)}"/>`;
      } else {
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="${item.kind === 'bubble' ? 0.52 : 0.76}" stroke="${item.kind === 'bubble' ? col : 'var(--d3-bg, #13161A)'}" stroke-width="${item.kind === 'bubble' ? 1.1 : 0.75}" data-tip="${esc(tip)}"/>`;
      }
    }
    if (item.id.includes('trendline') && pts.length > 2) {
      const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      let num = 0, denX = 0, denY = 0;
      pts.forEach(p => {
        num += (p.x - mx) * (p.y - my);
        denX += (p.x - mx) * (p.x - mx);
        denY += (p.y - my) * (p.y - my);
      });
      const sl = denX > 1e-9 ? num / denX : 0;
      const ic = my - sl * mx;
      const r2 = (denX > 1e-9 && denY > 1e-9) ? (num * num) / (denX * denY) : 0;
      const yStart = Math.max(yDom[0], Math.min(yDom[1], sl * xDom[0] + ic));
      const yEnd = Math.max(yDom[0], Math.min(yDom[1], sl * xDom[1] + ic));
      const sy1 = pad.t + ph * (1 - (yStart - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      const sy2 = pad.t + ph * (1 - (yEnd - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      inner += `<line x1="${pad.l}" y1="${sy1.toFixed(1)}" x2="${w - pad.r}" y2="${sy2.toFixed(1)}" stroke="${ACCENT_AMBER}" stroke-width="2" stroke-dasharray="6,3"/>`;
      if (isFull) {
        inner += `<text x="${w - pad.r - 4}" y="${Math.max(pad.t + 14, sy2 - 8).toFixed(1)}" text-anchor="end" fill="${ACCENT_AMBER}" font-size="10.5" font-weight="600" font-family="${FONT_MONO}">R² = ${r2.toFixed(3)}</text>`;
      }
    }
    const leg = grpList.map((g, idx) => ({ label: g, color: grpList.length <= 1 ? PRIMARY_STEEL : OBS_PAL[idx % OBS_PAL.length] }));
    return { inner, leg };
  }

  function renderHexOrContour(w, h, pad, isFull, item, b) {
    const pts = b.points;
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol, { vGrid: true });

    const cols = isFull ? 20 : 12, rows = isFull ? 11 : 7;
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
    pts.forEach(p => {
      const gx = Math.min(cols - 1, Math.max(0, Math.floor(((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * cols)));
      const gy = Math.min(rows - 1, Math.max(0, Math.floor((1 - (p.y - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0])) * rows)));
      grid[gy][gx]++;
    });
    const maxC = Math.max(1, ...grid.flat());

    if (item.kind === 'hexbin') {
      const rx = pw / cols, ry = ph / rows;
      const rad = Math.min(rx, ry) * 0.56;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cnt = grid[r][c];
          if (!cnt) continue;
          const cx = pad.l + (c + 0.5 + (r % 2 ? 0.28 : -0.14)) * rx;
          const cy = pad.t + (r + 0.5) * ry;
          const col = seqColor(0.15 + 0.85 * (cnt / maxC));
          const hexPts = Array.from({ length: 6 }, (_, k) => {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
          }).join(' ');
          inner += `<polygon class="d3-mark" points="${hexPts}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="Hücre (${c + 1},${r + 1}) | Gözlem: ${cnt}"/>`;
        }
      }
    } else {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cnt = grid[r][c];
          if (!cnt) continue;
          const cx = pad.l + (c + 0.5) * (pw / cols);
          const cy = pad.t + (r + 0.5) * (ph / rows);
          const u = cnt / maxC;
          const rad = Math.min(pw / cols, ph / rows) * (0.65 + u * 0.95);
          const col = seqColor(0.2 + 0.8 * u);
          inner += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-opacity="0.65" stroke-width="1"/>`;
        }
      }
      pts.slice(0, isFull ? 260 : 90).forEach(p => {
        const cx = pad.l + ((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * pw;
        const cy = pad.t + ph * (1 - (p.y - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 2.4 : 1.5}" fill="var(--d3-ink, #F2F2EE)" fill-opacity="0.65" data-tip="${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}"/>`;
      });
    }
    if (isFull) {
      inner += renderColorRamp(w - pad.r - 150, pad.t - 22, 150, SEQ_STOPS, '1', String(maxC), 'Gözlem Yoğunluğu');
    }
    return { inner, leg: [] };
  }

  function renderVoronoiOrDelaunay(w, h, pad, isFull, item, b) {
    const pts = b.points.slice(0, isFull ? 60 : 30);
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const coords = pts.map((p, idx) => ({
      x: pad.l + ((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * pw,
      y: pad.t + ph * (1 - (p.y - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0])),
      g: p.g, rawX: p.x, rawY: p.y, idx
    }));
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol);
    for (let i = 0; i < coords.length; i++) {
      const dists = [];
      for (let j = 0; j < coords.length; j++) {
        if (i === j) continue;
        const dx = coords[i].x - coords[j].x, dy = coords[i].y - coords[j].y;
        dists.push({ j, d: dx * dx + dy * dy });
      }
      dists.sort((a, b2) => a.d - b2.d);
      dists.slice(0, 3).forEach(nb => {
        if (nb.j > i) {
          inner += `<line x1="${coords[i].x.toFixed(1)}" y1="${coords[i].y.toFixed(1)}" x2="${coords[nb.j].x.toFixed(1)}" y2="${coords[nb.j].y.toFixed(1)}" stroke="${PRIMARY_STEEL}" stroke-opacity="0.38" stroke-width="0.9"/>`;
        }
      });
    }
    const grpList = [...new Set(coords.map(c => c.g))];
    coords.forEach(c => {
      const col = OBS_PAL[Math.max(0, grpList.indexOf(c.g)) % OBS_PAL.length];
      inner += `<circle class="d3-mark" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isFull ? 3.8 : 2.3}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${b.xCol}: ${fmtNum(c.rawX)} | ${b.yCol}: ${fmtNum(c.rawY)}"/>`;
    });
    return { inner, leg: grpList.slice(0, 5).map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderSPLOM(w, h, pad, isFull, item, b) {
    const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, isFull ? 4 : 3);
    const k = cols.length;
    const samples = globalThis.IAYB.samples;
    const rows = samples[b.sampleKey]?.rows || [];
    const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 5);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cellW = pw / k, cellH = ph / k;
    const gap = isFull ? 10 : 5;
    let inner = '';

    const colVals = cols.map(c => rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))));
    const colExt = colVals.map(arr => niceExtent(arr.filter(Number.isFinite), 0.04));

    for (let r = 0; r < k; r++) {
      for (let c = 0; c < k; c++) {
        const x0 = pad.l + c * cellW + gap / 2;
        const y0 = pad.t + r * cellH + gap / 2;
        const cw = cellW - gap, ch = cellH - gap;
        inner += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="2" fill="none" stroke="var(--d3-border, #262D38)" stroke-width="0.8"/>`;
        if (r === c) {
          inner += `<text x="${(x0 + 7).toFixed(1)}" y="${(y0 + 15).toFixed(1)}" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 10.5 : 7.5}" font-weight="600" font-family="${FONT_SANS}">${esc(cols[c].slice(0, 14))}</text>`;
          const valid = colVals[c].filter(Number.isFinite);
          const bins = 9;
          const cnts = new Array(bins).fill(0);
          valid.forEach(v => {
            const bi = Math.min(bins - 1, Math.max(0, Math.floor(((v - colExt[c][0]) / Math.max(1e-9, colExt[c][1] - colExt[c][0])) * bins)));
            cnts[bi]++;
          });
          const mx = Math.max(1, ...cnts);
          cnts.forEach((cnt, bi) => {
            const bh = (cnt / mx) * (ch - 26);
            const bw = (cw - 12) / bins;
            inner += `<rect x="${(x0 + 6 + bi * bw).toFixed(1)}" y="${(y0 + ch - 4 - bh).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${bh.toFixed(1)}" fill="${PRIMARY_STEEL}" fill-opacity="0.72"/>`;
          });
        } else {
          const step = Math.max(1, Math.floor(rows.length / (isFull ? 95 : 38)));
          for (let i = 0; i < rows.length; i += step) {
            const xv = colVals[c][i], yv = colVals[r][i];
            if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
            const px = x0 + 4 + ((xv - colExt[c][0]) / Math.max(1e-9, colExt[c][1] - colExt[c][0])) * (cw - 8);
            const py = y0 + 4 + (1 - (yv - colExt[r][0]) / Math.max(1e-9, colExt[r][1] - colExt[r][0])) * (ch - 8);
            const gi = Math.max(0, grpList.indexOf(String(rows[i][b.gCol] ?? 'Tümü')));
            inner += `<circle class="d3-mark" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isFull ? 2.3 : 1.4}" fill="${OBS_PAL[gi % OBS_PAL.length]}" fill-opacity="0.75" data-tip="${cols[c]}: ${fmtNum(xv)} | ${cols[r]}: ${fmtNum(yv)}"/>`;
          }
        }
      }
    }
    return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderDistribution(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const allVals = b.points.map(p => p.x).filter(Number.isFinite);
    const xDom = niceExtent(allVals, 0.04);

    if (item.kind === 'qq') {
      const sorted = allVals.slice().sort((a, c) => a - c);
      const adapter = getAdapter();
      const qDom = [-3, 3];
      const yDom = niceExtent(sorted, 0.05);
      let inner = drawAxes(pad, w, h, isFull, qDom, yDom, 'Teorik Normal Z-Skoru', b.xCol, { vGrid: true });
      const meanV = sorted.reduce((s, v) => s + v, 0) / Math.max(1, sorted.length);
      const sdV = Math.sqrt(sorted.reduce((s, v) => s + (v - meanV) * (v - meanV), 0) / Math.max(1, sorted.length - 1)) || 1;
      const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      const xFn = z => pad.l + ((z - qDom[0]) / (qDom[1] - qDom[0])) * pw;
      const y1 = Math.max(yDom[0], Math.min(yDom[1], meanV + qDom[0] * sdV));
      const y2 = Math.max(yDom[0], Math.min(yDom[1], meanV + qDom[1] * sdV));
      inner += `<line x1="${xFn(qDom[0]).toFixed(1)}" y1="${yFn(y1).toFixed(1)}" x2="${xFn(qDom[1]).toFixed(1)}" y2="${yFn(y2).toFixed(1)}" stroke="${ACCENT_AMBER}" stroke-dasharray="5,3" stroke-width="1.6"/>`;
      const step = Math.max(1, Math.floor(sorted.length / (isFull ? 160 : 65)));
      for (let i = 0; i < sorted.length; i += step) {
        const z = adapter.normInv((i + 0.5) / sorted.length);
        inner += `<circle class="d3-mark" cx="${xFn(z).toFixed(1)}" cy="${yFn(sorted[i]).toFixed(1)}" r="${isFull ? 3.4 : 2.1}" fill="${PRIMARY_STEEL}" fill-opacity="0.82" stroke="var(--d3-bg, #13161A)" stroke-width="0.6" data-tip="Z: ${z.toFixed(2)} | ${b.xCol}: ${fmtNum(sorted[i])}"/>`;
      }
      return { inner, leg: [{ label: b.xCol, color: PRIMARY_STEEL }, { label: 'Normal Referans', color: ACCENT_AMBER }] };
    }

    if (item.kind === 'histogram' || item.kind === 'kde') {
      const bins = isFull ? 22 : 14;
      const cnts = new Array(bins).fill(0);
      allVals.forEach(v => {
        const bi = Math.min(bins - 1, Math.max(0, Math.floor(((v - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * bins)));
        cnts[bi]++;
      });
      const maxC = Math.max(1, ...cnts);
      const yDom = niceExtent([0, maxC], 0.06, true);
      let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, item.kind === 'kde' ? 'Yoğunluk' : 'Frekans (n)');
      const bw = pw / bins;
      if (item.kind === 'histogram') {
        cnts.forEach((cnt, i) => {
          const bh = (cnt / Math.max(1e-9, yDom[1])) * ph;
          const x = pad.l + i * bw;
          const y = pad.t + ph - bh;
          const lo = xDom[0] + (i / bins) * (xDom[1] - xDom[0]);
          const hi = xDom[0] + ((i + 1) / bins) * (xDom[1] - xDom[0]);
          inner += `<rect class="d3-mark" x="${(x + 0.6).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 1.2).toFixed(1)}" height="${bh.toFixed(1)}" fill="${PRIMARY_STEEL}" fill-opacity="0.82" data-tip="${fmtNum(lo)}–${fmtNum(hi)} | n = ${cnt}"/>`;
        });
        const meanV = allVals.reduce((s, v) => s + v, 0) / Math.max(1, allVals.length);
        const mx = pad.l + ((meanV - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * pw;
        inner += `<line x1="${mx.toFixed(1)}" y1="${pad.t}" x2="${mx.toFixed(1)}" y2="${pad.t + ph}" stroke="${ACCENT_AMBER}" stroke-width="1.5" stroke-dasharray="4,3"/>`;
        if (isFull) {
          inner += `<text x="${(mx + 6).toFixed(1)}" y="${pad.t + 13}" fill="${ACCENT_AMBER}" font-size="10" font-weight="600" font-family="${FONT_MONO}">x̄ = ${fmtNum(meanV)}</text>`;
        }
      }
      const groups = b.groups.slice(0, item.kind === 'kde' ? 4 : 1);
      groups.forEach((grp, gi) => {
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const pts = grp.kde.map(p => ({
          x: pad.l + ((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * pw,
          y: pad.t + ph * (1 - (p.y / maxK) * 0.9)
        }));
        const dLine = catmullRomPath(pts, false);
        const col = item.kind === 'kde' ? OBS_PAL[gi % OBS_PAL.length] : ACCENT_ORANGE;
        if (item.kind === 'kde') {
          const dArea = `${dLine} L${pts[pts.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${pts[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z`;
          inner += `<path d="${dArea}" fill="${col}" fill-opacity="0.18"/>`;
        }
        inner += `<path d="${dLine}" fill="none" stroke="${col}" stroke-width="${isFull ? 2 : 1.5}"/>`;
      });
      return { inner, leg: b.groups.slice(0, item.kind === 'kde' ? 4 : 1).map((g, i) => ({ label: g.name, color: item.kind === 'kde' ? OBS_PAL[i] : PRIMARY_STEEL })) };
    }

    if (item.kind === 'ridgeline') {
      const grps = b.groups.slice(0, 6);
      const localPad = isFull ? { ...pad, l: Math.max(pad.l, 96) } : pad;
      const lpw = w - localPad.l - localPad.r;
      let inner = drawAxes(localPad, w, h, isFull, xDom, null, b.xCol, null);
      const rowH = ph / Math.max(1, grps.length);
      grps.forEach((grp, gi) => {
        const baseY = localPad.t + (gi + 0.92) * rowH;
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const col = OBS_PAL[gi % OBS_PAL.length];
        const pts = grp.kde.map(p => ({
          x: localPad.l + ((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * lpw,
          y: baseY - (p.y / maxK) * (rowH * 1.25)
        }));
        const dLine = catmullRomPath(pts, false);
        const dArea = `${dLine} L${pts[pts.length - 1].x.toFixed(1)},${baseY.toFixed(1)} L${pts[0].x.toFixed(1)},${baseY.toFixed(1)} Z`;
        inner += `<line x1="${localPad.l}" y1="${baseY.toFixed(1)}" x2="${w - localPad.r}" y2="${baseY.toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.7"/>`;
        inner += `<path class="d3-mark" d="${dArea}" fill="${col}" fill-opacity="0.34" stroke="${col}" stroke-width="1.6" data-tip="${grp.name} | Medyan: ${fmtNum(grp.q.med)} | n=${grp.values.length}"/>`;
        if (isFull) {
          inner += `<text x="${localPad.l - 10}" y="${(baseY - 3).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="500" font-family="${FONT_SANS}">${esc(grp.name.slice(0, 14))}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    // Boxplot, Violin, Beeswarm
    const grps = b.groups.slice(0, 7);
    let inner = drawAxes(pad, w, h, isFull, null, xDom, b.gCol, b.xCol);
    const bandW = pw / Math.max(1, grps.length);
    grps.forEach((grp, gi) => {
      const cx = pad.l + (gi + 0.5) * bandW;
      const col = grps.length <= 1 ? PRIMARY_STEEL : OBS_PAL[gi % OBS_PAL.length];
      const yFn = v => pad.t + ph * (1 - (v - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0]));
      const q = grp.q;

      if (item.kind === 'violin') {
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const halfW = Math.min(bandW * 0.38, 40);
        const rightPts = grp.kde.map(p => ({ x: cx + (p.y / maxK) * halfW, y: yFn(p.x) }));
        const leftPts = grp.kde.slice().reverse().map(p => ({ x: cx - (p.y / maxK) * halfW, y: yFn(p.x) }));
        const dViolin = catmullRomPath(rightPts.concat(leftPts), true);
        inner += `<path class="d3-mark" d="${dViolin}" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.4" data-tip="${grp.name} | Medyan: ${fmtNum(q.med)} | IQR: ${fmtNum(q.iqr)} | n=${grp.values.length}"/>`;
      }
      if (item.kind === 'beeswarm') {
        grp.values.slice(0, isFull ? 70 : 28).forEach((v, vi) => {
          const jitter = (((vi * 37) % 19) - 9) * (bandW * 0.028);
          inner += `<circle class="d3-mark" cx="${(cx + jitter).toFixed(1)}" cy="${yFn(v).toFixed(1)}" r="${isFull ? 3.2 : 2}" fill="${col}" fill-opacity="0.82" stroke="var(--d3-bg, #13161A)" stroke-width="0.6" data-tip="${grp.name} | ${b.xCol}: ${fmtNum(v)}"/>`;
        });
      } else {
        const bw = Math.min(bandW * 0.44, item.kind === 'violin' ? 10 : 38);
        const capW = bw * 0.48;
        inner += `<line x1="${cx.toFixed(1)}" y1="${yFn(q.max).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yFn(q.min).toFixed(1)}" stroke="${col}" stroke-width="1.3"/>`;
        inner += `<line x1="${(cx - capW / 2).toFixed(1)}" y1="${yFn(q.max).toFixed(1)}" x2="${(cx + capW / 2).toFixed(1)}" y2="${yFn(q.max).toFixed(1)}" stroke="${col}" stroke-width="1.3"/>`;
        inner += `<line x1="${(cx - capW / 2).toFixed(1)}" y1="${yFn(q.min).toFixed(1)}" x2="${(cx + capW / 2).toFixed(1)}" y2="${yFn(q.min).toFixed(1)}" stroke="${col}" stroke-width="1.3"/>`;
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${yFn(q.q3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, yFn(q.q1) - yFn(q.q3)).toFixed(1)}" rx="1.5" fill="${col}" fill-opacity="${item.kind === 'violin' ? 0.85 : 0.32}" stroke="${col}" stroke-width="1.5" data-tip="${grp.name} | Q1:${fmtNum(q.q1)} Med:${fmtNum(q.med)} Q3:${fmtNum(q.q3)} (n=${grp.values.length})"/>`;
        inner += `<line x1="${(cx - bw / 2).toFixed(1)}" y1="${yFn(q.med).toFixed(1)}" x2="${(cx + bw / 2).toFixed(1)}" y2="${yFn(q.med).toFixed(1)}" stroke="var(--d3-ink, #F2F2EE)" stroke-width="2.2"/>`;
        q.outliers.slice(0, 8).forEach(ov => {
          inner += `<circle cx="${cx.toFixed(1)}" cy="${yFn(ov).toFixed(1)}" r="2.5" fill="none" stroke="${col}" stroke-width="1.2"/>`;
        });
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 7.8}" font-family="${FONT_SANS}">${esc(grp.name.slice(0, 12))}</text>`;
    });
    return { inner, leg: [] };
  }

  function renderBars(w, h, pad, isFull, item, b) {
    const bars = b.bars.slice(0, isFull ? 12 : 8);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    if (item.kind === 'diverging-bar') {
      const meanAll = bars.reduce((s, r) => s + r.value, 0) / Math.max(1, bars.length);
      const devs = bars.map(r => ({ label: r.label, val: r.value - meanAll })).sort((a, c) => c.val - a.val);
      const maxAbs = Math.max(1e-6, ...devs.map(d => Math.abs(d.val))) * 1.15;
      const zeroX = pad.l + pw / 2;
      let inner = drawAxes(pad, w, h, isFull, [-maxAbs, maxAbs], null, `${b.yCol} (Ortalamadan Sapma)`, null, { vGrid: true });
      inner += `<line x1="${zeroX.toFixed(1)}" y1="${pad.t}" x2="${zeroX.toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-ink, #F2F2EE)" stroke-opacity="0.55" stroke-width="1"/>`;
      const rowH = ph / Math.max(1, devs.length);
      devs.forEach((d, i) => {
        const y = pad.t + i * rowH + rowH * 0.18;
        const bh = Math.max(4, rowH * 0.64);
        const bw = (Math.abs(d.val) / maxAbs) * (pw * 0.48);
        const x = d.val >= 0 ? zeroX : zeroX - bw;
        const col = d.val >= 0 ? PRIMARY_STEEL : ACCENT_AMBER;
        inner += `<rect class="d3-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${col}" fill-opacity="0.88" data-tip="${d.label} | Sapma: ${d.val >= 0 ? '+' : ''}${fmtNum(d.val)}"/>`;
        if (isFull) {
          inner += `<text x="${(d.val >= 0 ? zeroX - 8 : zeroX + 8).toFixed(1)}" y="${(y + bh * 0.72).toFixed(1)}" text-anchor="${d.val >= 0 ? 'end' : 'start'}" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-family="${FONT_SANS}">${esc(d.label.slice(0, 16))}</text>`;
          inner += `<text x="${(d.val >= 0 ? x + bw + 5 : x - 5).toFixed(1)}" y="${(y + bh * 0.72).toFixed(1)}" text-anchor="${d.val >= 0 ? 'start' : 'end'}" fill="var(--d3-muted, #8B929B)" font-size="9.5" font-family="${FONT_MONO}">${d.val >= 0 ? '+' : ''}${fmtNum(d.val)}</text>`;
        }
      });
      return { inner, leg: [{ label: 'Ortalama Üstü', color: PRIMARY_STEEL }, { label: 'Ortalama Altı', color: ACCENT_AMBER }] };
    }

    if (item.kind === 'barh' || item.kind === 'dot-plot') {
      const sorted = bars.slice().sort((a, c) => c.value - a.value);
      const localPad = isFull ? { ...pad, l: Math.max(pad.l, 112), r: Math.max(pad.r, 52) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const xDom = niceExtent([0, ...sorted.map(r => r.value)], 0.08, true);
      let inner = drawAxes(localPad, w, h, isFull, xDom, null, b.yCol, null, { vGrid: true });
      const rowH = ph / Math.max(1, sorted.length);
      sorted.forEach((r, i) => {
        const cy = localPad.t + (i + 0.5) * rowH;
        const bw = (r.value / Math.max(1e-9, xDom[1])) * lpw;
        if (item.kind === 'dot-plot') {
          inner += `<line x1="${localPad.l}" y1="${cy.toFixed(1)}" x2="${(localPad.l + bw).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="var(--d3-axis, #3A424F)" stroke-width="1.2"/>`;
          inner += `<circle class="d3-mark" cx="${(localPad.l + bw).toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 4.8 : 3}" fill="${PRIMARY_STEEL}" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        } else {
          const bh = Math.max(4, rowH * 0.66);
          inner += `<rect class="d3-mark" x="${localPad.l}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${PRIMARY_STEEL}" fill-opacity="0.88" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        }
        if (isFull) {
          inner += `<text x="${localPad.l - 8}" y="${(cy + 3.5).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-family="${FONT_SANS}">${esc(r.label.slice(0, 16))}</text>`;
          inner += `<text x="${(localPad.l + bw + (item.kind === 'dot-plot' ? 9 : 6)).toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="start" fill="var(--d3-muted, #8B929B)" font-size="9.5" font-family="${FONT_MONO}">${fmtNum(r.value)}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    if (item.kind === 'grouped-bar' || item.kind === 'stacked-bar' || item.kind === 'marimekko') {
      const subKeys = [...new Set(bars.flatMap(r => r.subs.map(s => s.key)))].slice(0, 5);
      const maxTot = Math.max(1, ...bars.map(r => r.count));
      const yDom = item.kind === 'marimekko' ? [0, 100] : niceExtent([0, maxTot], 0.08, true);
      let inner = drawAxes(pad, w, h, isFull, null, yDom, b.gCol, item.kind === 'marimekko' ? 'Oran (%)' : 'Gözlem Sayısı (n)');
      const totAll = Math.max(1, bars.reduce((s, r) => s + r.count, 0));
      let xCur = pad.l;
      bars.forEach((r) => {
        const bw = item.kind === 'marimekko' ? (r.count / totAll) * pw : pw / Math.max(1, bars.length);
        let yBase = pad.t + ph;
        r.subs.forEach((s) => {
          const si = Math.max(0, subKeys.indexOf(s.key));
          const col = OBS_PAL[si % OBS_PAL.length];
          if (item.kind === 'grouped-bar') {
            const sbw = Math.max(2, (bw * 0.76) / Math.max(1, subKeys.length));
            const bh = (s.count / Math.max(1e-9, yDom[1])) * ph;
            const bx = xCur + bw * 0.12 + si * sbw;
            inner += `<rect class="d3-mark" x="${bx.toFixed(1)}" y="${(pad.t + ph - bh).toFixed(1)}" width="${Math.max(1.5, sbw - 1.5).toFixed(1)}" height="${bh.toFixed(1)}" rx="1" fill="${col}" fill-opacity="0.9" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          } else {
            const bh = item.kind === 'marimekko' ? (s.count / Math.max(1, r.count)) * ph : (s.count / Math.max(1e-9, yDom[1])) * ph;
            yBase -= bh;
            inner += `<rect class="d3-mark" x="${(xCur + 2).toFixed(1)}" y="${yBase.toFixed(1)}" width="${Math.max(2, bw - 4).toFixed(1)}" height="${bh.toFixed(1)}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          }
        });
        inner += `<text x="${(xCur + bw / 2).toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}" font-family="${FONT_SANS}">${esc(r.label.slice(0, 10))}</text>`;
        xCur += bw;
      });
      return { inner, leg: subKeys.map((sk, i) => ({ label: sk, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Dikey Çubuk & Lolipop — Observable steelblue single-series standard + direct value labels
    const yDom = niceExtent([0, ...bars.map(r => r.value)], 0.1, true);
    let inner = drawAxes(pad, w, h, isFull, null, yDom, b.gCol, b.yCol);
    const colW = pw / Math.max(1, bars.length);
    bars.forEach((r, i) => {
      const cx = pad.l + (i + 0.5) * colW;
      const bh = (r.value / Math.max(1e-9, yDom[1])) * ph;
      const y = pad.t + ph - bh;
      if (item.kind === 'lollipop') {
        inner += `<line x1="${cx.toFixed(1)}" y1="${(pad.t + ph).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--d3-axis, #3A424F)" stroke-width="1.6"/>`;
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="${isFull ? 5.5 : 3.4}" fill="${PRIMARY_STEEL}" stroke="var(--d3-bg, #13161A)" stroke-width="1" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      } else {
        const bw = Math.min(54, Math.max(6, colW * 0.68));
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${PRIMARY_STEEL}" fill-opacity="0.88" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      }
      if (isFull && colW >= 42) {
        inner += `<text x="${cx.toFixed(1)}" y="${(y - (item.kind === 'lollipop' ? 10 : 6)).toFixed(1)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="9.5" font-family="${FONT_MONO}">${fmtNum(r.value)}</text>`;
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}" font-family="${FONT_SANS}">${esc(r.label.slice(0, 10))}</text>`;
    });
    return { inner, leg: [] };
  }

  function renderLinesAndAreas(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const sd = b.seriesData;
    const pts = sd.pts;

    if (item.kind === 'candlestick') {
      const ohlc = sd.ohlc.slice(0, 28);
      const yDom = niceExtent(ohlc.flatMap(d => [d.high, d.low]), 0.06);
      let inner = drawAxes(pad, w, h, isFull, [1, ohlc.length], yDom, '5-Günlük Dönem', sd.colName);
      const cw = pw / Math.max(1, ohlc.length);
      const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      ohlc.forEach((d, i) => {
        const cx = pad.l + (i + 0.5) * cw;
        const up = d.close >= d.open;
        const col = up ? '#2E8B57' : '#D64545';
        const yTop = yFn(Math.max(d.open, d.close));
        const yBot = yFn(Math.min(d.open, d.close));
        inner += `<line x1="${cx.toFixed(1)}" y1="${yFn(d.high).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yFn(d.low).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
        inner += `<rect class="d3-mark" x="${(cx - cw * 0.28).toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(2.5, cw * 0.56).toFixed(1)}" height="${Math.max(2, yBot - yTop).toFixed(1)}" fill="${col}" data-tip="${d.xLabel} | Açılış:${fmtNum(d.open)} Kapanış:${fmtNum(d.close)} [${fmtNum(d.low)}–${fmtNum(d.high)}]"/>`;
      });
      return { inner, leg: [{ label: 'Artış', color: '#2E8B57' }, { label: 'Düşüş', color: '#D64545' }] };
    }

    if (item.kind === 'slope' || item.kind === 'bump') {
      const cols = (b.cols && b.cols.length >= 2 ? b.cols : [b.xCol, b.yCol]).slice(0, item.kind === 'slope' ? 2 : 4);
      const bars = b.bars.slice(0, 6);
      const samples = globalThis.IAYB.samples;
      const rows = samples[b.sampleKey]?.rows || [];
      const series = bars.map((br, bi) => {
        const sub = rows.filter(r => String(r[b.gCol] ?? '') === br.label);
        const vals = cols.map(c => {
          const arr = sub.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite);
          return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : br.value;
        });
        return { name: br.label, vals, color: OBS_PAL[bi % OBS_PAL.length] };
      });
      const localPad = isFull ? { ...pad, r: Math.max(pad.r, 92) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const yDom = niceExtent(series.flatMap(s => s.vals), 0.08);
      let inner = drawAxes(localPad, w, h, isFull, null, yDom, null, 'Grup Ortalaması');
      const xFn = ci => localPad.l + (ci / Math.max(1, cols.length - 1)) * lpw;
      const yFn = v => localPad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      cols.forEach((c, ci) => {
        inner += `<line x1="${xFn(ci).toFixed(1)}" y1="${localPad.t}" x2="${xFn(ci).toFixed(1)}" y2="${h - localPad.b}" stroke="var(--d3-grid, #242B35)" stroke-width="1"/>`;
        inner += `<text x="${xFn(ci).toFixed(1)}" y="${h - localPad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 8}" font-weight="600" font-family="${FONT_SANS}">${esc(c)}</text>`;
      });
      series.forEach(s => {
        const linePts = s.vals.map((v, ci) => ({ x: xFn(ci), y: yFn(v) }));
        inner += `<path d="${catmullRomPath(linePts, false)}" fill="none" stroke="${s.color}" stroke-width="${isFull ? 2.2 : 1.5}"/>`;
        linePts.forEach((pt, ci) => {
          inner += `<circle class="d3-mark" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isFull ? 4 : 2.5}" fill="${s.color}" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="${s.name} | ${cols[ci]}: ${fmtNum(s.vals[ci])}"/>`;
        });
        if (isFull && linePts.length) {
          const last = linePts[linePts.length - 1];
          inner += `<text x="${(last.x + 8).toFixed(1)}" y="${(last.y + 3.5).toFixed(1)}" fill="${s.color}" font-size="10" font-weight="600" font-family="${FONT_SANS}">${esc(s.name.slice(0, 11))}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    if (item.kind === 'sparkline') {
      const cols = ['Ozone', 'Temp', 'Wind', 'Solar'];
      let inner = '';
      const localPad = isFull ? { ...pad, l: 76, r: 58 } : pad;
      const lpw = w - localPad.l - localPad.r;
      const rowH = ph / cols.length;
      cols.forEach((cname, ci) => {
        const vals = pts.map(p => Number.isFinite(p[cname]) ? p[cname] : p.y);
        const yDom = niceExtent(vals, 0.08);
        const y0 = localPad.t + ci * rowH + 6;
        const ch = rowH - 16;
        const lPts = vals.map((v, i) => ({
          x: localPad.l + (i / Math.max(1, vals.length - 1)) * lpw,
          y: y0 + ch * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]))
        }));
        const col = OBS_PAL[ci % OBS_PAL.length];
        inner += `<line x1="${localPad.l}" y1="${(y0 + ch).toFixed(1)}" x2="${w - localPad.r}" y2="${(y0 + ch).toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.6"/>`;
        inner += `<path d="${catmullRomPath(lPts, false)}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
        const last = lPts[lPts.length - 1];
        if (last) {
          inner += `<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="2.8" fill="${col}"/>`;
        }
        if (isFull) {
          inner += `<text x="${localPad.l - 10}" y="${(y0 + ch / 2 + 3).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${cname}</text>`;
          if (last) inner += `<text x="${w - localPad.r + 8}" y="${(last.y + 3).toFixed(1)}" fill="${col}" font-size="10" font-family="${FONT_MONO}">${fmtNum(vals[vals.length - 1])}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    if (item.kind === 'multi-line' && item.id.includes('parallel')) {
      const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, 5);
      const samples = globalThis.IAYB.samples;
      const rows = samples[b.sampleKey]?.rows || [];
      const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 5);
      const exts = cols.map(c => niceExtent(rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite), 0.02));
      let inner = '';
      cols.forEach((c, ci) => {
        const x = pad.l + (ci / Math.max(1, cols.length - 1)) * pw;
        inner += `<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-axis, #3A424F)" stroke-width="1"/>`;
        if (isFull) {
          inner += `<text x="${x.toFixed(1)}" y="${pad.t - 8}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="9" font-family="${FONT_MONO}">${fmtNum(exts[ci][1])}</text>`;
        }
        inner += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 10 : 7.8}" font-weight="600" font-family="${FONT_SANS}">${esc(c.slice(0, 11))}</text>`;
      });
      const step = Math.max(1, Math.floor(rows.length / (isFull ? 80 : 32)));
      for (let i = 0; i < rows.length; i += step) {
        const r = rows[i];
        const lPts = cols.map((c, ci) => {
          const v = Number(String(r[c] ?? '').replace(',', '.'));
          const t = Number.isFinite(v) ? (v - exts[ci][0]) / Math.max(1e-9, exts[ci][1] - exts[ci][0]) : 0.5;
          return { x: pad.l + (ci / Math.max(1, cols.length - 1)) * pw, y: pad.t + ph * (1 - t) };
        });
        const gi = Math.max(0, grpList.indexOf(String(r[b.gCol] ?? 'Tümü')));
        inner += `<path class="d3-mark" d="${catmullRomPath(lPts, false)}" fill="none" stroke="${OBS_PAL[gi % OBS_PAL.length]}" stroke-opacity="0.42" stroke-width="${isFull ? 1.4 : 0.95}" data-tip="${b.gCol}: ${r[b.gCol]} | ${cols[0]}: ${r[cols[0]]}"/>`;
      }
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Çoklu Zaman Serisi (tech_stocks, industry_unemployment vb.)
    if (sd.multiSeries && sd.multiSeries.length >= 2 && (item.kind === 'multi-line' || item.kind === 'stacked-area' || item.kind === 'streamgraph' || item.kind === 'horizon' || item.kind === 'band')) {
      const series = sd.multiSeries;
      const nSteps = Math.max(2, series[0].pts.length);
      const xFn = i => pad.l + (i / (nSteps - 1)) * pw;

      if (item.kind === 'stacked-area' || item.kind === 'streamgraph') {
        const isNorm = item.id.includes('normalized');
        const isStream = item.kind === 'streamgraph';
        const totals = Array.from({ length: nSteps }, (_, i) => series.reduce((s, sr) => s + Math.max(0, sr.pts[i]?.y || 0), 0));
        const maxTot = isNorm ? 100 : Math.max(1, ...totals);
        const yDom = isStream ? [-maxTot * 0.55, maxTot * 0.55] : [0, maxTot];
        let inner = drawAxes(pad, w, h, isFull, [1, nSteps], yDom, sd.timeCol || 'Dönem', isNorm ? 'Pay (%)' : sd.colName);
        const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
        const cum = new Array(nSteps).fill(0);
        if (isStream) {
          for (let i = 0; i < nSteps; i++) cum[i] = -totals[i] / 2;
        }
        series.forEach((sr, si) => {
          const col = OBS_PAL[si % OBS_PAL.length];
          const bot = [];
          const top = [];
          for (let i = 0; i < nSteps; i++) {
            const rawV = Math.max(0, sr.pts[i]?.y || 0);
            const v = isNorm ? (rawV / Math.max(1e-9, totals[i])) * 100 : rawV;
            bot.push({ x: xFn(i), y: yFn(cum[i]) });
            cum[i] += v;
            top.push({ x: xFn(i), y: yFn(cum[i]) });
          }
          const dArea = `${catmullRomPath(top, false)} L${bot[bot.length - 1].x.toFixed(1)},${bot[bot.length - 1].y.toFixed(1)} ${bot.slice().reverse().map(p => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} Z`;
          inner += `<path class="d3-mark" d="${dArea}" fill="${col}" fill-opacity="0.72" stroke="var(--d3-bg, #13161A)" stroke-width="0.7" data-tip="${sr.name} | Son: ${fmtNum(sr.pts[nSteps - 1]?.y || 0)}"/>`;
        });
        return { inner, leg: series.map((sr, i) => ({ label: sr.name, color: OBS_PAL[i % OBS_PAL.length] })) };
      }

      if (item.kind === 'horizon') {
        const localPad = isFull ? { ...pad, l: 112 } : pad;
        const lpw = w - localPad.l - localPad.r;
        const lxFn = i => localPad.l + (i / (nSteps - 1)) * lpw;
        const rowH = ph / series.length;
        let inner = '';
        series.forEach((sr, si) => {
          const vals = sr.pts.map(p => p.y);
          const yDom = niceExtent(vals, 0.05, true);
          const y0 = localPad.t + si * rowH + 4;
          const ch = rowH - 10;
          const col = OBS_PAL[si % OBS_PAL.length];
          const lPts = vals.map((v, i) => ({ x: lxFn(i), y: y0 + ch * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0])) }));
          const dLine = catmullRomPath(lPts, false);
          inner += `<path class="d3-mark" d="${dLine} L${lxFn(nSteps - 1).toFixed(1)},${(y0 + ch).toFixed(1)} L${lxFn(0).toFixed(1)},${(y0 + ch).toFixed(1)} Z" fill="${col}" fill-opacity="0.28" data-tip="${sr.name} | Son: ${fmtNum(vals[vals.length - 1])}"/>`;
          inner += `<path d="${dLine}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
          if (isFull) inner += `<text x="${localPad.l - 8}" y="${(y0 + ch * 0.65).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10" font-weight="600" font-family="${FONT_SANS}">${esc(sr.name.slice(0, 15))}</text>`;
        });
        return { inner, leg: [] };
      }

      // multi-line
      const localPad = isFull ? { ...pad, r: Math.max(pad.r, 72) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const lxFn = i => localPad.l + (i / (nSteps - 1)) * lpw;
      const yDom = niceExtent(series.flatMap(sr => sr.pts.map(p => p.y)), 0.08);
      let inner = drawAxes(localPad, w, h, isFull, [1, nSteps], yDom, sd.timeCol || 'Dönem', sd.colName);
      const yFn = v => localPad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
      series.forEach((sr, si) => {
        const col = OBS_PAL[si % OBS_PAL.length];
        const lPts = sr.pts.map((p, i) => ({ x: lxFn(i), y: yFn(p.y) }));
        inner += `<path d="${catmullRomPath(lPts, false)}" fill="none" stroke="${col}" stroke-width="${isFull ? 2 : 1.4}"/>`;
        const step = Math.max(1, Math.floor(nSteps / (isFull ? 10 : 5)));
        for (let i = 0; i < nSteps; i += step) {
          inner += `<circle class="d3-mark" cx="${lPts[i].x.toFixed(1)}" cy="${lPts[i].y.toFixed(1)}" r="${isFull ? 3 : 1.8}" fill="${col}" data-tip="${sr.name} | ${sr.pts[i].xLabel}: ${fmtNum(sr.pts[i].y)}"/>`;
        }
        if (isFull && lPts.length) {
          const last = lPts[lPts.length - 1];
          inner += `<text x="${(last.x + 6).toFixed(1)}" y="${(last.y + 3.5).toFixed(1)}" fill="${col}" font-size="10" font-weight="700" font-family="${FONT_SANS}">${esc(sr.name.slice(0, 10))}</text>`;
        }
      });
      return { inner, leg: series.map((sr, i) => ({ label: sr.name, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Tek/Çoklu Çizgi, Alan, Band, Bollinger, Streamgraph, Horizon
    const yDom = niceExtent(pts.flatMap(p => [p.y, p.upper ?? p.y, p.lower ?? p.y]), 0.06);
    let inner = drawAxes(pad, w, h, isFull, [1, pts.length], yDom, 'Gözlem Sırası / Gün', sd.colName);
    const xFn = i => pad.l + (i / Math.max(1, pts.length - 1)) * pw;
    const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0]));
    let extraDefs = '';

    if (item.kind === 'bollinger' || item.kind === 'band') {
      const upPts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.upper ?? p.y) }));
      const loPts = pts.slice().reverse().map((p, idx) => ({ x: xFn(pts.length - 1 - idx), y: yFn(p.lower ?? p.y) }));
      inner += `<path d="${catmullRomPath(upPts.concat(loPts), true)}" fill="${PRIMARY_STEEL}" fill-opacity="0.16"/>`;
      const maPts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.ma ?? p.y) }));
      inner += `<path d="${catmullRomPath(maPts, false)}" fill="none" stroke="${ACCENT_ORANGE}" stroke-width="1.6" stroke-dasharray="4,2"/>`;
    }

    const linePts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.y) }));
    const dLine = catmullRomPath(linePts, false);
    if (item.kind === 'area' || item.kind === 'stacked-area' || item.kind === 'streamgraph' || item.kind === 'horizon') {
      const agid = `d3area_${++uidSeq}`;
      extraDefs += `<linearGradient id="${agid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${PRIMARY_STEEL}" stop-opacity="0.34"/><stop offset="100%" stop-color="${PRIMARY_STEEL}" stop-opacity="0.02"/></linearGradient>`;
      const dArea = `${dLine} L${linePts[linePts.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${linePts[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z`;
      inner += `<path d="${dArea}" fill="url(#${agid})"/>`;
    }
    inner += `<path class="d3-anim-path" d="${dLine}" fill="none" stroke="${PRIMARY_STEEL}" stroke-width="${isFull ? 2 : 1.5}" stroke-linejoin="round" stroke-linecap="round"/>`;

    // Clean invisible/subtle interactive hit points instead of cluttered dots
    const step = Math.max(1, Math.floor(pts.length / (isFull ? 45 : 16)));
    for (let i = 0; i < pts.length; i += step) {
      inner += `<circle class="d3-mark" cx="${linePts[i].x.toFixed(1)}" cy="${linePts[i].y.toFixed(1)}" r="${isFull ? 3.5 : 2}" fill="${PRIMARY_STEEL}" fill-opacity="${isFull ? 0.12 : 0}" stroke="${PRIMARY_STEEL}" stroke-opacity="${isFull ? 0.45 : 0}" stroke-width="1" data-tip="${pts[i].xLabel} | ${sd.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    // End-point direct callout
    if (isFull && linePts.length) {
      const last = linePts[linePts.length - 1];
      const lastV = pts[pts.length - 1].y;
      inner += `<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.8" fill="${PRIMARY_STEEL}" stroke="var(--d3-bg, #13161A)" stroke-width="1.2"/>`;
      inner += `<text x="${(last.x - 6).toFixed(1)}" y="${(last.y - 9).toFixed(1)}" text-anchor="end" fill="${PRIMARY_STEEL}" font-size="10.5" font-weight="700" font-family="${FONT_MONO}">${fmtNum(lastV)}</text>`;
    }
    return { inner, leg: [{ label: sd.colName, color: PRIMARY_STEEL }], extraDefs };
  }

  function renderHierarchy(w, h, pad, isFull, item, b) {
    const tree = b.tree;
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const topKids = tree.children || [];
    const total = Math.max(1, tree.value);
    let inner = '';

    if (item.kind === 'sunburst') {
      const cx = w / 2, cy = pad.t + ph / 2;
      const maxR = Math.min(pw, ph) * 0.48;
      const r1 = maxR * 0.36, r2 = maxR * 0.68, r3 = maxR;
      const arcPath = (ra, rb, a0, a1) => {
        if (a1 - a0 <= 0.005) return '';
        const x0 = cx + ra * Math.cos(a0), y0 = cy + ra * Math.sin(a0);
        const x1 = cx + rb * Math.cos(a0), y1 = cy + rb * Math.sin(a0);
        const x2 = cx + rb * Math.cos(a1), y2 = cy + rb * Math.sin(a1);
        const x3 = cx + ra * Math.cos(a1), y3 = cy + ra * Math.sin(a1);
        const lg = a1 - a0 > Math.PI ? 1 : 0;
        return `M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} A${rb},${rb} 0 ${lg} 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} A${ra},${ra} 0 ${lg} 0 ${x0.toFixed(1)},${y0.toFixed(1)} Z`;
      };
      let a = -Math.PI / 2;
      topKids.forEach((k1, i1) => {
        const span1 = (k1.value / total) * Math.PI * 2;
        const col = OBS_PAL[i1 % OBS_PAL.length];
        inner += `<path class="d3-mark" d="${arcPath(r1 * 0.56, r1, a, a + span1 - 0.014)}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="1" data-tip="${k1.name}: ${k1.value}"/>`;
        let a2 = a;
        (k1.children || []).forEach(k2 => {
          const span2 = (k2.value / total) * Math.PI * 2;
          inner += `<path class="d3-mark" d="${arcPath(r1 + 1.5, r2, a2, a2 + span2 - 0.012)}" fill="${col}" fill-opacity="0.72" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
          let a3 = a2;
          (k2.children || []).forEach(k3 => {
            const span3 = (k3.value / total) * Math.PI * 2;
            inner += `<path class="d3-mark" d="${arcPath(r2 + 1.5, r3, a3, a3 + span3 - 0.01)}" fill="${col}" fill-opacity="0.44" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${k1.name} → ${k2.name} → ${k3.name}: ${k3.value}"/>`;
            a3 += span3;
          });
          a2 += span2;
        });
        a += span1;
      });
      inner += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 14 : 9.5}" font-weight="700" font-family="${FONT_MONO}">${total}</text>`;
      return { inner, leg: topKids.map((k, i) => ({ label: `${k.name} (${k.value})`, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    if (item.kind === 'circle-pack') {
      const cx = w / 2, cy = pad.t + ph / 2;
      const maxR = Math.min(pw, ph) * 0.46;
      inner += `<circle cx="${cx}" cy="${cy}" r="${maxR.toFixed(1)}" fill="none" stroke="var(--d3-border, #2C333D)" stroke-width="1"/>`;
      topKids.forEach((k1, i1) => {
        const ang = (i1 / Math.max(1, topKids.length)) * Math.PI * 2 - Math.PI / 2;
        const r1 = maxR * Math.sqrt(k1.value / total) * 0.62;
        const dist = maxR * 0.47;
        const x1 = cx + dist * Math.cos(ang), y1 = cy + dist * Math.sin(ang);
        const col = OBS_PAL[i1 % OBS_PAL.length];
        inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${r1.toFixed(1)}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="1.3" data-tip="${k1.name}: ${k1.value}"/>`;
        (k1.children || []).forEach((k2, i2) => {
          const ang2 = ang + (i2 - 0.5) * 1.35;
          const r2 = Math.max(4, r1 * Math.sqrt(k2.value / Math.max(1, k1.value)) * 0.54);
          const x2 = x1 + (r1 * 0.44) * Math.cos(ang2), y2 = y1 + (r1 * 0.44) * Math.sin(ang2);
          inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${r2.toFixed(1)}" fill="${col}" fill-opacity="0.62" stroke="var(--d3-bg, #13161A)" stroke-width="0.7" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
        });
        if (isFull && r1 > 22) {
          inner += `<text x="${x1.toFixed(1)}" y="${(y1 - r1 + 14).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="9.5" font-weight="600" font-family="${FONT_SANS}">${esc(k1.name.slice(0, 11))}</text>`;
        }
      });
      return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    if (item.kind === 'dendrogram' || item.kind === 'radial-tree' || item.kind === 'indented-tree') {
      if (item.kind === 'indented-tree') {
        let rowY = pad.t + 8;
        const stepY = Math.min(26, ph / Math.max(6, topKids.length * 3));
        topKids.forEach((k1, i1) => {
          const col = OBS_PAL[i1 % OBS_PAL.length];
          const bw = (k1.value / total) * (pw * 0.42);
          inner += `<text x="${pad.l + 4}" y="${rowY + 11}" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 11 : 8.2}" font-weight="700" font-family="${FONT_SANS}">▾ ${esc(k1.name)}</text>`;
          inner += `<rect class="d3-mark" x="${pad.l + pw * 0.52}" y="${rowY + 2}" width="${Math.max(4, bw).toFixed(1)}" height="${Math.max(6, stepY * 0.52).toFixed(1)}" rx="1.5" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
          if (isFull) inner += `<text x="${(pad.l + pw * 0.52 + bw + 6).toFixed(1)}" y="${rowY + 11}" fill="var(--d3-muted, #8B929B)" font-size="9.5" font-family="${FONT_MONO}">${k1.value}</text>`;
          rowY += stepY;
          (k1.children || []).slice(0, isFull ? 4 : 2).forEach(k2 => {
            if (rowY > h - pad.b - 6) return;
            const bw2 = (k2.value / total) * (pw * 0.42);
            inner += `<text x="${pad.l + 20}" y="${rowY + 10}" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.6}" font-family="${FONT_SANS}">└ ${esc(k2.name)}</text>`;
            inner += `<rect class="d3-mark" x="${pad.l + pw * 0.52}" y="${rowY + 2}" width="${Math.max(3, bw2).toFixed(1)}" height="${Math.max(5, stepY * 0.46).toFixed(1)}" rx="1.5" fill="${col}" fill-opacity="0.58" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
            rowY += stepY * 0.86;
          });
        });
        return { inner, leg: [] };
      }

      if (item.kind === 'radial-tree') {
        const cx = w / 2, cy = pad.t + ph / 2;
        const R = Math.min(pw, ph) * 0.42;
        inner += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${PRIMARY_STEEL}"/>`;
        let leafIdx = 0;
        const leaves = topKids.reduce((s, k1) => s + Math.max(1, (k1.children || []).length), 0);
        topKids.forEach((k1, i1) => {
          const kids2 = k1.children || [];
          const a1 = ((leafIdx + kids2.length / 2) / Math.max(1, leaves)) * Math.PI * 2 - Math.PI / 2;
          const x1 = cx + R * 0.48 * Math.cos(a1), y1 = cy + R * 0.48 * Math.sin(a1);
          const col = OBS_PAL[i1 % OBS_PAL.length];
          inner += `<line x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${col}" stroke-width="1.5"/>`;
          inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
          kids2.forEach(k2 => {
            const a2 = ((leafIdx + 0.5) / Math.max(1, leaves)) * Math.PI * 2 - Math.PI / 2;
            const x2 = cx + R * 0.92 * Math.cos(a2), y2 = cy + R * 0.92 * Math.sin(a2);
            inner += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-opacity="0.6" stroke-width="1.1"/>`;
            inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.2" fill="${col}" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
            leafIdx++;
          });
        });
        return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
      }

      const rootX = pad.l + 16, rootY = pad.t + ph / 2;
      inner += `<circle cx="${rootX}" cy="${rootY}" r="4.5" fill="${PRIMARY_STEEL}"/>`;
      let leafIdx = 0;
      const leaves = topKids.reduce((s, k1) => s + Math.max(1, (k1.children || []).length), 0);
      topKids.forEach((k1, i1) => {
        const kids2 = k1.children || [];
        const y1 = pad.t + ((leafIdx + kids2.length / 2) / Math.max(1, leaves)) * ph;
        const x1 = pad.l + pw * 0.36;
        const col = OBS_PAL[i1 % OBS_PAL.length];
        inner += `<path d="M${rootX},${rootY} C${(rootX + x1) / 2},${rootY} ${(rootX + x1) / 2},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
        inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
        if (isFull) inner += `<text x="${x1 - 8}" y="${(y1 - 6).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${esc(k1.name)}</text>`;
        kids2.forEach(k2 => {
          const y2 = pad.t + ((leafIdx + 0.5) / Math.max(1, leaves)) * ph;
          const x2 = pad.l + pw * 0.76;
          inner += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} C${(x1 + x2) / 2},${y1.toFixed(1)} ${(x1 + x2) / 2},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.6" stroke-width="1.1"/>`;
          inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.2" fill="${col}" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
          if (isFull) inner += `<text x="${x2 + 8}" y="${(y2 + 3.5).toFixed(1)}" fill="var(--d3-muted, #8B929B)" font-size="10" font-family="${FONT_SANS}">${esc(k2.name)} (${k2.value})</text>`;
          leafIdx++;
        });
      });
      return { inner, leg: [] };
    }

    // Treemap & Icicle with contrast-aware labels
    let xCur = pad.l;
    topKids.forEach((k1, i1) => {
      const w1 = (k1.value / total) * pw;
      const col = OBS_PAL[i1 % OBS_PAL.length];
      let yCur = pad.t;
      (k1.children || []).forEach(k2 => {
        const h2 = (k2.value / Math.max(1, k1.value)) * ph;
        let x3 = xCur;
        (k2.children || []).forEach((k3, i3) => {
          const w3 = (k3.value / Math.max(1, k2.value)) * w1;
          const op = Math.max(0.42, 0.9 - i3 * 0.14);
          inner += `<rect class="d3-mark" x="${(x3 + 1).toFixed(1)}" y="${(yCur + 1).toFixed(1)}" width="${Math.max(2, w3 - 2).toFixed(1)}" height="${Math.max(2, h2 - 2).toFixed(1)}" rx="2" fill="${col}" fill-opacity="${op.toFixed(2)}" stroke="var(--d3-bg, #13161A)" stroke-width="1.2" data-tip="${k1.name} → ${k2.name} → ${k3.name}: ${k3.value}"/>`;
          if (isFull && w3 > 56 && h2 > 26) {
            const ink = op > 0.6 ? contrastText(col) : 'var(--d3-ink, #F2F2EE)';
            inner += `<text x="${(x3 + 7).toFixed(1)}" y="${(yCur + 16).toFixed(1)}" fill="${ink}" font-size="10" font-weight="600" font-family="${FONT_SANS}">${esc(k3.name.slice(0, 14))}</text>`;
            if (h2 > 38) inner += `<text x="${(x3 + 7).toFixed(1)}" y="${(yCur + 29).toFixed(1)}" fill="${ink}" fill-opacity="0.8" font-size="9.5" font-family="${FONT_MONO}">${k3.value}</text>`;
          }
          x3 += w3;
        });
        yCur += h2;
      });
      xCur += w1;
    });
    return { inner, leg: topKids.map((k, i) => ({ label: `${k.name} (${k.value})`, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderNetworks(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    if (item.kind === 'sankey') {
      const sk = b.sankey;
      const stages = [0, 1, 2].map(st => sk.nodes.filter(n => n.stage === st));
      const stageX = [pad.l + 10, pad.l + pw * 0.48, w - pad.r - 22];
      const pos = {};
      stages.forEach((list, si) => {
        const tot = Math.max(1, list.reduce((s, n) => s + n.total, 0));
        let y = pad.t;
        const avail = ph - Math.max(0, list.length - 1) * 10;
        list.forEach((n, ni) => {
          const nh = Math.max(10, (n.total / tot) * avail);
          pos[n.id] = { x: stageX[si], y, h: nh, outY: y, inY: y, stage: si, color: OBS_PAL[(si * 3 + ni) % OBS_PAL.length], label: n.label, total: n.total };
          y += nh + 10;
        });
      });
      let inner = '';
      sk.links.forEach(lk => {
        const src = pos[lk.source], dst = pos[lk.target];
        if (!src || !dst) return;
        const lh = Math.max(2, (lk.value / Math.max(1, src.total)) * src.h);
        const y0 = src.outY + lh / 2, y1 = dst.inY + lh / 2;
        src.outY += lh; dst.inY += lh;
        const mx = (src.x + 12 + dst.x) / 2;
        inner += `<path class="d3-mark" d="M${src.x + 12},${y0.toFixed(1)} C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${dst.x},${y1.toFixed(1)}" fill="none" stroke="${src.color}" stroke-opacity="0.32" stroke-width="${lh.toFixed(1)}" data-tip="${src.label} → ${dst.label}: ${lk.value}"/>`;
      });
      Object.values(pos).forEach(nd => {
        inner += `<rect class="d3-mark" x="${nd.x}" y="${nd.y.toFixed(1)}" width="12" height="${nd.h.toFixed(1)}" rx="2" fill="${nd.color}" data-tip="${nd.label}: ${nd.total}"/>`;
        if (isFull) {
          // Rightmost column aligns text to the left of the node so it never overflows
          const isRight = nd.stage === 2;
          const tx = isRight ? nd.x - 8 : nd.x + 17;
          const anchor = isRight ? 'end' : 'start';
          inner += `<text x="${tx}" y="${(nd.y + nd.h / 2 + 3.5).toFixed(1)}" text-anchor="${anchor}" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="500" font-family="${FONT_SANS}">${esc(nd.label)} <tspan fill="var(--d3-muted, #8B929B)" font-family="${FONT_MONO}">(${nd.total})</tspan></text>`;
        }
      });
      return { inner, leg: sk.stages.map((st, i) => ({ label: st, color: OBS_PAL[i * 3] })) };
    }

    // Gerçek düğüm-kenar ağı (les_miserables_net vb.)
    if (b.network && b.network.nodes && b.network.nodes.length) {
      const net = b.network;
      const N = net.nodes.length;
      const cx = w / 2, cy = pad.t + ph / 2;
      const R = Math.min(pw, ph) * (isFull ? 0.39 : 0.42);
      const grpList = net.groups;
      // Grup sırasına göre dizerek kümeleri belirginleştir
      const ordered = net.nodes.slice().sort((a, c) => grpList.indexOf(a.group) - grpList.indexOf(c.group));
      const posById = {};
      ordered.forEach((nd, idx) => {
        const ang = (idx / N) * Math.PI * 2 - Math.PI / 2;
        const ringScale = item.kind === 'force' ? (0.62 + 0.36 * (1 - Math.min(1, nd.degree / 10))) : 1;
        posById[nd.id] = {
          ...nd,
          ang,
          x: item.kind === 'arc' ? pad.l + ((idx + 0.5) / N) * pw : cx + R * ringScale * Math.cos(ang),
          y: item.kind === 'arc' ? pad.t + ph * 0.78 : cy + R * ringScale * Math.sin(ang),
          color: OBS_PAL[Math.max(0, grpList.indexOf(nd.group)) % OBS_PAL.length]
        };
      });
      let inner = '';
      net.links.forEach(lk => {
        const s = posById[lk.source], t = posById[lk.target];
        if (!s || !t) return;
        const sw = Math.min(4.2, 0.7 + lk.weight * 0.22);
        const dPath = item.kind === 'arc'
          ? `M${s.x.toFixed(1)},${s.y.toFixed(1)} A${Math.abs(t.x - s.x) / 2},${Math.abs(t.x - s.x) / 2} 0 0 1 ${t.x.toFixed(1)},${t.y.toFixed(1)}`
          : `M${s.x.toFixed(1)},${s.y.toFixed(1)} Q${cx},${cy} ${t.x.toFixed(1)},${t.y.toFixed(1)}`;
        inner += `<path class="d3-mark" d="${dPath}" fill="none" stroke="${s.color}" stroke-opacity="0.34" stroke-width="${sw.toFixed(1)}" data-tip="${s.label} ↔ ${t.label} (Ağırlık: ${lk.weight})"/>`;
      });
      Object.values(posById).forEach(nd => {
        const r = Math.min(isFull ? 9 : 5, (isFull ? 3.5 : 2.2) + Math.sqrt(nd.degree) * (isFull ? 1.4 : 0.8));
        inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${nd.color}" stroke="var(--d3-bg, #13161A)" stroke-width="1" data-tip="${nd.label} (${nd.group}) | Bağlantı: ${nd.degree}"/>`;
        if (isFull && nd.degree >= 3) {
          if (item.kind === 'arc') {
            inner += `<text x="${nd.x.toFixed(1)}" y="${(nd.y + 15).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="9" font-weight="600" font-family="${FONT_SANS}">${esc(nd.label.slice(0, 10))}</text>`;
          } else {
            const lr = Math.hypot(nd.x - cx, nd.y - cy) + 13;
            const lx = cx + lr * Math.cos(nd.ang), ly = cy + lr * Math.sin(nd.ang);
            const anc = Math.cos(nd.ang) > 0.2 ? 'start' : Math.cos(nd.ang) < -0.2 ? 'end' : 'middle';
            inner += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anc}" fill="var(--d3-ink, #F2F2EE)" font-size="9.5" font-weight="600" font-family="${FONT_SANS}">${esc(nd.label)}</text>`;
          }
        }
      });
      return { inner, leg: grpList.slice(0, 6).map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Chord, Force, Arc, Edge-Bundling -> gerçek korelasyon matrisi (b.matrix)
    const mat = b.matrix;
    const labels = mat.labels;
    const N = labels.length;
    const cx = w / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * (isFull ? 0.38 : 0.42);
    let inner = '';
    const nodes = labels.map((lb, i) => {
      const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
      return {
        label: lb, ang,
        x: item.kind === 'arc' ? pad.l + ((i + 0.5) / N) * pw : cx + R * Math.cos(ang),
        y: item.kind === 'arc' ? pad.t + ph * 0.78 : cy + R * Math.sin(ang),
        color: OBS_PAL[i % OBS_PAL.length]
      };
    });

    // Outer arc segments for Chord diagram
    if (item.kind === 'chord') {
      const arcSpan = (Math.PI * 2 / N) * 0.78;
      nodes.forEach(nd => {
        const a0 = nd.ang - arcSpan / 2, a1 = nd.ang + arcSpan / 2;
        const rOut = R + (isFull ? 10 : 5);
        const x1 = cx + rOut * Math.cos(a0), y1 = cy + rOut * Math.sin(a0);
        const x2 = cx + rOut * Math.cos(a1), y2 = cy + rOut * Math.sin(a1);
        inner += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${rOut},${rOut} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${nd.color}" stroke-width="${isFull ? 8 : 4.5}" stroke-linecap="butt"/>`;
      });
    }

    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const r = mat.values[i][j];
        if (Math.abs(r) < 0.14) continue;
        const col = r >= 0 ? PRIMARY_STEEL : ACCENT_AMBER;
        const sw = 0.8 + Math.abs(r) * (isFull ? 5 : 2.5);
        const dPath = item.kind === 'arc'
          ? `M${nodes[i].x.toFixed(1)},${nodes[i].y.toFixed(1)} A${Math.abs(nodes[j].x - nodes[i].x) / 2},${Math.abs(nodes[j].x - nodes[i].x) / 2} 0 0 1 ${nodes[j].x.toFixed(1)},${nodes[j].y.toFixed(1)}`
          : `M${nodes[i].x.toFixed(1)},${nodes[i].y.toFixed(1)} Q${cx},${cy} ${nodes[j].x.toFixed(1)},${nodes[j].y.toFixed(1)}`;
        inner += `<path class="d3-mark" d="${dPath}" fill="none" stroke="${col}" stroke-opacity="${(0.22 + Math.abs(r) * 0.56).toFixed(2)}" stroke-width="${sw.toFixed(1)}" data-tip="${labels[i]} ↔ ${labels[j]} | r = ${r.toFixed(2)}"/>`;
      }
    }
    nodes.forEach(nd => {
      if (item.kind !== 'chord') {
        inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${isFull ? 7 : 4.5}" fill="${nd.color}" stroke="var(--d3-bg, #13161A)" stroke-width="1.5" data-tip="Değişken: ${nd.label}"/>`;
      }
      if (isFull) {
        if (item.kind === 'arc') {
          inner += `<text x="${nd.x.toFixed(1)}" y="${(nd.y + 18).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${esc(nd.label)}</text>`;
        } else {
          const lr = R + (item.kind === 'chord' ? 24 : 18);
          const lx = cx + lr * Math.cos(nd.ang), ly = cy + lr * Math.sin(nd.ang);
          const anc = Math.cos(nd.ang) > 0.2 ? 'start' : Math.cos(nd.ang) < -0.2 ? 'end' : 'middle';
          inner += `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="${anc}" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${esc(nd.label)}</text>`;
        }
      }
    });
    return { inner, leg: [{ label: 'Pozitif r', color: PRIMARY_STEEL }, { label: 'Negatif r', color: ACCENT_AMBER }] };
  }

  function renderRadial(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = w / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * 0.42;

    if (item.kind === 'radar') {
      const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, 6);
      const samples = globalThis.IAYB.samples;
      const rows = samples[b.sampleKey]?.rows || [];
      const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 4);
      const exts = cols.map(c => niceExtent(rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite), 0));
      let inner = '';
      [0.25, 0.5, 0.75, 1].forEach(t => {
        inner += `<circle cx="${cx}" cy="${cy}" r="${(R * t).toFixed(1)}" fill="none" stroke="var(--d3-grid, #242B35)" stroke-width="0.8"/>`;
        if (isFull) inner += `<text x="${(cx + 4).toFixed(1)}" y="${(cy - R * t + 10).toFixed(1)}" fill="var(--d3-muted, #8B929B)" font-size="8.5" font-family="${FONT_MONO}">${Math.round(t * 100)}%</text>`;
      });
      cols.forEach((c, ci) => {
        const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
        inner += `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(ang)).toFixed(1)}" y2="${(cy + R * Math.sin(ang)).toFixed(1)}" stroke="var(--d3-border, #2C333D)" stroke-width="0.9"/>`;
        if (isFull) inner += `<text x="${(cx + (R + 18) * Math.cos(ang)).toFixed(1)}" y="${(cy + (R + 18) * Math.sin(ang) + 3).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600" font-family="${FONT_SANS}">${esc(c)}</text>`;
      });
      grpList.forEach((g, gi) => {
        const sub = rows.filter(r => String(r[b.gCol] ?? '') === g);
        const polyPts = cols.map((c, ci) => {
          const arr = sub.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite);
          const m = arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : exts[ci][0];
          const t = (m - exts[ci][0]) / Math.max(1e-6, exts[ci][1] - exts[ci][0]);
          const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
          return { x: cx + R * Math.max(0.12, t) * Math.cos(ang), y: cy + R * Math.max(0.12, t) * Math.sin(ang) };
        });
        const col = OBS_PAL[gi % OBS_PAL.length];
        inner += `<polygon class="d3-mark" points="${polyPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${col}" fill-opacity="0.18" stroke="${col}" stroke-width="2" data-tip="${b.gCol}: ${g} (n=${sub.length})"/>`;
        polyPts.forEach(p => {
          inner += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="${col}"/>`;
        });
      });
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Pie, Donut, Radial Bar with clean separators & percentage labels
    const bars = b.bars.slice(0, 7);
    const tot = Math.max(1, bars.reduce((s, r) => s + r.count, 0));
    const rIn = item.kind === 'pie' ? 0 : R * 0.56;
    let inner = '';
    let a = -Math.PI / 2;
    bars.forEach((r, i) => {
      const span = (r.count / tot) * Math.PI * 2;
      const pct = (r.count / tot) * 100;
      const col = OBS_PAL[i % OBS_PAL.length];
      const x0 = cx + rIn * Math.cos(a), y0 = cy + rIn * Math.sin(a);
      const x1 = cx + R * Math.cos(a), y1 = cy + R * Math.sin(a);
      const x2 = cx + R * Math.cos(a + span), y2 = cy + R * Math.sin(a + span);
      const x3 = cx + rIn * Math.cos(a + span), y3 = cy + rIn * Math.sin(a + span);
      const lg = span > Math.PI ? 1 : 0;
      const d = `M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 ${lg} 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} A${rIn},${rIn} 0 ${lg} 0 ${x0.toFixed(1)},${y0.toFixed(1)} Z`;
      inner += `<path class="d3-mark" d="${d}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="1.6" data-tip="${r.label}: ${r.count} (%${pct.toFixed(1)})"/>`;
      if (isFull && pct >= 7.5) {
        const mid = a + span / 2;
        const rLbl = rIn > 0 ? (rIn + R) / 2 : R * 0.64;
        const tx = cx + rLbl * Math.cos(mid), ty = cy + rLbl * Math.sin(mid);
        const ink = contrastText(col);
        inner += `<text x="${tx.toFixed(1)}" y="${(ty + 3.5).toFixed(1)}" text-anchor="middle" fill="${ink}" font-size="10.5" font-weight="700" font-family="${FONT_MONO}">%${pct.toFixed(0)}</text>`;
      }
      a += span;
    });
    if (item.kind !== 'pie') {
      inner += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 20 : 11.5}" font-weight="700" font-family="${FONT_MONO}">${b.n}</text>`;
      if (isFull) inner += `<text x="${cx}" y="${cy + 15}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="10" font-family="${FONT_SANS}">Toplam Gözlem</text>`;
    }
    return { inner, leg: bars.map((r, i) => ({ label: `${r.label} (${r.count})`, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderMaps(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const pts = b.geoPoints || [];
    const routes = b.geoRoutes || [];
    const isGlobe = item.id.includes('world-tour') || item.id.includes('versor') || item.id.includes('orthographic') || item.id.includes('clipped') || item.id.includes('graticule') || item.id.includes('smooth-zooming');

    // 1. 3B Ortografik Küre (gerçek geoPoints veya şehirler)
    if (isGlobe) {
      const cx = w / 2, cy = pad.t + ph / 2;
      const R = Math.min(pw, ph) * 0.45;
      const lon0 = b.geoScope === 'turkey' ? 35 : 15;
      const lat0 = b.geoScope === 'turkey' ? 39 : 22;
      const proj = (lon, lat) => {
        const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
        const la0 = (lat0 * Math.PI) / 180, lo0 = (lon0 * Math.PI) / 180;
        const cosc = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(lo - lo0);
        if (cosc < 0) return null;
        return {
          x: cx + R * Math.cos(la) * Math.sin(lo - lo0),
          y: cy - R * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(lo - lo0))
        };
      };
      let inner = `<circle cx="${cx}" cy="${cy}" r="${R.toFixed(1)}" fill="#0F1C26" stroke="${PRIMARY_STEEL}" stroke-width="1.2"/>`;
      for (let lat = -60; lat <= 60; lat += 30) {
        const gPts = [];
        for (let lon = -180; lon <= 180; lon += 10) {
          const p = proj(lon, lat);
          if (p) gPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        }
        if (gPts.length > 2) inner += `<polyline points="${gPts.join(' ')}" fill="none" stroke="#4E79A7" stroke-opacity="0.22" stroke-width="0.6"/>`;
      }
      b.worldPolys.forEach(ring => {
        const rpts = ring.map(([lo, la]) => proj(lo, la)).filter(Boolean);
        if (rpts.length >= 3) {
          inner += `<polygon points="${rpts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="#243B4A" stroke="#6B93B8" stroke-width="0.8"/>`;
        }
      });
      const drawPts = pts.length ? pts : b.worldCities.map(c => ({ label: c.name, lon: c.lon, lat: c.lat, val: c.val }));
      const vDom = niceExtent(drawPts.map(d => d.val), 0);
      drawPts.forEach((ct, idx) => {
        const p = proj(ct.lon, ct.lat);
        if (!p) return;
        const t = (ct.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const r = (isFull ? 3.2 : 2) + Math.sqrt(Math.max(0, t)) * (isFull ? 5.5 : 2.5);
        inner += `<circle class="d3-mark" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${ACCENT_ORANGE}" fill-opacity="0.82" stroke="#0F1C26" stroke-width="0.8" data-tip="${ct.label}: ${fmtNum(ct.val)}"/>`;
        if (isFull && idx < 12) inner += `<text x="${(p.x + r + 3).toFixed(1)}" y="${(p.y + 3).toFixed(1)}" fill="#E2E8F0" font-size="9" font-family="${FONT_SANS}">${esc(ct.label.slice(0, 12))}</text>`;
      });
      return { inner, leg: [{ label: b.shortTitle, color: ACCENT_ORANGE }] };
    }

    // 2. Türkiye 81 İl Haritası (turkiye_iller)
    if (b.geoScope === 'turkey' && pts.length) {
      const lonMin = 25.4, lonMax = 45.2, latMin = 35.5, latMax = 42.5;
      const sx = lon => pad.l + ((lon - lonMin) / (lonMax - lonMin)) * pw;
      const sy = lat => pad.t + ph * (1 - (lat - latMin) / (latMax - latMin));
      const vDom = niceExtent(pts.map(p => p.val), 0);
      let inner = '';
      for (let lon = 26; lon <= 44; lon += 3) inner += `<line x1="${sx(lon).toFixed(1)}" y1="${pad.t}" x2="${sx(lon).toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.6"/>`;
      for (let lat = 36; lat <= 42; lat += 2) inner += `<line x1="${pad.l}" y1="${sy(lat).toFixed(1)}" x2="${w - pad.r}" y2="${sy(lat).toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.6"/>`;
      if (b.turkeyPoly) {
        inner += `<polygon points="${b.turkeyPoly.map(([lo, la]) => `${sx(lo).toFixed(1)},${sy(la).toFixed(1)}`).join(' ')}" fill="var(--d3-grid, #1E242C)" fill-opacity="0.45" stroke="${PRIMARY_STEEL}" stroke-width="1.3"/>`;
      }
      const majorSet = new Set(['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Adana', 'Bursa', 'Trabzon', 'Erzurum', 'Diyarbakır', 'Samsun', 'Konya', 'Van']);
      pts.forEach(p => {
        const cx = sx(p.lon), cy = sy(p.lat);
        const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = seqColor(0.15 + 0.85 * t);
        if (item.kind === 'spike-map') {
          const sh = 6 + t * (isFull ? 48 : 22);
          inner += `<polygon class="d3-mark" points="${(cx - 3).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy - sh).toFixed(1)} ${(cx + 3).toFixed(1)},${cy.toFixed(1)}" fill="${ACCENT_AMBER}" fill-opacity="0.78" data-tip="${p.label} (${p.group}) | ${b.yCol}: ${fmtNum(p.val)}"/>`;
        } else {
          const r = (isFull ? 4 : 2.3) + Math.sqrt(Math.max(0, t)) * (isFull ? 14 : 6.5);
          inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.82" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="${p.label} (${p.group}) | ${b.yCol}: ${fmtNum(p.val)}"/>`;
        }
        if (isFull && majorSet.has(p.label)) {
          inner += `<text x="${cx.toFixed(1)}" y="${(cy - 8).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="9.5" font-weight="600" font-family="${FONT_SANS}">${esc(p.label)}</text>`;
        }
      });
      if (isFull) inner += renderColorRamp(w - pad.r - 170, pad.t - 22, 170, SEQ_STOPS, fmtNum(vDom[0]), fmtNum(vDom[1]), b.yCol);
      return { inner, leg: [] };
    }

    // 3. Düzlemsel Dünya Haritası + Uçuş Rotaları / Depremler / Ülkeler
    if (b.geoScope === 'world' || item.kind === 'geo-projection' || routes.length) {
      const sx = lon => pad.l + ((lon + 180) / 360) * pw;
      const sy = lat => pad.t + ph * (1 - (lat + 65) / 150);
      let inner = '';
      for (let lon = -120; lon <= 120; lon += 60) inner += `<line x1="${sx(lon).toFixed(1)}" y1="${pad.t}" x2="${sx(lon).toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.6"/>`;
      for (let lat = -30; lat <= 60; lat += 30) inner += `<line x1="${pad.l}" y1="${sy(lat).toFixed(1)}" x2="${w - pad.r}" y2="${sy(lat).toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-width="0.6"/>`;
      b.worldPolys.forEach(ring => {
        inner += `<polygon points="${ring.map(([lo, la]) => `${sx(lo).toFixed(1)},${sy(la).toFixed(1)}`).join(' ')}" fill="var(--d3-grid, #1E242C)" fill-opacity="0.72" stroke="var(--d3-axis, #3A424F)" stroke-width="0.8"/>`;
      });
      if (routes.length) {
        routes.forEach(rt => {
          const x1 = sx(rt.lon1), y1 = sy(rt.lat1), x2 = sx(rt.lon2), y2 = sy(rt.lat2);
          if (Math.abs(x2 - x1) > pw * 0.55) return; // Antimeridyen taşmasını önle
          const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.22;
          inner += `<path class="d3-mark" d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${PRIMARY_STEEL}" stroke-opacity="0.52" stroke-width="${isFull ? 1.4 : 0.9}" data-tip="${rt.from} → ${rt.to} (${fmtNum(rt.val)}M yolcu)"/>`;
        });
      }
      const drawPts = pts.length ? pts : b.worldCities.map(c => ({ label: c.name, lon: c.lon, lat: c.lat, val: c.val, group: '' }));
      const vDom = niceExtent(drawPts.map(d => d.val), 0);
      drawPts.forEach((p, idx) => {
        const cx = sx(p.lon), cy = sy(p.lat);
        const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = b.sampleKey === 'usgs_earthquakes' ? interpStops([[253, 212, 158], [252, 141, 89], [227, 74, 51], [179, 0, 0]], t) : seqColor(0.2 + 0.8 * t);
        const r = (isFull ? 3.5 : 2.1) + Math.sqrt(Math.max(0, t)) * (isFull ? 10 : 4.8);
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.82" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${p.label}${p.group ? ' (' + p.group + ')' : ''} | ${b.yCol}: ${fmtNum(p.val)}"/>`;
        if (isFull && idx < 10 && r > 6.5) {
          inner += `<text x="${(cx + r + 3).toFixed(1)}" y="${(cy + 3).toFixed(1)}" fill="var(--d3-ink, #F2F2EE)" font-size="9" font-weight="600" font-family="${FONT_SANS}">${esc((p.abbr || p.label).slice(0, 12))}</text>`;
        }
      });
      if (isFull) inner += renderColorRamp(w - pad.r - 170, pad.t - 22, 170, SEQ_STOPS, fmtNum(vDom[0]), fmtNum(vDom[1]), b.yCol);
      return { inner, leg: [] };
    }

    // 4. ABD 50 Eyalet / Şehir (us_states_geo, usarrests, walmarts_growth)
    if (pts.length && (item.kind === 'bubble-map' || item.kind === 'spike-map' || item.kind === 'voronoi') && b.sampleKey === 'walmarts_growth') {
      const lonMin = -126, lonMax = -66, latMin = 24, latMax = 50;
      const sx = lon => pad.l + ((lon - lonMin) / (lonMax - lonMin)) * pw;
      const sy = lat => pad.t + ph * (1 - (lat - latMin) / (latMax - latMin));
      const vDom = niceExtent(pts.map(p => p.val), 0);
      let inner = '';
      if (b.usaPoly) {
        inner += `<polygon points="${b.usaPoly.map(([lo, la]) => `${sx(lo).toFixed(1)},${sy(la).toFixed(1)}`).join(' ')}" fill="var(--d3-grid, #1E242C)" fill-opacity="0.45" stroke="${PRIMARY_STEEL}" stroke-width="1.1"/>`;
      }
      pts.forEach(p => {
        if (p.lon < -130 || p.lat < 23) return;
        const cx = sx(p.lon), cy = sy(p.lat);
        const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const r = (isFull ? 3 : 1.8) + Math.sqrt(Math.max(0, t)) * (isFull ? 9 : 4);
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${seqColor(0.2 + 0.8 * t)}" fill-opacity="0.8" stroke="var(--d3-bg, #13161A)" stroke-width="0.7" data-tip="${p.label} (${p.xVal}) | ${b.yCol}: ${fmtNum(p.val)}"/>`;
      });
      if (isFull) inner += renderColorRamp(w - pad.r - 170, pad.t - 22, 170, SEQ_STOPS, fmtNum(vDom[0]), fmtNum(vDom[1]), b.yCol);
      return { inner, leg: [] };
    }

    const states = b.geoStates;
    const vals = states.map(s => s.val);
    const vDom = niceExtent(vals, 0);
    let inner = '';

    if (item.kind === 'hexbin' || item.kind === 'choropleth') {
      const cw = pw / 12, ch = ph / 8;
      const rad = Math.min(cw, ch) * 0.56;
      states.forEach(st => {
        const t = (st.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = seqColor(0.12 + 0.88 * t);
        const cx = pad.l + (st.gx + 0.7 + (st.gy % 2 ? 0.48 : 0)) * cw;
        const cy = pad.t + (st.gy + 0.7) * ch;
        const hexPts = Array.from({ length: 6 }, (_, k) => {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        const tipExtra = st.Issizlik_Orani !== null ? `İşsizlik: %${st.Issizlik_Orani} | Gelir: $${fmtNum(st.Medyan_Gelir_USD)}` : `${b.yCol}: ${fmtNum(st.val)}`;
        inner += `<polygon class="d3-mark" points="${hexPts}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="1.2" data-tip="${st.name} (${st.abbr}) | ${tipExtra}"/>`;
        if (isFull) inner += `<text x="${cx.toFixed(1)}" y="${(cy + 3.2).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="9.5" font-weight="700" font-family="${FONT_SANS}">${st.abbr}</text>`;
      });
    } else {
      states.forEach(st => {
        const x = pad.l + (st.ax / 1000) * pw;
        const y = pad.t + (st.ay / 560) * ph;
        const t = (st.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = seqColor(0.15 + 0.85 * t);
        if (item.kind === 'spike-map') {
          const sh = 7 + t * (isFull ? 60 : 28);
          inner += `<polygon class="d3-mark" points="${(x - 3.5).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y - sh).toFixed(1)} ${(x + 3.5).toFixed(1)},${y.toFixed(1)}" fill="${ACCENT_AMBER}" fill-opacity="0.72" stroke="${ACCENT_AMBER}" stroke-width="0.9" data-tip="${st.name}: ${fmtNum(st.val)}"/>`;
        } else {
          const r = (isFull ? 5 : 3) + Math.sqrt(Math.max(0, t)) * (isFull ? 18 : 8.5);
          inner += `<circle class="d3-mark" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.76" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="${st.name} (${st.abbr}) | ${b.yCol}: ${fmtNum(st.val)}"/>`;
          if (isFull && r > 12) inner += `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="8.5" font-weight="700">${st.abbr}</text>`;
        }
      });
    }
    if (isFull) {
      inner += renderColorRamp(w - pad.r - 170, pad.t - 22, 170, SEQ_STOPS, fmtNum(vDom[0]), fmtNum(vDom[1]), `${b.yCol}`);
    }
    return { inner, leg: [] };
  }

  function renderHeatmap(w, h, pad, isFull, item, b) {
    const localPad = isFull ? { t: 74, r: 28, b: 44, l: 96 } : pad;
    const pw = w - localPad.l - localPad.r, ph = h - localPad.t - localPad.b;
    const mat = b.matrix;
    const N = mat.labels.length;
    const cw = pw / Math.max(1, N), ch = ph / Math.max(1, N);
    let inner = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const val = mat.values[r][c];
        const col = divColor(val);
        const x = localPad.l + c * cw, y = localPad.t + r * ch;
        inner += `<rect class="d3-mark" x="${(x + 1).toFixed(1)}" y="${(y + 1).toFixed(1)}" width="${Math.max(2, cw - 2).toFixed(1)}" height="${Math.max(2, ch - 2).toFixed(1)}" rx="2" fill="${col}" data-tip="${mat.labels[r]} × ${mat.labels[c]} | r = ${val.toFixed(2)}"/>`;
        if (isFull && cw > 36 && ch > 22) {
          inner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 4).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="10.5" font-weight="600" font-family="${FONT_MONO}">${val.toFixed(2)}</text>`;
        }
      }
      if (isFull) {
        inner += `<text x="${localPad.l - 8}" y="${(localPad.t + (r + 0.5) * ch + 3.5).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="500" font-family="${FONT_SANS}">${esc(mat.labels[r].slice(0, 12))}</text>`;
        inner += `<text x="${(localPad.l + (r + 0.5) * cw).toFixed(1)}" y="${localPad.t - 8}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="10" font-weight="500" font-family="${FONT_SANS}">${esc(mat.labels[r].slice(0, 10))}</text>`;
      }
    }
    if (isFull) {
      inner += renderColorRamp(w - localPad.r - 170, 26, 170, DIV_STOPS, '-1.0', '+1.0', 'Pearson r');
    }
    return { inner, leg: [] };
  }

  function renderCalendar(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const pts = b.seriesData.pts;
    const cols = 16, rows = 7;
    const cw = pw / cols, ch = ph / rows;
    const yDom = niceExtent(pts.map(p => p.y), 0);
    let inner = '';
    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    for (let i = 0; i < Math.min(pts.length, cols * rows); i++) {
      const c = Math.floor(i / rows), r = i % rows;
      const t = (pts[i].y - yDom[0]) / Math.max(1e-6, yDom[1] - yDom[0]);
      const x = pad.l + c * cw, y = pad.t + r * ch;
      inner += `<rect class="d3-mark" x="${(x + 1.5).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="${Math.max(2, cw - 3).toFixed(1)}" height="${Math.max(2, ch - 3).toFixed(1)}" rx="2.5" fill="${seqColor(0.08 + 0.92 * t)}" data-tip="${pts[i].xLabel} | ${b.seriesData.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    if (isFull) {
      days.forEach((d, r) => {
        inner += `<text x="${pad.l - 10}" y="${(pad.t + (r + 0.6) * ch).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="10" font-family="${FONT_SANS}">${d}</text>`;
      });
      inner += renderColorRamp(w - pad.r - 160, pad.t - 22, 160, SEQ_STOPS, fmtNum(yDom[0]), fmtNum(yDom[1]), b.seriesData.colName);
    }
    return { inner, leg: [] };
  }

  function renderParametricOrFun(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = w / 2, cy = pad.t + ph / 2;
    if (item.kind === 'gear') {
      const R = Math.min(pw, ph) * 0.34;
      let inner = `<circle cx="${cx}" cy="${cy}" r="${(R * 1.15).toFixed(1)}" fill="none" stroke="${PRIMARY_STEEL}" stroke-width="1.8" stroke-dasharray="8,5"/>`;
      [0, 1, 2].forEach(i => {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const gx = cx + R * 0.62 * Math.cos(a), gy = cy + R * 0.62 * Math.sin(a);
        inner += `<circle class="d3-mark" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(R * 0.36).toFixed(1)}" fill="${OBS_PAL[i]}" fill-opacity="0.2" stroke="${OBS_PAL[i]}" stroke-width="2" stroke-dasharray="6,3" data-tip="Dişli #${i + 1} (${b.shortTitle})"/>`;
      });
      inner += `<circle cx="${cx}" cy="${cy}" r="${(R * 0.24).toFixed(1)}" fill="${ACCENT_ORANGE}" fill-opacity="0.88"/>`;
      return { inner, leg: [{ label: 'Planet Dişli Oranı', color: PRIMARY_STEEL }] };
    }
    if (item.kind === 'orbit') {
      const R = Math.min(pw, ph) * 0.44;
      let inner = `<circle cx="${cx}" cy="${cy}" r="${isFull ? 13 : 8}" fill="${ACCENT_ORANGE}"/>`;
      b.bars.slice(0, 5).forEach((r, i) => {
        const rad = R * (0.28 + i * 0.17);
        const ang = (i * 1.35) - 0.8;
        inner += `<ellipse cx="${cx}" cy="${cy}" rx="${rad.toFixed(1)}" ry="${(rad * 0.62).toFixed(1)}" fill="none" stroke="var(--d3-border, #2C333D)" stroke-dasharray="3,3"/>`;
        inner += `<circle class="d3-mark" cx="${(cx + rad * Math.cos(ang)).toFixed(1)}" cy="${(cy + rad * 0.62 * Math.sin(ang)).toFixed(1)}" r="${isFull ? 6 : 3.6}" fill="${OBS_PAL[i % OBS_PAL.length]}" data-tip="${r.label}: ${fmtNum(r.value)}"/>`;
      });
      return { inner, leg: [] };
    }
    const pts = b.points.slice(0, 180);
    const xDom = niceExtent(pts.map(p => p.x), 0);
    let inner = '';
    const golden = Math.PI * (3 - Math.sqrt(5));
    const maxR = Math.min(pw, ph) * 0.44;
    pts.forEach((p, i) => {
      const r = maxR * Math.sqrt((i + 1) / pts.length);
      const a = i * golden;
      const t = (p.x - xDom[0]) / Math.max(1e-6, xDom[1] - xDom[0]);
      inner += `<circle class="d3-mark" cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${(isFull ? 2.4 + t * 3.8 : 1.5 + t * 1.9).toFixed(1)}" fill="${seqColor(0.15 + 0.85 * t)}" data-tip="#${i + 1} | ${b.xCol}: ${fmtNum(p.x)}"/>`;
    });
    return { inner, leg: [] };
  }

  function renderChartCore(item, isFull, overrideSampleKey, colOverrides) {
    const adapter = getAdapter();
    if (!adapter) return '<svg viewBox="0 0 360 230"></svg>';
    const b = adapter.resolveBinding(item, overrideSampleKey, colOverrides);
    const w = isFull ? 920 : 360;
    const h = isFull ? 540 : 230;
    const pad = isFull ? { t: 72, r: 30, b: 56, l: 64 } : { t: 16, r: 14, b: 24, l: 34 };
    const k = item.kind;

    let res;
    if (item.category === 'Maps' || k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection' || (k === 'hexbin' && item.id.includes('state'))) {
      res = renderMaps(w, h, pad, isFull, item, b);
    } else if (k === 'scatter' || k === 'bubble' || k === 'interactive-brush') {
      res = renderScatter(w, h, pad, isFull, item, b);
    } else if (k === 'hexbin' && !item.id.includes('state')) {
      res = renderHexOrContour(w, h, pad, isFull, item, b);
    } else if (k === 'contour') {
      res = renderHexOrContour(w, h, pad, isFull, item, b);
    } else if (k === 'voronoi' || k === 'delaunay') {
      res = renderVoronoiOrDelaunay(w, h, pad, isFull, item, b);
    } else if (k === 'splom') {
      res = renderSPLOM(w, h, pad, isFull, item, b);
    } else if (k === 'histogram' || k === 'kde' || k === 'qq' || k === 'boxplot' || k === 'violin' || k === 'ridgeline' || k === 'beeswarm') {
      res = renderDistribution(w, h, pad, isFull, item, b);
    } else if (k === 'bar' || k === 'barh' || k === 'lollipop' || k === 'dot-plot' || k === 'grouped-bar' || k === 'stacked-bar' || k === 'diverging-bar' || k === 'marimekko') {
      res = renderBars(w, h, pad, isFull, item, b);
    } else if (k === 'heatmap') {
      res = renderHeatmap(w, h, pad, isFull, item, b);
    } else if (k === 'calendar') {
      res = renderCalendar(w, h, pad, isFull, item, b);
    } else if (k === 'line' || k === 'multi-line' || k === 'area' || k === 'stacked-area' || k === 'streamgraph' || k === 'band' || k === 'bollinger' || k === 'candlestick' || k === 'sparkline' || k === 'horizon' || k === 'slope' || k === 'bump') {
      res = renderLinesAndAreas(w, h, pad, isFull, item, b);
    } else if (k === 'treemap' || k === 'sunburst' || k === 'icicle' || k === 'circle-pack' || k === 'indented-tree' || k === 'dendrogram' || k === 'radial-tree') {
      res = renderHierarchy(w, h, pad, isFull, item, b);
    } else if (k === 'sankey' || k === 'chord' || k === 'force' || k === 'arc' || k === 'edge-bundling') {
      res = renderNetworks(w, h, pad, isFull, item, b);
    } else if (k === 'pie' || k === 'donut' || k === 'radial-bar' || k === 'radar') {
      res = renderRadial(w, h, pad, isFull, item, b);
    } else {
      res = renderParametricOrFun(w, h, pad, isFull, item, b);
    }

    return frameSVG(w, h, res.inner, isFull, b, item, res.leg, res.extraDefs);
  }

  function renderThumbnailSVG(item, overrideSampleKey) {
    return renderChartCore(item, false, overrideSampleKey);
  }

  function renderFullChartSVG(item, overrideSampleKey, colOverrides) {
    return renderChartCore(item, true, overrideSampleKey, colOverrides);
  }

  function attachStageBehavior(stageBox, item) {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
    if (!stageBox) return;
    const svg = stageBox.querySelector('svg');
    if (!svg) return;

    const tip = document.createElement('div');
    tip.className = 'd3-tooltip';
    tip.style.display = 'none';
    stageBox.appendChild(tip);

    let rafId = null;
    let playing = item.isAnimated;
    let phase = 0;

    const onMove = e => {
      const m = e.target.closest && e.target.closest('.d3-mark[data-tip]');
      if (!m) { tip.style.display = 'none'; return; }
      const rect = stageBox.getBoundingClientRect();
      tip.textContent = m.getAttribute('data-tip');
      tip.style.display = 'block';
      tip.style.left = `${Math.min(rect.width - 190, Math.max(8, e.clientX - rect.left + 12))}px`;
      tip.style.top = `${Math.max(8, e.clientY - rect.top - 32)}px`;
    };
    const onLeave = () => { tip.style.display = 'none'; };
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerleave', onLeave);

    if (item.isAnimated) {
      const animTargets = svg.querySelectorAll('.d3-mark, .d3-anim-path');
      const tick = () => {
        if (playing) {
          phase = (phase + 0.03) % (Math.PI * 2);
          const op = (0.72 + 0.25 * Math.sin(phase)).toFixed(2);
          animTargets.forEach((el, idx) => {
            if (idx % 3 === 0) el.style.opacity = op;
          });
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerleave', onLeave);
    };
  }

  function resolveSvgVariables(svgStr, forceLight) {
    const isLight = forceLight === true
      ? true
      : (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light');
    const map = {
      'var(--d3-bg, #13161A)': isLight ? '#FFFFFF' : '#13161A',
      'var(--d3-border, #232830)': isLight ? '#DCDCD4' : '#232830',
      'var(--d3-border, #2C333D)': isLight ? '#DCDCD4' : '#2C333D',
      'var(--d3-border, #262D38)': isLight ? '#DCDCD4' : '#262D38',
      'var(--d3-grid, #1E242C)': isLight ? '#E8E8E2' : '#1E242C',
      'var(--d3-grid, #242B35)': isLight ? '#E8E8E2' : '#242B35',
      'var(--d3-axis, #3A424F)': isLight ? '#8C94A0' : '#3A424F',
      'var(--d3-ink, #F2F2EE)': isLight ? '#111827' : '#F2F2EE',
      'var(--d3-muted, #8B929B)': isLight ? '#525A65' : '#8B929B'
    };
    let out = String(svgStr || '');
    Object.keys(map).forEach(k => { out = out.split(k).join(map[k]); });
    out = out.replace(/var\(--d3-[a-z0-9-]+,\s*([^)]+)\)/gi, '$1');
    return out;
  }

  return {
    renderThumbnailSVG,
    renderFullChartSVG,
    attachStageBehavior,
    resolveSvgVariables
  };
});
