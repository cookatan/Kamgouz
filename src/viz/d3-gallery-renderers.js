/* ============================================================================
 * Kamgouz — Gerçek D3.js v7 + TopoJSON + Matplotlib / ggplot2 Motoru (v8.0)
 * ----------------------------------------------------------------------------
 * - Resmi d3.v7.min.js, topojson-client.min.js ve d3-sankey.min.js kullanır.
 * - Gerçek coğrafi sınırlar (Natural Earth 177 ülke, ABD 50 eyalet, Türkiye 81 il).
 * - 360° fare/dokunmatik sürüklemeli & yakınlaştırmalı 3B Ortografik Küre.
 * - Her zaman #FFFFFF beyaz yayın kağıdı üzerinde Python (Matplotlib/Seaborn)
 *   ve R (ggplot2) bilimsel çıktı stilleri.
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

  const PLOT_THEME_KEY = 'kamgouz-plot-style';

  const PLOT_THEMES = {
    kamgouz: {
      id: 'kamgouz',
      label: 'Kamgouz · Editoryal',
      paperBg: '#FFFFFF',
      panelBg: '#FFFFFF',
      spineColor: '#2B1B17',
      spineWidth: 0.9,
      allSpines: false,
      gridColor: 'rgba(43, 27, 23, 0.08)',
      gridWidth: 0.8,
      minorGrid: false,
      tickColor: '#2B1B17',
      ink: '#2B1B17',
      muted: '#5C4D49',
      legendBg: '#FFFFFF',
      legendBorder: '#DDD6CE',
      titleAlign: 'start',
      fontSans: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, monospace',
      palette: ['#8B1E1E', '#2B1B17', '#9E8F8A', '#5C4D49', '#B24C4C', '#4A3733', '#C28D85', '#7A6A65', '#6E1616', '#8C7B75'],
      primary: '#8B1E1E',
      accent: '#2B1B17',
      orange: '#9E8F8A',
      green: '#5C4D49'
    },
    matplotlib: {
      id: 'matplotlib',
      label: 'Python · Matplotlib',
      paperBg: '#FFFFFF',
      panelBg: '#FFFFFF',
      spineColor: '#222222',
      spineWidth: 0.9,
      allSpines: true,
      gridColor: '#E5E7EB',
      gridWidth: 0.7,
      minorGrid: false,
      tickColor: '#222222',
      ink: '#111111',
      muted: '#4B5563',
      legendBg: '#FFFFFF',
      legendBorder: '#CCCCCC',
      titleAlign: 'middle',
      fontSans: '"DejaVu Sans", Arial, Helvetica, sans-serif',
      fontMono: '"DejaVu Sans Mono", Menlo, Consolas, monospace',
      palette: ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf'],
      primary: '#1f77b4',
      accent: '#d62728',
      orange: '#ff7f0e',
      green: '#2ca02c'
    },
    ggplot2: {
      id: 'ggplot2',
      label: 'R · ggplot2',
      paperBg: '#FFFFFF',
      panelBg: '#EBEBEB',
      spineColor: '#CCCCCC',
      spineWidth: 0.6,
      allSpines: false,
      gridColor: '#FFFFFF',
      gridWidth: 1.15,
      minorGrid: true,
      tickColor: '#333333',
      ink: '#111111',
      muted: '#4D4D4D',
      legendBg: '#FFFFFF',
      legendBorder: '#D9D9D9',
      titleAlign: 'start',
      fontSans: 'Helvetica, Arial, "Liberation Sans", sans-serif',
      fontMono: '"Liberation Mono", Menlo, Consolas, monospace',
      palette: ['#F8766D', '#00BFC4', '#7CAE00', '#C77CFF', '#E69F00', '#56B4E9', '#009E73', '#D55E00', '#CC79A7', '#377EB8'],
      primary: '#377EB8',
      accent: '#E41A1C',
      orange: '#FF7F00',
      green: '#4DAF4A'
    }
  };

  let activeCleanup = null;
  let uidSeq = 0;

  function getPlotTheme() {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(PLOT_THEME_KEY) : null;
      if (saved === 'matplotlib' || saved === 'ggplot2' || saved === 'kamgouz') return saved;
      return 'kamgouz';
    } catch {
      return 'kamgouz';
    }
  }

  function setPlotTheme(id) {
    const next = (id === 'matplotlib' || id === 'ggplot2' || id === 'kamgouz') ? id : 'kamgouz';
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(PLOT_THEME_KEY, next);
    } catch {}
    return next;
  }

  function T() {
    return PLOT_THEMES[getPlotTheme()] || PLOT_THEMES.kamgouz;
  }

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

  const WORLD_NAME_ALIASES = {
    turkiye: 'Turkey', tur: 'Turkey',
    'amerika birlesik devletleri': 'United States of America', usa: 'United States of America',
    almanya: 'Germany', deu: 'Germany',
    'birlesik krallik': 'United Kingdom', gbr: 'United Kingdom',
    fransa: 'France', fra: 'France',
    italya: 'Italy', ita: 'Italy',
    ispanya: 'Spain', esp: 'Spain',
    hollanda: 'Netherlands', nld: 'Netherlands',
    isvicre: 'Switzerland', che: 'Switzerland',
    isvec: 'Sweden', swe: 'Sweden',
    norvec: 'Norway', nor: 'Norway',
    polonya: 'Poland', pol: 'Poland',
    yunanistan: 'Greece', grc: 'Greece',
    portekiz: 'Portugal', prt: 'Portugal',
    rusya: 'Russia', rus: 'Russia',
    ukrayna: 'Ukraine', ukr: 'Ukraine',
    kanada: 'Canada', can: 'Canada',
    meksika: 'Mexico', mex: 'Mexico',
    brezilya: 'Brazil', bra: 'Brazil',
    arjantin: 'Argentina', arg: 'Argentina',
    sili: 'Chile', chl: 'Chile',
    kolombiya: 'Colombia', col: 'Colombia',
    peru: 'Peru', per: 'Peru',
    japonya: 'Japan', jpn: 'Japan',
    'guney kore': 'South Korea', kor: 'South Korea',
    cin: 'China', chn: 'China',
    hindistan: 'India', ind: 'India',
    endonezya: 'Indonesia', idn: 'Indonesia',
    tayland: 'Thailand', tha: 'Thailand',
    vietnam: 'Vietnam', vnm: 'Vietnam',
    malezya: 'Malaysia', mys: 'Malaysia',
    singapur: 'Singapore', sgp: 'Singapore',
    'suudi arabistan': 'Saudi Arabia', sau: 'Saudi Arabia',
    'birlesik arap emirlikleri': 'United Arab Emirates', are: 'United Arab Emirates',
    israil: 'Israel', isr: 'Israel',
    iran: 'Iran', irn: 'Iran',
    pakistan: 'Pakistan', pak: 'Pakistan',
    banglades: 'Bangladesh', bgd: 'Bangladesh',
    filipinler: 'Philippines', phl: 'Philippines',
    kazakistan: 'Kazakhstan', kaz: 'Kazakhstan',
    azerbaycan: 'Azerbaijan', aze: 'Azerbaijan',
    misir: 'Egypt', egy: 'Egypt',
    'guney afrika': 'South Africa', zaf: 'South Africa',
    nijerya: 'Nigeria', nga: 'Nigeria',
    kenya: 'Kenya', ken: 'Kenya',
    fas: 'Morocco', mar: 'Morocco',
    cezayir: 'Algeria', dza: 'Algeria',
    etiyopya: 'Ethiopia', eth: 'Ethiopia',
    gana: 'Ghana', gha: 'Ghana',
    tanzanya: 'Tanzania', tza: 'Tanzania',
    senegal: 'Senegal', sen: 'Senegal',
    tunus: 'Tunisia', tun: 'Tunisia',
    avustralya: 'Australia', aus: 'Australia',
    'yeni zelanda': 'New Zealand', nzl: 'New Zealand',
    fiji: 'Fiji', fji: 'Fiji',
    'papua yeni gine': 'Papua New Guinea', png: 'Papua New Guinea',
    avusturya: 'Austria', aut: 'Austria',
    belcika: 'Belgium', bel: 'Belgium',
    danimarka: 'Denmark', dnk: 'Denmark',
    finlandiya: 'Finland', fin: 'Finland'
  };

  function normKey(s) {
    return String(s || '')
      .trim()
      .replace(/İ/g, 'i')
      .replace(/I/g, 'ı')
      .toLowerCase()
      .replace(/ş/g, 's')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/ı/g, 'i');
  }

  function worldKey(s) {
    const n = normKey(s);
    return normKey(WORLD_NAME_ALIASES[n] || s);
  }

  function getD3() {
    return typeof globalThis !== 'undefined' ? globalThis.d3 : null;
  }

  function getTopo() {
    return typeof globalThis !== 'undefined' ? globalThis.topojson : null;
  }

  function getGeoData() {
    return (typeof globalThis !== 'undefined' && globalThis.IAYB && globalThis.IAYB.geoData) || null;
  }

  function getAdapter() {
    return globalThis.IAYB && globalThis.IAYB.d3Adapter;
  }

  function seqColor(t) {
    const d3 = getD3();
    const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5));
    if (d3 && d3.interpolateYlGnBu) return d3.interpolateYlGnBu(0.15 + 0.85 * u);
    return '#1f77b4';
  }

  function divColor(v) {
    const d3 = getD3();
    const u = (Math.max(-1, Math.min(1, Number.isFinite(v) ? v : 0)) + 1) / 2;
    if (d3 && d3.interpolateRdBu) return d3.interpolateRdBu(u);
    return '#1f77b4';
  }

  function viridisColor(t) {
    const d3 = getD3();
    const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5));
    if (d3 && d3.interpolateViridis) return d3.interpolateViridis(u);
    return '#440154';
  }

  function contrastText(col) {
    const d3 = getD3();
    if (d3 && d3.color) {
      const c = d3.rgb(col);
      if (c && Number.isFinite(c.r)) {
        const lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
        return lum > 0.56 ? '#111111' : '#FFFFFF';
      }
    }
    return '#111111';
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
    const sp = (mx - mn) * (padPct ?? 0.05);
    const lo = zeroFloor && mn === 0 ? 0 : mn - sp;
    const hi = mx + sp;
    const d3 = getD3();
    if (d3 && d3.scaleLinear) {
      return d3.scaleLinear().domain([lo, hi]).nice(5).domain();
    }
    return [lo, hi];
  }

  function niceTicks(minV, maxV, count) {
    const d3 = getD3();
    if (d3 && d3.ticks) return d3.ticks(minV, maxV, count || 5);
    return [minV, maxV];
  }

  function renderVerticalColorbar(x, y, height, interpFn, minVal, maxVal, title, defsArr) {
    const th = T();
    const gid = `d3cb_${++uidSeq}`;
    const stops = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t =>
      `<stop offset="${(t * 100).toFixed(0)}%" stop-color="${interpFn(1 - t)}"/>`
    ).join('');
    if (defsArr) defsArr.push(`<linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1">${stops}</linearGradient>`);
    const cbW = 13;
    let out = '';
    if (title) {
      out += `<text x="${x}" y="${y - 7}" fill="${th.ink}" font-size="9.5" font-weight="600" font-family="${th.fontSans}">${esc(String(title).slice(0, 14))}</text>`;
    }
    out += `<rect x="${x}" y="${y}" width="${cbW}" height="${height}" rx="0" fill="url(#${gid})" stroke="${th.spineColor}" stroke-width="0.8"/>`;
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    ticks.forEach(t => {
      const ty = y + height * (1 - t);
      const val = minVal + (maxVal - minVal) * t;
      out += `<line x1="${x + cbW}" y1="${ty.toFixed(1)}" x2="${x + cbW + 4}" y2="${ty.toFixed(1)}" stroke="${th.tickColor}" stroke-width="0.8"/>`;
      out += `<text x="${x + cbW + 6}" y="${(ty + 3.2).toFixed(1)}" text-anchor="start" fill="${th.muted}" font-size="8.8" font-family="${th.fontMono}">${fmtNum(val)}</text>`;
    });
    return out;
  }

  function frameSVG(w, h, inner, isFull, b, item, legendItems, extraDefs, opts) {
    opts = opts || {};
    const th = T();
    let header = '';
    if (isFull && b) {
      const titleText = (item && item.titleTR) ? item.titleTR : b.shortTitle;
      const subText = `${b.shortTitle} (n = ${b.n}${b.colsSummary ? ', ' + b.colsSummary : ''})`;
      const tx = th.titleAlign === 'middle' ? w / 2 : 64;
      header += `<text x="${tx}" y="26" text-anchor="${th.titleAlign}" fill="${th.ink}" font-size="14" font-weight="700" font-family="${th.fontSans}">${esc(titleText)}</text>`;
      header += `<text x="${tx}" y="42" text-anchor="${th.titleAlign}" fill="${th.muted}" font-size="10.5" font-family="${th.fontSans}">${esc(subText)}</text>`;

      if (legendItems && legendItems.length && !opts.skipLegend) {
        const items = legendItems.slice(0, 7);
        const boxPad = 10;
        const rowH = 16;
        const hasTitle = th.id === 'ggplot2' && b.gCol;
        const boxW = 128;
        const boxH = items.length * rowH + boxPad + (hasTitle ? 16 : 0);
        const bx = w - boxW - 12;
        const by = 58;
        header += `<g class="d3-legend-box">`;
        header += `<rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" rx="0" fill="${th.legendBg}" stroke="${th.legendBorder}" stroke-width="${th.id === 'matplotlib' ? 0.8 : 0}"/>`;
        let ry = by + 7;
        if (hasTitle) {
          header += `<text x="${bx + 6}" y="${ry + 9}" fill="${th.ink}" font-size="9.5" font-weight="700" font-family="${th.fontSans}">${esc(String(b.gCol).slice(0, 16))}</text>`;
          ry += 16;
        }
        items.forEach(it => {
          if (th.id === 'ggplot2') {
            header += `<rect x="${bx + 6}" y="${ry}" width="12" height="12" rx="0" fill="#EBEBEB"/>`;
            header += `<rect x="${bx + 8}" y="${ry + 2}" width="8" height="8" rx="0" fill="${it.color}"/>`;
          } else {
            header += `<rect x="${bx + 7}" y="${ry + 2}" width="9" height="9" rx="0" fill="${it.color}"/>`;
          }
          header += `<text x="${bx + 22}" y="${ry + 10}" fill="${th.ink}" font-size="9.3" font-family="${th.fontSans}">${esc(String(it.label).slice(0, 15))}</text>`;
          ry += rowH;
        });
        header += `</g>`;
      }
    }

    return `<svg class="d3-svg d3-plot-${th.id}" viewBox="0 0 ${w} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(b ? b.subtitle : 'D3 Grafik')}">
      ${extraDefs ? `<defs>${extraDefs}</defs>` : ''}
      <rect width="${w}" height="${h}" rx="0" fill="${th.paperBg}"/>
      ${isFull ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="0" fill="none" stroke="#E2E8F0"/>` : ''}
      ${inner}
      ${header}
    </svg>`;
  }

  function drawAxes(pad, w, h, isFull, xDomain, yDomain, xTitle, yTitle, opts) {
    opts = opts || {};
    const th = T();
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;
    let g = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" rx="0" fill="${th.panelBg}"/>`;

    if (yDomain) {
      const yT = niceTicks(yDomain[0], yDomain[1], isFull ? 5 : 3);
      yT.forEach((val, idx) => {
        const t = (val - yDomain[0]) / Math.max(1e-9, yDomain[1] - yDomain[0]);
        if (t < -0.005 || t > 1.005) return;
        const y = pad.t + ph * (1 - t);
        g += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${w - pad.r}" y2="${y.toFixed(1)}" stroke="${th.gridColor}" stroke-width="${th.gridWidth}"/>`;
        if (th.minorGrid && idx < yT.length - 1) {
          const midT = (yT[idx] + yT[idx + 1]) / 2;
          const mt = (midT - yDomain[0]) / Math.max(1e-9, yDomain[1] - yDomain[0]);
          if (mt >= 0 && mt <= 1) {
            const my = pad.t + ph * (1 - mt);
            g += `<line x1="${pad.l}" y1="${my.toFixed(1)}" x2="${w - pad.r}" y2="${my.toFixed(1)}" stroke="${th.gridColor}" stroke-width="0.55" stroke-opacity="0.85"/>`;
          }
        }
        g += `<line x1="${pad.l - (isFull ? 4 : 3)}" y1="${y.toFixed(1)}" x2="${pad.l}" y2="${y.toFixed(1)}" stroke="${th.tickColor}" stroke-width="0.8"/>`;
        g += `<text x="${pad.l - (isFull ? 7 : 5)}" y="${(y + 3.2).toFixed(1)}" text-anchor="end" fill="${th.muted}" font-size="${isFull ? 9.8 : 7.6}" font-family="${th.fontMono}">${fmtNum(val)}</text>`;
      });
    }

    if (xDomain) {
      const xT = niceTicks(xDomain[0], xDomain[1], isFull ? 6 : 3);
      xT.forEach((val, idx) => {
        const t = (val - xDomain[0]) / Math.max(1e-9, xDomain[1] - xDomain[0]);
        if (t < -0.005 || t > 1.005) return;
        const x = pad.l + pw * t;
        if (opts.vGrid || th.id === 'ggplot2') {
          g += `<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${h - pad.b}" stroke="${th.gridColor}" stroke-width="${th.gridWidth}"/>`;
        }
        if (th.minorGrid && idx < xT.length - 1) {
          const midT = (xT[idx] + xT[idx + 1]) / 2;
          const mt = (midT - xDomain[0]) / Math.max(1e-9, xDomain[1] - xDomain[0]);
          if (mt >= 0 && mt <= 1) {
            const mx = pad.l + pw * mt;
            g += `<line x1="${mx.toFixed(1)}" y1="${pad.t}" x2="${mx.toFixed(1)}" y2="${h - pad.b}" stroke="${th.gridColor}" stroke-width="0.55" stroke-opacity="0.85"/>`;
          }
        }
        g += `<line x1="${x.toFixed(1)}" y1="${h - pad.b}" x2="${x.toFixed(1)}" y2="${h - pad.b + (isFull ? 4 : 3)}" stroke="${th.tickColor}" stroke-width="0.8"/>`;
        g += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.muted}" font-size="${isFull ? 9.8 : 7.6}" font-family="${th.fontMono}">${fmtNum(val)}</text>`;
      });
    }

    if (th.allSpines) {
      g += `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" rx="0" fill="none" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    } else {
      g += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="${th.tickColor}" stroke-width="0.8"/>`;
      g += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="${th.tickColor}" stroke-width="0.8"/>`;
    }

    if (isFull && xTitle) {
      g += `<text x="${(pad.l + pw / 2).toFixed(1)}" y="${h - 14}" text-anchor="middle" fill="${th.ink}" font-size="11" font-weight="600" font-family="${th.fontSans}">${esc(xTitle)}</text>`;
    }
    if (isFull && yTitle) {
      const cy = pad.t + ph / 2;
      g += `<text x="17" y="${cy.toFixed(1)}" text-anchor="middle" transform="rotate(-90 17 ${cy.toFixed(1)})" fill="${th.ink}" font-size="11" font-weight="600" font-family="${th.fontSans}">${esc(yTitle)}</text>`;
    }
    return g;
  }

  // ============================================================================
  // 1. GERÇEK COĞRAFİ HARİTALAR + 360° DÖNDÜRÜLEBİLİR 3B KÜRE (D3 + TopoJSON)
  // ============================================================================

  function getWorldFeatures() {
    const d3 = getD3(), topo = getTopo(), geo = getGeoData();
    if (!d3 || !topo || !geo || !geo.world110m) return null;
    return topo.feature(geo.world110m, geo.world110m.objects.countries);
  }

  function getUSStatesFeatures() {
    const d3 = getD3(), topo = getTopo(), geo = getGeoData();
    if (!d3 || !topo || !geo || !geo.usStates10m) return null;
    return topo.feature(geo.usStates10m, geo.usStates10m.objects.states);
  }

  function getTurkeyFeatures() {
    const geo = getGeoData();
    return geo && geo.trProvinces ? geo.trProvinces : null;
  }

  function drawGlobeScene(w, h, pad, isFull, item, b, rot, zoomScale) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * 0.46 * (zoomScale || 1);
    const lon0 = rot ? rot[0] : (b.geoScope === 'turkey' ? -35 : -18);
    const lat0 = rot ? rot[1] : (b.geoScope === 'turkey' ? -38 : -20);
    const clipId = `globe_clip_${++uidSeq}`;

    const projection = d3.geoOrthographic()
      .translate([cx, cy])
      .scale(R)
      .clipAngle(90)
      .rotate([lon0, lat0, 0]);
    const path = d3.geoPath(projection);
    const world = getWorldFeatures();
    const pts = b.geoPoints || [];
    const routes = b.geoRoutes || [];

    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    inner += `<g clip-path="url(#${clipId})">`;
    inner += `<path class="globe-sphere" d="${path({ type: 'Sphere' })}" fill="#EBF4FA" stroke="#334155" stroke-width="1.2"/>`;
    inner += `<path class="globe-grat" d="${path(d3.geoGraticule10())}" fill="none" stroke="#94A3B8" stroke-opacity="0.4" stroke-width="0.6"/>`;

    if (world && world.features) {
      const byName = new Map();
      pts.forEach(p => {
        byName.set(worldKey(p.label), p);
        if (p.abbr) byName.set(worldKey(p.abbr), p);
      });
      const vDomW = niceExtent(pts.map(p => p.val), 0);
      world.features.forEach(f => {
        const dStr = path(f);
        if (!dStr) return;
        const nm = f.properties && f.properties.name ? f.properties.name : '';
        const hit = byName.get(normKey(nm));
        const t = hit ? (hit.val - vDomW[0]) / Math.max(1e-6, vDomW[1] - vDomW[0]) : 0;
        const fill = hit ? seqColor(t) : '#DCE4EC';
        inner += `<path class="d3-mark" d="${dStr}" fill="${fill}" stroke="#475569" stroke-width="0.55" data-tip="${esc(hit ? hit.label : nm)}${hit ? ' | ' + b.yCol + ': ' + fmtNum(hit.val) : ''}"/>`;
      });
    }

    if (routes.length) {
      routes.forEach(rt => {
        const dArc = path({ type: 'LineString', coordinates: [[rt.lon1, rt.lat1], [rt.lon2, rt.lat2]] });
        if (dArc) {
          inner += `<path class="d3-mark" d="${dArc}" fill="none" stroke="${th.accent}" stroke-opacity="0.65" stroke-width="${isFull ? 1.4 : 0.9}" data-tip="${rt.from} → ${rt.to} (${fmtNum(rt.val)}M)"/>`;
        }
      });
    }

    const drawPts = pts.length ? pts : b.worldCities.map(c => ({ label: c.name, lon: c.lon, lat: c.lat, val: c.val }));
    const vDom = niceExtent(drawPts.map(d => d.val), 0);
    const centerGeo = [-lon0, -lat0];
    drawPts.forEach((p, idx) => {
      if (d3.geoDistance([p.lon, p.lat], centerGeo) > Math.PI / 2) return;
      const xy = projection([p.lon, p.lat]);
      if (!xy) return;
      const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
      const r = (isFull ? 3 : 2) + Math.sqrt(Math.max(0, t)) * (isFull ? 6.5 : 3);
      inner += `<circle class="d3-mark" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${th.orange}" fill-opacity="0.88" stroke="#111111" stroke-width="0.7" data-tip="${esc(p.label)} | ${b.yCol}: ${fmtNum(p.val)}"/>`;
      if (isFull && idx < 12) {
        inner += `<text x="${(xy[0] + r + 3).toFixed(1)}" y="${(xy[1] + 3).toFixed(1)}" fill="#111111" font-size="8.8" font-weight="600" font-family="${th.fontSans}">${esc(String(p.abbr || p.label).slice(0, 12))}</text>`;
      }
    });
    inner += `</g>`;
    const extraDefs = `<clipPath id="${clipId}"><rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}"/></clipPath>`;
    return { inner, leg: [{ label: b.yCol, color: th.orange }], extraDefs, skipLegend: true };
  }

  function renderMaps(w, h, pad, isFull, item, b, viewState) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    if (!d3) return { inner: '', leg: [] };

    const pts = b.geoPoints || [];
    const routes = b.geoRoutes || [];
    const isGlobeDefault = item.id.includes('world-tour') || item.id.includes('versor') || item.id.includes('orthographic') || item.id.includes('clipped') || item.id.includes('graticule') || item.id.includes('smooth-zooming');
    const isGlobe = (viewState && typeof viewState.globe === 'boolean') ? viewState.globe : isGlobeDefault;

    // 1. 3B Döndürülebilir Ortografik Küre
    if (isGlobe) {
      return drawGlobeScene(w, h, pad, isFull, item, b, viewState && viewState.rot, viewState && viewState.zoom);
    }

    // 2. Türkiye 81 İl Gerçek Sınır Haritası
    if (b.geoScope === 'turkey') {
      const tr = getTurkeyFeatures();
      const mapPad = isFull ? { t: pad.t + 6, r: pad.r + 8, b: pad.b + 6, l: pad.l + 8 } : { t: 8, r: 8, b: 8, l: 8 };
      const projection = d3.geoMercator().fitExtent([[mapPad.l, mapPad.t], [w - mapPad.r, h - mapPad.b]], tr || { type: 'Sphere' });
      const path = d3.geoPath(projection);
      const valMap = new Map();
      pts.forEach(p => valMap.set(normKey(p.label), p));
      const vDom = niceExtent(pts.map(p => p.val), 0);
      const defsArr = [];
      let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;

      if (tr && tr.features) {
        const isChoro = item.kind === 'choropleth' || item.id.includes('clipped');
        tr.features.forEach(f => {
          const nm = (f.properties && f.properties.name) || '';
          const rec = valMap.get(normKey(nm));
          const val = rec ? rec.val : vDom[0];
          const t = (val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          const fill = isChoro ? seqColor(t) : '#EEF2F6';
          const dStr = path(f);
          if (dStr) {
            inner += `<path class="d3-mark" d="${dStr}" fill="${fill}" stroke="#475569" stroke-width="${isFull ? 0.75 : 0.45}" data-tip="${esc(nm)}${rec ? ' (' + rec.group + ') | ' + b.yCol + ': ' + fmtNum(rec.val) : ''}"/>`;
          }
        });
      }

      if (item.kind !== 'choropleth') {
        const majorSet = new Set(['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Adana', 'Bursa', 'Trabzon', 'Erzurum', 'Diyarbakır', 'Samsun', 'Konya', 'Van']);
        pts.forEach(p => {
          const xy = projection([p.lon, p.lat]);
          if (!xy) return;
          const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          const col = seqColor(t);
          if (item.kind === 'spike-map') {
            const sh = 6 + t * (isFull ? 46 : 20);
            inner += `<polygon class="d3-mark" points="${(xy[0] - 3).toFixed(1)},${xy[1].toFixed(1)} ${xy[0].toFixed(1)},${(xy[1] - sh).toFixed(1)} ${(xy[0] + 3).toFixed(1)},${xy[1].toFixed(1)}" fill="${th.accent}" fill-opacity="0.78" stroke="#111111" stroke-width="0.5" data-tip="${esc(p.label)} | ${b.yCol}: ${fmtNum(p.val)}"/>`;
          } else {
            const r = (isFull ? 3.2 : 1.8) + Math.sqrt(Math.max(0, t)) * (isFull ? 13 : 5.5);
            inner += `<circle class="d3-mark" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.78" stroke="#111111" stroke-width="0.65" data-tip="${esc(p.label)} (${p.group}) | ${b.yCol}: ${fmtNum(p.val)}"/>`;
          }
          if (isFull && majorSet.has(p.label)) {
            inner += `<text x="${xy[0].toFixed(1)}" y="${(xy[1] - 8).toFixed(1)}" text-anchor="middle" fill="${th.ink}" font-size="8.8" font-weight="600" font-family="${th.fontSans}">${esc(p.label)}</text>`;
          }
        });
      }
      if (isFull) inner += renderVerticalColorbar(w - pad.r + 14, pad.t + 16, ph - 32, seqColor, vDom[0], vDom[1], b.yCol, defsArr);
      return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
    }

    // 3. ABD 50 Eyalet Gerçek Sınır Haritası (Albers USA) veya State Hexgrid
    if (b.geoScope === 'usa') {
      const stateByName = new Map();
      b.geoStates.forEach(st => stateByName.set(normKey(st.name), st));
      const vals = b.geoStates.map(s => s.val);
      const vDom = niceExtent(vals, 0);
      const defsArr = [];
      let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;

      if (item.id.includes('state-hexgrid')) {
        const cw = (pw - 24) / 12, ch = (ph - 20) / 8;
        const rad = Math.min(cw, ch) * 0.56;
        b.geoStates.forEach(st => {
          const t = (st.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          const col = seqColor(t);
          const cx = pad.l + 14 + (st.gx + 0.65 + (st.gy % 2 ? 0.48 : 0)) * cw;
          const cy = pad.t + 14 + (st.gy + 0.65) * ch;
          const hexPts = Array.from({ length: 6 }, (_, k) => {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
          }).join(' ');
          inner += `<polygon class="d3-mark" points="${hexPts}" fill="${col}" stroke="#FFFFFF" stroke-width="1.1" data-tip="${esc(st.name)} (${st.abbr}) | ${b.yCol}: ${fmtNum(st.val)}"/>`;
          if (isFull) inner += `<text x="${cx.toFixed(1)}" y="${(cy + 3.2).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="9" font-weight="700" font-family="${th.fontSans}">${st.abbr}</text>`;
        });
        if (isFull) inner += renderVerticalColorbar(w - pad.r + 14, pad.t + 16, ph - 32, seqColor, vDom[0], vDom[1], b.yCol, defsArr);
        return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
      }

      const us = getUSStatesFeatures();
      const mapPad = isFull ? { t: pad.t + 8, r: pad.r + 8, b: pad.b + 6, l: pad.l + 8 } : { t: 8, r: 8, b: 8, l: 8 };
      let projection = d3.geoAlbersUsa().fitExtent([[mapPad.l, mapPad.t], [w - mapPad.r, h - mapPad.b]], us || { type: 'Sphere' });

      // Zoom-to-bounding-box: tıklanan eyalete yakınlaşma
      if (viewState && viewState.zoomFeature && us) {
        projection = d3.geoMercator().fitExtent([[mapPad.l + 40, mapPad.t + 20], [w - mapPad.r - 40, h - mapPad.b - 20]], viewState.zoomFeature);
      }
      const path = d3.geoPath(projection);

      if (item.id.includes('bivariate') && us && us.features) {
        const bivColors = [
          ['#e8e8e8', '#ace4e4', '#5ac8c8'],
          ['#dfb0d6', '#a5add3', '#5698b9'],
          ['#be64ac', '#8c62aa', '#3b4994']
        ];
        const xVals = b.geoStates.map(s => Number(s.row && s.row[b.xCol]) || 30);
        const yVals = b.geoStates.map(s => Number(s.row && s.row[b.yCol]) || 30);
        const xQ = d3.scaleQuantile().domain(xVals).range([0, 1, 2]);
        const yQ = d3.scaleQuantile().domain(yVals).range([0, 1, 2]);
        us.features.forEach(f => {
          const st = stateByName.get(normKey(f.properties && f.properties.name));
          const xv = st && st.row ? Number(st.row[b.xCol]) : 30;
          const yv = st && st.row ? Number(st.row[b.yCol]) : 30;
          const col = bivColors[yQ(yv)][xQ(xv)];
          const dStr = path(f);
          if (dStr) inner += `<path class="d3-mark" d="${dStr}" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${esc(f.properties.name)} | ${b.xCol}: ${fmtNum(xv)} | ${b.yCol}: ${fmtNum(yv)}"/>`;
        });
        if (isFull) {
          const lx = w - pad.r - 82, ly = h - pad.b - 82;
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              inner += `<rect x="${lx + c * 18}" y="${ly + (2 - r) * 18}" width="18" height="18" fill="${bivColors[r][c]}" stroke="#FFFFFF" stroke-width="0.6"/>`;
            }
          }
          inner += `<text x="${lx + 27}" y="${ly + 66}" text-anchor="middle" fill="${th.ink}" font-size="8.5" font-weight="600">${esc(b.xCol)} →</text>`;
          inner += `<text x="${lx - 5}" y="${ly + 27}" text-anchor="end" fill="${th.ink}" font-size="8.5" font-weight="600">↑ ${esc(b.yCol.slice(0, 10))}</text>`;
        }
        return { inner, leg: [], skipLegend: true };
      }

      if (us && us.features) {
        const isChoro = item.kind === 'choropleth' || item.id.includes('state-hexgrid');
        us.features.forEach((f, idx) => {
          const st = stateByName.get(normKey(f.properties && f.properties.name));
          const val = st ? st.val : vDom[0];
          const t = (val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          const dStr = path(f);
          if (!dStr) return;
          if (item.id.includes('non-contiguous')) {
            const cen = path.centroid(f);
            const sc = 0.45 + 0.65 * Math.sqrt(Math.max(0, t));
            const tf = Number.isFinite(cen[0]) ? `translate(${cen[0].toFixed(1)},${cen[1].toFixed(1)}) scale(${sc.toFixed(2)}) translate(${(-cen[0]).toFixed(1)},${(-cen[1]).toFixed(1)})` : '';
            inner += `<path class="d3-mark" d="${dStr}" transform="${tf}" fill="${seqColor(t)}" stroke="#222222" stroke-width="0.6" data-tip="${esc(f.properties.name)} | ${b.yCol}: ${fmtNum(val)}"/>`;
          } else {
            const fill = isChoro ? seqColor(t) : '#EEF2F6';
            const op = item.id.includes('value-by-alpha') ? (0.25 + 0.75 * t).toFixed(2) : '1';
            inner += `<path class="d3-mark usa-state-path" data-state-idx="${idx}" d="${dStr}" fill="${fill}" fill-opacity="${op}" stroke="${isChoro ? '#FFFFFF' : '#64748B'}" stroke-width="${isFull ? 0.8 : 0.45}" data-tip="${esc(f.properties.name)} | ${b.yCol}: ${fmtNum(val)}"/>`;
          }
        });
      }

      if (item.kind === 'cartogram' && !item.id.includes('non-contiguous') && us && us.features) {
        // Dorling Cartogram with d3.forceSimulation
        const nodes = [];
        us.features.forEach(f => {
          const cen = path.centroid(f);
          if (!cen || !Number.isFinite(cen[0])) return;
          const st = stateByName.get(normKey(f.properties && f.properties.name));
          const val = st ? st.val : vDom[0];
          const t = (val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          nodes.push({
            x: cen[0], y: cen[1], ox: cen[0], oy: cen[1],
            r: (isFull ? 6 : 3.2) + Math.sqrt(Math.max(0, t)) * (isFull ? 17 : 7.5),
            col: seqColor(t),
            abbr: st ? st.abbr : '',
            name: f.properties.name,
            val
          });
        });
        const sim = d3.forceSimulation(nodes)
          .force('x', d3.forceX(d => d.ox).strength(0.25))
          .force('y', d3.forceY(d => d.oy).strength(0.25))
          .force('collide', d3.forceCollide(d => d.r + 1))
          .stop();
        for (let i = 0; i < 65; i++) sim.tick();
        nodes.forEach(nd => {
          inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${nd.r.toFixed(1)}" fill="${nd.col}" stroke="#111111" stroke-width="0.6" data-tip="${esc(nd.name)} | ${b.yCol}: ${fmtNum(nd.val)}"/>`;
          if (isFull && nd.r > 10 && nd.abbr) {
            inner += `<text x="${nd.x.toFixed(1)}" y="${(nd.y + 3).toFixed(1)}" text-anchor="middle" fill="${contrastText(nd.col)}" font-size="8" font-weight="700">${nd.abbr}</text>`;
          }
        });
      } else if (item.kind === 'spike-map' && us && us.features) {
        us.features.forEach(f => {
          const cen = path.centroid(f);
          if (!cen || !Number.isFinite(cen[0])) return;
          const st = stateByName.get(normKey(f.properties && f.properties.name));
          const val = st ? st.val : vDom[0];
          const t = (val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
          const sh = 7 + t * (isFull ? 58 : 24);
          inner += `<polygon class="d3-mark" points="${(cen[0] - 3.5).toFixed(1)},${cen[1].toFixed(1)} ${cen[0].toFixed(1)},${(cen[1] - sh).toFixed(1)} ${(cen[0] + 3.5).toFixed(1)},${cen[1].toFixed(1)}" fill="${th.accent}" fill-opacity="0.72" stroke="${th.accent}" stroke-width="0.8" data-tip="${esc(f.properties.name)} | ${b.yCol}: ${fmtNum(val)}"/>`;
        });
      } else if (b.sampleKey === 'walmarts_growth') {
        const wDom = niceExtent(pts.map(p => p.val), 0);
        pts.forEach(p => {
          const xy = projection([p.lon, p.lat]);
          if (!xy) return;
          const t = (p.val - wDom[0]) / Math.max(1e-6, wDom[1] - wDom[0]);
          const r = (isFull ? 3 : 1.8) + Math.sqrt(Math.max(0, t)) * (isFull ? 7.5 : 3.5);
          inner += `<circle class="d3-mark" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${seqColor(t)}" fill-opacity="0.82" stroke="#111111" stroke-width="0.5" data-tip="${esc(p.label)} (${p.xVal}) | Mağaza: ${fmtNum(p.val)}"/>`;
        });
      }
      if (isFull) inner += renderVerticalColorbar(w - pad.r + 14, pad.t + 16, ph - 32, seqColor, vDom[0], vDom[1], b.yCol, defsArr);
      return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
    }

    // 4. Düzlemsel Dünya Haritası (Natural Earth / Equirectangular)
    const world = getWorldFeatures();
    const mapPad = isFull ? { t: pad.t + 10, r: pad.r + 8, b: pad.b + 6, l: pad.l + 8 } : { t: 8, r: 8, b: 8, l: 8 };
    const projection = item.id.includes('projection-comparison')
      ? d3.geoEquirectangular().fitExtent([[mapPad.l, mapPad.t], [w - mapPad.r, h - mapPad.b]], { type: 'Sphere' })
      : d3.geoNaturalEarth1().fitExtent([[mapPad.l, mapPad.t], [w - mapPad.r, h - mapPad.b]], { type: 'Sphere' });
    const path = d3.geoPath(projection);
    const clipId = `wmap_clip_${++uidSeq}`;
    const defsArr = [`<clipPath id="${clipId}"><rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}"/></clipPath>`];

    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    inner += `<g clip-path="url(#${clipId})">`;
    inner += `<path d="${path({ type: 'Sphere' })}" fill="#F0F6FA" stroke="#64748B" stroke-width="0.9"/>`;
    inner += `<path d="${path(d3.geoGraticule10())}" fill="none" stroke="#CBD5E1" stroke-width="0.55"/>`;

    const valByCountry = new Map();
    pts.forEach(p => {
      valByCountry.set(worldKey(p.label), p);
      if (p.abbr) valByCountry.set(worldKey(p.abbr), p);
    });
    const drawPts = pts.length ? pts : b.worldCities.map(c => ({ label: c.name, lon: c.lon, lat: c.lat, val: c.val }));
    const vDom = niceExtent(drawPts.map(d => d.val), 0);

    if (world && world.features) {
      world.features.forEach(f => {
        const dStr = path(f);
        if (!dStr) return;
        const nm = f.properties && f.properties.name ? f.properties.name : '';
        const hit = valByCountry.get(normKey(nm));
        const fill = (hit && b.sampleKey === 'world_nations')
          ? seqColor((hit.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]))
          : '#DCE4EC';
        inner += `<path class="d3-mark" d="${dStr}" fill="${fill}" stroke="#64748B" stroke-width="0.5" data-tip="${esc(hit ? hit.label : nm)}${hit ? ' | ' + b.yCol + ': ' + fmtNum(hit.val) : ''}"/>`;
      });
    }

    if (item.id.includes('solar-terminator')) {
      const night = d3.geoCircle().center([115, -20]).radius(90)();
      inner += `<path d="${path(night)}" fill="#0F172A" fill-opacity="0.28"/>`;
    }

    if (item.id.includes('tissot')) {
      for (let lon = -150; lon <= 150; lon += 30) {
        for (let lat = -60; lat <= 60; lat += 30) {
          const c = d3.geoCircle().center([lon, lat]).radius(7)();
          inner += `<path d="${path(c)}" fill="none" stroke="${th.accent}" stroke-opacity="0.65" stroke-width="0.9"/>`;
        }
      }
    }

    if (item.id.includes('voronoi-airmap') && pts.length) {
      const xyPts = pts.map(p => projection([p.lon, p.lat])).filter(Boolean);
      const del = d3.Delaunay.from(xyPts);
      const vor = del.voronoi([mapPad.l, mapPad.t, w - mapPad.r, h - mapPad.b]);
      xyPts.forEach((_, idx) => {
        const cell = vor.renderCell(idx);
        if (cell) inner += `<path class="d3-mark" d="${cell}" fill="${th.primary}" fill-opacity="0.08" stroke="${th.primary}" stroke-opacity="0.45" stroke-width="0.7" data-tip="${esc(pts[idx].label)}"/>`;
      });
    }

    if (item.id.includes('contours-geo') && pts.length && d3.contourDensity) {
      const xyPts = pts.map(p => projection([p.lon, p.lat])).filter(Boolean);
      const contours = d3.contourDensity().x(d => d[0]).y(d => d[1]).size([w, h]).bandwidth(22).thresholds(8)(xyPts);
      contours.forEach((ct, ci) => {
        inner += `<path d="${d3.geoPath()(ct)}" fill="${th.accent}" fill-opacity="${(0.1 + ci * 0.06).toFixed(2)}" stroke="${th.accent}" stroke-width="0.7"/>`;
      });
    }

    if (routes.length) {
      routes.forEach(rt => {
        const dArc = path({ type: 'LineString', coordinates: [[rt.lon1, rt.lat1], [rt.lon2, rt.lat2]] });
        if (dArc) inner += `<path class="d3-mark" d="${dArc}" fill="none" stroke="${th.primary}" stroke-opacity="0.6" stroke-width="${isFull ? 1.4 : 0.9}" data-tip="${rt.from} → ${rt.to} (${fmtNum(rt.val)}M)"/>`;
      });
    }

    drawPts.forEach((p, idx) => {
      const xy = projection([p.lon, p.lat]);
      if (!xy) return;
      const t = (p.val - vDom[0]) / Math.max(1e-6, vDom[1] - vDom[0]);
      const col = b.sampleKey === 'usgs_earthquakes' ? d3.interpolateOrRd(0.25 + 0.75 * t) : th.orange;
      const r = (isFull ? 3 : 1.8) + Math.sqrt(Math.max(0, t)) * (isFull ? 8.5 : 3.8);
      inner += `<circle class="d3-mark" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.82" stroke="#111111" stroke-width="0.6" data-tip="${esc(p.label)} | ${b.yCol}: ${fmtNum(p.val)}"/>`;
      if (isFull && idx < 10 && r > 5.5) {
        inner += `<text x="${(xy[0] + r + 3).toFixed(1)}" y="${(xy[1] + 3).toFixed(1)}" fill="${th.ink}" font-size="8.5" font-weight="600" font-family="${th.fontSans}">${esc(String(p.abbr || p.label).slice(0, 12))}</text>`;
      }
    });

    inner += `</g>`;
    if (isFull) inner += renderVerticalColorbar(w - pad.r + 14, pad.t + 16, ph - 32, seqColor, vDom[0], vDom[1], b.yCol, defsArr);
    return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
  }

  // ============================================================================
  // 2. SERPİLME, BALONCUK, HEXBIN, KONTUR, VORONOI, SPLOM (D3 v7)
  // ============================================================================

  function renderScatter(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pts = b.points;
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const szDom = niceExtent(pts.map(p => p.size), 0);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const grpList = [...new Set(pts.map(p => p.g))].slice(0, 8);
    const isHR = item.id.includes('hertzsprung');
    const isTempScatter = item.id.includes('global-temperature');
    const yDrawDom = isHR ? [yDom[1], yDom[0]] : yDom;
    let inner = drawAxes(pad, w, h, isFull, xDom, yDrawDom, b.xCol, b.yCol, { vGrid: true });

    const xScale = d3.scaleLinear().domain(xDom).range([pad.l, w - pad.r]);
    const yScale = d3.scaleLinear().domain(yDrawDom).range([pad.t + ph, pad.t]);
    if (isTempScatter) {
      const y0 = yScale(0);
      if (y0 >= pad.t && y0 <= pad.t + ph) {
        inner += `<line x1="${pad.l}" y1="${y0.toFixed(1)}" x2="${w - pad.r}" y2="${y0.toFixed(1)}" stroke="${th.ink}" stroke-width="1" stroke-dasharray="4,3"/>`;
      }
    }
    const useShapes = item.id.includes('with-shapes');
    const maxPts = isFull ? pts.length : Math.min(pts.length, 150);
    const step = Math.max(1, Math.floor(pts.length / maxPts));

    for (let i = 0; i < pts.length; i += step) {
      const p = pts[i];
      const cx = xScale(p.x), cy = yScale(p.y);
      const gi = Math.max(0, grpList.indexOf(p.g));
      let col = grpList.length <= 1 ? th.primary : th.palette[gi % th.palette.length];
      if (isHR && d3.interpolateRdYlBu) {
        const bvT = Math.max(0, Math.min(1, (p.x - xDom[0]) / Math.max(1e-6, xDom[1] - xDom[0])));
        col = d3.interpolateRdYlBu(1 - bvT);
      } else if (isTempScatter && d3.interpolateRdBu) {
        const aT = Math.max(0, Math.min(1, (p.y + 0.6) / 2.0));
        col = d3.interpolateRdBu(1 - aT);
      }
      let r = isFull ? 4 : 2.5;
      if (item.kind === 'bubble') {
        const st = (p.size - szDom[0]) / Math.max(1e-6, szDom[1] - szDom[0]);
        r = (isFull ? 4.5 : 2.2) + Math.sqrt(Math.max(0, st)) * (isFull ? 16 : 7);
      }
      const tip = `${b.gCol}: ${p.g} | ${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}`;
      if (useShapes && gi % 3 === 1) {
        inner += `<rect class="d3-mark" x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="0" fill="${col}" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="0.6" data-tip="${esc(tip)}"/>`;
      } else if (useShapes && gi % 3 === 2) {
        inner += `<polygon class="d3-mark" points="${cx.toFixed(1)},${(cy - r * 1.15).toFixed(1)} ${(cx + r * 1.1).toFixed(1)},${(cy + r).toFixed(1)} ${(cx - r * 1.1).toFixed(1)},${(cy + r).toFixed(1)}" fill="${col}" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="0.6" data-tip="${esc(tip)}"/>`;
      } else {
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="${item.kind === 'bubble' ? 0.62 : 0.8}" stroke="#FFFFFF" stroke-width="0.65" data-tip="${esc(tip)}"/>`;
      }
    }

    if ((item.id.includes('trendline') || item.id.includes('annotated')) && pts.length > 3) {
      const mx = d3.mean(pts, p => p.x);
      const my = d3.mean(pts, p => p.y);
      let num = 0, denX = 0, denY = 0;
      pts.forEach(p => { num += (p.x - mx) * (p.y - my); denX += (p.x - mx) ** 2; denY += (p.y - my) ** 2; });
      const sl = denX > 1e-9 ? num / denX : 0;
      const ic = my - sl * mx;
      const r2 = (denX > 1e-9 && denY > 1e-9) ? (num * num) / (denX * denY) : 0;
      const se = Math.sqrt(Math.max(0, (denY - sl * num) / Math.max(1, pts.length - 2)));
      const xs = d3.range(30).map(i => xDom[0] + (i / 29) * (xDom[1] - xDom[0]));
      const ciBand = xs.map(xv => {
        const yh = sl * xv + ic;
        const margin = 1.96 * se * Math.sqrt(1 / pts.length + ((xv - mx) ** 2) / Math.max(1e-9, denX));
        return { x: xScale(xv), y0: yScale(Math.max(yDom[0], yh - margin)), y1: yScale(Math.min(yDom[1], yh + margin)) };
      });
      const areaD = d3.area().x(d => d.x).y0(d => d.y0).y1(d => d.y1)(ciBand);
      inner += `<path d="${areaD}" fill="${th.accent}" fill-opacity="0.16"/>`;
      inner += `<line x1="${xScale(xDom[0]).toFixed(1)}" y1="${yScale(sl * xDom[0] + ic).toFixed(1)}" x2="${xScale(xDom[1]).toFixed(1)}" y2="${yScale(sl * xDom[1] + ic).toFixed(1)}" stroke="${th.accent}" stroke-width="2"/>`;
      if (isFull) inner += `<text x="${pad.l + 12}" y="${pad.t + 18}" fill="${th.accent}" font-size="10.5" font-weight="700" font-family="${th.fontMono}">R² = ${r2.toFixed(3)}</text>`;
    }
    const leg = grpList.length > 1 ? grpList.map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) : [];
    return { inner, leg };
  }

  function renderHexOrContour(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pts = b.points;
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol, { vGrid: true });
    const xScale = d3.scaleLinear().domain(xDom).range([pad.l, w - pad.r]);
    const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);

    if (item.kind === 'contour' && d3.contourDensity) {
      const contours = d3.contourDensity()
        .x(p => xScale(p.x))
        .y(p => yScale(p.y))
        .size([w, h])
        .bandwidth(isFull ? 24 : 14)
        .thresholds(9)(pts);
      const geoPath = d3.geoPath();
      const maxV = d3.max(contours, c => c.value) || 1;
      contours.forEach(ct => {
        const col = seqColor(ct.value / maxV);
        inner += `<path d="${geoPath(ct)}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1"/>`;
      });
      pts.slice(0, isFull ? 220 : 80).forEach(p => {
        inner += `<circle class="d3-mark" cx="${xScale(p.x).toFixed(1)}" cy="${yScale(p.y).toFixed(1)}" r="${isFull ? 2.2 : 1.4}" fill="${th.ink}" fill-opacity="0.55" data-tip="${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}"/>`;
      });
      return { inner, leg: [] };
    }

    // Hexbin
    const cols = isFull ? 20 : 12, rows = isFull ? 11 : 7;
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
    pts.forEach(p => {
      const gx = Math.min(cols - 1, Math.max(0, Math.floor(((p.x - xDom[0]) / Math.max(1e-9, xDom[1] - xDom[0])) * cols)));
      const gy = Math.min(rows - 1, Math.max(0, Math.floor((1 - (p.y - yDom[0]) / Math.max(1e-9, yDom[1] - yDom[0])) * rows)));
      grid[gy][gx]++;
    });
    const maxC = Math.max(1, ...grid.flat());
    const rx = pw / cols, ry = ph / rows;
    const maxRad = Math.min(rx, ry) * 0.56;
    const isAreaHex = item.id.includes('area');
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cnt = grid[r][c];
        if (!cnt) continue;
        const cx = pad.l + (c + 0.5 + (r % 2 ? 0.25 : -0.15)) * rx;
        const cy = pad.t + (r + 0.5) * ry;
        const rad = isAreaHex ? maxRad * (0.35 + 0.65 * Math.sqrt(cnt / maxC)) : maxRad;
        const col = seqColor(cnt / maxC);
        const hexPts = Array.from({ length: 6 }, (_, k) => {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        inner += `<polygon class="d3-mark" points="${hexPts}" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="Hücre (${c + 1},${r + 1}) | n = ${cnt}"/>`;
      }
    }
    return { inner, leg: [] };
  }

  function renderVoronoiOrDelaunay(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pts = b.points.slice(0, isFull ? 65 : 30);
    const xDom = niceExtent(pts.map(p => p.x), 0.05);
    const yDom = niceExtent(pts.map(p => p.y), 0.06);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const xScale = d3.scaleLinear().domain(xDom).range([pad.l, w - pad.r]);
    const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
    const coords = pts.map(p => [xScale(p.x), yScale(p.y)]);
    let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, b.yCol);

    if (d3.Delaunay && coords.length >= 3) {
      const del = d3.Delaunay.from(coords);
      if (item.kind === 'voronoi') {
        const vor = del.voronoi([pad.l, pad.t, w - pad.r, h - pad.b]);
        inner += `<path d="${vor.render()}" fill="none" stroke="${th.primary}" stroke-opacity="0.55" stroke-width="0.9"/>`;
      } else {
        inner += `<path d="${del.render()}" fill="none" stroke="${th.primary}" stroke-opacity="0.55" stroke-width="0.9"/>`;
      }
    }
    const grpList = [...new Set(pts.map(p => p.g))];
    pts.forEach((p, i) => {
      const col = th.palette[Math.max(0, grpList.indexOf(p.g)) % th.palette.length];
      inner += `<circle class="d3-mark" cx="${coords[i][0].toFixed(1)}" cy="${coords[i][1].toFixed(1)}" r="${isFull ? 3.5 : 2.1}" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${b.xCol}: ${fmtNum(p.x)} | ${b.yCol}: ${fmtNum(p.y)}"/>`;
    });
    return { inner, leg: grpList.slice(0, 5).map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
  }

  function renderSPLOM(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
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
        inner += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="0" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="0.75"/>`;
        if (r === c) {
          inner += `<text x="${(x0 + 6).toFixed(1)}" y="${(y0 + 14).toFixed(1)}" fill="${th.ink}" font-size="${isFull ? 10 : 7.5}" font-weight="700" font-family="${th.fontSans}">${esc(cols[c].slice(0, 14))}</text>`;
          const valid = colVals[c].filter(Number.isFinite);
          const bins = d3.bin().domain(colExt[c]).thresholds(8)(valid);
          const mx = d3.max(bins, bn => bn.length) || 1;
          bins.forEach((bn, bi) => {
            const bh = (bn.length / mx) * (ch - 24);
            const bw = (cw - 10) / bins.length;
            inner += `<rect x="${(x0 + 5 + bi * bw).toFixed(1)}" y="${(y0 + ch - 4 - bh).toFixed(1)}" width="${Math.max(1, bw - 0.8).toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${th.primary}" fill-opacity="0.78"/>`;
          });
        } else {
          const step = Math.max(1, Math.floor(rows.length / (isFull ? 95 : 38)));
          for (let i = 0; i < rows.length; i += step) {
            const xv = colVals[c][i], yv = colVals[r][i];
            if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
            const px = x0 + 4 + ((xv - colExt[c][0]) / Math.max(1e-9, colExt[c][1] - colExt[c][0])) * (cw - 8);
            const py = y0 + 4 + (1 - (yv - colExt[r][0]) / Math.max(1e-9, colExt[r][1] - colExt[r][0])) * (ch - 8);
            const gi = Math.max(0, grpList.indexOf(String(rows[i][b.gCol] ?? 'Tümü')));
            inner += `<circle class="d3-mark" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isFull ? 2.2 : 1.4}" fill="${th.palette[gi % th.palette.length]}" fill-opacity="0.78" data-tip="${cols[c]}: ${fmtNum(xv)} | ${cols[r]}: ${fmtNum(yv)}"/>`;
          }
        }
      }
    }
    return { inner, leg: grpList.map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
  }

  // ============================================================================
  // 3. DAĞILIM & İSTATİSTİKSEL GRAFİKLER (Histogram, KDE, Q-Q, Boxplot, Violin)
  // ============================================================================

  function renderDistribution(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const allVals = b.points.map(p => p.x).filter(Number.isFinite);
    const xDom = niceExtent(allVals, 0.04);

    if (item.kind === 'qq') {
      const sorted = allVals.slice().sort((a, c) => a - c);
      const adapter = getAdapter();
      const qDom = [-3, 3];
      const yDom = niceExtent(sorted, 0.05);
      let inner = drawAxes(pad, w, h, isFull, qDom, yDom, 'Kuramsal Normal Z-Skoru', b.xCol, { vGrid: true });
      const xScale = d3.scaleLinear().domain(qDom).range([pad.l, w - pad.r]);
      const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
      const meanV = d3.mean(sorted) || 0;
      const sdV = d3.deviation(sorted) || 1;
      inner += `<line x1="${xScale(-3).toFixed(1)}" y1="${yScale(Math.max(yDom[0], meanV - 3 * sdV)).toFixed(1)}" x2="${xScale(3).toFixed(1)}" y2="${yScale(Math.min(yDom[1], meanV + 3 * sdV)).toFixed(1)}" stroke="${th.accent}" stroke-width="1.8"/>`;
      const step = Math.max(1, Math.floor(sorted.length / (isFull ? 160 : 65)));
      for (let i = 0; i < sorted.length; i += step) {
        const z = adapter.normInv((i + 0.5) / sorted.length);
        inner += `<circle class="d3-mark" cx="${xScale(z).toFixed(1)}" cy="${yScale(sorted[i]).toFixed(1)}" r="${isFull ? 3.2 : 2}" fill="${th.primary}" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="0.5" data-tip="Z: ${z.toFixed(2)} | ${b.xCol}: ${fmtNum(sorted[i])}"/>`;
      }
      return { inner, leg: [{ label: b.xCol, color: th.primary }, { label: 'Normal Doğrusu', color: th.accent }] };
    }

    if (item.kind === 'histogram' || item.kind === 'kde') {
      const bins = d3.bin().domain(xDom).thresholds(isFull ? 20 : 12)(allVals);
      const maxC = d3.max(bins, bn => bn.length) || 1;
      const yDom = niceExtent([0, maxC], 0.08, true);
      let inner = drawAxes(pad, w, h, isFull, xDom, yDom, b.xCol, item.kind === 'kde' ? 'Yoğunluk' : 'Frekans (n)');
      const xScale = d3.scaleLinear().domain(xDom).range([pad.l, w - pad.r]);
      const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);

      if (item.kind === 'histogram') {
        bins.forEach(bn => {
          const x = xScale(bn.x0), bw = Math.max(1, xScale(bn.x1) - x - 0.6);
          const y = yScale(bn.length), bh = Math.max(0, yScale(0) - y);
          inner += `<rect class="d3-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${th.primary}" fill-opacity="0.78" stroke="#FFFFFF" stroke-width="0.6" data-tip="${fmtNum(bn.x0)}–${fmtNum(bn.x1)} | n = ${bn.length}"/>`;
        });
        const meanV = d3.mean(allVals) || 0;
        inner += `<line x1="${xScale(meanV).toFixed(1)}" y1="${pad.t}" x2="${xScale(meanV).toFixed(1)}" y2="${pad.t + ph}" stroke="${th.accent}" stroke-width="1.6" stroke-dasharray="4,3"/>`;
      }
      const groups = b.groups.slice(0, item.kind === 'kde' ? 4 : 1);
      groups.forEach((grp, gi) => {
        const maxK = d3.max(grp.kde, p => p.y) || 1;
        const lineGen = d3.line().x(p => xScale(p.x)).y(p => pad.t + ph * (1 - (p.y / maxK) * 0.9)).curve(d3.curveCatmullRom);
        const col = item.kind === 'kde' ? th.palette[gi % th.palette.length] : th.orange;
        if (item.kind === 'kde') {
          const areaGen = d3.area().x(p => xScale(p.x)).y0(pad.t + ph).y1(p => pad.t + ph * (1 - (p.y / maxK) * 0.9)).curve(d3.curveCatmullRom);
          inner += `<path d="${areaGen(grp.kde)}" fill="${col}" fill-opacity="0.22"/>`;
        }
        inner += `<path d="${lineGen(grp.kde)}" fill="none" stroke="${col}" stroke-width="${isFull ? 2 : 1.5}"/>`;
      });
      return { inner, leg: item.kind === 'kde' ? groups.map((g, i) => ({ label: g.name, color: th.palette[i % th.palette.length] })) : [] };
    }

    if (item.kind === 'ridgeline') {
      const grps = b.groups.slice(0, 6);
      const localPad = isFull ? { ...pad, l: Math.max(pad.l, 96) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const xScale = d3.scaleLinear().domain(xDom).range([localPad.l, localPad.l + lpw]);
      let inner = drawAxes(localPad, w, h, isFull, xDom, null, b.xCol, null);
      const rowH = ph / Math.max(1, grps.length);
      grps.forEach((grp, gi) => {
        const baseY = localPad.t + (gi + 0.92) * rowH;
        const maxK = d3.max(grp.kde, p => p.y) || 1;
        const col = th.palette[gi % th.palette.length];
        const areaGen = d3.area().x(p => xScale(p.x)).y0(baseY).y1(p => baseY - (p.y / maxK) * (rowH * 1.25)).curve(d3.curveCatmullRom);
        const lineGen = d3.line().x(p => xScale(p.x)).y(p => baseY - (p.y / maxK) * (rowH * 1.25)).curve(d3.curveCatmullRom);
        inner += `<path class="d3-mark" d="${areaGen(grp.kde)}" fill="${col}" fill-opacity="0.45" data-tip="${grp.name} | Medyan: ${fmtNum(grp.q.med)} | n=${grp.values.length}"/>`;
        inner += `<path d="${lineGen(grp.kde)}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
        if (isFull) inner += `<text x="${localPad.l - 8}" y="${(baseY - 3).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="10" font-weight="600" font-family="${th.fontSans}">${esc(grp.name.slice(0, 14))}</text>`;
      });
      return { inner, leg: [] };
    }

    // Boxplot, Violin, Beeswarm (d3.forceSimulation for beeswarm)
    const grps = b.groups.slice(0, 7);
    let inner = drawAxes(pad, w, h, isFull, null, xDom, b.gCol, b.xCol);
    const yScale = d3.scaleLinear().domain(xDom).range([pad.t + ph, pad.t]);
    const bandW = pw / Math.max(1, grps.length);

    grps.forEach((grp, gi) => {
      const cx = pad.l + (gi + 0.5) * bandW;
      const col = grps.length <= 1 ? th.primary : th.palette[gi % th.palette.length];
      const q = grp.q;

      if (item.kind === 'violin') {
        const maxK = d3.max(grp.kde, p => p.y) || 1;
        const halfW = Math.min(bandW * 0.38, 40);
        const areaGen = d3.area().y(p => yScale(p.x)).x0(p => cx - (p.y / maxK) * halfW).x1(p => cx + (p.y / maxK) * halfW).curve(d3.curveCatmullRom);
        inner += `<path class="d3-mark" d="${areaGen(grp.kde)}" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="1.3" data-tip="${grp.name} | Medyan: ${fmtNum(q.med)} | n=${grp.values.length}"/>`;
      }
      if (item.kind === 'beeswarm') {
        const bNodes = grp.values.slice(0, isFull ? 65 : 26).map(v => ({ x: cx, y: yScale(v), fy: yScale(v), v }));
        const sim = d3.forceSimulation(bNodes).force('x', d3.forceX(cx).strength(0.2)).force('collide', d3.forceCollide(isFull ? 3.8 : 2.3)).stop();
        for (let i = 0; i < 40; i++) sim.tick();
        bNodes.forEach(nd => {
          inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${isFull ? 3.1 : 1.9}" fill="${col}" fill-opacity="0.84" stroke="#FFFFFF" stroke-width="0.5" data-tip="${grp.name} | ${b.xCol}: ${fmtNum(nd.v)}"/>`;
        });
      } else {
        const bw = Math.min(bandW * 0.44, item.kind === 'violin' ? 10 : 38);
        const capW = bw * 0.48;
        inner += `<line x1="${cx.toFixed(1)}" y1="${yScale(q.max).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yScale(q.min).toFixed(1)}" stroke="${th.ink}" stroke-width="1.2"/>`;
        inner += `<line x1="${(cx - capW / 2).toFixed(1)}" y1="${yScale(q.max).toFixed(1)}" x2="${(cx + capW / 2).toFixed(1)}" y2="${yScale(q.max).toFixed(1)}" stroke="${th.ink}" stroke-width="1.2"/>`;
        inner += `<line x1="${(cx - capW / 2).toFixed(1)}" y1="${yScale(q.min).toFixed(1)}" x2="${(cx + capW / 2).toFixed(1)}" y2="${yScale(q.min).toFixed(1)}" stroke="${th.ink}" stroke-width="1.2"/>`;
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${yScale(q.q3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, yScale(q.q1) - yScale(q.q3)).toFixed(1)}" rx="0" fill="${col}" fill-opacity="${item.kind === 'violin' ? 0.85 : 0.65}" stroke="${th.ink}" stroke-width="1.1" data-tip="${grp.name} | Q1:${fmtNum(q.q1)} Med:${fmtNum(q.med)} Q3:${fmtNum(q.q3)} (n=${grp.values.length})"/>`;
        inner += `<line x1="${(cx - bw / 2).toFixed(1)}" y1="${yScale(q.med).toFixed(1)}" x2="${(cx + bw / 2).toFixed(1)}" y2="${yScale(q.med).toFixed(1)}" stroke="${th.ink}" stroke-width="2.2"/>`;
        q.outliers.slice(0, 8).forEach(ov => {
          inner += `<circle cx="${cx.toFixed(1)}" cy="${yScale(ov).toFixed(1)}" r="2.5" fill="none" stroke="${th.ink}" stroke-width="1.1"/>`;
        });
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.muted}" font-size="${isFull ? 10 : 7.6}" font-family="${th.fontSans}">${esc(grp.name.slice(0, 12))}</text>`;
    });
    return { inner, leg: [] };
  }

  // ============================================================================
  // 4. ÇUBUKLAR (Bar, BarH, Diverging, Stacked, Grouped, Waterfall, Marimekko)
  // ============================================================================

  function renderBars(w, h, pad, isFull, item, b) {
    const th = T();
    const bars = b.bars.slice(0, isFull ? 12 : 8);
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;

    if (item.id.includes('waterfall')) {
      const steps = bars.slice(0, isFull ? 8 : 6).map(r => ({
        label: r.label,
        val: (r.value - (bars.reduce((s, x) => s + x.value, 0) / Math.max(1, bars.length)))
      }));
      let run = 0;
      const wf = steps.map(s => {
        const y0 = run;
        run += s.val;
        return { label: s.label, y0, y1: run, val: s.val };
      });
      wf.push({ label: 'Net', y0: 0, y1: run, val: run, isTotal: true });
      const yDom = niceExtent([0, ...wf.flatMap(d => [d.y0, d.y1])], 0.12);
      let inner = drawAxes(pad, w, h, isFull, null, yDom, b.gCol, b.yCol);
      const yScale = getD3().scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
      const colW = pw / wf.length;
      wf.forEach((d, i) => {
        const cx = pad.l + (i + 0.5) * colW;
        const bw = Math.min(54, Math.max(6, colW * 0.68));
        const top = yScale(Math.max(d.y0, d.y1)), bot = yScale(Math.min(d.y0, d.y1));
        const col = d.isTotal ? th.ink : (d.val >= 0 ? th.primary : th.accent);
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, bot - top).toFixed(1)}" rx="0" fill="${col}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="0.5" data-tip="${d.label}: ${d.val >= 0 ? '+' : ''}${fmtNum(d.val)}"/>`;
        if (i < wf.length - 1) {
          const cyLine = yScale(d.y1);
          inner += `<line x1="${(cx + bw / 2).toFixed(1)}" y1="${cyLine.toFixed(1)}" x2="${(cx + colW - bw / 2).toFixed(1)}" y2="${cyLine.toFixed(1)}" stroke="${th.muted}" stroke-width="0.8" stroke-dasharray="3,2"/>`;
        }
        inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.muted}" font-size="${isFull ? 9.2 : 7.4}" font-family="${th.fontSans}">${esc(d.label.slice(0, 9))}</text>`;
      });
      return { inner, leg: [{ label: 'Artış', color: th.primary }, { label: 'Azalış', color: th.accent }] };
    }

    if (item.kind === 'diverging-bar') {
      const meanAll = bars.reduce((s, r) => s + r.value, 0) / Math.max(1, bars.length);
      const isWaterfall = item.id.includes('waterfall');
      const devs = bars.map(r => ({ label: r.label, val: r.value - meanAll }));
      if (!isWaterfall) devs.sort((a, c) => c.val - a.val);
      const maxAbs = Math.max(1e-6, ...devs.map(d => Math.abs(d.val))) * 1.15;
      const zeroX = pad.l + pw / 2;
      let inner = drawAxes(pad, w, h, isFull, [-maxAbs, maxAbs], null, `${b.yCol} (Ortalamadan Sapma)`, null, { vGrid: true });
      inner += `<line x1="${zeroX.toFixed(1)}" y1="${pad.t}" x2="${zeroX.toFixed(1)}" y2="${h - pad.b}" stroke="${th.ink}" stroke-width="1"/>`;
      const rowH = ph / Math.max(1, devs.length);
      devs.forEach((d, i) => {
        const y = pad.t + i * rowH + rowH * 0.16;
        const bh = Math.max(4, rowH * 0.68);
        const bw = (Math.abs(d.val) / maxAbs) * (pw * 0.48);
        const x = d.val >= 0 ? zeroX : zeroX - bw;
        const col = d.val >= 0 ? th.primary : th.accent;
        inner += `<rect class="d3-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${col}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="0.5" data-tip="${d.label} | Sapma: ${d.val >= 0 ? '+' : ''}${fmtNum(d.val)}"/>`;
        if (isFull) inner += `<text x="${(d.val >= 0 ? zeroX - 6 : zeroX + 6).toFixed(1)}" y="${(y + bh * 0.72).toFixed(1)}" text-anchor="${d.val >= 0 ? 'end' : 'start'}" fill="${th.ink}" font-size="9.5" font-family="${th.fontSans}">${esc(d.label.slice(0, 14))}</text>`;
      });
      return { inner, leg: [{ label: 'Ortalama Üstü', color: th.primary }, { label: 'Ortalama Altı', color: th.accent }] };
    }

    if (item.kind === 'barh' || item.kind === 'dot-plot') {
      // Cleveland 2-nokta kıyaslama (xCol vs yCol)
      if (item.id.includes('cleveland') && b.xCol !== b.yCol && b.numericCols.includes(b.xCol) && b.numericCols.includes(b.yCol)) {
        const samples = globalThis.IAYB.samples;
        const rows = (samples[b.sampleKey]?.rows || []).slice(0, isFull ? 14 : 8);
        const localPad = isFull ? { ...pad, l: Math.max(pad.l, 128) } : pad;
        const lpw = w - localPad.l - localPad.r;
        const pairs = rows.map(r => ({
          label: String(r[b.gCol] || r[b.headers[0]] || ''),
          v1: Number(String(r[b.xCol] ?? '').replace(',', '.')) || 0,
          v2: Number(String(r[b.yCol] ?? '').replace(',', '.')) || 0
        }));
        const xDom = niceExtent(pairs.flatMap(p => [p.v1, p.v2]), 0.08, true);
        let inner = drawAxes(localPad, w, h, isFull, xDom, null, `${b.xCol} / ${b.yCol}`, null, { vGrid: true });
        const xScale = getD3().scaleLinear().domain(xDom).range([localPad.l, localPad.l + lpw]);
        const rowH = ph / Math.max(1, pairs.length);
        pairs.forEach((p, i) => {
          const cy = localPad.t + (i + 0.5) * rowH;
          inner += `<line x1="${xScale(p.v1).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${xScale(p.v2).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${th.muted}" stroke-width="1.3"/>`;
          inner += `<circle class="d3-mark" cx="${xScale(p.v1).toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 4.2 : 2.5}" fill="${th.primary}" stroke="#FFFFFF" stroke-width="0.6" data-tip="${esc(p.label)} | ${b.xCol}: ${fmtNum(p.v1)}"/>`;
          inner += `<circle class="d3-mark" cx="${xScale(p.v2).toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 4.2 : 2.5}" fill="${th.accent}" stroke="#FFFFFF" stroke-width="0.6" data-tip="${esc(p.label)} | ${b.yCol}: ${fmtNum(p.v2)}"/>`;
          if (isFull) inner += `<text x="${localPad.l - 7}" y="${(cy + 3.2).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="9.5" font-family="${th.fontSans}">${esc(p.label.slice(0, 18))}</text>`;
        });
        return { inner, leg: [{ label: b.xCol, color: th.primary }, { label: b.yCol, color: th.accent }] };
      }

      // Yatay Yığılmış / Gruplu Çubuklar
      if ((item.id.includes('stacked-horizontal') || item.id.includes('grouped-horizontal')) && bars.some(r => r.subs && r.subs.length > 1)) {
        const subKeys = [...new Set(bars.flatMap(r => r.subs.map(s => s.key)))].slice(0, 5);
        const localPad = isFull ? { ...pad, l: Math.max(pad.l, 114) } : pad;
        const lpw = w - localPad.l - localPad.r;
        const maxVal = item.id.includes('stacked-horizontal')
          ? Math.max(1, ...bars.map(r => r.count))
          : Math.max(1, ...bars.flatMap(r => r.subs.map(s => s.count)));
        const xDom = niceExtent([0, maxVal], 0.08, true);
        let inner = drawAxes(localPad, w, h, isFull, xDom, null, 'Gözlem Sayısı (n)', null, { vGrid: true });
        const rowH = ph / Math.max(1, bars.length);
        bars.forEach((r, i) => {
          const y0 = localPad.t + i * rowH;
          let xCur = localPad.l;
          r.subs.forEach(s => {
            const si = Math.max(0, subKeys.indexOf(s.key));
            const col = th.palette[si % th.palette.length];
            const bw = (s.count / Math.max(1e-9, xDom[1])) * lpw;
            if (item.id.includes('stacked-horizontal')) {
              const bh = Math.max(3, rowH * 0.66);
              inner += `<rect class="d3-mark" x="${xCur.toFixed(1)}" y="${(y0 + (rowH - bh) / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${col}" stroke="#FFFFFF" stroke-width="0.5" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
              xCur += bw;
            } else {
              const sbh = Math.max(2, (rowH * 0.76) / Math.max(1, subKeys.length));
              inner += `<rect class="d3-mark" x="${localPad.l}" y="${(y0 + rowH * 0.12 + si * sbh).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, sbh - 1).toFixed(1)}" rx="0" fill="${col}" stroke="#FFFFFF" stroke-width="0.5" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
            }
          });
          if (isFull) inner += `<text x="${localPad.l - 7}" y="${(y0 + rowH / 2 + 3.2).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="9.5" font-family="${th.fontSans}">${esc(r.label.slice(0, 16))}</text>`;
        });
        return { inner, leg: subKeys.map((sk, i) => ({ label: sk, color: th.palette[i % th.palette.length] })) };
      }

      const sorted = bars.slice().sort((a, c) => c.value - a.value);
      const localPad = isFull ? { ...pad, l: Math.max(pad.l, 114), r: Math.max(pad.r, 48) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const xDom = niceExtent([0, ...sorted.map(r => r.value)], 0.08, true);
      let inner = drawAxes(localPad, w, h, isFull, xDom, null, b.yCol, null, { vGrid: true });
      const rowH = ph / Math.max(1, sorted.length);
      sorted.forEach((r, i) => {
        const cy = localPad.t + (i + 0.5) * rowH;
        const bw = (r.value / Math.max(1e-9, xDom[1])) * lpw;
        if (item.kind === 'dot-plot') {
          inner += `<line x1="${localPad.l}" y1="${cy.toFixed(1)}" x2="${(localPad.l + bw).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${th.muted}" stroke-width="1"/>`;
          inner += `<circle class="d3-mark" cx="${(localPad.l + bw).toFixed(1)}" cy="${cy.toFixed(1)}" r="${isFull ? 4.5 : 2.8}" fill="${th.primary}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        } else {
          const bh = Math.max(4, rowH * 0.68);
          inner += `<rect class="d3-mark" x="${localPad.l}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${th.primary}" fill-opacity="0.88" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
        }
        if (isFull) {
          inner += `<text x="${localPad.l - 7}" y="${(cy + 3.5).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="9.8" font-family="${th.fontSans}">${esc(r.label.slice(0, 16))}</text>`;
          inner += `<text x="${(localPad.l + bw + (item.kind === 'dot-plot' ? 8 : 5)).toFixed(1)}" y="${(cy + 3.2).toFixed(1)}" text-anchor="start" fill="${th.muted}" font-size="9" font-family="${th.fontMono}">${fmtNum(r.value)}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    if (item.kind === 'grouped-bar' || item.kind === 'stacked-bar' || item.kind === 'marimekko') {
      const subKeys = [...new Set(bars.flatMap(r => r.subs.map(s => s.key)))].slice(0, 5);
      const isNorm = item.id.includes('normalized') || item.kind === 'marimekko';
      const maxTot = Math.max(1, ...bars.map(r => r.count));
      const yDom = isNorm ? [0, 100] : niceExtent([0, maxTot], 0.08, true);
      let inner = drawAxes(pad, w, h, isFull, null, yDom, b.gCol, isNorm ? 'Oran (%)' : 'Gözlem Sayısı (n)');
      const totAll = Math.max(1, bars.reduce((s, r) => s + r.count, 0));
      let xCur = pad.l;
      bars.forEach(r => {
        const bw = item.kind === 'marimekko' ? (r.count / totAll) * pw : pw / Math.max(1, bars.length);
        let yBase = pad.t + ph;
        r.subs.forEach(s => {
          const si = Math.max(0, subKeys.indexOf(s.key));
          const col = th.palette[si % th.palette.length];
          if (item.kind === 'grouped-bar') {
            const sbw = Math.max(2, (bw * 0.76) / Math.max(1, subKeys.length));
            const bh = (s.count / Math.max(1e-9, yDom[1])) * ph;
            const bx = xCur + bw * 0.12 + si * sbw;
            inner += `<rect class="d3-mark" x="${bx.toFixed(1)}" y="${(pad.t + ph - bh).toFixed(1)}" width="${Math.max(1.5, sbw - 1).toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${col}" fill-opacity="0.9" stroke="#FFFFFF" stroke-width="0.5" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          } else {
            const bh = isNorm ? (s.count / Math.max(1, r.count)) * ph : (s.count / Math.max(1e-9, yDom[1])) * ph;
            yBase -= bh;
            inner += `<rect class="d3-mark" x="${(xCur + 2).toFixed(1)}" y="${yBase.toFixed(1)}" width="${Math.max(2, bw - 4).toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${r.label} · ${s.key}: ${s.count}"/>`;
          }
        });
        inner += `<text x="${(xCur + bw / 2).toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.muted}" font-size="${isFull ? 9.8 : 7.6}" font-family="${th.fontSans}">${esc(r.label.slice(0, 10))}</text>`;
        xCur += bw;
      });
      return { inner, leg: subKeys.map((sk, i) => ({ label: sk, color: th.palette[i % th.palette.length] })) };
    }

    // Dikey Çubuk & Lolipop (rx="0" keskin bilimsel çıktı)
    const yDom = niceExtent([0, ...bars.map(r => r.value)], 0.1, true);
    let inner = drawAxes(pad, w, h, isFull, null, yDom, b.gCol, b.yCol);
    const colW = pw / Math.max(1, bars.length);
    bars.forEach((r, i) => {
      const cx = pad.l + (i + 0.5) * colW;
      const bh = (r.value / Math.max(1e-9, yDom[1])) * ph;
      const y = pad.t + ph - bh;
      if (item.kind === 'lollipop') {
        inner += `<line x1="${cx.toFixed(1)}" y1="${(pad.t + ph).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${th.ink}" stroke-width="1.4"/>`;
        inner += `<circle class="d3-mark" cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="${isFull ? 5 : 3.2}" fill="${th.primary}" stroke="#FFFFFF" stroke-width="0.8" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      } else {
        const bw = Math.min(56, Math.max(6, colW * 0.7));
        inner += `<rect class="d3-mark" x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="0" fill="${th.primary}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="0.5" data-tip="${r.label}: ${fmtNum(r.value)} (n=${r.count})"/>`;
      }
      if (isFull && colW >= 42) {
        inner += `<text x="${cx.toFixed(1)}" y="${(y - (item.kind === 'lollipop' ? 9 : 5)).toFixed(1)}" text-anchor="middle" fill="${th.muted}" font-size="9" font-family="${th.fontMono}">${fmtNum(r.value)}</text>`;
      }
      inner += `<text x="${cx.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.muted}" font-size="${isFull ? 9.8 : 7.6}" font-family="${th.fontSans}">${esc(r.label.slice(0, 10))}</text>`;
    });
    return { inner, leg: [] };
  }

  // ============================================================================
  // 5. ÇİZGİLER & ALANLAR (Candlestick, Multi-line, Streamgraph, Slope, Band)
  // ============================================================================

  function renderLinesAndAreas(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const sd = b.seriesData;
    const pts = sd.pts;

    if (item.kind === 'candlestick') {
      const ohlc = sd.ohlc.slice(0, 32);
      const yDom = niceExtent(ohlc.flatMap(d => [d.high, d.low]), 0.06);
      let inner = drawAxes(pad, w, h, isFull, [1, ohlc.length], yDom, 'Dönem', sd.colName);
      const cw = pw / Math.max(1, ohlc.length);
      const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
      ohlc.forEach((d, i) => {
        const cx = pad.l + (i + 0.5) * cw;
        const up = d.close >= d.open;
        const col = up ? th.green : th.accent;
        const yTop = yScale(Math.max(d.open, d.close));
        const yBot = yScale(Math.min(d.open, d.close));
        inner += `<line x1="${cx.toFixed(1)}" y1="${yScale(d.high).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yScale(d.low).toFixed(1)}" stroke="${col}" stroke-width="1.2"/>`;
        inner += `<rect class="d3-mark" x="${(cx - cw * 0.28).toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(2.5, cw * 0.56).toFixed(1)}" height="${Math.max(2, yBot - yTop).toFixed(1)}" rx="0" fill="${col}" data-tip="${d.xLabel} | Açılış:${fmtNum(d.open)} Kapanış:${fmtNum(d.close)}"/>`;
      });
      return { inner, leg: [{ label: 'Artış', color: th.green }, { label: 'Düşüş', color: th.accent }] };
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
          return arr.length ? d3.mean(arr) : br.value;
        });
        return { name: br.label, vals, color: th.palette[bi % th.palette.length] };
      });
      const localPad = isFull ? { ...pad, r: Math.max(pad.r, 96) } : pad;
      const lpw = w - localPad.l - localPad.r;
      const yDom = niceExtent(series.flatMap(s => s.vals), 0.08);
      let inner = drawAxes(localPad, w, h, isFull, null, yDom, null, 'Değer / Oran');
      const xFn = ci => localPad.l + (ci / Math.max(1, cols.length - 1)) * lpw;
      const yScale = d3.scaleLinear().domain(yDom).range([localPad.t + ph, localPad.t]);
      cols.forEach((c, ci) => {
        inner += `<line x1="${xFn(ci).toFixed(1)}" y1="${localPad.t}" x2="${xFn(ci).toFixed(1)}" y2="${h - localPad.b}" stroke="${th.spineColor}" stroke-width="0.7" stroke-dasharray="3,2"/>`;
        inner += `<text x="${xFn(ci).toFixed(1)}" y="${h - localPad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.ink}" font-size="${isFull ? 10 : 7.8}" font-weight="600" font-family="${th.fontSans}">${esc(c)}</text>`;
      });
      series.forEach(s => {
        const linePts = s.vals.map((v, ci) => ({ x: xFn(ci), y: yScale(v) }));
        const dLine = d3.line().x(p => p.x).y(p => p.y).curve(item.kind === 'bump' ? d3.curveBumpX : d3.curveLinear)(linePts);
        inner += `<path d="${dLine}" fill="none" stroke="${s.color}" stroke-width="${isFull ? 2 : 1.5}"/>`;
        linePts.forEach((pt, ci) => {
          inner += `<circle class="d3-mark" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isFull ? 3.8 : 2.3}" fill="${s.color}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${s.name} | ${cols[ci]}: ${fmtNum(s.vals[ci])}"/>`;
        });
        if (isFull && linePts.length) {
          const last = linePts[linePts.length - 1];
          inner += `<text x="${(last.x + 8).toFixed(1)}" y="${(last.y + 3.5).toFixed(1)}" fill="${s.color}" font-size="9.5" font-weight="600" font-family="${th.fontSans}">${esc(s.name.slice(0, 12))}</text>`;
        }
      });
      return { inner, leg: [], skipLegend: true };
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
        const xScale = d3.scaleLinear().domain([0, Math.max(1, vals.length - 1)]).range([localPad.l, localPad.l + lpw]);
        const yScale = d3.scaleLinear().domain(yDom).range([y0 + ch, y0]);
        const col = th.palette[ci % th.palette.length];
        inner += `<rect x="${localPad.l}" y="${y0}" width="${lpw}" height="${ch}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="0.6"/>`;
        inner += `<path d="${d3.line().x((_, i) => xScale(i)).y(v => yScale(v))(vals)}" fill="none" stroke="${col}" stroke-width="1.5"/>`;
        if (isFull) {
          inner += `<text x="${localPad.l - 8}" y="${(y0 + ch / 2 + 3).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="10" font-weight="600" font-family="${th.fontSans}">${cname}</text>`;
          inner += `<text x="${w - localPad.r + 6}" y="${(yScale(vals[vals.length - 1]) + 3).toFixed(1)}" fill="${col}" font-size="9.5" font-family="${th.fontMono}">${fmtNum(vals[vals.length - 1])}</text>`;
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
      let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
      cols.forEach((c, ci) => {
        const x = pad.l + (ci / Math.max(1, cols.length - 1)) * pw;
        inner += `<line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${h - pad.b}" stroke="${th.ink}" stroke-width="0.9"/>`;
        inner += `<text x="${x.toFixed(1)}" y="${h - pad.b + (isFull ? 16 : 12)}" text-anchor="middle" fill="${th.ink}" font-size="${isFull ? 9.8 : 7.6}" font-weight="600" font-family="${th.fontSans}">${esc(c.slice(0, 11))}</text>`;
      });
      const step = Math.max(1, Math.floor(rows.length / (isFull ? 80 : 32)));
      for (let i = 0; i < rows.length; i += step) {
        const r = rows[i];
        const lPts = cols.map((c, ci) => {
          const v = Number(String(r[c] ?? '').replace(',', '.'));
          const t = Number.isFinite(v) ? (v - exts[ci][0]) / Math.max(1e-9, exts[ci][1] - exts[ci][0]) : 0.5;
          return [pad.l + (ci / Math.max(1, cols.length - 1)) * pw, pad.t + ph * (1 - t)];
        });
        const gi = Math.max(0, grpList.indexOf(String(r[b.gCol] ?? 'Tümü')));
        inner += `<path class="d3-mark" d="${d3.line()(lPts)}" fill="none" stroke="${th.palette[gi % th.palette.length]}" stroke-opacity="0.48" stroke-width="${isFull ? 1.3 : 0.9}" data-tip="${b.gCol}: ${r[b.gCol]}"/>`;
      }
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
    }

    // Çoklu Zaman Serisi (d3.stack Wiggle/Expand & Multi-Line)
    if (sd.multiSeries && sd.multiSeries.length >= 2 && (item.kind === 'multi-line' || item.kind === 'stacked-area' || item.kind === 'streamgraph' || item.kind === 'horizon' || item.kind === 'band')) {
      const series = sd.multiSeries;
      const nSteps = Math.max(2, series[0].pts.length);
      const xScale = d3.scaleLinear().domain([0, nSteps - 1]).range([pad.l, w - pad.r]);

      if (item.kind === 'stacked-area' || item.kind === 'streamgraph') {
        const isNorm = item.id.includes('normalized');
        const isStream = item.kind === 'streamgraph';
        const keys = series.map(s => s.name);
        const table = Array.from({ length: nSteps }, (_, i) => {
          const row = { i };
          series.forEach(s => { row[s.name] = Math.max(0, s.pts[i]?.y || 0); });
          return row;
        });
        const stack = d3.stack().keys(keys);
        if (isStream) stack.offset(d3.stackOffsetWiggle).order(d3.stackOrderInsideOut);
        else if (isNorm) stack.offset(d3.stackOffsetExpand);
        const layers = stack(table);
        const yMin = d3.min(layers, l => d3.min(l, d => d[0])) ?? 0;
        const yMax = d3.max(layers, l => d3.max(l, d => d[1])) ?? 1;
        const yDom = [yMin, yMax];
        let inner = drawAxes(pad, w, h, isFull, [1, nSteps], yDom, sd.timeCol || 'Dönem', isNorm ? 'Oran' : sd.colName);
        const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
        const areaGen = d3.area().x(d => xScale(d.data.i)).y0(d => yScale(d[0])).y1(d => yScale(d[1])).curve(d3.curveBasis);
        layers.forEach((layer, li) => {
          const col = th.palette[li % th.palette.length];
          inner += `<path class="d3-mark" d="${areaGen(layer)}" fill="${col}" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="0.5" data-tip="${esc(layer.key)}"/>`;
        });
        return { inner, leg: keys.map((k, i) => ({ label: k, color: th.palette[i % th.palette.length] })) };
      }

      if (item.kind === 'horizon') {
        const localPad = isFull ? { ...pad, l: 112 } : pad;
        const lpw = w - localPad.l - localPad.r;
        const lxScale = d3.scaleLinear().domain([0, nSteps - 1]).range([localPad.l, localPad.l + lpw]);
        const rowH = ph / series.length;
        let inner = '';
        series.forEach((sr, si) => {
          const vals = sr.pts.map(p => p.y);
          const yDom = niceExtent(vals, 0.05, true);
          const y0 = localPad.t + si * rowH + 4, ch = rowH - 10;
          const yScale = d3.scaleLinear().domain(yDom).range([y0 + ch, y0]);
          const col = th.palette[si % th.palette.length];
          inner += `<rect x="${localPad.l}" y="${y0}" width="${lpw}" height="${ch}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="0.5"/>`;
          inner += `<path class="d3-mark" d="${d3.area().x((_, i) => lxScale(i)).y0(y0 + ch).y1(v => yScale(v))(vals)}" fill="${col}" fill-opacity="0.32" data-tip="${sr.name}"/>`;
          inner += `<path d="${d3.line().x((_, i) => lxScale(i)).y(v => yScale(v))(vals)}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
          if (isFull) inner += `<text x="${localPad.l - 8}" y="${(y0 + ch * 0.65).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="9.5" font-weight="600" font-family="${th.fontSans}">${esc(sr.name.slice(0, 15))}</text>`;
        });
        return { inner, leg: [] };
      }

      // Difference chart (2 seri arası pozitif/negatif alan)
      if (item.id.includes('difference') && series.length >= 2) {
        const s1 = series[0], s2 = series[1];
        const yDom = niceExtent([...s1.pts.map(p => p.y), ...s2.pts.map(p => p.y)], 0.08);
        let inner = drawAxes(pad, w, h, isFull, [1, nSteps], yDom, sd.timeCol || 'Dönem', sd.colName);
        const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
        const cidPos = `diffpos_${++uidSeq}`, cidNeg = `diffneg_${++uidSeq}`;
        const areaTop = d3.area().x((_, i) => xScale(i)).y0(0).y1(i => yScale(s1.pts[i].y))(d3.range(nSteps));
        const areaBot = d3.area().x((_, i) => xScale(i)).y0(h).y1(i => yScale(s1.pts[i].y))(d3.range(nSteps));
        const diffAreaPos = d3.area().x((_, i) => xScale(i)).y0(i => yScale(s2.pts[i].y)).y1(i => yScale(s1.pts[i].y))(d3.range(nSteps));
        const extraDefs = `<clipPath id="${cidPos}"><path d="${areaTop}"/></clipPath><clipPath id="${cidNeg}"><path d="${areaBot}"/></clipPath>`;
        inner += `<path d="${diffAreaPos}" clip-path="url(#${cidPos})" fill="${th.green}" fill-opacity="0.32"/>`;
        inner += `<path d="${diffAreaPos}" clip-path="url(#${cidNeg})" fill="${th.accent}" fill-opacity="0.32"/>`;
        inner += `<path d="${d3.line().x((_, i) => xScale(i)).y(p => yScale(p.y))(s1.pts)}" fill="none" stroke="${th.primary}" stroke-width="1.8"/>`;
        inner += `<path d="${d3.line().x((_, i) => xScale(i)).y(p => yScale(p.y))(s2.pts)}" fill="none" stroke="${th.muted}" stroke-width="1.4" stroke-dasharray="4,2"/>`;
        return { inner, leg: [{ label: s1.name, color: th.primary }, { label: s2.name, color: th.muted }], extraDefs };
      }

      const yDom = niceExtent(series.flatMap(sr => sr.pts.map(p => p.y)), 0.08);
      let inner = drawAxes(pad, w, h, isFull, [1, nSteps], yDom, sd.timeCol || 'Dönem', sd.colName);
      const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);
      series.forEach((sr, si) => {
        const col = th.palette[si % th.palette.length];
        const lineGen = d3.line().x((_, i) => xScale(i)).y(p => yScale(p.y));
        inner += `<path d="${lineGen(sr.pts)}" fill="none" stroke="${col}" stroke-width="${isFull ? 1.9 : 1.3}"/>`;
        const step = Math.max(1, Math.floor(nSteps / (isFull ? 10 : 5)));
        for (let i = 0; i < nSteps; i += step) {
          inner += `<circle class="d3-mark" cx="${xScale(i).toFixed(1)}" cy="${yScale(sr.pts[i].y).toFixed(1)}" r="${isFull ? 2.8 : 1.7}" fill="${col}" data-tip="${sr.name} | ${sr.pts[i].xLabel}: ${fmtNum(sr.pts[i].y)}"/>`;
        }
      });
      return { inner, leg: series.map((sr, i) => ({ label: sr.name, color: th.palette[i % th.palette.length] })) };
    }

    // Focus + Context çift panelli GridSpec düzeni
    if (item.id.includes('focus-context') && isFull) {
      const ctxH = 56, gap = 28, mainPh = ph - ctxH - gap;
      const yDom = niceExtent(pts.map(p => p.y), 0.06);
      const mainPad = { ...pad, b: pad.b + ctxH + gap };
      let inner = drawAxes(mainPad, w, h, isFull, [1, pts.length], yDom, null, sd.colName);
      const xScale = d3.scaleLinear().domain([0, Math.max(1, pts.length - 1)]).range([pad.l, w - pad.r]);
      const yMain = d3.scaleLinear().domain(yDom).range([pad.t + mainPh, pad.t]);
      inner += `<path d="${d3.area().x((_, i) => xScale(i)).y0(pad.t + mainPh).y1(p => yMain(p.y))(pts)}" fill="${th.primary}" fill-opacity="0.24"/>`;
      inner += `<path d="${d3.line().x((_, i) => xScale(i)).y(p => yMain(p.y))(pts)}" fill="none" stroke="${th.primary}" stroke-width="1.8"/>`;
      const cy0 = pad.t + mainPh + gap;
      const yCtx = d3.scaleLinear().domain(yDom).range([cy0 + ctxH, cy0]);
      inner += `<rect x="${pad.l}" y="${cy0}" width="${pw}" height="${ctxH}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="0.8"/>`;
      inner += `<path d="${d3.area().x((_, i) => xScale(i)).y0(cy0 + ctxH).y1(p => yCtx(p.y))(pts)}" fill="${th.muted}" fill-opacity="0.25"/>`;
      inner += `<rect x="${(pad.l + pw * 0.22).toFixed(1)}" y="${cy0}" width="${(pw * 0.56).toFixed(1)}" height="${ctxH}" fill="${th.primary}" fill-opacity="0.14" stroke="${th.primary}" stroke-width="1"/>`;
      return { inner, leg: [{ label: sd.colName, color: th.primary }] };
    }

    // Tekil Çizgi, Alan, Bollinger, Eşik & Eksik Veri
    const yDom = niceExtent(pts.flatMap(p => [p.y, p.upper ?? p.y, p.lower ?? p.y]), 0.06);
    let inner = drawAxes(pad, w, h, isFull, [1, pts.length], yDom, 'Gözlem Sırası / Dönem', sd.colName);
    const xScale = d3.scaleLinear().domain([0, Math.max(1, pts.length - 1)]).range([pad.l, w - pad.r]);
    const yScale = d3.scaleLinear().domain(yDom).range([pad.t + ph, pad.t]);

    if (item.id.includes('threshold') || item.id.includes('gradient') || item.id.includes('variable-color')) {
      const y0 = yScale(0);
      if (y0 >= pad.t && y0 <= pad.t + ph) {
        inner += `<line x1="${pad.l}" y1="${y0.toFixed(1)}" x2="${w - pad.r}" y2="${y0.toFixed(1)}" stroke="${th.ink}" stroke-width="0.9" stroke-dasharray="4,3"/>`;
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const col = (pts[i].y + pts[i + 1].y) / 2 >= 0 ? th.accent : th.primary;
        inner += `<line x1="${xScale(i).toFixed(1)}" y1="${yScale(pts[i].y).toFixed(1)}" x2="${xScale(i + 1).toFixed(1)}" y2="${yScale(pts[i + 1].y).toFixed(1)}" stroke="${col}" stroke-width="${isFull ? 2 : 1.5}"/>`;
      }
      return { inner, leg: [{ label: 'Eşik Üstü (≥0)', color: th.accent }, { label: 'Eşik Altı (<0)', color: th.primary }] };
    }

    if (item.kind === 'bollinger' || item.kind === 'band') {
      const bandArea = d3.area().x((_, i) => xScale(i)).y0(p => yScale(p.lower ?? p.y)).y1(p => yScale(p.upper ?? p.y))(pts);
      inner += `<path d="${bandArea}" fill="${th.primary}" fill-opacity="0.18"/>`;
      inner += `<path d="${d3.line().x((_, i) => xScale(i)).y(p => yScale(p.ma ?? p.y))(pts)}" fill="none" stroke="${th.orange}" stroke-width="1.5" stroke-dasharray="4,2"/>`;
    }

    if (item.kind === 'area') {
      const areaD = d3.area().x((_, i) => xScale(i)).y0(pad.t + ph).y1(p => yScale(p.y))(pts);
      inner += `<path d="${areaD}" fill="${th.primary}" fill-opacity="0.26"/>`;
    }

    const isMissing = item.id.includes('missing');
    const lineGen = d3.line().defined((_, i) => !isMissing || (i % 11 < 8)).x((_, i) => xScale(i)).y(p => yScale(p.y));
    inner += `<path class="d3-anim-path" d="${lineGen(pts)}" fill="none" stroke="${th.primary}" stroke-width="${isFull ? 1.9 : 1.4}"/>`;
    const step = Math.max(1, Math.floor(pts.length / (isFull ? 36 : 14)));
    for (let i = 0; i < pts.length; i += step) {
      inner += `<circle class="d3-mark" cx="${xScale(i).toFixed(1)}" cy="${yScale(pts[i].y).toFixed(1)}" r="${isFull ? 3 : 1.8}" fill="${th.primary}" data-tip="${pts[i].xLabel} | ${sd.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    return { inner, leg: [{ label: sd.colName, color: th.primary }] };
  }

  // ============================================================================
  // 6. HİYERARŞİLER (d3.treemap, d3.pack, d3.partition, d3.tree, d3.cluster)
  // ============================================================================

  function renderHierarchy(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const root = d3.hierarchy(b.tree).sum(d => d.children ? 0 : (d.value || 1)).sort((a, c) => c.value - a.value);
    const topNames = (b.tree.children || []).map(k => k.name);
    const colorOf = nd => {
      let cur = nd;
      while (cur.depth > 1 && cur.parent) cur = cur.parent;
      const idx = Math.max(0, topNames.indexOf(cur.data.name));
      return th.palette[idx % th.palette.length];
    };
    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;

    if (item.kind === 'sunburst') {
      const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
      const R = Math.min(pw, ph) * 0.47;
      d3.partition().size([2 * Math.PI, R])(root);
      const arc = d3.arc().startAngle(d => d.x0).endAngle(d => d.x1).innerRadius(d => d.y0).outerRadius(d => Math.max(d.y0 + 1, d.y1 - 1));
      root.descendants().filter(d => d.depth > 0).forEach(d => {
        const col = colorOf(d);
        inner += `<path class="d3-mark" transform="translate(${cx},${cy})" d="${arc(d)}" fill="${col}" fill-opacity="${(1 - d.depth * 0.16).toFixed(2)}" stroke="#FFFFFF" stroke-width="0.9" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
      });
      inner += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${th.ink}" font-size="${isFull ? 13 : 9}" font-weight="700" font-family="${th.fontMono}">${fmtNum(root.value)}</text>`;
      return { inner, leg: topNames.slice(0, 6).map((n, i) => ({ label: n, color: th.palette[i % th.palette.length] })) };
    }

    if (item.kind === 'circle-pack') {
      const sz = Math.min(pw, ph) - 12;
      const ox = pad.l + (pw - sz) / 2, oy = pad.t + (ph - sz) / 2;
      d3.pack().size([sz, sz]).padding(3)(root);
      root.descendants().filter(d => d.depth > 0).forEach(d => {
        const col = colorOf(d);
        inner += `<circle class="d3-mark" cx="${(ox + d.x).toFixed(1)}" cy="${(oy + d.y).toFixed(1)}" r="${d.r.toFixed(1)}" fill="${col}" fill-opacity="${d.children ? 0.16 : 0.72}" stroke="${col}" stroke-width="${d.children ? 1.2 : 0.6}" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
        if (isFull && !d.children && d.r > 18) {
          inner += `<text x="${(ox + d.x).toFixed(1)}" y="${(oy + d.y + 3).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="8.5" font-weight="600">${esc(d.data.name.slice(0, 10))}</text>`;
        }
      });
      return { inner, leg: topNames.slice(0, 6).map((n, i) => ({ label: n, color: th.palette[i % th.palette.length] })) };
    }

    if (item.kind === 'icicle') {
      d3.partition().size([pw, ph]).padding(1)(root);
      root.descendants().filter(d => d.depth > 0).forEach(d => {
        const col = colorOf(d);
        inner += `<rect class="d3-mark" x="${(pad.l + d.x0).toFixed(1)}" y="${(pad.t + d.y0).toFixed(1)}" width="${Math.max(1, d.x1 - d.x0).toFixed(1)}" height="${Math.max(1, d.y1 - d.y0).toFixed(1)}" rx="0" fill="${col}" fill-opacity="${(0.95 - d.depth * 0.14).toFixed(2)}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
      });
      return { inner, leg: topNames.slice(0, 6).map((n, i) => ({ label: n, color: th.palette[i % th.palette.length] })) };
    }

    if (item.kind === 'dendrogram' || item.kind === 'radial-tree' || item.kind === 'indented-tree') {
      if (item.kind === 'indented-tree') {
        let rowY = pad.t + 10;
        const nodes = root.descendants().slice(0, isFull ? 18 : 10);
        const stepY = Math.min(24, (ph - 16) / Math.max(1, nodes.length));
        nodes.forEach(d => {
          const col = d.depth === 0 ? th.ink : colorOf(d);
          const bw = (d.value / Math.max(1, root.value)) * (pw * 0.4);
          inner += `<text x="${(pad.l + 8 + d.depth * 14).toFixed(1)}" y="${(rowY + 10).toFixed(1)}" fill="${th.ink}" font-size="${isFull ? 9.5 : 7.5}" font-weight="${d.depth <= 1 ? '700' : '400'}" font-family="${th.fontSans}">${d.children ? '▾ ' : '• '}${esc(d.data.name.slice(0, 18))}</text>`;
          inner += `<rect class="d3-mark" x="${(pad.l + pw * 0.54).toFixed(1)}" y="${(rowY + 2).toFixed(1)}" width="${Math.max(3, bw).toFixed(1)}" height="${Math.max(5, stepY * 0.55).toFixed(1)}" rx="0" fill="${col}" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
          rowY += stepY;
        });
        return { inner, leg: [] };
      }
      if (item.kind === 'radial-tree') {
        const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
        const R = Math.min(pw, ph) * 0.42;
        d3.cluster().size([2 * Math.PI, R])(root);
        const rPt = d => [cx + d.y * Math.cos(d.x - Math.PI / 2), cy + d.y * Math.sin(d.x - Math.PI / 2)];
        root.links().forEach(lk => {
          const p1 = rPt(lk.source), p2 = rPt(lk.target);
          inner += `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="${colorOf(lk.target)}" stroke-opacity="0.6" stroke-width="1"/>`;
        });
        root.descendants().forEach(d => {
          const p = rPt(d);
          inner += `<circle class="d3-mark" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${d.children ? 3.5 : 2.5}" fill="${d.depth === 0 ? th.ink : colorOf(d)}" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
        });
        return { inner, leg: topNames.slice(0, 6).map((n, i) => ({ label: n, color: th.palette[i % th.palette.length] })) };
      }
      const layout = item.id.includes('cluster') ? d3.cluster() : d3.tree();
      layout.size([ph - 16, pw - (isFull ? 160 : 60)])(root);
      const ox = pad.l + 14, oy = pad.t + 8;
      root.links().forEach(lk => {
        const dPath = d3.linkHorizontal().x(d => ox + d.y).y(d => oy + d.x)(lk);
        inner += `<path d="${dPath}" fill="none" stroke="${colorOf(lk.target)}" stroke-opacity="0.6" stroke-width="1.1"/>`;
      });
      root.descendants().forEach(d => {
        inner += `<circle class="d3-mark" cx="${(ox + d.y).toFixed(1)}" cy="${(oy + d.x).toFixed(1)}" r="${d.children ? 3.8 : 2.8}" fill="${d.depth === 0 ? th.ink : colorOf(d)}" data-tip="${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
        if (isFull && !d.children) {
          inner += `<text x="${(ox + d.y + 6).toFixed(1)}" y="${(oy + d.x + 3).toFixed(1)}" fill="${th.ink}" font-size="8.5" font-family="${th.fontSans}">${esc(d.data.name.slice(0, 18))}</text>`;
        }
      });
      return { inner, leg: [] };
    }

    // Squarified Treemap (d3.treemap)
    d3.treemap().size([pw - 6, ph - 6]).padding(2).paddingTop(isFull ? 16 : 4)(root);
    root.leaves().forEach(d => {
      const col = colorOf(d);
      const lw = Math.max(1, d.x1 - d.x0), lh = Math.max(1, d.y1 - d.y0);
      inner += `<rect class="d3-mark" x="${(pad.l + 3 + d.x0).toFixed(1)}" y="${(pad.t + 3 + d.y0).toFixed(1)}" width="${lw.toFixed(1)}" height="${lh.toFixed(1)}" rx="0" fill="${col}" fill-opacity="0.86" stroke="#FFFFFF" stroke-width="0.8" data-tip="${esc(d.parent ? d.parent.data.name + ' → ' : '')}${esc(d.data.name)}: ${fmtNum(d.value)}"/>`;
      if (isFull && lw > 54 && lh > 22) {
        const ink = contrastText(col);
        inner += `<text x="${(pad.l + 7 + d.x0).toFixed(1)}" y="${(pad.t + 16 + d.y0).toFixed(1)}" fill="${ink}" font-size="9" font-weight="600" font-family="${th.fontSans}">${esc(d.data.name.slice(0, 14))}</text>`;
      }
    });
    return { inner, leg: topNames.slice(0, 6).map((n, i) => ({ label: n, color: th.palette[i % th.palette.length] })) };
  }

  // ============================================================================
  // 7. AĞLAR & AKIŞ (d3.sankey, d3.chord, d3.forceSimulation, Arc, Edge-Bundle)
  // ============================================================================

  function renderNetworks(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;

    if (item.kind === 'sankey' && d3.sankey) {
      const sk = b.sankey;
      const graph = d3.sankey()
        .nodeWidth(14)
        .nodePadding(10)
        .extent([[pad.l + 10, pad.t + 10], [w - pad.r - 10, h - pad.b - 10]])({
          nodes: sk.nodes.map(n => ({ ...n })),
          links: sk.links.map(l => ({ ...l }))
        });
      const linkPath = d3.sankeyLinkHorizontal();
      graph.links.forEach(lk => {
        const col = th.palette[lk.source.index % th.palette.length];
        inner += `<path class="d3-mark" d="${linkPath(lk)}" fill="none" stroke="${col}" stroke-opacity="0.35" stroke-width="${Math.max(1.5, lk.width).toFixed(1)}" data-tip="${esc(lk.source.label)} → ${esc(lk.target.label)}: ${fmtNum(lk.value)}"/>`;
      });
      graph.nodes.forEach(nd => {
        const col = th.palette[nd.index % th.palette.length];
        inner += `<rect class="d3-mark" x="${nd.x0.toFixed(1)}" y="${nd.y0.toFixed(1)}" width="${(nd.x1 - nd.x0).toFixed(1)}" height="${Math.max(2, nd.y1 - nd.y0).toFixed(1)}" rx="0" fill="${col}" stroke="#111111" stroke-width="0.6" data-tip="${esc(nd.label)}: ${fmtNum(nd.value)}"/>`;
        if (isFull) {
          const isRight = nd.x0 > pad.l + pw * 0.65;
          inner += `<text x="${(isRight ? nd.x0 - 6 : nd.x1 + 6).toFixed(1)}" y="${((nd.y0 + nd.y1) / 2 + 3.5).toFixed(1)}" text-anchor="${isRight ? 'end' : 'start'}" fill="${th.ink}" font-size="9.5" font-weight="600" font-family="${th.fontSans}">${esc(nd.label)} (${fmtNum(nd.value)})</text>`;
        }
      });
      return { inner, leg: [], skipLegend: true };
    }

    if (b.network && b.network.nodes && b.network.nodes.length) {
      const net = b.network;
      const nodes = net.nodes.map(n => ({ ...n }));
      const links = net.links.map(l => ({ ...l }));
      const grpList = net.groups;
      const cx = pad.l + pw / 2, cy = pad.t + ph / 2;

      if (item.kind === 'arc') {
        const ordered = nodes.slice().sort((a, c) => grpList.indexOf(a.group) - grpList.indexOf(c.group));
        const pos = {};
        ordered.forEach((nd, i) => {
          pos[nd.id] = { ...nd, x: pad.l + 18 + (i / Math.max(1, ordered.length - 1)) * (pw - 36), y: pad.t + ph * 0.78 };
        });
        links.forEach(lk => {
          const s = pos[lk.source], t = pos[lk.target];
          if (!s || !t) return;
          const r = Math.abs(t.x - s.x) / 2;
          const col = th.palette[Math.max(0, grpList.indexOf(s.group)) % th.palette.length];
          inner += `<path class="d3-mark" d="M${s.x.toFixed(1)},${s.y.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${t.x.toFixed(1)},${t.y.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="0.4" stroke-width="${Math.min(3.5, 0.7 + lk.weight * 0.2).toFixed(1)}" data-tip="${s.label} ↔ ${t.label} (${lk.weight})"/>`;
        });
        Object.values(pos).forEach(nd => {
          const col = th.palette[Math.max(0, grpList.indexOf(nd.group)) % th.palette.length];
          inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${isFull ? 4.5 : 2.5}" fill="${col}" stroke="#FFFFFF" stroke-width="0.6" data-tip="${nd.label} (${nd.group})"/>`;
          if (isFull && nd.degree >= 3) inner += `<text x="${nd.x.toFixed(1)}" y="${(nd.y + 14).toFixed(1)}" text-anchor="middle" fill="${th.ink}" font-size="8.5" font-weight="600">${esc(nd.label.slice(0, 9))}</text>`;
        });
        return { inner, leg: grpList.slice(0, 5).map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
      }

      if (item.kind === 'edge-bundling') {
        const R = Math.min(pw, ph) * 0.4;
        const ordered = nodes.slice().sort((a, c) => grpList.indexOf(a.group) - grpList.indexOf(c.group));
        const pos = {};
        ordered.forEach((nd, i) => {
          const ang = (i / ordered.length) * Math.PI * 2 - Math.PI / 2;
          pos[nd.id] = { ...nd, ang, x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang) };
        });
        const lineGen = d3.line().curve(d3.curveBundle.beta(0.85));
        links.forEach(lk => {
          const s = pos[lk.source], t = pos[lk.target];
          if (!s || !t) return;
          const col = th.palette[Math.max(0, grpList.indexOf(s.group)) % th.palette.length];
          inner += `<path class="d3-mark" d="${lineGen([[s.x, s.y], [cx, cy], [t.x, t.y]])}" fill="none" stroke="${col}" stroke-opacity="0.4" stroke-width="1.1" data-tip="${s.label} ↔ ${t.label}"/>`;
        });
        Object.values(pos).forEach(nd => {
          const col = th.palette[Math.max(0, grpList.indexOf(nd.group)) % th.palette.length];
          inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${isFull ? 4 : 2.3}" fill="${col}" data-tip="${nd.label}"/>`;
          if (isFull && nd.degree >= 3) {
            const lx = cx + (R + 12) * Math.cos(nd.ang), ly = cy + (R + 12) * Math.sin(nd.ang);
            inner += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${Math.cos(nd.ang) >= 0 ? 'start' : 'end'}" fill="${th.ink}" font-size="8.5" font-weight="600">${esc(nd.label)}</text>`;
          }
        });
        return { inner, leg: grpList.slice(0, 5).map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
      }

      // Real d3.forceSimulation for force-directed networks
      const sim = d3.forceSimulation(nodes)
        .force('link', d3.forceLink(links).id(d => d.id).distance(isFull ? 46 : 24).strength(0.6))
        .force('charge', d3.forceManyBody().strength(isFull ? -120 : -45))
        .force('center', d3.forceCenter(cx, cy))
        .force('collide', d3.forceCollide(isFull ? 11 : 5))
        .stop();
      for (let i = 0; i < 160; i++) sim.tick();
      nodes.forEach(nd => {
        nd.x = Math.max(pad.l + 18, Math.min(w - pad.r - 18, nd.x));
        nd.y = Math.max(pad.t + 18, Math.min(h - pad.b - 18, nd.y));
      });
      links.forEach(lk => {
        inner += `<line class="d3-mark" x1="${lk.source.x.toFixed(1)}" y1="${lk.source.y.toFixed(1)}" x2="${lk.target.x.toFixed(1)}" y2="${lk.target.y.toFixed(1)}" stroke="#94A3B8" stroke-opacity="0.58" stroke-width="${Math.min(3.5, 0.7 + lk.weight * 0.18).toFixed(1)}" data-tip="${esc(lk.source.label)} ↔ ${esc(lk.target.label)} (${lk.weight})"/>`;
      });
      nodes.forEach(nd => {
        const col = th.palette[Math.max(0, grpList.indexOf(nd.group)) % th.palette.length];
        const r = Math.min(isFull ? 9 : 4.5, (isFull ? 3.5 : 2) + Math.sqrt(nd.degree) * (isFull ? 1.4 : 0.7));
        inner += `<circle class="d3-mark" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" stroke="#FFFFFF" stroke-width="0.9" data-tip="${esc(nd.label)} (${nd.group}) | Bağlantı: ${nd.degree}"/>`;
        if (isFull && nd.degree >= 3) {
          inner += `<text x="${(nd.x + r + 3).toFixed(1)}" y="${(nd.y + 3).toFixed(1)}" fill="${th.ink}" font-size="8.8" font-weight="600" font-family="${th.fontSans}">${esc(nd.label)}</text>`;
        }
      });
      return { inner, leg: grpList.slice(0, 6).map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
    }

    // Real d3.chord() + d3.ribbon() for correlation matrices
    const mat = b.matrix;
    const labels = mat.labels;
    const N = labels.length;
    const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * (isFull ? 0.37 : 0.42);
    const absMat = mat.values.map((row, i) => row.map((v, j) => i === j ? 0 : Math.max(0.02, Math.abs(v))));
    const chords = d3.chord().padAngle(0.05)(absMat);
    const arc = d3.arc().innerRadius(R).outerRadius(R + (isFull ? 10 : 5));
    const ribbon = d3.ribbon().radius(R);

    inner += `<g transform="translate(${cx},${cy})">`;
    chords.groups.forEach((grp, i) => {
      const col = th.palette[i % th.palette.length];
      inner += `<path class="d3-mark" d="${arc(grp)}" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${esc(labels[i])}"/>`;
      if (isFull) {
        const ang = (grp.startAngle + grp.endAngle) / 2 - Math.PI / 2;
        const lx = (R + 18) * Math.cos(ang), ly = (R + 18) * Math.sin(ang);
        inner += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${Math.cos(ang) >= 0 ? 'start' : 'end'}" fill="${th.ink}" font-size="9.5" font-weight="600" font-family="${th.fontSans}">${esc(labels[i])}</text>`;
      }
    });
    chords.forEach(ch => {
      const rawR = mat.values[ch.source.index][ch.target.index];
      const col = rawR >= 0 ? th.primary : th.accent;
      inner += `<path class="d3-mark" d="${ribbon(ch)}" fill="${col}" fill-opacity="0.45" stroke="${col}" stroke-width="0.4" data-tip="${labels[ch.source.index]} ↔ ${labels[ch.target.index]} | r = ${rawR.toFixed(2)}"/>`;
    });
    inner += `</g>`;
    return { inner, leg: [{ label: 'Pozitif r', color: th.primary }, { label: 'Negatif r', color: th.accent }] };
  }

  // ============================================================================
  // 8. RADYAL, ISI HARİTASI, TAKVİM & PARAMETRİK
  // ============================================================================

  function renderRadial(w, h, pad, isFull, item, b) {
    const d3 = getD3();
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
    const R = Math.min(pw, ph) * 0.42;
    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;

    if (item.kind === 'radar') {
      const cols = (b.cols && b.cols.length >= 3 ? b.cols : [b.xCol, b.yCol, b.sizeCol]).slice(0, 6);
      const samples = globalThis.IAYB.samples;
      const rows = samples[b.sampleKey]?.rows || [];
      const grpList = [...new Set(rows.map(r => String(r[b.gCol] ?? 'Tümü')))].slice(0, 4);
      const exts = cols.map(c => niceExtent(rows.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite), 0));
      [0.25, 0.5, 0.75, 1].forEach(t => {
        inner += `<circle cx="${cx}" cy="${cy}" r="${(R * t).toFixed(1)}" fill="none" stroke="${th.gridColor}" stroke-width="0.9"/>`;
      });
      cols.forEach((c, ci) => {
        const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
        inner += `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(ang)).toFixed(1)}" y2="${(cy + R * Math.sin(ang)).toFixed(1)}" stroke="${th.spineColor}" stroke-width="0.8"/>`;
        if (isFull) inner += `<text x="${(cx + (R + 16) * Math.cos(ang)).toFixed(1)}" y="${(cy + (R + 16) * Math.sin(ang) + 3).toFixed(1)}" text-anchor="middle" fill="${th.ink}" font-size="9.8" font-weight="600">${esc(c)}</text>`;
      });
      grpList.forEach((g, gi) => {
        const sub = rows.filter(r => String(r[b.gCol] ?? '') === g);
        const polyPts = cols.map((c, ci) => {
          const arr = sub.map(r => Number(String(r[c] ?? '').replace(',', '.'))).filter(Number.isFinite);
          const m = arr.length ? d3.mean(arr) : exts[ci][0];
          const t = (m - exts[ci][0]) / Math.max(1e-6, exts[ci][1] - exts[ci][0]);
          const ang = (ci / cols.length) * Math.PI * 2 - Math.PI / 2;
          return `${(cx + R * Math.max(0.12, t) * Math.cos(ang)).toFixed(1)},${(cy + R * Math.max(0.12, t) * Math.sin(ang)).toFixed(1)}`;
        });
        const col = th.palette[gi % th.palette.length];
        inner += `<polygon class="d3-mark" points="${polyPts.join(' ')}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.8" data-tip="${b.gCol}: ${g} (n=${sub.length})"/>`;
      });
      return { inner, leg: grpList.map((g, i) => ({ label: g, color: th.palette[i % th.palette.length] })) };
    }

    const bars = b.bars.slice(0, 7);
    const pieData = d3.pie().value(d => d.count).sort(null)(bars);
    const rIn = item.kind === 'pie' ? 0 : R * 0.54;
    const arc = d3.arc().innerRadius(rIn).outerRadius(R);
    const tot = d3.sum(bars, d => d.count) || 1;
    pieData.forEach((sl, i) => {
      const col = th.palette[i % th.palette.length];
      const pct = (sl.data.count / tot) * 100;
      inner += `<path class="d3-mark" transform="translate(${cx},${cy})" d="${arc(sl)}" fill="${col}" stroke="#FFFFFF" stroke-width="1.4" data-tip="${esc(sl.data.label)}: ${sl.data.count} (%${pct.toFixed(1)})"/>`;
      if (isFull && pct >= 7) {
        const cen = arc.centroid(sl);
        inner += `<text x="${(cx + cen[0]).toFixed(1)}" y="${(cy + cen[1] + 3).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="9.5" font-weight="700" font-family="${th.fontMono}">%${pct.toFixed(0)}</text>`;
      }
    });
    if (item.kind !== 'pie') {
      inner += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${th.ink}" font-size="${isFull ? 16 : 10.5}" font-weight="700" font-family="${th.fontMono}">n=${b.n}</text>`;
    }
    return { inner, leg: bars.map((r, i) => ({ label: `${r.label} (${r.count})`, color: th.palette[i % th.palette.length] })) };
  }

  function renderHeatmap(w, h, pad, isFull, item, b) {
    const th = T();
    const localPad = isFull ? { t: 74, r: pad.r, b: 44, l: 96 } : pad;
    const pw = w - localPad.l - localPad.r, ph = h - localPad.t - localPad.b;
    const mat = b.matrix;
    const N = mat.labels.length;
    const cw = pw / Math.max(1, N), ch = ph / Math.max(1, N);
    const defsArr = [];
    let inner = `<rect x="${localPad.l}" y="${localPad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const val = mat.values[r][c];
        const col = divColor(val);
        const x = localPad.l + c * cw, y = localPad.t + r * ch;
        inner += `<rect class="d3-mark" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="0" fill="${col}" stroke="#FFFFFF" stroke-width="0.7" data-tip="${mat.labels[r]} × ${mat.labels[c]} | r = ${val.toFixed(2)}"/>`;
        if (isFull && cw > 36 && ch > 22) {
          inner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 4).toFixed(1)}" text-anchor="middle" fill="${contrastText(col)}" font-size="10" font-weight="600" font-family="${th.fontMono}">${val.toFixed(2)}</text>`;
        }
      }
      if (isFull) {
        inner += `<text x="${localPad.l - 7}" y="${(localPad.t + (r + 0.5) * ch + 3.5).toFixed(1)}" text-anchor="end" fill="${th.ink}" font-size="9.8" font-weight="500" font-family="${th.fontSans}">${esc(mat.labels[r].slice(0, 12))}</text>`;
        inner += `<text x="${(localPad.l + (r + 0.5) * cw).toFixed(1)}" y="${localPad.t - 8}" text-anchor="middle" fill="${th.ink}" font-size="9.5" font-weight="500" font-family="${th.fontSans}">${esc(mat.labels[r].slice(0, 10))}</text>`;
      }
    }
    if (isFull) inner += renderVerticalColorbar(w - localPad.r + 14, localPad.t + 10, ph - 20, t => divColor(t * 2 - 1), -1.0, 1.0, 'Pearson r', defsArr);
    return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
  }

  function renderCalendar(w, h, pad, isFull, item, b) {
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const pts = b.seriesData.pts;
    const cols = 16, rows = 7;
    const cw = pw / cols, ch = ph / rows;
    const yDom = niceExtent(pts.map(p => p.y), 0);
    const defsArr = [];
    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    const days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    for (let i = 0; i < Math.min(pts.length, cols * rows); i++) {
      const c = Math.floor(i / rows), r = i % rows;
      const t = (pts[i].y - yDom[0]) / Math.max(1e-6, yDom[1] - yDom[0]);
      inner += `<rect class="d3-mark" x="${(pad.l + c * cw + 1).toFixed(1)}" y="${(pad.t + r * ch + 1).toFixed(1)}" width="${Math.max(2, cw - 2).toFixed(1)}" height="${Math.max(2, ch - 2).toFixed(1)}" rx="0" fill="${viridisColor(t)}" data-tip="${pts[i].xLabel} | ${b.seriesData.colName}: ${fmtNum(pts[i].y)}"/>`;
    }
    if (isFull) {
      days.forEach((d, r) => inner += `<text x="${pad.l - 8}" y="${(pad.t + (r + 0.6) * ch).toFixed(1)}" text-anchor="end" fill="${th.muted}" font-size="9.5" font-family="${th.fontSans}">${d}</text>`);
      inner += renderVerticalColorbar(w - pad.r + 14, pad.t + 10, ph - 20, viridisColor, yDom[0], yDom[1], b.seriesData.colName, defsArr);
    }
    return { inner, leg: [], extraDefs: defsArr.join(''), skipLegend: true };
  }

  function renderParametricOrFun(w, h, pad, isFull, item, b) {
    const th = T();
    const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const cx = pad.l + pw / 2, cy = pad.t + ph / 2;
    let inner = `<rect x="${pad.l}" y="${pad.t}" width="${pw}" height="${ph}" fill="${th.panelBg}" stroke="${th.spineColor}" stroke-width="${th.spineWidth}"/>`;
    if (item.kind === 'gear') {
      const R = Math.min(pw, ph) * 0.34;
      inner += `<circle cx="${cx}" cy="${cy}" r="${(R * 1.15).toFixed(1)}" fill="none" stroke="${th.primary}" stroke-width="1.8" stroke-dasharray="8,5"/>`;
      [0, 1, 2].forEach(i => {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        inner += `<circle class="d3-mark" cx="${(cx + R * 0.62 * Math.cos(a)).toFixed(1)}" cy="${(cy + R * 0.62 * Math.sin(a)).toFixed(1)}" r="${(R * 0.36).toFixed(1)}" fill="${th.palette[i]}" fill-opacity="0.22" stroke="${th.palette[i]}" stroke-width="2" stroke-dasharray="6,3" data-tip="Dişli #${i + 1}"/>`;
      });
      inner += `<circle cx="${cx}" cy="${cy}" r="${(R * 0.24).toFixed(1)}" fill="${th.orange}"/>`;
      return { inner, leg: [] };
    }
    if (item.kind === 'orbit') {
      const R = Math.min(pw, ph) * 0.43;
      inner += `<circle cx="${cx}" cy="${cy}" r="${isFull ? 12 : 7}" fill="${th.orange}"/>`;
      b.bars.slice(0, 5).forEach((r, i) => {
        const rad = R * (0.28 + i * 0.17), ang = (i * 1.35) - 0.8;
        inner += `<ellipse cx="${cx}" cy="${cy}" rx="${rad.toFixed(1)}" ry="${(rad * 0.62).toFixed(1)}" fill="none" stroke="${th.spineColor}" stroke-dasharray="3,3"/>`;
        inner += `<circle class="d3-mark" cx="${(cx + rad * Math.cos(ang)).toFixed(1)}" cy="${(cy + rad * 0.62 * Math.sin(ang)).toFixed(1)}" r="${isFull ? 5.5 : 3.4}" fill="${th.palette[i % th.palette.length]}" data-tip="${r.label}: ${fmtNum(r.value)}"/>`;
      });
      return { inner, leg: [] };
    }
    const pts = b.points.slice(0, 180);
    const xDom = niceExtent(pts.map(p => p.x), 0);
    const golden = Math.PI * (3 - Math.sqrt(5)), maxR = Math.min(pw, ph) * 0.44;
    pts.forEach((p, i) => {
      const r = maxR * Math.sqrt((i + 1) / pts.length), a = i * golden;
      const t = (p.x - xDom[0]) / Math.max(1e-6, xDom[1] - xDom[0]);
      inner += `<circle class="d3-mark" cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${(isFull ? 2.4 + t * 3.8 : 1.5 + t * 1.9).toFixed(1)}" fill="${viridisColor(t)}" data-tip="#${i + 1} | ${b.xCol}: ${fmtNum(p.x)}"/>`;
    });
    return { inner, leg: [] };
  }

  function renderChartCore(item, isFull, overrideSampleKey, colOverrides, viewState) {
    const adapter = getAdapter();
    if (!adapter) return '<svg viewBox="0 0 360 230"></svg>';
    const b = adapter.resolveBinding(item, overrideSampleKey, colOverrides);
    const w = isFull ? 920 : 360;
    const h = isFull ? 540 : 230;
    const k = item.kind;
    const isColorbarChart = item.category === 'Maps' || k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection' || k === 'heatmap' || k === 'calendar' || (k === 'hexbin' && item.id.includes('state'));
    const isLegendChart = !isColorbarChart && (k === 'scatter' || k === 'bubble' || k === 'interactive-brush' || k === 'kde' || k === 'grouped-bar' || k === 'stacked-bar' || k === 'marimekko' || k === 'diverging-bar' || k === 'candlestick' || (k === 'multi-line' && !item.id.includes('parallel')) || k === 'stacked-area' || k === 'streamgraph' || k === 'pie' || k === 'donut' || k === 'radar' || k === 'force' || k === 'edge-bundling' || k === 'chord' || k === 'treemap' || k === 'sunburst' || k === 'circle-pack' || k === 'icicle' || k === 'radial-tree' || item.id.includes('cleveland') || item.id.includes('difference'));
    const isAxisFreeThumb = item.category === 'Maps' || ['choropleth', 'spike-map', 'cartogram', 'bubble-map', 'geo-projection', 'treemap', 'sunburst', 'icicle', 'circle-pack', 'pie', 'donut', 'radar', 'sankey', 'chord', 'force', 'arc', 'edge-bundling'].includes(k);
    const pad = isFull
      ? { t: 58, r: isColorbarChart ? 96 : (isLegendChart ? 148 : 28), b: 54, l: 64 }
      : (isAxisFreeThumb ? { t: 14, r: 18, b: 16, l: 18 } : { t: 14, r: 18, b: 22, l: 30 });

    let res;
    if (item.category === 'Maps' || k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection' || (k === 'hexbin' && item.id.includes('state'))) {
      res = renderMaps(w, h, pad, isFull, item, b, viewState);
    } else if (k === 'scatter' || k === 'bubble' || k === 'interactive-brush') {
      res = renderScatter(w, h, pad, isFull, item, b);
    } else if (k === 'hexbin' || k === 'contour') {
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

    return frameSVG(w, h, res.inner, isFull, b, item, res.leg, res.extraDefs, { skipLegend: res.skipLegend });
  }

  function renderThumbnailSVG(item, overrideSampleKey) {
    return renderChartCore(item, false, overrideSampleKey);
  }

  function renderFullChartSVG(item, overrideSampleKey, colOverrides, viewState) {
    return renderChartCore(item, true, overrideSampleKey, colOverrides, viewState);
  }

  function isGlobeChart(item, viewState) {
    if (viewState && typeof viewState.globe === 'boolean') return viewState.globe;
    return item.id.includes('world-tour') || item.id.includes('versor') || item.id.includes('orthographic') || item.id.includes('clipped') || item.id.includes('graticule') || item.id.includes('smooth-zooming');
  }

  function attachStageBehavior(stageBox, item, overrideSampleKey, colOverrides, viewState) {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
    if (!stageBox) return;

    const adapter = getAdapter();
    const b = adapter ? adapter.resolveBinding(item, overrideSampleKey, colOverrides) : null;
    const globeActive = b && isGlobeChart(item, viewState);

    stageBox.classList.toggle('d3-globe-active', Boolean(globeActive));

    const tip = document.createElement('div');
    tip.className = 'd3-tooltip';
    tip.style.display = 'none';
    stageBox.appendChild(tip);

    let rafId = null;
    let dragging = false;
    let lastPt = null;
    let autoSpin = Boolean(globeActive && item.id.includes('world-tour'));
    const state = {
      globe: Boolean(globeActive),
      rot: (viewState && viewState.rot) ? viewState.rot.slice() : [b && b.geoScope === 'turkey' ? -35 : -18, b && b.geoScope === 'turkey' ? -38 : -20],
      zoom: (viewState && viewState.zoom) || 1,
      zoomFeature: null
    };

    const bindTooltip = () => {
      const svg = stageBox.querySelector('svg');
      if (!svg) return null;
      const onMoveTip = e => {
        if (dragging) { tip.style.display = 'none'; return; }
        const m = e.target.closest && e.target.closest('.d3-mark[data-tip]');
        if (!m) { tip.style.display = 'none'; return; }
        const rect = stageBox.getBoundingClientRect();
        tip.textContent = m.getAttribute('data-tip');
        tip.style.display = 'block';
        tip.style.left = `${Math.min(rect.width - 190, Math.max(8, e.clientX - rect.left + 12))}px`;
        tip.style.top = `${Math.max(8, e.clientY - rect.top - 32)}px`;
      };
      const onLeaveTip = () => { tip.style.display = 'none'; };
      svg.addEventListener('pointermove', onMoveTip);
      svg.addEventListener('pointerleave', onLeaveTip);
      return svg;
    };

    const rerenderStage = () => {
      const existingSvg = stageBox.querySelector('svg');
      const nextHtml = renderChartCore(item, true, overrideSampleKey, colOverrides, state);
      if (existingSvg) {
        const tmp = document.createElement('div');
        tmp.innerHTML = nextHtml;
        const newSvg = tmp.querySelector('svg');
        if (newSvg) existingSvg.replaceWith(newSvg);
      }
      bindTooltip();
    };

    bindTooltip();

    // 360° Küre Sürükleme + Yakınlaştırma + Kontroller
    let controlsEl = null;
    if (globeActive) {
      controlsEl = document.createElement('div');
      controlsEl.className = 'd3-globe-controls';
      controlsEl.innerHTML = `
        <button type="button" class="k-btn k-btn-ghost k-btn-sm ${autoSpin ? 'is-active' : ''}" data-globe-act="spin" title="Otomatik Döndürme">⟳ Döndür</button>
        <button type="button" class="k-btn k-btn-ghost k-btn-sm" data-globe-act="zoomin" title="Yakınlaştır">+</button>
        <button type="button" class="k-btn k-btn-ghost k-btn-sm" data-globe-act="zoomout" title="Uzaklaştır">−</button>
        <button type="button" class="k-btn k-btn-ghost k-btn-sm" data-globe-act="reset" title="Açıyı Sıfırla">Sıfırla</button>
      `;
      stageBox.appendChild(controlsEl);

      controlsEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-globe-act]');
        if (!btn) return;
        const act = btn.dataset.globeAct;
        if (act === 'spin') {
          autoSpin = !autoSpin;
          btn.classList.toggle('is-active', autoSpin);
        } else if (act === 'zoomin') {
          state.zoom = Math.min(3.5, state.zoom * 1.25);
          rerenderStage();
        } else if (act === 'zoomout') {
          state.zoom = Math.max(0.6, state.zoom / 1.25);
          rerenderStage();
        } else if (act === 'reset') {
          state.rot = [b && b.geoScope === 'turkey' ? -35 : -18, b && b.geoScope === 'turkey' ? -38 : -20];
          state.zoom = 1;
          rerenderStage();
        }
      });

      const onDown = e => {
        if (e.target.closest('.d3-globe-controls')) return;
        dragging = true;
        autoSpin = false;
        const spBtn = controlsEl.querySelector('[data-globe-act="spin"]');
        if (spBtn) spBtn.classList.remove('is-active');
        lastPt = [e.clientX, e.clientY];
        stageBox.classList.add('is-dragging');
      };
      const onMove = e => {
        if (!dragging || !lastPt) return;
        const dx = e.clientX - lastPt[0];
        const dy = e.clientY - lastPt[1];
        lastPt = [e.clientX, e.clientY];
        const sens = 0.42 / Math.max(0.7, state.zoom);
        state.rot[0] += dx * sens;
        state.rot[1] = Math.max(-85, Math.min(85, state.rot[1] - dy * sens));
        rerenderStage();
      };
      const onUp = () => {
        dragging = false;
        lastPt = null;
        stageBox.classList.remove('is-dragging');
      };
      const onWheel = e => {
        e.preventDefault();
        state.zoom = Math.max(0.6, Math.min(3.5, state.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
        rerenderStage();
      };

      stageBox.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      stageBox.addEventListener('wheel', onWheel, { passive: false });

      const tick = () => {
        if (autoSpin && !dragging) {
          state.rot[0] = (state.rot[0] + 0.35) % 360;
          rerenderStage();
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      activeCleanup = () => {
        if (rafId) cancelAnimationFrame(rafId);
        stageBox.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        stageBox.removeEventListener('wheel', onWheel);
        stageBox.classList.remove('d3-globe-active', 'is-dragging');
      };
      return;
    }

    // ABD eyalet haritasında tıklayınca eyalete yakınlaşma (zoom-to-bounding-box)
    if (item.id.includes('zoom-to-bounding-box') && b && b.geoScope === 'usa') {
      const onStateClick = e => {
        const pathEl = e.target.closest('.usa-state-path');
        const us = getUSStatesFeatures();
        if (!us || !us.features) return;
        if (!pathEl || state.zoomFeature) {
          state.zoomFeature = null;
          rerenderStage();
          return;
        }
        const idx = Number(pathEl.dataset.stateIdx);
        if (Number.isFinite(idx) && us.features[idx]) {
          state.zoomFeature = us.features[idx];
          rerenderStage();
        }
      };
      stageBox.addEventListener('click', onStateClick);
      activeCleanup = () => stageBox.removeEventListener('click', onStateClick);
    }
  }

  function resolveSvgVariables(svgStr) {
    return String(svgStr || '');
  }

  return {
    getPlotTheme,
    setPlotTheme,
    renderThumbnailSVG,
    renderFullChartSVG,
    attachStageBehavior,
    resolveSvgVariables
  };
});
