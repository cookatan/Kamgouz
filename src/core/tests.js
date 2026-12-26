/* ============================================================================
 * Kamgouz — İstatistiksel Testler Çekirdeği
 * ----------------------------------------------------------------------------
 * Kapsam (Hacettepe İST155/156, İST347, İST377):
 * - Tek Örneklem: t, Z, İşaret, Wilcoxon İşaretli Sıra, Tek Oran (Binom/Z)
 * - İki Bağımsız: Student t, Welch t, Mann–Whitney U, İki Oran
 * - İki Bağımlı: Eşleştirilmiş t, Wilcoxon İşaretli Sıra, İşaret, McNemar
 * - k ≥ 3 Bağımsız: Tek Yönlü ANOVA, Welch ANOVA, Kruskal–Wallis H
 * - Post-Hoc: Tukey HSD, Games–Howell, Dunn (Bonferroni / Holm)
 * - k ≥ 3 Bağımlı & İki Yönlü: RM-ANOVA, Friedman S, Cochran Q, 2-Yönlü ANOVA
 * - Kategorik: Ki-Kare Uyum İyiliği, Ki-Kare Bağımsızlık, Fisher Kesin Testi
 * - Korelasyon: Pearson r, Spearman r_s, Kendall τ_b, Korelasyon Matrisi
 * - Regresyon: Basit Doğrusal, Çoklu Doğrusal (VIF, DW), İkili Lojistik
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, assump;
  if (typeof module === 'object' && module.exports) {
    dist = require('./distributions.js');
    desc = require('./descriptive.js');
    assump = require('./assumptions.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
    assump = root.IAYB.assumptions;
  }
  const api = factory(dist, desc, assump);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.tests = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, assump) {
  'use strict';

  /* --------------------------------------------------------------------------
   * Doğrusal Cebir Yardımcıları (OLS, 2-Yönlü ANOVA, VIF, Lojistik için)
   * ------------------------------------------------------------------------ */
  function matTranspose(A) {
    const r = A.length;
    const c = A[0].length;
    const T = Array.from({ length: c }, () => new Array(r));
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) T[j][i] = A[i][j];
    }
    return T;
  }

  function matMul(A, B) {
    const r = A.length;
    const k = A[0].length;
    const c = B[0].length;
    const C = Array.from({ length: r }, () => new Array(c).fill(0));
    for (let i = 0; i < r; i++) {
      for (let l = 0; l < k; l++) {
        const ail = A[i][l];
        if (ail === 0) continue;
        for (let j = 0; j < c; j++) C[i][j] += ail * B[l][j];
      }
    }
    return C;
  }

  function matVecMul(A, v) {
    return A.map(row => row.reduce((s, a, j) => s + a * v[j], 0));
  }

  // Gauss-Jordan kısmi pivotlamalı matris tersi
  function matInverse(M) {
    const n = M.length;
    const A = M.map((row, i) => {
      const r = row.slice();
      for (let j = 0; j < n; j++) r.push(i === j ? 1 : 0);
      return r;
    });
    for (let i = 0; i < n; i++) {
      let maxRow = i;
      let maxVal = Math.abs(A[i][i]);
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(A[r][i]) > maxVal) {
          maxVal = Math.abs(A[r][i]);
          maxRow = r;
        }
      }
      if (maxVal < 1e-12) return null; // Tekil (singular) matris
      if (maxRow !== i) {
        const tmp = A[i];
        A[i] = A[maxRow];
        A[maxRow] = tmp;
      }
      const pivot = A[i][i];
      for (let j = 0; j < 2 * n; j++) A[i][j] /= pivot;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const factor = A[r][i];
        for (let j = 0; j < 2 * n; j++) A[r][j] -= factor * A[i][j];
      }
    }
    return A.map(row => row.slice(n));
  }

  function solveOLS(X, y) {
    const n = X.length;
    const p = X[0].length;
    const Xt = matTranspose(X);
    const XtX = matMul(Xt, X);
    const XtXInv = matInverse(XtX);
    if (!XtXInv) return null;
    const Xty = matVecMul(Xt, y);
    const beta = matVecMul(XtXInv, Xty);
    const fitted = matVecMul(X, beta);
    const residuals = y.map((yi, i) => yi - fitted[i]);
    const sse = residuals.reduce((s, e) => s + e * e, 0);
    const dfRes = n - p;
    const mse = dfRes > 0 ? sse / dfRes : NaN;
    const se = XtXInv.map((row, i) => Math.sqrt(Math.max(0, row[i] * mse)));
    return { beta, fitted, residuals, sse, dfRes, mse, se, XtXInv };
  }

  /* --------------------------------------------------------------------------
   * Çoklu Karşılaştırma p-Değeri Düzeltme (Bonferroni / Holm)
   * ------------------------------------------------------------------------ */
  function pAdjust(pValues, method) {
    method = method || 'holm';
    const m = pValues.length;
    if (method === 'none') return pValues.slice();
    if (method === 'bonferroni') {
      return pValues.map(p => Math.min(1, p * m));
    }
    // Holm (1979) step-down düzeltmesi
    const indexed = pValues.map((p, i) => ({ p, i }));
    indexed.sort((a, b) => a.p - b.p);
    const out = new Array(m);
    let runningMax = 0;
    for (let k = 0; k < m; k++) {
      const adj = Math.min(1, indexed[k].p * (m - k));
      runningMax = Math.max(runningMax, adj);
      out[indexed[k].i] = runningMax;
    }
    return out;
  }

  /* --------------------------------------------------------------------------
   * Etki Büyüklüğü Yorum Yardımcıları (Ek A.3, İST347 s.218)
   * ------------------------------------------------------------------------ */
  function interpretCohenD(d) {
    const a = Math.abs(d);
    if (a < 0.2) return 'İhmal edilebilir / çok küçük';
    if (a < 0.5) return 'Küçük';
    if (a < 0.8) return 'Orta';
    return 'Büyük';
  }

  function interpretEtaSq(eta) {
    if (eta < 0.01) return 'İhmal edilebilir / çok küçük';
    if (eta < 0.06) return 'Küçük';
    if (eta < 0.14) return 'Orta';
    return 'Büyük';
  }

  function interpretR(r) {
    const a = Math.abs(r);
    if (a < 0.1) return 'İlişki yok / çok zayıf';
    if (a < 0.3) return 'Zayıf';
    if (a < 0.5) return 'Orta';
    if (a < 0.7) return 'Güçlü';
    return 'Çok güçlü';
  }

  function interpretCramerV(v, dfMin) {
    // dfMin = min(r, c) - 1
    const scale = dfMin === 1 ? [0.1, 0.3, 0.5] : dfMin === 2 ? [0.07, 0.21, 0.35] : [0.06, 0.17, 0.29];
    if (v < scale[0]) return 'İhmal edilebilir';
    if (v < scale[1]) return 'Küçük';
    if (v < scale[2]) return 'Orta';
    return 'Büyük';
  }

  /* --------------------------------------------------------------------------
   * 1. TEK ÖRNEKLEM TESTLERİ
   * ------------------------------------------------------------------------ */
  function oneSampleTTest(rawX, mu0, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const x = desc.cleanNumeric(rawX).values;
    const n = x.length;
    if (n < 2) throw new Error('Tek örneklem t-testi için en az 2 gözlem gereklidir.');
    const m = desc.mean(x);
    const s = desc.sd(x, 1);
    const se = s / Math.sqrt(n);
    const df = n - 1;
    const t = se === 0 ? (m === mu0 ? 0 : (m > mu0 ? Infinity : -Infinity)) : (m - mu0) / se;
    let p, critText, ci;
    if (alt === 'greater') {
      p = 1 - dist.tCDF(t, df);
      const tCrit = dist.tQuantile(1 - alpha, df);
      critText = `t_tablo = ${dist.fmtTR(tCrit, 3)} (tek yönlü sağ)`;
      ci = [m - tCrit * se, Infinity];
    } else if (alt === 'less') {
      p = dist.tCDF(t, df);
      const tCrit = -dist.tQuantile(1 - alpha, df);
      critText = `t_tablo = ${dist.fmtTR(tCrit, 3)} (tek yönlü sol)`;
      ci = [-Infinity, m - tCrit * se];
    } else {
      p = 2 * Math.min(dist.tCDF(t, df), 1 - dist.tCDF(t, df));
      const tCrit = dist.tQuantile(1 - alpha / 2, df);
      critText = `±t_tablo = ±${dist.fmtTR(tCrit, 3)}`;
      ci = [m - tCrit * se, m + tCrit * se];
    }
    const cohenD = s > 0 ? (m - mu0) / s : NaN;
    return {
      id: 'one-sample-t',
      name: 'Tek Örneklem t-Testi',
      family: 'parametric',
      distName: 't',
      statisticLabel: 't',
      statistic: t,
      df,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      mu0,
      n,
      mean: m,
      sd: s,
      se,
      diff: m - mu0,
      ci,
      criticalInfo: critText,
      effectSize: {
        name: "Cohen's d",
        value: cohenD,
        interpretation: interpretCohenD(cohenD)
      },
      hypotheses: {
        h0: alt === 'greater' ? `μ ≤ ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `μ ≥ ${dist.fmtTR(mu0, 2)}` : `μ = ${dist.fmtTR(mu0, 2)}`,
        h1: alt === 'greater' ? `μ > ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `μ < ${dist.fmtTR(mu0, 2)}` : `μ ≠ ${dist.fmtTR(mu0, 2)}`
      }
    };
  }

  function oneSampleZTest(rawX, mu0, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const x = desc.cleanNumeric(rawX).values;
    const n = x.length;
    if (n < 2) throw new Error('Tek örneklem Z-testi için en az 2 gözlem gereklidir.');
    const m = desc.mean(x);
    const sigma = (Number.isFinite(opts.sigmaKnown) && opts.sigmaKnown > 0) ? opts.sigmaKnown : desc.sd(x, 1);
    const sigmaIsKnown = Number.isFinite(opts.sigmaKnown) && opts.sigmaKnown > 0;
    const se = sigma / Math.sqrt(n);
    const z = se === 0 ? 0 : (m - mu0) / se;
    let p, critText, ci;
    if (alt === 'greater') {
      p = 1 - dist.normalCDF(z);
      const zCrit = dist.normalQuantile(1 - alpha);
      critText = `Z_tablo = ${dist.fmtTR(zCrit, 3)}`;
      ci = [m - zCrit * se, Infinity];
    } else if (alt === 'less') {
      p = dist.normalCDF(z);
      const zCrit = -dist.normalQuantile(1 - alpha);
      critText = `Z_tablo = ${dist.fmtTR(zCrit, 3)}`;
      ci = [-Infinity, m - zCrit * se];
    } else {
      p = 2 * (1 - dist.normalCDF(Math.abs(z)));
      const zCrit = dist.normalQuantile(1 - alpha / 2);
      critText = `±Z_tablo = ±${dist.fmtTR(zCrit, 3)}`;
      ci = [m - zCrit * se, m + zCrit * se];
    }
    const cohenD = sigma > 0 ? (m - mu0) / sigma : NaN;
    return {
      id: 'one-sample-z',
      name: sigmaIsKnown ? 'Tek Örneklem Z-Testi (σ Biliniyor)' : 'Tek Örneklem Z-Testi (Büyük Örneklem, n ≥ 30)',
      family: 'parametric',
      distName: 'z',
      statisticLabel: 'Z',
      statistic: z,
      df: null,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      mu0,
      n,
      mean: m,
      sd: sigma,
      se,
      diff: m - mu0,
      ci,
      criticalInfo: critText,
      effectSize: { name: "Cohen's d", value: cohenD, interpretation: interpretCohenD(cohenD) },
      hypotheses: {
        h0: alt === 'greater' ? `μ ≤ ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `μ ≥ ${dist.fmtTR(mu0, 2)}` : `μ = ${dist.fmtTR(mu0, 2)}`,
        h1: alt === 'greater' ? `μ > ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `μ < ${dist.fmtTR(mu0, 2)}` : `μ ≠ ${dist.fmtTR(mu0, 2)}`
      }
    };
  }

  function signTest(rawX, mu0, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const x = desc.cleanNumeric(rawX).values;
    let pos = 0;
    let neg = 0;
    let ties = 0;
    for (let i = 0; i < x.length; i++) {
      if (x[i] > mu0) pos++;
      else if (x[i] < mu0) neg++;
      else ties++;
    }
    const nEff = pos + neg;
    if (nEff === 0) throw new Error('İşaret testi için μ₀ değerinden farklı en az 1 gözlem olmalıdır.');
    const p = dist.binomExactPValue(pos, nEff, 0.5, alt);
    const ci = dist.binomCI(pos, nEff, alpha);
    return {
      id: 'sign-test',
      name: 'Tek Örneklem İşaret Testi (Sign Test)',
      family: 'nonparametric',
      distName: 'binom',
      statisticLabel: 'S (+)',
      statistic: pos,
      df: null,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      mu0,
      n: x.length,
      nEffective: nEff,
      pos, neg, ties,
      median: desc.median(x),
      propPositive: pos / nEff,
      ci,
      criticalInfo: `Tam Binom(n=${nEff}, p=0,5)`,
      effectSize: { name: 'Oran (p+)', value: pos / nEff, interpretation: `Pozitif fark oranı: %${dist.fmtTR((pos / nEff) * 100, 1)}` },
      hypotheses: {
        h0: alt === 'greater' ? `Medyan ≤ ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `Medyan ≥ ${dist.fmtTR(mu0, 2)}` : `Medyan = ${dist.fmtTR(mu0, 2)}`,
        h1: alt === 'greater' ? `Medyan > ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `Medyan < ${dist.fmtTR(mu0, 2)}` : `Medyan ≠ ${dist.fmtTR(mu0, 2)}`
      }
    };
  }

  // Tam Wilcoxon İşaretli Sıra p-değeri (n <= 22 ve eşitlik yoksa)
  function wilcoxonSignedRankExactCDF(vMax, n) {
    // Dinamik programlama: W toplamlarının dağılımı (1..n)
    const maxSum = (n * (n + 1)) / 2;
    let dp = new Float64Array(maxSum + 1);
    dp[0] = 1;
    let curMax = 0;
    for (let k = 1; k <= n; k++) {
      const next = new Float64Array(maxSum + 1);
      for (let s = 0; s <= curMax; s++) {
        if (dp[s] > 0) {
          next[s] += dp[s];
          next[s + k] += dp[s];
        }
      }
      dp = next;
      curMax += k;
    }
    const denom = Math.pow(2, n);
    let sum = 0;
    const lim = Math.min(maxSum, Math.floor(vMax));
    for (let s = 0; s <= lim; s++) sum += dp[s];
    return sum / denom;
  }

  function wilcoxonSignedRank(rawX, mu0, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const x = desc.cleanNumeric(rawX).values;
    const diffs = [];
    let zeroes = 0;
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - mu0;
      if (d === 0) zeroes++;
      else diffs.push(d);
    }
    const n = diffs.length;
    if (n === 0) throw new Error('Wilcoxon testi için μ₀ değerinden farklı en az 1 gözlem gereklidir.');
    const absDiffs = diffs.map(Math.abs);
    const { ranks, tieSizes } = desc.rankData(absDiffs);
    let Vplus = 0;
    let Vminus = 0;
    for (let i = 0; i < n; i++) {
      if (diffs[i] > 0) Vplus += ranks[i];
      else Vminus += ranks[i];
    }
    const muV = (n * (n + 1)) / 4;
    const tieCorr = desc.tieCorrectionSum(tieSizes) / 48;
    const sigmaV = Math.sqrt(Math.max(1e-12, (n * (n + 1) * (2 * n + 1)) / 24 - tieCorr));

    let p, z, methodNote;
    if (n <= 22 && tieSizes.length === 0 && zeroes === 0) {
      const cdf = wilcoxonSignedRankExactCDF(Vplus, n);
      const sf = wilcoxonSignedRankExactCDF(Vminus, n);
      if (alt === 'greater') p = sf;
      else if (alt === 'less') p = cdf;
      else p = Math.min(1, 2 * Math.min(cdf, sf));
      z = (Vplus - muV) / sigmaV;
      methodNote = 'Tam dağılım (exact)';
    } else {
      // R wilcox.test(..., exact = FALSE) süreklilik düzeltmeli normal yaklaşım
      let cc = 0;
      if (alt === 'two.sided') {
        cc = Vplus > muV ? -0.5 : (Vplus < muV ? 0.5 : 0);
      } else if (alt === 'greater') {
        cc = -0.5;
      } else {
        cc = 0.5;
      }
      z = (Vplus - muV + cc) / sigmaV;
      if (alt === 'greater') p = 1 - dist.normalCDF(z);
      else if (alt === 'less') p = dist.normalCDF(z);
      else p = Math.min(1, 2 * (1 - dist.normalCDF(Math.abs(z))));
      methodNote = 'Normal yaklaşım (eşitlik ve süreklilik düzeltmeli)';
    }

    const rEffect = Math.abs((Vplus - muV) / sigmaV) / Math.sqrt(n);
    return {
      id: opts.paired ? 'paired-wilcoxon' : 'wilcoxon-signed-rank',
      name: opts.paired ? 'Wilcoxon İşaretli Sıra Testi (Bağımlı İki Ölçüm)' : 'Wilcoxon İşaretli Sıra Testi (Tek Örneklem)',
      family: 'nonparametric',
      distName: 'z',
      statisticLabel: 'V (W+)',
      statistic: Vplus,
      Vminus,
      z,
      df: null,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      mu0,
      n: x.length,
      nEffective: n,
      zeroes,
      hasTies: tieSizes.length > 0,
      median: desc.median(x),
      criticalInfo: `±Z_tablo = ±${dist.fmtTR(dist.normalQuantile(1 - (alt === 'two.sided' ? alpha / 2 : alpha)), 3)} (${methodNote})`,
      effectSize: {
        name: 'r (|Z|/√n)',
        value: rEffect,
        interpretation: interpretR(rEffect)
      },
      hypotheses: {
        h0: opts.paired
          ? (alt === 'greater' ? 'Fark medyanı ≤ 0' : alt === 'less' ? 'Fark medyanı ≥ 0' : 'Fark medyanı = 0 (iki ölçüm benzer)')
          : (alt === 'greater' ? `Medyan ≤ ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `Medyan ≥ ${dist.fmtTR(mu0, 2)}` : `Medyan = ${dist.fmtTR(mu0, 2)}`),
        h1: opts.paired
          ? (alt === 'greater' ? 'Fark medyanı > 0' : alt === 'less' ? 'Fark medyanı < 0' : 'Fark medyanı ≠ 0 (iki ölçüm farklı)')
          : (alt === 'greater' ? `Medyan > ${dist.fmtTR(mu0, 2)}` : alt === 'less' ? `Medyan < ${dist.fmtTR(mu0, 2)}` : `Medyan ≠ ${dist.fmtTR(mu0, 2)}`)
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 2. ORAN TESTLERİ (Tek Oran & İki Bağımsız Oran)
   * ------------------------------------------------------------------------ */
  function oneProportionTest(success, n, p0, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    if (n <= 0 || success < 0 || success > n) throw new Error('Geçersiz başarı / deneme sayısı.');
    const pHat = success / n;
    const pExact = dist.binomExactPValue(success, n, p0, alt);
    const se0 = Math.sqrt((p0 * (1 - p0)) / n);
    const z = se0 > 0 ? (pHat - p0) / se0 : 0;
    const pZ = alt === 'greater' ? 1 - dist.normalCDF(z) : alt === 'less' ? dist.normalCDF(z) : 2 * (1 - dist.normalCDF(Math.abs(z)));
    const ci = dist.binomCI(success, n, alpha);
    const npMin = Math.min(n * p0, n * (1 - p0));
    return {
      id: 'one-proportion',
      name: npMin < 5 ? 'Tek Oran Tam Binom Testi' : 'Tek Oran Testi (Binom + Z Yaklaşımı)',
      family: 'categorical',
      distName: 'binom',
      statisticLabel: 'Başarı (x / n)',
      statistic: success,
      z,
      pZ,
      df: null,
      p: pExact,
      alpha,
      alternative: alt,
      reject: pExact < alpha,
      p0, pHat, n, success,
      npMin,
      ci,
      criticalInfo: `Tam Binom; Z = ${dist.fmtTR(z, 3)} (p_Z = ${dist.fmtP(pZ)})`,
      effectSize: { name: 'Oran farkı (p̂ - p₀)', value: pHat - p0, interpretation: `Gözlenen oran %${dist.fmtTR(pHat * 100, 1)}, beklenen %${dist.fmtTR(p0 * 100, 1)}` },
      hypotheses: {
        h0: alt === 'greater' ? `P ≤ ${dist.fmtTR(p0, 3)}` : alt === 'less' ? `P ≥ ${dist.fmtTR(p0, 3)}` : `P = ${dist.fmtTR(p0, 3)}`,
        h1: alt === 'greater' ? `P > ${dist.fmtTR(p0, 3)}` : alt === 'less' ? `P < ${dist.fmtTR(p0, 3)}` : `P ≠ ${dist.fmtTR(p0, 3)}`
      }
    };
  }

  function twoProportionsTest(x1, n1, x2, n2, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    if (n1 <= 0 || n2 <= 0) throw new Error('Grup büyüklükleri pozitif olmalıdır.');
    const p1 = x1 / n1;
    const p2 = x2 / n2;
    const pPool = (x1 + x2) / (n1 + n2);
    const sePool = Math.sqrt(Math.max(1e-12, pPool * (1 - pPool) * (1 / n1 + 1 / n2)));
    const seUnpool = Math.sqrt(Math.max(1e-12, (p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2));
    const z = (p1 - p2) / sePool;
    const chi2NoCorr = z * z;
    // R prop.test süreklilik düzeltmeli
    const diff = p1 - p2;
    const yates = Math.min(Math.abs(diff), 0.5 * (1 / n1 + 1 / n2));
    const zCorr = (Math.abs(diff) - yates) / sePool;
    const chi2Corr = zCorr * zCorr;
    let p;
    if (alt === 'greater') p = 1 - dist.normalCDF(Math.sign(diff) * Math.max(0, Math.abs(diff) - yates) / sePool);
    else if (alt === 'less') p = dist.normalCDF(Math.sign(diff) * Math.max(0, Math.abs(diff) - yates) / sePool);
    else p = dist.chisqUpperTail(chi2Corr, 1);

    const zCrit = dist.normalQuantile(1 - alpha / 2);
    const ci = [diff - zCrit * seUnpool, diff + zCrit * seUnpool];
    // Cohen's h
    const h = 2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2));
    return {
      id: 'two-proportions',
      name: 'İki Bağımsız Oran Testi (Süreklilik Düzeltmeli)',
      family: 'categorical',
      distName: 'chisq',
      statisticLabel: 'χ²',
      statistic: chi2Corr,
      chi2NoCorr,
      z,
      df: 1,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      p1, p2, x1, n1, x2, n2,
      diff,
      ci,
      criticalInfo: `χ²_tablo = ${dist.fmtTR(dist.chisqQuantile(1 - alpha, 1), 3)} (sd=1)`,
      effectSize: { name: "Cohen's h", value: h, interpretation: interpretCohenD(h) },
      hypotheses: {
        h0: 'P₁ = P₂ (iki grubun oranları eşittir)',
        h1: alt === 'greater' ? 'P₁ > P₂' : alt === 'less' ? 'P₁ < P₂' : 'P₁ ≠ P₂'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 3. İKİ BAĞIMSIZ GRUP TESTLERİ (Student t, Welch t, Mann–Whitney U)
   * ------------------------------------------------------------------------ */
  function twoSampleTTest(raw1, raw2, opts) {
    opts = opts || {};
    const equalVar = Boolean(opts.equalVar);
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const label1 = opts.label1 || 'Grup 1';
    const label2 = opts.label2 || 'Grup 2';
    const g1 = desc.cleanNumeric(raw1).values;
    const g2 = desc.cleanNumeric(raw2).values;
    const n1 = g1.length;
    const n2 = g2.length;
    if (n1 < 2 || n2 < 2) throw new Error('İki örneklem t-testi için her grupta en az 2 gözlem gereklidir.');
    const m1 = desc.mean(g1);
    const m2 = desc.mean(g2);
    const v1 = desc.variance(g1, 1);
    const v2 = desc.variance(g2, 1);
    const s1 = Math.sqrt(v1);
    const s2 = Math.sqrt(v2);
    const diff = m1 - m2;

    let se, df;
    const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
    const sp = Math.sqrt(sp2);
    if (equalVar) {
      se = sp * Math.sqrt(1 / n1 + 1 / n2);
      df = n1 + n2 - 2;
    } else {
      const a = v1 / n1;
      const b = v2 / n2;
      se = Math.sqrt(a + b);
      df = Math.pow(a + b, 2) / ((a * a) / (n1 - 1) + (b * b) / (n2 - 1));
    }
    const t = se === 0 ? (diff === 0 ? 0 : (diff > 0 ? Infinity : -Infinity)) : diff / se;
    let p, ci, critText;
    if (alt === 'greater') {
      p = 1 - dist.tCDF(t, df);
      const tCrit = dist.tQuantile(1 - alpha, df);
      ci = [diff - tCrit * se, Infinity];
      critText = `t_tablo = ${dist.fmtTR(tCrit, 3)} (sd=${dist.fmtTR(df, equalVar ? 0 : 1)})`;
    } else if (alt === 'less') {
      p = dist.tCDF(t, df);
      const tCrit = -dist.tQuantile(1 - alpha, df);
      ci = [-Infinity, diff - tCrit * se];
      critText = `t_tablo = ${dist.fmtTR(tCrit, 3)} (sd=${dist.fmtTR(df, equalVar ? 0 : 1)})`;
    } else {
      p = 2 * Math.min(dist.tCDF(t, df), 1 - dist.tCDF(t, df));
      const tCrit = dist.tQuantile(1 - alpha / 2, df);
      ci = [diff - tCrit * se, diff + tCrit * se];
      critText = `±t_tablo = ±${dist.fmtTR(tCrit, 3)} (sd=${dist.fmtTR(df, equalVar ? 0 : 1)})`;
    }
    const cohenD = sp > 0 ? diff / sp : NaN;
    return {
      id: equalVar ? 'student-t' : 'welch-t',
      name: equalVar ? 'Bağımsız İki Örneklem Student t-Testi' : 'Bağımsız İki Örneklem Welch t-Testi',
      family: 'parametric',
      distName: 't',
      statisticLabel: 't',
      statistic: t,
      df,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      equalVar,
      diff,
      se,
      ci,
      criticalInfo: critText,
      groups: [
        { label: label1, n: n1, mean: m1, sd: s1, median: desc.median(g1), iqr: desc.summary(g1).iqr },
        { label: label2, n: n2, mean: m2, sd: s2, median: desc.median(g2), iqr: desc.summary(g2).iqr }
      ],
      effectSize: { name: "Cohen's d", value: cohenD, interpretation: interpretCohenD(cohenD) },
      hypotheses: {
        h0: alt === 'greater' ? `μ(${label1}) ≤ μ(${label2})` : alt === 'less' ? `μ(${label1}) ≥ μ(${label2})` : `μ(${label1}) = μ(${label2})`,
        h1: alt === 'greater' ? `μ(${label1}) > μ(${label2})` : alt === 'less' ? `μ(${label1}) < μ(${label2})` : `μ(${label1}) ≠ μ(${label2})`
      }
    };
  }

  function mannWhitneyU(raw1, raw2, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const alt = opts.alternative || 'two.sided';
    const label1 = opts.label1 || 'Grup 1';
    const label2 = opts.label2 || 'Grup 2';
    const g1 = desc.cleanNumeric(raw1).values;
    const g2 = desc.cleanNumeric(raw2).values;
    const n1 = g1.length;
    const n2 = g2.length;
    if (n1 < 1 || n2 < 1) throw new Error('Mann–Whitney U testi için her grupta en az 1 gözlem gereklidir.');
    const combined = g1.concat(g2);
    const { ranks, tieSizes } = desc.rankData(combined);
    let R1 = 0;
    let R2 = 0;
    for (let i = 0; i < n1; i++) R1 += ranks[i];
    for (let i = n1; i < n1 + n2; i++) R2 += ranks[i];
    const U1 = R1 - (n1 * (n1 + 1)) / 2;
    const U2 = R2 - (n2 * (n2 + 1)) / 2;
    const U = Math.min(U1, U2);
    const N = n1 + n2;
    const muU = (n1 * n2) / 2;
    const tieCorr = desc.tieCorrectionSum(tieSizes) / (N * (N - 1));
    const sigmaU = Math.sqrt(Math.max(1e-12, (n1 * n2 / 12) * (N + 1 - tieCorr)));
    let cc = 0;
    if (alt === 'two.sided') cc = U1 > muU ? -0.5 : (U1 < muU ? 0.5 : 0);
    else if (alt === 'greater') cc = -0.5;
    else cc = 0.5;
    const z = (U1 - muU + cc) / sigmaU;
    let p;
    if (alt === 'greater') p = 1 - dist.normalCDF(z);
    else if (alt === 'less') p = dist.normalCDF(z);
    else p = Math.min(1, 2 * (1 - dist.normalCDF(Math.abs(z))));

    // Sıra-iki-serili korelasyon r_rb ve Rosenthal r
    const rRosenthal = Math.abs((U1 - muU) / sigmaU) / Math.sqrt(N);
    const rrb = (U1 - U2) / (n1 * n2);
    return {
      id: 'mann-whitney-u',
      name: 'Mann–Whitney U (Wilcoxon Sıra Toplamı) Testi',
      family: 'nonparametric',
      distName: 'z',
      statisticLabel: 'W (U₁)',
      statistic: U1,
      U: U,
      U1,
      U2,
      z,
      df: null,
      p,
      alpha,
      alternative: alt,
      reject: p < alpha,
      hasTies: tieSizes.length > 0,
      criticalInfo: `±Z_tablo = ±${dist.fmtTR(dist.normalQuantile(1 - (alt === 'two.sided' ? alpha / 2 : alpha)), 3)} (eşitlik ve süreklilik düzeltmeli)`,
      groups: [
        { label: label1, n: n1, meanRank: R1 / n1, sumRank: R1, median: desc.median(g1), iqr: desc.summary(g1).iqr, mean: desc.mean(g1) },
        { label: label2, n: n2, meanRank: R2 / n2, sumRank: R2, median: desc.median(g2), iqr: desc.summary(g2).iqr, mean: desc.mean(g2) }
      ],
      effectSize: {
        name: 'r (|Z|/√N)',
        value: rRosenthal,
        rrb,
        interpretation: interpretR(rRosenthal)
      },
      hypotheses: {
        h0: alt === 'greater' ? `P(${label1} > ${label2}) ≤ 0,5` : alt === 'less' ? `P(${label1} > ${label2}) ≥ 0,5` : `İki grubun konum dağılımları eşittir`,
        h1: alt === 'greater' ? `${label1} dağılımı daha yüksek konumdadır` : alt === 'less' ? `${label1} dağılımı daha düşük konumdadır` : `İki grubun konum dağılımları farklıdır`
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 4. EŞLEŞTİRİLMİŞ (BAĞIMLI) İKİ ÖLÇÜM TESTLERİ
   * ------------------------------------------------------------------------ */
  function pairClean(raw1, raw2) {
    const x1 = [];
    const x2 = [];
    const n = Math.min(raw1.length, raw2.length);
    for (let i = 0; i < n; i++) {
      const a = Number(String(raw1[i]).trim().replace(',', '.'));
      const b = Number(String(raw2[i]).trim().replace(',', '.'));
      if (raw1[i] !== null && raw1[i] !== '' && raw2[i] !== null && raw2[i] !== '' && Number.isFinite(a) && Number.isFinite(b)) {
        x1.push(a);
        x2.push(b);
      }
    }
    return { x1, x2, diffs: x1.map((v, i) => v - x2[i]) };
  }

  function pairedTTest(raw1, raw2, opts) {
    opts = opts || {};
    const label1 = opts.label1 || 'Ölçüm 1';
    const label2 = opts.label2 || 'Ölçüm 2';
    const { x1, x2, diffs } = pairClean(raw1, raw2);
    if (diffs.length < 2) throw new Error('Eşleştirilmiş t-testi için en az 2 geçerli çift gereklidir.');
    const base = oneSampleTTest(diffs, 0, opts);
    return {
      ...base,
      id: 'paired-t',
      name: 'Eşleştirilmiş (Bağımlı) İki Örneklem t-Testi',
      groups: [
        { label: label1, n: x1.length, mean: desc.mean(x1), sd: desc.sd(x1, 1), median: desc.median(x1) },
        { label: label2, n: x2.length, mean: desc.mean(x2), sd: desc.sd(x2, 1), median: desc.median(x2) },
        { label: `Fark (${label1} − ${label2})`, n: diffs.length, mean: desc.mean(diffs), sd: desc.sd(diffs, 1), median: desc.median(diffs) }
      ],
      effectSize: { name: "Cohen's d_z", value: base.effectSize.value, interpretation: base.effectSize.interpretation },
      hypotheses: {
        h0: `μ_d = 0 (${label1} ve ${label2} ortalamaları arasında fark yoktur)`,
        h1: opts.alternative === 'greater' ? 'μ_d > 0' : opts.alternative === 'less' ? 'μ_d < 0' : 'μ_d ≠ 0 (anlamlı ortalama farkı vardır)'
      }
    };
  }

  function pairedWilcoxon(raw1, raw2, opts) {
    opts = opts || {};
    const label1 = opts.label1 || 'Ölçüm 1';
    const label2 = opts.label2 || 'Ölçüm 2';
    const { x1, x2, diffs } = pairClean(raw1, raw2);
    const res = wilcoxonSignedRank(diffs, 0, { ...opts, paired: true });
    res.groups = [
      { label: label1, n: x1.length, mean: desc.mean(x1), median: desc.median(x1), iqr: desc.summary(x1).iqr },
      { label: label2, n: x2.length, mean: desc.mean(x2), median: desc.median(x2), iqr: desc.summary(x2).iqr },
      { label: `Fark (${label1} − ${label2})`, n: diffs.length, mean: desc.mean(diffs), median: desc.median(diffs), iqr: desc.summary(diffs).iqr }
    ];
    return res;
  }

  function mcnemarTest(matrix, alpha) {
    alpha = alpha ?? 0.05;
    if (matrix.length !== 2 || matrix[0].length !== 2) {
      throw new Error('McNemar testi yalnızca 2×2 eşleştirilmiş tablolar için uygulanabilir.');
    }
    const a = matrix[0][0], b = matrix[0][1], c = matrix[1][0], d = matrix[1][1];
    const disc = b + c;
    const pExact = disc === 0 ? 1 : dist.binomExactPValue(Math.min(b, c), disc, 0.5, 'two.sided');
    const chi2 = disc === 0 ? 0 : Math.pow(Math.max(0, Math.abs(b - c) - 1), 2) / disc;
    const chi2NoCorr = disc === 0 ? 0 : Math.pow(b - c, 2) / disc;
    const pChi2 = dist.chisqUpperTail(chi2, 1);
    const oddsRatio = c > 0 ? b / c : (b > 0 ? Infinity : 1);
    return {
      id: 'mcnemar',
      name: disc < 25 ? 'McNemar Tam Testi (İkili Eşleştirilmiş)' : 'McNemar Testi (Süreklilik Düzeltmeli)',
      family: 'nonparametric',
      distName: 'chisq',
      statisticLabel: 'χ²',
      statistic: chi2,
      chi2NoCorr,
      pChi2,
      pExact,
      df: 1,
      p: disc < 25 ? pExact : pChi2,
      alpha,
      reject: (disc < 25 ? pExact : pChi2) < alpha,
      matrix,
      discordant: disc,
      b, c,
      oddsRatio,
      criticalInfo: `χ²_tablo = ${dist.fmtTR(dist.chisqQuantile(1 - alpha, 1), 3)} (Uyumsuz çift b+c = ${disc})`,
      effectSize: { name: 'Uyumsuz Odds Oranı (b/c)', value: oddsRatio, interpretation: Number.isFinite(oddsRatio) ? `Kategori değişim oranı: ${dist.fmtTR(oddsRatio, 2)}` : 'Tam tek yönlü değişim' },
      hypotheses: {
        h0: 'İki ölçüm arasında marjinal oran değişimi yoktur (P_b = P_c)',
        h1: 'İki ölçüm arasında anlamlı bir oran değişimi vardır (P_b ≠ P_c)'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 5. k ≥ 3 BAĞIMSIZ GRUP TESTLERİ + POST-HOC
   * ------------------------------------------------------------------------ */
  function oneWayAnova(groupsObj, alpha) {
    alpha = alpha ?? 0.05;
    const groups = groupsObj.map(g => ({
      label: g.label,
      values: desc.cleanNumeric(g.values).values
    })).filter(g => g.values.length > 0);
    const k = groups.length;
    if (k < 2) throw new Error('ANOVA için en az 2 grup gereklidir.');
    let N = 0;
    let grandSum = 0;
    const stats = groups.map(g => {
      const n = g.values.length;
      const m = desc.mean(g.values);
      const s = n > 1 ? desc.sd(g.values, 1) : 0;
      const v = s * s;
      N += n;
      grandSum += m * n;
      return {
        label: g.label, n, mean: m, sd: s, variance: v,
        median: desc.median(g.values), iqr: desc.summary(g.values).iqr
      };
    });
    if (N <= k) throw new Error('Grup içi serbestlik derecesi pozitif olmalıdır (N > k).');
    const grandMean = grandSum / N;
    let ssBetween = 0;
    let ssWithin = 0;
    const residuals = [];
    const fitted = [];
    for (let i = 0; i < k; i++) {
      ssBetween += stats[i].n * Math.pow(stats[i].mean - grandMean, 2);
      for (let j = 0; j < groups[i].values.length; j++) {
        const e = groups[i].values[j] - stats[i].mean;
        ssWithin += e * e;
        residuals.push(e);
        fitted.push(stats[i].mean);
      }
    }
    const ssTotal = ssBetween + ssWithin;
    const dfBetween = k - 1;
    const dfWithin = N - k;
    const msBetween = ssBetween / dfBetween;
    const msWithin = ssWithin / dfWithin;
    const F = msWithin === 0 ? (msBetween === 0 ? 0 : Infinity) : msBetween / msWithin;
    const p = dist.fUpperTail(F, dfBetween, dfWithin);
    const fCrit = dist.fQuantile(1 - alpha, dfBetween, dfWithin);
    const etaSq = ssTotal > 0 ? ssBetween / ssTotal : 0;
    const omegaSq = ssTotal > 0 ? Math.max(0, (ssBetween - dfBetween * msWithin) / (ssTotal + msWithin)) : 0;

    return {
      id: 'one-way-anova',
      name: 'Tek Yönlü Varyans Analizi (ANOVA)',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F',
      statistic: F,
      df1: dfBetween,
      df2: dfWithin,
      df: `${dfBetween}, ${dfWithin}`,
      p,
      alpha,
      reject: p < alpha,
      grandMean,
      k, N,
      table: [
        { source: 'Gruplar Arası', ss: ssBetween, df: dfBetween, ms: msBetween, F, p },
        { source: 'Gruplar İçi (Hata)', ss: ssWithin, df: dfWithin, ms: msWithin, F: null, p: null },
        { source: 'Toplam', ss: ssTotal, df: N - 1, ms: null, F: null, p: null }
      ],
      msWithin,
      ssTotal,
      etaSq,
      omegaSq,
      groups: stats,
      residuals,
      fitted,
      criticalInfo: `F_tablo = ${dist.fmtTR(fCrit, 3)} (sd=${dfBetween}, ${dfWithin})`,
      effectSize: { name: 'η² (Eta Kare)', value: etaSq, omegaSq, interpretation: interpretEtaSq(etaSq) },
      hypotheses: {
        h0: 'Tüm grup ortalamaları birbirine eşittir (μ₁ = μ₂ = … = μₖ)',
        h1: 'En az bir grup ortalaması diğerlerinden farklıdır'
      }
    };
  }

  function welchAnova(groupsObj, alpha) {
    alpha = alpha ?? 0.05;
    const groups = groupsObj.map(g => ({
      label: g.label,
      values: desc.cleanNumeric(g.values).values
    })).filter(g => g.values.length >= 2);
    const k = groups.length;
    if (k < 2) throw new Error('Welch ANOVA için en az 2 gözlemli en az 2 grup gereklidir.');
    const stats = groups.map(g => {
      const n = g.values.length;
      const m = desc.mean(g.values);
      const v = desc.variance(g.values, 1);
      if (v <= 0) throw new Error(`"${g.label}" grubunda varyans sıfır; Welch ANOVA uygulanamaz.`);
      const w = n / v;
      return {
        label: g.label, n, mean: m, sd: Math.sqrt(v), variance: v, w,
        median: desc.median(g.values), iqr: desc.summary(g.values).iqr
      };
    });
    const sumW = stats.reduce((s, g) => s + g.w, 0);
    const xBarW = stats.reduce((s, g) => s + g.w * g.mean, 0) / sumW;
    const lambda = stats.reduce((s, g) => s + Math.pow(1 - g.w / sumW, 2) / (g.n - 1), 0);
    const num = stats.reduce((s, g) => s + g.w * Math.pow(g.mean - xBarW, 2), 0) / (k - 1);
    const den = 1 + ((2 * (k - 2)) / (k * k - 1)) * lambda;
    const F = num / den;
    const df1 = k - 1;
    const df2 = (k * k - 1) / (3 * lambda);
    const p = dist.fUpperTail(F, df1, df2);
    const fCrit = dist.fQuantile(1 - alpha, df1, df2);

    // Yaklaşık η² bilgisi için
    const anovaInfo = oneWayAnova(groupsObj, alpha);
    return {
      id: 'welch-anova',
      name: 'Welch Tek Yönlü ANOVA (Eşit Olmayan Varyanslar)',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F (Welch)',
      statistic: F,
      df1,
      df2,
      df: `${df1}, ${dist.fmtTR(df2, 2)}`,
      p,
      alpha,
      reject: p < alpha,
      k,
      N: anovaInfo.N,
      groups: stats,
      residuals: anovaInfo.residuals,
      fitted: anovaInfo.fitted,
      etaSq: anovaInfo.etaSq,
      criticalInfo: `F_tablo = ${dist.fmtTR(fCrit, 3)} (sd=${df1}, ${dist.fmtTR(df2, 1)})`,
      effectSize: { name: 'η² (Bilgi amaçlı)', value: anovaInfo.etaSq, interpretation: interpretEtaSq(anovaInfo.etaSq) },
      hypotheses: {
        h0: 'Tüm grup ortalamaları birbirine eşittir (μ₁ = μ₂ = … = μₖ)',
        h1: 'En az bir grup ortalaması diğerlerinden farklıdır'
      }
    };
  }

  function kruskalWallis(groupsObj, alpha) {
    alpha = alpha ?? 0.05;
    const groups = groupsObj.map(g => ({
      label: g.label,
      values: desc.cleanNumeric(g.values).values
    })).filter(g => g.values.length > 0);
    const k = groups.length;
    if (k < 2) throw new Error('Kruskal–Wallis testi için en az 2 grup gereklidir.');
    const combined = [];
    const membership = [];
    groups.forEach((g, gi) => {
      g.values.forEach(v => {
        combined.push(v);
        membership.push(gi);
      });
    });
    const N = combined.length;
    const { ranks, tieSizes } = desc.rankData(combined);
    const rankSums = new Array(k).fill(0);
    for (let i = 0; i < N; i++) rankSums[membership[i]] += ranks[i];
    let Hraw = 0;
    for (let gi = 0; gi < k; gi++) {
      const ni = groups[gi].values.length;
      Hraw += (rankSums[gi] * rankSums[gi]) / ni;
    }
    Hraw = (12 / (N * (N + 1))) * Hraw - 3 * (N + 1);
    const tieFactor = 1 - desc.tieCorrectionSum(tieSizes) / (N * N * N - N);
    const H = tieFactor > 0 ? Hraw / tieFactor : Hraw;
    const df = k - 1;
    const p = dist.chisqUpperTail(H, df);
    const chiCrit = dist.chisqQuantile(1 - alpha, df);
    const eta2H = N > k ? Math.max(0, (H - k + 1) / (N - k)) : 0;

    const stats = groups.map((g, gi) => {
      const sm = desc.summary(g.values);
      return {
        label: g.label,
        n: g.values.length,
        mean: sm.mean,
        sd: sm.sd,
        median: sm.median,
        iqr: sm.iqr,
        meanRank: rankSums[gi] / g.values.length,
        sumRank: rankSums[gi]
      };
    });

    return {
      id: 'kruskal-wallis',
      name: 'Kruskal–Wallis H Testi',
      family: 'nonparametric',
      distName: 'chisq',
      statisticLabel: 'H (χ²)',
      statistic: H,
      Hraw,
      df,
      p,
      alpha,
      reject: p < alpha,
      k, N,
      hasTies: tieSizes.length > 0,
      groups: stats,
      criticalInfo: `χ²_tablo = ${dist.fmtTR(chiCrit, 3)} (sd=${df})`,
      effectSize: { name: 'η²_H (Epsilon/Eta²)', value: eta2H, interpretation: interpretEtaSq(eta2H) },
      hypotheses: {
        h0: 'Tüm grupların sıra dağılımları / konumları eşittir',
        h1: 'En az bir grubun konumu diğerlerinden farklıdır'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * POST-HOC TESTLER: Tukey HSD, Games–Howell, Dunn
   * ------------------------------------------------------------------------ */
  function tukeyHSD(groupsObj, alpha) {
    alpha = alpha ?? 0.05;
    const anova = oneWayAnova(groupsObj, alpha);
    const k = anova.k;
    const dfW = anova.table[1].df;
    const mse = anova.msWithin;
    const qCrit = dist.tukeyQuantile(1 - alpha, k, dfW);
    const pairs = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const g1 = anova.groups[i];
        const g2 = anova.groups[j];
        const diff = g2.mean - g1.mean;
        // R TukeyHSD / studentized range: q = |diff| / sqrt(MSE/2 * (1/n1 + 1/n2))
        const seQ = Math.sqrt((mse / 2) * (1 / g1.n + 1 / g2.n));
        const q = seQ > 0 ? Math.abs(diff) / seQ : 0;
        const pAdj = dist.tukeyUpperTail(q, k, dfW);
        const halfWidth = qCrit * seQ;
        pairs.push({
          group1: g1.label,
          group2: g2.label,
          diff,
          se: seQ,
          statisticLabel: 'q',
          statistic: q,
          df: dfW,
          ciLow: diff - halfWidth,
          ciHigh: diff + halfWidth,
          pRaw: pAdj,
          pAdj,
          significant: pAdj < alpha
        });
      }
    }
    return { name: 'Tukey HSD', method: 'Aile-bazlı hata kontrolü (eşit varyans)', alpha, qCrit, pairs };
  }

  function gamesHowell(groupsObj, alpha) {
    alpha = alpha ?? 0.05;
    const groups = groupsObj.map(g => ({
      label: g.label,
      values: desc.cleanNumeric(g.values).values
    })).filter(g => g.values.length >= 2);
    const k = groups.length;
    const stats = groups.map(g => ({
      label: g.label,
      n: g.values.length,
      mean: desc.mean(g.values),
      variance: desc.variance(g.values, 1)
    }));
    const pairs = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const g1 = stats[i];
        const g2 = stats[j];
        const diff = g2.mean - g1.mean;
        const a = g1.variance / g1.n;
        const b = g2.variance / g2.n;
        const seQ = Math.sqrt(0.5 * (a + b));
        const q = seQ > 0 ? Math.abs(diff) / seQ : 0;
        const df = Math.pow(a + b, 2) / ((a * a) / (g1.n - 1) + (b * b) / (g2.n - 1));
        const pAdj = dist.tukeyUpperTail(q, k, df);
        const qCrit = dist.tukeyQuantile(1 - alpha, k, df);
        const halfWidth = qCrit * seQ;
        pairs.push({
          group1: g1.label,
          group2: g2.label,
          diff,
          se: seQ,
          statisticLabel: 'q',
          statistic: q,
          df,
          ciLow: diff - halfWidth,
          ciHigh: diff + halfWidth,
          pRaw: pAdj,
          pAdj,
          significant: pAdj < alpha
        });
      }
    }
    return { name: 'Games–Howell', method: 'Eşit olmayan varyans & örneklem büyüklüğü uyumlu', alpha, pairs };
  }

  function dunnTest(groupsObj, alpha, adjustMethod) {
    alpha = alpha ?? 0.05;
    adjustMethod = adjustMethod || 'bonferroni';
    const groups = groupsObj.map(g => ({
      label: g.label,
      values: desc.cleanNumeric(g.values).values
    })).filter(g => g.values.length > 0);
    const k = groups.length;
    const combined = [];
    const membership = [];
    groups.forEach((g, gi) => {
      g.values.forEach(v => {
        combined.push(v);
        membership.push(gi);
      });
    });
    const N = combined.length;
    const { ranks, tieSizes } = desc.rankData(combined);
    const rankSums = new Array(k).fill(0);
    for (let i = 0; i < N; i++) rankSums[membership[i]] += ranks[i];
    const meanRanks = rankSums.map((rs, i) => rs / groups[i].values.length);
    const baseVar = (N * (N + 1)) / 12 - desc.tieCorrectionSum(tieSizes) / (12 * (N - 1));

    const pairs = [];
    const pRaws = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const ni = groups[i].values.length;
        const nj = groups[j].values.length;
        const diff = meanRanks[j] - meanRanks[i];
        const se = Math.sqrt(Math.max(1e-12, baseVar * (1 / ni + 1 / nj)));
        const z = diff / se;
        const pRaw = Math.min(1, 2 * (1 - dist.normalCDF(Math.abs(z))));
        pRaws.push(pRaw);
        pairs.push({
          group1: groups[i].label,
          group2: groups[j].label,
          diff,
          se,
          statisticLabel: 'Z',
          statistic: z,
          df: null,
          ciLow: null,
          ciHigh: null,
          pRaw
        });
      }
    }
    const pAdjs = pAdjust(pRaws, adjustMethod);
    pairs.forEach((pair, idx) => {
      pair.pAdj = pAdjs[idx];
      pair.significant = pair.pAdj < alpha;
    });
    return {
      name: `Dunn Testi (${adjustMethod === 'holm' ? 'Holm' : 'Bonferroni'} düzeltmeli)`,
      method: `Sıra ortalaması karşılaştırması (${adjustMethod === 'holm' ? 'Holm' : 'Bonferroni'})`,
      alpha,
      adjustMethod,
      pairs
    };
  }

  /* --------------------------------------------------------------------------
   * 6. k ≥ 3 BAĞIMLI ÖLÇÜM (RM-ANOVA, Friedman S, Cochran Q)
   * ------------------------------------------------------------------------ */
  function repeatedMeasuresAnova(matrix, labels, alpha) {
    alpha = alpha ?? 0.05;
    // matrix: n satır (birey) × k sütun (tekrarlı ölçüm)
    const complete = matrix.filter(row => row.every(v => Number.isFinite(v)));
    const n = complete.length;
    const k = complete[0]?.length || 0;
    if (n < 2 || k < 2) throw new Error('Tekrarlı ölçümler ANOVA için en az 2 birey ve 2 ölçüm gereklidir.');
    const colMeans = Array.from({ length: k }, (_, j) => desc.mean(complete.map(r => r[j])));
    const rowMeans = complete.map(r => desc.mean(r));
    const grandMean = desc.mean(rowMeans);

    let ssCond = 0;
    let ssSubj = 0;
    let ssTotal = 0;
    for (let j = 0; j < k; j++) ssCond += n * Math.pow(colMeans[j] - grandMean, 2);
    for (let i = 0; i < n; i++) {
      ssSubj += k * Math.pow(rowMeans[i] - grandMean, 2);
      for (let j = 0; j < k; j++) ssTotal += Math.pow(complete[i][j] - grandMean, 2);
    }
    const ssErr = Math.max(0, ssTotal - ssCond - ssSubj);
    const dfCond = k - 1;
    const dfSubj = n - 1;
    const dfErr = (n - 1) * (k - 1);
    const msCond = ssCond / dfCond;
    const msErr = ssErr / dfErr;
    const F = msErr === 0 ? 0 : msCond / msErr;
    const p = dist.fUpperTail(F, dfCond, dfErr);
    const eta2p = (ssCond + ssErr) > 0 ? ssCond / (ssCond + ssErr) : 0;

    // Greenhouse–Geisser küresellik (epsilon) hesabı
    const S = Array.from({ length: k }, () => new Array(k).fill(0));
    for (let j = 0; j < k; j++) {
      for (let l = 0; l < k; l++) {
        let cov = 0;
        for (let i = 0; i < n; i++) cov += (complete[i][j] - colMeans[j]) * (complete[i][l] - colMeans[l]);
        S[j][l] = cov / (n - 1);
      }
    }
    const rowSMeans = S.map(r => desc.mean(r));
    const grandSMean = desc.mean(rowSMeans);
    let sumDiag = 0;
    let sumSqDev = 0;
    for (let j = 0; j < k; j++) {
      sumDiag += S[j][j] - grandSMean;
      for (let l = 0; l < k; l++) {
        const d = S[j][l] - rowSMeans[j] - rowSMeans[l] + grandSMean;
        sumSqDev += d * d;
      }
    }
    const epsGG = (k > 2 && sumSqDev > 0) ? Math.min(1, Math.max(1 / (k - 1), (sumDiag * sumDiag) / ((k - 1) * sumSqDev))) : 1;
    const pGG = dist.fUpperTail(F, dfCond * epsGG, dfErr * epsGG);

    const groups = colMeans.map((m, j) => {
      const vals = complete.map(r => r[j]);
      return { label: labels[j], n, mean: m, sd: desc.sd(vals, 1), median: desc.median(vals), iqr: desc.summary(vals).iqr };
    });
    return {
      id: 'rm-anova',
      name: 'Tekrarlı Ölçümler Tek Yönlü ANOVA',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F',
      statistic: F,
      df1: dfCond,
      df2: dfErr,
      df: `${dfCond}, ${dfErr}`,
      p,
      pGG,
      epsilonGG: epsGG,
      alpha,
      reject: p < alpha,
      groups,
      table: [
        { source: 'Ölçümler (Zaman/Koşul)', ss: ssCond, df: dfCond, ms: msCond, F, p },
        { source: 'Bireyler (Blok)', ss: ssSubj, df: dfSubj, ms: ssSubj / dfSubj, F: null, p: null },
        { source: 'Hata (Etkileşim)', ss: ssErr, df: dfErr, ms: msErr, F: null, p: null }
      ],
      criticalInfo: `F_tablo = ${dist.fmtTR(dist.fQuantile(1 - alpha, dfCond, dfErr), 3)} | GG ε̂ = ${dist.fmtTR(epsGG, 3)} (p_GG = ${dist.fmtP(pGG)})`,
      effectSize: { name: 'Kısmi η²_p', value: eta2p, interpretation: interpretEtaSq(eta2p) },
      hypotheses: {
        h0: 'Tüm tekrarlı ölçüm ortalamaları eşittir (μ₁ = μ₂ = … = μₖ)',
        h1: 'En az bir ölçüm zamanı/koşulu diğerlerinden farklıdır'
      }
    };
  }

  function friedmanTest(matrix, labels, alpha) {
    alpha = alpha ?? 0.05;
    const complete = matrix.filter(row => row.every(v => Number.isFinite(v)));
    const n = complete.length;
    const k = complete[0]?.length || 0;
    if (n < 2 || k < 2) throw new Error('Friedman testi için en az 2 birey ve 2 ölçüm gereklidir.');
    const colRankSums = new Array(k).fill(0);
    let tieSum = 0;
    for (let i = 0; i < n; i++) {
      const { ranks, tieSizes } = desc.rankData(complete[i]);
      tieSum += desc.tieCorrectionSum(tieSizes);
      for (let j = 0; j < k; j++) colRankSums[j] += ranks[j];
    }
    const num = (12 / (n * k * (k + 1))) * colRankSums.reduce((s, r) => s + r * r, 0) - 3 * n * (k + 1);
    const den = 1 - tieSum / (n * k * (k * k - 1));
    const Q = den > 0 ? num / den : num;
    const df = k - 1;
    const p = dist.chisqUpperTail(Q, df);
    const kendallW = Q / (n * (k - 1));

    // Holm düzeltmeli ikili Wilcoxon post-hoc
    const pairs = [];
    const pRaws = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const c1 = complete.map(r => r[i]);
        const c2 = complete.map(r => r[j]);
        const w = pairedWilcoxon(c1, c2, { alpha, label1: labels[i], label2: labels[j] });
        pRaws.push(w.p);
        pairs.push({
          group1: labels[i],
          group2: labels[j],
          diff: desc.median(c2) - desc.median(c1),
          se: null,
          statisticLabel: 'V',
          statistic: w.statistic,
          df: null,
          pRaw: w.p
        });
      }
    }
    const pAdjs = pAdjust(pRaws, 'holm');
    pairs.forEach((pr, idx) => {
      pr.pAdj = pAdjs[idx];
      pr.significant = pr.pAdj < alpha;
    });

    const groups = colRankSums.map((rs, j) => {
      const vals = complete.map(r => r[j]);
      return { label: labels[j], n, meanRank: rs / n, sumRank: rs, median: desc.median(vals), iqr: desc.summary(vals).iqr, mean: desc.mean(vals) };
    });

    return {
      id: 'friedman',
      name: 'Friedman S Testi (Bağımlı k Ölçüm)',
      family: 'nonparametric',
      distName: 'chisq',
      statisticLabel: 'χ²_F',
      statistic: Q,
      df,
      p,
      alpha,
      reject: p < alpha,
      groups,
      postHoc: { name: 'İkili Wilcoxon (Holm düzeltmeli)', method: 'Eşleştirilmiş sıra testi + Holm düzeltmesi', alpha, pairs },
      criticalInfo: `χ²_tablo = ${dist.fmtTR(dist.chisqQuantile(1 - alpha, df), 3)} (sd=${df})`,
      effectSize: { name: "Kendall's W", value: kendallW, interpretation: interpretR(kendallW) },
      hypotheses: {
        h0: 'Tüm bağımlı koşulların sıra dağılımları aynıdır',
        h1: 'En az bir koşulun dağılımı diğerlerinden farklıdır'
      }
    };
  }

  function cochranQTest(binaryMatrix, labels, alpha) {
    alpha = alpha ?? 0.05;
    const n = binaryMatrix.length;
    const k = binaryMatrix[0]?.length || 0;
    if (n < 2 || k < 2) throw new Error('Cochran Q testi için en az 2 birey ve 2 ikili sütun gereklidir.');
    const colSums = new Array(k).fill(0);
    const rowSums = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < k; j++) {
        const v = binaryMatrix[i][j] ? 1 : 0;
        colSums[j] += v;
        rowSums[i] += v;
      }
    }
    const T = colSums.reduce((a, b) => a + b, 0);
    const sumC2 = colSums.reduce((s, c) => s + c * c, 0);
    const sumR2 = rowSums.reduce((s, r) => s + r * r, 0);
    const den = k * T - sumR2;
    const Q = den === 0 ? 0 : ((k - 1) * (k * sumC2 - T * T)) / den;
    const df = k - 1;
    const p = dist.chisqUpperTail(Q, df);
    return {
      id: 'cochran-q',
      name: 'Cochran Q Testi (İkili Bağımlı k Ölçüm)',
      family: 'nonparametric',
      distName: 'chisq',
      statisticLabel: 'Q',
      statistic: Q,
      df,
      p,
      alpha,
      reject: p < alpha,
      groups: colSums.map((c, j) => ({ label: labels[j], n, count1: c, prop1: c / n })),
      criticalInfo: `χ²_tablo = ${dist.fmtTR(dist.chisqQuantile(1 - alpha, df), 3)} (sd=${df})`,
      effectSize: { name: 'Oran aralığı', value: Math.max(...colSums) / n - Math.min(...colSums) / n, interpretation: 'Koşullar arası başarı oranı farkı' },
      hypotheses: {
        h0: 'Tüm koşullarda başarı/olumluluk oranları eşittir (P₁ = P₂ = … = Pₖ)',
        h1: 'En az bir koşulun başarı oranı diğerlerinden farklıdır'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 7. İKİ YÖNLÜ ANOVA (Dengeli ve Dengesiz Tasarımlar için OLS Tip II)
   * ------------------------------------------------------------------------ */
  function twoWayAnova(rawY, rawA, rawB, nameA, nameB, alpha) {
    alpha = alpha ?? 0.05;
    const rows = [];
    for (let i = 0; i < Math.min(rawY.length, rawA.length, rawB.length); i++) {
      const y = Number(String(rawY[i]).trim().replace(',', '.'));
      const a = rawA[i] !== null && rawA[i] !== undefined ? String(rawA[i]).trim() : '';
      const b = rawB[i] !== null && rawB[i] !== undefined ? String(rawB[i]).trim() : '';
      if (Number.isFinite(y) && a !== '' && b !== '') rows.push({ y, a, b });
    }
    const levelsA = Array.from(new Set(rows.map(r => r.a))).sort((x, y) => x.localeCompare(y, 'tr'));
    const levelsB = Array.from(new Set(rows.map(r => r.b))).sort((x, y) => x.localeCompare(y, 'tr'));
    if (levelsA.length < 2 || levelsB.length < 2) {
      throw new Error('İki yönlü ANOVA için her iki faktörün de en az 2 düzeyi olmalıdır.');
    }
    const yVec = rows.map(r => r.y);
    const n = rows.length;
    const pA = levelsA.length - 1;
    const pB = levelsB.length - 1;

    function buildDesign(incA, incB, incInt) {
      return rows.map(r => {
        const x = [1];
        const aD = incA ? levelsA.slice(1).map(lv => (r.a === lv ? 1 : 0)) : [];
        const bD = incB ? levelsB.slice(1).map(lv => (r.b === lv ? 1 : 0)) : [];
        if (incA) x.push(...aD);
        if (incB) x.push(...bD);
        if (incInt) {
          for (let ia = 0; ia < pA; ia++) {
            for (let ib = 0; ib < pB; ib++) x.push(aD[ia] * bD[ib]);
          }
        }
        return x;
      });
    }

    const fitFull = solveOLS(buildDesign(true, true, true), yVec);
    const fitAdd = solveOLS(buildDesign(true, true, false), yVec);
    const fitOnlyB = solveOLS(buildDesign(false, true, false), yVec);
    const fitOnlyA = solveOLS(buildDesign(true, false, false), yVec);
    if (!fitFull || !fitAdd || !fitOnlyB || !fitOnlyA) {
      throw new Error('Hücrelerde eksik kombinasyonlar olduğu için etkileşimli tam model kurulamadı.');
    }

    const dfRes = fitFull.dfRes;
    const sseRes = fitFull.sse;
    const mseRes = fitFull.mse;

    // Tip II kareler toplamı (İST347 s.183 — car::Anova type = 2 uyumlu)
    const ssInt = Math.max(0, fitAdd.sse - sseRes);
    const ssA = Math.max(0, fitOnlyB.sse - fitAdd.sse);
    const ssB = Math.max(0, fitOnlyA.sse - fitAdd.sse);
    const dfInt = pA * pB;
    const msA = ssA / pA;
    const msB = ssB / pB;
    const msInt = ssInt / dfInt;

    const FA = mseRes > 0 ? msA / mseRes : 0;
    const FB = mseRes > 0 ? msB / mseRes : 0;
    const FInt = mseRes > 0 ? msInt / mseRes : 0;

    const pAVal = dist.fUpperTail(FA, pA, dfRes);
    const pBVal = dist.fUpperTail(FB, pB, dfRes);
    const pIntVal = dist.fUpperTail(FInt, dfInt, dfRes);

    // Hücre özetleri (Etkileşim grafiği için)
    const cellMeans = [];
    for (const lvA of levelsA) {
      for (const lvB of levelsB) {
        const vals = rows.filter(r => r.a === lvA && r.b === lvB).map(r => r.y);
        cellMeans.push({
          a: lvA, b: lvB, n: vals.length,
          mean: vals.length ? desc.mean(vals) : NaN,
          sd: vals.length > 1 ? desc.sd(vals, 1) : NaN
        });
      }
    }

    return {
      id: 'two-way-anova',
      name: 'İki Yönlü Varyans Analizi (Tip II Kareler Toplamı)',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F (Etkileşim)',
      statistic: FInt,
      df1: dfInt,
      df2: dfRes,
      df: `${dfInt}, ${dfRes}`,
      p: pIntVal,
      alpha,
      reject: pIntVal < alpha || pAVal < alpha || pBVal < alpha,
      levelsA, levelsB,
      nameA: nameA || 'Faktör A',
      nameB: nameB || 'Faktör B',
      cellMeans,
      residuals: fitFull.residuals,
      fitted: fitFull.fitted,
      table: [
        { source: nameA || 'Faktör A', ss: ssA, df: pA, ms: msA, F: FA, p: pAVal, eta2p: ssA / (ssA + sseRes) },
        { source: nameB || 'Faktör B', ss: ssB, df: pB, ms: msB, F: FB, p: pBVal, eta2p: ssB / (ssB + sseRes) },
        { source: `${nameA || 'A'} × ${nameB || 'B'} (Etkileşim)`, ss: ssInt, df: dfInt, ms: msInt, F: FInt, p: pIntVal, eta2p: ssInt / (ssInt + sseRes) },
        { source: 'Hata (Artıklar)', ss: sseRes, df: dfRes, ms: mseRes, F: null, p: null, eta2p: null }
      ],
      effectSize: { name: 'Kısmi η²_p (Etkileşim)', value: ssInt / (ssInt + sseRes), interpretation: interpretEtaSq(ssInt / (ssInt + sseRes)) },
      criticalInfo: `Etkileşim p = ${dist.fmtP(pIntVal)} | ${nameA} p = ${dist.fmtP(pAVal)} | ${nameB} p = ${dist.fmtP(pBVal)}`,
      hypotheses: {
        h0: 'Ana etkiler ve faktörler arası etkileşim yoktur',
        h1: 'En az bir ana etki veya etkileşim istatistiksel olarak anlamlıdır'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 8. KATEGORİK TESTLER (Ki-Kare Uyum İyiliği, Bağımsızlık, Fisher Kesin)
   * ------------------------------------------------------------------------ */
  function chiSquareGoodnessOfFit(observed, probs, labels, alpha) {
    alpha = alpha ?? 0.05;
    const k = observed.length;
    const N = observed.reduce((a, b) => a + b, 0);
    if (k < 2 || N <= 0) throw new Error('Uyum iyiliği testi için en az 2 kategori ve pozitif toplam gereklidir.');
    const expProbs = probs && probs.length === k
      ? probs.map(p => p / probs.reduce((a, b) => a + b, 0))
      : new Array(k).fill(1 / k);
    let chi2 = 0;
    const rows = observed.map((obs, i) => {
      const exp = N * expProbs[i];
      const contrib = exp > 0 ? Math.pow(obs - exp, 2) / exp : 0;
      chi2 += contrib;
      return { label: labels ? labels[i] : `Kategori ${i + 1}`, observed: obs, expected: exp, prob: expProbs[i], contribution: contrib };
    });
    const df = k - 1;
    const p = dist.chisqUpperTail(chi2, df);
    const chiCrit = dist.chisqQuantile(1 - alpha, df);
    const lt5 = rows.filter(r => r.expected < 5).length;
    return {
      id: 'chi-square-gof',
      name: 'Ki-Kare Uyum İyiliği Testi',
      family: 'categorical',
      distName: 'chisq',
      statisticLabel: 'χ²',
      statistic: chi2,
      df,
      p,
      alpha,
      reject: p < alpha,
      N,
      rows,
      assumptionPassed: rows.every(r => r.expected >= 1) && (lt5 / k) <= 0.2,
      criticalInfo: `χ²_tablo = ${dist.fmtTR(chiCrit, 3)} (sd=${df})`,
      effectSize: { name: "Cohen's w", value: Math.sqrt(chi2 / N), interpretation: interpretCramerV(Math.sqrt(chi2 / N), 1) },
      hypotheses: {
        h0: 'Gözlenen frekanslar beklenen dağılıma (oranlara) uymaktadır',
        h1: 'Gözlenen frekanslar beklenen dağılımdan anlamlı şekilde farklıdır'
      }
    };
  }

  function chiSquareIndependence(contingency, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const { rowLabels, colLabels, matrix } = contingency;
    const r = matrix.length;
    const c = matrix[0].length;
    if (r < 2 || c < 2) throw new Error('Bağımsızlık testi için en az 2×2 çapraz tablo gereklidir.');
    const check = assump.checkContingencyAssumptions(matrix);
    let chi2Raw = 0;
    let chi2Yates = 0;
    const stdResiduals = [];
    for (let i = 0; i < r; i++) {
      const sRow = [];
      for (let j = 0; j < c; j++) {
        const obs = matrix[i][j];
        const exp = check.expected[i][j];
        chi2Raw += exp > 0 ? Math.pow(obs - exp, 2) / exp : 0;
        const absDiff = Math.max(0, Math.abs(obs - exp) - 0.5);
        chi2Yates += exp > 0 ? (absDiff * absDiff) / exp : 0;
        sRow.push(exp > 0 ? (obs - exp) / Math.sqrt(exp) : 0);
      }
      stdResiduals.push(sRow);
    }
    const useYates = r === 2 && c === 2 && opts.yates !== false;
    const chi2 = useYates ? chi2Yates : chi2Raw;
    const df = (r - 1) * (c - 1);
    const p = dist.chisqUpperTail(chi2, df);
    const pRaw = dist.chisqUpperTail(chi2Raw, df);
    const dfMin = Math.min(r, c) - 1;
    const cramerV = check.N > 0 ? Math.sqrt(chi2Raw / (check.N * dfMin)) : 0;
    const chiCrit = dist.chisqQuantile(1 - alpha, df);
    return {
      id: 'chi-square-indep',
      name: useYates ? 'Ki-Kare Bağımsızlık Testi (Yates Düzeltmeli)' : 'Pearson Ki-Kare Bağımsızlık Testi',
      family: 'categorical',
      distName: 'chisq',
      statisticLabel: 'χ²',
      statistic: chi2,
      chi2Raw,
      pRaw,
      useYates,
      df,
      p,
      alpha,
      reject: p < alpha,
      rowLabels, colLabels,
      observed: matrix,
      expected: check.expected,
      rowSums: check.rowSums,
      colSums: check.colSums,
      stdResiduals,
      N: check.N,
      assumption: check,
      criticalInfo: `χ²_tablo = ${dist.fmtTR(chiCrit, 3)} (sd=${df})`,
      effectSize: { name: "Cramér's V", value: cramerV, interpretation: interpretCramerV(cramerV, dfMin) },
      hypotheses: {
        h0: 'İki kategorik değişken birbirinden bağımsızdır',
        h1: 'İki kategorik değişken arasında anlamlı bir ilişki (bağımlılık) vardır'
      }
    };
  }

  function fisherExactTest(contingency, alpha) {
    alpha = alpha ?? 0.05;
    const { rowLabels, colLabels, matrix } = contingency;
    const r = matrix.length;
    const c = matrix[0].length;
    const check = assump.checkContingencyAssumptions(matrix);

    if (r === 2 && c === 2) {
      const a = matrix[0][0], b = matrix[0][1], cc = matrix[1][0], d = matrix[1][1];
      const m = a + b;
      const n = cc + d;
      const k = a + cc;
      const pObs = dist.hypergeomPMF(a, m, n, k);
      const lo = Math.max(0, k - n);
      const hi = Math.min(k, m);
      let p = 0;
      for (let x = lo; x <= hi; x++) {
        const px = dist.hypergeomPMF(x, m, n, k);
        if (px <= pObs * (1 + 1e-7)) p += px;
      }
      p = Math.min(1, p);
      const oddsRatio = (b * cc) > 0 ? (a * d) / (b * cc) : (a * d > 0 ? Infinity : NaN);
      const chi2Info = chiSquareIndependence(contingency, { alpha, yates: false });
      return {
        id: 'fisher-exact',
        name: 'Fisher Kesin Testi (2×2 Tam Hipergeometrik)',
        family: 'categorical',
        distName: 'exact',
        statisticLabel: 'Odds Oranı',
        statistic: oddsRatio,
        df: null,
        p,
        alpha,
        reject: p < alpha,
        rowLabels, colLabels,
        observed: matrix,
        expected: check.expected,
        rowSums: check.rowSums,
        colSums: check.colSums,
        N: check.N,
        assumption: check,
        criticalInfo: 'Tam Hipergeometrik dağılım (beklenen frekans şartı gerektirmez)',
        effectSize: { name: "Cramér's V", value: chi2Info.effectSize.value, interpretation: chi2Info.effectSize.interpretation },
        hypotheses: {
          h0: 'İki kategorik değişken bağımsızdır (Odds oranı = 1)',
          h1: 'İki kategorik değişken arasında anlamlı bir ilişki vardır (Odds oranı ≠ 1)'
        }
      };
    }

    // r × c tablo için sabit marjinal toplamlı Monte Carlo simülasyonu (B = 4000)
    const B = 4000;
    let logPObs = 0;
    const logFact = [0];
    for (let i = 1; i <= check.N; i++) logFact[i] = logFact[i - 1] + Math.log(i);
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) logPObs -= logFact[matrix[i][j]];
    }
    const basePool = [];
    for (let j = 0; j < c; j++) {
      for (let t = 0; t < check.colSums[j]; t++) basePool.push(j);
    }
    // Deterministik hızlı PRNG (Mulberry32)
    let seed = 20261221;
    const rand = () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    let extreme = 0;
    const pool = basePool.slice();
    for (let sim = 0; sim < B; sim++) {
      // Fisher–Yates karıştırma (sabit sütun ve satır toplamları)
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      let idx = 0;
      let logP = 0;
      for (let i = 0; i < r; i++) {
        const rowCounts = new Array(c).fill(0);
        for (let t = 0; t < check.rowSums[i]; t++) rowCounts[pool[idx++]]++;
        for (let j = 0; j < c; j++) logP -= logFact[rowCounts[j]];
      }
      if (logP <= logPObs + 1e-9) extreme++;
    }
    const pSim = (extreme + 1) / (B + 1);
    const chi2Info = chiSquareIndependence(contingency, { alpha, yates: false });
    return {
      id: 'fisher-exact',
      name: `Fisher Kesin Testi (${r}×${c} Monte Carlo, B=${B})`,
      family: 'categorical',
      distName: 'exact',
      statisticLabel: 'χ² (Bilgi)',
      statistic: chi2Info.chi2Raw,
      df: null,
      p: pSim,
      alpha,
      reject: pSim < alpha,
      rowLabels, colLabels,
      observed: matrix,
      expected: check.expected,
      rowSums: check.rowSums,
      colSums: check.colSums,
      N: check.N,
      assumption: check,
      criticalInfo: `Sabit marjinal toplamlı Monte Carlo simülasyonu (B=${B})`,
      effectSize: { name: "Cramér's V", value: chi2Info.effectSize.value, interpretation: chi2Info.effectSize.interpretation },
      hypotheses: {
        h0: 'İki kategorik değişken birbirinden bağımsızdır',
        h1: 'İki kategorik değişken arasında anlamlı bir ilişki vardır'
      }
    };
  }

  /* --------------------------------------------------------------------------
   * 9. KORELASYON ANALİZLERİ (Pearson, Spearman, Kendall τ_b)
   * ------------------------------------------------------------------------ */
  function pearsonCorrelation(rawX, rawY, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const { x1: x, x2: y } = pairClean(rawX, rawY);
    const n = x.length;
    if (n < 3) throw new Error('Pearson korelasyonu için en az 3 geçerli çift gereklidir.');
    const mx = desc.mean(x), my = desc.mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      const dx = x[i] - mx, dy = y[i] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    const r = (sxx === 0 || syy === 0) ? 0 : Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
    const df = n - 2;
    const t = Math.abs(r) >= 1 ? (r > 0 ? Infinity : -Infinity) : (r * Math.sqrt(df)) / Math.sqrt(1 - r * r);
    const p = 2 * Math.min(dist.tCDF(t, df), 1 - dist.tCDF(t, df));
    let ci = [NaN, NaN];
    if (n > 3 && Math.abs(r) < 1) {
      const fz = 0.5 * Math.log((1 + r) / (1 - r));
      const seZ = 1 / Math.sqrt(n - 3);
      const zCrit = dist.normalQuantile(1 - alpha / 2);
      ci = [Math.tanh(fz - zCrit * seZ), Math.tanh(fz + zCrit * seZ)];
    }
    return {
      id: 'pearson-cor',
      name: 'Pearson Momentler Çarpımı Korelasyonu',
      family: 'parametric',
      distName: 't',
      statisticLabel: 'r',
      statistic: r,
      t, df, p, alpha,
      reject: p < alpha,
      n, x, y, ci,
      cov: sxy / (n - 1),
      criticalInfo: `t = ${dist.fmtTR(t, 3)} | ±t_tablo = ±${dist.fmtTR(dist.tQuantile(1 - alpha / 2, df), 3)} (sd=${df})`,
      effectSize: { name: 'r² (Paylaşılan varyans)', value: r * r, interpretation: `${interpretR(r)} (${r >= 0 ? 'pozitif' : 'negatif'} yönlü)` },
      hypotheses: {
        h0: 'ρ = 0 (iki değişken arasında doğrusal ilişki yoktur)',
        h1: 'ρ ≠ 0 (iki değişken arasında anlamlı doğrusal ilişki vardır)'
      }
    };
  }

  function spearmanCorrelation(rawX, rawY, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const { x1: x, x2: y } = pairClean(rawX, rawY);
    const n = x.length;
    if (n < 3) throw new Error('Spearman korelasyonu için en az 3 geçerli çift gereklidir.');
    const rx = desc.rankData(x).ranks;
    const ry = desc.rankData(y).ranks;
    // Sıralar üzerinden Pearson korelasyonu (tie'ları otomatik ve doğru ele alır)
    const pRes = pearsonCorrelation(rx, ry, opts);
    const rho = pRes.statistic;
    const df = n - 2;
    const t = Math.abs(rho) >= 1 ? (rho > 0 ? Infinity : -Infinity) : (rho * Math.sqrt(df)) / Math.sqrt(1 - rho * rho);
    const p = 2 * Math.min(dist.tCDF(t, df), 1 - dist.tCDF(t, df));
    return {
      id: 'spearman-cor',
      name: 'Spearman Sıra Korelasyon Katsayısı (ρ / r_s)',
      family: 'nonparametric',
      distName: 't',
      statisticLabel: 'r_s',
      statistic: rho,
      t, df, p, alpha,
      reject: p < alpha,
      n, x, y,
      ci: null,
      criticalInfo: `t = ${dist.fmtTR(t, 3)} | sd=${df} (eşitlik düzeltmeli sıralama)`,
      effectSize: { name: 'r_s', value: rho, interpretation: `${interpretR(rho)} (${rho >= 0 ? 'pozitif' : 'negatif'} monoton)` },
      hypotheses: {
        h0: 'ρ_s = 0 (iki değişken arasında monoton ilişki yoktur)',
        h1: 'ρ_s ≠ 0 (iki değişken arasında anlamlı monoton ilişki vardır)'
      }
    };
  }

  function kendallCorrelation(rawX, rawY, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const { x1: x, x2: y } = pairClean(rawX, rawY);
    const n = x.length;
    if (n < 3) throw new Error('Kendall korelasyonu için en az 3 geçerli çift gereklidir.');
    let conc = 0, disc = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = x[i] - x[j];
        const dy = y[i] - y[j];
        const prod = dx * dy;
        if (prod > 0) conc++;
        else if (prod < 0) disc++;
      }
    }
    const tx = desc.rankData(x).tieSizes;
    const ty = desc.rankData(y).tieSizes;
    const n0 = (n * (n - 1)) / 2;
    const n1 = tx.reduce((s, t) => s + (t * (t - 1)) / 2, 0);
    const n2 = ty.reduce((s, t) => s + (t * (t - 1)) / 2, 0);
    const den = Math.sqrt(Math.max(1e-12, (n0 - n1) * (n0 - n2)));
    const S = conc - disc;
    const tau = S / den;

    // Tie düzeltmeli varyans (Kendall τ_b)
    const v0 = n * (n - 1) * (2 * n + 5);
    const vt = tx.reduce((s, t) => s + t * (t - 1) * (2 * t + 5), 0);
    const vu = ty.reduce((s, t) => s + t * (t - 1) * (2 * t + 5), 0);
    const v1 = (n1 * n2) / (n * (n - 1) / 2);
    const v2 = (tx.reduce((s, t) => s + t * (t - 1) * (t - 2), 0) * ty.reduce((s, t) => s + t * (t - 1) * (t - 2), 0)) / (9 * n * (n - 1) * (n - 2));
    const varS = Math.max(1e-12, (v0 - vt - vu) / 18 + (tx.reduce((s, t) => s + t * (t - 1), 0) * ty.reduce((s, t) => s + t * (t - 1), 0)) / (2 * n * (n - 1)) + v2);
    const z = S / Math.sqrt(varS);
    const p = Math.min(1, 2 * (1 - dist.normalCDF(Math.abs(z))));
    void v1;
    return {
      id: 'kendall-cor',
      name: 'Kendall τ_b Sıra Korelasyon Katsayısı',
      family: 'nonparametric',
      distName: 'z',
      statisticLabel: 'τ_b',
      statistic: tau,
      z, df: null, p, alpha,
      reject: p < alpha,
      n, x, y, conc, disc,
      ci: null,
      criticalInfo: `Z = ${dist.fmtTR(z, 3)} (Uyumlu=${conc}, Uyumsuz=${disc})`,
      effectSize: { name: 'τ_b', value: tau, interpretation: `${interpretR(tau)} (${tau >= 0 ? 'pozitif' : 'negatif'} sıralı uyum)` },
      hypotheses: {
        h0: 'τ = 0 (iki değişken arasında sıralı ilişki yoktur)',
        h1: 'τ ≠ 0 (iki değişken arasında anlamlı sıralı ilişki vardır)'
      }
    };
  }

  function correlationMatrix(columns, varNames, method) {
    method = method || 'pearson';
    const p = columns.length;
    const mat = Array.from({ length: p }, () => new Array(p).fill(1));
    const pMat = Array.from({ length: p }, () => new Array(p).fill(0));
    for (let i = 0; i < p; i++) {
      for (let j = i + 1; j < p; j++) {
        try {
          const res = method === 'spearman'
            ? spearmanCorrelation(columns[i], columns[j])
            : method === 'kendall'
              ? kendallCorrelation(columns[i], columns[j])
              : pearsonCorrelation(columns[i], columns[j]);
          mat[i][j] = res.statistic;
          mat[j][i] = res.statistic;
          pMat[i][j] = res.p;
          pMat[j][i] = res.p;
        } catch {
          mat[i][j] = NaN; mat[j][i] = NaN;
          pMat[i][j] = NaN; pMat[j][i] = NaN;
        }
      }
    }
    return { varNames, matrix: mat, pMatrix: pMat, method };
  }

  /* --------------------------------------------------------------------------
   * 10. REGRESYON MODELLERİ (Basit, Çoklu Doğrusal, İkili Lojistik)
   * ------------------------------------------------------------------------ */
  function simpleLinearRegression(rawX, rawY, opts) {
    opts = opts || {};
    const alpha = opts.alpha ?? 0.05;
    const xName = opts.xName || 'X';
    const yName = opts.yName || 'Y';
    const { x1: x, x2: y } = pairClean(rawX, rawY);
    const n = x.length;
    if (n < 3) throw new Error('Basit doğrusal regresyon için en az 3 geçerli çift gereklidir.');
    const mx = desc.mean(x), my = desc.mean(y);
    let sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      const dx = x[i] - mx, dy = y[i] - my;
      sxx += dx * dx; sxy += dx * dy; syy += dy * dy;
    }
    if (sxx === 0) throw new Error('Açıklayıcı değişkenin (X) varyansı sıfır.');
    const b1 = sxy / sxx;
    const b0 = my - b1 * mx;
    const fitted = x.map(xi => b0 + b1 * xi);
    const residuals = y.map((yi, i) => yi - fitted[i]);
    const sse = residuals.reduce((s, e) => s + e * e, 0);
    const ssr = Math.max(0, syy - sse);
    const dfReg = 1;
    const dfRes = n - 2;
    const mse = sse / dfRes;
    const sigma = Math.sqrt(mse);
    const seB1 = Math.sqrt(mse / sxx);
    const seB0 = Math.sqrt(mse * (1 / n + (mx * mx) / sxx));
    const tB0 = b0 / seB0;
    const tB1 = b1 / seB1;
    const pB0 = 2 * Math.min(dist.tCDF(tB0, dfRes), 1 - dist.tCDF(tB0, dfRes));
    const pB1 = 2 * Math.min(dist.tCDF(tB1, dfRes), 1 - dist.tCDF(tB1, dfRes));
    const tCrit = dist.tQuantile(1 - alpha / 2, dfRes);
    const F = ssr / mse;
    const pF = dist.fUpperTail(F, dfReg, dfRes);
    const r2 = syy > 0 ? ssr / syy : 0;
    const adjR2 = 1 - (1 - r2) * ((n - 1) / dfRes);

    // Artık varsayım kontrolleri
    const residNormality = assump.shapiroWilk(residuals, alpha);
    // Breusch–Pagan yaklaşık eş varyans testi (e² ~ X regresyonunun R² * n)
    const e2 = residuals.map(e => e * e);
    const bpCor = pearsonCorrelation(fitted, e2, { alpha });
    const bpStat = n * bpCor.statistic * bpCor.statistic;
    const bpP = dist.chisqUpperTail(bpStat, 1);

    // Durbin–Watson otokorelasyon istatistiği
    let dwNum = 0;
    for (let i = 1; i < n; i++) dwNum += Math.pow(residuals[i] - residuals[i - 1], 2);
    const dw = sse > 0 ? dwNum / sse : 2;

    // Yeni bir x0 için Güven ve Kestirim Aralığı (varsayılan: X ortalaması)
    const x0 = Number.isFinite(opts.xNew) ? opts.xNew : mx;
    const yHat0 = b0 + b1 * x0;
    const ciMargin = tCrit * sigma * Math.sqrt(1 / n + Math.pow(x0 - mx, 2) / sxx);
    const piMargin = tCrit * sigma * Math.sqrt(1 + 1 / n + Math.pow(x0 - mx, 2) / sxx);

    return {
      id: 'simple-regression',
      name: 'Basit Doğrusal Regresyon (EKK)',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F',
      statistic: F,
      df1: dfReg,
      df2: dfRes,
      df: `${dfReg}, ${dfRes}`,
      p: pF,
      alpha,
      reject: pF < alpha,
      n, xName, yName, x, y, fitted, residuals,
      mx, sxx,
      coefficients: [
        { term: 'Sabit (β₀)', estimate: b0, se: seB0, t: tB0, p: pB0, ciLow: b0 - tCrit * seB0, ciHigh: b0 + tCrit * seB0, vif: null },
        { term: xName, estimate: b1, se: seB1, t: tB1, p: pB1, ciLow: b1 - tCrit * seB1, ciHigh: b1 + tCrit * seB1, vif: null }
      ],
      equation: `${yName} = ${dist.fmtTR(b0, 3)} ${b1 >= 0 ? '+' : '−'} ${dist.fmtTR(Math.abs(b1), 3)} × ${xName}`,
      r2, adjR2, sigma, sse, ssr, syy,
      tCrit,
      dw,
      diagnostics: {
        residNormality,
        heteroscedasticity: { test: 'Breusch–Pagan (Yaklaşık)', stat: bpStat, df: 1, p: bpP, passed: bpP >= alpha },
        durbinWatson: dw
      },
      prediction: {
        x0, yHat: yHat0,
        ci: [yHat0 - ciMargin, yHat0 + ciMargin],
        pi: [yHat0 - piMargin, yHat0 + piMargin],
        extrapolated: x0 < Math.min(...x) || x0 > Math.max(...x)
      },
      criticalInfo: `F_tablo = ${dist.fmtTR(dist.fQuantile(1 - alpha, 1, dfRes), 3)} | R² = %${dist.fmtTR(r2 * 100, 1)}`,
      effectSize: { name: 'R² (Belirlilik)', value: r2, interpretation: `${yName} değişkenindeki değişimin %${dist.fmtTR(r2 * 100, 1)}'i açıklanıyor` },
      hypotheses: {
        h0: 'β₁ = 0 (model istatistiksel olarak anlamlı değildir)',
        h1: 'β₁ ≠ 0 (X değişkeni Y üzerinde anlamlı bir doğrusal etkiye sahiptir)'
      }
    };
  }

  function multipleLinearRegression(rawY, rawXs, xNames, yName, alpha) {
    alpha = alpha ?? 0.05;
    const p = rawXs.length;
    const rowsY = [];
    const rowsX = [];
    const len = rawY.length;
    for (let i = 0; i < len; i++) {
      const yVal = Number(String(rawY[i]).trim().replace(',', '.'));
      if (rawY[i] === null || rawY[i] === '' || !Number.isFinite(yVal)) continue;
      let ok = true;
      const xr = [1];
      for (let j = 0; j < p; j++) {
        const xv = Number(String(rawXs[j][i]).trim().replace(',', '.'));
        if (rawXs[j][i] === null || rawXs[j][i] === '' || !Number.isFinite(xv)) {
          ok = false; break;
        }
        xr.push(xv);
      }
      if (ok) { rowsY.push(yVal); rowsX.push(xr); }
    }
    const n = rowsY.length;
    if (n <= p + 1) throw new Error(`Çoklu regresyon için en az ${p + 2} eksiksiz gözlem gereklidir.`);
    const fit = solveOLS(rowsX, rowsY);
    if (!fit) throw new Error('Açıklayıcı değişkenler arasında tam çoklu doğrusal bağlantı (singularite) var.');

    const my = desc.mean(rowsY);
    const sst = rowsY.reduce((s, yi) => s + Math.pow(yi - my, 2), 0);
    const ssr = Math.max(0, sst - fit.sse);
    const dfReg = p;
    const dfRes = fit.dfRes;
    const msReg = ssr / dfReg;
    const msRes = fit.mse;
    const F = msRes > 0 ? msReg / msRes : 0;
    const pF = dist.fUpperTail(F, dfReg, dfRes);
    const r2 = sst > 0 ? ssr / sst : 0;
    const adjR2 = 1 - (1 - r2) * ((n - 1) / dfRes);
    const tCrit = dist.tQuantile(1 - alpha / 2, dfRes);

    // VIF hesabı
    const vifs = [null];
    const sdY = desc.sd(rowsY, 1);
    const stdBetas = [null];
    for (let j = 0; j < p; j++) {
      const colJ = rowsX.map(r => r[j + 1]);
      stdBetas.push(sdY > 0 ? fit.beta[j + 1] * (desc.sd(colJ, 1) / sdY) : NaN);
      if (p === 1) { vifs.push(1); continue; }
      const otherX = rowsX.map(r => {
        const rr = [1];
        for (let l = 0; l < p; l++) if (l !== j) rr.push(r[l + 1]);
        return rr;
      });
      const subFit = solveOLS(otherX, colJ);
      if (!subFit) { vifs.push(Infinity); continue; }
      const mCol = desc.mean(colJ);
      const sstCol = colJ.reduce((s, v) => s + Math.pow(v - mCol, 2), 0);
      const r2j = sstCol > 0 ? Math.max(0, 1 - subFit.sse / sstCol) : 0;
      vifs.push(r2j >= 0.99999 ? Infinity : 1 / (1 - r2j));
    }

    const coefficients = fit.beta.map((b, i) => {
      const se = fit.se[i];
      const t = se > 0 ? b / se : 0;
      const pVal = 2 * Math.min(dist.tCDF(t, dfRes), 1 - dist.tCDF(t, dfRes));
      return {
        term: i === 0 ? 'Sabit (β₀)' : xNames[i - 1],
        estimate: b,
        stdBeta: stdBetas[i],
        se, t, p: pVal,
        ciLow: b - tCrit * se,
        ciHigh: b + tCrit * se,
        vif: vifs[i]
      };
    });

    const residNormality = assump.shapiroWilk(fit.residuals, alpha);
    const e2 = fit.residuals.map(e => e * e);
    const bpCor = pearsonCorrelation(fit.fitted, e2, { alpha });
    const bpStat = n * bpCor.statistic * bpCor.statistic;
    const bpP = dist.chisqUpperTail(bpStat, 1);
    let dwNum = 0;
    for (let i = 1; i < n; i++) dwNum += Math.pow(fit.residuals[i] - fit.residuals[i - 1], 2);
    const dw = fit.sse > 0 ? dwNum / fit.sse : 2;

    const eqTerms = coefficients.map((c, i) => {
      if (i === 0) return dist.fmtTR(c.estimate, 3);
      return `${c.estimate >= 0 ? '+' : '−'} ${dist.fmtTR(Math.abs(c.estimate), 3)}×${c.term}`;
    });

    return {
      id: 'multiple-regression',
      name: 'Çoklu Doğrusal Regresyon (EKK)',
      family: 'parametric',
      distName: 'f',
      statisticLabel: 'F',
      statistic: F,
      df1: dfReg,
      df2: dfRes,
      df: `${dfReg}, ${dfRes}`,
      p: pF,
      alpha,
      reject: pF < alpha,
      n, yName, xNames,
      y: rowsY,
      fitted: fit.fitted,
      residuals: fit.residuals,
      coefficients,
      equation: `${yName} = ${eqTerms.join(' ')}`,
      r2, adjR2, sigma: Math.sqrt(msRes),
      sse: fit.sse, ssr, sst, dw,
      diagnostics: {
        residNormality,
        heteroscedasticity: { test: 'Breusch–Pagan (Yaklaşık)', stat: bpStat, df: 1, p: bpP, passed: bpP >= alpha },
        durbinWatson: dw,
        maxVif: Math.max(...vifs.filter(v => v !== null && Number.isFinite(v)), 1)
      },
      criticalInfo: `F_tablo = ${dist.fmtTR(dist.fQuantile(1 - alpha, dfReg, dfRes), 3)} | Düz. R² = %${dist.fmtTR(adjR2 * 100, 1)}`,
      effectSize: { name: 'Düzeltilmiş R²', value: adjR2, interpretation: `${yName} değişiminin %${dist.fmtTR(Math.max(0, adjR2) * 100, 1)}'i açıklanıyor` },
      hypotheses: {
        h0: 'β₁ = β₂ = … = βₚ = 0 (tüm eğim katsayıları sıfırdır)',
        h1: 'En az bir açıklayıcı değişkenin katsayısı sıfırdan farklıdır'
      }
    };
  }

  function logisticRegression(rawY, rawXs, xNames, yName, alpha) {
    alpha = alpha ?? 0.05;
    const p = rawXs.length;
    const uniqY = Array.from(new Set(rawY.filter(v => v !== null && v !== undefined && String(v).trim() !== '').map(v => String(v).trim()))).sort();
    if (uniqY.length !== 2) throw new Error('İkili lojistik regresyon için bağımlı değişkende tam olarak 2 kategori olmalıdır.');
    const posLabel = uniqY[1];

    const y = [];
    const X = [];
    for (let i = 0; i < rawY.length; i++) {
      const sy = rawY[i] !== null && rawY[i] !== undefined ? String(rawY[i]).trim() : '';
      if (!sy) continue;
      let ok = true;
      const xr = [1];
      for (let j = 0; j < p; j++) {
        const xv = Number(String(rawXs[j][i]).trim().replace(',', '.'));
        if (rawXs[j][i] === null || rawXs[j][i] === '' || !Number.isFinite(xv)) { ok = false; break; }
        xr.push(xv);
      }
      if (ok) {
        y.push(sy === posLabel ? 1 : 0);
        X.push(xr);
      }
    }
    const n = y.length;
    if (n <= p + 2) throw new Error('Lojistik regresyon için yetersiz gözlem sayısı.');

    // IRLS (Newton-Raphson)
    let beta = new Array(p + 1).fill(0);
    let XtWXInv = null;
    let probs = new Array(n).fill(0.5);
    const sigmoid = z => z > 35 ? 1 - 1e-15 : (z < -35 ? 1e-15 : 1 / (1 + Math.exp(-z)));

    for (let iter = 0; iter < 30; iter++) {
      const eta = matVecMul(X, beta);
      probs = eta.map(sigmoid);
      const XtWX = Array.from({ length: p + 1 }, () => new Array(p + 1).fill(0));
      const XtDiff = new Array(p + 1).fill(0);
      for (let i = 0; i < n; i++) {
        const w = Math.max(1e-9, probs[i] * (1 - probs[i]));
        const diff = y[i] - probs[i];
        for (let a = 0; a <= p; a++) {
          XtDiff[a] += X[i][a] * diff;
          for (let b = 0; b <= p; b++) XtWX[a][b] += X[i][a] * w * X[i][b];
        }
      }
      XtWXInv = matInverse(XtWX);
      if (!XtWXInv) break;
      const step = matVecMul(XtWXInv, XtDiff);
      let maxStep = 0;
      for (let a = 0; a <= p; a++) {
        beta[a] += step[a];
        maxStep = Math.max(maxStep, Math.abs(step[a]));
      }
      if (maxStep < 1e-7) break;
    }
    if (!XtWXInv) throw new Error('Lojistik regresyon yakınsamadı (tam ayrışma / çoklu doğrusal bağlantı olabilir).');

    const logLik = y.reduce((s, yi, i) => {
      const pi = Math.min(1 - 1e-12, Math.max(1e-12, probs[i]));
      return s + yi * Math.log(pi) + (1 - yi) * Math.log(1 - pi);
    }, 0);
    const pBar = Math.min(1 - 1e-12, Math.max(1e-12, desc.mean(y)));
    const logLikNull = y.reduce((s, yi) => s + yi * Math.log(pBar) + (1 - yi) * Math.log(1 - pBar), 0);
    const lrChi2 = Math.max(0, 2 * (logLik - logLikNull));
    const lrP = dist.chisqUpperTail(lrChi2, p);
    const mcFaddenR2 = logLikNull < 0 ? 1 - logLik / logLikNull : 0;

    const zCrit = dist.normalQuantile(1 - alpha / 2);
    const coefficients = beta.map((b, i) => {
      const se = Math.sqrt(Math.max(0, XtWXInv[i][i]));
      const z = se > 0 ? b / se : 0;
      const pVal = 2 * (1 - dist.normalCDF(Math.abs(z)));
      return {
        term: i === 0 ? 'Sabit (β₀)' : xNames[i - 1],
        estimate: b, se, z, p: pVal,
        oddsRatio: Math.exp(b),
        orLow: Math.exp(b - zCrit * se),
        orHigh: Math.exp(b + zCrit * se)
      };
    });

    // Sınıflandırma matrisi (eşik = 0.5)
    let tp = 0, tn = 0, fp = 0, fn = 0;
    for (let i = 0; i < n; i++) {
      const pred = probs[i] >= 0.5 ? 1 : 0;
      if (y[i] === 1 && pred === 1) tp++;
      else if (y[i] === 0 && pred === 0) tn++;
      else if (y[i] === 0 && pred === 1) fp++;
      else fn++;
    }
    const accuracy = (tp + tn) / n;

    return {
      id: 'logistic-regression',
      name: 'İkili Lojistik Regresyon',
      family: 'glm',
      distName: 'chisq',
      statisticLabel: 'LR χ²',
      statistic: lrChi2,
      df: p,
      p: lrP,
      alpha,
      reject: lrP < alpha,
      n, yName, xNames,
      posLabel, negLabel: uniqY[0],
      coefficients,
      logLik, logLikNull, mcFaddenR2,
      confusion: { tp, tn, fp, fn, accuracy },
      criticalInfo: `χ²_tablo = ${dist.fmtTR(dist.chisqQuantile(1 - alpha, p), 3)} | Doğruluk = %${dist.fmtTR(accuracy * 100, 1)}`,
      effectSize: { name: 'McFadden R²', value: mcFaddenR2, interpretation: mcFaddenR2 >= 0.2 ? 'Çok iyi uyum (≥ 0,20)' : mcFaddenR2 >= 0.1 ? 'Orta düzey uyum' : 'Düşük uyum' },
      hypotheses: {
        h0: 'Açıklayıcı değişkenler hedef olay olasılığını etkilememektedir',
        h1: 'En az bir açıklayıcı değişken olay olasılığını (odds) anlamlı şekilde etkilemektedir'
      }
    };
  }

  return {
    solveOLS,
    matInverse,
    matMul,
    matTranspose,
    matVecMul,
    pAdjust,
    pairClean,
    oneSampleTTest,
    oneSampleZTest,
    signTest,
    wilcoxonSignedRank,
    oneProportionTest,
    twoProportionsTest,
    twoSampleTTest,
    mannWhitneyU,
    pairedTTest,
    pairedWilcoxon,
    mcnemarTest,
    oneWayAnova,
    welchAnova,
    kruskalWallis,
    tukeyHSD,
    gamesHowell,
    dunnTest,
    repeatedMeasuresAnova,
    friedmanTest,
    cochranQTest,
    twoWayAnova,
    chiSquareGoodnessOfFit,
    chiSquareIndependence,
    fisherExactTest,
    pearsonCorrelation,
    spearmanCorrelation,
    kendallCorrelation,
    correlationMatrix,
    simpleLinearRegression,
    multipleLinearRegression,
    logisticRegression
  };
});
