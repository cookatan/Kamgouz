/* ============================================================================
 * Kamgouz — Betimsel ve Sağlam (Robust) İstatistikler + Sıralama Yardımcıları
 * ----------------------------------------------------------------------------
 * İST155, İST347 (Bölüm 7) ve Sağlam İstatistik ders notları uyumlu.
 * Saf JavaScript (DOM bağımsız).
 * ============================================================================ */
(function (root, factory) {
  const deps = (typeof module === 'object' && module.exports)
    ? require('./distributions.js')
    : root.IAYB.dist;
  const api = factory(deps);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.desc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist) {
  'use strict';

  function cleanNumeric(arr) {
    const out = [];
    let missing = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v === null || v === undefined || v === '' || (typeof v === 'number' && !Number.isFinite(v))) {
        missing++;
        continue;
      }
      const num = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'));
      if (Number.isFinite(num)) out.push(num);
      else missing++;
    }
    return { values: out, missing };
  }

  function sum(arr) {
    let s = 0;
    for (let i = 0; i < arr.length; i++) s += arr[i];
    return s;
  }

  function mean(arr) {
    if (!arr.length) return NaN;
    return sum(arr) / arr.length;
  }

  function variance(arr, ddof) {
    const d = typeof ddof === 'number' ? ddof : 1;
    if (arr.length <= d) return NaN;
    const m = mean(arr);
    let ss = 0;
    for (let i = 0; i < arr.length; i++) {
      const diff = arr[i] - m;
      ss += diff * diff;
    }
    return ss / (arr.length - d);
  }

  function sd(arr, ddof) {
    return Math.sqrt(variance(arr, ddof));
  }

  // R Tip 7 nicelik (quantile) hesabı: h = (n - 1) * p + 1
  function quantileSorted(sorted, p) {
    const n = sorted.length;
    if (!n) return NaN;
    if (p <= 0) return sorted[0];
    if (p >= 1) return sorted[n - 1];
    const h = (n - 1) * p;
    const lo = Math.floor(h);
    const hi = Math.ceil(h);
    return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
  }

  function quantile(arr, p) {
    const sorted = arr.slice().sort((a, b) => a - b);
    return quantileSorted(sorted, p);
  }

  function median(arr) {
    return quantile(arr, 0.5);
  }

  function trimmedMean(arr, trim) {
    if (!arr.length) return NaN;
    const t = typeof trim === 'number' ? trim : 0.05;
    const sorted = arr.slice().sort((a, b) => a - b);
    const k = Math.floor(sorted.length * t);
    const sliced = sorted.slice(k, sorted.length - k);
    return sliced.length ? mean(sliced) : mean(sorted);
  }

  function mad(arr) {
    if (!arr.length) return NaN;
    const med = median(arr);
    const absDev = arr.map(v => Math.abs(v - med));
    // R mad() varsayılanı: normal dağılımla tutarlılık için 1.4826 katsayısı
    return 1.4826 * median(absDev);
  }

  function covariance(x, y) {
    const n = Math.min(x.length, y.length);
    if (n < 2) return NaN;
    const mx = mean(x);
    const my = mean(y);
    let s = 0;
    for (let i = 0; i < n; i++) s += (x[i] - mx) * (y[i] - my);
    return s / (n - 1);
  }

  // Eşit değerlere (ties) ortalama sıra veren ranking fonksiyonu
  function rankData(arr) {
    const n = arr.length;
    const indexed = arr.map((v, i) => ({ v, i }));
    indexed.sort((a, b) => a.v - b.v);
    const ranks = new Array(n);
    const tieSizes = [];
    let i = 0;
    while (i < n) {
      let j = i;
      while (j + 1 < n && indexed[j + 1].v === indexed[i].v) j++;
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[indexed[k].i] = avgRank;
      const t = j - i + 1;
      if (t > 1) tieSizes.push(t);
      i = j + 1;
    }
    return { ranks, tieSizes };
  }

  function tieCorrectionSum(tieSizes) {
    let s = 0;
    for (let i = 0; i < tieSizes.length; i++) {
      const t = tieSizes[i];
      s += t * t * t - t;
    }
    return s;
  }

  function summary(rawArr) {
    const { values, missing } = cleanNumeric(rawArr);
    const n = values.length;
    if (!n) {
      return {
        n: 0, missing, mean: NaN, trimmedMean: NaN, sd: NaN, variance: NaN, se: NaN,
        min: NaN, q1: NaN, median: NaN, q3: NaN, max: NaN, iqr: NaN, mad: NaN,
        cv: NaN, skewness: NaN, skewnessSE: NaN, skewnessP: NaN,
        kurtosis: NaN, kurtosisSE: NaN, kurtosisP: NaN,
        outliersTukey: [], outlierIndicesTukey: [],
        outliersZ: [], outlierIndicesZ: [],
        lowerFence: NaN, upperFence: NaN
      };
    }

    const sorted = values.slice().sort((a, b) => a - b);
    const m = mean(values);
    const v = n > 1 ? variance(values, 1) : 0;
    const s = Math.sqrt(v);
    const se = n > 1 ? s / Math.sqrt(n) : 0;
    const q1 = quantileSorted(sorted, 0.25);
    const med = quantileSorted(sorted, 0.5);
    const q3 = quantileSorted(sorted, 0.75);
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    const madVal = 1.4826 * median(values.map(x => Math.abs(x - med)));
    const cv = m !== 0 ? s / Math.abs(m) : NaN;

    // İST347 s.112 — Çarpıklık (skewness) & Fazlalık Basıklığı (excess kurtosis)
    let m3 = 0;
    let m4 = 0;
    for (let i = 0; i < n; i++) {
      const d = values[i] - m;
      const d2 = d * d;
      m3 += d2 * d;
      m4 += d2 * d2;
    }
    m3 /= n;
    m4 /= n;
    const popVar = n > 0 ? values.reduce((acc, x) => acc + (x - m) * (x - m), 0) / n : 0;
    const popSd = Math.sqrt(popVar);
    const skewness = popSd > 0 ? m3 / Math.pow(popSd, 3) : 0;
    const kurtosis = popSd > 0 ? m4 / (popVar * popVar) - 3 : 0;
    const skewnessSE = n >= 3 ? Math.sqrt(6 / n) : NaN;
    const kurtosisSE = n >= 4 ? Math.sqrt(24 / n) : NaN;
    const skewnessZ = Number.isFinite(skewnessSE) && skewnessSE > 0 ? skewness / skewnessSE : NaN;
    const kurtosisZ = Number.isFinite(kurtosisSE) && kurtosisSE > 0 ? kurtosis / kurtosisSE : NaN;
    const skewnessP = Number.isFinite(skewnessZ) ? 2 * (1 - dist.normalCDF(Math.abs(skewnessZ))) : NaN;
    const kurtosisP = Number.isFinite(kurtosisZ) ? 2 * (1 - dist.normalCDF(Math.abs(kurtosisZ))) : NaN;

    // Aykırı değerler — Tukey (1.5 * ÇAG) ve z-skoru (|z| > 3)
    const outliersTukey = [];
    const outlierIndicesTukey = [];
    const outliersZ = [];
    const outlierIndicesZ = [];
    for (let i = 0; i < n; i++) {
      const x = values[i];
      if (x < lowerFence || x > upperFence) {
        outliersTukey.push(x);
        outlierIndicesTukey.push(i);
      }
      if (s > 0 && Math.abs((x - m) / s) > 3) {
        outliersZ.push(x);
        outlierIndicesZ.push(i);
      }
    }

    return {
      n, missing,
      mean: m,
      trimmedMean: trimmedMean(values, 0.05),
      variance: v,
      sd: s,
      se,
      min: sorted[0],
      q1,
      median: med,
      q3,
      max: sorted[n - 1],
      iqr,
      mad: madVal,
      cv,
      skewness,
      skewnessSE,
      skewnessP,
      kurtosis,
      kurtosisSE,
      kurtosisP,
      lowerFence,
      upperFence,
      outliersTukey,
      outlierIndicesTukey,
      outliersZ,
      outlierIndicesZ
    };
  }

  function frequencyTable(arr) {
    const counts = new Map();
    let missing = 0;
    let total = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v === null || v === undefined || String(v).trim() === '') {
        missing++;
        continue;
      }
      const key = String(v).trim();
      counts.set(key, (counts.get(key) || 0) + 1);
      total++;
    }
    const rows = Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        count,
        pct: total > 0 ? (count / total) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count);
    return { rows, total, missing, nLevels: rows.length };
  }

  function buildContingencyTable(colA, colB) {
    const rowSet = new Set();
    const colSet = new Set();
    const pairs = [];
    for (let i = 0; i < Math.min(colA.length, colB.length); i++) {
      const a = colA[i];
      const b = colB[i];
      if (a === null || a === undefined || String(a).trim() === '' ||
          b === null || b === undefined || String(b).trim() === '') {
        continue;
      }
      const sa = String(a).trim();
      const sb = String(b).trim();
      rowSet.add(sa);
      colSet.add(sb);
      pairs.push([sa, sb]);
    }
    const rowLabels = Array.from(rowSet).sort((x, y) => x.localeCompare(y, 'tr'));
    const colLabels = Array.from(colSet).sort((x, y) => x.localeCompare(y, 'tr'));
    const rowIdx = new Map(rowLabels.map((l, i) => [l, i]));
    const colIdx = new Map(colLabels.map((l, i) => [l, i]));
    const matrix = rowLabels.map(() => new Array(colLabels.length).fill(0));
    for (let i = 0; i < pairs.length; i++) {
      matrix[rowIdx.get(pairs[i][0])][colIdx.get(pairs[i][1])]++;
    }
    return { rowLabels, colLabels, matrix, n: pairs.length };
  }

  return {
    cleanNumeric,
    sum,
    mean,
    variance,
    sd,
    quantileSorted,
    quantile,
    median,
    trimmedMean,
    mad,
    covariance,
    rankData,
    tieCorrectionSum,
    summary,
    frequencyTable,
    buildContingencyTable
  };
});
