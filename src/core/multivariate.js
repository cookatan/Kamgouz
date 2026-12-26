/* ============================================================================
 * Kamgouz — Çok Değişkenli Çözümleme Modülü
 * ----------------------------------------------------------------------------
 * - Temel Bileşenler Analizi (PCA) — Jacobi özdeğer-özvektör ayrışımı
 * - Hotelling T² / Tek Yönlü MANOVA — Wilks' Lambda & Pillai İz İstatistiği
 * - Hiyerarşik Kümeleme (Ward / Ortalama / Tam Bağlantı) & K-Means Kümeleme
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, tests;
  if (typeof module === 'object' && module.exports) {
    dist = require('./distributions.js');
    desc = require('./descriptive.js');
    tests = require('./tests.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
    tests = root.IAYB.tests;
  }
  const api = factory(dist, desc, tests);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.mv = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, tests) {
  'use strict';

  // Simetrik matris için Jacobi özdeğer ayrışımı
  function jacobiEigen(S) {
    const p = S.length;
    const A = S.map(r => r.slice());
    const V = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? 1 : 0)));
    for (let iter = 0; iter < 100 * p * p; iter++) {
      let maxVal = 0;
      let ip = 0, iq = 1;
      for (let i = 0; i < p; i++) {
        for (let j = i + 1; j < p; j++) {
          if (Math.abs(A[i][j]) > maxVal) {
            maxVal = Math.abs(A[i][j]);
            ip = i; iq = j;
          }
        }
      }
      if (maxVal < 1e-11) break;
      const app = A[ip][ip];
      const aqq = A[iq][iq];
      const apq = A[ip][iq];
      const theta = 0.5 * Math.atan2(2 * apq, aqq - app);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      for (let i = 0; i < p; i++) {
        if (i !== ip && i !== iq) {
          const aip = A[i][ip];
          const aiq = A[i][iq];
          A[i][ip] = A[ip][i] = c * aip - s * aiq;
          A[i][iq] = A[iq][i] = s * aip + c * aiq;
        }
      }
      A[ip][ip] = c * c * app - 2 * s * c * apq + s * s * aqq;
      A[iq][iq] = s * s * app + 2 * s * c * apq + c * c * aqq;
      A[ip][iq] = A[iq][ip] = 0;
      for (let i = 0; i < p; i++) {
        const vip = V[i][ip];
        const viq = V[i][iq];
        V[i][ip] = c * vip - s * viq;
        V[i][iq] = s * vip + c * viq;
      }
    }
    const items = Array.from({ length: p }, (_, i) => ({
      eigenvalue: Math.max(0, A[i][i]),
      eigenvector: V.map(row => row[i])
    })).sort((a, b) => b.eigenvalue - a.eigenvalue);
    return items;
  }

  function matDet(M) {
    const n = M.length;
    const A = M.map(r => r.slice());
    let det = 1;
    for (let i = 0; i < n; i++) {
      let maxRow = i;
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(A[r][i]) > Math.abs(A[maxRow][i])) maxRow = r;
      }
      if (Math.abs(A[maxRow][i]) < 1e-14) return 0;
      if (maxRow !== i) {
        const tmp = A[i]; A[i] = A[maxRow]; A[maxRow] = tmp;
        det = -det;
      }
      det *= A[i][i];
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / A[i][i];
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      }
    }
    return det;
  }

  function cleanMultivariateRows(columns, extraGroup) {
    const p = columns.length;
    const nOrig = columns[0]?.length || 0;
    const rows = [];
    const groups = [];
    const indices = [];
    for (let i = 0; i < nOrig; i++) {
      const r = [];
      let ok = true;
      for (let j = 0; j < p; j++) {
        const raw = columns[j][i];
        const v = Number(String(raw).trim().replace(',', '.'));
        if (raw === null || raw === undefined || String(raw).trim() === '' || !Number.isFinite(v)) {
          ok = false; break;
        }
        r.push(v);
      }
      if (extraGroup) {
        const g = extraGroup[i] !== null && extraGroup[i] !== undefined ? String(extraGroup[i]).trim() : '';
        if (!g) ok = false;
        if (ok) groups.push(g);
      }
      if (ok) { rows.push(r); indices.push(i); }
    }
    return { rows, groups, indices };
  }

  /* --------------------------------------------------------------------------
   * 1. Temel Bileşenler Analizi (PCA)
   * ------------------------------------------------------------------------ */
  function runPCA(columns, varNames, opts) {
    opts = opts || {};
    const standardize = opts.standardize !== false;
    const { rows, groups } = cleanMultivariateRows(columns, opts.groupCol || null);
    const n = rows.length;
    const p = columns.length;
    if (n < 3 || p < 2) throw new Error('PCA için en az 2 sayısal değişken ve 3 eksiksiz gözlem gereklidir.');

    const means = Array.from({ length: p }, (_, j) => desc.mean(rows.map(r => r[j])));
    const sds = Array.from({ length: p }, (_, j) => desc.sd(rows.map(r => r[j]), 1));
    const Z = rows.map(r => r.map((v, j) => {
      if (!standardize) return v - means[j];
      return sds[j] > 0 ? (v - means[j]) / sds[j] : 0;
    }));

    // Korelasyon / Kovaryans matrisi
    const S = Array.from({ length: p }, () => new Array(p).fill(0));
    for (let j = 0; j < p; j++) {
      for (let l = j; l < p; l++) {
        let s = 0;
        for (let i = 0; i < n; i++) s += Z[i][j] * Z[i][l];
        S[j][l] = S[l][j] = s / (n - 1);
      }
    }

    const eigen = jacobiEigen(S);
    const totalVar = eigen.reduce((s, e) => s + e.eigenvalue, 0);
    let cum = 0;
    const components = eigen.map((e, idx) => {
      const pct = totalVar > 0 ? (e.eigenvalue / totalVar) * 100 : 0;
      cum += pct;
      // İşaret tutarlılığı: en büyük mutlak eleman pozitif
      let maxIdx = 0;
      for (let j = 1; j < p; j++) {
        if (Math.abs(e.eigenvector[j]) > Math.abs(e.eigenvector[maxIdx])) maxIdx = j;
      }
      const sign = e.eigenvector[maxIdx] < 0 ? -1 : 1;
      const vec = e.eigenvector.map(v => v * sign);
      return {
        name: `TB${idx + 1}`,
        eigenvalue: e.eigenvalue,
        variancePct: pct,
        cumulativePct: cum,
        eigenvector: vec,
        loadings: vec.map(v => v * Math.sqrt(e.eigenvalue))
      };
    });

    const scores = Z.map((r, i) => ({
      pc1: r.reduce((s, v, j) => s + v * components[0].eigenvector[j], 0),
      pc2: p >= 2 ? r.reduce((s, v, j) => s + v * components[1].eigenvector[j], 0) : 0,
      group: groups.length ? groups[i] : null
    }));

    const kaiserCount = standardize
      ? components.filter(c => c.eigenvalue > 1).length
      : components.filter(c => c.cumulativePct <= 80).length + 1;

    return {
      id: 'pca',
      name: 'Temel Bileşenler Analizi (PCA)',
      family: 'multivariate',
      distName: null,
      statisticLabel: 'İlk 2 TB %',
      statistic: (components[0].variancePct + (components[1]?.variancePct || 0)),
      p: null,
      reject: null,
      n, nVars: p,
      standardize,
      varNames,
      corrMatrix: S,
      components,
      scores,
      kaiserCount: Math.max(1, Math.min(p, kaiserCount)),
      effectSize: {
        name: 'İlk 2 Bileşen Açıklanan Varyans',
        value: (components[0].variancePct + (components[1]?.variancePct || 0)) / 100,
        interpretation: `%${dist.fmtTR(components[0].variancePct + (components[1]?.variancePct || 0), 1)} (Kaiser önerisi: ${Math.max(1, Math.min(p, kaiserCount))} bileşen)`
      },
      hypotheses: {
        h0: 'Değişkenler arası korelasyon yapısı zayıftır (boyut indirgeme gerekmez)',
        h1: 'Değişkenler daha az sayıda ortogonal temel bileşenle özetlenebilir'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 2. Hotelling T² / Tek Yönlü MANOVA
   * ------------------------------------------------------------------------ */
  function runMANOVA(columns, varNames, groupCol, alpha) {
    alpha = alpha ?? 0.05;
    const { rows, groups } = cleanMultivariateRows(columns, groupCol);
    const n = rows.length;
    const p = columns.length;
    const levels = Array.from(new Set(groups)).sort((a, b) => a.localeCompare(b, 'tr'));
    const k = levels.length;
    if (k < 2 || p < 2) throw new Error('MANOVA için en az 2 grup ve 2 sayısal bağımlı değişken gereklidir.');
    if (n - k <= p) throw new Error('MANOVA için toplam gözlem sayısı (N − k > p) yetersiz.');

    const grandMean = Array.from({ length: p }, (_, j) => desc.mean(rows.map(r => r[j])));
    const B = Array.from({ length: p }, () => new Array(p).fill(0));
    const W = Array.from({ length: p }, () => new Array(p).fill(0));
    const groupCounts = [];

    for (const lv of levels) {
      const gRows = rows.filter((_, i) => groups[i] === lv);
      const ng = gRows.length;
      groupCounts.push({ label: lv, n: ng });
      const gMean = Array.from({ length: p }, (_, j) => desc.mean(gRows.map(r => r[j])));
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          B[a][b] += ng * (gMean[a] - grandMean[a]) * (gMean[b] - grandMean[b]);
          for (let i = 0; i < ng; i++) {
            W[a][b] += (gRows[i][a] - gMean[a]) * (gRows[i][b] - gMean[b]);
          }
        }
      }
    }
    const T = B.map((row, a) => row.map((v, b) => v + W[a][b]));
    const detW = matDet(W);
    const detT = matDet(T);
    const wilks = detT > 0 ? Math.max(0, Math.min(1, detW / detT)) : 0;

    // Pillai's Trace = trace(B * T^-1)
    const Tinv = tests.matInverse(T);
    let pillai = NaN;
    if (Tinv) {
      const BTinv = tests.matMul(B, Tinv);
      pillai = BTinv.reduce((s, row, i) => s + row[i], 0);
    }

    // Rao's F yaklaşımı (Wilks' Lambda için kesin/yaklaşık)
    const dfH = k - 1;
    const dfE = n - k;
    let F, df1, df2;
    let hotellingT2 = null;
    if (k === 2) {
      // Hotelling T² tam F dönüşümü
      df1 = p;
      df2 = n - p - 1;
      F = ((1 - wilks) / Math.max(1e-12, wilks)) * (df2 / df1);
      hotellingT2 = ((1 - wilks) / Math.max(1e-12, wilks)) * (n - 2);
    } else if (p === 2) {
      df1 = 2 * dfH;
      df2 = 2 * (dfE - 1);
      const sq = Math.sqrt(Math.max(1e-12, wilks));
      F = ((1 - sq) / sq) * (df2 / df1);
    } else {
      const w = dfE + dfH - 0.5 * (p + dfH + 1);
      const tVal = (p * p * dfH * dfH - 4) > 0 ? Math.sqrt((p * p * dfH * dfH - 4) / (p * p + dfH * dfH - 5)) : 1;
      df1 = p * dfH;
      df2 = w * tVal - 0.5 * (p * dfH - 2);
      const y = Math.pow(Math.max(1e-12, wilks), 1 / tVal);
      F = ((1 - y) / y) * (df2 / df1);
    }
    const pVal = dist.fUpperTail(F, df1, df2);
    const s = Math.min(p, dfH);
    const partialEta = 1 - Math.pow(Math.max(0, wilks), 1 / s);

    // Her bağımlı değişken için tek yönlü ANOVA özeti
    const univariate = varNames.map((vn, j) => {
      const gObjs = levels.map(lv => ({
        label: lv,
        values: rows.filter((_, i) => groups[i] === lv).map(r => r[j])
      }));
      const a = tests.oneWayAnova(gObjs, alpha);
      return { variable: vn, F: a.statistic, df: a.df, p: a.p, eta2: a.etaSq, reject: a.reject };
    });

    return {
      id: k === 2 ? 'hotelling-t2' : 'manova',
      name: k === 2 ? 'Hotelling T² (İki Grup Çok Değişkenli)' : 'Tek Yönlü MANOVA (Wilks Λ)',
      family: 'multivariate',
      distName: 'f',
      statisticLabel: k === 2 ? 'T² → F' : 'Wilks Λ (F)',
      statistic: F,
      wilks,
      pillai,
      hotellingT2,
      df1, df2,
      df: `${Math.round(df1)}, ${dist.fmtTR(df2, 1)}`,
      p: pVal,
      alpha,
      reject: pVal < alpha,
      n, nVars: p, k, levels, groupCounts, varNames, univariate,
      criticalInfo: `Wilks Λ = ${dist.fmtTR(wilks, 4)} | Pillai İz = ${dist.fmtTR(pillai, 4)}`,
      effectSize: { name: 'Kısmi η² (MANOVA)', value: partialEta, interpretation: partialEta >= 0.14 ? 'Büyük' : partialEta >= 0.06 ? 'Orta' : 'Küçük' },
      hypotheses: {
        h0: 'Tüm grupların ortalama vektörleri eşittir (μ₁ = μ₂ = … = μₖ)',
        h1: 'En az bir grubun ortalama vektörü diğerlerinden farklıdır'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 3. Kümeleme Analizi (Hiyerarşik Dendrogram + K-Means)
   * ------------------------------------------------------------------------ */
  function runClustering(columns, varNames, opts) {
    opts = opts || {};
    const k = Math.max(2, Math.min(8, opts.k || 3));
    const linkage = opts.linkage || 'ward';
    const { rows, indices } = cleanMultivariateRows(columns, null);
    const n = rows.length;
    const p = columns.length;
    if (n < 3 || p < 2) throw new Error('Kümeleme için en az 2 sayısal değişken ve 3 gözlem gereklidir.');

    const means = Array.from({ length: p }, (_, j) => desc.mean(rows.map(r => r[j])));
    const sds = Array.from({ length: p }, (_, j) => desc.sd(rows.map(r => r[j]), 1));
    const Z = rows.map(r => r.map((v, j) => (sds[j] > 0 ? (v - means[j]) / sds[j] : 0)));

    // K-Means (K-Means++ başlangıçlı, deterministik)
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const sqDist = (a, b) => a.reduce((s, v, j) => s + (v - b[j]) * (v - b[j]), 0);
    const centroids = [Z[0].slice()];
    while (centroids.length < Math.min(k, n)) {
      const dists = Z.map(r => Math.min(...centroids.map(c => sqDist(r, c))));
      const total = dists.reduce((a, b) => a + b, 0);
      let target = rand() * total;
      let picked = 0;
      for (let i = 0; i < n; i++) {
        target -= dists[i];
        if (target <= 0) { picked = i; break; }
      }
      centroids.push(Z[picked].slice());
    }
    const labels = new Array(n).fill(0);
    for (let iter = 0; iter < 50; iter++) {
      let changed = false;
      for (let i = 0; i < n; i++) {
        let best = 0, bestD = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = sqDist(Z[i], centroids[c]);
          if (d < bestD) { bestD = d; best = c; }
        }
        if (labels[i] !== best) { labels[i] = best; changed = true; }
      }
      if (!changed) break;
      for (let c = 0; c < centroids.length; c++) {
        const members = Z.filter((_, i) => labels[i] === c);
        if (members.length) {
          centroids[c] = Array.from({ length: p }, (_, j) => desc.mean(members.map(m => m[j])));
        }
      }
    }

    const totalSS = Z.reduce((s, r) => s + sqDist(r, new Array(p).fill(0)), 0);
    const wss = Z.reduce((s, r, i) => s + sqDist(r, centroids[labels[i]]), 0);
    const bssRatio = totalSS > 0 ? Math.max(0, 1 - wss / totalSS) : 0;

    const profiles = centroids.map((_, c) => {
      const origMembers = rows.filter((_, i) => labels[i] === c);
      return {
        cluster: `Küme ${c + 1}`,
        n: origMembers.length,
        means: varNames.map((vn, j) => ({
          varName: vn,
          mean: origMembers.length ? desc.mean(origMembers.map(m => m[j])) : NaN
        }))
      };
    });

    // Hiyerarşik Kümeleme (ilk 60 gözlem ile dendrogram okunabilirliği için)
    const maxLeaf = Math.min(n, 45);
    const step = n > maxLeaf ? n / maxLeaf : 1;
    const hIdx = [];
    for (let i = 0; i < maxLeaf; i++) hIdx.push(Math.floor(i * step));
    let clusters = hIdx.map((origI, idx) => ({
      id: idx,
      label: `#${indices[origI] + 1}`,
      members: [origI],
      height: 0,
      left: null,
      right: null
    }));
    const clusterDist = (c1, c2) => {
      if (linkage === 'ward') {
        const m1 = Array.from({ length: p }, (_, j) => desc.mean(c1.members.map(i => Z[i][j])));
        const m2 = Array.from({ length: p }, (_, j) => desc.mean(c2.members.map(i => Z[i][j])));
        const n1 = c1.members.length, n2 = c2.members.length;
        return Math.sqrt(((2 * n1 * n2) / (n1 + n2)) * sqDist(m1, m2));
      }
      if (linkage === 'complete') {
        let maxD = 0;
        for (const i of c1.members) for (const j of c2.members) maxD = Math.max(maxD, Math.sqrt(sqDist(Z[i], Z[j])));
        return maxD;
      }
      // average
      let sumD = 0;
      for (const i of c1.members) for (const j of c2.members) sumD += Math.sqrt(sqDist(Z[i], Z[j]));
      return sumD / (c1.members.length * c2.members.length);
    };
    let nextId = clusters.length;
    while (clusters.length > 1) {
      let bestI = 0, bestJ = 1, bestD = Infinity;
      for (let i = 0; i < clusters.length; i++) {
        for (let j = i + 1; j < clusters.length; j++) {
          const d = clusterDist(clusters[i], clusters[j]);
          if (d < bestD) { bestD = d; bestI = i; bestJ = j; }
        }
      }
      const left = clusters[bestI];
      const right = clusters[bestJ];
      const merged = {
        id: nextId++,
        members: left.members.concat(right.members),
        height: bestD,
        left,
        right
      };
      clusters.splice(bestJ, 1);
      clusters.splice(bestI, 1, merged);
    }

    return {
      id: 'clustering',
      name: `Kümeleme Analizi (K-Means k=${k} + Hiyerarşik ${linkage === 'ward' ? 'Ward' : linkage === 'complete' ? 'Tam' : 'Ortalama'})`,
      family: 'multivariate',
      distName: null,
      statisticLabel: 'Açıklanan BSS/TSS',
      statistic: bssRatio * 100,
      p: null,
      reject: null,
      n, nVars: p, k, linkage,
      varNames,
      profiles,
      clusterLabels: labels,
      wss, totalSS, bssRatio,
      dendrogramRoot: clusters[0],
      dendrogramN: maxLeaf,
      dendrogramTruncated: n > maxLeaf,
      effectSize: {
        name: 'BSS / TSS',
        value: bssRatio,
        interpretation: `Küme içi varyansın %${dist.fmtTR(bssRatio * 100, 1)}'i ${k} küme ile ayrıştırıldı`
      },
      hypotheses: {
        h0: 'Veride belirgin alt gruplar (kümeler) yoktur',
        h1: 'Gözlemler benzer özelliklerine göre anlamlı kümelere ayrılmaktadır'
      }
    };
  }

  return {
    jacobiEigen,
    runPCA,
    runMANOVA,
    runClustering
  };
});
