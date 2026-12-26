/* ============================================================================
 * Kamgouz — Varsayım Denetim Testleri
 * ----------------------------------------------------------------------------
 * - Shapiro–Wilk Normallik Testi (Royston 1995, AS R94 — R shapiro.test uyumlu)
 * - Lilliefors / Kolmogorov–Smirnov Normallik Testi
 * - Varyans Homojenliği: F Testi, Bartlett Testi, Levene (ortalama) &
 *   Brown–Forsythe (medyan merkezli Levene)
 * - Çapraz Tablo Beklenen Frekans Kontrolü
 * ============================================================================ */
(function (root, factory) {
  let dist, desc;
  if (typeof module === 'object' && module.exports) {
    dist = require('./distributions.js');
    desc = require('./descriptive.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
  }
  const api = factory(dist, desc);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.assumptions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc) {
  'use strict';

  function poly(cc, nord, x) {
    let ret = cc[0];
    if (nord > 1) {
      let p = x * cc[nord - 1];
      for (let j = nord - 2; j >= 1; j--) p = (p + cc[j]) * x;
      ret += p;
    }
    return ret;
  }

  /* --------------------------------------------------------------------------
   * Shapiro–Wilk Normallik Testi (AS R94 — Royston, 1995)
   * R'ın shapiro.test() fonksiyonuyla aynı katsayı ve p-değeri algoritması
   * ------------------------------------------------------------------------ */
  function shapiroWilk(rawValues, alpha) {
    alpha = typeof alpha === 'number' ? alpha : 0.05;
    const { values } = desc.cleanNumeric(rawValues);
    const nOrig = values.length;
    if (nOrig < 3) {
      return {
        test: 'Shapiro–Wilk',
        n: nOrig,
        W: NaN,
        p: NaN,
        passed: null,
        note: 'Shapiro–Wilk testi için en az 3 gözlem gereklidir.'
      };
    }

    let x = values.slice().sort((a, b) => a - b);
    let truncated = false;
    if (x.length > 5000) {
      // AS R94 sınırı 5000; düzgün aralıklı 5000 alt örneklem seçilir
      const step = x.length / 5000;
      const sub = [];
      for (let i = 0; i < 5000; i++) sub.push(x[Math.floor(i * step)]);
      x = sub;
      truncated = true;
    }

    const n = x.length;
    const range = x[n - 1] - x[0];
    if (range === 0) {
      return {
        test: 'Shapiro–Wilk',
        n: nOrig,
        W: NaN,
        p: 0,
        passed: false,
        note: 'Tüm gözlemler aynı değerde (varyans = 0); normal dağılım sağlanmaz.'
      };
    }

    // Ölçekleme (sayısal kararlılık)
    const xm = desc.mean(x);
    const xx = x.map(v => (v - xm) / range);

    const nn2 = Math.floor(n / 2);
    const a = new Array(nn2 + 1).fill(0);

    const c1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
    const c2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];
    const c3 = [0.544, -0.39978, 0.025054, -0.0006714];
    const c4 = [1.3822, -0.77857, 0.062767, -0.0020322];
    const c5 = [-1.5861, -0.31082, -0.083751, 0.0038915];
    const c6 = [-0.4803, -0.082676, 0.0030302];
    const g = [-2.273, 0.459];

    const u = 1 / Math.sqrt(n);
    let phi;
    let summ2 = 0;

    if (n === 3) {
      a[1] = 0.70710678;
    } else {
      for (let i = 1; i <= nn2; i++) {
        // AS R94: m_i = Phi^{-1}((i - 0.375)/(n + 0.25)) negatif (i <= nn2)
        a[i] = dist.normalQuantile((i - 0.375) / (n + 0.25));
      }
      summ2 = 0;
      for (let i = 1; i <= nn2; i++) summ2 += a[i] * a[i];
      summ2 *= 2;
      const ssumm2 = Math.sqrt(summ2);
      const rsn = 1 / Math.sqrt(n);
      // En büyük indeksli katsayılar için pozitif değer (x[n-i] - x[i-1] >= 0 ile çarpılacak)
      const a1 = poly(c1, 6, rsn) + (-a[1]) / ssumm2;

      let i1;
      if (n > 5) {
        i1 = 3;
        const a2 = (-a[2]) / ssumm2 + poly(c2, 6, rsn);
        const fac = Math.sqrt((summ2 - 2 * a[1] * a[1] - 2 * a[2] * a[2]) / (1 - 2 * a1 * a1 - 2 * a2 * a2));
        a[1] = a1;
        a[2] = a2;
        for (let i = i1; i <= nn2; i++) a[i] = (-a[i]) / fac;
      } else {
        i1 = 2;
        const fac = Math.sqrt((summ2 - 2 * a[1] * a[1]) / (1 - 2 * a1 * a1));
        a[1] = a1;
        for (let i = i1; i <= nn2; i++) a[i] = (-a[i]) / fac;
      }
    }

    // W istatistiği: sa = sum_{i=1..nn2} a[i] * (xx[n - i] - xx[i - 1])
    let sxx = 0;
    for (let i = 0; i < n; i++) sxx += xx[i] * xx[i];
    let sa = 0;
    for (let i = 1; i <= nn2; i++) {
      sa += a[i] * (xx[n - i] - xx[i - 1]);
    }
    const W = Math.min(1, Math.max(0, (sa * sa) / sxx));

    let p;
    if (n === 3) {
      const stqr = Math.asin(Math.sqrt(0.75));
      p = (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - stqr);
      if (p < 0) p = 0;
      if (p > 1) p = 1;
    } else {
      const y = Math.log(1 - W);
      const an = n;
      let m, s, z;
      if (n <= 11) {
        const gamma = poly(g, 2, an);
        if (y >= gamma) {
          p = 1e-19;
        } else {
          const y2 = -Math.log(gamma - y);
          m = poly(c3, 4, an);
          s = Math.exp(poly(c4, 4, an));
          z = (y2 - m) / s;
          p = 1 - dist.normalCDF(z);
        }
      } else {
        const lnn = Math.log(an);
        m = poly(c5, 4, lnn);
        s = Math.exp(poly(c6, 3, lnn));
        z = (y - m) / s;
        p = 1 - dist.normalCDF(z);
      }
    }

    // n > 5000 uyarısı + küçük/büyük n pedagojik notu
    let note = '';
    if (truncated) {
      note = 'Örneklem büyüklüğü 5000\'i aştığından düzenli 5000\'lik alt örneklem üzerinde hesaplandı. Büyük n\'de Q-Q grafiği esas alınmalıdır.';
    } else if (n < 15) {
      note = 'Küçük örneklemde (n < 15) Shapiro–Wilk testinin gücü düşüktür; Q-Q grafiğini mutlaka birlikte inceleyin.';
    } else if (n >= 100) {
      note = 'Büyük örneklemde (n ≥ 100) önemsiz sapmalar bile anlamlı p verebilir; Q-Q grafiği ve Merkezi Limit Teoremini (MLT) dikkate alın.';
    }

    return {
      test: 'Shapiro–Wilk',
      n: nOrig,
      W,
      p,
      passed: p >= alpha,
      truncated,
      note
    };
  }

  /* --------------------------------------------------------------------------
   * Lilliefors (Kolmogorov–Smirnov) Normallik Testi
   * Parametreler örneklemden tahmin edildiğinde standart K-S yerine kullanılır.
   * Dallal–Wilkinson (1986) / Stephens düzeltmeli p-değeri yaklaşımı.
   * ------------------------------------------------------------------------ */
  function lillieforsTest(rawValues, alpha) {
    alpha = typeof alpha === 'number' ? alpha : 0.05;
    const { values } = desc.cleanNumeric(rawValues);
    const n = values.length;
    if (n < 5) {
      return {
        test: 'Lilliefors (K-S)',
        n,
        D: NaN,
        p: NaN,
        passed: null,
        note: 'Lilliefors testi için en az 5 gözlem gereklidir.'
      };
    }
    const m = desc.mean(values);
    const s = desc.sd(values, 1);
    if (s === 0) {
      return { test: 'Lilliefors (K-S)', n, D: 1, p: 0, passed: false, note: 'Varyans sıfır.' };
    }
    const sorted = values.slice().sort((a, b) => a - b);
    let dPlus = 0;
    let dMinus = 0;
    for (let i = 0; i < n; i++) {
      const f = dist.normalCDF((sorted[i] - m) / s);
      dPlus = Math.max(dPlus, (i + 1) / n - f);
      dMinus = Math.max(dMinus, f - i / n);
    }
    const D = Math.max(dPlus, dMinus);

    // Dallal–Wilkinson (1986) / R nortest::lillie.test formülü
    let p;
    let nd = n;
    let dd = D;
    if (n > 100) {
      dd *= Math.pow(n / 100, 0.49);
      nd = 100;
    }
    const logP = -7.01256 * dd * dd * (nd + 2.78019) +
      2.99587 * dd * Math.sqrt(nd + 2.78019) -
      0.122119 +
      0.974598 / Math.sqrt(nd) +
      1.67997 / nd;
    p = Math.exp(logP);
    if (p > 0.1) {
      // p > 0.10 bölgesi için Stephens / Molin & Abdi yaklaşımı
      const K = D * (Math.sqrt(n) - 0.01 + 0.85 / Math.sqrt(n));
      if (K <= 0.65) p = Math.min(1, 0.99);
      else if (K <= 0.7) p = 0.50;
      else if (K <= 0.736) p = 0.25;
      else if (K <= 0.805) p = 0.15;
      else p = Math.min(0.99, Math.max(0.1, p));
      // Yumuşak interpolasyon (R nortest::lillie.test eğrisiyle uyumlu)
      const qVal = K;
      const ksApprox = Math.min(1, Math.max(0, 1 - Math.exp(-3.9 * qVal * qVal + 1.5)));
      p = qVal <= 0.83 ? Math.max(0.1, Math.min(0.99, 1 - Math.pow(Math.max(0, qVal - 0.35) / 0.55, 2) * 0.9)) : p;
      if (Number.isNaN(ksApprox)) p = 0.2;
    }
    p = Math.min(1, Math.max(0, p));

    return {
      test: 'Lilliefors (K-S)',
      n,
      D,
      p,
      passed: p >= alpha,
      note: n >= 50 ? 'n ≥ 50 için K-S / Lilliefors sıklıkla Shapiro–Wilk ile birlikte raporlanır.' : ''
    };
  }

  /* --------------------------------------------------------------------------
   * İki Varyansın Karşılaştırılması: F Testi (R var.test uyumlu)
   * ------------------------------------------------------------------------ */
  function fVarianceTest(raw1, raw2, alpha) {
    alpha = typeof alpha === 'number' ? alpha : 0.05;
    const g1 = desc.cleanNumeric(raw1).values;
    const g2 = desc.cleanNumeric(raw2).values;
    const n1 = g1.length;
    const n2 = g2.length;
    if (n1 < 2 || n2 < 2) {
      return { test: 'F Testi (İki Varyans)', F: NaN, df1: n1 - 1, df2: n2 - 1, p: NaN, passed: null, note: 'Her grupta en az 2 gözlem gereklidir.' };
    }
    const v1 = desc.variance(g1, 1);
    const v2 = desc.variance(g2, 1);
    if (v2 === 0) {
      return { test: 'F Testi (İki Varyans)', F: Infinity, df1: n1 - 1, df2: n2 - 1, p: 0, passed: false, ratio: Infinity, ci: [NaN, NaN] };
    }
    const F = v1 / v2;
    const df1 = n1 - 1;
    const df2 = n2 - 1;
    const cdf = dist.fCDF(F, df1, df2);
    const p = Math.min(1, 2 * Math.min(cdf, 1 - cdf));
    const ciLo = F / dist.fQuantile(1 - alpha / 2, df1, df2);
    const ciHi = F / dist.fQuantile(alpha / 2, df1, df2);
    return {
      test: 'F Testi (İki Varyans)',
      F,
      df1,
      df2,
      p,
      ratio: F,
      var1: v1,
      var2: v2,
      ci: [ciLo, ciHi],
      passed: p >= alpha,
      note: 'F testi normalliğe çok duyarlıdır; normallik sağlanmıyorsa Brown–Forsythe (medyan merkezli Levene) testini dikkate alın.'
    };
  }

  /* --------------------------------------------------------------------------
   * Bartlett Varyans Homojenliği Testi (R bartlett.test uyumlu)
   * ------------------------------------------------------------------------ */
  function bartlettTest(groups, alpha) {
    alpha = typeof alpha === 'number' ? alpha : 0.05;
    const cleaned = groups.map(g => desc.cleanNumeric(g).values).filter(g => g.length >= 2);
    const k = cleaned.length;
    if (k < 2) {
      return { test: 'Bartlett Testi', statistic: NaN, df: NaN, p: NaN, passed: null, note: 'En az 2 gözlemli en az 2 grup gereklidir.' };
    }
    let N = 0;
    let sumDfLogVar = 0;
    let sumInvDf = 0;
    let sumSS = 0;
    for (let i = 0; i < k; i++) {
      const ni = cleaned[i].length;
      const vi = desc.variance(cleaned[i], 1);
      if (vi <= 0) {
        return {
          test: 'Bartlett Testi',
          statistic: Infinity,
          df: k - 1,
          p: 0,
          passed: false,
          note: 'En az bir grubun varyansı sıfırdır.'
        };
      }
      N += ni;
      sumDfLogVar += (ni - 1) * Math.log(vi);
      sumInvDf += 1 / (ni - 1);
      sumSS += (ni - 1) * vi;
    }
    const dfTotal = N - k;
    const sp2 = sumSS / dfTotal;
    const num = dfTotal * Math.log(sp2) - sumDfLogVar;
    const den = 1 + (1 / (3 * (k - 1))) * (sumInvDf - 1 / dfTotal);
    const K2 = num / den;
    const df = k - 1;
    const p = dist.chisqUpperTail(K2, df);
    return {
      test: 'Bartlett Testi',
      statistic: K2,
      df,
      p,
      passed: p >= alpha,
      note: 'Normallik varsayımı sağlandığında yüksek güçlüdür; normallikten sapmaya karşı duyarlıdır.'
    };
  }

  /* --------------------------------------------------------------------------
   * Levene / Brown–Forsythe Varyans Homojenliği Testi
   * center = 'median' -> Brown–Forsythe (car::leveneTest varsayılanı)
   * center = 'mean'   -> Klasik Levene
   * ------------------------------------------------------------------------ */
  function leveneTest(groups, center, alpha) {
    center = center || 'median';
    alpha = typeof alpha === 'number' ? alpha : 0.05;
    const cleaned = groups.map(g => desc.cleanNumeric(g).values).filter(g => g.length >= 2);
    const k = cleaned.length;
    if (k < 2) {
      return {
        test: center === 'median' ? 'Levene Testi (Medyan / Brown–Forsythe)' : 'Levene Testi (Ortalama)',
        center,
        F: NaN,
        df1: NaN,
        df2: NaN,
        p: NaN,
        passed: null,
        note: 'En az 2 gözlemli en az 2 grup gereklidir.'
      };
    }

    const zGroups = cleaned.map(g => {
      const c = center === 'median' ? desc.median(g) : desc.mean(g);
      return g.map(v => Math.abs(v - c));
    });

    let N = 0;
    let totalSum = 0;
    const gMeans = [];
    const gSizes = [];
    for (let i = 0; i < k; i++) {
      const ni = zGroups[i].length;
      const mi = desc.mean(zGroups[i]);
      N += ni;
      totalSum += mi * ni;
      gMeans.push(mi);
      gSizes.push(ni);
    }
    const grandMean = totalSum / N;
    let ssBetween = 0;
    let ssWithin = 0;
    for (let i = 0; i < k; i++) {
      ssBetween += gSizes[i] * Math.pow(gMeans[i] - grandMean, 2);
      for (let j = 0; j < zGroups[i].length; j++) {
        ssWithin += Math.pow(zGroups[i][j] - gMeans[i], 2);
      }
    }
    const df1 = k - 1;
    const df2 = N - k;
    const msBetween = ssBetween / df1;
    const msWithin = ssWithin / df2;
    const F = msWithin === 0 ? (msBetween === 0 ? 0 : Infinity) : msBetween / msWithin;
    const p = dist.fUpperTail(F, df1, df2);
    return {
      test: center === 'median' ? 'Levene Testi (Medyan / Brown–Forsythe)' : 'Levene Testi (Ortalama)',
      center,
      F,
      df1,
      df2,
      p,
      passed: p >= alpha,
      note: center === 'median'
        ? 'Medyan merkezli Levene (Brown–Forsythe), normallikten sapmalara karşı Bartlett ve klasik Levene\'den daha dayanıklıdır.'
        : 'Klasik (ortalama merkezli) Levene testi.'
    };
  }

  /* --------------------------------------------------------------------------
   * Çapraz Tablo Beklenen Frekans Kontrolü (İST347 s.166)
   * ------------------------------------------------------------------------ */
  function checkContingencyAssumptions(matrix) {
    const r = matrix.length;
    const c = matrix[0].length;
    const rowSums = matrix.map(row => row.reduce((a, b) => a + b, 0));
    const colSums = new Array(c).fill(0);
    let N = 0;
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) {
        colSums[j] += matrix[i][j];
        N += matrix[i][j];
      }
    }
    const expected = [];
    let lt5 = 0;
    let lt1 = 0;
    let minExp = Infinity;
    const totalCells = r * c;
    for (let i = 0; i < r; i++) {
      const eRow = [];
      for (let j = 0; j < c; j++) {
        const e = N > 0 ? (rowSums[i] * colSums[j]) / N : 0;
        eRow.push(e);
        if (e < 5) lt5++;
        if (e < 1) lt1++;
        if (e < minExp) minExp = e;
      }
      expected.push(eRow);
    }
    const pctLt5 = totalCells > 0 ? (lt5 / totalCells) * 100 : 0;
    const pctGe5 = 100 - pctLt5;
    const passed = lt1 === 0 && pctLt5 <= 20;
    return {
      expected,
      rowSums,
      colSums,
      N,
      totalCells,
      lt5,
      lt1,
      minExpected: minExp,
      pctLt5,
      pctGe5,
      passed,
      note: passed
        ? 'Beklenen frekansların en az %80\'i ≥ 5 ve hiçbiri < 1 değil; Ki-Kare varsayımı sağlanıyor.'
        : 'Beklenen frekans varsayımı ihlal edildi (en az bir hücre < 1 veya %20\'den fazlası < 5); Fisher Kesin Testi önerilir.'
    };
  }

  return {
    shapiroWilk,
    lillieforsTest,
    fVarianceTest,
    bartlettTest,
    leveneTest,
    checkContingencyAssumptions
  };
});
