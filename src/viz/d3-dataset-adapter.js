/* ============================================================================
 * Kamgouz — Observable @d3/gallery Gerçek Örnek Veri Adaptörü (v7.3)
 * ----------------------------------------------------------------------------
 * - 37 hazır veri setini (IAYB.samples) 174 grafiğin tamamına otomatik bağlar.
 * - Her grafik için en uygun Observable @d3/gallery veri setini seçer:
 *   * Haritalar: us_states_geo (50 eyalet), turkiye_iller (81 il),
 *     world_nations (60 ülke), usgs_earthquakes (60 deprem),
 *     airports_flights (44 havalimanı/rota), walmarts_growth (54 şehir).
 *   * Finans / Zaman Serisi: aapl_ohlc, tech_stocks, industry_unemployment,
 *     nasa_gistemp, airquality.
 *   * Hiyerarşi / Ağ / Akış: flare_hierarchy, energy_sankey, les_miserables_net.
 *   * Bilim / Sıralama: stars_hr, cancer_survival, global_brands + 21 klasik set.
 * ============================================================================ */
(function (root, factory) {
  const api = factory(root.IAYB && root.IAYB.samples ? root.IAYB.samples : {});
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.d3Adapter = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (samplesRef) {
  'use strict';

  function getSamples() {
    return (typeof globalThis !== 'undefined' && globalThis.IAYB && globalThis.IAYB.samples) || samplesRef || {};
  }

  // 50 ABD Eyaleti (USArrests & us_states_geo ile birebir eşleşir)
  const US_STATES_GEO = [
    { name: 'Alabama', abbr: 'AL', lon: -86.79, lat: 32.81, ax: 655, ay: 375, gx: 6, gy: 5 },
    { name: 'Alaska', abbr: 'AK', lon: -152.40, lat: 61.37, ax: 135, ay: 475, gx: 0, gy: 0 },
    { name: 'Arizona', abbr: 'AZ', lon: -111.43, lat: 33.73, ax: 245, ay: 345, gx: 1, gy: 4 },
    { name: 'Arkansas', abbr: 'AR', lon: -92.37, lat: 34.97, ax: 565, ay: 340, gx: 4, gy: 4 },
    { name: 'California', abbr: 'CA', lon: -119.68, lat: 36.12, ax: 118, ay: 278, gx: 0, gy: 3 },
    { name: 'Colorado', abbr: 'CO', lon: -105.31, lat: 39.06, ax: 352, ay: 255, gx: 2, gy: 3 },
    { name: 'Connecticut', abbr: 'CT', lon: -72.76, lat: 41.60, ax: 878, ay: 184, gx: 9, gy: 2 },
    { name: 'Delaware', abbr: 'DE', lon: -75.51, lat: 39.32, ax: 842, ay: 242, gx: 9, gy: 3 },
    { name: 'Florida', abbr: 'FL', lon: -81.69, lat: 27.77, ax: 748, ay: 455, gx: 8, gy: 6 },
    { name: 'Georgia', abbr: 'GA', lon: -83.64, lat: 33.04, ax: 712, ay: 372, gx: 7, gy: 5 },
    { name: 'Hawaii', abbr: 'HI', lon: -157.50, lat: 21.09, ax: 275, ay: 492, gx: 0, gy: 6 },
    { name: 'Idaho', abbr: 'ID', lon: -114.48, lat: 44.24, ax: 218, ay: 148, gx: 1, gy: 1 },
    { name: 'Illinois', abbr: 'IL', lon: -88.99, lat: 40.35, ax: 605, ay: 228, gx: 5, gy: 2 },
    { name: 'Indiana', abbr: 'IN', lon: -86.26, lat: 39.85, ax: 652, ay: 236, gx: 6, gy: 2 },
    { name: 'Iowa', abbr: 'IA', lon: -93.21, lat: 42.01, ax: 538, ay: 196, gx: 4, gy: 2 },
    { name: 'Kansas', abbr: 'KS', lon: -96.73, lat: 38.53, ax: 482, ay: 274, gx: 3, gy: 4 },
    { name: 'Kentucky', abbr: 'KY', lon: -84.67, lat: 37.67, ax: 678, ay: 278, gx: 6, gy: 3 },
    { name: 'Louisiana', abbr: 'LA', lon: -91.87, lat: 31.17, ax: 574, ay: 416, gx: 4, gy: 5 },
    { name: 'Maine', abbr: 'ME', lon: -69.38, lat: 44.69, ax: 922, ay: 102, gx: 10, gy: 0 },
    { name: 'Maryland', abbr: 'MD', lon: -76.80, lat: 39.06, ax: 816, ay: 245, gx: 8, gy: 3 },
    { name: 'Massachusetts', abbr: 'MA', lon: -71.53, lat: 42.23, ax: 896, ay: 164, gx: 9, gy: 1 },
    { name: 'Michigan', abbr: 'MI', lon: -84.54, lat: 43.33, ax: 668, ay: 162, gx: 6, gy: 1 },
    { name: 'Minnesota', abbr: 'MN', lon: -93.90, lat: 45.69, ax: 522, ay: 122, gx: 4, gy: 1 },
    { name: 'Mississippi', abbr: 'MS', lon: -89.68, lat: 32.74, ax: 610, ay: 378, gx: 5, gy: 5 },
    { name: 'Missouri', abbr: 'MO', lon: -92.29, lat: 38.46, ax: 556, ay: 272, gx: 4, gy: 3 },
    { name: 'Montana', abbr: 'MT', lon: -110.45, lat: 46.92, ax: 288, ay: 96, gx: 2, gy: 1 },
    { name: 'Nebraska', abbr: 'NE', lon: -98.27, lat: 41.13, ax: 458, ay: 215, gx: 3, gy: 3 },
    { name: 'Nevada', abbr: 'NV', lon: -117.06, lat: 38.31, ax: 175, ay: 245, gx: 1, gy: 2 },
    { name: 'New Hampshire', abbr: 'NH', lon: -71.56, lat: 43.45, ax: 894, ay: 136, gx: 10, gy: 1 },
    { name: 'New Jersey', abbr: 'NJ', lon: -74.52, lat: 40.30, ax: 854, ay: 216, gx: 8, gy: 2 },
    { name: 'New Mexico', abbr: 'NM', lon: -106.25, lat: 34.84, ax: 342, ay: 348, gx: 2, gy: 4 },
    { name: 'New York', abbr: 'NY', lon: -74.95, lat: 42.17, ax: 836, ay: 164, gx: 8, gy: 1 },
    { name: 'North Carolina', abbr: 'NC', lon: -79.81, lat: 35.63, ax: 778, ay: 318, gx: 7, gy: 4 },
    { name: 'North Dakota', abbr: 'ND', lon: -99.78, lat: 47.53, ax: 438, ay: 98, gx: 3, gy: 1 },
    { name: 'Ohio', abbr: 'OH', lon: -82.76, lat: 40.39, ax: 706, ay: 224, gx: 7, gy: 2 },
    { name: 'Oklahoma', abbr: 'OK', lon: -96.93, lat: 35.57, ax: 486, ay: 336, gx: 3, gy: 5 },
    { name: 'Oregon', abbr: 'OR', lon: -122.07, lat: 44.57, ax: 122, ay: 132, gx: 0, gy: 2 },
    { name: 'Pennsylvania', abbr: 'PA', lon: -77.21, lat: 40.59, ax: 794, ay: 212, gx: 7, gy: 3 },
    { name: 'Rhode Island', abbr: 'RI', lon: -71.51, lat: 41.68, ax: 904, ay: 184, gx: 10, gy: 2 },
    { name: 'South Carolina', abbr: 'SC', lon: -80.95, lat: 33.86, ax: 758, ay: 352, gx: 7, gy: 5 },
    { name: 'South Dakota', abbr: 'SD', lon: -99.44, lat: 44.30, ax: 442, ay: 158, gx: 3, gy: 2 },
    { name: 'Tennessee', abbr: 'TN', lon: -86.69, lat: 35.75, ax: 652, ay: 314, gx: 5, gy: 4 },
    { name: 'Texas', abbr: 'TX', lon: -97.56, lat: 31.05, ax: 468, ay: 412, gx: 3, gy: 6 },
    { name: 'Utah', abbr: 'UT', lon: -111.86, lat: 40.15, ax: 248, ay: 244, gx: 1, gy: 3 },
    { name: 'Vermont', abbr: 'VT', lon: -72.71, lat: 44.05, ax: 874, ay: 136, gx: 9, gy: 0 },
    { name: 'Virginia', abbr: 'VA', lon: -78.17, lat: 37.77, ax: 792, ay: 276, gx: 8, gy: 4 },
    { name: 'Washington', abbr: 'WA', lon: -121.49, lat: 47.40, ax: 138, ay: 78, gx: 0, gy: 1 },
    { name: 'West Virginia', abbr: 'WV', lon: -80.95, lat: 38.49, ax: 742, ay: 264, gx: 6, gy: 4 },
    { name: 'Wisconsin', abbr: 'WI', lon: -89.62, lat: 44.27, ax: 595, ay: 152, gx: 5, gy: 1 },
    { name: 'Wyoming', abbr: 'WY', lon: -107.30, lat: 42.76, ax: 325, ay: 178, gx: 2, gy: 2 }
  ];

  // Gerçekçi Dünya Kıta Çokgenleri (lon, lat)
  const WORLD_POLYS = [
    [[-168,65],[-162,55],[-140,60],[-128,54],[-124,42],[-118,32],[-106,20],[-92,15],[-83,9],[-78,9],[-82,22],[-81,31],[-75,36],[-70,42],[-60,46],[-64,53],[-78,62],[-95,69],[-128,70],[-156,71],[-168,65]],
    [[-52,60],[-42,60],[-20,70],[-18,81],[-45,83],[-68,76],[-54,68],[-52,60]],
    [[-79,9],[-72,11],[-61,10],[-50,1],[-35,-6],[-38,-14],[-42,-23],[-52,-33],[-63,-41],[-68,-54],[-74,-52],[-73,-40],[-71,-28],[-76,-14],[-81,-5],[-79,9]],
    [[-9,37],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[6,60],[15,69],[28,71],[42,66],[58,68],[60,54],[48,46],[38,44],[29,41],[23,37],[16,38],[12,44],[5,43],[0,39],[-5,36],[-9,37]],
    [[-17,15],[-13,28],[-6,36],[10,37],[25,31],[33,31],[43,12],[51,12],[45,2],[40,-10],[35,-24],[28,-33],[18,-35],[14,-22],[12,-6],[8,4],[-4,5],[-15,11],[-17,15]],
    [[28,41],[40,42],[52,40],[60,54],[68,70],[105,76],[140,72],[172,66],[162,56],[142,52],[135,44],[128,35],[121,31],[114,22],[108,12],[103,2],[98,16],[90,22],[80,8],[72,20],[62,25],[56,26],[48,29],[36,31],[35,36],[28,41]],
    [[114,-22],[122,-17],[132,-12],[142,-11],[150,-22],[153,-28],[150,-37],[140,-38],[131,-32],[120,-34],[115,-32],[114,-22]],
    [[44,-25],[49,-13],[50,-16],[47,-25],[44,-25]],
    [[131,32],[136,35],[141,38],[145,44],[140,42],[136,37],[131,32]],
    [[-6,50],[-2,51],[1,53],[-2,58],[-6,57],[-5,53],[-6,50]]
  ];

  // Türkiye Sınır Poligonu (lon, lat)
  const TURKEY_POLY = [
    [26.05,40.15],[26.35,41.68],[27.95,41.98],[29.05,41.22],[31.15,41.05],[33.75,42.02],[35.15,42.05],
    [36.35,41.28],[38.38,40.96],[41.55,41.52],[43.35,41.25],[44.82,39.72],[44.32,37.85],[43.92,37.18],
    [42.45,37.15],[40.65,36.98],[38.75,36.75],[36.65,36.68],[36.12,35.85],[35.82,36.35],[34.55,36.72],
    [32.85,36.08],[30.65,36.55],[29.12,36.62],[27.35,36.72],[26.25,38.35],[26.05,40.15]
  ];

  // ABD Anakara Sınır Poligonu (lon, lat)
  const USA_POLY = [
    [-124.7,48.4],[-124.2,42.0],[-120.5,34.5],[-117.1,32.5],[-111.0,31.3],[-106.5,31.8],[-103.0,29.0],
    [-97.2,26.0],[-94.0,29.7],[-89.2,29.0],[-84.0,30.0],[-81.8,24.6],[-80.1,26.8],[-81.4,30.7],
    [-75.5,35.2],[-74.0,40.5],[-70.0,41.7],[-67.0,44.8],[-69.0,47.4],[-74.8,45.0],[-82.5,42.0],
    [-84.8,46.5],[-90.0,46.8],[-95.1,49.0],[-110.0,49.0],[-122.8,49.0],[-124.7,48.4]
  ];

  const WORLD_CITIES = [
    { name: 'İstanbul', lon: 28.97, lat: 41.01, val: 15.8 },
    { name: 'Londra', lon: -0.12, lat: 51.51, val: 9.5 },
    { name: 'New York', lon: -74.00, lat: 40.71, val: 18.9 },
    { name: 'Tokyo', lon: 139.69, lat: 35.69, val: 37.4 },
    { name: 'Sydney', lon: 151.21, lat: -33.87, val: 5.4 },
    { name: 'Kahire', lon: 31.23, lat: 30.04, val: 21.3 },
    { name: 'Sao Paulo', lon: -46.63, lat: -23.55, val: 22.4 },
    { name: 'Singapur', lon: 103.82, lat: 1.35, val: 5.9 },
    { name: 'Berlin', lon: 13.40, lat: 52.52, val: 3.8 },
    { name: 'Mumbai', lon: 72.88, lat: 19.07, val: 20.9 },
    { name: 'Toronto', lon: -79.38, lat: 43.65, val: 6.3 },
    { name: 'Cape Town', lon: 18.42, lat: -33.92, val: 4.8 }
  ];

  const GEO_SAMPLE_KEYS = ['us_states_geo', 'turkiye_iller', 'world_nations', 'usgs_earthquakes', 'airports_flights', 'walmarts_growth', 'usarrests'];
  const _profileCache = new Map();

  function toNum(v) {
    if (v === null || v === undefined || v === '') return NaN;
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    const n = Number(String(v).replace(',', '.').trim());
    return Number.isFinite(n) ? n : NaN;
  }

  function profileSample(key) {
    if (_profileCache.has(key)) return _profileCache.get(key);
    const samples = getSamples();
    const s = samples[key];
    if (!s || !s.rows || !s.rows.length) return null;
    const headers = s.headers || Object.keys(s.rows[0]);
    const numericCols = [];
    const catCols = [];
    headers.forEach(h => {
      let numOk = 0, nonEmpty = 0;
      const uniq = new Set();
      for (let i = 0; i < s.rows.length; i++) {
        const raw = s.rows[i][h];
        if (raw === null || raw === undefined || raw === '') continue;
        nonEmpty++;
        uniq.add(String(raw));
        if (Number.isFinite(toNum(raw))) numOk++;
      }
      if (nonEmpty > 0 && numOk / nonEmpty >= 0.85 && uniq.size > 4) {
        numericCols.push(h);
      } else {
        catCols.push(h);
      }
    });
    const prof = {
      key,
      title: s.title,
      shortTitle: s.title.replace(/\s*\([^)]*\)\s*$/, ''),
      n: s.rows.length,
      headers,
      rows: s.rows,
      numericCols,
      catCols
    };
    _profileCache.set(key, prof);
    return prof;
  }

  function quantiles(arr) {
    const a = arr.filter(Number.isFinite).slice().sort((x, y) => x - y);
    if (!a.length) return { min: 0, q1: 0, med: 0, q3: 0, max: 0, mean: 0, sd: 1, iqr: 0, outliers: [] };
    const qAt = p => {
      const idx = (a.length - 1) * p;
      const lo = Math.floor(idx), hi = Math.ceil(idx);
      return a[lo] + (a[hi] - a[lo]) * (idx - lo);
    };
    const q1 = qAt(0.25), med = qAt(0.5), q3 = qAt(0.75);
    const iqr = q3 - q1;
    const loFence = q1 - 1.5 * iqr, hiFence = q3 + 1.5 * iqr;
    const inliers = a.filter(v => v >= loFence && v <= hiFence);
    const outliers = a.filter(v => v < loFence || v > hiFence);
    const mean = a.reduce((s, v) => s + v, 0) / a.length;
    const sd = Math.sqrt(a.reduce((s, v) => s + (v - mean) * (v - mean), 0) / Math.max(1, a.length - 1)) || 1e-6;
    return {
      min: inliers.length ? inliers[0] : a[0],
      q1, med, q3,
      max: inliers.length ? inliers[inliers.length - 1] : a[a.length - 1],
      rawMin: a[0],
      rawMax: a[a.length - 1],
      mean, sd, iqr, outliers
    };
  }

  function computeKDE(arr, steps = 36) {
    const a = arr.filter(Number.isFinite).slice().sort((x, y) => x - y);
    if (a.length < 2) return [{ x: 0, y: 0 }, { x: 1, y: 1 }];
    const q = quantiles(a);
    const min = q.rawMin, max = q.rawMax;
    const span = (max - min) || 1;
    const bw = Math.max(1.06 * q.sd * Math.pow(a.length, -0.2), span * 0.06);
    const pad = bw * 1.4;
    const lo = min - pad, hi = max + pad;
    const out = [];
    for (let i = 0; i < steps; i++) {
      const x = lo + ((hi - lo) * i) / (steps - 1);
      let sum = 0;
      for (let j = 0; j < a.length; j++) {
        const u = (x - a[j]) / bw;
        sum += Math.exp(-0.5 * u * u);
      }
      out.push({ x, y: sum / (a.length * bw * Math.sqrt(2 * Math.PI)) });
    }
    return out;
  }

  function pearsonR(xs, ys) {
    const n = Math.min(xs.length, ys.length);
    if (n < 3) return 0;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, c = 0;
    for (let i = 0; i < n; i++) {
      const x = xs[i], y = ys[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; c++;
    }
    if (c < 3) return 0;
    const num = c * sxy - sx * sy;
    const den = Math.sqrt((c * sxx - sx * sx) * (c * syy - sy * sy));
    return den > 1e-12 ? num / den : 0;
  }

  function normInv(p) {
    if (p <= 0) return -3.5;
    if (p >= 1) return 3.5;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const pLow = 0.02425, pHigh = 1 - pLow;
    let q, r;
    if (p < pLow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p <= pHigh) {
      q = p - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  // Observable @d3/gallery kanonik grafik -> en uygun veri seti eşlemeleri
  const PRESETS = {
    // Hiyerarşiler -> flare_hierarchy & klasik çok katmanlı setler
    'animation-animated-treemap': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'animation-zoomable-treemap': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-treemap': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-cascaded-treemap': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-nested-treemap': { key: 'titanic', c1: 'passengerClass', c2: 'survived', c3: 'sex' },
    'animation-zoomable-sunburst': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'interaction-sequences-sunburst': { key: 'titanic', c1: 'passengerClass', c2: 'sex', c3: 'survived' },
    'hierarchies-sunburst': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'animation-zoomable-icicle': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-icicle': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-icicle-partition-bar': { key: 'titanic', c1: 'passengerClass', c2: 'sex', c3: 'survived' },
    'bars-icicle-partition-bar': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'animation-zoomable-circle-packing': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-pack': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-tidy-tree': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-radial-tidy-tree': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-cluster': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-radial-cluster': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-indented-tree': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'animation-collapsible-tree': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-voronoi-treemap': { key: 'flare_hierarchy', c1: 'Ust_Paket', c2: 'Alt_Paket', c3: 'Sinif_Adi', weight: 'Kod_Boyutu_Byte' },
    'hierarchies-owls-to-the-max': { key: 'titanic', c1: 'passengerClass', c2: 'sex', c3: 'survived' },

    // Ağlar & Akış -> energy_sankey & les_miserables_net
    'networks-sankey': { key: 'energy_sankey', c1: 'Birincil_Kaynak', c2: 'Donusum_Sebekesi', c3: 'Son_Kullanim', weight: 'Enerji_TWh' },
    'networks-bipartite-graph': { key: 'energy_sankey', c1: 'Birincil_Kaynak', c2: 'Donusum_Sebekesi', c3: 'Son_Kullanim', weight: 'Enerji_TWh' },
    'networks-force-directed-graph': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-disjoint-force-directed-graph': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-mobile-patent-suits': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'animation-temporal-force-directed-graph': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-arc-diagram': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-hierarchical-edge-bundling': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-hierarchical-edge-bundling-2': { key: 'les_miserables_net', c1: 'Kaynak_Dugum', c2: 'Hedef_Dugum', g: 'Grup', y: 'Baglanti_Agirligi' },
    'networks-chord-diagram': { key: 'mtcars', cols: ['mpg', 'disp', 'hp', 'drat', 'wt', 'qsec'] },
    'networks-chord-diagram-directed': { key: 'wine', cols: ['Alkol', 'pH', 'Sabit_Asitlik', 'Ucucu_Asitlik', 'Artik_Seker', 'Sulfatlar'] },
    'networks-chord-dependency-diagram': { key: 'crabs', cols: ['FL', 'RW', 'CL', 'CW', 'BD'] },

    // Dağılım & İstatistik
    'analysis-histogram': { key: 'faithful', x: 'waiting' },
    'interaction-crossfilter': { key: 'penguins', x: 'body_mass_g', g: 'species' },
    'analysis-kernel-density-estimation': { key: 'faithful', x: 'eruptions', g: 'species' },
    'analysis-box-plot': { key: 'penguins', x: 'body_mass_g', g: 'species' },
    'analysis-violin-plot': { key: 'birthwt', x: 'Dogum_Agirligi', g: 'Irk' },
    'areas-ridge-line-plot': { key: 'penguins', x: 'flipper_length_mm', g: 'species' },
    'analysis-q-q-plot': { key: 'faithful', x: 'waiting' },
    'analysis-normal-quantile-plot': { key: 'birthwt', x: 'Dogum_Agirligi' },

    // Serpilme, Baloncuk & Bilim
    'dots-scatterplot': { key: 'penguins', x: 'bill_length_mm', y: 'body_mass_g', g: 'species' },
    'interaction-brushable-scatterplot': { key: 'iris', x: 'Sepal.Length', y: 'Petal.Length', g: 'Species' },
    'interaction-pan-zoom': { key: 'mtcars', x: 'wt', y: 'mpg', g: 'cyl' },
    'dots-bubble-chart': { key: 'world_nations', x: 'Kisi_Basi_GSYIH', y: 'Yasam_Suresi', size: 'Nufus_M', g: 'Kita' },
    'animation-the-wealth-health-of-nations': { key: 'world_nations', x: 'Kisi_Basi_GSYIH', y: 'Yasam_Suresi', size: 'Nufus_M', g: 'Kita' },
    'dots-hertzsprung-russell-diagram': { key: 'stars_hr', x: 'Renk_Indeksi_BV', y: 'Mutlak_Parlaklik_Mv', g: 'Tayf_Sinifi' },
    'annotation-voronoi-labels': { key: 'stars_hr', x: 'Renk_Indeksi_BV', y: 'Mutlak_Parlaklik_Mv', g: 'Tayf_Sinifi' },
    'annotation-occlusion': { key: 'stars_hr', x: 'Renk_Indeksi_BV', y: 'Mutlak_Parlaklik_Mv', g: 'Tayf_Sinifi' },
    'dots-global-temperature-trends': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'dots-scatterplot-matrix': { key: 'iris', cols: ['Sepal.Length', 'Sepal.Width', 'Petal.Length', 'Petal.Width'], g: 'Species' },
    'interaction-brushable-scatterplot-matrix': { key: 'penguins', cols: ['bill_length_mm', 'bill_depth_mm', 'flipper_length_mm', 'body_mass_g'], g: 'species' },
    'dots-beeswarm': { key: 'toothgrowth', x: 'Dis_Uzunlugu', g: 'Doz' },
    'dots-beeswarm-mirrored': { key: 'insectsprays', x: 'count', g: 'spray' },
    'dots-cleveland-dot-plot': { key: 'cancer_survival', g: 'Kanser_Turu', x: 'Yil_5_Oran', y: 'Yil_20_Oran' },

    // Çubuklar & Marka Yarışı
    'bars-bar-chart': { key: 'mpg', g: 'class', y: 'hwy' },
    'bars-horizontal-bar-chart': { key: 'global_brands', g: 'Marka', y: 'Deger_2024_Milyar' },
    'bars-grouped-horizontal-bar-chart': { key: 'global_brands', g: 'Marka', y: 'Deger_2024_Milyar' },
    'animation-bar-chart-race': { key: 'global_brands', g: 'Marka', y: 'Deger_2024_Milyar' },
    'bars-grouped-bar-chart': { key: 'titanic', c1: 'passengerClass', c2: 'survived' },
    'bars-stacked-bar-chart': { key: 'titanic', c1: 'passengerClass', c2: 'survived' },
    'bars-marimekko-chart': { key: 'titanic', c1: 'passengerClass', c2: 'sex' },
    'bars-diverging-bar-chart': { key: 'us_states_geo', g: 'Eyalet', y: 'Issizlik_Orani' },
    'bars-waterfall-chart': { key: 'energy_sankey', g: 'Birincil_Kaynak', y: 'Enerji_TWh' },
    'bars-calendar': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },

    // Çizgiler, Finans, İklim & Çoklu Zaman Serisi
    'lines-candlestick-chart': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'analysis-bollinger-bands': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'analysis-moving-average': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'interaction-focus-context': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'lines-line-chart': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'areas-area-chart': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'animation-animated-line-chart': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'annotation-line-chart-with-tooltip': { key: 'aapl_ohlc', y: 'Close', x: 'Volume_M', g: 'Ceyrek' },
    'interaction-index-chart': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'lines-multi-line-chart': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'lines-inline-labels': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'lines-directly-labelled-line-chart': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'annotation-multi-line-tooltip': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'areas-difference-chart': { key: 'tech_stocks', y: 'Endeks_100', g: 'Sembol', time: 'Tarih' },
    'areas-streamgraph': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'animation-streamgraph-transitions': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'areas-stacked-area-chart': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'areas-normalized-stacked-area-chart': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'areas-stacked-area-with-labels': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'areas-horizon-chart': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'areas-realtime-horizon-chart': { key: 'industry_unemployment', y: 'Issiz_Bin', g: 'Sektor', time: 'Yil' },
    'lines-change-line-chart': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'lines-gradient-encoding': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'lines-threshold-encoding': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'lines-variable-color-line': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'animation-connected-scatterplot': { key: 'nasa_gistemp', x: 'CO2_ppm', y: 'Anomali_C', g: 'Donem' },
    'essays-visualizing-uncertainty': { key: 'nasa_gistemp', x: 'Yil', y: 'Anomali_C', g: 'Donem' },
    'lines-cancer-survival-rates': { key: 'cancer_survival', g: 'Kanser_Turu', cols: ['Yil_5_Oran', 'Yil_10_Oran', 'Yil_15_Oran', 'Yil_20_Oran'], x: 'Yil_5_Oran', y: 'Yil_20_Oran' },
    'lines-slope-chart': { key: 'cancer_survival', g: 'Kanser_Turu', cols: ['Yil_5_Oran', 'Yil_20_Oran'], x: 'Yil_5_Oran', y: 'Yil_20_Oran' },
    'lines-parallel-coordinates': { key: 'iris', cols: ['Sepal.Length', 'Sepal.Width', 'Petal.Length', 'Petal.Width'], g: 'Species' },
    'lines-bump-chart': { key: 'global_brands', g: 'Marka', cols: ['Deger_2005_Milyar', 'Deger_2015_Milyar', 'Deger_2024_Milyar'] },

    // Radyal
    'radial-radar-spider-chart': { key: 'mtcars', cols: ['mpg', 'hp', 'wt', 'qsec', 'disp'], g: 'cyl' },
    'radial-pie-chart': { key: 'titanic', g: 'passengerClass' },
    'radial-donut-chart': { key: 'mpg', g: 'drv' },

    // Haritalar (Tüm 22 Maps + diğer kategorilerdeki haritalar)
    'maps-choropleth': { key: 'us_states_geo', g: 'Eyalet', y: 'Issizlik_Orani', x: 'Medyan_Gelir_USD' },
    'maps-county-level-choropleth': { key: 'us_states_geo', g: 'Eyalet', y: 'Medyan_Gelir_USD', x: 'Issizlik_Orani' },
    'maps-bivariate-choropleth': { key: 'us_states_geo', g: 'Eyalet', x: 'Universite_Orani', y: 'Obezite_Orani' },
    'maps-value-by-alpha-map': { key: 'us_states_geo', g: 'Eyalet', x: 'Nufus_M', y: 'Issizlik_Orani' },
    'maps-u-s-state-map': { key: 'us_states_geo', g: 'Eyalet', y: 'Medyan_Gelir_USD', x: 'Nufus_M' },
    'maps-state-hexgrid': { key: 'us_states_geo', g: 'Eyalet', y: 'Issizlik_Orani', x: 'Medyan_Gelir_USD' },
    'maps-dorling-cartogram': { key: 'us_states_geo', g: 'Eyalet', y: 'Nufus_M', x: 'Medyan_Gelir_USD' },
    'maps-non-contiguous-cartogram': { key: 'us_states_geo', g: 'Eyalet', y: 'Medyan_Gelir_USD', x: 'Nufus_M' },
    'maps-spike-map': { key: 'us_states_geo', g: 'Eyalet', y: 'Nufus_M', x: 'Medyan_Gelir_USD' },
    'interaction-zoom-to-bounding-box': { key: 'us_states_geo', g: 'Eyalet', y: 'Issizlik_Orani', x: 'Medyan_Gelir_USD' },
    'maps-bubble-map': { key: 'turkiye_iller', g: 'Il', y: 'Nufus_Bin', x: 'GSYIH_USD' },
    'maps-dot-density-map': { key: 'turkiye_iller', g: 'Il', y: 'Nufus_Bin', x: 'GSYIH_USD' },
    'maps-clipped-map': { key: 'turkiye_iller', g: 'Il', y: 'GSYIH_USD', x: 'Nufus_Bin' },
    'maps-world-map': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'maps-projection-comparison': { key: 'world_nations', g: 'Ulke', y: 'Kisi_Basi_GSYIH', x: 'Yasam_Suresi' },
    'maps-tissot-s-indicatrix': { key: 'world_nations', g: 'Ulke', y: 'Yasam_Suresi', x: 'Kisi_Basi_GSYIH' },
    'maps-antimeridian-cutting': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'maps-raster-vector': { key: 'world_nations', g: 'Ulke', y: 'CO2_Kisi_Basi', x: 'Kisi_Basi_GSYIH' },
    'animation-world-tour': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'animation-smooth-zooming': { key: 'world_nations', g: 'Ulke', y: 'Kisi_Basi_GSYIH', x: 'Yasam_Suresi' },
    'animation-orthographic-to-equirectangular': { key: 'world_nations', g: 'Ulke', y: 'Yasam_Suresi', x: 'Kisi_Basi_GSYIH' },
    'animation-solar-terminator': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'interaction-versor-dragging': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'annotation-graticule-labels': { key: 'world_nations', g: 'Ulke', y: 'Nufus_M', x: 'Kisi_Basi_GSYIH' },
    'maps-earthquakes': { key: 'usgs_earthquakes', g: 'Bolge_Adi', y: 'Buyukluk_Mw', x: 'Derinlik_km' },
    'maps-contours-geo': { key: 'usgs_earthquakes', g: 'Bolge_Adi', y: 'Buyukluk_Mw', x: 'Derinlik_km' },
    'maps-flight-routes': { key: 'airports_flights', g: 'IATA', y: 'Yillik_Yolcu_M', x: 'Gunluk_Ucus' },
    'maps-voronoi-airmap': { key: 'airports_flights', g: 'IATA', y: 'Yillik_Yolcu_M', x: 'Gunluk_Ucus' },
    'analysis-hexbin-map': { key: 'airports_flights', g: 'IATA', y: 'Yillik_Yolcu_M', x: 'Gunluk_Ucus' },
    'maps-vector-field': { key: 'airports_flights', g: 'IATA', y: 'Gunluk_Ucus', x: 'Yillik_Yolcu_M' },
    'animation-walmarts-growth': { key: 'walmarts_growth', g: 'Sehir', y: 'Magaza_Sayisi', x: 'Acilis_Yili' }
  };

  function hashPick(idStr, pool) {
    let h = 2166136261;
    for (let i = 0; i < idStr.length; i++) {
      h ^= idStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const samples = getSamples();
    const valid = pool.filter(k => samples[k]);
    return valid[(h >>> 0) % valid.length] || 'penguins';
  }

  function pickDefaultSampleKey(item, overrideKey) {
    if (overrideKey && getSamples()[overrideKey]) return overrideKey;
    const preset = PRESETS[item.id];
    if (preset && getSamples()[preset.key]) return preset.key;
    const k = item.kind;
    if (k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || (k === 'hexbin' && item.id.includes('state'))) return 'us_states_geo';
    if (k === 'geo-projection') return 'world_nations';
    if (k === 'bubble-map') return item.id.includes('walmart') ? 'walmarts_growth' : (item.id.includes('earth') ? 'usgs_earthquakes' : 'turkiye_iller');
    if (k === 'candlestick' || k === 'bollinger' || k === 'calendar') return 'aapl_ohlc';
    if (k === 'stacked-area' || k === 'streamgraph' || k === 'horizon') return 'industry_unemployment';
    if (k === 'multi-line') return 'tech_stocks';
    if (k === 'line' || k === 'area' || k === 'band' || k === 'sparkline') return hashPick(item.id, ['aapl_ohlc', 'nasa_gistemp', 'airquality']);
    if (k === 'slope' || k === 'bump') return hashPick(item.id, ['cancer_survival', 'global_brands', 'anorexia', 'repeated']);
    if (k === 'treemap' || k === 'sunburst' || k === 'icicle' || k === 'circle-pack' || k === 'indented-tree' || k === 'dendrogram' || k === 'radial-tree') return hashPick(item.id, ['flare_hierarchy', 'titanic', 'penguins', 'salaries']);
    if (k === 'sankey') return hashPick(item.id, ['energy_sankey', 'titanic', 'penguins']);
    if (k === 'force' || k === 'arc' || k === 'edge-bundling') return hashPick(item.id, ['les_miserables_net', 'mtcars', 'wine', 'crabs']);
    if (k === 'chord') return hashPick(item.id, ['mtcars', 'wine', 'crabs', 'pima']);
    if (k === 'radar') return hashPick(item.id, ['mtcars', 'iris', 'crabs', 'wine']);
    if (k === 'pie' || k === 'donut' || k === 'radial-bar') return k === 'radial-bar' ? 'airquality' : hashPick(item.id, ['titanic', 'mpg', 'salaries']);
    if (k === 'histogram' || k === 'kde' || k === 'qq') return hashPick(item.id, ['faithful', 'birthwt', 'penguins', 'pima', 'worms']);
    if (k === 'boxplot' || k === 'violin' || k === 'ridgeline' || k === 'beeswarm') return hashPick(item.id, ['penguins', 'birthwt', 'toothgrowth', 'insectsprays', 'plantgrowth', 'salaries', 'cats']);
    if (k === 'splom') return hashPick(item.id, ['iris', 'penguins', 'crabs', 'wine']);
    if (k === 'scatter' || k === 'bubble' || k === 'interactive-brush' || k === 'hexbin' || k === 'contour' || k === 'voronoi' || k === 'delaunay') return hashPick(item.id, ['penguins', 'iris', 'stars_hr', 'world_nations', 'mtcars', 'faithful', 'wine', 'crabs']);
    if (k === 'bar' || k === 'barh' || k === 'lollipop' || k === 'dot-plot') return hashPick(item.id, ['mpg', 'global_brands', 'salaries', 'us_states_geo', 'insectsprays']);
    if (k === 'grouped-bar' || k === 'stacked-bar' || k === 'marimekko') return hashPick(item.id, ['titanic', 'toothgrowth', 'penguins', 'mpg']);
    if (k === 'diverging-bar') return hashPick(item.id, ['us_states_geo', 'usarrests', 'anorexia']);
    if (k === 'heatmap') return hashPick(item.id, ['wine', 'mtcars', 'pima', 'crabs']);
    if (k === 'spiral' || k === 'gear' || k === 'orbit' || k === 'essay') return hashPick(item.id, ['penguins', 'faithful', 'iris', 'mtcars']);
    return 'penguins';
  }

  function resolveCols(prof, item, preset) {
    const num = prof.numericCols;
    const cat = prof.catCols;
    const p = preset && preset.key === prof.key ? preset : {};
    const nonCoordNum = num.filter(c => !/^(Lat|Lon|Hedef_Lat|Hedef_Lon)$/i.test(c));
    const numPool = nonCoordNum.length ? nonCoordNum : num;
    const xCol = p.x && prof.headers.includes(p.x) ? p.x : (numPool[0] || prof.headers[0]);
    const yCol = p.y && prof.headers.includes(p.y) ? p.y : (numPool[1] || numPool[0] || prof.headers[1] || prof.headers[0]);
    const gCol = p.g && prof.headers.includes(p.g) ? p.g : (cat[0] || prof.headers[0]);
    const sizeCol = p.size && prof.headers.includes(p.size) ? p.size : (numPool[2] || numPool[1] || numPool[0]);
    const cols = p.cols ? p.cols.filter(c => prof.headers.includes(c)) : (numPool.length >= 3 ? numPool.slice(0, 5) : prof.headers.slice(0, 4));
    const c1 = p.c1 && prof.headers.includes(p.c1) ? p.c1 : (cat[0] || prof.headers[0]);
    const c2 = p.c2 && prof.headers.includes(p.c2) ? p.c2 : (cat[1] || cat[0] || prof.headers[1] || prof.headers[0]);
    const c3 = p.c3 && prof.headers.includes(p.c3) ? p.c3 : (cat[2] || cat[1] || cat[0]);
    const weightCol = p.weight && prof.headers.includes(p.weight)
      ? p.weight
      : (numPool.find(c => /(boyut|enerji|twh|agirlik|nufus|deger|byte)/i.test(c)) || null);
    return { xCol, yCol, gCol, sizeCol, cols, c1, c2, c3, weightCol };
  }

  function buildGeoStates(prof, valCol) {
    const byKey = {};
    prof.rows.forEach(r => {
      const kName = String(r.Eyalet || r[prof.headers[0]] || '').trim();
      const kAbbr = String(r.Kisaltma || '').trim();
      if (kName) byKey[kName] = r;
      if (kAbbr) byKey[kAbbr] = r;
    });
    const col = valCol || prof.numericCols.find(c => !/^(Lat|Lon)$/i.test(c)) || 'Murder';
    return US_STATES_GEO.map(st => {
      const r = byKey[st.name] || byKey[st.abbr] || {};
      const val = toNum(r[col]);
      const Murder = toNum(r.Murder);
      const Assault = toNum(r.Assault);
      const UrbanPop = toNum(r.UrbanPop);
      const Rape = toNum(r.Rape);
      const Issizlik = toNum(r.Issizlik_Orani);
      const Gelir = toNum(r.Medyan_Gelir_USD);
      const Nufus = toNum(r.Nufus_M);
      return {
        name: st.name,
        abbr: st.abbr,
        lon: st.lon,
        lat: st.lat,
        ax: st.ax,
        ay: st.ay,
        gx: st.gx,
        gy: st.gy,
        Murder: Number.isFinite(Murder) ? Murder : null,
        Assault: Number.isFinite(Assault) ? Assault : null,
        UrbanPop: Number.isFinite(UrbanPop) ? UrbanPop : null,
        Rape: Number.isFinite(Rape) ? Rape : null,
        Issizlik_Orani: Number.isFinite(Issizlik) ? Issizlik : null,
        Medyan_Gelir_USD: Number.isFinite(Gelir) ? Gelir : null,
        Nufus_M: Number.isFinite(Nufus) ? Nufus : null,
        val: Number.isFinite(val) ? val : (Number.isFinite(Issizlik) ? Issizlik : (Number.isFinite(Murder) ? Murder : 10)),
        row: r
      };
    });
  }

  function buildGeoData(prof, xCol, yCol, gCol) {
    const latCol = prof.headers.find(h => /^(Lat|Enlem)$/i.test(h));
    const lonCol = prof.headers.find(h => /^(Lon|Boylam)$/i.test(h));
    const dLatCol = prof.headers.find(h => /^Hedef_Lat$/i.test(h));
    const dLonCol = prof.headers.find(h => /^Hedef_Lon$/i.test(h));

    const geoPoints = [];
    const geoRoutes = [];
    if (latCol && lonCol) {
      prof.rows.forEach((r, idx) => {
        const lat = toNum(r[latCol]);
        const lon = toNum(r[lonCol]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const val = toNum(r[yCol]);
        const xVal = toNum(r[xCol]);
        const label = String(r[gCol] || r.Il || r.Eyalet || r.Ulke || r.IATA || r.Sehir || r.Bolge_Adi || `#${idx + 1}`);
        const abbr = String(r.Kisaltma || r.ISO3 || r.IATA || r.Plaka || '').slice(0, 4);
        const group = String(r.Bolge || r.Kita || r.Tektonik_Kusagi || '');
        geoPoints.push({
          label, abbr, group, lat, lon,
          val: Number.isFinite(val) ? val : 1,
          xVal: Number.isFinite(xVal) ? xVal : 1,
          row: r
        });
        if (dLatCol && dLonCol) {
          const dlat = toNum(r[dLatCol]);
          const dlon = toNum(r[dLonCol]);
          if (Number.isFinite(dlat) && Number.isFinite(dlon)) {
            geoRoutes.push({
              from: label,
              to: String(r.Hedef_IATA || 'Hedef'),
              lat1: lat, lon1: lon, lat2: dlat, lon2: dlon,
              val: Number.isFinite(val) ? val : 1
            });
          }
        }
      });
    }

    let geoScope = 'world';
    if (prof.key === 'turkiye_iller') {
      geoScope = 'turkey';
    } else if (prof.key === 'us_states_geo' || prof.key === 'usarrests' || prof.key === 'walmarts_growth') {
      geoScope = 'usa';
    } else if (geoPoints.length) {
      const lats = geoPoints.map(p => p.lat), lons = geoPoints.map(p => p.lon);
      const minLat = Math.min(...lats), maxLat = Math.max(...lats);
      const minLon = Math.min(...lons), maxLon = Math.max(...lons);
      if (minLat >= 35 && maxLat <= 43 && minLon >= 25 && maxLon <= 46) geoScope = 'turkey';
      else if (minLat >= 18 && maxLat <= 65 && minLon >= -165 && maxLon <= -65) geoScope = 'usa';
    }

    return { geoPoints, geoRoutes, geoScope };
  }

  function buildSeries(prof, xCol, yCol, gCol) {
    // 1. Gerçek OHLC finansal serisi (aapl_ohlc vb.)
    if (prof.headers.includes('Open') && prof.headers.includes('High') && prof.headers.includes('Low') && prof.headers.includes('Close')) {
      const col = prof.numericCols.includes(yCol) ? yCol : 'Close';
      const pts = prof.rows.map((r, i) => ({
        i,
        xLabel: String(r.Tarih || i + 1),
        y: toNum(r[col]) || 0,
        row: r
      }));
      const win = 8;
      pts.forEach((pt, idx) => {
        const slice = pts.slice(Math.max(0, idx - win + 1), idx + 1).map(p => p.y);
        const m = slice.reduce((a, b) => a + b, 0) / slice.length;
        const sd = Math.sqrt(slice.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, slice.length));
        pt.ma = m;
        pt.upper = m + 1.8 * sd;
        pt.lower = Math.max(0, m - 1.8 * sd);
      });
      const ohlc = prof.rows.map((r, i) => ({
        i,
        xLabel: String(r.Tarih || i + 1),
        open: toNum(r.Open) || 0,
        high: toNum(r.High) || 0,
        low: toNum(r.Low) || 0,
        close: toNum(r.Close) || 0,
        y: toNum(r.Close) || 0
      }));
      return { pts, ohlc, multiSeries: [], colName: col };
    }

    // 2. Çoklu Zaman Serisi (tech_stocks, industry_unemployment vb.)
    const timeCol = prof.headers.find(h => /^(Tarih|Yil|Month)$/i.test(h));
    if (timeCol && prof.catCols.includes(gCol) && gCol !== timeCol) {
      const byGroup = new Map();
      const timeOrder = [];
      const timeSeen = new Set();
      prof.rows.forEach(r => {
        const t = String(r[timeCol]);
        if (!timeSeen.has(t)) { timeSeen.add(t); timeOrder.push(t); }
      });
      if (timeOrder.length >= 4 && timeOrder.length < prof.rows.length) {
        prof.rows.forEach(r => {
          const grp = String(r[gCol] ?? 'Seri');
          if (!byGroup.has(grp)) byGroup.set(grp, new Map());
          const v = toNum(r[yCol]);
          if (Number.isFinite(v)) byGroup.get(grp).set(String(r[timeCol]), v);
        });
        if (byGroup.size >= 2 && byGroup.size <= 10) {
          const multiSeries = [];
          byGroup.forEach((tMap, name) => {
            const pts = timeOrder.map((t, i) => ({
              i,
              xLabel: t,
              y: tMap.has(t) ? tMap.get(t) : 0
            }));
            multiSeries.push({ name, pts });
          });
          const pts = multiSeries[0].pts.map((p, i) => ({
            ...p,
            ma: p.y,
            upper: p.y * 1.08,
            lower: p.y * 0.92
          }));
          return { pts, ohlc: [], multiSeries, colName: yCol, timeCol };
        }
      }
    }

    // 3. Airquality klasik zaman serisi
    if (prof.key === 'airquality') {
      const rows = prof.rows;
      const col = prof.numericCols.includes(yCol) ? yCol : 'Ozone';
      const months = { '5': 'May', '6': 'Haz', '7': 'Tem', '8': 'Ağu', '9': 'Eyl' };
      const pts = rows.map((r, i) => {
        const v = toNum(r[col]);
        const temp = toNum(r.Temp);
        const wind = toNum(r.Wind);
        const solar = toNum(r['Solar.R']);
        const ozone = toNum(r.Ozone);
        const m = months[String(r.Month)] || `M${r.Month}`;
        return { i, xLabel: `${m} ${((i % 28) + 1)}`, y: Number.isFinite(v) ? v : 0, Temp: temp, Wind: wind, Solar: solar, Ozone: ozone, row: r };
      });
      const win = 10;
      pts.forEach((pt, idx) => {
        const slice = pts.slice(Math.max(0, idx - win + 1), idx + 1).map(p => p.y);
        const m = slice.reduce((a, b) => a + b, 0) / slice.length;
        const sd = Math.sqrt(slice.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, slice.length));
        pt.ma = m;
        pt.upper = m + 1.8 * sd;
        pt.lower = Math.max(0, m - 1.8 * sd);
      });
      const ohlc = [];
      for (let i = 0; i < pts.length; i += 5) {
        const chunk = pts.slice(i, i + 5);
        if (!chunk.length) continue;
        const ys = chunk.map(c => c.y);
        ohlc.push({
          i: ohlc.length, xLabel: chunk[0].xLabel,
          open: ys[0], close: ys[ys.length - 1],
          high: Math.max(...ys), low: Math.min(...ys), y: ys[ys.length - 1]
        });
      }
      return { pts, ohlc, multiSeries: [], colName: col };
    }

    // 4. Genel sıralı seri
    const numC = prof.numericCols.slice(0, 4);
    const pts = prof.rows.slice(0, 80).map((r, i) => ({
      i,
      xLabel: String(r[timeCol || gCol] || i + 1),
      y: toNum(r[yCol]) || 0,
      ma: toNum(r[xCol]) || 0,
      upper: (toNum(r[yCol]) || 0) * 1.12,
      lower: (toNum(r[yCol]) || 0) * 0.88,
      row: r
    }));
    const ohlc = pts.slice(0, 24).map((p, i) => ({
      i, xLabel: p.xLabel, open: p.ma || p.y * 0.96, close: p.y,
      high: Math.max(p.ma || p.y, p.y) * 1.05, low: Math.min(p.ma || p.y, p.y) * 0.94, y: p.y
    }));
    return { pts, ohlc, multiSeries: [], colName: yCol, multiCols: numC };
  }

  function buildHierarchy(prof, c1, c2, c3, weightCol) {
    const root = { name: prof.shortTitle, value: 0, children: [] };
    const m1 = new Map();
    prof.rows.forEach(r => {
      const k1 = String(r[c1] ?? 'Diğer');
      const k2 = String(r[c2] ?? 'Alt');
      const k3 = String(r[c3] ?? k2);
      const w = weightCol ? Math.max(1, toNum(r[weightCol]) || 1) : 1;
      if (!m1.has(k1)) m1.set(k1, new Map());
      const m2 = m1.get(k1);
      if (!m2.has(k2)) m2.set(k2, new Map());
      const m3 = m2.get(k2);
      m3.set(k3, (m3.get(k3) || 0) + w);
    });
    m1.forEach((m2, k1) => {
      const n1 = { name: k1, value: 0, children: [] };
      m2.forEach((m3, k2) => {
        const n2 = { name: k2, value: 0, children: [] };
        m3.forEach((cnt, k3) => {
          n2.children.push({ name: k3, value: Math.round(cnt) });
          n2.value += cnt;
        });
        n2.value = Math.round(n2.value);
        n1.children.push(n2);
        n1.value += n2.value;
      });
      n1.value = Math.round(n1.value);
      root.children.push(n1);
      root.value += n1.value;
    });
    root.value = Math.round(root.value);
    return root;
  }

  function buildSankey(prof, c1, c2, c3, weightCol) {
    const nodes = [];
    const nodeIdx = new Map();
    const addNode = (stage, label) => {
      const key = `${stage}:${label}`;
      if (!nodeIdx.has(key)) {
        nodeIdx.set(key, nodes.length);
        nodes.push({ id: nodes.length, stage, label: String(label), total: 0 });
      }
      return nodeIdx.get(key);
    };
    const linkMap12 = new Map();
    const linkMap23 = new Map();
    prof.rows.forEach(r => {
      const s1 = String(r[c1] ?? 'G1');
      const s2 = String(r[c2] ?? 'G2');
      const s3 = String(r[c3] ?? 'G3');
      const w = weightCol ? Math.max(1, toNum(r[weightCol]) || 1) : 1;
      const i1 = addNode(0, s1);
      const i2 = addNode(1, s2);
      const i3 = addNode(2, s3);
      nodes[i1].total += w; nodes[i2].total += w; nodes[i3].total += w;
      const k12 = `${i1}->${i2}`;
      const k23 = `${i2}->${i3}`;
      linkMap12.set(k12, (linkMap12.get(k12) || 0) + w);
      linkMap23.set(k23, (linkMap23.get(k23) || 0) + w);
    });
    nodes.forEach(n => { n.total = Math.round(n.total); });
    const links = [];
    linkMap12.forEach((v, k) => {
      const [s, t] = k.split('->').map(Number);
      links.push({ source: s, target: t, value: Math.round(v) });
    });
    if (c3 !== c2 && c3 !== c1) {
      linkMap23.forEach((v, k) => {
        const [s, t] = k.split('->').map(Number);
        links.push({ source: s, target: t, value: Math.round(v) });
      });
    }
    return { nodes, links, stages: [c1, c2, c3] };
  }

  function buildNetwork(prof) {
    if (!prof.headers.includes('Kaynak_Dugum') || !prof.headers.includes('Hedef_Dugum')) return null;
    const nodeMap = new Map();
    const links = [];
    const addNode = (name, grp) => {
      if (!nodeMap.has(name)) {
        nodeMap.set(name, { id: nodeMap.size, label: name, group: grp || 'Genel', degree: 0, totalWeight: 0 });
      }
      return nodeMap.get(name);
    };
    prof.rows.forEach(r => {
      const srcName = String(r.Kaynak_Dugum || '').trim();
      const dstName = String(r.Hedef_Dugum || '').trim();
      if (!srcName || !dstName) return;
      const w = Math.max(1, toNum(r.Baglanti_Agirligi) || 1);
      const n1 = addNode(srcName, String(r.Grup || ''));
      const n2 = addNode(dstName, String(r.Hedef_Grup || r.Grup || ''));
      n1.degree++; n2.degree++;
      n1.totalWeight += w; n2.totalWeight += w;
      links.push({ source: n1.id, target: n2.id, weight: w });
    });
    const nodes = Array.from(nodeMap.values());
    const groups = [...new Set(nodes.map(n => n.group))];
    return { nodes, links, groups };
  }

  function buildCorrelationMatrix(prof, cols) {
    const numPool = prof.numericCols.filter(c => !/^(Lat|Lon|Hedef_Lat|Hedef_Lon)$/i.test(c));
    const useCols = (cols && cols.length >= 3 ? cols : (numPool.length >= 3 ? numPool : prof.numericCols)).slice(0, 7);
    const colVecs = useCols.map(c => prof.rows.map(r => toNum(r[c])));
    const values = [];
    for (let i = 0; i < useCols.length; i++) {
      const row = [];
      for (let j = 0; j < useCols.length; j++) {
        row.push(i === j ? 1 : pearsonR(colVecs[i], colVecs[j]));
      }
      values.push(row);
    }
    return { labels: useCols, values };
  }

  function getActiveDataset() {
    if (typeof globalThis !== 'undefined' && globalThis.IAYB && typeof globalThis.IAYB.getActiveDataset === 'function') {
      const a = globalThis.IAYB.getActiveDataset();
      if (a && Array.isArray(a.rows) && a.rows.length > 0) return a;
    }
    return null;
  }

  function profileActiveDataset() {
    const active = getActiveDataset();
    if (!active) return null;
    const headers = Array.isArray(active.headers) && active.headers.length
      ? active.headers
      : Object.keys(active.rows[0] || {});
    const numericCols = [];
    const catCols = [];
    const profMap = new Map();
    if (Array.isArray(active.profiles)) {
      active.profiles.forEach(p => profMap.set(p.name, p));
    }
    headers.forEach(h => {
      const mp = profMap.get(h);
      if (mp && typeof mp.isNumeric === 'boolean') {
        if (mp.isNumeric) numericCols.push(h);
        else catCols.push(h);
        return;
      }
      let numOk = 0, nonEmpty = 0;
      const uniq = new Set();
      for (let i = 0; i < active.rows.length; i++) {
        const raw = active.rows[i][h];
        if (raw === null || raw === undefined || raw === '') continue;
        nonEmpty++;
        uniq.add(String(raw));
        if (Number.isFinite(toNum(raw))) numOk++;
      }
      if (nonEmpty > 0 && numOk / nonEmpty >= 0.85 && uniq.size > 4) {
        numericCols.push(h);
      } else {
        catCols.push(h);
      }
    });
    return {
      key: '__ACTIVE__',
      isActive: true,
      title: active.title || 'Aktif Yüklenen Verim',
      shortTitle: String(active.title || 'Aktif Veri').replace(/\s*\([^)]*\)\s*$/, ''),
      n: active.rows.length,
      headers,
      rows: active.rows,
      numericCols,
      catCols
    };
  }

  function resolveBinding(item, overrideSampleKey, colOverrides) {
    let prof = null;
    let sampleKey = null;
    if (overrideSampleKey === '__ACTIVE__') {
      prof = profileActiveDataset();
      sampleKey = '__ACTIVE__';
    }
    if (!prof) {
      sampleKey = pickDefaultSampleKey(item, overrideSampleKey === '__ACTIVE__' ? null : overrideSampleKey);
      prof = profileSample(sampleKey) || profileSample('penguins');
    }
    const preset = sampleKey === '__ACTIVE__' ? null : PRESETS[item.id];
    const resolved = resolveCols(prof, item, preset);
    let { xCol, yCol, gCol, sizeCol, cols, c1, c2, c3, weightCol } = resolved;
    if (colOverrides && typeof colOverrides === 'object') {
      if (colOverrides.x && prof.headers.includes(colOverrides.x)) xCol = colOverrides.x;
      if (colOverrides.y && prof.headers.includes(colOverrides.y)) yCol = colOverrides.y;
      if (colOverrides.g && prof.headers.includes(colOverrides.g)) {
        gCol = colOverrides.g;
        c1 = colOverrides.g;
      }
      if (colOverrides.x && prof.headers.includes(colOverrides.x) && prof.catCols.includes(colOverrides.x)) {
        c2 = colOverrides.x;
      }
    }

    const points = [];
    for (let i = 0; i < prof.rows.length; i++) {
      const r = prof.rows[i];
      const xv = toNum(r[xCol]);
      const yv = toNum(r[yCol]);
      if (!Number.isFinite(xv) && !Number.isFinite(yv)) continue;
      points.push({
        x: Number.isFinite(xv) ? xv : i + 1,
        y: Number.isFinite(yv) ? yv : (Number.isFinite(xv) ? xv : i + 1),
        g: String(r[gCol] ?? 'Tümü'),
        size: Math.abs(toNum(r[sizeCol])) || 1,
        label: String(r[prof.catCols[0]] || r[prof.headers[0]] || `#${i + 1}`),
        row: r
      });
    }

    const groupMap = new Map();
    points.forEach(pt => {
      if (!groupMap.has(pt.g)) groupMap.set(pt.g, []);
      groupMap.get(pt.g).push(pt.x);
    });
    const groups = [];
    groupMap.forEach((vals, name) => {
      if (groups.length < 8) {
        groups.push({ name, values: vals, q: quantiles(vals), kde: computeKDE(vals, 34) });
      }
    });
    if (!groups.length) {
      groups.push({ name: xCol, values: [1, 2, 3], q: quantiles([1, 2, 3]), kde: computeKDE([1, 2, 3]) });
    }

    const barMap = new Map();
    prof.rows.forEach(r => {
      const k = String(r[gCol] ?? r[c1] ?? 'Diğer');
      const v = toNum(r[yCol]);
      if (!barMap.has(k)) barMap.set(k, { sum: 0, count: 0, sub: new Map() });
      const b = barMap.get(k);
      b.count++;
      if (Number.isFinite(v)) b.sum += v;
      const sk = String(r[c2] ?? 'Alt');
      b.sub.set(sk, (b.sub.get(sk) || 0) + 1);
    });
    const bars = [];
    barMap.forEach((b, label) => {
      const meanVal = b.sum !== 0 ? b.sum / b.count : b.count;
      const subs = [];
      b.sub.forEach((cnt, sk) => subs.push({ key: sk, count: cnt }));
      bars.push({ label, count: b.count, mean: meanVal, value: prof.numericCols.includes(yCol) && b.sum !== 0 ? meanVal : b.count, subs });
    });
    bars.sort((a, b) => b.value - a.value);

    const seriesData = buildSeries(prof, xCol, yCol, gCol);
    const tree = buildHierarchy(prof, c1, c2, c3, weightCol);
    const sankey = buildSankey(prof, c1, c2, c3, weightCol);
    const network = buildNetwork(prof);
    const matrix = buildCorrelationMatrix(prof, cols);
    const usaProf = (sampleKey === 'us_states_geo' || sampleKey === 'usarrests') ? prof : (profileSample('us_states_geo') || profileSample('usarrests') || prof);
    const geoStates = buildGeoStates(usaProf, (sampleKey === 'us_states_geo' || sampleKey === 'usarrests') ? yCol : 'Issizlik_Orani');
    const geo = buildGeoData(prof, xCol, yCol, gCol);

    const colsSummary = [xCol, yCol !== xCol ? yCol : null, gCol && gCol !== xCol ? gCol : null].filter(Boolean).slice(0, 3).join(' · ');

    return {
      sampleKey: prof.key,
      isActive: Boolean(prof.isActive),
      sampleTitle: prof.title,
      shortTitle: prof.shortTitle,
      n: prof.n,
      headers: prof.headers,
      numericCols: prof.numericCols,
      catCols: prof.catCols,
      subtitle: `${prof.title} (n = ${prof.n}) — ${colsSummary}`,
      colsSummary,
      xCol, yCol, gCol, sizeCol, cols, c1, c2, c3, weightCol,
      points,
      groups,
      bars: bars.slice(0, 14),
      seriesData,
      tree,
      sankey,
      network,
      matrix,
      geoStates,
      geoPoints: geo.geoPoints,
      geoRoutes: geo.geoRoutes,
      geoScope: geo.geoScope,
      turkeyPoly: TURKEY_POLY,
      usaPoly: USA_POLY,
      worldPolys: WORLD_POLYS,
      worldCities: WORLD_CITIES,
      previewHeaders: prof.headers.slice(0, 7),
      previewRows: prof.rows.slice(0, 5)
    };
  }

  function getCompatibleDatasets(item) {
    const samples = getSamples();
    const keys = Object.keys(samples);
    const k = item.kind;
    const defaultKey = pickDefaultSampleKey(item);
    let filteredKeys;
    if (item.category === 'Maps' || k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection') {
      filteredKeys = GEO_SAMPLE_KEYS.filter(x => samples[x]);
    } else if (k === 'splom' || k === 'radar' || k === 'chord') {
      filteredKeys = keys.filter(x => (profileSample(x)?.numericCols.length || 0) >= 3);
    } else if (k === 'treemap' || k === 'sunburst' || k === 'icicle' || k === 'circle-pack' || k === 'indented-tree' || k === 'sankey' || k === 'marimekko') {
      filteredKeys = keys.filter(x => (profileSample(x)?.catCols.length || 0) >= 2);
    } else {
      filteredKeys = keys.slice();
    }
    if (!filteredKeys.includes(defaultKey) && samples[defaultKey]) {
      filteredKeys.unshift(defaultKey);
    } else {
      filteredKeys = [defaultKey, ...filteredKeys.filter(x => x !== defaultKey)];
    }
    const list = filteredKeys.map(x => ({
      key: x,
      title: samples[x].title,
      n: samples[x].rows.length,
      recommended: x === defaultKey
    }));
    const active = getActiveDataset();
    if (active) {
      list.unshift({
        key: '__ACTIVE__',
        title: `Aktif Yüklenen Verim (${active.title})`,
        n: active.rows.length,
        isActive: true
      });
    }
    return list;
  }

  function generateRealChartCode(item, b) {
    const k = item.kind;
    const ttl = item.titleTR;
    const ds = b.sampleKey;
    const x = b.xCol;
    const y = b.yCol;
    const g = b.gCol;
    let rCode = '';
    let pyCode = '';

    if (item.category === 'Maps' || k === 'choropleth' || k === 'spike-map' || k === 'cartogram' || k === 'bubble-map' || k === 'geo-projection') {
      if (b.geoRoutes && b.geoRoutes.length) {
        rCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'library(ggplot2); library(maps)',
          'dunya <- map_data("world")',
          'ggplot() + geom_polygon(data = dunya, aes(long, lat, group = group), fill = "#E2E8F0", colour = "#CBD5E1", linewidth = 0.2) +',
          `  geom_curve(data = veri, aes(x = Lon, y = Lat, xend = Hedef_Lon, yend = Hedef_Lat), curvature = 0.22, colour = "#4E79A7", alpha = 0.55) +`,
          `  geom_point(data = veri, aes(Lon, Lat, size = ${y}), colour = "#F28E2B", alpha = 0.85) +`,
          `  labs(title = "${ttl}", subtitle = "${b.sampleTitle}") + theme_void()`
        ].join('\n');
        pyCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'import plotly.express as px',
          `fig = px.scatter_geo(veri, lat="Lat", lon="Lon", size="${y}", hover_name="${g}", title="${ttl}")`,
          'fig.show()'
        ].join('\n');
      } else if (b.geoScope === 'turkey' || b.geoScope === 'world') {
        const reg = b.geoScope === 'turkey' ? 'world("Turkey")' : 'world';
        rCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'library(ggplot2); library(maps)',
          `harita <- map_data(${reg === 'world' ? '"world"' : '"world", region = "Turkey"'})`,
          'ggplot() + geom_polygon(data = harita, aes(long, lat, group = group), fill = "#F1F5F9", colour = "#94A3B8", linewidth = 0.3) +',
          `  geom_point(data = veri, aes(Lon, Lat, size = ${y}, colour = ${y}), alpha = 0.82) +`,
          `  scale_colour_viridis_c(option = "mako") + coord_quickmap() + labs(title = "${ttl}", subtitle = "${b.sampleTitle}") + theme_void()`
        ].join('\n');
        pyCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'import plotly.express as px',
          `fig = px.scatter_geo(veri, lat="Lat", lon="Lon", color="${y}", size="${y}", hover_name="${g}", scope="${b.geoScope === 'turkey' ? 'europe' : 'world'}", title="${ttl}")`,
          'fig.show()'
        ].join('\n');
      } else {
        rCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'library(ggplot2); library(maps)',
          'us_map <- map_data("state")',
          `veri$region <- tolower(veri$${b.gCol || 'Eyalet'})`,
          'm <- merge(us_map, veri, by = "region")',
          `ggplot(m, aes(long, lat, group = group, fill = ${y})) + geom_polygon(colour = "white", linewidth = 0.2) +`,
          `  scale_fill_viridis_c(option = "mako") + coord_map("albers", 39, 45) + labs(title = "${ttl}", subtitle = "${b.sampleTitle}") + theme_void()`
        ].join('\n');
        pyCode = [
          `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
          'import plotly.express as px',
          `fig = px.choropleth(veri, locations="${b.headers.includes('Kisaltma') ? 'Kisaltma' : (b.gCol || 'Eyalet')}", locationmode="USA-states", color="${y}", scope="usa", title="${ttl}", color_continuous_scale="YlGnBu")`,
          'fig.show()'
        ].join('\n');
      }
    } else if (k === 'scatter' || k === 'bubble' || k === 'interactive-brush' || k === 'hexbin' || k === 'contour' || k === 'voronoi' || k === 'delaunay') {
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(ggplot2)',
        `ggplot(veri, aes(x = ${x}, y = ${y}, colour = factor(${g}))) +`,
        k === 'contour'
          ? '  geom_density_2d_filled(alpha = 0.75) + geom_point(size = 1.4, alpha = 0.7) +'
          : k === 'hexbin'
            ? '  geom_hex(bins = 18) + scale_fill_viridis_c(option = "mako") +'
            : `  geom_point(${k === 'bubble' ? `aes(size = ${b.sizeCol}), ` : ''}alpha = 0.82, size = 2.6) +`,
        '  scale_colour_brewer(palette = "Set2") +',
        `  labs(title = "${ttl}", subtitle = "${b.sampleTitle}", x = "${x}", y = "${y}", colour = "${g}") +`,
        '  theme_minimal(base_size = 12)'
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import pandas as pd, seaborn as sns, matplotlib.pyplot as plt',
        'sns.set_theme(style="whitegrid")',
        k === 'hexbin'
          ? `plt.hexbin(veri["${x}"], veri["${y}"], gridsize=18, cmap="YlGnBu")`
          : `sns.scatterplot(data=veri, x="${x}", y="${y}", hue="${g}"${k === 'bubble' ? `, size="${b.sizeCol}"` : ''}, alpha=0.85)`,
        `plt.title("${ttl} — ${b.sampleTitle}")`,
        'plt.tight_layout(); plt.show()'
      ].join('\n');
    } else if (k === 'boxplot' || k === 'violin' || k === 'ridgeline' || k === 'beeswarm' || k === 'histogram' || k === 'kde' || k === 'qq') {
      const geom = k === 'boxplot' ? 'geom_boxplot(width = 0.55, alpha = 0.8)'
        : k === 'violin' ? 'geom_violin(trim = FALSE, alpha = 0.75) + geom_boxplot(width = 0.14, fill = "white")'
          : k === 'histogram' ? 'geom_histogram(bins = 22, colour = "white", alpha = 0.85)'
            : k === 'kde' ? 'geom_density(alpha = 0.45, linewidth = 1.1)'
              : k === 'qq' ? `stat_qq(aes(sample = ${x}), colour = "#4E79A7") + stat_qq_line(aes(sample = ${x}), colour = "#E15759")`
                : 'geom_jitter(width = 0.18, alpha = 0.75, size = 2)';
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(ggplot2)',
        k === 'qq' ? 'ggplot(veri) +' : (k === 'histogram' || k === 'kde' ? `ggplot(veri, aes(x = ${x}, fill = factor(${g}))) +` : `ggplot(veri, aes(x = factor(${g}), y = ${x}, fill = factor(${g}))) +`),
        `  ${geom} +`,
        `  labs(title = "${ttl}", subtitle = "${b.sampleTitle}") + theme_minimal(base_size = 12)`
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import pandas as pd, seaborn as sns, matplotlib.pyplot as plt',
        'from scipy import stats',
        k === 'qq'
          ? `stats.probplot(veri["${x}"].dropna(), dist="norm", plot=plt)`
          : k === 'histogram' || k === 'kde'
            ? `sns.histplot(data=veri, x="${x}", kde=True, color="#4E79A7")`
            : `sns.${k === 'violin' ? 'violinplot' : k === 'beeswarm' ? 'swarmplot' : 'boxplot'}(data=veri, x="${g}", y="${x}", palette="tab10")`,
        `plt.title("${ttl} — ${b.sampleTitle}"); plt.tight_layout(); plt.show()`
      ].join('\n');
    } else if (k === 'treemap' || k === 'sunburst' || k === 'icicle' || k === 'circle-pack' || k === 'indented-tree' || k === 'sankey') {
      const wExpr = b.weightCol ? `wt = ${b.weightCol}` : '';
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(dplyr); library(treemap)',
        `ozet <- veri %>% count(${b.c1}, ${b.c2}, ${b.c3}${wExpr ? ', ' + wExpr : ''})`,
        `treemap(ozet, index = c("${b.c1}", "${b.c2}", "${b.c3}"), vSize = "n", title = "${ttl} (${ds})")`
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import plotly.express as px',
        b.weightCol
          ? `ozet = veri.groupby(["${b.c1}", "${b.c2}", "${b.c3}"])["${b.weightCol}"].sum().reset_index(name="n")`
          : `ozet = veri.groupby(["${b.c1}", "${b.c2}", "${b.c3}"]).size().reset_index(name="n")`,
        `fig = px.${k === 'sunburst' ? 'sunburst' : k === 'icicle' ? 'icicle' : 'treemap'}(ozet, path=["${b.c1}", "${b.c2}", "${b.c3}"], values="n", title="${ttl}")`,
        'fig.show()'
      ].join('\n');
    } else if (b.network) {
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(igraph); library(ggraph)',
        'g <- graph_from_data_frame(veri[, c("Kaynak_Dugum", "Hedef_Dugum", "Baglanti_Agirligi")], directed = FALSE)',
        `ggraph(g, layout = "fr") + geom_edge_link(aes(width = Baglanti_Agirligi), alpha = 0.45) + geom_node_point(size = 4, colour = "#4E79A7") + geom_node_text(aes(label = name), repel = TRUE, size = 3) + theme_void()`
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import networkx as nx, matplotlib.pyplot as plt',
        'G = nx.from_pandas_edgelist(veri, "Kaynak_Dugum", "Hedef_Dugum", edge_attr="Baglanti_Agirligi")',
        'pos = nx.spring_layout(G, seed=42)',
        `nx.draw_networkx(G, pos, node_color="#4E79A7", node_size=140, font_size=7, edge_color="#94A3B8"); plt.title("${ttl}"); plt.show()`
      ].join('\n');
    } else if (k === 'chord' || k === 'force' || k === 'arc' || k === 'edge-bundling' || k === 'splom' || k === 'radar') {
      const colListR = b.cols.map(c => `"${c}"`).join(', ');
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(ggplot2)',
        `secili <- veri[, c(${colListR})]`,
        'kor <- cor(secili, use = "complete.obs")',
        'print(round(kor, 3))'
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import seaborn as sns, matplotlib.pyplot as plt',
        `cols = [${colListR}]`,
        k === 'splom'
          ? `sns.pairplot(veri[cols + ["${g}"]], hue="${g}", corner=True)`
          : 'sns.heatmap(veri[cols].corr(), annot=True, cmap="vlag", center=0)',
        `plt.suptitle("${ttl} — ${b.sampleTitle}"); plt.show()`
      ].join('\n');
    } else {
      rCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'library(ggplot2)',
        `ggplot(veri, aes(x = factor(${g}), y = ${y}, fill = factor(${g}))) +`,
        '  stat_summary(fun = mean, geom = "col", width = 0.65) +',
        `  labs(title = "${ttl}", subtitle = "${b.sampleTitle}", x = "${g}", y = "${y}") + theme_minimal(base_size = 12)`
      ].join('\n');
      pyCode = [
        `# Kamgouz — ${ttl} | Veri: ${b.sampleTitle} (n = ${b.n})`,
        'import seaborn as sns, matplotlib.pyplot as plt',
        `sns.barplot(data=veri, x="${g}", y="${y}", palette="tab10", errorbar="sd")`,
        `plt.title("${ttl} — ${b.sampleTitle}"); plt.xticks(rotation=25); plt.tight_layout(); plt.show()`
      ].join('\n');
    }

    return { rCode, pyCode };
  }

  return {
    US_STATES_GEO,
    WORLD_POLYS,
    TURKEY_POLY,
    USA_POLY,
    WORLD_CITIES,
    resolveBinding,
    getCompatibleDatasets,
    generateRealChartCode,
    quantiles,
    normInv
  };
});
