/* ============================================================================
 * Kamgouz — Olasılık Dağılımları ve Özel Matematiksel Fonksiyonlar
 * ----------------------------------------------------------------------------
 * Saf JavaScript (DOM bağımsız). Hem tarayıcı global (`globalThis.IAYB`) hem
 * de Node.js / CommonJS (`module.exports`) ortamında çalışır.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.dist = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SQRT2 = Math.SQRT2;
  const SQRT2PI = Math.sqrt(2 * Math.PI);
  const LOG_SQRT2PI = 0.5 * Math.log(2 * Math.PI);
  const EPS = 1e-15;

  /* --------------------------------------------------------------------------
   * Log-Gamma (Lanczos yaklaşımı, g = 7, n = 9)
   * ------------------------------------------------------------------------ */
  const LANCZOS_C = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7
  ];

  function lgamma(z) {
    if (z <= 0) return Infinity;
    if (z < 0.5) {
      return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
    }
    z -= 1;
    let x = LANCZOS_C[0];
    for (let i = 1; i < LANCZOS_C.length; i++) {
      x += LANCZOS_C[i] / (z + i);
    }
    const t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function logChoose(n, k) {
    if (k < 0 || k > n) return -Infinity;
    return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
  }

  /* --------------------------------------------------------------------------
   * Tamamlayıcı hata fonksiyonu erfc(x) — yüksek kuyruk hassasiyeti
   * Numerical Recipes (chebyshev / rasyonel yaklaşım, |ε| < 1.2e-7 -> sürekli kesir ile ~1e-15)
   * ------------------------------------------------------------------------ */
  function erfc(x) {
    if (x < 0) return 2 - erfc(-x);
    if (x === 0) return 1;
    if (x > 27) return 0;
    // x >= 0 için regGammaQ(0.5, x^2) tam olarak erfc(x)'e eşittir
    return regGammaQ(0.5, x * x);
  }

  function erf(x) {
    if (x === 0) return 0;
    return x < 0 ? -regGammaP(0.5, x * x) : regGammaP(0.5, x * x);
  }

  /* --------------------------------------------------------------------------
   * Düzenlenmiş Tamamlanmamış Gamma Fonksiyonları P(a, x) ve Q(a, x)
   * ------------------------------------------------------------------------ */
  function gser(a, x) {
    const gln = lgamma(a);
    if (x <= 0) return 0;
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n <= 300; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-14) {
        return sum * Math.exp(-x + a * Math.log(x) - gln);
      }
    }
    return sum * Math.exp(-x + a * Math.log(x) - gln);
  }

  function gcf(a, x) {
    const gln = lgamma(a);
    const FPMIN = 1e-300;
    let b = x + 1 - a;
    let c = 1 / FPMIN;
    let d = 1 / b;
    let h = d;
    for (let i = 1; i <= 300; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return Math.exp(-x + a * Math.log(x) - gln) * h;
  }

  function regGammaP(a, x) {
    if (x <= 0) return 0;
    if (a <= 0) return NaN;
    if (x < a + 1) return Math.min(1, Math.max(0, gser(a, x)));
    return Math.min(1, Math.max(0, 1 - gcf(a, x)));
  }

  function regGammaQ(a, x) {
    if (x <= 0) return 1;
    if (a <= 0) return NaN;
    if (x < a + 1) return Math.min(1, Math.max(0, 1 - gser(a, x)));
    return Math.min(1, Math.max(0, gcf(a, x)));
  }

  /* --------------------------------------------------------------------------
   * Düzenlenmiş Tamamlanmamış Beta Fonksiyonu I_x(a, b)
   * ------------------------------------------------------------------------ */
  function betacf(a, b, x) {
    const FPMIN = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - (qab * x) / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  }

  function regBeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (a <= 0 || b <= 0) return NaN;
    const bt = Math.exp(
      lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)
    );
    if (x < (a + 1) / (a + b + 2)) {
      return Math.min(1, Math.max(0, (bt * betacf(a, b, x)) / a));
    }
    return Math.min(1, Math.max(0, 1 - (bt * betacf(b, a, 1 - x)) / b));
  }

  /* --------------------------------------------------------------------------
   * Standart Normal Dağılım N(0, 1)
   * ------------------------------------------------------------------------ */
  function normalPDF(x) {
    return Math.exp(-0.5 * x * x - LOG_SQRT2PI);
  }

  function normalCDF(x) {
    if (!Number.isFinite(x)) return x > 0 ? 1 : 0;
    return 0.5 * erfc(-x / SQRT2);
  }

  // Acklam rasyonel yaklaşımı (|ε| < 1.15e-9)
  function normalQuantile(p) {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const a = [
      -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
      1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0
    ];
    const b = [
      -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
      6.680131188771972e1, -1.328068155288572e1
    ];
    const c = [
      -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0,
      -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0
    ];
    const d = [
      7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0,
      3.754408661907416e0
    ];
    const plow = 0.02425;
    const phigh = 1 - plow;
    let q, r;
    if (p < plow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p <= phigh) {
      q = p - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  /* --------------------------------------------------------------------------
   * Ki-Kare Dağılımı (χ²_df)
   * ------------------------------------------------------------------------ */
  function chisqPDF(x, df) {
    if (x <= 0 || df <= 0) return 0;
    const k = df / 2;
    return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.LN2 - lgamma(k));
  }

  function chisqCDF(x, df) {
    if (x <= 0) return 0;
    if (!Number.isFinite(x)) return 1;
    if (df <= 0) return NaN;
    return regGammaP(df / 2, x / 2);
  }

  function chisqUpperTail(x, df) {
    if (x <= 0) return 1;
    if (!Number.isFinite(x)) return 0;
    return regGammaQ(df / 2, x / 2);
  }

  function chisqQuantile(p, df) {
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    if (df <= 0) return NaN;
    // Wilson–Hilferty başlangıç tahmini
    const z = normalQuantile(p);
    const t = 1 - 2 / (9 * df) + z * Math.sqrt(2 / (9 * df));
    let x = df * Math.max(0.001, t * t * t);
    let lo = 0;
    let hi = Math.max(x * 2, df + 20 * Math.sqrt(2 * df) + 100);
    while (chisqCDF(hi, df) < p) hi *= 2;
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      if (chisqCDF(mid, df) < p) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-10 * (1 + mid)) break;
    }
    return 0.5 * (lo + hi);
  }

  /* --------------------------------------------------------------------------
   * Student t Dağılımı
   * ------------------------------------------------------------------------ */
  function tPDF(t, df) {
    if (df <= 0) return NaN;
    return Math.exp(
      lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) -
      ((df + 1) / 2) * Math.log(1 + (t * t) / df)
    );
  }

  function tCDF(t, df) {
    if (!Number.isFinite(t)) return t > 0 ? 1 : 0;
    if (df <= 0) return NaN;
    if (t === 0) return 0.5;
    const x = df / (df + t * t);
    const ib = 0.5 * regBeta(x, df / 2, 0.5);
    return t > 0 ? 1 - ib : ib;
  }

  function tQuantile(p, df) {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    if (p === 0.5) return 0;
    if (p < 0.5) return -tQuantile(1 - p, df);
    if (df > 1e6) return normalQuantile(p);
    let lo = 0;
    let hi = Math.max(2, normalQuantile(p) * 1.5);
    while (tCDF(hi, df) < p) hi *= 2;
    for (let i = 0; i < 90; i++) {
      const mid = 0.5 * (lo + hi);
      if (tCDF(mid, df) < p) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-10 * (1 + mid)) break;
    }
    return 0.5 * (lo + hi);
  }

  /* --------------------------------------------------------------------------
   * Fisher F Dağılımı
   * ------------------------------------------------------------------------ */
  function fPDF(f, df1, df2) {
    if (f <= 0 || df1 <= 0 || df2 <= 0) return 0;
    const a = df1 / 2;
    const b = df2 / 2;
    return Math.exp(
      lgamma(a + b) - lgamma(a) - lgamma(b) +
      a * Math.log(df1 / df2) + (a - 1) * Math.log(f) -
      (a + b) * Math.log(1 + (df1 * f) / df2)
    );
  }

  function fCDF(f, df1, df2) {
    if (f <= 0) return 0;
    if (!Number.isFinite(f)) return 1;
    if (df1 <= 0 || df2 <= 0) return NaN;
    const x = (df1 * f) / (df1 * f + df2);
    return regBeta(x, df1 / 2, df2 / 2);
  }

  function fUpperTail(f, df1, df2) {
    if (f <= 0) return 1;
    if (!Number.isFinite(f)) return 0;
    const x = df2 / (df2 + df1 * f);
    return regBeta(x, df2 / 2, df1 / 2);
  }

  function fQuantile(p, df1, df2) {
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    let lo = 0;
    let hi = 2;
    while (fCDF(hi, df1, df2) < p) {
      hi *= 2;
      if (hi > 1e12) return hi;
    }
    for (let i = 0; i < 90; i++) {
      const mid = 0.5 * (lo + hi);
      if (fCDF(mid, df1, df2) < p) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-10 * (1 + mid)) break;
    }
    return 0.5 * (lo + hi);
  }

  /* --------------------------------------------------------------------------
   * Binom Dağılımı & Tam Binom Testi (R binom.test uyumlu)
   * ------------------------------------------------------------------------ */
  function binomPMF(k, n, p) {
    if (k < 0 || k > n) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }

  function binomCDF(k, n, p) {
    if (k < 0) return 0;
    if (k >= n) return 1;
    const kf = Math.floor(k);
    if (p === 0) return 1;
    if (p === 1) return 0;
    // I_{1-p}(n-k, k+1) = P(X <= k)
    return regBeta(1 - p, n - kf, kf + 1);
  }

  function binomExactPValue(k, n, p0, alternative) {
    alternative = alternative || 'two.sided';
    if (alternative === 'less') {
      return binomCDF(k, n, p0);
    }
    if (alternative === 'greater') {
      return k <= 0 ? 1 : 1 - binomCDF(k - 1, n, p0);
    }
    // Two-sided: R binom.test yaklaşımı (relErr = 1 + 1e-7)
    const d = binomPMF(k, n, p0);
    const m = n * p0;
    let pVal = 0;
    if (n <= 5000) {
      for (let i = 0; i <= n; i++) {
        if (binomPMF(i, n, p0) <= d * (1 + 1e-7)) {
          pVal += binomPMF(i, n, p0);
        }
      }
      return Math.min(1, pVal);
    }
    // Çok büyük n için iki kuyruklu normal/binom yaklaşım
    if (k === m) return 1;
    const z = (Math.abs(k - m) - 0.5) / Math.sqrt(n * p0 * (1 - p0));
    return Math.min(1, 2 * (1 - normalCDF(z)));
  }

  // Clopper–Pearson tam binom güven aralığı
  function binomCI(k, n, alpha) {
    alpha = alpha || 0.05;
    if (n <= 0) return [NaN, NaN];
    const lo = k === 0 ? 0 : betaQuantile(alpha / 2, k, n - k + 1);
    const hi = k === n ? 1 : betaQuantile(1 - alpha / 2, k + 1, n - k);
    return [lo, hi];
  }

  function betaQuantile(p, a, b) {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      if (regBeta(mid, a, b) < p) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-11) break;
    }
    return 0.5 * (lo + hi);
  }

  /* --------------------------------------------------------------------------
   * Hipergeometrik Dağılım (2×2 Fisher Kesin Testi için)
   * ------------------------------------------------------------------------ */
  function hypergeomPMF(x, m, n, k) {
    // m: 1. satır toplamı, n: 2. satır toplamı, k: 1. sütun toplamı, x: (1,1) hücresi
    const total = m + n;
    if (x < Math.max(0, k - n) || x > Math.min(k, m)) return 0;
    return Math.exp(logChoose(m, x) + logChoose(n, k - x) - logChoose(total, k));
  }

  /* --------------------------------------------------------------------------
   * Studentized Range Dağılımı Q(q; k, df) — Tukey HSD & Games–Howell için
   * Yüksek doğruluklu Gauss-Legendre integrasyonu
   * ------------------------------------------------------------------------ */
  // 20 noktalı Gauss-Legendre düğüm ve ağırlıkları [-1, 1]
  const GL20_X = [
    -0.9931285991850949, -0.9639719272779138, -0.9122344282513259, -0.8391169718222188,
    -0.7463319064601508, -0.6360536807265150, -0.5108670019508271, -0.3737060887154195,
    -0.2277858511416451, -0.0765265211334973, 0.0765265211334973, 0.2277858511416451,
    0.3737060887154195, 0.5108670019508271, 0.6360536807265150, 0.7463319064601508,
    0.8391169718222188, 0.9122344282513259, 0.9639719272779138, 0.9931285991850949
  ];
  const GL20_W = [
    0.0176140071391521, 0.0406014298003869, 0.0626720483341091, 0.0832767415767047,
    0.1019301198172404, 0.1181945319615184, 0.1316886384491766, 0.1420961093183820,
    0.1491729864726037, 0.1527533871307258, 0.1527533871307258, 0.1491729864726037,
    0.1420961093183820, 0.1316886384491766, 0.1181945319615184, 0.1019301198172404,
    0.0832767415767047, 0.0626720483341091, 0.0406014298003869, 0.0176140071391521
  ];

  // k standart normal değişkenin aralığının (range) CDF'si: P(max - min <= w)
  function normalRangeCDF(w, k) {
    if (w <= 0) return 0;
    if (k < 2) return 1;
    if (k === 2) {
      // İki normalin farkı N(0, 2) => P(|Z1 - Z2| <= w) = 2 * Phi(w/sqrt(2)) - 1
      return Math.min(1, Math.max(0, 2 * normalCDF(w / SQRT2) - 1));
    }
    // İki alt aralıkta 20 noktalı Gauss-Legendre ile toplam 40 nokta
    const a = -8;
    const b = 8;
    const m = 0;
    let sum = 0;
    // [-8, 0]
    const h1 = (m - a) / 2;
    const c1 = (m + a) / 2;
    for (let i = 0; i < 20; i++) {
      const z = c1 + h1 * GL20_X[i];
      const diff = normalCDF(z + w) - normalCDF(z);
      if (diff > 0) sum += h1 * GL20_W[i] * normalPDF(z) * Math.pow(diff, k - 1);
    }
    // [0, 8]
    const h2 = (b - m) / 2;
    const c2 = (b + m) / 2;
    for (let i = 0; i < 20; i++) {
      const z = c2 + h2 * GL20_X[i];
      const diff = normalCDF(z + w) - normalCDF(z);
      if (diff > 0) sum += h2 * GL20_W[i] * normalPDF(z) * Math.pow(diff, k - 1);
    }
    return Math.min(1, Math.max(0, k * sum));
  }

  function tukeyCDF(q, k, df) {
    if (q <= 0) return 0;
    if (!Number.isFinite(q)) return 1;
    if (k < 2) return NaN;
    if (k === 2) {
      // q = sqrt(2) * |t|
      return Math.min(1, Math.max(0, 2 * tCDF(q / SQRT2, df) - 1));
    }
    if (!Number.isFinite(df) || df > 2000) {
      return normalRangeCDF(q, k);
    }
    // Dış integral: u = sqrt(chisq_df / df) üzerinde
    const halfDf = df / 2;
    const logConst = halfDf * Math.log(halfDf) - lgamma(halfDf) + Math.LN2;
    const sigmaU = 1 / Math.sqrt(2 * df);
    const lo = Math.max(1e-4, 1 - 7 * sigmaU);
    const hi = 1 + 7 * sigmaU;
    // Alt aralıklara bölerek integrasyon (özellikle küçük df için daha hassas)
    const panels = df < 10 ? 4 : 2;
    const step = (hi - lo) / panels;
    let total = 0;
    for (let p = 0; p < panels; p++) {
      const a = lo + p * step;
      const b = a + step;
      const h = (b - a) / 2;
      const c = (b + a) / 2;
      for (let i = 0; i < 20; i++) {
        const u = c + h * GL20_X[i];
        const logPdf = (df - 1) * Math.log(u) - halfDf * u * u + logConst;
        if (logPdf < -50) continue;
        const pdf = Math.exp(logPdf);
        total += h * GL20_W[i] * pdf * normalRangeCDF(q * u, k);
      }
    }
    return Math.min(1, Math.max(0, total));
  }

  function tukeyUpperTail(q, k, df) {
    return Math.max(0, Math.min(1, 1 - tukeyCDF(q, k, df)));
  }

  function tukeyQuantile(p, k, df) {
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    if (k === 2) return SQRT2 * tQuantile((1 + p) / 2, df);
    let lo = 0;
    let hi = Math.max(4, normalQuantile(1 - (1 - p) / (k * (k - 1) / 2)) * SQRT2);
    while (tukeyCDF(hi, k, df) < p) hi *= 1.5;
    for (let i = 0; i < 45; i++) {
      const mid = 0.5 * (lo + hi);
      if (tukeyCDF(mid, k, df) < p) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-6 * (1 + mid)) break;
    }
    return 0.5 * (lo + hi);
  }

  /* --------------------------------------------------------------------------
   * Türkçe Sayı ve p-Değeri Biçimlendirme Yardımcıları
   * ------------------------------------------------------------------------ */
  function fmtTR(val, digits) {
    if (val === null || val === undefined || Number.isNaN(val)) return '—';
    if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
    const d = typeof digits === 'number' ? digits : 3;
    return val.toFixed(d).replace('.', ',');
  }

  function fmtP(p) {
    if (p === null || p === undefined || Number.isNaN(p)) return '—';
    if (p < 0.001) return '< 0,001';
    if (p > 0.9999) return '> 0,999';
    return p.toFixed(4).replace('.', ',');
  }

  function fmtSigStars(p) {
    if (Number.isNaN(p)) return '';
    if (p < 0.001) return '***';
    if (p < 0.01) return '**';
    if (p < 0.05) return '*';
    if (p < 0.1) return '.';
    return 'ad';
  }

  return {
    SQRT2,
    SQRT2PI,
    lgamma,
    logChoose,
    erf,
    erfc,
    regGammaP,
    regGammaQ,
    regBeta,
    normalPDF,
    normalCDF,
    normalQuantile,
    chisqPDF,
    chisqCDF,
    chisqUpperTail,
    chisqQuantile,
    tPDF,
    tCDF,
    tQuantile,
    fPDF,
    fCDF,
    fUpperTail,
    fQuantile,
    binomPMF,
    binomCDF,
    binomExactPValue,
    binomCI,
    betaQuantile,
    hypergeomPMF,
    normalRangeCDF,
    tukeyCDF,
    tukeyUpperTail,
    tukeyQuantile,
    fmtTR,
    fmtP,
    fmtSigStars
  };
});
