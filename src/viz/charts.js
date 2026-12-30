/* ============================================================================
 * Kamgouz — Saf SVG İstatistiksel Grafikler Kütüphanesi
 * ----------------------------------------------------------------------------
 * İST432 Grafiksel Veri Analizi ilkelerine uygun, dış kütüphanesiz SVG çizici:
 * - Histogram + Normal Eğri
 * - Normal Q-Q Grafiği
 * - Grup Kutu (Boxplot) + Jitter + Ortalama Elması Grafiği
 * - Post-Hoc Güven Aralığı Grafiği
 * - Serpilme + Regresyon Doğrusu (%95 Güven & Kestirim Bandı)
 * - Artık Tanı Grafikleri (Artık vs Tahmin)
 * - İki Yönlü ANOVA Etkileşim Grafiği
 * - Korelasyon Isı Haritası
 * - Kategorik / Çapraz Tablo Çubuk Grafiği
 * - PCA Scree Plot & Biplot (Skor + Yük Vektörleri)
 * - Hiyerarşik Kümeleme Dendrogramı
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, palettes;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    desc = require('../core/descriptive.js');
    palettes = require('./output-palettes.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
    palettes = root.IAYB.palettes;
  }
  const api = factory(dist, desc, palettes);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.charts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, palettes) {
  'use strict';

  const FALLBACK_PAL = {
    primary: '#8B1E1E',
    secondary: '#2B1B17',
    accent: '#6E1616',
    ref: '#9E8F8A',
    dark: '#2B1B17',
    series: ['#8B1E1E', '#2B1B17', '#9E8F8A', '#5C4D49', '#B24C4C', '#4A3733', '#C28D85', '#7A6A65']
  };

  function getPal() {
    return (palettes && typeof palettes.getActive === 'function') ? palettes.getActive() : FALLBACK_PAL;
  }

  function hexToRgb(hex) {
    if (palettes && typeof palettes.hexToRgb === 'function') return palettes.hexToRgb(hex);
    const h = String(hex || '#1F4E79').replace('#', '');
    return [parseInt(h.slice(0, 2), 16) || 31, parseInt(h.slice(2, 4), 16) || 78, parseInt(h.slice(4, 6), 16) || 121];
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function niceDomain(minVal, maxVal, padPct) {
    padPct = padPct ?? 0.08;
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return [0, 1];
    if (minVal === maxVal) return [minVal - 1, maxVal + 1];
    const span = maxVal - minVal;
    return [minVal - span * padPct, maxVal + span * padPct];
  }

  function ticks(minVal, maxVal, count) {
    count = count || 5;
    const span = maxVal - minVal;
    if (span <= 0) return [minVal];
    const rawStep = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
    const start = Math.ceil(minVal / step) * step;
    const out = [];
    for (let v = start; v <= maxVal + step * 1e-6; v += step) out.push(v);
    return out;
  }

  function svgShell(w, h, title, inner) {
    return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}" font-family="Inter, 'DejaVu Sans', Arial, sans-serif">
      <rect width="${w}" height="${h}" fill="#ffffff" rx="0"/>
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#DDD6CE" rx="0"/>
      <text x="${w / 2}" y="24" text-anchor="middle" font-size="13.5" font-weight="700" fill="#2B1B17">${esc(title)}</text>
      ${inner}
    </svg>`;
  }

  /* --------------------------------------------------------------------------
   * 1. Histogram + Normal Eğri
   * ------------------------------------------------------------------------ */
  function histogram(values, opts) {
    opts = opts || {};
    const w = opts.w || 460, h = opts.h || 290;
    const pad = { t: 40, r: 22, b: 48, l: 52 };
    const clean = desc.cleanNumeric(values).values;
    if (clean.length < 2) return svgShell(w, h, opts.title || 'Histogram', '<text x="230" y="150" text-anchor="middle" fill="#2B1B17">Yetersiz veri</text>');

    const m = desc.mean(clean), s = desc.sd(clean, 1);
    const minV = Math.min(...clean), maxV = Math.max(...clean);
    const bins = Math.max(5, Math.min(20, Math.round(Math.sqrt(clean.length))));
    const binW = (maxV - minV) / bins || 1;
    const counts = new Array(bins).fill(0);
    clean.forEach(v => {
      let idx = Math.floor((v - minV) / binW);
      if (idx >= bins) idx = bins - 1;
      if (idx < 0) idx = 0;
      counts[idx]++;
    });
    const densities = counts.map(c => c / (clean.length * binW));
    const maxNorm = s > 0 ? dist.normalPDF(0) / s : 0;
    const yMax = Math.max(...densities, maxNorm) * 1.15;
    const [xMin, xMax] = niceDomain(minV, maxV, 0.04);

    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = d => pad.t + (1 - d / yMax) * (h - pad.t - pad.b);

    let g = '';
    ticks(0, yMax, 4).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 3)}</text>`;
    });
    densities.forEach((d, i) => {
      const pal = getPal();
      const bx = sx(minV + i * binW);
      const bw = Math.max(2, sx(minV + (i + 1) * binW) - bx - 1);
      g += `<rect x="${bx}" y="${sy(d)}" width="${bw}" height="${Math.max(0, sy(0) - sy(d))}" rx="0" fill="${pal.secondary}" fill-opacity="0.28" stroke="${pal.primary}" stroke-width="1"><title>Aralık: ${dist.fmtTR(minV + i * binW, 2)}–${dist.fmtTR(minV + (i + 1) * binW, 2)} (n=${counts[i]})</title></rect>`;
    });
    if (s > 0) {
      const pal = getPal();
      let pathD = '';
      for (let i = 0; i <= 60; i++) {
        const xv = xMin + (i / 60) * (xMax - xMin);
        const yv = dist.normalPDF((xv - m) / s) / s;
        pathD += (i === 0 ? 'M' : 'L') + `${sx(xv).toFixed(1)},${sy(yv).toFixed(1)} `;
      }
      g += `<path d="${pathD}" fill="none" stroke="${pal.primary}" stroke-width="2.2"/>`;
    }
    if (Number.isFinite(opts.refLine) && opts.refLine >= xMin && opts.refLine <= xMax) {
      const pal = getPal();
      const refCol = pal.ref || '#9E8F8A';
      g += `<line x1="${sx(opts.refLine)}" y1="${pad.t}" x2="${sx(opts.refLine)}" y2="${sy(0)}" stroke="${refCol}" stroke-width="2" stroke-dasharray="5,3"/>`;
      g += `<text x="${sx(opts.refLine) + 4}" y="${pad.t + 12}" font-size="10" fill="${refCol}" font-weight="700">μ₀=${dist.fmtTR(opts.refLine, 2)}</text>`;
    }
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    g += `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">${esc(opts.xLabel || 'Değer')}</text>`;
    g += `<text x="14" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 14 ${(pad.t + h - pad.b) / 2})">Yoğunluk</text>`;
    return svgShell(w, h, opts.title || 'Histogram ve Normal Eğri', g);
  }

  /* --------------------------------------------------------------------------
   * 2. Normal Q-Q Grafiği
   * ------------------------------------------------------------------------ */
  function qqPlot(values, opts) {
    opts = opts || {};
    const w = opts.w || 460, h = opts.h || 290;
    const pad = { t: 40, r: 22, b: 48, l: 52 };
    const clean = desc.cleanNumeric(values).values.sort((a, b) => a - b);
    const n = clean.length;
    if (n < 3) return svgShell(w, h, opts.title || 'Normal Q-Q', '<text x="230" y="150" text-anchor="middle" fill="#2B1B17">Yetersiz veri</text>');

    const theo = clean.map((_, i) => dist.normalQuantile((i + 1 - 0.375) / (n + 0.25)));
    const [xMin, xMax] = niceDomain(theo[0], theo[n - 1], 0.06);
    const [yMin, yMax] = niceDomain(clean[0], clean[n - 1], 0.06);
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);

    // R qqline mantığı: Q1 ve Q3 noktalarından geçen doğru
    const q1y = desc.quantileSorted(clean, 0.25);
    const q3y = desc.quantileSorted(clean, 0.75);
    const q1x = dist.normalQuantile(0.25);
    const q3x = dist.normalQuantile(0.75);
    const slope = (q3y - q1y) / (q3x - q1x);
    const intercept = q1y - slope * q1x;

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    const palQQ = getPal();
    g += `<line x1="${sx(xMin)}" y1="${sy(intercept + slope * xMin)}" x2="${sx(xMax)}" y2="${sy(intercept + slope * xMax)}" stroke="${palQQ.primary}" stroke-width="2.2"/>`;
    for (let i = 0; i < n; i++) {
      g += `<circle cx="${sx(theo[i]).toFixed(1)}" cy="${sy(clean[i]).toFixed(1)}" r="3.4" fill="${palQQ.secondary}" fill-opacity="0.8"/>`;
    }
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">Kuramsal Normal Nicelikler</text>`;
    g += `<text x="14" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 14 ${(pad.t + h - pad.b) / 2})">Örneklem Nicelikleri</text>`;
    return svgShell(w, h, opts.title || 'Normal Q-Q Grafiği', g);
  }

  /* --------------------------------------------------------------------------
   * 3. Kutu Grafiği (Boxplot) + Jitter + Ortalama Elması
   * ------------------------------------------------------------------------ */
  function boxPlot(groups, opts) {
    opts = opts || {};
    const w = opts.w || 640, h = opts.h || 340;
    const pad = { t: 42, r: 24, b: 56, l: 60 };
    const allVals = groups.flatMap(g => g.values);
    const [yMin, yMax] = niceDomain(Math.min(...allVals), Math.max(...allVals), 0.08);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const slotW = (w - pad.l - pad.r) / groups.length;
    const boxW = Math.min(72, slotW * 0.48);

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10.5" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });

    groups.forEach((grp, idx) => {
      const cx = pad.l + slotW * (idx + 0.5);
      const col = getPal().series[idx % getPal().series.length];
      const sm = desc.summary(grp.values);
      const nonOut = grp.values.filter(v => v >= sm.lowerFence && v <= sm.upperFence);
      const wLo = nonOut.length ? Math.min(...nonOut) : sm.min;
      const wHi = nonOut.length ? Math.max(...nonOut) : sm.max;

      // Whisker
      g += `<line x1="${cx}" y1="${sy(wLo)}" x2="${cx}" y2="${sy(wHi)}" stroke="${col}" stroke-width="1.8"/>`;
      g += `<line x1="${cx - boxW * 0.25}" y1="${sy(wLo)}" x2="${cx + boxW * 0.25}" y2="${sy(wLo)}" stroke="${col}" stroke-width="1.8"/>`;
      g += `<line x1="${cx - boxW * 0.25}" y1="${sy(wHi)}" x2="${cx + boxW * 0.25}" y2="${sy(wHi)}" stroke="${col}" stroke-width="1.8"/>`;
      // Box
      g += `<rect x="${cx - boxW / 2}" y="${sy(sm.q3)}" width="${boxW}" height="${Math.max(2, sy(sm.q1) - sy(sm.q3))}" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2" rx="0"><title>${esc(grp.label)} | n=${sm.n} | Ort=${dist.fmtTR(sm.mean, 2)} | Med=${dist.fmtTR(sm.median, 2)}</title></rect>`;
      // Median
      g += `<line x1="${cx - boxW / 2}" y1="${sy(sm.median)}" x2="${cx + boxW / 2}" y2="${sy(sm.median)}" stroke="${col}" stroke-width="2.8"/>`;
      // Deterministik Jitter noktaları (örneklem büyükse max 80 nokta)
      const step = Math.max(1, Math.floor(grp.values.length / 80));
      grp.values.forEach((v, i) => {
        if (i % step !== 0) return;
        const jitter = (((i * 37 + idx * 17) % 100) / 100 - 0.5) * boxW * 0.55;
        g += `<circle cx="${(cx + jitter).toFixed(1)}" cy="${sy(v).toFixed(1)}" r="2.7" fill="${col}" fill-opacity="0.45"/>`;
      });
      // Ortalama elması (İST347 s.212 stili)
      const my = sy(sm.mean);
      g += `<polygon points="${cx},${my - 6} ${cx + 6},${my} ${cx},${my + 6} ${cx - 6},${my}" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"><title>Ortalama: ${dist.fmtTR(sm.mean, 2)}</title></polygon>`;
      g += `<text x="${cx}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">${esc(grp.label)}</text>`;
      g += `<text x="${cx}" y="${h - pad.b + 33}" text-anchor="middle" font-size="10" fill="#2B1B17">(n=${sm.n})</text>`;
    });

    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">${esc(opts.yLabel || 'Değer')}</text>`;
    g += `<text x="${w - pad.r}" y="${pad.t - 10}" text-anchor="end" font-size="10" fill="#2B1B17">◇ = Ortalama, çizgi = Medyan</text>`;
    return svgShell(w, h, opts.title || 'Gruplara Göre Kutu Grafiği ve Dağılım', g);
  }

  /* --------------------------------------------------------------------------
   * 4. Post-Hoc Güven Aralığı Grafiği (Tukey / Games–Howell)
   * ------------------------------------------------------------------------ */
  function postHocCI(postHoc, opts) {
    opts = opts || {};
    const pairs = (postHoc && postHoc.pairs || []).filter(p => Number.isFinite(p.ciLow) && Number.isFinite(p.ciHigh));
    if (!pairs.length) return '';
    const w = opts.w || 660, h = Math.max(220, 90 + pairs.length * 46);
    const pad = { t: 42, r: 146, b: 44, l: 170 };
    const allX = [0, ...pairs.flatMap(p => [p.ciLow, p.ciHigh])];
    const [xMin, xMax] = niceDomain(Math.min(...allX), Math.max(...allX), 0.1);
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const rowH = (h - pad.t - pad.b) / pairs.length;

    const palPH = getPal();
    const refPH = palPH.ref || '#9E8F8A';
    let g = `<line x1="${sx(0)}" y1="${pad.t}" x2="${sx(0)}" y2="${h - pad.b}" stroke="${refPH}" stroke-width="1.8" stroke-dasharray="4,3"/>`;
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    pairs.forEach((p, i) => {
      const cy = pad.t + rowH * (i + 0.5);
      const col = p.significant ? palPH.primary : '#94a3b8';
      g += `<text x="${pad.l - 10}" y="${cy + 4}" text-anchor="end" font-size="11" font-weight="${p.significant ? '700' : '500'}" fill="#1e293b">${esc(p.group2)} − ${esc(p.group1)}</text>`;
      g += `<line x1="${sx(p.ciLow)}" y1="${cy}" x2="${sx(p.ciHigh)}" y2="${cy}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;
      g += `<circle cx="${sx(p.diff)}" cy="${cy}" r="5" fill="${p.significant ? palPH.accent : col}"/>`;
      g += `<text x="${w - pad.r + 10}" y="${cy + 4}" text-anchor="start" font-size="10" fill="${col}" font-weight="600">${p.significant ? 'Anlamlı' : 'Fark yok'} (${dist.fmtP(p.pAdj)})</text>`;
    });
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">Ortalama Farkı (%95 Aile-Bazlı Güven Aralığı)</text>`;
    return svgShell(w, h, `${postHoc.name} — İkili Fark Güven Aralıkları`, g);
  }

  /* --------------------------------------------------------------------------
   * 5. Serpilme Grafiği + Regresyon Doğrusu (%95 Güven & Kestirim Bandı)
   * ------------------------------------------------------------------------ */
  function scatterRegression(x, y, opts) {
    opts = opts || {};
    const w = opts.w || 620, h = opts.h || 340;
    const pad = { t: 40, r: 24, b: 48, l: 58 };
    const [xMin, xMax] = niceDomain(Math.min(...x), Math.max(...x), 0.06);
    const [yMin, yMax] = niceDomain(Math.min(...y), Math.max(...y), 0.08);
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });

    if (opts.reg) {
      const r = opts.reg;
      const b0 = r.coefficients[0].estimate, b1 = r.coefficients[1].estimate;
      const xs = Array.from({ length: 40 }, (_, i) => xMin + (i / 39) * (xMax - xMin));
      const piPtsTop = [], piPtsBot = [], ciPtsTop = [], ciPtsBot = [];
      xs.forEach(xv => {
        const yh = b0 + b1 * xv;
        const ciM = r.tCrit * r.sigma * Math.sqrt(1 / r.n + Math.pow(xv - r.mx, 2) / r.sxx);
        const piM = r.tCrit * r.sigma * Math.sqrt(1 + 1 / r.n + Math.pow(xv - r.mx, 2) / r.sxx);
        piPtsTop.push(`${sx(xv).toFixed(1)},${sy(yh + piM).toFixed(1)}`);
        piPtsBot.unshift(`${sx(xv).toFixed(1)},${sy(yh - piM).toFixed(1)}`);
        ciPtsTop.push(`${sx(xv).toFixed(1)},${sy(yh + ciM).toFixed(1)}`);
        ciPtsBot.unshift(`${sx(xv).toFixed(1)},${sy(yh - ciM).toFixed(1)}`);
      });
      const palReg = getPal();
      g += `<polygon points="${piPtsTop.concat(piPtsBot).join(' ')}" fill="${palReg.secondary}" fill-opacity="0.14"/>`;
      g += `<polygon points="${ciPtsTop.concat(ciPtsBot).join(' ')}" fill="${palReg.primary}" fill-opacity="0.22"/>`;
      g += `<line x1="${sx(xMin)}" y1="${sy(b0 + b1 * xMin)}" x2="${sx(xMax)}" y2="${sy(b0 + b1 * xMax)}" stroke="${palReg.accent}" stroke-width="2.4"/>`;
    }

    const palPts = getPal();
    for (let i = 0; i < x.length; i++) {
      g += `<circle cx="${sx(x[i]).toFixed(1)}" cy="${sy(y[i]).toFixed(1)}" r="3.6" fill="${palPts.primary}" fill-opacity="0.78"><title>(${dist.fmtTR(x[i], 2)}; ${dist.fmtTR(y[i], 2)})</title></circle>`;
    }
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">${esc(opts.xLabel || 'X')}</text>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">${esc(opts.yLabel || 'Y')}</text>`;
    return svgShell(w, h, opts.title || 'Serpilme Grafiği', g);
  }

  /* --------------------------------------------------------------------------
   * 6. Artıklar – Tahminler Grafiği (Eş varyans & Doğrusallık kontrolü)
   * ------------------------------------------------------------------------ */
  function residualsPlot(fitted, residuals, opts) {
    opts = opts || {};
    const w = opts.w || 460, h = opts.h || 290;
    const pad = { t: 40, r: 22, b: 48, l: 55 };
    const [xMin, xMax] = niceDomain(Math.min(...fitted), Math.max(...fitted), 0.06);
    const maxAbs = Math.max(...residuals.map(Math.abs), 1);
    const yMin = -maxAbs * 1.15, yMax = maxAbs * 1.15;
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);

    const palRes = getPal();
    let g = `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="${palRes.ref || '#9E8F8A'}" stroke-width="1.8" stroke-dasharray="5,3"/>`;
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    for (let i = 0; i < fitted.length; i++) {
      g += `<circle cx="${sx(fitted[i]).toFixed(1)}" cy="${sy(residuals[i]).toFixed(1)}" r="3.5" fill="${palRes.secondary}" fill-opacity="0.78"/>`;
    }
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">Tahmin Edilen Değerler (Ŷ)</text>`;
    g += `<text x="14" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 14 ${(pad.t + h - pad.b) / 2})">Artıklar (e)</text>`;
    return svgShell(w, h, opts.title || 'Artıklar vs Tahminler Grafiği', g);
  }

  /* --------------------------------------------------------------------------
   * 7. Eşleştirilmiş Çizgi Grafiği (Slope / Paired Plot)
   * ------------------------------------------------------------------------ */
  function pairedSlope(x1, x2, label1, label2, opts) {
    opts = opts || {};
    const w = opts.w || 540, h = opts.h || 320;
    const pad = { t: 40, r: 60, b: 48, l: 60 };
    const all = x1.concat(x2);
    const [yMin, yMax] = niceDomain(Math.min(...all), Math.max(...all), 0.1);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const xL = pad.l + 90, xR = w - pad.r - 90;

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    const palSlp = getPal();
    for (let i = 0; i < x1.length; i++) {
      const up = x1[i] >= x2[i];
      const col = up ? palSlp.primary : palSlp.accent;
      g += `<line x1="${xL}" y1="${sy(x2[i])}" x2="${xR}" y2="${sy(x1[i])}" stroke="${col}" stroke-opacity="0.65" stroke-width="2"/>`;
      g += `<circle cx="${xL}" cy="${sy(x2[i])}" r="4" fill="${palSlp.dark}"/>`;
      g += `<circle cx="${xR}" cy="${sy(x1[i])}" r="4" fill="${col}"/>`;
    }
    g += `<text x="${xL}" y="${h - 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${palSlp.dark}">${esc(label2)}</text>`;
    g += `<text x="${xR}" y="${h - 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${palSlp.primary}">${esc(label1)}</text>`;
    return svgShell(w, h, 'Eşleştirilmiş Gözlemlerin Değişim Grafiği', g);
  }

  /* --------------------------------------------------------------------------
   * 8. İki Yönlü ANOVA Etkileşim Grafiği
   * ------------------------------------------------------------------------ */
  function interactionPlot(res, yName) {
    const w = 620, h = 340;
    const pad = { t: 44, r: 120, b: 50, l: 60 };
    const means = res.cellMeans.filter(c => Number.isFinite(c.mean)).map(c => c.mean);
    const [yMin, yMax] = niceDomain(Math.min(...means), Math.max(...means), 0.14);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const sx = i => pad.l + (res.levelsB.length > 1 ? (i / (res.levelsB.length - 1)) : 0.5) * (w - pad.l - pad.r - 40) + 20;

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    const palInt = getPal();
    res.levelsA.forEach((lvA, ai) => {
      const col = palInt.series[ai % palInt.series.length];
      let d = '';
      res.levelsB.forEach((lvB, bi) => {
        const cell = res.cellMeans.find(c => c.a === lvA && c.b === lvB);
        if (!cell || !Number.isFinite(cell.mean)) return;
        d += (d === '' ? 'M' : 'L') + `${sx(bi)},${sy(cell.mean)} `;
        g += `<circle cx="${sx(bi)}" cy="${sy(cell.mean)}" r="5" fill="${col}"><title>${esc(lvA)} × ${esc(lvB)}: ${dist.fmtTR(cell.mean, 2)}</title></circle>`;
      });
      g += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      g += `<rect x="${w - pad.r + 14}" y="${pad.t + ai * 24}" width="12" height="12" rx="0" fill="${col}"/>`;
      g += `<text x="${w - pad.r + 32}" y="${pad.t + ai * 24 + 10}" font-size="11" fill="#1e293b">${esc(lvA)}</text>`;
    });
    res.levelsB.forEach((lvB, bi) => {
      g += `<text x="${sx(bi)}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">${esc(lvB)}</text>`;
    });
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">${esc(res.nameB)}</text>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">Ortalama ${esc(yName)}</text>`;
    return svgShell(w, h, `Etkileşim Grafiği (${res.nameA} × ${res.nameB})`, g);
  }

  /* --------------------------------------------------------------------------
   * 9. Korelasyon Isı Haritası
   * ------------------------------------------------------------------------ */
  function correlationHeatmap(corrMat) {
    const names = corrMat.varNames;
    const p = names.length;
    const cell = Math.max(48, Math.min(72, Math.floor(400 / p)));
    const padL = 110, padT = 44, padB = 90, padR = 24;
    const w = padL + p * cell + padR;
    const h = padT + p * cell + padB;
    const palHm = getPal();
    const [pr, pg, pb] = hexToRgb(palHm.primary);
    const [ar, ag, ab] = hexToRgb(palHm.secondary || palHm.accent);
    const color = r => {
      if (!Number.isFinite(r)) return '#F7F5F2';
      if (r >= 0) {
        const t = r;
        const R = Math.round(247 - t * (247 - pr));
        const G = Math.round(245 - t * (245 - pg));
        const B = Math.round(242 - t * (242 - pb));
        return `rgb(${R},${G},${B})`;
      } else {
        const t = -r;
        const R = Math.round(247 - t * (247 - ar));
        const G = Math.round(245 - t * (245 - ag));
        const B = Math.round(242 - t * (242 - ab));
        return `rgb(${R},${G},${B})`;
      }
    };
    let g = '';
    for (let i = 0; i < p; i++) {
      g += `<text x="${padL - 8}" y="${padT + i * cell + cell / 2 + 4}" text-anchor="end" font-size="10.5" fill="#1e293b">${esc(names[i].slice(0, 14))}</text>`;
      g += `<text x="${padL + i * cell + cell / 2}" y="${padT + p * cell + 14}" text-anchor="end" font-size="10.5" fill="#1e293b" transform="rotate(-35 ${padL + i * cell + cell / 2} ${padT + p * cell + 14})">${esc(names[i].slice(0, 14))}</text>`;
      for (let j = 0; j < p; j++) {
        const r = corrMat.matrix[i][j];
        const tc = Math.abs(r) > 0.55 ? '#ffffff' : '#0f172a';
        g += `<rect x="${padL + j * cell}" y="${padT + i * cell}" width="${cell - 2}" height="${cell - 2}" rx="0" fill="${color(r)}"/>`;
        g += `<text x="${padL + j * cell + cell / 2 - 1}" y="${padT + i * cell + cell / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${tc}">${dist.fmtTR(r, 2)}</text>`;
      }
    }
    return svgShell(w, h, `Korelasyon Matrisi (${corrMat.method === 'spearman' ? 'Spearman' : 'Pearson'})`, g);
  }

  /* --------------------------------------------------------------------------
   * 10. Kategorik Frekans / Çapraz Tablo Gruplanmış Çubuk Grafiği (0 tabanlı!)
   * ------------------------------------------------------------------------ */
  function barChart(freq, title) {
    const rows = freq.rows.slice(0, 10);
    const w = 560, h = 300;
    const pad = { t: 40, r: 24, b: 60, l: 52 };
    const maxV = Math.max(...rows.map(r => r.count), 1) * 1.15;
    const sy = v => pad.t + (1 - v / maxV) * (h - pad.t - pad.b);
    const slotW = (w - pad.l - pad.r) / rows.length;
    const barW = Math.min(64, slotW * 0.62);
    let g = '';
    ticks(0, maxV, 4).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${Math.round(t)}</text>`;
    });
    const palBar = getPal();
    rows.forEach((r, i) => {
      const cx = pad.l + slotW * (i + 0.5);
      const col = palBar.series[i % palBar.series.length];
      g += `<rect x="${cx - barW / 2}" y="${sy(r.count)}" width="${barW}" height="${Math.max(0, sy(0) - sy(r.count))}" fill="${col}" fill-opacity="0.85" rx="0"/>`;
      g += `<text x="${cx}" y="${sy(r.count) - 5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e293b">${r.count} (%${dist.fmtTR(r.pct, 0)})</text>`;
      g += `<text x="${cx}" y="${h - pad.b + 18}" text-anchor="middle" font-size="10.5" fill="#1e293b">${esc(r.value.slice(0, 12))}</text>`;
    });
    g += `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    return svgShell(w, h, title || 'Kategori Frekans Dağılımı', g);
  }

  function crosstabBar(cont, rowName, colName) {
    const w = 640, h = 330;
    const pad = { t: 44, r: 120, b: 56, l: 52 };
    const maxV = Math.max(...cont.matrix.flat(), 1) * 1.15;
    const sy = v => pad.t + (1 - v / maxV) * (h - pad.t - pad.b);
    const rCount = cont.rowLabels.length, cCount = cont.colLabels.length;
    const grpW = (w - pad.l - pad.r) / rCount;
    const barW = Math.min(34, (grpW * 0.72) / cCount);
    let g = '';
    ticks(0, maxV, 4).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${Math.round(t)}</text>`;
    });
    const palCt = getPal();
    cont.rowLabels.forEach((rl, i) => {
      const gx = pad.l + grpW * (i + 0.5) - (cCount * barW) / 2;
      cont.colLabels.forEach((cl, j) => {
        const val = cont.matrix[i][j];
        const col = palCt.series[j % palCt.series.length];
        g += `<rect x="${gx + j * barW}" y="${sy(val)}" width="${Math.max(4, barW - 2)}" height="${Math.max(0, sy(0) - sy(val))}" fill="${col}" rx="0"><title>${esc(rl)} × ${esc(cl)}: ${val}</title></rect>`;
      });
      g += `<text x="${pad.l + grpW * (i + 0.5)}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">${esc(rl)}</text>`;
    });
    cont.colLabels.forEach((cl, j) => {
      g += `<rect x="${w - pad.r + 12}" y="${pad.t + j * 22}" width="12" height="12" rx="0" fill="${palCt.series[j % palCt.series.length]}"/>`;
      g += `<text x="${w - pad.r + 30}" y="${pad.t + j * 22 + 10}" font-size="10.5" fill="#1e293b">${esc(cl.slice(0, 12))}</text>`;
    });
    g += `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    return svgShell(w, h, `Çapraz Tablo Çubuk Grafiği (${rowName} × ${colName})`, g);
  }

  /* --------------------------------------------------------------------------
   * 11. PCA Scree Plot & Biplot
   * ------------------------------------------------------------------------ */
  function pcaScree(pca) {
    const w = 440, h = 280;
    const pad = { t: 40, r: 24, b: 48, l: 50 };
    const comps = pca.components;
    const maxV = Math.max(...comps.map(c => c.variancePct), 10) * 1.15;
    const sy = v => pad.t + (1 - v / maxV) * (h - pad.t - pad.b);
    const sx = i => pad.l + ((i + 0.5) / comps.length) * (w - pad.l - pad.r);
    let g = '';
    let pathD = '';
    const palSc = getPal();
    comps.forEach((c, i) => {
      const bw = Math.min(44, (w - pad.l - pad.r) / comps.length * 0.55);
      g += `<rect x="${sx(i) - bw / 2}" y="${sy(c.variancePct)}" width="${bw}" height="${Math.max(0, sy(0) - sy(c.variancePct))}" rx="0" fill="${palSc.secondary}" fill-opacity="0.28" stroke="${palSc.primary}"/>`;
      pathD += (i === 0 ? 'M' : 'L') + `${sx(i)},${sy(c.variancePct)} `;
      g += `<circle cx="${sx(i)}" cy="${sy(c.variancePct)}" r="4.2" fill="${palSc.accent}"/>`;
      g += `<text x="${sx(i)}" y="${sy(c.variancePct) - 7}" text-anchor="middle" font-size="10" font-weight="700" fill="${palSc.dark}">%${dist.fmtTR(c.variancePct, 1)}</text>`;
      g += `<text x="${sx(i)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10.5" fill="#1e293b">${c.name}</text>`;
    });
    g += `<path d="${pathD}" fill="none" stroke="${palSc.primary}" stroke-width="2.2"/>`;
    g += `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    return svgShell(w, h, 'PCA Özdeğer (Scree) Grafiği', g);
  }

  function pcaBiplot(pca) {
    const w = 480, h = 320;
    const pad = { t: 40, r: 24, b: 48, l: 52 };
    const xs = pca.scores.map(s => s.pc1), ys = pca.scores.map(s => s.pc2);
    const [xMin, xMax] = niceDomain(Math.min(...xs), Math.max(...xs), 0.14);
    const [yMin, yMax] = niceDomain(Math.min(...ys), Math.max(...ys), 0.14);
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const palBp = getPal();
    const grpList = Array.from(new Set(pca.scores.map(s => s.group).filter(Boolean)));
    const grpColor = new Map(grpList.map((gl, i) => [gl, palBp.series[i % palBp.series.length]]));

    let g = `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="${palBp.ref || '#9E8F8A'}" stroke-dasharray="3,3"/>`;
    g += `<line x1="${sx(0)}" y1="${pad.t}" x2="${sx(0)}" y2="${h - pad.b}" stroke="${palBp.ref || '#9E8F8A'}" stroke-dasharray="3,3"/>`;
    pca.scores.forEach(s => {
      const col = s.group ? grpColor.get(s.group) : palBp.secondary;
      g += `<circle cx="${sx(s.pc1).toFixed(1)}" cy="${sy(s.pc2).toFixed(1)}" r="3.6" fill="${col}" fill-opacity="0.78"/>`;
    });
    // Yük vektörleri (ölçeklenmiş)
    const scaleX = Math.max(Math.abs(xMin), Math.abs(xMax)) * 0.65;
    const scaleY = Math.max(Math.abs(yMin), Math.abs(yMax)) * 0.65;
    pca.varNames.forEach((vn, j) => {
      const lx = pca.components[0].eigenvector[j] * scaleX;
      const ly = pca.components[1].eigenvector[j] * scaleY;
      g += `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(lx)}" y2="${sy(ly)}" stroke="${palBp.accent}" stroke-width="2.1"/>`;
      g += `<text x="${sx(lx * 1.12)}" y="${sy(ly * 1.12)}" text-anchor="middle" font-size="10" font-weight="700" fill="${palBp.primary}">${esc(vn.slice(0, 12))}</text>`;
    });
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">TB1 (%${dist.fmtTR(pca.components[0].variancePct, 1)})</text>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">TB2 (%${dist.fmtTR(pca.components[1].variancePct, 1)})</text>`;
    return svgShell(w, h, 'PCA Biplot (Skorlar + Değişken Yükleri)', g);
  }

  /* --------------------------------------------------------------------------
   * 12. Hiyerarşik Kümeleme Dendrogramı
   * ------------------------------------------------------------------------ */
  function dendrogram(clusterRes) {
    const root = clusterRes.dendrogramRoot;
    if (!root) return '';
    const w = 660, h = 300;
    const pad = { t: 40, r: 24, b: 36, l: 50 };
    let leafIdx = 0;
    const nLeaves = clusterRes.dendrogramN;
    const maxH = root.height || 1;
    const sy = v => pad.t + (1 - v / maxH) * (h - pad.t - pad.b);
    const sx = idx => pad.l + ((idx + 0.5) / nLeaves) * (w - pad.l - pad.r);
    let g = '';
    function draw(node) {
      if (!node.left && !node.right) {
        const x = sx(leafIdx++);
        g += `<text x="${x}" y="${h - pad.b + 14}" text-anchor="middle" font-size="7.5" fill="#475569">${esc(node.label)}</text>`;
        return { x, y: sy(0) };
      }
      const l = draw(node.left);
      const r = draw(node.right);
      const ny = sy(node.height);
      g += `<path d="M ${l.x} ${l.y} L ${l.x} ${ny} L ${r.x} ${ny} L ${r.x} ${r.y}" fill="none" stroke="${getPal().primary}" stroke-width="1.8"/>`;
      return { x: (l.x + r.x) / 2, y: ny };
    }
    draw(root);
    ticks(0, maxH, 4).forEach(t => {
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    const suffix = clusterRes.dendrogramTruncated ? ` (ilk ${nLeaves} gözlem)` : '';
    return svgShell(w, h, `Hiyerarşik Kümeleme Dendrogramı${suffix}`, g);
  }

  /* --------------------------------------------------------------------------
   * 13. Keman (Violin) + Kutu Grafiği (Gauss KDE, Silverman bant genişliği)
   * ------------------------------------------------------------------------ */
  function violinBoxPlot(groups, opts) {
    opts = opts || {};
    const w = opts.w || 640, h = opts.h || 340;
    const pad = { t: 42, r: 24, b: 56, l: 60 };
    const valid = groups.filter(g => g.values && g.values.length >= 2);
    if (!valid.length) return svgShell(w, h, opts.title || 'Keman Grafiği', '<text x="320" y="170" text-anchor="middle" fill="#2B1B17">Yetersiz veri</text>');
    const allVals = valid.flatMap(g => g.values);
    const [yMin, yMax] = niceDomain(Math.min(...allVals), Math.max(...allVals), 0.12);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const slotW = (w - pad.l - pad.r) / valid.length;
    const maxHalf = Math.min(46, slotW * 0.36);

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10.5" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });

    const palVn = getPal();
    valid.forEach((grp, idx) => {
      const cx = pad.l + slotW * (idx + 0.5);
      const col = palVn.series[idx % palVn.series.length];
      const vals = grp.values;
      const sm = desc.summary(vals);
      const s = sm.sd > 0 ? sm.sd : (sm.max - sm.min) / 4 || 1;
      const bw = Math.max(1e-6, 1.06 * s * Math.pow(vals.length, -0.2));
      const nPts = 28;
      const ys = Array.from({ length: nPts }, (_, i) => sm.min - bw * 0.6 + (i / (nPts - 1)) * (sm.max - sm.min + bw * 1.2));
      const dens = ys.map(yv => {
        let sum = 0;
        for (let i = 0; i < vals.length; i++) sum += dist.normalPDF((yv - vals[i]) / bw);
        return sum / (vals.length * bw);
      });
      const maxD = Math.max(...dens, 1e-9);
      const rightPts = ys.map((yv, i) => `${(cx + (dens[i] / maxD) * maxHalf).toFixed(1)},${sy(yv).toFixed(1)}`);
      const leftPts = ys.slice().reverse().map((yv, i) => {
        const d = dens[dens.length - 1 - i];
        return `${(cx - (d / maxD) * maxHalf).toFixed(1)},${sy(yv).toFixed(1)}`;
      });
      g += `<polygon points="${rightPts.concat(leftPts).join(' ')}" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.8"><title>${esc(grp.label)} | n=${sm.n} | Ort=${dist.fmtTR(sm.mean, 2)} | Med=${dist.fmtTR(sm.median, 2)}</title></polygon>`;
      // İç kutu
      g += `<rect x="${cx - 7}" y="${sy(sm.q3)}" width="14" height="${Math.max(2, sy(sm.q1) - sy(sm.q3))}" fill="#ffffff" stroke="${col}" stroke-width="1.8" rx="0"/>`;
      g += `<line x1="${cx - 7}" y1="${sy(sm.median)}" x2="${cx + 7}" y2="${sy(sm.median)}" stroke="${palVn.dark}" stroke-width="2.4"/>`;
      g += `<circle cx="${cx}" cy="${sy(sm.mean)}" r="3.4" fill="${palVn.accent}"/>`;
      g += `<text x="${cx}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">${esc(grp.label)}</text>`;
      g += `<text x="${cx}" y="${h - pad.b + 33}" text-anchor="middle" font-size="10" fill="#2B1B17">(n=${sm.n})</text>`;
    });

    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">${esc(opts.yLabel || 'Değer')}</text>`;
    g += `<text x="${w - pad.r}" y="${pad.t - 10}" text-anchor="end" font-size="10" fill="#2B1B17">● = Ortalama, çizgi = Medyan</text>`;
    return svgShell(w, h, opts.title || 'Keman ve Kutu Grafiği (Violin–Boxplot)', g);
  }

  /* --------------------------------------------------------------------------
   * 14. Ortalama ve %95 Güven Aralığı Hata Çubuğu Grafiği (İST347 s.178-179)
   * ------------------------------------------------------------------------ */
  function meanCIPlot(groups, opts) {
    opts = opts || {};
    const w = opts.w || 620, h = opts.h || 330;
    const pad = { t: 42, r: 24, b: 56, l: 60 };
    const stats = groups.filter(g => g.values && g.values.length >= 2).map(grp => {
      const sm = desc.summary(grp.values);
      const tCrit = dist.tQuantile(0.975, sm.n - 1);
      const margin = tCrit * sm.se;
      return { label: grp.label, n: sm.n, mean: sm.mean, lo: sm.mean - margin, hi: sm.mean + margin, sd: sm.sd };
    });
    if (!stats.length) return svgShell(w, h, opts.title || 'Ortalama ve %95 GA', '<text x="310" y="165" text-anchor="middle" fill="#2B1B17">Yetersiz veri</text>');
    const allY = stats.flatMap(s => [s.lo, s.hi]);
    const [yMin, yMax] = niceDomain(Math.min(...allY), Math.max(...allY), 0.14);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const slotW = (w - pad.l - pad.r) / stats.length;

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10.5" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    const palCi = getPal();
    stats.forEach((s, idx) => {
      const cx = pad.l + slotW * (idx + 0.5);
      const col = palCi.series[idx % palCi.series.length];
      g += `<line x1="${cx}" y1="${sy(s.lo)}" x2="${cx}" y2="${sy(s.hi)}" stroke="${col}" stroke-width="2.8"/>`;
      g += `<line x1="${cx - 10}" y1="${sy(s.lo)}" x2="${cx + 10}" y2="${sy(s.lo)}" stroke="${col}" stroke-width="2.2"/>`;
      g += `<line x1="${cx - 10}" y1="${sy(s.hi)}" x2="${cx + 10}" y2="${sy(s.hi)}" stroke="${col}" stroke-width="2.2"/>`;
      g += `<circle cx="${cx}" cy="${sy(s.mean)}" r="6" fill="${col}" stroke="#fff" stroke-width="1.8"><title>${esc(s.label)} | Ort=${dist.fmtTR(s.mean, 2)} | %95 GA: [${dist.fmtTR(s.lo, 2)}, ${dist.fmtTR(s.hi, 2)}]</title></circle>`;
      g += `<text x="${cx}" y="${sy(s.hi) - 7}" text-anchor="middle" font-size="10" font-weight="700" fill="${col}">${dist.fmtTR(s.mean, 1)}</text>`;
      g += `<text x="${cx}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1e293b">${esc(s.label)}</text>`;
      g += `<text x="${cx}" y="${h - pad.b + 33}" text-anchor="middle" font-size="10" fill="#2B1B17">(n=${s.n})</text>`;
    });
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">${esc(opts.yLabel || 'Ortalama')}</text>`;
    return svgShell(w, h, opts.title || 'Gruplara Göre Ortalama ve %95 Güven Aralığı', g);
  }

  /* --------------------------------------------------------------------------
   * 15. Lolipop Grafiği (Kategorik Sıralama — İST432)
   * ------------------------------------------------------------------------ */
  function lollipopChart(freq, title) {
    const rows = freq.rows.slice(0, 12);
    const w = 580, h = Math.max(250, 75 + rows.length * 32);
    const pad = { t: 42, r: 54, b: 36, l: 130 };
    const maxV = Math.max(...rows.map(r => r.count), 1) * 1.15;
    const sx = v => pad.l + (v / maxV) * (w - pad.l - pad.r);
    const rowH = (h - pad.t - pad.b) / rows.length;
    let g = '';
    ticks(0, maxV, 4).forEach(t => {
      g += `<line x1="${sx(t)}" y1="${pad.t}" x2="${sx(t)}" y2="${h - pad.b}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${Math.round(t)}</text>`;
    });
    const palLp = getPal();
    rows.forEach((r, i) => {
      const cy = pad.t + rowH * (i + 0.5);
      const col = palLp.series[i % palLp.series.length];
      g += `<text x="${pad.l - 10}" y="${cy + 4}" text-anchor="end" font-size="11" font-weight="600" fill="#1e293b">${esc(r.value.slice(0, 18))}</text>`;
      g += `<line x1="${pad.l}" y1="${cy}" x2="${sx(r.count)}" y2="${cy}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;
      g += `<circle cx="${sx(r.count)}" cy="${cy}" r="6.5" fill="${col}"/>`;
      g += `<text x="${sx(r.count) + 11}" y="${cy + 4}" font-size="10.5" font-weight="700" fill="#0f172a">${r.count} (%${dist.fmtTR(r.pct, 0)})</text>`;
    });
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    return svgShell(w, h, title || 'Kategori Lolipop Grafiği', g);
  }

  /* --------------------------------------------------------------------------
   * 16. %100 Yığılmış Oransal Çubuk Grafiği (position = "fill" — İST347 s.85)
   * ------------------------------------------------------------------------ */
  function stackedBarChart(cont, rowName, colName, title) {
    const w = 640, h = 330;
    const pad = { t: 44, r: 130, b: 56, l: 56 };
    const rCount = cont.rowLabels.length, cCount = cont.colLabels.length;
    const slotW = (w - pad.l - pad.r) / rCount;
    const barW = Math.min(64, slotW * 0.58);
    const sy = pct => pad.t + (1 - pct / 100) * (h - pad.t - pad.b);
    let g = '';
    [0, 25, 50, 75, 100].forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">%${t}</text>`;
    });
    const palSt = getPal();
    cont.rowLabels.forEach((rl, i) => {
      const total = cont.matrix[i].reduce((a, b) => a + b, 0) || 1;
      const cx = pad.l + slotW * (i + 0.5);
      let acc = 0;
      cont.colLabels.forEach((cl, j) => {
        const pct = (cont.matrix[i][j] / total) * 100;
        if (pct > 0) {
          const yTop = sy(acc + pct);
          const bh = Math.max(1, sy(acc) - yTop);
          g += `<rect x="${cx - barW / 2}" y="${yTop}" width="${barW}" height="${bh}" fill="${palSt.series[j % palSt.series.length]}" stroke="#fff" stroke-width="1"><title>${esc(rl)} × ${esc(cl)}: ${cont.matrix[i][j]} (%${dist.fmtTR(pct, 1)})</title></rect>`;
          if (pct >= 10) {
            g += `<text x="${cx}" y="${yTop + bh / 2 + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">%${dist.fmtTR(pct, 0)}</text>`;
          }
        }
        acc += pct;
      });
      g += `<text x="${cx}" y="${h - pad.b + 18}" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">${esc(rl.slice(0, 14))}</text>`;
    });
    cont.colLabels.forEach((cl, j) => {
      g += `<rect x="${w - pad.r + 12}" y="${pad.t + j * 22}" width="12" height="12" rx="0" fill="${palSt.series[j % palSt.series.length]}"/>`;
      g += `<text x="${w - pad.r + 30}" y="${pad.t + j * 22 + 10}" font-size="10.5" fill="#1e293b">${esc(cl.slice(0, 14))}</text>`;
    });
    g += `<line x1="${pad.l}" y1="${sy(0)}" x2="${w - pad.r}" y2="${sy(0)}" stroke="#2B1B17" stroke-width="1"/>`;
    return svgShell(w, h, title || `%100 Yığılmış Çubuk Grafiği (${rowName} × ${colName})`, g);
  }

  /* --------------------------------------------------------------------------
   * 17. Grup Renk Kodlu Serpilme Grafiği (Grouped Scatter)
   * ------------------------------------------------------------------------ */
  function groupedScatter(rows, xCol, yCol, groupCol, opts) {
    opts = opts || {};
    const pts = [];
    for (let i = 0; i < rows.length; i++) {
      const xv = Number(String(rows[i][xCol]).trim().replace(',', '.'));
      const yv = Number(String(rows[i][yCol]).trim().replace(',', '.'));
      const gv = groupCol && groupCol !== '(Yok)' ? String(rows[i][groupCol] ?? '').trim() : 'Tümü';
      if (Number.isFinite(xv) && Number.isFinite(yv) && gv !== '') pts.push({ x: xv, y: yv, g: gv });
    }
    if (pts.length < 2) return svgShell(620, 340, opts.title || 'Serpilme Grafiği', '<text x="310" y="170" text-anchor="middle" fill="#2B1B17">Yetersiz veri</text>');
    const hasGroup = groupCol && groupCol !== '(Yok)';
    const w = opts.w || 640, h = opts.h || 340;
    const pad = { t: 42, r: hasGroup ? 120 : 24, b: 48, l: 58 };
    const [xMin, xMax] = niceDomain(Math.min(...pts.map(p => p.x)), Math.max(...pts.map(p => p.x)), 0.06);
    const [yMin, yMax] = niceDomain(Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.y)), 0.08);
    const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * (w - pad.l - pad.r);
    const sy = v => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (h - pad.t - pad.b);
    const groups = Array.from(new Set(pts.map(p => p.g))).sort((a, b) => a.localeCompare(b, 'tr'));
    const palGs = getPal();
    const gColor = new Map(groups.map((gl, i) => [gl, palGs.series[i % palGs.series.length]]));

    let g = '';
    ticks(yMin, yMax, 5).forEach(t => {
      g += `<line x1="${pad.l}" y1="${sy(t)}" x2="${w - pad.r}" y2="${sy(t)}" stroke="rgba(43, 27, 23, 0.08)" stroke-width="0.8"/>`;
      g += `<text x="${pad.l - 7}" y="${sy(t) + 4}" text-anchor="end" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    ticks(xMin, xMax, 5).forEach(t => {
      g += `<text x="${sx(t)}" y="${h - pad.b + 16}" text-anchor="middle" font-size="10" fill="#2B1B17">${dist.fmtTR(t, 1)}</text>`;
    });
    // Genel doğrusal eğilim çizgisi
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const mx = desc.mean(xs), my = desc.mean(ys);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < pts.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
    if (sxx > 0) {
      const b1 = sxy / sxx, b0 = my - b1 * mx;
      g += `<line x1="${sx(xMin)}" y1="${sy(b0 + b1 * xMin)}" x2="${sx(xMax)}" y2="${sy(b0 + b1 * xMax)}" stroke="${palGs.ref || '#9E8F8A'}" stroke-width="1.9" stroke-dasharray="5,3"/>`;
    }
    pts.forEach(p => {
      const c = gColor.get(p.g);
      g += `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.8" fill="${c}" fill-opacity="0.72"><title>${esc(p.g)}: (${dist.fmtTR(p.x, 2)}; ${dist.fmtTR(p.y, 2)})</title></circle>`;
    });
    if (hasGroup) {
      groups.slice(0, 10).forEach((gl, i) => {
        g += `<circle cx="${w - pad.r + 18}" cy="${pad.t + 8 + i * 20}" r="5" fill="${gColor.get(gl)}"/>`;
        g += `<text x="${w - pad.r + 29}" y="${pad.t + 12 + i * 20}" font-size="10.5" fill="#1e293b">${esc(gl.slice(0, 12))}</text>`;
      });
    }
    g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#2B1B17" stroke-width="1"/>`;
    g += `<text x="${(pad.l + w - pad.r) / 2}" y="${h - 10}" text-anchor="middle" font-size="11" fill="#5C4D49">${esc(xCol)}</text>`;
    g += `<text x="16" y="${(pad.t + h - pad.b) / 2}" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 16 ${(pad.t + h - pad.b) / 2})">${esc(yCol)}</text>`;
    return svgShell(w, h, opts.title || (hasGroup ? `${xCol} vs ${yCol} (${groupCol} grubuna göre)` : `${xCol} vs ${yCol} Serpilme Grafiği`), g);
  }

  /* --------------------------------------------------------------------------
   * 18. Özel Grafik Oluşturucu Kataloğu (v2 Birleşik Rapor İçin 10 Tür)
   * ------------------------------------------------------------------------ */
  const CUSTOM_CHART_TYPES = [
    { id: 'histogram', label: 'Histogram + Normal Eğri (1 Sayısal)', desc: 'Sürekli değişkenin frekans yoğunluğunu ve teorik normal dağılım eğrisini birlikte gösterir.', recommendedData: '1 Sürekli Sayısal Değişken' },
    { id: 'qq', label: 'Normal Q-Q Grafiği (1 Sayısal)', desc: 'Örneklem kantillerini standart normal dağılım kantilleriyle kıyaslayarak normallik sapmalarını denetler.', recommendedData: '1 Sürekli Sayısal Değişken' },
    { id: 'boxplot', label: 'Kutu + Jitter Grafiği (Sayısal Y ± Grup)', desc: 'Medyan, çeyrekler arası aralık (IQR) ve olası aykırı gözlemleri gruplar arası kıyaslar.', recommendedData: '1 Sürekli Sayısal (Y) ± 1 Kategorik Grup' },
    { id: 'violin', label: 'Keman + Kutu Grafiği (Sayısal Y × Grup)', desc: 'Çekirdek yoğunluk dağılımı (çok modluluk, çarpıklık) ile kutu özetini tek grafikte birleştirir.', recommendedData: '1 Sürekli Sayısal (Y) × 1 Kategorik Grup' },
    { id: 'meanci', label: 'Ortalama & %95 Güven Aralığı (Sayısal Y × Grup)', desc: 'Grup ortalamalarının nokta tahminlerini ve %95 güven aralıklarını karşılaştırır.', recommendedData: '1 Sürekli Sayısal (Y) × 1 Kategorik Grup' },
    { id: 'scatter', label: 'Serpilme Grafiği (Sayısal X × Y ± Grup)', desc: 'İki sürekli değişken arasındaki doğrusal/eğrisel ilişkiyi ve grup ayrımını görselleştirir.', recommendedData: '2 Sürekli Sayısal (X, Y) ± 1 Kategorik Grup' },
    { id: 'heatmap', label: 'Korelasyon Matrisi Isı Haritası (Çoklu Sayısal)', desc: 'Çoklu sayısal değişken çiftleri arasındaki Pearson veya Spearman korelasyon şiddetini renk ölçeğiyle sunar.', recommendedData: '3+ Sürekli Sayısal Değişken' },
    { id: 'bar', label: 'Kategori Frekans Çubuk Grafiği (1 Kategorik)', desc: 'Kategorik düzeylerin gözlem sayılarını ve yüzdelerini dikey çubuklarla karşılaştırır.', recommendedData: '1 Kategorik (Nominal / Ordinal) Değişken' },
    { id: 'lollipop', label: 'Kategori Lolipop Grafiği (1 Kategorik)', desc: 'Sıralı kategori frekanslarını daha az mürekkep yoğunluğuyla net biçimde vurgular.', recommendedData: '1 Kategorik (Nominal / Ordinal) Değişken' },
    { id: 'stacked_bar', label: '%100 Yığılmış Çapraz Çubuk (2 Kategorik)', desc: 'Bir kategorik değişkenin düzeyleri içinde ikinci kategorik değişkenin oransal dağılımını gösterir.', recommendedData: '2 Kategorik (Satır × Yığın) Değişken' }
  ];

  function groupValues(rows, yCol, gCol) {
    if (!gCol || gCol === '(Yok)') {
      return [{ label: yCol, values: desc.cleanNumeric(rows.map(r => r[yCol])).values }];
    }
    const map = new Map();
    rows.forEach(r => {
      const g = String(r[gCol] ?? '').trim();
      const y = Number(String(r[yCol]).trim().replace(',', '.'));
      if (!g || r[yCol] === '' || !Number.isFinite(y)) return;
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(y);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'tr')).map(([label, values]) => ({ label, values }));
  }

  function rQ(name) {
    const s = String(name ?? '');
    return /[^A-Za-z0-9._]/.test(s) ? `\`${s}\`` : s;
  }
  function pyQ(name) {
    return JSON.stringify(String(name ?? ''));
  }

  function buildCustomChart(spec, rows, profiles) {
    const meta = CUSTOM_CHART_TYPES.find(ct => ct.id === spec.type) || {};
    const out = buildCustomChartInner(spec, rows, profiles);
    out.desc = meta.desc || out.defaultCaption || '';
    out.recommendedData = meta.recommendedData || 'Tablosal Veri';
    return out;
  }

  function buildCustomChartInner(spec, rows, profiles) {
    const t = spec.type;
    const customTitle = (spec.title || '').trim();
    if (t === 'histogram') {
      const col = spec.y;
      const vals = desc.cleanNumeric(rows.map(r => r[col])).values;
      const ttl = customTitle || `${col} — Histogram ve Normal Eğri`;
      return {
        svg: histogram(vals, { title: ttl, xLabel: col }),
        defaultTitle: ttl,
        defaultCaption: `${col} değişkeninin yoğunluk histogramı ve normal eğrisi`,
        rCode: `hist(veri$${rQ(col)}, probability = TRUE, main = ${pyQ(ttl)}, xlab = ${pyQ(col)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.histplot(veri[${pyQ(col)}].dropna(), kde=True, stat="density")\nplt.title(${pyQ(ttl)}); plt.xlabel(${pyQ(col)}); plt.show()`
      };
    }
    if (t === 'qq') {
      const col = spec.y;
      const vals = desc.cleanNumeric(rows.map(r => r[col])).values;
      const ttl = customTitle || `${col} — Normal Q-Q Grafiği`;
      return {
        svg: qqPlot(vals, { title: ttl }),
        defaultTitle: ttl,
        defaultCaption: `${col} değişkeninin normal dağılıma uyum Q-Q grafiği`,
        rCode: `qqnorm(veri$${rQ(col)}, main = ${pyQ(ttl)}); qqline(veri$${rQ(col)}, col = "red")`,
        pyCode: `from scipy import stats\nimport matplotlib.pyplot as plt\nstats.probplot(veri[${pyQ(col)}].dropna(), dist="norm", plot=plt)\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'boxplot') {
      const grps = groupValues(rows, spec.y, spec.group);
      const ttl = customTitle || (spec.group && spec.group !== '(Yok)' ? `${spec.group} Gruplarına Göre ${spec.y} (Kutu Grafiği)` : `${spec.y} — Kutu Grafiği`);
      const hasG = spec.group && spec.group !== '(Yok)';
      return {
        svg: boxPlot(grps, { title: ttl, yLabel: spec.y }),
        defaultTitle: ttl,
        defaultCaption: `${spec.y} dağılımı (${hasG ? spec.group + ' kırılımında' : 'genel'})`,
        rCode: hasG ? `boxplot(${rQ(spec.y)} ~ ${rQ(spec.group)}, data = veri, main = ${pyQ(ttl)})` : `boxplot(veri$${rQ(spec.y)}, main = ${pyQ(ttl)})`,
        pyCode: hasG
          ? `import seaborn as sns, matplotlib.pyplot as plt\nsns.boxplot(data=veri, x=${pyQ(spec.group)}, y=${pyQ(spec.y)})\nplt.title(${pyQ(ttl)}); plt.show()`
          : `import seaborn as sns, matplotlib.pyplot as plt\nsns.boxplot(y=veri[${pyQ(spec.y)}])\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'violin') {
      const grps = groupValues(rows, spec.y, spec.group);
      const ttl = customTitle || `${spec.group} Gruplarına Göre ${spec.y} (Keman Grafiği)`;
      return {
        svg: violinBoxPlot(grps, { title: ttl, yLabel: spec.y }),
        defaultTitle: ttl,
        defaultCaption: `${spec.y} değişkeninin ${spec.group} gruplarında yoğunluk ve kutu dağılımı`,
        rCode: `ggplot2::ggplot(veri, ggplot2::aes(${rQ(spec.group)}, ${rQ(spec.y)}, fill = ${rQ(spec.group)})) + ggplot2::geom_violin(alpha = 0.5) + ggplot2::geom_boxplot(width = 0.15)`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.violinplot(data=veri, x=${pyQ(spec.group)}, y=${pyQ(spec.y)}, inner="box")\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'meanci') {
      const grps = groupValues(rows, spec.y, spec.group);
      const ttl = customTitle || `${spec.group} Gruplarına Göre ${spec.y} (Ortalama ve %95 GA)`;
      return {
        svg: meanCIPlot(grps, { title: ttl, yLabel: spec.y }),
        defaultTitle: ttl,
        defaultCaption: `${spec.y} grup ortalamaları ve %95 güven aralıkları`,
        rCode: `ggplot2::ggplot(veri, ggplot2::aes(${rQ(spec.group)}, ${rQ(spec.y)})) + ggplot2::stat_summary(fun.data = ggplot2::mean_cl_normal, geom = "pointrange")`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.pointplot(data=veri, x=${pyQ(spec.group)}, y=${pyQ(spec.y)}, errorbar=("ci", 95), join=False)\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'scatter') {
      const ttl = customTitle || `${spec.x} vs ${spec.y} Serpilme Grafiği`;
      const hasG = spec.group && spec.group !== '(Yok)';
      return {
        svg: groupedScatter(rows, spec.x, spec.y, spec.group, { title: ttl }),
        defaultTitle: ttl,
        defaultCaption: `${spec.x} ve ${spec.y} arasındaki ilişkinin serpilme grafiği`,
        rCode: hasG ? `ggplot2::ggplot(veri, ggplot2::aes(${rQ(spec.x)}, ${rQ(spec.y)}, colour = ${rQ(spec.group)})) + ggplot2::geom_point() + ggplot2::geom_smooth(method = "lm", se = FALSE)` : `plot(veri$${rQ(spec.x)}, veri$${rQ(spec.y)}, xlab = ${pyQ(spec.x)}, ylab = ${pyQ(spec.y)}); abline(lm(${rQ(spec.y)} ~ ${rQ(spec.x)}, data = veri), lty = 2)`,
        pyCode: hasG
          ? `import seaborn as sns, matplotlib.pyplot as plt\nsns.scatterplot(data=veri, x=${pyQ(spec.x)}, y=${pyQ(spec.y)}, hue=${pyQ(spec.group)})\nplt.title(${pyQ(ttl)}); plt.show()`
          : `import seaborn as sns, matplotlib.pyplot as plt\nsns.regplot(data=veri, x=${pyQ(spec.x)}, y=${pyQ(spec.y)})\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'heatmap') {
      const numCols = (spec.cols && spec.cols.length >= 2) ? spec.cols : profiles.filter(p => p.isNumeric && !p.isIdLike).map(p => p.name).slice(0, 6);
      if (numCols.length < 2) throw new Error('Isı haritası için en az 2 sayısal değişken seçilmelidir.');
      const method = spec.method || 'pearson';
      const T = (typeof module === 'object' && module.exports) ? require('../core/tests.js') : globalThis.IAYB.tests;
      const cm = T.correlationMatrix(numCols.map(c => rows.map(r => r[c])), numCols, method);
      const ttl = customTitle || `Korelasyon Isı Haritası (${method === 'spearman' ? 'Spearman' : 'Pearson'})`;
      return {
        svg: correlationHeatmap(cm),
        defaultTitle: ttl,
        defaultCaption: `Sayısal değişkenler arası ${method === 'spearman' ? 'Spearman' : 'Pearson'} korelasyon matrisi`,
        rCode: `cor(veri[, c(${numCols.map(c => pyQ(c)).join(', ')})], use = "complete.obs", method = "${method}")`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\ncorr = veri[[${numCols.map(c => pyQ(c)).join(', ')}]].corr(method="${method}")\nsns.heatmap(corr, annot=True, cmap="coolwarm", center=0)\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'bar') {
      const freq = desc.frequencyTable(rows.map(r => r[spec.cat1]));
      const ttl = customTitle || `${spec.cat1} — Kategori Frekans Grafiği`;
      return {
        svg: barChart(freq, ttl),
        defaultTitle: ttl,
        defaultCaption: `${spec.cat1} kategorik değişkeninin frekans dağılımı`,
        rCode: `barplot(table(veri$${rQ(spec.cat1)}), main = ${pyQ(ttl)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.countplot(data=veri, x=${pyQ(spec.cat1)})\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'lollipop') {
      const freq = desc.frequencyTable(rows.map(r => r[spec.cat1]));
      const ttl = customTitle || `${spec.cat1} — Lolipop Grafiği`;
      return {
        svg: lollipopChart(freq, ttl),
        defaultTitle: ttl,
        defaultCaption: `${spec.cat1} kategorilerinin sıralı frekans dağılımı`,
        rCode: `table(veri$${rQ(spec.cat1)})`,
        pyCode: `import matplotlib.pyplot as plt\ncounts = veri[${pyQ(spec.cat1)}].value_counts().sort_values()\nplt.hlines(counts.index, 0, counts.values); plt.plot(counts.values, counts.index, "o")\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    if (t === 'stacked_bar') {
      const cont = desc.buildContingencyTable(rows.map(r => r[spec.cat1]), rows.map(r => r[spec.cat2]));
      const ttl = customTitle || `%100 Yığılmış Çubuk (${spec.cat1} × ${spec.cat2})`;
      return {
        svg: stackedBarChart(cont, spec.cat1, spec.cat2, ttl),
        defaultTitle: ttl,
        defaultCaption: `${spec.cat1} düzeylerine göre ${spec.cat2} oransal dağılımı`,
        rCode: `ggplot2::ggplot(veri, ggplot2::aes(${rQ(spec.cat1)}, fill = ${rQ(spec.cat2)})) + ggplot2::geom_bar(position = "fill")`,
        pyCode: `import pandas as pd, matplotlib.pyplot as plt\nct = pd.crosstab(veri[${pyQ(spec.cat1)}], veri[${pyQ(spec.cat2)}], normalize="index")\nct.plot(kind="bar", stacked=True)\nplt.title(${pyQ(ttl)}); plt.show()`
      };
    }
    throw new Error('Desteklenmeyen grafik türü: ' + t);
  }

  return {
    CUSTOM_CHART_TYPES,
    histogram,
    qqPlot,
    boxPlot,
    violinBoxPlot,
    meanCIPlot,
    postHocCI,
    scatterRegression,
    groupedScatter,
    residualsPlot,
    pairedSlope,
    interactionPlot,
    correlationHeatmap,
    barChart,
    lollipopChart,
    stackedBarChart,
    crosstabBar,
    pcaScree,
    pcaBiplot,
    dendrogram,
    buildCustomChart
  };
});
