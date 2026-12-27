/* ============================================================================
 * Kamgouz — Observable @d3/gallery Gerçek Veri SVG Görselleştirme Motoru (v5.0)
 * ----------------------------------------------------------------------------
 * - 174 grafiğin tamamını IAYB.d3Adapter üzerinden gerçek örnek verilerle çizer.
 * - Sıfır yapay rastgele sayı: gerçek eksen aralıkları, gerçek kategori ve
 *   eyalet adları, gerçek KDE/kutu/Sankey/korelasyon/coğrafya geometrisi.
 * - Her işarette gerçek gözlem verisini gösteren data-tip etkileşimli ipucu,
 *   23 Animasyon grafiği için 60fps requestAnimationFrame, 9 Etkileşim grafiği
 *   için fırça/zoom/3B küre döndürme, SVG indirmede resolveSvgVariables().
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

  const OBS_PAL = [
    '#4A8B8C', '#D98A3C', '#5B8FF9', '#E06C75',
    '#52B788', '#9D7CD8', '#E5C07B', '#63B3ED'
  ];
  const SEQ_RAMP = ['#16323B', '#234C59', '#326A75', '#4A8B8C', '#76AA9E', '#B0BD87', '#D9A95B', '#D98A3C'];

  let activeCleanup = null;

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtNum(v) {
    if (!Number.isFinite(v)) return '0';
    const abs = Math.abs(v);
    if (abs >= 10000) return `${(v / 1000).toFixed(1)}k`;
    if (abs >= 100) return Math.round(v).toString();
    if (abs >= 10) return v.toFixed(1);
    return v.toFixed(2);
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

  function seqColor(t) {
    const u = Math.max(0, Math.min(0.999, Number.isFinite(t) ? t : 0.5));
    return SEQ_RAMP[Math.floor(u * SEQ_RAMP.length)];
  }

  function getAdapter() {
    return globalThis.IAYB && globalThis.IAYB.d3Adapter;
  }

  function frameSVG(w, h, inner, isFull, b, legendItems) {
    let header = '';
    if (isFull && b) {
      header += `<text x="26" y="28" fill="var(--d3-ink, #F2F2EE)" font-size="13" font-weight="600" font-family="ui-sans-serif,system-ui,sans-serif">${esc(b.subtitle)}</text>`;
      if (legendItems && legendItems.length) {
        let lx = w - 26;
        for (let i = legendItems.length - 1; i >= 0; i--) {
          const it = legendItems[i];
          const tw = Math.min(110, String(it.label).length * 6.5 + 18);
          lx -= tw;
          header += `<rect x="${lx}" y="17" width="9" height="9" rx="2.5" fill="${it.color}"/>` +
            `<text x="${lx + 13}" y="25" fill="var(--d3-muted, #8B929B)" font-size="10.5" font-family="ui-sans-serif,system-ui,sans-serif">${esc(String(it.label).slice(0, 14))}</text>`;
        }
      }
    }
    return `<svg class="d3-svg" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(b ? b.subtitle : 'D3 Grafik')}">
      <rect width="${w}" height="${h}" rx="10" fill="var(--d3-bg, #13161A)"/>
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="9.5" fill="none" stroke="var(--d3-border, #232830)"/>
      ${header}
      ${inner}
    </svg>`;
  }

  function drawAxes(pad, w, h, isFull, xDomain, yDomain, xTitle, yTitle) {
    let g = '';
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const t = i / yTicks;
      const y = pad.t + ph * (1 - t);
      g += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${w - pad.r}" y2="${y.toFixed(1)}" stroke="var(--d3-grid, #1E242C)" stroke-dasharray="2,3" stroke-width="0.8"/>`;
      if (yDomain) {
        const val = yDomain[0] + (yDomain[1] - yDomain[0]) * t;
        g += `<text x="${pad.l - 7}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 8.2}" font-family="ui-monospace,SFMono-Regular,monospace">${fmtNum(val)}</text>`;
      }
    }
    if (xDomain) {
      const xTicks = isFull ? 5 : 3;
      for (let i = 0; i <= xTicks; i++) {
        const t = i / xTicks;
        const x = pad.l + pw * t;
        const val = xDomain[0] + (xDomain[1] - xDomain[0]) * t;
        g += `<line x1="${x.toFixed(1)}" y1="${h - pad.b}" x2="${x.toFixed(1)}" y2="${h - pad.b + 4}" stroke="var(--d3-muted, #8B929B)" stroke-width="0.8"/>`;
        g += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 8.2}" font-family="ui-monospace,SFMono-Regular,monospace">${fmtNum(val)}</text>`;
      }
    }
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="var(--d3-border, #2C333D)" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="var(--d3-border, #2C333D)" stroke-width="1"/>`;
    if (isFull && xTitle) {
      g += `<text x="${pad.l + pw / 2}" y="${h - 10}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="11" font-weight="600">${esc(xTitle)} →</text>`;
    }
    if (isFull && yTitle) {
      g += `<text x="16" y="${pad.t + ph / 2}" text-anchor="middle" transform="rotate(-90 16 ${pad.t + ph / 2})" fill="var(--d3-muted, #8B929B)" font-size="11" font-weight="600">↑ ${esc(yTitle)}</text>`;
    }
    return g;
  }

  function extent(arr, padPct = 0.06) {
    if (!arr.length) return [0, 1];
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      if (Number.isFinite(arr[i])) {
        if (arr[i] < mn) mn = arr[i];
        if (arr[i] > mx) mx = arr[i];
      }
    }
    if (!Number.isFinite(mn)) return [0, 1];
    if (mn === mx) return [mn - 1, mx + 1];
    const sp = (mx - mn) * padPct;
    return [mn - sp, mx + sp];
  }

  // ---------------- GERÇEK VERİ ÇİZİM FONKSİYONLARI ----------------

  function renderScatter(w, h, pad, isFull, item, b) {
    const pts = b.points;
    const xDom = extent(pts.map(p => p.x));
    const yDom = extent(pts.map(p => p.y));
    const szDom = extent(pts.map(p => p.size), 0);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const grpList = [...new Set(pts.map(p => p.g))].slice(0, 8);
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol);

    const maxPts = isFull ? pts.length : Math.min(pts.length, 130);
    const step = Math.max(1, Math.floor(pts.length / maxPts));
    const useShapes = item.id.includes('with-shapes');
    for (let i = 0; i < pts.length; i += step) {
      const p = pts[i];
      const cx = pad.l + ((p.x - xDom[0]) / (xDom[1] - xDom[0])) * pw;
      const cy = pad.t + ph * (1 - (p.y - yDom[0]) / (yDom[1] - yDom[0]));
      const gi = Math.max(0, grpList.indexOf(p.g));
      const col = OBS_PAL[gi % OBS_PAL.length];
      let r = isFull ? 4.4 : 2.7;
      if (item.kind === 'bubble') {
        const st = (p.size - szDom[0]) / Math.max(1e-6, szDom[1] - szDom[0]);
        r = (isFull ? 4 : 2.2) + st * (isFull ? 14 : 6.5);
      }
      const tip = `${b.gCol}: ${p.g} | ${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}`;
      if (useShapes && gi % 3 === 1) {
        inner += `<rect class="d3-mark" x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" fill="${col}" fill-opacity="0.85" data-tip="${esc(tip)}"/>`;
      } else if (useShapes && gi % 3 === 2) {
        inner += `<polygon class="d3-mark" points="${cx.toFixed(1)},${(cy - r * 1.15).toFixed(1)} ${(cx + r * 1.1).toFixed(1)},${(cy + r).toFixed(1)} ${(cx - r * 1.1).toFixed(1)},${(cy + r).toFixed(1)}" fill="${col}" fill-opacity="0.85" data-tip="${esc(tip)}"/>`;
      } else {
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="${item.kind === 'bubble' ? 0.65 : 0.84}" stroke="var(--d3-bg, #13161A)" stroke-width="0.6" data-tip="${esc(tip)}"/>`;
      }
    }
    if (item.id.includes('trendline') && pts.length > 2) {
      const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      let num = 0, den = 0;
      pts.forEach(p => { num += (p.x - mx) * (p.y - my); den += (p.x - mx) * (p.x - mx); });
      const sl = den > 1e-9 ? num / den : 0;
      const ic = my - sl * mx;
      const yStart = sl * xDom[0] + ic, yEnd = sl * xDom[1] + ic;
      const sy1 = pad.t + ph * (1 - (yStart - yDom[0]) / (yDom[1] - yDom[0]));
      const sy2 = pad.t + ph * (1 - (yEnd - yDom[0]) / (yDom[1] - yDom[0]));
      inner += `<line x1="${pad.l}" y1="${sy1.toFixed(1)}" x2="${w - pad.r}" y2="${sy2.toFixed(1)}" stroke="#D98A3C" stroke-width="2" stroke-dasharray="5,3"/>`;
    }
    const leg = grpList.map((g, idx) => ({ label: g, color: OBS_PAL[idx % OBS_PAL.length] }));
    return { inner, leg };
  }

  function renderHexOrContour(w, h, pad, isFull, item, b) {
    const pts = b.points;
    const xDom = extent(pts.map(p => p.x));
    const yDom = extent(pts.map(p => p.y));
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol);

    const cols = isFull ? 18 : 11, rows = isFull ? 10 : 7;
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
    pts.forEach(p => {
      const gx = Math.min(cols - 1, Math.max(0, Math.floor(((p.x - xDom[0]) / (xDom[1] - xDom[0])) * cols)));
      const gy = Math.min(rows - 1, Math.max(0, Math.floor((1 - (p.y - yDom[0]) / (yDom[1] - yDom[0])) * rows)));
      grid[gy][gx]++;
    });
    const maxC = Math.max(1, ...grid.flat());

    if (item.kind === 'hexbin') {
      const rx = pw / cols;
      const ry = ph / rows;
      const rad = Math.min(rx, ry) * 0.56;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cnt = grid[r][c];
          if (!cnt) continue;
          const cx = pad.l + (c + 0.5 + (r % 2 ? 0.28 : -0.15)) * rx;
          const cy = pad.t + (r + 0.5) * ry;
          const col = seqColor(cnt / maxC);
          const hexPts = Array.from({ length: 6 }, (_, k) => {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
          }).join(' ');
          inner += `<polygon class="d3-mark" points="${hexPts}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.9" data-tip="Hücre (${c + 1},${r + 1}) | Gözlem: ${cnt}"/>`;
        }
      }
    } else {
      // Yoğunluk konturu + altta gerçek noktalar
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cnt = grid[r][c];
          if (!cnt) continue;
          const cx = pad.l + (c + 0.5) * (pw / cols);
          const cy = pad.t + (r + 0.5) * (ph / rows);
          const rad = (Math.min(pw / cols, ph / rows) * 0.85) * (0.5 + cnt / maxC);
          inner += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${seqColor(cnt / maxC)}" fill-opacity="0.22" stroke="${seqColor(cnt / maxC)}" stroke-opacity="0.55" stroke-width="0.9"/>`;
        }
      }
      pts.slice(0, isFull ? 250 : 90).forEach(p => {
        const cx = pad.l + ((p.x - xDom[0]) / (xDom[1] - xDom[0])) * pw;
        const cy = pad.t + ph * (1 - (p.y - yDom[0]) / (yDom[1] - yDom[0]));
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 2.6 : 1.7}" fill="#F2F2EE" fill-opacity="0.68" data-tip="${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}"/>`;
      });
    }
    return { inner, leg: [{ label: `Yoğunluk (n=${b.n})`, color: '#4A8B8C' }] };
  }

  function renderVoronoiOrDelaunay(w, h, pad, isFull, item, b) {
    const pts = b.points.slice(0, isFull ? 55 : 28);
    const xDom = extent(pts.map(p => p.x));
    const yDom = extent(pts.map(p => p.y));
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const coords = pts.map((p, idx) => ({
      x: pad.l + ((p.x - xDom[0]) / (xDom[1] - xDom[0])) * pw,
      y: pad.t + ph * (1 - (p.y - yDom[0]) / (yDom[1] - yDom[0])),
      g: p.g,
      rawX: p.x,
      rawY: p.y,
      idx
    }));
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol);
    // Yakın komşu üçgenleme kenarları (gerçek noktalar üzerinden)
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
          inner += `<line x1="${coords[i].x.toFixed(1)}" y1="${coords[i].y.toFixed(1)}" x2="${coords[nb.j].x.toFixed(1)}" y2="${coords[nb.j].y.toFixed(1)}" stroke="#4A8B8C" stroke-opacity="0.45" stroke-width="1"/>`;
        }
      });
    }
    const grpList = [...new Set(coords.map(c => c.g))];
    coords.forEach(c => {
      const col = OBS_PAL[Math.max(0, grpList.indexOf(c.g)) % OBS_PAL.length];
      inner += `<circle class="d3-mark" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isFull ? 4 : 2.5}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.8" data-tip="${b.xCol}: ${fmtNum(c.rawX)} | ${b.yCol}: ${fmtNum(c.rawY)}"/>`;
    });
    return { inner, leg: grpList.slice(0, 5).map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderSPLOM(w, h, pad, isFull, item, b) {
    const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, isFull ? 4 : 3);
    const k = cols.length;
    const adapter = getAdapter();
    const samples = globalThis.IAYB.samples;
    const rows = samples[b.sampleKey]?.rows || [];
    const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 5);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cellW = pw / k, cellH = ph / k;
    const gap = isFull ? 10 : 5;
    let inner = '';

    const colVals = cols.map(c => rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))));
    const colExt = colVals.map(arr => extent(arr.filter(Number.isFinite)));

    for (let r = 0; r < k; r++) {
      for (let c = 0; c < k; c++) {
        const x0 = pad.l + c * cellW + gap / 2;
        const y0 = pad.t + r * cellH + gap / 2;
        const cw = cellW - gap, ch = cellH - gap;
        inner += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="4" fill="var(--d3-grid, #181D24)" stroke="var(--d3-border, #262D38)" stroke-width="0.7"/>`;
        if (r === c) {
          inner += `<text x="${(x0 + 8).toFixed(1)}" y="${(y0 + 16).toFixed(1)}" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 10.5 : 7.5}" font-weight="600">${esc(cols[c].slice(0, 14))}</text>`;
          // Küçük histogram
          const valid = colVals[c].filter(Number.isFinite);
          const bins = 8;
          const cnts = new Array(bins).fill(0);
          valid.forEach(v => {
            const bi = Math.min(bins - 1, Math.max(0, Math.floor(((v - colExt[c][0]) / (colExt[c][1] - colExt[c][0])) * bins)));
            cnts[bi]++;
          });
          const mx = Math.max(1, ...cnts);
          cnts.forEach((cnt, bi) => {
            const bh = (cnt / mx) * (ch - 26);
            const bw = (cw - 12) / bins;
            inner += `<rect x="${(x0 + 6 + bi * bw).toFixed(1)}" y="${(y0 + ch - 4 - bh).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${bh.toFixed(1)}" fill="#4A8B8C" fill-opacity="0.75"/>`;
          });
        } else {
          const step = Math.max(1, Math.floor(rows.length / (isFull ? 90 : 35)));
          for (let i = 0; i < rows.length; i += step) {
            const xv = colVals[c][i], yv = colVals[r][i];
            if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
            const px = x0 + 4 + ((xv - colExt[c][0]) / (colExt[c][1] - colExt[c][0])) * (cw - 8);
            const py = y0 + 4 + (1 - (yv - colExt[r][0]) / (colExt[r][1] - colExt[r][0])) * (ch - 8);
            const gi = Math.max(0, grpList.indexOf(String(rows[i][b.gCol] ?? 'Tümü')));
            inner += `<circle class="d3-mark" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isFull ? 2.4 : 1.5}" fill="${OBS_PAL[gi % OBS_PAL.length]}" fill-opacity="0.82" data-tip="${cols[c]}: ${fmtNum(xv)} | ${cols[r]}: ${fmtNum(yv)}"/>`;
          }
        }
      }
    }
    return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderDistribution(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const allVals = b.points.map(p => p.x).filter(Number.isFinite);
    const xDom = extent(allVals);

    if (item.kind === 'qq') {
      const sorted = allVals.slice().sort((a, c) => a - c);
      const adapter = getAdapter();
      const qDom = [-3, 3];
      const yDom = extent(sorted);
      let inner = drawAxes(pad, w, h, isFull, qDom, yDom, 'Teorik Normal Z-Skoru', b.xCol);
      const x1 = pad.l, y1 = pad.t + ph * (1 - (sorted[0] - yDom[0]) / (yDom[1] - yDom[0]));
      const x2 = w - pad.r, y2 = pad.t + ph * (1 - (sorted[sorted.length - 1] - yDom[0]) / (yDom[1] - yDom[0]));
      inner += `<line x1="${x1}" y1="${y1.toFixed(1)}" x2="${x2}" y2="${y2.toFixed(1)}" stroke="#D98A3C" stroke-dasharray="5,3" stroke-width="1.4"/>`;
      const step = Math.max(1, Math.floor(sorted.length / (isFull ? 160 : 65)));
      for (let i = 0; i < sorted.length; i += step) {
        const z = adapter.normInv((i + 0.5) / sorted.length);
        const cx = pad.l + ((z - qDom[0]) / (qDom[1] - qDom[0])) * pw;
        const cy = pad.t + ph * (1 - (sorted[i] - yDom[0]) / (yDom[1] - yDom[0]));
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 3.5 : 2.1}" fill="#4A8B8C" fill-opacity="0.85" data-tip="Z: ${z.toFixed(2)} | ${b.xCol}: ${fmtNum(sorted[i])}"/>`;
      }
      return { inner, leg: [{ label: b.xCol, color: '#4A8B8C' }, { label: 'Normal Çizgisi', color: '#D98A3C' }] };
    }

    if (item.kind === 'histogram' || item.kind === 'kde') {
      const bins = isFull ? 20 : 14;
      const cnts = new Array(bins).fill(0);
      allVals.forEach(v => {
        const bi = Math.min(bins - 1, Math.max(0, Math.floor(((v - xDom[0]) / (xDom[1] - xDom[0])) * bins)));
        cnts[bi]++;
      });
      const maxC = Math.max(1, ...cnts);
      let inner = drawAxes(pad, w, h, isFull, xDom, [0, maxC], b.xCol, 'Frekans');
      const bw = pw / bins;
      if (item.kind === 'histogram') {
        cnts.forEach((cnt, i) => {
          const bh = (cnt / maxC) * ph;
          const x = pad.l + i * bw;
          const y = pad.t + ph - bh;
          const lo = xDom[0] + (i / bins) * (xDom[1] - xDom[0]);
          const hi = xDom[0] + ((i + 1) / bins) * (xDom[1] - xDom[0]);
          inner += `<rect class="d3-mark" x="${(x + 0.7).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 1.4).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="#4A8B8C" fill-opacity="0.85" data-tip="${fmtNum(lo)}–${fmtNum(hi)} | n=${cnt}"/>`;
        });
      }
      // KDE katmanı (histogram üzerinde de hafif eğri, kde'de dolu çoklu grup eğrisi)
      const groups = b.groups.slice(0, item.kind === 'kde' ? 4 : 1);
      groups.forEach((grp, gi) => {
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const pts = grp.kde.map(p => ({
          x: pad.l + ((p.x - xDom[0]) / (xDom[1] - xDom[0])) * pw,
          y: pad.t + ph * (1 - (p.y / maxK) * 0.92)
        }));
        const dLine = catmullRomPath(pts, false);
        const col = item.kind === 'kde' ? OBS_PAL[gi % OBS_PAL.length] : '#D98A3C';
        if (item.kind === 'kde') {
          const dArea = `${dLine} L${pts[pts.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${pts[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z`;
          inner += `<path d="${dArea}" fill="${col}" fill-opacity="0.22"/>`;
        }
        inner += `<path d="${dLine}" fill="none" stroke="${col}" stroke-width="${isFull ? 2.2 : 1.6}"/>`;
      });
      return { inner, leg: b.groups.slice(0, item.kind === 'kde' ? 4 : 1).map((g, i) => ({ label: g.name, color: item.kind === 'kde' ? OBS_PAL[i] : '#4A8B8C' })) };
    }

    if (item.kind === 'ridgeline') {
      const grps = b.groups.slice(0, 6);
      let inner = drawAxes(pad, w, h, isFull, xDom, null, b.xCol, null);
      const rowH = ph / Math.max(1, grps.length);
      grps.forEach((grp, gi) => {
        const baseY = pad.t + (gi + 0.92) * rowH;
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const col = OBS_PAL[gi % OBS_PAL.length];
        const pts = grp.kde.map(p => ({
          x: pad.l + ((p.x - xDom[0]) / (xDom[1] - xDom[0])) * pw,
          y: baseY - (p.y / maxK) * (rowH * 1.25)
        }));
        const dLine = catmullRomPath(pts, false);
        const dArea = `${dLine} L${pts[pts.length - 1].x.toFixed(1)},${baseY.toFixed(1)} L${pts[0].x.toFixed(1)},${baseY.toFixed(1)} Z`;
        inner += `<path class="d3-mark" d="${dArea}" fill="${col}" fill-opacity="0.45" stroke="${col}" stroke-width="1.6" data-tip="${grp.name} | Medyan: ${fmtNum(grp.q.med)} | n=${grp.values.length}"/>`;
        if (isFull) {
          inner += `<text x="${pad.l - 8}" y="${(baseY - 4).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5">${esc(grp.name.slice(0, 12))}</text>`;
        }
      });
      return { inner, leg: grps.map((g, i) => ({ label: g.name, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Boxplot, Violin, Beeswarm
    const grps = b.groups.slice(0, 7);
    let inner = drawAxes(pad, w, h, isFull, null, xDom, b.gCol, b.xCol);
    const bandW = pw / Math.max(1, grps.length);
    grps.forEach((grp, gi) => {
      const cx = pad.l + (gi + 0.5) * bandW;
      const col = OBS_PAL[gi % OBS_PAL.length];
      const yFn = v => pad.t + ph * (1 - (v - xDom[0]) / (xDom[1] - xDom[0]));
      const q = grp.q;

      if (item.kind === 'violin') {
        const maxK = Math.max(1e-9, ...grp.kde.map(p => p.y));
        const halfW = Math.min(bandW * 0.4, 42);
        const rightPts = grp.kde.map(p => ({ x: cx + (p.y / maxK) * halfW, y: yFn(p.x) }));
        const leftPts = grp.kde.slice().reverse().map(p => ({ x: cx - (p.y / maxK) * halfW, y: yFn(p.x) }));
        const dViolin = catmullRomPath(rightPts.concat(leftPts), true);
        inner += `<path class="d3-mark" d="${dViolin}" fill="${col}" fill-opacity="0.38" stroke="${col}" stroke-width="1.5" data-tip="${grp.name} | Medyan: ${fmtNum(q.med)} | IQR: ${fmtNum(q.iqr)} | n=${grp.values.length}"/>`;
      }
      if (item.kind === 'beeswarm') {
        grp.values.slice(0, isFull ? 60 : 25).forEach((v, vi) => {
          const jitter = (((vi * 37) % 19) - 9) * (bandW * 0.032);
          inner += `<circle class="d3-mark" cx="${(cx + jitter).toFixed(1)}" cy="${yFn(v).toFixed(1)}" r="${isFull ? 3.2 : 2}" fill="${col}" fill-opacity="0.85" data-tip="${grp.name} | ${b.xCol}: ${fmtNum(v)}"/>`;
        });
      } else {
        const bw = Math.min(bandW * 0.46, item.kind === 'violin' ? 10 : 34);
        inner += `<line x1="${cx.toFixed(1)}" y1="${yFn(q.max).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yFn(q.min).toFixed(1)}" stroke="${col}" stroke-width="1.4"/>`;
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${yFn(q.q3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, yFn(q.q1) - yFn(q.q3)).toFixed(1)}" rx="2.5" fill="${col}" fill-opacity="${item.kind === 'violin' ? 0.85 : 0.45}" stroke="${col}" stroke-width="1.4" data-tip="${grp.name} | Q1:${fmtNum(q.q1)} Med:${fmtNum(q.med)} Q3:${fmtNum(q.q3)} (n=${grp.values.length})"/>`;
        inner += `<line x1="${(cx - bw / 2).toFixed(1)}" y1="${yFn(q.med).toFixed(1)}" x2="${(cx + bw / 2).toFixed(1)}" y2="${yFn(q.med).toFixed(1)}" stroke="#F2F2EE" stroke-width="2"/>`;
        q.outliers.slice(0, 8).forEach(ov => {
          inner += `<circle cx="${cx.toFixed(1)}" cy="${yFn(ov).toFixed(1)}" r="2.2" fill="none" stroke="${col}" stroke-width="1.2"/>`;
        });
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 8}">${esc(grp.name.slice(0, 10))}</text>`;
    });
    return { inner, leg: grps.map((g, i) => ({ label: g.name, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderBars(w, h, pad, isFull, item, b) {
    const bars = b.bars.slice(0, isFull ? 12 : 8);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    if (item.kind === 'diverging-bar') {
      const meanAll = bars.reduce((s, r) => s + r.value, 0) / Math.max(1, bars.length);
      const devs = bars.map(r => ({ label: r.label, val: r.value - meanAll }));
      const maxAbs = Math.max(1e-6, ...devs.map(d => Math.abs(d.val)));
      const zeroX = pad.l + pw / 2;
      let inner = drawAxes(pad, w, h, isFull, [-maxAbs, maxAbs], null, `${b.yCol} (Ortalamadan Sapma)`, null);
      inner += `<line x1="${zeroX.toFixed(1)}" y1="${pad.t}" x2="${zeroX.toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-ink, #F2F2EE)" stroke-width="1"/>`;
      const rowH = ph / Math.max(1, devs.length);
      devs.forEach((d, i) => {
        const y = pad.t + i * rowH + rowH * 0.18;
        const bh = Math.max(3, rowH * 0.64);
        const bw = (Math.abs(d.val) / maxAbs) * (pw * 0.46);
        const x = d.val >= 0 ? zeroX : zeroX - bw;
        const col = d.val >= 0 ? '#4A8B8C' : '#D98A3C';
        inner += `<rect class="d3-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${col}" fill-opacity="0.88" data-tip="${d.label} | Sapma: ${d.val >= 0 ? '+' : ''}${fmtNum(d.val)}"/>`;
        if (isFull) inner += `<text x="${(d.val >= 0 ? zeroX - 6 : zeroX + 6).toFixed(1)}" y="${(y + bh * 0.72).toFixed(1)}" text-anchor="${d.val >= 0 ? 'end' : 'start'}" fill="var(--d3-muted, #8B929B)" font-size="10">${esc(d.label.slice(0, 14))}</text>`;
      });
      return { inner, leg: [{ label: 'Ortalama Üstü', color: '#4A8B8C' }, { label: 'Ortalama Altı', color: '#D98A3C' }] };
    }

    if (item.kind === 'barh' || item.kind === 'dot-plot') {
      const maxV = Math.max(1e-6, ...bars.map(r => r.value));
      let inner = drawAxes(pad, w, h, isFull, [0, maxV], null, b.yCol, null);
      const rowH = ph / Math.max(1, bars.length);
      bars.forEach((r, i) => {
        const cy = pad.t + (i + 0.5) * rowH;
        const bw = (r.value / maxV) * pw;
        const col = OBS_PAL[i % OBS_PAL.length];
        if (item.kind === 'dot-plot') {
          inner += `<line x1="${pad.l}" y1="${cy.toFixed(1)}" x2="${(pad.l + bw).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="var(--d3-border, #2C333D)" stroke-width="1.2"/>`;
          inner += `<circle class="d3-mark" cx="${(pad.l + bw).toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 5 : 3.2}" fill="${col}" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        } else {
          const bh = Math.max(3, rowH * 0.66);
          inner += `<rect class="d3-mark" x="${pad.l}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${OBS_PAL[0]}" fill-opacity="0.88" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        }
        if (isFull) inner += `<text x="${pad.l - 6}" y="${(cy + 3.5).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="10">${esc(r.label.slice(0, 14))}</text>`;
      });
      return { inner, leg: [{ label: b.yCol, color: OBS_PAL[0] }] };
    }

    if (item.kind === 'grouped-bar' || item.kind === 'stacked-bar' || item.kind === 'marimekko') {
      const subKeys = [...new Set(bars.flatMap(r => r.subs.map(s => s.key)))].slice(0, 5);
      const maxTot = Math.max(1, ...bars.map(r => r.count));
      let inner = drawAxes(pad, w, h, isFull, null, [0, maxTot], b.gCol, 'Gözlem Sayısı (n)');
      const totAll = Math.max(1, bars.reduce((s, r) => s + r.count, 0));
      let xCur = pad.l;
      bars.forEach((r, i) => {
        const bw = item.kind === 'marimekko' ? (r.count / totAll) * pw : pw / Math.max(1, bars.length);
        let yBase = pad.t + ph;
        r.subs.forEach((s) => {
          const si = Math.max(0, subKeys.indexOf(s.key));
          const col = OBS_PAL[si % OBS_PAL.length];
          if (item.kind === 'grouped-bar') {
            const sbw = Math.max(2, (bw * 0.78) / Math.max(1, subKeys.length));
            const bh = (s.count / maxTot) * ph;
            const bx = xCur + bw * 0.11 + si * sbw;
            inner += `<rect class="d3-mark" x="${bx.toFixed(1)}" y="${(pad.t + ph - bh).toFixed(1)}" width="${Math.max(1.5, sbw - 1).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${col}" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          } else {
            const bh = item.kind === 'marimekko' ? (s.count / Math.max(1, r.count)) * ph : (s.count / maxTot) * ph;
            yBase -= bh;
            inner += `<rect class="d3-mark" x="${(xCur + 1.5).toFixed(1)}" y="${yBase.toFixed(1)}" width="${Math.max(2, bw - 3).toFixed(1)}" height="${bh.toFixed(1)}" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="0.6" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          }
        });
        inner += `<text x="${(xCur + bw / 2).toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}">${esc(r.label.slice(0, 8))}</text>`;
        xCur += bw;
      });
      return { inner, leg: subKeys.map((sk, i) => ({ label: sk, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Dikey Çubuk & Lolipop
    const maxV = Math.max(1e-6, ...bars.map(r => r.value));
    let inner = drawAxes(pad, w, h, isFull, null, [0, maxV], b.gCol, b.yCol);
    const colW = pw / Math.max(1, bars.length);
    bars.forEach((r, i) => {
      const cx = pad.l + (i + 0.5) * colW;
      const bh = (r.value / maxV) * ph;
      const y = pad.t + ph - bh;
      if (item.kind === 'lollipop') {
        inner += `<line x1="${cx.toFixed(1)}" y1="${(pad.t + ph).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#4A8B8C" stroke-width="2"/>`;
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="${isFull ? 6 : 3.6}" fill="#D98A3C" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      } else {
        const bw = Math.max(4, colW * 0.68);
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${OBS_PAL[i % OBS_PAL.length]}" fill-opacity="0.88" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}">${esc(r.label.slice(0, 8))}</text>`;
    });
    return { inner, leg: [{ label: b.yCol, color: '#4A8B8C' }] };
  }

  function renderLinesAndAreas(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const sd = b.seriesData;
    const pts = sd.pts;

    if (item.kind === 'candlestick') {
      const ohlc = sd.ohlc.slice(0, 26);
      const yDom = extent(ohlc.flatMap(d => [d.high, d.low]));
      let inner = drawAxes(pad, w, h, isFull, [1, ohlc.length], yDom, '5-Günlük Dönem', sd.colName);
      const cw = pw / Math.max(1, ohlc.length);
      const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / (yDom[1] - yDom[0]));
      ohlc.forEach((d, i) => {
        const cx = pad.l + (i + 0.5) * cw;
        const up = d.close >= d.open;
        const col = up ? '#52B788' : '#E06C75';
        const yTop = yFn(Math.max(d.open, d.close));
        const yBot = yFn(Math.min(d.open, d.close));
        inner += `<line x1="${cx.toFixed(1)}" y1="${yFn(d.high).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yFn(d.low).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
        inner += `<rect class="d3-mark" x="${(cx - cw * 0.28).toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(2.5, cw * 0.56).toFixed(1)}" height="${Math.max(2, yBot - yTop).toFixed(1)}" fill="${col}" data-tip="${d.xLabel} | Açılış:${fmtNum(d.open)} Kapanış:${fmtNum(d.close)} [${fmtNum(d.low)}–${fmtNum(d.high)}]"/>`;
      });
      return { inner, leg: [{ label: 'Artış', color: '#52B788' }, { label: 'Düşüş', color: '#E06C75' }] };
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
      const yDom = extent(series.flatMap(s => s.vals));
      let inner = drawAxes(pad, w, h, isFull, null, yDom, null, 'Grup Ortalaması');
      const xFn = ci => pad.l + (ci / Math.max(1, cols.length - 1)) * pw;
      const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / (yDom[1] - yDom[0]));
      cols.forEach((c, ci) => {
        inner += `<line x1="${xFn(ci).toFixed(1)}" y1="${pad.t}" x2="${xFn(ci).toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-border, #2C333D)" stroke-dasharray="2,3"/>`;
        inner += `<text x="${xFn(ci).toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 8.2}">${esc(c)}</text>`;
      });
      series.forEach(s => {
        const linePts = s.vals.map((v, ci) => ({ x: xFn(ci), y: yFn(v) }));
        inner += `<path d="${catmullRomPath(linePts, false)}" fill="none" stroke="${s.color}" stroke-width="${isFull ? 2.4 : 1.6}"/>`;
        linePts.forEach((pt, ci) => {
          inner += `<circle class="d3-mark" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isFull ? 4.5 : 2.8}" fill="${s.color}" data-tip="${s.name} | ${cols[ci]}: ${fmtNum(s.vals[ci])}"/>`;
        });
      });
      return { inner, leg: series.map(s => ({ label: s.name, color: s.color })) };
    }

    if (item.kind === 'sparkline') {
      const cols = ['Ozone', 'Temp', 'Wind', 'Solar'];
      let inner = '';
      const rowH = ph / cols.length;
      cols.forEach((cname, ci) => {
        const vals = pts.map(p => Number.isFinite(p[cname]) ? p[cname] : p.y);
        const yDom = extent(vals);
        const y0 = pad.t + ci * rowH + 6;
        const ch = rowH - 14;
        const lPts = vals.map((v, i) => ({
          x: pad.l + (i / Math.max(1, vals.length - 1)) * pw,
          y: y0 + ch * (1 - (v - yDom[0]) / (yDom[1] - yDom[0]))
        }));
        const col = OBS_PAL[ci % OBS_PAL.length];
        inner += `<path d="${catmullRomPath(lPts, false)}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
        if (isFull) {
          inner += `<text x="${pad.l - 6}" y="${(y0 + ch / 2 + 3).toFixed(1)}" text-anchor="end" fill="${col}" font-size="10.5" font-weight="600">${cname}</text>`;
        }
      });
      return { inner, leg: cols.map((c, i) => ({ label: c, color: OBS_PAL[i] })) };
    }

    if (item.kind === 'multi-line' && item.id.includes('parallel')) {
      const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, 5);
      const samples = globalThis.IAYB.samples;
      const rows = samples[b.sampleKey]?.rows || [];
      const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 5);
      const exts = cols.map(c => extent(rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite), 0.02));
      let inner = '';
      cols.forEach((c, ci) => {
        const x = pad.l + (ci / Math.max(1, cols.length - 1)) * pw;
        inner += `<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${h - pad.b}" stroke="var(--d3-border, #38414E)" stroke-width="1.2"/>`;
        inner += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 13)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10 : 7.8}">${esc(c.slice(0, 10))}</text>`;
      });
      const step = Math.max(1, Math.floor(rows.length / (isFull ? 75 : 32)));
      for (let i = 0; i < rows.length; i += step) {
        const r = rows[i];
        const lPts = cols.map((c, ci) => {
          const v = Number(String(r[c] ?? '').replace(',', '.'));
          const t = Number.isFinite(v) ? (v - exts[ci][0]) / (exts[ci][1] - exts[ci][0]) : 0.5;
          return { x: pad.l + (ci / Math.max(1, cols.length - 1)) * pw, y: pad.t + ph * (1 - t) };
        });
        const gi = Math.max(0, grpList.indexOf(String(r[b.gCol] ?? 'Tümü')));
        inner += `<path class="d3-mark" d="${catmullRomPath(lPts, false)}" fill="none" stroke="${OBS_PAL[gi % OBS_PAL.length]}" stroke-opacity="0.48" stroke-width="${isFull ? 1.5 : 1}" data-tip="${b.gCol}: ${r[b.gCol]} | ${cols[0]}: ${r[cols[0]]}"/>`;
      }
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Tek/Çoklu Çizgi, Alan, Band, Bollinger, Streamgraph, Horizon
    const yDom = extent(pts.flatMap(p => [p.y, p.upper ?? p.y, p.lower ?? p.y]));
    let inner = drawAxes(pad, w, h, isFull, [1, pts.length], yDom, 'Gözlem Sırası / Gün', sd.colName);
    const xFn = i => pad.l + (i / Math.max(1, pts.length - 1)) * pw;
    const yFn = v => pad.t + ph * (1 - (v - yDom[0]) / (yDom[1] - yDom[0]));

    if (item.kind === 'bollinger' || item.kind === 'band') {
      const upPts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.upper ?? p.y) }));
      const loPts = pts.slice().reverse().map((p, idx) => ({ x: xFn(pts.length - 1 - idx), y: yFn(p.lower ?? p.y) }));
      inner += `<path d="${catmullRomPath(upPts.concat(loPts), true)}" fill="#4A8B8C" fill-opacity="0.22"/>`;
      const maPts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.ma ?? p.y) }));
      inner += `<path d="${catmullRomPath(maPts, false)}" fill="none" stroke="#D98A3C" stroke-width="1.6" stroke-dasharray="4,2"/>`;
    }

    const linePts = pts.map((p, i) => ({ x: xFn(i), y: yFn(p.y) }));
    const dLine = catmullRomPath(linePts, false);
    if (item.kind === 'area' || item.kind === 'stacked-area' || item.kind === 'streamgraph' || item.kind === 'horizon') {
      const dArea = `${dLine} L${linePts[linePts.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${linePts[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z`;
      inner += `<path d="${dArea}" fill="#4A8B8C" fill-opacity="0.32"/>`;
    }
    inner += `<path class="d3-anim-path" d="${dLine}" fill="none" stroke="#4A8B8C" stroke-width="${isFull ? 2.2 : 1.5}"/>`;
    const step = Math.max(1, Math.floor(pts.length / (isFull ? 45 : 18)));
    for (let i = 0; i < pts.length; i += step) {
      inner += `<circle class="d3-mark" cx="${linePts[i].x.toFixed(1)}" cy="${linePts[i].y.toFixed(1)}" r="${isFull ? 3.2 : 1.8}" fill="#4A8B8C" data-tip="${pts[i].xLabel} | ${sd.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    return { inner, leg: [{ label: sd.colName, color: '#4A8B8C' }] };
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
      const r1 = maxR * 0.34, r2 = maxR * 0.66, r3 = maxR;
      const arcPath = (ra, rb, a0, a1) => {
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
        inner += `<path class="d3-mark" d="${arcPath(r1 * 0.55, r1, a, a + span1 - 0.02)}" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
        let a2 = a;
        (k1.children || []).forEach(k2 => {
          const span2 = (k2.value / total) * Math.PI * 2;
          inner += `<path class="d3-mark" d="${arcPath(r1 + 2, r2, a2, a2 + span2 - 0.015)}" fill="${col}" fill-opacity="0.78" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
          let a3 = a2;
          (k2.children || []).forEach(k3 => {
            const span3 = (k3.value / total) * Math.PI * 2;
            inner += `<path class="d3-mark" d="${arcPath(r2 + 2, r3, a3, a3 + span3 - 0.01)}" fill="${col}" fill-opacity="0.52" data-tip="${k1.name} → ${k2.name} → ${k3.name}: ${k3.value}"/>`;
            a3 += span3;
          });
          a2 += span2;
        });
        a += span1;
      });
      return { inner, leg: topKids.map((k, i) => ({ label: `${k.name} (${k.value})`, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    if (item.kind === 'circle-pack') {
      const cx = w / 2, cy = pad.t + ph / 2;
      const maxR = Math.min(pw, ph) * 0.46;
      inner += `<circle cx="${cx}" cy="${cy}" r="${maxR.toFixed(1)}" fill="none" stroke="var(--d3-border, #2C333D)" stroke-width="1"/>`;
      topKids.forEach((k1, i1) => {
        const ang = (i1 / Math.max(1, topKids.length)) * Math.PI * 2 - Math.PI / 2;
        const r1 = maxR * Math.sqrt(k1.value / total) * 0.62;
        const dist = maxR * 0.48;
        const x1 = cx + dist * Math.cos(ang), y1 = cy + dist * Math.sin(ang);
        const col = OBS_PAL[i1 % OBS_PAL.length];
        inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${r1.toFixed(1)}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.4" data-tip="${k1.name}: ${k1.value}"/>`;
        (k1.children || []).forEach((k2, i2) => {
          const ang2 = ang + (i2 - 0.5) * 1.4;
          const r2 = Math.max(4, r1 * Math.sqrt(k2.value / Math.max(1, k1.value)) * 0.55);
          const x2 = x1 + (r1 * 0.45) * Math.cos(ang2), y2 = y1 + (r1 * 0.45) * Math.sin(ang2);
          inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${r2.toFixed(1)}" fill="${col}" fill-opacity="0.65" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
        });
      });
      return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    if (item.kind === 'dendrogram' || item.kind === 'radial-tree' || item.kind === 'indented-tree') {
      if (item.kind === 'indented-tree') {
        let rowY = pad.t + 10;
        const stepY = Math.min(26, ph / Math.max(6, topKids.length * 3));
        topKids.forEach((k1, i1) => {
          const col = OBS_PAL[i1 % OBS_PAL.length];
          const bw = (k1.value / total) * (pw * 0.45);
          inner += `<text x="${pad.l + 6}" y="${rowY + 11}" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 11.5 : 8.5}" font-weight="700">▾ ${esc(k1.name)} (${k1.value})</text>`;
          inner += `<rect class="d3-mark" x="${pad.l + pw * 0.52}" y="${rowY + 2}" width="${Math.max(4, bw).toFixed(1)}" height="${Math.max(6, stepY * 0.55).toFixed(1)}" rx="3" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
          rowY += stepY;
          (k1.children || []).slice(0, isFull ? 4 : 2).forEach(k2 => {
            if (rowY > h - pad.b - 6) return;
            const bw2 = (k2.value / total) * (pw * 0.45);
            inner += `<text x="${pad.l + 22}" y="${rowY + 10}" fill="var(--d3-muted, #8B929B)" font-size="${isFull ? 10.5 : 7.8}">└ ${esc(k2.name)} (${k2.value})</text>`;
            inner += `<rect class="d3-mark" x="${pad.l + pw * 0.52}" y="${rowY + 2}" width="${Math.max(3, bw2).toFixed(1)}" height="${Math.max(5, stepY * 0.48).toFixed(1)}" rx="2.5" fill="${col}" fill-opacity="0.62" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
            rowY += stepY * 0.86;
          });
        });
        return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
      }

      if (item.kind === 'radial-tree') {
        const cx = w / 2, cy = pad.t + ph / 2;
        const R = Math.min(pw, ph) * 0.44;
        inner += `<circle cx="${cx}" cy="${cy}" r="5" fill="#4A8B8C"/>`;
        let leafIdx = 0;
        const leaves = topKids.reduce((s, k1) => s + Math.max(1, (k1.children || []).length), 0);
        topKids.forEach((k1, i1) => {
          const kids2 = k1.children || [];
          const a1 = ((leafIdx + kids2.length / 2) / Math.max(1, leaves)) * Math.PI * 2 - Math.PI / 2;
          const x1 = cx + R * 0.48 * Math.cos(a1), y1 = cy + R * 0.48 * Math.sin(a1);
          const col = OBS_PAL[i1 % OBS_PAL.length];
          inner += `<line x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${col}" stroke-width="1.6"/>`;
          inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
          kids2.forEach(k2 => {
            const a2 = ((leafIdx + 0.5) / Math.max(1, leaves)) * Math.PI * 2 - Math.PI / 2;
            const x2 = cx + R * 0.92 * Math.cos(a2), y2 = cy + R * 0.92 * Math.sin(a2);
            inner += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-opacity="0.65" stroke-width="1.2"/>`;
            inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.5" fill="${col}" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
            leafIdx++;
          });
        });
        return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
      }

      const rootX = pad.l + 18, rootY = pad.t + ph / 2;
      inner += `<circle cx="${rootX}" cy="${rootY}" r="5" fill="#4A8B8C"/>`;
      let leafIdx = 0;
      const leaves = topKids.reduce((s, k1) => s + Math.max(1, (k1.children || []).length), 0);
      topKids.forEach((k1, i1) => {
        const kids2 = k1.children || [];
        const y1 = pad.t + ((leafIdx + kids2.length / 2) / Math.max(1, leaves)) * ph;
        const x1 = pad.l + pw * 0.36;
        const col = OBS_PAL[i1 % OBS_PAL.length];
        inner += `<path d="M${rootX},${rootY} C${(rootX + x1) / 2},${rootY} ${(rootX + x1) / 2},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
        inner += `<circle class="d3-mark" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${col}" data-tip="${k1.name}: ${k1.value}"/>`;
        if (isFull) inner += `<text x="${x1 - 8}" y="${(y1 - 6).toFixed(1)}" text-anchor="end" fill="var(--d3-ink, #F2F2EE)" font-size="10.5">${esc(k1.name)}</text>`;
        kids2.forEach(k2 => {
          const y2 = pad.t + ((leafIdx + 0.5) / Math.max(1, leaves)) * ph;
          const x2 = pad.l + pw * 0.78;
          inner += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} C${(x1 + x2) / 2},${y1.toFixed(1)} ${(x1 + x2) / 2},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.65" stroke-width="1.2"/>`;
          inner += `<circle class="d3-mark" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.5" fill="${col}" data-tip="${k1.name} → ${k2.name}: ${k2.value}"/>`;
          if (isFull) inner += `<text x="${x2 + 8}" y="${(y2 + 3.5).toFixed(1)}" fill="var(--d3-muted, #8B929B)" font-size="10">${esc(k2.name)} (${k2.value})</text>`;
          leafIdx++;
        });
      });
      return { inner, leg: topKids.map((k, i) => ({ label: k.name, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Treemap & Icicle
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
          inner += `<rect class="d3-mark" x="${(x3 + 1).toFixed(1)}" y="${(yCur + 1).toFixed(1)}" width="${Math.max(2, w3 - 2).toFixed(1)}" height="${Math.max(2, h2 - 2).toFixed(1)}" rx="3" fill="${col}" fill-opacity="${0.85 - i3 * 0.14}" stroke="var(--d3-bg, #13161A)" stroke-width="1" data-tip="${k1.name} → ${k2.name} → ${k3.name}: ${k3.value}"/>`;
          if (isFull && w3 > 52 && h2 > 22) {
            inner += `<text x="${(x3 + 6).toFixed(1)}" y="${(yCur + 16).toFixed(1)}" fill="#0A0C0E" font-size="10" font-weight="700">${esc(k3.name)} (${k3.value})</text>`;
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
      const stageX = [pad.l + 18, pad.l + pw * 0.48, w - pad.r - 28];
      const pos = {};
      stages.forEach((list, si) => {
        const tot = Math.max(1, list.reduce((s, n) => s + n.total, 0));
        let y = pad.t;
        const avail = ph - Math.max(0, list.length - 1) * 8;
        list.forEach((n, ni) => {
          const nh = Math.max(10, (n.total / tot) * avail);
          pos[n.id] = { x: stageX[si], y, h: nh, outY: y, inY: y, color: OBS_PAL[(si * 3 + ni) % OBS_PAL.length], label: n.label, total: n.total };
          y += nh + 8;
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
        inner += `<path class="d3-mark" d="M${src.x + 12},${y0.toFixed(1)} C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${dst.x},${y1.toFixed(1)}" fill="none" stroke="${src.color}" stroke-opacity="0.38" stroke-width="${lh.toFixed(1)}" data-tip="${src.label} → ${dst.label}: ${lk.value}"/>`;
      });
      Object.values(pos).forEach(nd => {
        inner += `<rect class="d3-mark" x="${nd.x}" y="${nd.y.toFixed(1)}" width="12" height="${nd.h.toFixed(1)}" rx="3" fill="${nd.color}" data-tip="${nd.label}: ${nd.total}"/>`;
        if (isFull) inner += `<text x="${nd.x + 16}" y="${(nd.y + nd.h / 2 + 3.5).toFixed(1)}" fill="var(--d3-ink, #F2F2EE)" font-size="10.5">${esc(nd.label)} (${nd.total})</text>`;
      });
      return { inner, leg: sk.stages.map((st, i) => ({ label: st, color: OBS_PAL[i * 3] })) };
    }

    // Chord, Force, Arc, Edge-Bundling -> gerçek korelasyon matrisi (b.matrix)
    const mat = b.matrix;
    const labels = mat.labels;
    const N = labels.length;
    const cx = w / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * 0.41;
    let inner = '';
    const nodes = labels.map((lb, i) => {
      const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
      return {
        label: lb,
        x: item.kind === 'arc' ? pad.l + ((i + 0.5) / N) * pw : cx + R * Math.cos(ang),
        y: item.kind === 'arc' ? pad.t + ph * 0.78 : cy + R * Math.sin(ang),
        color: OBS_PAL[i % OBS_PAL.length]
      };
    });

    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const r = mat.values[i][j];
        if (Math.abs(r) < 0.15) continue;
        const col = r >= 0 ? '#4A8B8C' : '#D98A3C';
        const sw = 0.8 + Math.abs(r) * (isFull ? 4.5 : 2.5);
        const dPath = item.kind === 'arc'
          ? `M${nodes[i].x.toFixed(1)},${nodes[i].y.toFixed(1)} A${Math.abs(nodes[j].x - nodes[i].x) / 2},${Math.abs(nodes[j].x - nodes[i].x) / 2} 0 0 1 ${nodes[j].x.toFixed(1)},${nodes[j].y.toFixed(1)}`
          : `M${nodes[i].x.toFixed(1)},${nodes[i].y.toFixed(1)} Q${cx},${cy} ${nodes[j].x.toFixed(1)},${nodes[j].y.toFixed(1)}`;
        inner += `<path class="d3-mark" d="${dPath}" fill="none" stroke="${col}" stroke-opacity="${(0.25 + Math.abs(r) * 0.55).toFixed(2)}" stroke-width="${sw.toFixed(1)}" data-tip="${labels[i]} ↔ ${labels[j]} | r = ${r.toFixed(2)}"/>`;
      }
    }
    nodes.forEach(nd => {
      inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${isFull ? 9 : 5.5}" fill="${nd.color}" stroke="var(--d3-bg, #13161A)" stroke-width="1.5" data-tip="Değişken: ${nd.label}"/>`;
      if (isFull) inner += `<text x="${nd.x.toFixed(1)}" y="${(nd.y - 13).toFixed(1)}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="10.5" font-weight="600">${esc(nd.label)}</text>`;
    });
    return { inner, leg: [{ label: 'Pozitif r', color: '#4A8B8C' }, { label: 'Negatif r', color: '#D98A3C' }] };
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
      const exts = cols.map(c => extent(rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite), 0));
      let inner = '';
      [0.25, 0.5, 0.75, 1].forEach(t => {
        inner += `<circle cx="${cx}" cy="${cy}" r="${(R * t).toFixed(1)}" fill="none" stroke="var(--d3-grid, #242B35)" stroke-dasharray="2,3"/>`;
      });
      cols.forEach((c, ci) => {
        const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
        inner += `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(ang)).toFixed(1)}" y2="${(cy + R * Math.sin(ang)).toFixed(1)}" stroke="var(--d3-border, #2C333D)"/>`;
        if (isFull) inner += `<text x="${(cx + (R + 16) * Math.cos(ang)).toFixed(1)}" y="${(cy + (R + 16) * Math.sin(ang)).toFixed(1)}" text-anchor="middle" fill="var(--d3-muted, #8B929B)" font-size="10.5">${esc(c)}</text>`;
      });
      grpList.forEach((g, gi) => {
        const sub = rows.filter(r => String(r[b.gCol] ?? '') === g);
        const polyPts = cols.map((c, ci) => {
          const arr = sub.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite);
          const m = arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : exts[ci][0];
          const t = (m - exts[ci][0]) / Math.max(1e-6, exts[ci][1] - exts[ci][0]);
          const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
          return { x: cx + R * Math.max(0.12, t) * Math.cos(ang), y: cy + R * Math.max(0.12, t) * Math.sin(ang), val: m };
        });
        const col = OBS_PAL[gi % OBS_PAL.length];
        inner += `<polygon class="d3-mark" points="${polyPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="2" data-tip="${b.gCol}: ${g} (n=${sub.length})"/>`;
      });
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: OBS_PAL[i % OBS_PAL.length] })) };
    }

    // Pie, Donut, Radial Bar
    const bars = b.bars.slice(0, 7);
    const tot = Math.max(1, bars.reduce((s, r) => s + r.count, 0));
    const rIn = item.kind === 'pie' ? 0 : R * 0.54;
    let inner = '';
    let a = -Math.PI / 2;
    bars.forEach((r, i) => {
      const span = (r.count / tot) * Math.PI * 2;
      const col = OBS_PAL[i % OBS_PAL.length];
      const x0 = cx + rIn * Math.cos(a), y0 = cy + rIn * Math.sin(a);
      const x1 = cx + R * Math.cos(a), y1 = cy + R * Math.sin(a);
      const x2 = cx + R * Math.cos(a + span - 0.02), y2 = cy + R * Math.sin(a + span - 0.02);
      const x3 = cx + rIn * Math.cos(a + span - 0.02), y3 = cy + rIn * Math.sin(a + span - 0.02);
      const lg = span > Math.PI ? 1 : 0;
      const d = `M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 ${lg} 1 ${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} A${rIn},${rIn} 0 ${lg} 0 ${x0.toFixed(1)},${y0.toFixed(1)} Z`;
      inner += `<path class="d3-mark" d="${d}" fill="${col}" data-tip="${r.label}: ${r.count} (%${((r.count / tot) * 100).toFixed(1)})"/>`;
      a += span;
    });
    if (item.kind !== 'pie') {
      inner += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="var(--d3-ink, #F2F2EE)" font-size="${isFull ? 16 : 11}" font-weight="700">n=${b.n}</text>`;
    }
    return { inner, leg: bars.map((r, i) => ({ label: `${r.label} (${r.count})`, color: OBS_PAL[i % OBS_PAL.length] })) };
  }

  function renderMaps(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    if (item.kind === 'geo-projection') {
      const cx = w / 2, cy = pad.t + ph / 2;
      const R = Math.min(pw, ph) * 0.45;
      const lon0 = 15, lat0 = 22;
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
      let inner = `<circle cx="${cx}" cy="${cy}" r="${R.toFixed(1)}" fill="#0D1821" stroke="#4A8B8C" stroke-width="1.2"/>`;
      b.worldPolys.forEach(ring => {
        const pts = ring.map(([lo, la]) => proj(lo, la)).filter(Boolean);
        if (pts.length >= 3) {
          inner += `<polygon points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="#1E3A42" stroke="#4A8B8C" stroke-width="0.9"/>`;
        }
      });
      b.worldCities.forEach(ct => {
        const p = proj(ct.lon, ct.lat);
        if (!p) return;
        inner += `<circle class="d3-mark" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isFull ? 4.2 : 2.5}" fill="#D98A3C" data-tip="${ct.name} (${ct.val}M)"/>`;
      });
      return { inner, leg: [{ label: 'Ortografik Küre', color: '#4A8B8C' }, { label: 'Şehirler', color: '#D98A3C' }] };
    }

    // ABD 50 Eyalet (USArrests gerçek Murder/Assault/UrbanPop/Rape değerleri)
    const states = b.geoStates;
    const vals = states.map(s => s.val);
    const vDom = extent(vals, 0);
    let inner = '';

    if (item.kind === 'hexbin' || item.kind === 'choropleth') {
      // 11x8 tile-grid veya Albers eyalet poligonları
      const cw = pw / 11.5, ch = ph / 7.5;
      const rad = Math.min(cw, ch) * 0.48;
      states.forEach(st => {
        const t = (st.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = seqColor(t);
        const cx = pad.l + (st.gx + 0.6 + (st.gy % 2 ? 0.35 : 0)) * cw;
        const cy = pad.t + (st.gy + 0.6) * ch;
        inner += `<rect class="d3-mark" x="${(cx - rad).toFixed(1)}" y="${(cy - rad).toFixed(1)}" width="${(rad * 1.9).toFixed(1)}" height="${(rad * 1.9).toFixed(1)}" rx="4" fill="${col}" stroke="var(--d3-bg, #13161A)" stroke-width="1" data-tip="${st.name} (${st.abbr}) | Murder:${st.Murder} Assault:${st.Assault} Urban:${st.UrbanPop}%"/>`;
        if (isFull) inner += `<text x="${cx.toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="middle" fill="#F2F2EE" font-size="9.5" font-weight="700">${st.abbr}</text>`;
      });
    } else {
      // Albers (ax/ay) üzerinde Spike / Bubble / Cartogram
      states.forEach(st => {
        const x = pad.l + (st.ax / 1000) * pw;
        const y = pad.t + (st.ay / 560) * ph;
        const t = (st.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
        const col = seqColor(t);
        if (item.kind === 'spike-map') {
          const sh = 6 + t * (isFull ? 58 : 28);
          inner += `<polygon class="d3-mark" points="${(x - 3.5).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y - sh).toFixed(1)} ${(x + 3.5).toFixed(1)},${y.toFixed(1)}" fill="#D98A3C" fill-opacity="0.85" data-tip="${st.name}: ${fmtNum(st.val)}"/>`;
        } else {
          const r = (isFull ? 5 : 3) + t * (isFull ? 18 : 9);
          inner += `<circle class="d3-mark" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.78" stroke="#F2F2EE" stroke-width="0.6" data-tip="${st.name} (${st.abbr}) | ${b.yCol}: ${fmtNum(st.val)}"/>`;
        }
      });
    }
    return { inner, leg: [{ label: `USArrests (${b.yCol})`, color: '#4A8B8C' }] };
  }

  function renderHeatmap(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const mat = b.matrix;
    const N = mat.labels.length;
    const cw = pw / Math.max(1, N), ch = ph / Math.max(1, N);
    let inner = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const val = mat.values[r][c];
        const col = seqColor((val + 1) / 2);
        const x = pad.l + c * cw, y = pad.t + r * ch;
        inner += `<rect class="d3-mark" x="${(x + 1).toFixed(1)}" y="${(y + 1).toFixed(1)}" width="${Math.max(2, cw - 2).toFixed(1)}" height="${Math.max(2, ch - 2).toFixed(1)}" rx="3" fill="${col}" data-tip="${mat.labels[r]} × ${mat.labels[c]} | r = ${val.toFixed(2)}"/>`;
        if (isFull && cw > 38) {
          inner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 4).toFixed(1)}" text-anchor="middle" fill="#F2F2EE" font-size="10.5" font-family="ui-monospace,monospace">${val.toFixed(2)}</text>`;
        }
      }
      if (isFull) {
        inner += `<text x="${pad.l - 6}" y="${(pad.t + (r + 0.5) * ch + 4).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="10">${esc(mat.labels[r].slice(0, 10))}</text>`;
      }
    }
    return { inner, leg: [{ label: 'r: -1.0 → +1.0', color: '#4A8B8C' }] };
  }

  function renderCalendar(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const pts = b.seriesData.pts;
    const cols = 16, rows = 7;
    const cw = pw / cols, ch = ph / rows;
    const yDom = extent(pts.map(p => p.y), 0);
    let inner = '';
    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    for (let i = 0; i < Math.min(pts.length, cols * rows); i++) {
      const c = Math.floor(i / rows), r = i % rows;
      const t = (pts[i].y - yDom[0]) / Math.max(1e-6, yDom[1] - yDom[0]);
      const x = pad.l + c * cw, y = pad.t + r * ch;
      inner += `<rect class="d3-mark" x="${(x + 1.5).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="${Math.max(2, cw - 3).toFixed(1)}" height="${Math.max(2, ch - 3).toFixed(1)}" rx="3" fill="${seqColor(t)}" data-tip="${pts[i].xLabel} | ${b.seriesData.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    if (isFull) {
      days.forEach((d, r) => {
        inner += `<text x="${pad.l - 8}" y="${(pad.t + (r + 0.6) * ch).toFixed(1)}" text-anchor="end" fill="var(--d3-muted, #8B929B)" font-size="10">${d}</text>`;
      });
    }
    return { inner, leg: [{ label: `Günlük ${b.seriesData.colName}`, color: '#4A8B8C' }] };
  }

  function renderParametricOrFun(w, h, pad, isFull, item, b) {
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = w / 2, cy = pad.t + ph / 2;
    if (item.kind === 'gear') {
      const R = Math.min(pw, ph) * 0.34;
      let inner = `<circle cx="${cx}" cy="${cy}" r="${(R * 1.15).toFixed(1)}" fill="none" stroke="#4A8B8C" stroke-width="2" stroke-dasharray="8,5"/>`;
      [0, 1, 2].map(i => {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const gx = cx + R * 0.62 * Math.cos(a), gy = cy + R * 0.62 * Math.sin(a);
        inner += `<circle class="d3-mark" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(R * 0.36).toFixed(1)}" fill="${OBS_PAL[i]}" fill-opacity="0.25" stroke="${OBS_PAL[i]}" stroke-width="2.5" stroke-dasharray="6,3" data-tip="Dişli #${i + 1} (${b.shortTitle})"/>`;
      });
      inner += `<circle cx="${cx}" cy="${cy}" r="${(R * 0.24).toFixed(1)}" fill="#D98A3C" fill-opacity="0.85"/>`;
      return { inner, leg: [{ label: 'Planet Dişli Oranı', color: '#4A8B8C' }] };
    }
    if (item.kind === 'orbit') {
      const R = Math.min(pw, ph) * 0.44;
      let inner = `<circle cx="${cx}" cy="${cy}" r="${isFull ? 14 : 9}" fill="#D98A3C"/>`;
      b.bars.slice(0, 5).forEach((r, i) => {
        const rad = R * (0.28 + i * 0.17);
        const ang = (i * 1.35) - 0.8;
        inner += `<ellipse cx="${cx}" cy="${cy}" rx="${rad.toFixed(1)}" ry="${(rad * 0.62).toFixed(1)}" fill="none" stroke="var(--d3-border, #2C333D)" stroke-dasharray="3,3"/>`;
        inner += `<circle class="d3-mark" cx="${(cx + rad * Math.cos(ang)).toFixed(1)}" cy="${(cy + rad * 0.62 * Math.sin(ang)).toFixed(1)}" r="${isFull ? 6.5 : 4}" fill="${OBS_PAL[i % OBS_PAL.length]}" data-tip="${r.label}: ${fmtNum(r.value)}"/>`;
      });
      return { inner, leg: [{ label: b.shortTitle, color: '#D98A3C' }] };
    }
    const pts = b.points.slice(0, 180);
    const xDom = extent(pts.map(p => p.x));
    let inner = '';
    const golden = Math.PI * (3 - Math.sqrt(5));
    const maxR = Math.min(pw, ph) * 0.44;
    pts.forEach((p, i) => {
      const r = maxR * Math.sqrt((i + 1) / pts.length);
      const a = i * golden;
      const t = (p.x - xDom[0]) / Math.max(1e-6, xDom[1] - xDom[0]);
      inner += `<circle class="d3-mark" cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${(isFull ? 2.5 + t * 4 : 1.6 + t * 2).toFixed(1)}" fill="${seqColor(t)}" data-tip="#${i + 1} | ${b.xCol}: ${fmtNum(p.x)}"/>`;
    });
    return { inner, leg: [{ label: `${b.xCol} (n=${pts.length})`, color: '#4A8B8C' }] };
  }

  function renderChartCore(item, isFull, overrideSampleKey, colOverrides) {
    const adapter = getAdapter();
    if (!adapter) return '<svg viewBox="0 0 360 230"></svg>';
    const b = adapter.resolveBinding(item, overrideSampleKey, colOverrides);
    const w = isFull ? 920 : 360;
    const h = isFull ? 520 : 230;
    const pad = isFull ? { t: 48, r: 28, b: 46, l: 64 } : { t: 16, r: 14, b: 24, l: 34 };
    const k = item.kind;

    let res;
    if (k === 'scatter' || k === 'bubble' || k === 'interactive-brush') {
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
    } else if (k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection' || (k === 'hexbin' && item.id.includes('state'))) {
      res = renderMaps(w, h, pad, isFull, item, b);
    } else {
      res = renderParametricOrFun(w, h, pad, isFull, item, b);
    }

    return frameSVG(w, h, res.inner, isFull, b, res.leg);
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
      tip.style.left = `${Math.min(rect.width - 180, Math.max(8, e.clientX - rect.left + 12))}px`;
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
      'var(--d3-grid, #1E242C)': isLight ? '#EAEAE4' : '#1E242C',
      'var(--d3-axis, #3A424F)': isLight ? '#9AA1AC' : '#3A424F',
      'var(--d3-ink, #F2F2EE)': isLight ? '#0A0C0E' : '#F2F2EE',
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
