/* ============================================================================
 * Kamgouz — Karar Motoru & Görsel Karar Şeması Veri Üreticisi
 * ----------------------------------------------------------------------------
 * Hacettepe İST347 (Ek A), İST377 (Parametrik Olmayan Yöntemler) ve
 * birthwt_irk_analizi.qmd karar kurallarını tek çatı altında uygular.
 * Saf JavaScript (DOM bağımsız).
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, assump, tests, mv;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    desc = require('../core/descriptive.js');
    assump = require('../core/assumptions.js');
    tests = require('../core/tests.js');
    mv = require('../core/multivariate.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
    assump = root.IAYB.assumptions;
    tests = root.IAYB.tests;
    mv = root.IAYB.mv;
  }
  const api = factory(dist, desc, assump, tests, mv);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.decision = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, assump, tests, mv) {
  'use strict';

  const GOALS = [
    { id: 'one_sample', label: 'Tek Örneklem (Bir değere karşı test)', short: 'Tek Örneklem', desc: 'Sayısal ortalamanın/medyanın veya bir kategorik oranın bilinen bir değerden (μ₀ / p₀) farklı olup olmadığını sınar.' },
    { id: 'compare_2_indep', label: 'İki Bağımsız Grup Karşılaştırma', short: '2 Bağımsız Grup', desc: 'Farklı bireylerden oluşan iki grubun (ör. kadın/erkek) ortalamalarını, dağılımlarını veya oranlarını karşılaştırır.' },
    { id: 'compare_2_paired', label: 'İki Bağımlı (Eşleştirilmiş) Ölçüm', short: '2 Bağımlı Ölçüm', desc: 'Aynı bireylerde yapılan önce–sonra veya iki koşul ölçümünü karşılaştırır.' },
    { id: 'compare_k_indep', label: '3+ Bağımsız Grup (ANOVA / Kruskal)', short: 'k ≥ 3 Bağımsız', desc: 'Üç veya daha fazla bağımsız grubu tek testte karşılaştırır; anlamlıysa uygun Post-Hoc testini çalıştırır.' },
    { id: 'compare_k_paired', label: '3+ Bağımlı Ölçüm (Tekrarlı / Friedman)', short: 'k ≥ 3 Bağımlı', desc: 'Aynı bireylerde 3+ zaman veya koşulda alınan ölçümleri karşılaştırır.' },
    { id: 'two_way_anova', label: 'İki Faktör + Etkileşim (2-Yönlü ANOVA)', short: 'İki Yönlü ANOVA', desc: 'İki kategorik faktörün ana etkilerini ve birbirleriyle etkileşimini inceler.' },
    { id: 'categorical', label: 'Kategorik İlişki / Uyum (Ki-Kare / Fisher)', short: 'Ki-Kare / Fisher', desc: 'İki kategorik değişkenin bağımsızlığını veya tek kategorik değişkenin dağılım uyumunu sınar.' },
    { id: 'correlation', label: 'İki Sayısal Değişken İlişkisi (Korelasyon)', short: 'Korelasyon', desc: 'İki sayısal/sıralı değişken arasındaki ilişkinin yönünü ve gücünü (Pearson / Spearman / Kendall) ölçer.' },
    { id: 'simple_regression', label: 'Basit Doğrusal Regresyon (Y ~ X)', short: 'Basit Regresyon', desc: 'Bir bağımsız değişken ile sürekli bir bağımlı değişkeni modeller, artık varsayımlarını ve tahmin aralıklarını inceler.' },
    { id: 'multiple_regression', label: 'Çoklu / Lojistik Regresyon', short: 'Çoklu / Lojistik', desc: 'Birden fazla açıklayıcı değişkenle sürekli Y (Çoklu Doğrusal) veya ikili Y (Lojistik) modeller.' },
    { id: 'multivariate', label: 'Çok Değişkenli Çözümleme (PCA / MANOVA / Küme)', short: 'Çok Değişkenli', desc: 'Çok sayıda sayısal değişkeni birlikte analiz eder (boyut indirgeme, grup ortalama vektörü veya kümeleme).' }
  ];

  // Her testin kısa öğretici metadata sözlüğü (karar şeması tıklama kartı için)
  const TEST_INFO = {
    'one-sample-t': { title: 'Tek Örneklem t-Testi', family: 'Parametrik', rFunc: 't.test(x, mu = m0)', when: 'Sayısal veri normal dağılıyor ve kitle varyansı (σ²) bilinmiyorsa (n < 30 veya genel kullanım).' },
    'one-sample-z': { title: 'Tek Örneklem Z-Testi', family: 'Parametrik', rFunc: 'BSDA::z.test(x, mu = m0, sigma.x = s)', when: 'Kitle standart sapması biliniyorsa veya örneklem büyükse (n ≥ 30).' },
    'wilcoxon-signed-rank': { title: 'Wilcoxon İşaretli Sıra Testi', family: 'Parametrik Olmayan', rFunc: 'wilcox.test(x, mu = m0)', when: 'Normallik sağlanmıyor veya veri sıralı (ordinal) / küçük örneklemli ve farklar yaklaşık simetrikse.' },
    'sign-test': { title: 'İşaret Testi (Sign Test)', family: 'Parametrik Olmayan', rFunc: 'binom.test(sum(x > m0), n)', when: 'Farkların dağılımı simetrik bile değilse; yalnızca medyanın üstü/altı işaretlerini kullanır.' },
    'one-proportion': { title: 'Tek Oran / Tam Binom Testi', family: 'Kategorik', rFunc: 'binom.test(x, n, p = p0)', when: 'İkili (Evet/Hayır) bir değişkenin başarı oranını bilinen p₀ ile karşılaştırırken.' },
    'student-t': { title: 'Student t-Testi (Eşit Varyans)', family: 'Parametrik', rFunc: 't.test(y ~ g, var.equal = TRUE)', when: 'İki bağımsız grupta normallik ve varyans homojenliği sağlandığında.' },
    'welch-t': { title: 'Welch t-Testi (Eşit Olmayan Varyans)', family: 'Parametrik', rFunc: 't.test(y ~ g, var.equal = FALSE)', when: 'Normallik sağlanmış ancak varyanslar homojen değilse. İST347\'de varsayılan olarak önerilir.' },
    'mann-whitney-u': { title: 'Mann–Whitney U Testi', family: 'Parametrik Olmayan', rFunc: 'wilcox.test(y ~ g)', when: 'İki bağımsız grupta normallik sağlanmıyorsa, ciddi aykırı değer varsa veya veri sıralıysa.' },
    'two-proportions': { title: 'İki Oran Karşılaştırma Testi', family: 'Kategorik', rFunc: 'prop.test(c(x1,x2), c(n1,n2))', when: 'İki bağımsız gruptaki başarı/görülme oranlarını karşılaştırmak için.' },
    'paired-t': { title: 'Eşleştirilmiş t-Testi', family: 'Parametrik', rFunc: 't.test(x1, x2, paired = TRUE)', when: 'Aynı bireylerden alınan iki ölçümün farkları normal dağılıyorsa.' },
    'paired-wilcoxon': { title: 'Eşleştirilmiş Wilcoxon Testi', family: 'Parametrik Olmayan', rFunc: 'wilcox.test(x1, x2, paired = TRUE)', when: 'İki bağımlı ölçümün farkları normal dağılmıyorsa veya veri sıralıysa.' },
    'mcnemar': { title: 'McNemar Testi', family: 'Parametrik Olmayan', rFunc: 'mcnemar.test(tablo)', when: 'Aynı bireylerde ölçülen iki ikili (Evet/Hayır) durumun önce–sonra değişimini sınamak için.' },
    'one-way-anova': { title: 'Tek Yönlü ANOVA', family: 'Parametrik', rFunc: 'aov(y ~ g) + TukeyHSD()', when: '3+ bağımsız grupta normallik ve varyans homojenliği sağlandığında.' },
    'welch-anova': { title: 'Welch ANOVA', family: 'Parametrik', rFunc: 'oneway.test(y ~ g) + games_howell_test()', when: '3+ bağımsız grupta normallik sağlanıp varyans homojenliği bozulduğunda.' },
    'kruskal-wallis': { title: 'Kruskal–Wallis H Testi', family: 'Parametrik Olmayan', rFunc: 'kruskal.test(y ~ g) + dunn_test()', when: '3+ bağımsız grupta normallik sağlanmıyorsa, küçük örneklem varsa veya veri sıralıysa.' },
    'rm-anova': { title: 'Tekrarlı Ölçümler ANOVA', family: 'Parametrik', rFunc: 'rstatix::anova_test()', when: 'Aynı bireylerde 3+ sürekli ölçüm normal dağıldığında (küresellik için GG düzeltmeli).' },
    'friedman': { title: 'Friedman S Testi', family: 'Parametrik Olmayan', rFunc: 'friedman.test(matris)', when: 'Aynı bireylerde 3+ ölçümde normallik sağlanmıyor veya veri sıralıysa.' },
    'cochran-q': { title: 'Cochran Q Testi', family: 'Parametrik Olmayan', rFunc: 'rstatix::cochran_qtest()', when: 'Aynı bireylerde 3+ ikili (0/1) koşulun başarı oranlarını karşılaştırırken.' },
    'two-way-anova': { title: 'İki Yönlü ANOVA', family: 'Parametrik', rFunc: 'car::Anova(lm(y ~ a*b), type = 2)', when: 'İki kategorik faktörün ana etkileri ve etkileşimini test eder.' },
    'chi-square-gof': { title: 'Ki-Kare Uyum İyiliği Testi', family: 'Kategorik', rFunc: 'chisq.test(tablo, p = ...)', when: 'Tek bir kategorik değişkenin gözlenen frekanslarını beklenen oranlarla karşılaştırır.' },
    'chi-square-indep': { title: 'Ki-Kare Bağımsızlık Testi', family: 'Kategorik', rFunc: 'chisq.test(tablo)', when: 'İki kategorik değişken arasında ilişki olup olmadığını sınar (beklenen ≥ 5 kuralı sağlanırsa).' },
    'fisher-exact': { title: 'Fisher Kesin Testi', family: 'Kategorik', rFunc: 'fisher.test(tablo)', when: 'Çapraz tabloda beklenen frekanslar < 5 oranı %20\'yi aştığında veya herhangi bir hücre < 1 olduğunda.' },
    'pearson-cor': { title: 'Pearson Korelasyonu', family: 'Parametrik', rFunc: 'cor.test(x, y, method = "pearson")', when: 'İki sürekli değişken normal dağılıyor, ilişki doğrusal ve ciddi aykırı değer yoksa.' },
    'spearman-cor': { title: 'Spearman Sıra Korelasyonu', family: 'Parametrik Olmayan', rFunc: 'cor.test(x, y, method = "spearman")', when: 'Normallik sağlanmıyor, ilişki monoton ama doğrusal değil, veri sıralı veya aykırı değer varsa.' },
    'kendall-cor': { title: 'Kendall τ_b Korelasyonu', family: 'Parametrik Olmayan', rFunc: 'cor.test(x, y, method = "kendall")', when: 'Küçük örneklem ve çok sayıda eşit (tie) değer olduğunda.' },
    'simple-regression': { title: 'Basit Doğrusal Regresyon', family: 'Parametrik', rFunc: 'lm(y ~ x)', when: 'Sürekli Y değişkenini tek bir sayısal X değişkeninden tahmin etmek / açıklamak için.' },
    'multiple-regression': { title: 'Çoklu Doğrusal Regresyon', family: 'Parametrik', rFunc: 'lm(y ~ x1 + x2 + ...)', when: 'Sürekli Y değişkenini birden fazla sayısal açıklayıcı ile modellemek için.' },
    'logistic-regression': { title: 'İkili Lojistik Regresyon', family: 'GLM', rFunc: 'glm(y ~ x1 + x2, family = binomial)', when: 'Bağımlı değişken ikili (0/1, Evet/Hayır) olduğunda olay olasılığını modellemek için.' },
    'pca': { title: 'Temel Bileşenler Analizi (PCA)', family: 'Çok Değişkenli', rFunc: 'prcomp(X, scale. = TRUE)', when: 'Çok sayıda ilişkili sayısal değişkeni daha az sayıda bileşene indirgemek için.' },
    'manova': { title: 'Hotelling T² / Tek Yönlü MANOVA', family: 'Çok Değişkenli', rFunc: 'manova(cbind(y1,y2) ~ g)', when: 'Birden fazla sayısal bağımlı değişkeni gruplara göre eşzamanlı karşılaştırmak için.' },
    'clustering': { title: 'Kümeleme Analizi (K-Means + Ward)', family: 'Çok Değişkenli', rFunc: 'kmeans(scale(X), k) / hclust()', when: 'Gözlemleri benzerliklerine göre keşifsel olarak alt gruplara ayırmak için.' }
  };

  function getColumnValues(rows, colName) {
    return rows.map(r => r[colName]);
  }

  function groupByColumn(rows, yCol, gCol) {
    const map = new Map();
    for (let i = 0; i < rows.length; i++) {
      const gRaw = rows[i][gCol];
      const yRaw = rows[i][yCol];
      if (gRaw === null || gRaw === undefined || String(gRaw).trim() === '') continue;
      const g = String(gRaw).trim();
      const y = Number(String(yRaw).trim().replace(',', '.'));
      if (yRaw === null || yRaw === '' || !Number.isFinite(y)) continue;
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(y);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'tr'))
      .map(([label, values]) => ({ label, values }));
  }

  /* --------------------------------------------------------------------------
   * Ana Karar Çalıştırıcı: Veriyi analiz eder, varsayımları dener,
   * karar ağacı düğümlerini ve test sonucunu birlikte döndürür.
   * ------------------------------------------------------------------------ */
  function runAnalysis(config) {
    const { rows, profiles, goal, vars, alpha = 0.05, alternative = 'two.sided', overrideTest = null, postHocAdjust = 'bonferroni' } = config;
    const pMap = new Map(profiles.map(p => [p.name, p]));
    const assumptions = {
      normality: [],
      variance: [],
      contingency: null,
      notes: []
    };
    let recommendedTestId = null;
    let activePath = [];
    let reasonChain = [];
    let primaryResult = null;
    let postHocResult = null;
    let alternativeResults = [];
    let treeId = goal;
    let extraChartData = {};

    /* ----------------------------------------------------------------------
     * 1. TEK ÖRNEKLEM
     * -------------------------------------------------------------------- */
    if (goal === 'one_sample') {
      const col = vars.y;
      const prof = pMap.get(col);
      if (!col || !prof) throw new Error('Lütfen incelenecek değişkeni seçin.');
      const rawVals = getColumnValues(rows, col);

      if (prof.type === 'binary' || !prof.isNumeric) {
        const freq = desc.frequencyTable(rawVals);
        const targetCat = vars.targetCategory || freq.rows[0].value;
        const success = (freq.rows.find(r => r.value === targetCat) || { count: 0 }).count;
        const p0 = Number.isFinite(Number(vars.p0)) ? Number(vars.p0) : 0.5;
        recommendedTestId = 'one-proportion';
        const chosenId = overrideTest || recommendedTestId;
        primaryResult = tests.oneProportionTest(success, freq.total, p0, { alpha, alternative });
        primaryResult.targetCategory = targetCat;
        activePath = ['start', 'type_cat', 'one-proportion'];
        reasonChain.push(`Seçilen değişken (${col}) kategorik/ikili olduğu için oran testi dalına gidildi.`);
        reasonChain.push(`"${targetCat}" kategorisinin gözlenen oranı (%${dist.fmtTR((success / freq.total) * 100, 1)}) test değeri p₀ = ${dist.fmtTR(p0, 2)} ile karşılaştırıldı.`);
        extraChartData = { type: 'bar', freq, targetCat, colName: col };
        void chosenId;
      } else {
        const clean = desc.cleanNumeric(rawVals).values;
        const sm = desc.summary(clean);
        const mu0 = Number.isFinite(Number(vars.mu0)) ? Number(vars.mu0) : Number(sm.mean.toFixed(1));
        const sw = assump.shapiroWilk(clean, alpha);
        const lillie = assump.lillieforsTest(clean, alpha);
        assumptions.normality.push({ group: col, ...sw, lilliefors: lillie, summary: sm });

        const isOrdinal = prof.type === 'ordinal';
        const normalOk = !isOrdinal && (sw.passed === true);
        const symOk = Math.abs(sm.skewness) < 1;

        if (isOrdinal) {
          recommendedTestId = symOk ? 'wilcoxon-signed-rank' : 'sign-test';
          activePath = ['start', 'type_num', 'norm_fail', recommendedTestId];
          reasonChain.push(`Değişken (${col}) sıralı (ordinal) tanımlandığı için parametrik olmayan dal seçildi.`);
        } else if (normalOk) {
          recommendedTestId = 'one-sample-t';
          activePath = ['start', 'type_num', 'norm_ok', 'one-sample-t'];
          reasonChain.push(`Normallik varsayımı sağlandı (Shapiro–Wilk W = ${dist.fmtTR(sw.W, 4)}, p = ${dist.fmtP(sw.p)} ≥ ${dist.fmtTR(alpha, 2)}).`);
          reasonChain.push(`Kitle varyansı bilinmediği için **Tek Örneklem t-Testi** önerildi.`);
        } else {
          recommendedTestId = symOk ? 'wilcoxon-signed-rank' : 'sign-test';
          activePath = ['start', 'type_num', 'norm_fail', recommendedTestId];
          reasonChain.push(`Normallik varsayımı sağlanmadı (Shapiro–Wilk W = ${dist.fmtTR(sw.W, 4)}, p = ${dist.fmtP(sw.p)} < ${dist.fmtTR(alpha, 2)}).`);
          reasonChain.push(symOk
            ? `Çarpıklık makul düzeyde (${dist.fmtTR(sm.skewness, 2)}) olduğu için daha güçlü olan **Wilcoxon İşaretli Sıra Testi** önerildi.`
            : `Belirgin çarpıklık (${dist.fmtTR(sm.skewness, 2)}) nedeniyle simetri varsaymayan **İşaret Testi** önerildi.`);
          if (clean.length >= 30) {
            assumptions.notes.push(`n = ${clean.length} ≥ 30 olduğundan Merkezi Limit Teoremi (MLT) gereği t-testi / Z-testi de alternatif olarak karşılaştırmada verilmiştir.`);
          }
        }

        const chosenId = overrideTest || recommendedTestId;
        const runOne = id => {
          if (id === 'one-sample-z') return tests.oneSampleZTest(clean, mu0, { alpha, alternative, sigmaKnown: Number(vars.sigmaKnown) || undefined });
          if (id === 'wilcoxon-signed-rank') return tests.wilcoxonSignedRank(clean, mu0, { alpha, alternative });
          if (id === 'sign-test') return tests.signTest(clean, mu0, { alpha, alternative });
          return tests.oneSampleTTest(clean, mu0, { alpha, alternative });
        };
        primaryResult = runOne(chosenId);
        ['one-sample-t', 'one-sample-z', 'wilcoxon-signed-rank', 'sign-test']
          .filter(id => id !== chosenId)
          .forEach(id => {
            try { alternativeResults.push(runOne(id)); } catch {}
          });
        extraChartData = { type: 'single_num', values: clean, summary: sm, mu0, colName: col };
      }
    }

    /* ----------------------------------------------------------------------
     * 2. İKİ BAĞIMSIZ GRUP
     * -------------------------------------------------------------------- */
    else if (goal === 'compare_2_indep') {
      const yCol = vars.y;
      const gCol = vars.group;
      if (!yCol || !gCol) throw new Error('Lütfen bağımlı değişkeni ve gruplama değişkenini seçin.');
      const yProf = pMap.get(yCol);
      const gVals = getColumnValues(rows, gCol);
      const yVals = getColumnValues(rows, yCol);
      const levels = Array.from(new Set(gVals.filter(v => v !== '').map(v => String(v).trim()))).sort((a, b) => a.localeCompare(b, 'tr'));
      if (levels.length !== 2) throw new Error(`Seçilen grup değişkeninde (${gCol}) ${levels.length} düzey bulundu. İki bağımsız grup için tam olarak 2 düzey olmalıdır (k ≥ 3 için ANOVA sekmesini seçin).`);

      if (yProf.type === 'binary' || !yProf.isNumeric) {
        const cont = desc.buildContingencyTable(gVals, yVals);
        if (cont.colLabels.length === 2) {
          const x1 = cont.matrix[0][1], n1 = cont.matrix[0][0] + cont.matrix[0][1];
          const x2 = cont.matrix[1][1], n2 = cont.matrix[1][0] + cont.matrix[1][1];
          primaryResult = tests.twoProportionsTest(x1, n1, x2, n2, { alpha, alternative });
          primaryResult.labels = [cont.rowLabels[0], cont.rowLabels[1], cont.colLabels[1]];
          recommendedTestId = 'two-proportions';
          activePath = ['start', 'y_cat', 'two-proportions'];
          reasonChain.push(`Bağımlı değişken (${yCol}) ikili/kategorik olduğu için iki bağımsız oran testi seçildi.`);
          extraChartData = { type: 'crosstab', cont, rowName: gCol, colName: yCol };
        } else {
          primaryResult = tests.chiSquareIndependence(cont, { alpha });
          recommendedTestId = 'chi-square-indep';
          activePath = ['start', 'y_cat', 'chi-square-indep'];
          reasonChain.push(`Bağımlı değişken (${yCol}) ${cont.colLabels.length} kategorili olduğu için Ki-Kare bağımsızlık testine yönlendirildi.`);
          extraChartData = { type: 'crosstab', cont, rowName: gCol, colName: yCol };
        }
      } else {
        const groups = groupByColumn(rows, yCol, gCol);
        const g1 = groups[0], g2 = groups[1];
        groups.forEach(g => {
          const sm = desc.summary(g.values);
          assumptions.normality.push({ group: g.label, ...assump.shapiroWilk(g.values, alpha), lilliefors: assump.lillieforsTest(g.values, alpha), summary: sm });
        });
        const allNormal = yProf.type !== 'ordinal' && assumptions.normality.every(r => r.passed === true);
        const fTest = assump.fVarianceTest(g1.values, g2.values, alpha);
        const levMed = assump.leveneTest([g1.values, g2.values], 'median', alpha);
        const bart = assump.bartlettTest([g1.values, g2.values], alpha);
        assumptions.variance.push(fTest, levMed, bart);

        const homVar = allNormal ? (fTest.passed === true && levMed.passed !== false) : (levMed.passed === true);
        if (yProf.type === 'ordinal') {
          recommendedTestId = 'mann-whitney-u';
          activePath = ['start', 'y_num', 'norm_fail', 'mann-whitney-u'];
          reasonChain.push(`Bağımlı değişken (${yCol}) sıralı (ordinal) olduğu için parametrik olmayan **Mann–Whitney U testi** önerildi.`);
        } else if (!allNormal) {
          recommendedTestId = 'mann-whitney-u';
          activePath = ['start', 'y_num', 'norm_fail', 'mann-whitney-u'];
          const failedGroups = assumptions.normality.filter(r => r.passed === false).map(r => r.group).join(', ');
          reasonChain.push(`En az bir grupta (${failedGroups}) normallik varsayımı sağlanmadı (p < ${dist.fmtTR(alpha, 2)}).`);
          reasonChain.push(`Bu nedenle parametrik olmayan **Mann–Whitney U testi** önerildi.`);
        } else if (homVar) {
          recommendedTestId = 'student-t';
          activePath = ['start', 'y_num', 'norm_ok', 'var_ok', 'student-t'];
          reasonChain.push(`Her iki grupta normallik sağlandı (Shapiro–Wilk p ≥ ${dist.fmtTR(alpha, 2)}).`);
          reasonChain.push(`Varyans homojenliği sağlandı (F testi p = ${dist.fmtP(fTest.p)}, Levene p = ${dist.fmtP(levMed.p)}).`);
          reasonChain.push(`**Student t-Testi** önerildi. (İST347 Notu: Welch t-testi her iki durumda da güvenli olduğundan karşılaştırma için aşağıda yer almaktadır.)`);
        } else {
          recommendedTestId = 'welch-t';
          activePath = ['start', 'y_num', 'norm_ok', 'var_fail', 'welch-t'];
          reasonChain.push(`Her iki grupta normallik sağlandı (Shapiro–Wilk p ≥ ${dist.fmtTR(alpha, 2)}).`);
          reasonChain.push(`Varyanslar homojen değil (F p = ${dist.fmtP(fTest.p)}, Levene p = ${dist.fmtP(levMed.p)}).`);
          reasonChain.push(`Bu nedenle eşit varyans varsaymayan **Welch t-Testi** önerildi.`);
        }

        const chosenId = overrideTest || recommendedTestId;
        const run2 = id => {
          if (id === 'student-t') return tests.twoSampleTTest(g1.values, g2.values, { equalVar: true, alpha, alternative, label1: g1.label, label2: g2.label });
          if (id === 'welch-t') return tests.twoSampleTTest(g1.values, g2.values, { equalVar: false, alpha, alternative, label1: g1.label, label2: g2.label });
          return tests.mannWhitneyU(g1.values, g2.values, { alpha, alternative, label1: g1.label, label2: g2.label });
        };
        primaryResult = run2(chosenId);
        ['student-t', 'welch-t', 'mann-whitney-u'].filter(id => id !== chosenId).forEach(id => {
          try { alternativeResults.push(run2(id)); } catch {}
        });
        extraChartData = { type: 'groups', groups, yName: yCol, gName: gCol };
      }
    }

    /* ----------------------------------------------------------------------
     * 3. İKİ BAĞIMLI (EŞLEŞTİRİLMİŞ) ÖLÇÜM
     * -------------------------------------------------------------------- */
    else if (goal === 'compare_2_paired') {
      const c1 = vars.col1, c2 = vars.col2;
      if (!c1 || !c2 || c1 === c2) throw new Error('Lütfen birbirinden farklı iki eşleştirilmiş ölçüm sütunu seçin.');
      const p1 = pMap.get(c1), p2 = pMap.get(c2);
      const r1 = getColumnValues(rows, c1), r2 = getColumnValues(rows, c2);

      if (p1.type === 'binary' && p2.type === 'binary') {
        const cont = desc.buildContingencyTable(r1, r2);
        primaryResult = tests.mcnemarTest(cont.matrix, alpha);
        primaryResult.rowLabels = cont.rowLabels;
        primaryResult.colLabels = cont.colLabels;
        recommendedTestId = 'mcnemar';
        activePath = ['start', 'pair_cat', 'mcnemar'];
        reasonChain.push(`Her iki bağımlı ölçüm de ikili (binary) olduğu için **McNemar testi** seçildi.`);
        extraChartData = { type: 'crosstab', cont, rowName: c1, colName: c2 };
      } else {
        const { x1, x2, diffs } = tests.pairClean(r1, r2);
        if (diffs.length < 2) throw new Error('Yeterli geçerli eşleştirilmiş gözlem çifti yok.');
        const sm = desc.summary(diffs);
        const sw = assump.shapiroWilk(diffs, alpha);
        assumptions.normality.push({ group: `Fark (${c1} − ${c2})`, ...sw, lilliefors: assump.lillieforsTest(diffs, alpha), summary: sm });
        const diffNormal = p1.type !== 'ordinal' && p2.type !== 'ordinal' && sw.passed === true;

        if (diffNormal) {
          recommendedTestId = 'paired-t';
          activePath = ['start', 'pair_num', 'diff_ok', 'paired-t'];
          reasonChain.push(`Eşleştirilmiş ölçümlerde normallik ham gruplarda değil **farklar dizisinde (d = ${c1} − ${c2})** incelenir.`);
          reasonChain.push(`Farkların normalliği sağlandı (Shapiro–Wilk W = ${dist.fmtTR(sw.W, 4)}, p = ${dist.fmtP(sw.p)}). **Eşleştirilmiş t-Testi** önerildi.`);
        } else {
          recommendedTestId = 'paired-wilcoxon';
          activePath = ['start', 'pair_num', 'diff_fail', 'paired-wilcoxon'];
          reasonChain.push(`Farkların normalliği sağlanmadı (Shapiro–Wilk p = ${dist.fmtP(sw.p)} < ${dist.fmtTR(alpha, 2)}). **Wilcoxon İşaretli Sıra Testi** önerildi.`);
        }
        const chosenId = overrideTest || recommendedTestId;
        const runPair = id => id === 'paired-t'
          ? tests.pairedTTest(r1, r2, { alpha, alternative, label1: c1, label2: c2 })
          : tests.pairedWilcoxon(r1, r2, { alpha, alternative, label1: c1, label2: c2 });
        primaryResult = runPair(chosenId);
        ['paired-t', 'paired-wilcoxon'].filter(id => id !== chosenId).forEach(id => {
          try { alternativeResults.push(runPair(id)); } catch {}
        });
        extraChartData = { type: 'paired', x1, x2, diffs, label1: c1, label2: c2 };
      }
    }

    /* ----------------------------------------------------------------------
     * 4. k ≥ 3 BAĞIMSIZ GRUP (ANOVA / Welch ANOVA / Kruskal–Wallis + Post-Hoc)
     * -------------------------------------------------------------------- */
    else if (goal === 'compare_k_indep') {
      const yCol = vars.y;
      const gCol = vars.group;
      if (!yCol || !gCol) throw new Error('Lütfen bağımlı sayısal değişkeni ve gruplama değişkenini seçin.');
      const yProf = pMap.get(yCol);
      const groups = groupByColumn(rows, yCol, gCol);
      if (groups.length < 3) throw new Error(`Seçilen grupta (${gCol}) ${groups.length} düzey bulundu. k ≥ 3 karşılaştırması için en az 3 düzeyli bir grup değişkeni seçin (2 grup için "2 Bağımsız Grup" modunu kullanın).`);

      groups.forEach(g => {
        const sm = desc.summary(g.values);
        assumptions.normality.push({ group: g.label, ...assump.shapiroWilk(g.values, alpha), lilliefors: assump.lillieforsTest(g.values, alpha), summary: sm });
      });
      const allNormal = yProf.type !== 'ordinal' && assumptions.normality.every(r => r.passed === true);
      const gArrays = groups.map(g => g.values);
      const bart = assump.bartlettTest(gArrays, alpha);
      const levMed = assump.leveneTest(gArrays, 'median', alpha);
      const levMean = assump.leveneTest(gArrays, 'mean', alpha);
      // birthwt_irk_analizi.qmd standardı: normal ise Bartlett + Levene birlikte göster; normal değilse medyan merkezli Levene vurgula
      if (allNormal) {
        assumptions.variance.push({ ...bart, isPrimary: true }, levMed, levMean);
      } else {
        assumptions.variance.push({ ...levMed, isPrimary: true }, bart);
      }
      const homVar = allNormal ? (bart.passed === true && levMed.passed !== false) : (levMed.passed === true);

      if (yProf.type === 'ordinal') {
        recommendedTestId = 'kruskal-wallis';
        activePath = ['start', 'norm_fail', 'kruskal-wallis'];
        reasonChain.push(`Bağımlı değişken (${yCol}) sıralı (ordinal) olduğu için parametrik olmayan **Kruskal–Wallis H Testi** önerildi.`);
      } else if (!allNormal) {
        recommendedTestId = 'kruskal-wallis';
        activePath = ['start', 'norm_fail', 'kruskal-wallis'];
        const failList = assumptions.normality.filter(r => r.passed === false).map(r => r.group).join(', ');
        reasonChain.push(`En az bir grupta (${failList}) normallik varsayımı sağlanmadı (Shapiro–Wilk p < ${dist.fmtTR(alpha, 2)}).`);
        reasonChain.push(`Normallik sağlanmadığı için varyans homojenliği normallikten etkilenmeyen **Medyan Merkezli Levene (Brown–Forsythe)** testiyle değerlendirildi (p = ${dist.fmtP(levMed.p)}).`);
        reasonChain.push(`Ana test olarak **Kruskal–Wallis H Testi**, anlamlıysa **Dunn Post-Hoc Testi** önerildi.`);
      } else if (homVar) {
        recommendedTestId = 'one-way-anova';
        activePath = ['start', 'norm_ok', 'var_ok', 'one-way-anova'];
        reasonChain.push(`Tüm gruplarda normallik varsayımı sağlandı (Shapiro–Wilk p ≥ ${dist.fmtTR(alpha, 2)}).`);
        reasonChain.push(`Varyans homojenliği sağlandı (Bartlett p = ${dist.fmtP(bart.p)}, Levene-Medyan p = ${dist.fmtP(levMed.p)}).`);
        reasonChain.push(`Ana test olarak **Tek Yönlü ANOVA**, anlamlıysa **Tukey HSD Post-Hoc Testi** önerildi.`);
      } else {
        recommendedTestId = 'welch-anova';
        activePath = ['start', 'norm_ok', 'var_fail', 'welch-anova'];
        reasonChain.push(`Tüm gruplarda normallik sağlandı (Shapiro–Wilk p ≥ ${dist.fmtTR(alpha, 2)}).`);
        reasonChain.push(`Varyans homojenliği sağlanmadı (Bartlett p = ${dist.fmtP(bart.p)}, Levene-Medyan p = ${dist.fmtP(levMed.p)}).`);
        reasonChain.push(`Ana test olarak **Welch ANOVA**, anlamlıysa **Games–Howell Post-Hoc Testi** önerildi.`);
      }

      const chosenId = overrideTest || recommendedTestId;
      const runK = id => {
        if (id === 'one-way-anova') return tests.oneWayAnova(groups, alpha);
        if (id === 'welch-anova') return tests.welchAnova(groups, alpha);
        return tests.kruskalWallis(groups, alpha);
      };
      primaryResult = runK(chosenId);

      // Post-hoc testi anlamlıysa otomatik çalıştır
      if (primaryResult.reject) {
        if (chosenId === 'one-way-anova') {
          postHocResult = tests.tukeyHSD(groups, alpha);
          activePath.push('posthoc_tukey');
        } else if (chosenId === 'welch-anova') {
          postHocResult = tests.gamesHowell(groups, alpha);
          activePath.push('posthoc_gh');
        } else {
          postHocResult = tests.dunnTest(groups, alpha, postHocAdjust);
          activePath.push('posthoc_dunn');
        }
      }
      ['one-way-anova', 'welch-anova', 'kruskal-wallis'].filter(id => id !== chosenId).forEach(id => {
        try { alternativeResults.push(runK(id)); } catch {}
      });
      extraChartData = { type: 'groups', groups, yName: yCol, gName: gCol, postHoc: postHocResult };
    }

    /* ----------------------------------------------------------------------
     * 5. k ≥ 3 BAĞIMLI ÖLÇÜM (Tekrarlı Ölçümler ANOVA / Friedman / Cochran Q)
     * -------------------------------------------------------------------- */
    else if (goal === 'compare_k_paired') {
      const cols = (vars.cols || []).filter(Boolean);
      if (cols.length < 3) throw new Error('Tekrarlı / bağımlı analiz için en az 3 ölçüm sütunu seçin.');
      const allBinary = cols.every(c => pMap.get(c)?.type === 'binary');
      if (allBinary) {
        const rawMat = rows.map(r => cols.map(c => r[c])).filter(row => row.every(v => v !== ''));
        const uniq = Array.from(new Set(rawMat.flat())).sort();
        const binMat = rawMat.map(row => row.map(v => (v === uniq[1] ? 1 : 0)));
        primaryResult = tests.cochranQTest(binMat, cols, alpha);
        recommendedTestId = 'cochran-q';
        activePath = ['start', 'rm_bin', 'cochran-q'];
        reasonChain.push(`Seçilen tüm tekrarlı ölçümler ikili (binary) olduğu için **Cochran Q Testi** seçildi.`);
      } else {
        const mat = rows.map(r => cols.map(c => {
          const v = Number(String(r[c]).trim().replace(',', '.'));
          return r[c] !== '' && Number.isFinite(v) ? v : NaN;
        })).filter(row => row.every(Number.isFinite));
        cols.forEach((c, j) => {
          const vals = mat.map(r => r[j]);
          assumptions.normality.push({ group: c, ...assump.shapiroWilk(vals, alpha), summary: desc.summary(vals) });
        });
        const allNormal = assumptions.normality.every(r => r.passed === true) && cols.every(c => pMap.get(c)?.type !== 'ordinal');
        if (allNormal) {
          recommendedTestId = 'rm-anova';
          activePath = ['start', 'rm_num', 'norm_ok', 'rm-anova'];
          reasonChain.push(`Tüm ölçüm zamanlarında normallik varsayımı sağlandı. **Tekrarlı Ölçümler Tek Yönlü ANOVA** (Greenhouse–Geisser küresellik düzeltmesiyle) önerildi.`);
        } else {
          recommendedTestId = 'friedman';
          activePath = ['start', 'rm_num', 'norm_fail', 'friedman'];
          reasonChain.push(`En az bir ölçüm zamanında normallik sağlanmadı (veya veri sıralı). **Friedman S Testi** önerildi.`);
        }
        const chosenId = overrideTest || recommendedTestId;
        primaryResult = chosenId === 'friedman' ? tests.friedmanTest(mat, cols, alpha) : tests.repeatedMeasuresAnova(mat, cols, alpha);
        if (chosenId === 'friedman' && primaryResult.reject) postHocResult = primaryResult.postHoc;
        alternativeResults.push(chosenId === 'friedman' ? tests.repeatedMeasuresAnova(mat, cols, alpha) : tests.friedmanTest(mat, cols, alpha));
        extraChartData = { type: 'groups', groups: cols.map((c, j) => ({ label: c, values: mat.map(r => r[j]) })), yName: 'Ölçüm Değeri', gName: 'Zaman / Koşul' };
      }
    }

    /* ----------------------------------------------------------------------
     * 6. İKİ YÖNLÜ ANOVA
     * -------------------------------------------------------------------- */
    else if (goal === 'two_way_anova') {
      const yCol = vars.y, fA = vars.factorA, fB = vars.factorB;
      if (!yCol || !fA || !fB || fA === fB) throw new Error('Lütfen bağımlı sayısal değişken ve iki farklı faktör seçin.');
      primaryResult = tests.twoWayAnova(
        getColumnValues(rows, yCol),
        getColumnValues(rows, fA),
        getColumnValues(rows, fB),
        fA, fB, alpha
      );
      const swRes = assump.shapiroWilk(primaryResult.residuals, alpha);
      assumptions.normality.push({ group: 'Model Artıkları', ...swRes, summary: desc.summary(primaryResult.residuals) });
      recommendedTestId = 'two-way-anova';
      activePath = ['start', swRes.passed ? 'norm_ok' : 'norm_fail', 'two-way-anova'];
      reasonChain.push(`İki kategorik faktörün (${fA}, ${fB}) ana etkileri ve etkileşimi Tip II kareler toplamı ile incelendi.`);
      reasonChain.push(`Model artıklarının normalliği: Shapiro–Wilk W = ${dist.fmtTR(swRes.W, 4)}, p = ${dist.fmtP(swRes.p)}.`);
      extraChartData = { type: 'interaction', res: primaryResult, yName: yCol };
    }

    /* ----------------------------------------------------------------------
     * 7. KATEGORİK (Ki-Kare Uyum İyiliği / Bağımsızlık / Fisher Kesin)
     * -------------------------------------------------------------------- */
    else if (goal === 'categorical') {
      const rCol = vars.rowVar, cCol = vars.colVar;
      if (!rCol) throw new Error('Lütfen en az bir kategorik değişken seçin.');
      if (!cCol || cCol === '(Tek Değişken — Uyum İyiliği)' || cCol === rCol) {
        const freq = desc.frequencyTable(getColumnValues(rows, rCol));
        primaryResult = tests.chiSquareGoodnessOfFit(
          freq.rows.map(r => r.count),
          null,
          freq.rows.map(r => r.value),
          alpha
        );
        recommendedTestId = 'chi-square-gof';
        activePath = ['start', 'one_cat', 'chi-square-gof'];
        reasonChain.push(`Tek kategorik değişken (${rCol}) seçildiği için eşit olasılıklı **Ki-Kare Uyum İyiliği Testi** uygulandı.`);
        extraChartData = { type: 'bar', freq, colName: rCol };
      } else {
        const cont = desc.buildContingencyTable(getColumnValues(rows, rCol), getColumnValues(rows, cCol));
        if (!cont.matrix.length || !cont.matrix[0] || !cont.matrix[0].length) {
          throw new Error('Seçilen kategorik değişkenlerde çapraz tablo oluşturacak yeterli geçerli gözlem bulunamadı.');
        }
        const check = assump.checkContingencyAssumptions(cont.matrix);
        assumptions.contingency = check;
        if (check.passed) {
          recommendedTestId = 'chi-square-indep';
          activePath = ['start', 'two_cat', 'exp_ok', 'chi-square-indep'];
          reasonChain.push(`Beklenen frekansların %${dist.fmtTR(check.pctGe5, 1)}'i ≥ 5 ve en küçük beklenen frekans ${dist.fmtTR(check.minExpected, 2)} ≥ 1 olduğu için Ki-Kare varsayımı sağlandı.`);
          reasonChain.push(`**Ki-Kare Bağımsızlık Testi** önerildi.`);
        } else {
          recommendedTestId = 'fisher-exact';
          activePath = ['start', 'two_cat', 'exp_fail', 'fisher-exact'];
          reasonChain.push(`Beklenen frekans varsayımı ihlal edildi (en küçük = ${dist.fmtTR(check.minExpected, 2)}, < 5 hücre oranı = %${dist.fmtTR(check.pctLt5, 1)}).`);
          reasonChain.push(`Bu nedenle kesin p-değeri veren **Fisher Kesin Testi** önerildi.`);
        }
        const chosenId = overrideTest || recommendedTestId;
        primaryResult = chosenId === 'fisher-exact'
          ? tests.fisherExactTest(cont, alpha)
          : tests.chiSquareIndependence(cont, { alpha, yates: true });
        alternativeResults.push(chosenId === 'fisher-exact'
          ? tests.chiSquareIndependence(cont, { alpha, yates: true })
          : tests.fisherExactTest(cont, alpha));
        extraChartData = { type: 'crosstab', cont, rowName: rCol, colName: cCol };
      }
    }

    /* ----------------------------------------------------------------------
     * 8. KORELASYON (Pearson / Spearman / Kendall + Matris)
     * -------------------------------------------------------------------- */
    else if (goal === 'correlation') {
      const xCol = vars.x, yCol = vars.y;
      if (!xCol || !yCol || xCol === yCol) throw new Error('Lütfen birbirinden farklı iki sayısal veya sıralı değişken seçin.');
      const px = pMap.get(xCol), py = pMap.get(yCol);
      const { x1: x, x2: y } = tests.pairClean(getColumnValues(rows, xCol), getColumnValues(rows, yCol));
      const smX = desc.summary(x), smY = desc.summary(y);
      const swX = assump.shapiroWilk(x, alpha), swY = assump.shapiroWilk(y, alpha);
      assumptions.normality.push({ group: xCol, ...swX, summary: smX }, { group: yCol, ...swY, summary: smY });
      const hasHeavyOutliers = smX.outliersZ.length > 0 || smY.outliersZ.length > 0;
      const isOrdinal = px.type === 'ordinal' || py.type === 'ordinal';
      const bothNormal = !isOrdinal && swX.passed === true && swY.passed === true;

      if (isOrdinal) {
        recommendedTestId = x.length < 25 ? 'kendall-cor' : 'spearman-cor';
        activePath = ['start', 'cor_fail', recommendedTestId];
        reasonChain.push(`Değişkenlerden en az biri sıralı (ordinal) olduğu için parametrik olmayan sıra korelasyonu önerildi.`);
      } else if (bothNormal && !hasHeavyOutliers) {
        recommendedTestId = 'pearson-cor';
        activePath = ['start', 'cor_ok', 'pearson-cor'];
        reasonChain.push(`Her iki değişken de normal dağılıyor (Shapiro–Wilk p ≥ ${dist.fmtTR(alpha, 2)}) ve uç aykırı değer (|z| > 3) yok.`);
        reasonChain.push(`**Pearson Korelasyonu** önerildi.`);
      } else {
        recommendedTestId = x.length < 20 ? 'kendall-cor' : 'spearman-cor';
        activePath = ['start', 'cor_fail', recommendedTestId];
        reasonChain.push(!bothNormal
          ? `En az bir değişkende normallik sağlanmadı (p_X = ${dist.fmtP(swX.p)}, p_Y = ${dist.fmtP(swY.p)}).`
          : `Veride aşırı aykırı değer (|z| > 3) tespit edildi; Pearson korelasyonu bundan yapay olarak etkilenebilir.`);
        reasonChain.push(recommendedTestId === 'kendall-cor'
          ? `Küçük örneklem (n = ${x.length}) nedeniyle **Kendall τ_b** önerildi.`
          : `**Spearman Sıra Korelasyonu** önerildi.`);
      }
      const chosenId = overrideTest || recommendedTestId;
      const runCor = id => {
        if (id === 'spearman-cor') return tests.spearmanCorrelation(x, y, { alpha });
        if (id === 'kendall-cor') return tests.kendallCorrelation(x, y, { alpha });
        return tests.pearsonCorrelation(x, y, { alpha });
      };
      primaryResult = runCor(chosenId);
      primaryResult.xName = xCol;
      primaryResult.yName = yCol;
      ['pearson-cor', 'spearman-cor', 'kendall-cor'].filter(id => id !== chosenId).forEach(id => {
        try { alternativeResults.push(runCor(id)); } catch {}
      });

      const numProfiles = profiles.filter(p => p.isNumeric && !p.isIdLike).slice(0, 7);
      const corrMat = numProfiles.length >= 2
        ? tests.correlationMatrix(numProfiles.map(p => getColumnValues(rows, p.name)), numProfiles.map(p => p.name), chosenId === 'pearson-cor' ? 'pearson' : 'spearman')
        : null;
      extraChartData = { type: 'scatter', x, y, xName: xCol, yName: yCol, corrMat };
    }

    /* ----------------------------------------------------------------------
     * 9. BASİT DOĞRUSAL REGRESYON
     * -------------------------------------------------------------------- */
    else if (goal === 'simple_regression') {
      const xCol = vars.x, yCol = vars.y;
      if (!xCol || !yCol || xCol === yCol) throw new Error('Lütfen birbirinden farklı bağımsız (X) ve bağımlı (Y) sayısal değişken seçin.');
      const xNew = vars.xNew !== undefined && vars.xNew !== '' ? Number(vars.xNew) : undefined;
      primaryResult = tests.simpleLinearRegression(getColumnValues(rows, xCol), getColumnValues(rows, yCol), { alpha, xName: xCol, yName: yCol, xNew });
      const rn = primaryResult.diagnostics.residNormality;
      const het = primaryResult.diagnostics.heteroscedasticity;
      assumptions.normality.push({ group: 'Regresyon Artıkları', ...rn, summary: desc.summary(primaryResult.residuals) });
      assumptions.variance.push({ test: het.test, statistic: het.stat, df: het.df, p: het.p, passed: het.passed, note: 'p ≥ 0,05 ise eş varyanslılık (homoskedastisite) varsayımı sağlanır.' });
      recommendedTestId = 'simple-regression';
      activePath = ['start', rn.passed && het.passed ? 'line_ok' : 'line_warn', 'simple-regression'];
      reasonChain.push(`Sürekli bağımlı değişken (${yCol}) tek açıklayıcı (${xCol}) ile En Küçük Kareler (EKK) yöntemiyle modellendi.`);
      reasonChain.push(rn.passed ? `Artık normalliği sağlandı (Shapiro–Wilk p = ${dist.fmtP(rn.p)}).` : `Dikkat: Artıklar normal dağılımdan sapıyor (p = ${dist.fmtP(rn.p)}); dönüşüm (log/sqrt) değerlendirilmeli.`);
      reasonChain.push(het.passed ? `Eş varyanslılık sağlandı (Breusch–Pagan p = ${dist.fmtP(het.p)}).` : `Dikkat: Değişen varyans (huni biçimi) şüphesi (p = ${dist.fmtP(het.p)}).`);
      extraChartData = { type: 'regression', reg: primaryResult };
    }

    /* ----------------------------------------------------------------------
     * 10. ÇOKLU DOĞRUSAL / LOJİSTİK REGRESYON
     * -------------------------------------------------------------------- */
    else if (goal === 'multiple_regression') {
      const yCol = vars.y;
      const xCols = (vars.cols || []).filter(c => c && c !== yCol);
      if (!yCol || xCols.length < 1) throw new Error('Lütfen bir bağımlı değişken (Y) ve en az bir açıklayıcı değişken (X) seçin.');
      const yProf = pMap.get(yCol);
      if (yProf.type === 'binary' || !yProf.isNumeric) {
        primaryResult = tests.logisticRegression(
          getColumnValues(rows, yCol),
          xCols.map(c => getColumnValues(rows, c)),
          xCols, yCol, alpha
        );
        recommendedTestId = 'logistic-regression';
        activePath = ['start', 'y_bin', 'logistic-regression'];
        reasonChain.push(`Bağımlı değişken (${yCol}) ikili (2 kategori) olduğu için **İkili Lojistik Regresyon** seçildi.`);
      } else {
        primaryResult = tests.multipleLinearRegression(
          getColumnValues(rows, yCol),
          xCols.map(c => getColumnValues(rows, c)),
          xCols, yCol, alpha
        );
        const rn = primaryResult.diagnostics.residNormality;
        const het = primaryResult.diagnostics.heteroscedasticity;
        assumptions.normality.push({ group: 'Model Artıkları', ...rn, summary: desc.summary(primaryResult.residuals) });
        assumptions.variance.push({ test: het.test, statistic: het.stat, df: het.df, p: het.p, passed: het.passed, note: 'p ≥ 0,05 ise eş varyanslılık sağlanır.' });
        recommendedTestId = 'multiple-regression';
        activePath = ['start', 'y_cont', 'multiple-regression'];
        reasonChain.push(`Sürekli bağımlı değişken (${yCol}) ${xCols.length} açıklayıcı ile **Çoklu Doğrusal Regresyon** altında modellendi.`);
        if (primaryResult.diagnostics.maxVif >= 5) {
          assumptions.notes.push(`Yüksek VIF tespit edildi (maks. VIF = ${dist.fmtTR(primaryResult.diagnostics.maxVif, 2)} ≥ 5): çoklu doğrusal bağlantı olabilir.`);
        }
        extraChartData = { type: 'multi_reg', reg: primaryResult };
      }
    }

    /* ----------------------------------------------------------------------
     * 11. ÇOK DEĞİŞKENLİ ÇÖZÜMLEME (PCA / MANOVA / Kümeleme)
     * -------------------------------------------------------------------- */
    else if (goal === 'multivariate') {
      const cols = (vars.cols || []).filter(Boolean);
      const gCol = vars.group && vars.group !== '(Yok)' ? vars.group : null;
      const mode = vars.mvMode || (gCol ? 'manova' : 'pca');
      if (cols.length < 2) throw new Error('Çok değişkenli analiz için en az 2 sayısal değişken seçin.');
      const colArrays = cols.map(c => getColumnValues(rows, c));

      if (mode === 'manova') {
        if (!gCol) throw new Error('MANOVA / Hotelling T² için bir gruplama değişkeni seçin.');
        primaryResult = mv.runMANOVA(colArrays, cols, getColumnValues(rows, gCol), alpha);
        recommendedTestId = 'manova';
        activePath = ['start', 'mv_group', 'manova'];
        reasonChain.push(`${cols.length} sayısal bağımlı değişken "${gCol}" gruplarına göre eşzamanlı olarak **${primaryResult.name}** ile karşılaştırıldı.`);
      } else if (mode === 'clustering') {
        const kVal = Number(vars.kClusters) || 3;
        primaryResult = mv.runClustering(colArrays, cols, { k: kVal, linkage: vars.linkage || 'ward' });
        recommendedTestId = 'clustering';
        activePath = ['start', 'mv_cluster', 'clustering'];
        reasonChain.push(`Grup etiketi olmadan benzer gözlemleri bulmak için **K-Means (k=${kVal}) ve Hiyerarşik Kümeleme** uygulandı.`);
        extraChartData = { type: 'dendrogram', cluster: primaryResult };
      } else {
        primaryResult = mv.runPCA(colArrays, cols, { standardize: true, groupCol: gCol ? getColumnValues(rows, gCol) : null });
        recommendedTestId = 'pca';
        activePath = ['start', 'mv_dim', 'pca'];
        reasonChain.push(`Çok sayıdaki sayısal değişken arasındaki korelasyon yapısını özetlemek için **PCA** uygulandı.`);
        extraChartData = { type: 'pca', pca: primaryResult };
      }
    }

    return {
      goal,
      treeId,
      recommendedTestId,
      activeTestId: primaryResult ? primaryResult.id : recommendedTestId,
      overridden: Boolean(overrideTest && overrideTest !== recommendedTestId),
      activePath,
      reasonChain,
      assumptions,
      result: primaryResult,
      postHoc: postHocResult,
      alternatives: alternativeResults,
      extraChartData
    };
  }

  return {
    GOALS,
    TEST_INFO,
    runAnalysis,
    groupByColumn
  };
});
