/* ============================================================================
 * Kamgouz — Birleşik Çoklu-Test & Çoklu-Grafik Akademik Rapor Üretici (v2)
 * ----------------------------------------------------------------------------
 * Rapor Şeması:
 *   1. Giriş
 *   2. Veri İnceleme (Değişken Sözlüğü + Genel Tanımlayıcı + Keşifsel Grafikler)
 *   3. Veri Analizi ve İncelenecek Problemler (Yöntem + Problem Matrisi)
 *   4. Problemlerin İncelenmesi (4.1, 4.2, ... — Varsayımlar, Grafikler, Testler)
 *   5. Sonuçlar (Toplu Test Özet Tablosu + Genel Değerlendirme)
 *
 * Çıktılar: A4 HTML önizleme, bağımsız HTML (İçindekiler çubuklu), Word (.doc,
 * benzersiz figId -> PNG gömülü), Quarto (.qmd), birleşik R betiği ve TSV.
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, charts, pptx, palettes;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    desc = require('../core/descriptive.js');
    charts = require('../viz/charts.js');
    pptx = require('./pptx-exporter.js');
    palettes = require('../viz/output-palettes.js');
  } else {
    dist = root.IAYB.dist;
    desc = root.IAYB.desc;
    charts = root.IAYB.charts;
    pptx = root.IAYB.pptx;
    palettes = root.IAYB.palettes;
  }
  const api = factory(dist, desc, charts, pptx, palettes);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.report = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, charts, pptx, palettes) {
  'use strict';

  function getPal() {
    if (palettes && typeof palettes.getActive === 'function') return palettes.getActive();
    return {
      primary: '#1F4E79', secondary: '#2E75B6', accent: '#B45309', dark: '#1E293B',
      border: '#CBD5E1', softBg: '#F1F5F9', hiBg: '#E6EFF8', hiText: '#1F4E79',
      series: ['#1F4E79', '#2E75B6', '#B45309', '#475569']
    };
  }
  function palCssVars(pal) {
    const p = pal || getPal();
    if (palettes && typeof palettes.cssVarsString === 'function') return palettes.cssVarsString(p);
    return `--out-primary:${p.primary};--out-secondary:${p.secondary};--out-accent:${p.accent};--out-dark:${p.dark};--out-border:${p.border};--out-soft:${p.softBg};--out-hi-bg:${p.hiBg};--out-hi-text:${p.hiText}`;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stripMd(s) {
    return String(s || '').replace(/\*\*/g, '');
  }

  function todayTR() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
  }

  const CHART_META_BY_KEY = {
    hist: { desc: 'Sürekli değişkenin dağılım şeklini ve teorik normal yoğunluk eğrisini kıyaslar.', recommendedData: '1 Sürekli Sayısal Değişken' },
    qq: { desc: 'Örneklem kantillerini normal dağılım kantilleriyle karşılaştırarak normallik varsayımını denetler.', recommendedData: '1 Sürekli Sayısal Değişken' },
    qq0: { desc: 'Seçili alt grubun normal dağılıma uyumunu kantil-kantil doğrusu üzerinde gösterir.', recommendedData: '1 Sürekli Sayısal Değişken (Alt Grup)' },
    diff_qq: { desc: 'Eşleştirilmiş ölçümler arasındaki farkların normallik varsayımını denetler.', recommendedData: '2 Eşleştirilmiş Sayısal Ölçüm' },
    box: { desc: 'Gruplar arası medyan, çeyrekler arası aralık (IQR) ve aykırı gözlem farklarını sunar.', recommendedData: '1 Sürekli Sayısal × 1 Kategorik Grup' },
    ph: { desc: 'Post-hoc ikili grup farklarını ve %95 aile-bazlı güven aralıklarını gösterir.', recommendedData: '3+ Bağımsız Grup (ANOVA / Post-Hoc)' },
    slope: { desc: 'Aynı bireylerin iki ölçüm arasındaki bireysel değişim eğimlerini bağlar.', recommendedData: '2 Bağımlı Sayısal Ölçüm (Önce–Sonra)' },
    inter: { desc: 'İki faktör düzeyinin ortalama üzerindeki ortak etkileşimini (paralellik/kesişme) gösterir.', recommendedData: '1 Sayısal Y × 2 Kategorik Faktör' },
    res: { desc: 'Tahmin değerlerine karşılık artıkların saçılımını ve sabit varyans varsayımını kontrol eder.', recommendedData: 'Regresyon / ANOVA Model Artıkları' },
    scat: { desc: 'İki sürekli değişken arasındaki doğrusal/monoton ilişki yönünü ve şiddetini gösterir.', recommendedData: '2 Sürekli Sayısal Değişken (X, Y)' },
    hmap: { desc: 'Sayısal değişkenler arası korelasyon matrisini renk yoğunluğuyla özetler.', recommendedData: '2+ Sürekli Sayısal Değişken' },
    reg: { desc: 'Doğrusal regresyon eğrisini, %95 güven bandını ve kestirim aralığını birlikte çizer.', recommendedData: '1 Açıklayıcı (X) + 1 Bağımlı (Y) Sayısal' },
    bar: { desc: 'Kategorik düzeylerin mutlak frekans ve yüzde dağılımını gösterir.', recommendedData: '1 Kategorik Değişken' },
    ct: { desc: 'İki kategorik değişkenin çapraz tablo gözlenen frekanslarını yan yana karşılaştırır.', recommendedData: '2 Kategorik Değişken (Satır × Sütun)' },
    scree: { desc: 'Temel bileşenlerin özdeğerlerini ve açıklanan varyans düşüş dirseğini gösterir.', recommendedData: '3+ Sürekli Sayısal Değişken (PCA)' },
    biplot: { desc: 'Gözlemleri ve değişken yük vektörlerini ilk iki temel bileşen (TB1, TB2) düzleminde gösterir.', recommendedData: '3+ Sürekli Sayısal Değişken (PCA)' },
    dend: { desc: 'Gözlemlerin Ward yöntemiyle hiyerarşik birleşme uzaklıklarını ağaç yapısında sunar.', recommendedData: '2+ Sürekli Sayısal Değişken (Kümeleme)' }
  };

  function rQ(name) {
    const s = String(name ?? '');
    return /[^A-Za-z0-9._]/.test(s) ? `\`${s}\`` : s;
  }
  function pyQ(name) {
    return JSON.stringify(String(name ?? ''));
  }

  function collectCharts(analysis) {
    const ecd = analysis.extraChartData || {};
    const out = [];
    if (ecd.type === 'single_num') {
      out.push({
        key: 'hist',
        caption: `${ecd.colName} dağılım histogramı ve normal eğri`,
        svg: charts.histogram(ecd.values, { title: `${ecd.colName} — Histogram`, xLabel: ecd.colName, refLine: ecd.mu0 }),
        rCode: `hist(veri$${rQ(ecd.colName)}, probability = TRUE, main = ${pyQ(ecd.colName + ' Histogram')}, xlab = ${pyQ(ecd.colName)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.histplot(veri[${pyQ(ecd.colName)}].dropna(), kde=True, stat="density")\nplt.title(${pyQ(ecd.colName + ' — Histogram')}); plt.show()`
      });
      out.push({
        key: 'qq',
        caption: `${ecd.colName} normal Q-Q grafiği`,
        svg: charts.qqPlot(ecd.values, { title: `${ecd.colName} — Normal Q-Q` }),
        rCode: `qqnorm(veri$${rQ(ecd.colName)}); qqline(veri$${rQ(ecd.colName)}, col = "red")`,
        pyCode: `from scipy import stats\nimport matplotlib.pyplot as plt\nstats.probplot(veri[${pyQ(ecd.colName)}].dropna(), dist="norm", plot=plt)\nplt.title(${pyQ(ecd.colName + ' — Normal Q-Q')}); plt.show()`
      });
    } else if (ecd.type === 'groups' && ecd.groups) {
      out.push({
        key: 'box',
        caption: `${ecd.gName} gruplarına göre ${ecd.yName} kutu grafiği`,
        svg: charts.boxPlot(ecd.groups, { title: `${ecd.gName} → ${ecd.yName}`, yLabel: ecd.yName }),
        rCode: `boxplot(${rQ(ecd.yName)} ~ ${rQ(ecd.gName)}, data = veri, main = ${pyQ(ecd.gName + ' → ' + ecd.yName)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.boxplot(data=veri, x=${pyQ(ecd.gName)}, y=${pyQ(ecd.yName)})\nplt.title(${pyQ(ecd.gName + ' → ' + ecd.yName)}); plt.show()`
      });
      if (ecd.postHoc) {
        const ph = charts.postHocCI(ecd.postHoc);
        if (ph) out.push({
          key: 'ph',
          caption: `${ecd.postHoc.name} %95 aile-bazlı güven aralıkları`,
          svg: ph,
          rCode: `TukeyHSD(aov(${rQ(ecd.yName)} ~ ${rQ(ecd.gName)}, data = veri))`,
          pyCode: `from statsmodels.stats.multicomp import pairwise_tukeyhsd\nprint(pairwise_tukeyhsd(veri[${pyQ(ecd.yName)}], veri[${pyQ(ecd.gName)}]))`
        });
      }
      if (ecd.groups[0]) {
        out.push({
          key: 'qq0',
          caption: `Normallik tanı grafiği (${ecd.groups[0].label})`,
          svg: charts.qqPlot(ecd.groups[0].values, { title: `Normal Q-Q: ${ecd.groups[0].label}` }),
          rCode: `qqnorm(veri$${rQ(ecd.yName)}[veri$${rQ(ecd.gName)} == ${pyQ(ecd.groups[0].label)}]); qqline(veri$${rQ(ecd.yName)}[veri$${rQ(ecd.gName)} == ${pyQ(ecd.groups[0].label)}])`,
          pyCode: `from scipy import stats\nimport matplotlib.pyplot as plt\nstats.probplot(veri.loc[veri[${pyQ(ecd.gName)}] == ${pyQ(ecd.groups[0].label)}, ${pyQ(ecd.yName)}].dropna(), dist="norm", plot=plt)\nplt.show()`
        });
      }
    } else if (ecd.type === 'paired') {
      out.push({
        key: 'slope',
        caption: `Eşleştirilmiş ölçümler (${ecd.label2} → ${ecd.label1})`,
        svg: charts.pairedSlope(ecd.x1, ecd.x2, ecd.label1, ecd.label2),
        rCode: `matplot(t(veri[, c(${pyQ(ecd.label2)}, ${pyQ(ecd.label1)})]), type = "b", lty = 1)`,
        pyCode: `import matplotlib.pyplot as plt\nfor _, r in veri[[${pyQ(ecd.label2)}, ${pyQ(ecd.label1)}]].dropna().iterrows():\n    plt.plot([0, 1], [r[${pyQ(ecd.label2)}], r[${pyQ(ecd.label1)}]], "-o", alpha=0.4)\nplt.show()`
      });
      out.push({
        key: 'diff_qq',
        caption: `Ölçüm farklarının normal Q-Q grafiği`,
        svg: charts.qqPlot(ecd.diffs, { title: 'Farklar (d) — Normal Q-Q' }),
        rCode: `d <- veri$${rQ(ecd.label1)} - veri$${rQ(ecd.label2)}; qqnorm(d); qqline(d)`,
        pyCode: `from scipy import stats\nimport matplotlib.pyplot as plt\nd = veri[${pyQ(ecd.label1)}] - veri[${pyQ(ecd.label2)}]\nstats.probplot(d.dropna(), dist="norm", plot=plt); plt.show()`
      });
    } else if (ecd.type === 'interaction') {
      out.push({
        key: 'inter',
        caption: `${ecd.res.nameA} × ${ecd.res.nameB} etkileşim grafiği`,
        svg: charts.interactionPlot(ecd.res, ecd.yName),
        rCode: `interaction.plot(veri$${rQ(ecd.res.nameA)}, veri$${rQ(ecd.res.nameB)}, veri$${rQ(ecd.yName)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.pointplot(data=veri, x=${pyQ(ecd.res.nameA)}, y=${pyQ(ecd.yName)}, hue=${pyQ(ecd.res.nameB)})\nplt.show()`
      });
      out.push({
        key: 'res',
        caption: `Artıklar – tahminler tanı grafiği`,
        svg: charts.residualsPlot(ecd.res.fitted, ecd.res.residuals),
        rCode: `plot(aov(${rQ(ecd.yName)} ~ ${rQ(ecd.res.nameA)} * ${rQ(ecd.res.nameB)}, data = veri), which = 1)`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.residplot(x=model.fittedvalues, y=model.resid, lowess=True); plt.show()`
      });
    } else if (ecd.type === 'scatter') {
      out.push({
        key: 'scat',
        caption: `${ecd.xName} ve ${ecd.yName} serpilme grafiği`,
        svg: charts.scatterRegression(ecd.x, ecd.y, { title: `${ecd.xName} vs ${ecd.yName}`, xLabel: ecd.xName, yLabel: ecd.yName }),
        rCode: `plot(veri$${rQ(ecd.xName)}, veri$${rQ(ecd.yName)}, xlab = ${pyQ(ecd.xName)}, ylab = ${pyQ(ecd.yName)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.regplot(data=veri, x=${pyQ(ecd.xName)}, y=${pyQ(ecd.yName)}); plt.show()`
      });
      if (ecd.corrMat) out.push({
        key: 'hmap',
        caption: `Korelasyon matrisi ısı haritası`,
        svg: charts.correlationHeatmap(ecd.corrMat),
        rCode: `heatmap(cor(veri[sapply(veri, is.numeric)], use = "complete.obs"))`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.heatmap(veri.select_dtypes("number").corr(), annot=True, cmap="coolwarm"); plt.show()`
      });
    } else if (ecd.type === 'regression') {
      out.push({
        key: 'reg',
        caption: `${ecd.reg.yName} ~ ${ecd.reg.xName} regresyon doğrusu (%95 güven & kestirim bandı)`,
        svg: charts.scatterRegression(ecd.reg.x, ecd.reg.y, { title: `${ecd.reg.yName} ~ ${ecd.reg.xName}`, xLabel: ecd.reg.xName, yLabel: ecd.reg.yName, reg: ecd.reg }),
        rCode: `plot(veri$${rQ(ecd.reg.xName)}, veri$${rQ(ecd.reg.yName)}); abline(lm(${rQ(ecd.reg.yName)} ~ ${rQ(ecd.reg.xName)}, data = veri), col = "red")`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.regplot(data=veri, x=${pyQ(ecd.reg.xName)}, y=${pyQ(ecd.reg.yName)}); plt.show()`
      });
      out.push({
        key: 'res',
        caption: `Regresyon artıkları vs tahminler grafiği`,
        svg: charts.residualsPlot(ecd.reg.fitted, ecd.reg.residuals),
        rCode: `plot(lm(${rQ(ecd.reg.yName)} ~ ${rQ(ecd.reg.xName)}, data = veri), which = 1)`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.residplot(x=veri[${pyQ(ecd.reg.xName)}], y=veri[${pyQ(ecd.reg.yName)}], lowess=True); plt.show()`
      });
    } else if (ecd.type === 'multi_reg') {
      out.push({
        key: 'res',
        caption: `Çoklu regresyon artıkları vs tahminler grafiği`,
        svg: charts.residualsPlot(ecd.reg.fitted, ecd.reg.residuals),
        rCode: `plot(model, which = 1)`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.residplot(x=model.fittedvalues, y=model.resid); plt.show()`
      });
      out.push({
        key: 'qq',
        caption: `Artıkların normal Q-Q grafiği`,
        svg: charts.qqPlot(ecd.reg.residuals, { title: 'Artıklar — Normal Q-Q' }),
        rCode: `qqnorm(residuals(model)); qqline(residuals(model))`,
        pyCode: `from scipy import stats\nimport matplotlib.pyplot as plt\nstats.probplot(model.resid, dist="norm", plot=plt); plt.show()`
      });
    } else if (ecd.type === 'bar') {
      out.push({
        key: 'bar',
        caption: `${ecd.colName} kategori frekans dağılımı`,
        svg: charts.barChart(ecd.freq, `${ecd.colName} Frekans Dağılımı`),
        rCode: `barplot(table(veri$${rQ(ecd.colName)}), main = ${pyQ(ecd.colName)})`,
        pyCode: `import seaborn as sns, matplotlib.pyplot as plt\nsns.countplot(data=veri, x=${pyQ(ecd.colName)}); plt.show()`
      });
    } else if (ecd.type === 'crosstab') {
      out.push({
        key: 'ct',
        caption: `${ecd.rowName} × ${ecd.colName} çapraz tablo çubuk grafiği`,
        svg: charts.crosstabBar(ecd.cont, ecd.rowName, ecd.colName),
        rCode: `barplot(table(veri$${rQ(ecd.rowName)}, veri$${rQ(ecd.colName)}), beside = TRUE, legend = TRUE)`,
        pyCode: `import pandas as pd, matplotlib.pyplot as plt\npd.crosstab(veri[${pyQ(ecd.rowName)}], veri[${pyQ(ecd.colName)}]).plot(kind="bar"); plt.show()`
      });
    } else if (ecd.type === 'pca') {
      out.push({
        key: 'scree',
        caption: `PCA özdeğer (scree) grafiği`,
        svg: charts.pcaScree(ecd.pca),
        rCode: `screeplot(pca_fit, type = "lines")`,
        pyCode: `import matplotlib.pyplot as plt\nplt.plot(range(1, len(pca.explained_variance_ratio_)+1), pca.explained_variance_ratio_, "o-"); plt.show()`
      });
      out.push({
        key: 'biplot',
        caption: `PCA biplot (TB1 ve TB2)`,
        svg: charts.pcaBiplot(ecd.pca),
        rCode: `biplot(pca_fit)`,
        pyCode: `import matplotlib.pyplot as plt\nscores = pca.transform(X)\nplt.scatter(scores[:, 0], scores[:, 1]); plt.xlabel("PC1"); plt.ylabel("PC2"); plt.show()`
      });
    } else if (ecd.type === 'dendrogram') {
      out.push({
        key: 'dend',
        caption: `Hiyerarşik kümeleme dendrogramı`,
        svg: charts.dendrogram(ecd.cluster),
        rCode: `plot(hclust(dist(scale(X)), method = "ward.D2"))`,
        pyCode: `from scipy.cluster.hierarchy import dendrogram, linkage\nimport matplotlib.pyplot as plt\ndendrogram(linkage(X, method="ward")); plt.show()`
      });
    }
    return out.map(item => {
      const m = CHART_META_BY_KEY[item.key] || {};
      return Object.assign({
        desc: m.desc || item.caption || '',
        recommendedData: m.recommendedData || 'Tablosal Veri'
      }, item);
    });
  }

  function autoProblemTitle(config, analysis) {
    const v = (config && config.vars) || {};
    const g = config.goal;
    if (g === 'compare_k_indep' || g === 'compare_2_indep') return `${v.group} Gruplarına Göre ${v.y} Karşılaştırması`;
    if (g === 'compare_2_paired') return `${v.col1} ve ${v.col2} Eşleştirilmiş Karşılaştırması`;
    if (g === 'compare_k_paired') return `Tekrarlı Ölçüm Karşılaştırması (${(v.cols || []).join(', ')})`;
    if (g === 'two_way_anova') return `${v.factorA} × ${v.factorB} Etkisinde ${v.y} Analizi`;
    if (g === 'categorical') return v.colVar && !v.colVar.startsWith('(Tek') ? `${v.rowVar} ve ${v.colVar} Bağımsızlık Analizi` : `${v.rowVar} Uyum İyiliği Analizi`;
    if (g === 'correlation') return `${v.x} ile ${v.y} Arasındaki İlişki Analizi`;
    if (g === 'simple_regression') return `${v.y} ~ ${v.x} Basit Doğrusal Regresyon Modeli`;
    if (g === 'multiple_regression') return `${v.y} İçin Çok Değişkenli Regresyon Modeli`;
    if (g === 'one_sample') return `${v.y} Tek Örneklem Analizi`;
    if (g === 'multivariate') return `${(v.cols || []).length} Değişkenli ${analysis.result.name}`;
    return analysis.result.name;
  }

  function buildProblemTables(analysis) {
    const res = analysis.result;
    const descriptiveTables = [];
    if (res.groups && res.groups.length && res.groups[0].mean !== undefined) {
      const hasRank = res.groups[0].meanRank !== undefined;
      descriptiveTables.push({
        title: 'Grup / Koşul Özet İstatistikleri',
        headers: hasRank ? ['Grup / Koşul', 'n', 'Ortalama', 'SS', 'Medyan', 'ÇAG', 'Sıra Ort.'] : ['Grup / Koşul', 'n', 'Ortalama', 'SS', 'Medyan', 'ÇAG'],
        rows: res.groups.map(g => {
          const base = [g.label, String(g.n), dist.fmtTR(g.mean, 2), g.sd !== undefined ? dist.fmtTR(g.sd, 2) : '—', dist.fmtTR(g.median, 2), g.iqr !== undefined ? dist.fmtTR(g.iqr, 2) : '—'];
          if (hasRank) base.push(dist.fmtTR(g.meanRank, 2));
          return { cells: base };
        })
      });
    }

    const assumptionTables = [];
    if (analysis.assumptions.normality && analysis.assumptions.normality.length) {
      assumptionTables.push({
        title: 'Normallik Denetimi (Shapiro–Wilk)',
        headers: ['Grup / Seri', 'n', 'W', 'p-değeri', 'Çarpıklık', 'Aykırı', 'Karar'],
        rows: analysis.assumptions.normality.map(r => ({
          cells: [
            r.group, String(r.n), dist.fmtTR(r.W, 4), dist.fmtP(r.p),
            r.summary ? dist.fmtTR(r.summary.skewness, 2) : '—',
            r.summary ? String(r.summary.outliersTukey.length) : '—',
            r.passed === true ? 'Sağlandı' : r.passed === false ? 'Sağlanmadı' : 'Yetersiz'
          ],
          highlight: r.passed === false
        }))
      });
    }
    if (analysis.assumptions.variance && analysis.assumptions.variance.length) {
      assumptionTables.push({
        title: 'Varyans Homojenliği Denetimi',
        headers: ['Test', 'İstatistik', 'sd', 'p-değeri', 'Karar'],
        rows: analysis.assumptions.variance.map(v => ({
          cells: [v.test, dist.fmtTR(v.F !== undefined ? v.F : v.statistic, 4), v.df1 !== undefined ? `${v.df1}, ${v.df2}` : String(v.df ?? '—'), dist.fmtP(v.p), v.passed === true ? 'Homojen' : v.passed === false ? 'Homojen Değil' : '—'],
          highlight: Boolean(v.isPrimary)
        }))
      });
    }

    const dfTxt = res.df !== null && res.df !== undefined
      ? (typeof res.df === 'number' ? dist.fmtTR(res.df, Number.isInteger(res.df) ? 0 : 2) : String(res.df))
      : '—';

    const mainTable = {
      title: `Ana Test Sonucu (${res.name})`,
      headers: ['Test / Yöntem', res.statisticLabel, 'sd', 'p-değeri', 'Etki Büyüklüğü', 'Karar'],
      rows: [{
        cells: [
          res.name,
          dist.fmtTR(res.statistic, 3),
          dfTxt,
          res.p !== null && res.p !== undefined ? dist.fmtP(res.p) : '—',
          res.effectSize ? `${res.effectSize.name} = ${dist.fmtTR(res.effectSize.value, 3)}` : '—',
          res.reject === true ? 'H₀ Red' : res.reject === false ? 'H₀ Reddedilemedi' : 'Keşifsel'
        ],
        highlight: true
      }]
    };

    const detailTables = [];
    if (res.table) {
      detailTables.push({
        title: 'Varyans Analizi (ANOVA) Tablosu',
        headers: ['Kaynak', 'Kareler Toplamı', 'sd', 'Kareler Ort.', 'F', 'p-değeri'],
        rows: res.table.map(r => ({
          cells: [r.source, dist.fmtTR(r.ss, 2), String(r.df), r.ms !== null ? dist.fmtTR(r.ms, 2) : '—', r.F !== null ? dist.fmtTR(r.F, 3) : '—', r.p !== null ? dist.fmtP(r.p) : '—']
        }))
      });
    }
    if (res.coefficients) {
      const isLog = res.id === 'logistic-regression';
      detailTables.push({
        title: `Model Katsayıları${res.equation ? ` (${res.equation})` : ''}`,
        headers: isLog ? ['Terim', 'Tahmin', 'SH', 'Wald Z', 'p-değeri', 'Odds Oranı'] : ['Terim', 'Tahmin (b)', 'SH', 't', 'p-değeri', 'VIF'],
        rows: res.coefficients.map(c => ({
          cells: isLog
            ? [c.term, dist.fmtTR(c.estimate, 4), dist.fmtTR(c.se, 4), dist.fmtTR(c.z, 3), dist.fmtP(c.p), dist.fmtTR(c.oddsRatio, 3)]
            : [c.term, dist.fmtTR(c.estimate, 4), dist.fmtTR(c.se, 4), dist.fmtTR(c.t, 3), dist.fmtP(c.p), c.vif ? dist.fmtTR(c.vif, 2) : '—'],
          highlight: c.p < res.alpha
        }))
      });
    }
    if (res.observed && res.expected) {
      detailTables.push({
        title: 'Çapraz Tablo (Gözlenen / Beklenen)',
        headers: ['Kategori', ...res.colLabels, 'Toplam'],
        rows: res.rowLabels.map((rl, i) => ({
          cells: [rl, ...res.colLabels.map((_, j) => `${res.observed[i][j]} (${dist.fmtTR(res.expected[i][j], 1)})`), String(res.rowSums[i])]
        }))
      });
    }
    if (res.id === 'pca') {
      detailTables.push({
        title: 'Temel Bileşenler Özdeğer Tablosu',
        headers: ['Bileşen', 'Özdeğer (λ)', 'Varyans %', 'Birikimli %'],
        rows: res.components.map(c => ({ cells: [c.name, dist.fmtTR(c.eigenvalue, 3), `%${dist.fmtTR(c.variancePct, 1)}`, `%${dist.fmtTR(c.cumulativePct, 1)}`], highlight: c.eigenvalue > 1 }))
      });
    }
    if (res.univariate) {
      detailTables.push({
        title: 'Değişken Bazında Tek Yönlü ANOVA Özeti',
        headers: ['Değişken', 'F', 'sd', 'p-değeri', 'η²'],
        rows: res.univariate.map(u => ({ cells: [u.variable, dist.fmtTR(u.F, 3), String(u.df), dist.fmtP(u.p), dist.fmtTR(u.eta2, 3)], highlight: u.reject }))
      });
    }
    if (res.profiles) {
      detailTables.push({
        title: 'K-Means Küme Profilleri',
        headers: ['Küme', 'n', ...res.varNames],
        rows: res.profiles.map(p => ({ cells: [p.cluster, String(p.n), ...p.means.map(m => dist.fmtTR(m.mean, 2))] }))
      });
    }

    let postHocTable = null;
    if (analysis.postHoc && analysis.postHoc.pairs) {
      const ph = analysis.postHoc;
      const hasCI = ph.pairs[0]?.ciLow !== null && ph.pairs[0]?.ciLow !== undefined;
      postHocTable = {
        title: `Post-Hoc Çoklu Karşılaştırma (${ph.name})`,
        headers: hasCI ? ['Karşılaştırma', 'Fark', ph.pairs[0].statisticLabel, '%95 GA', 'Düz. p', 'Karar'] : ['Karşılaştırma', 'Fark', ph.pairs[0].statisticLabel, 'Düz. p', 'Karar'],
        rows: ph.pairs.map(p => ({
          cells: hasCI
            ? [`${p.group2} − ${p.group1}`, dist.fmtTR(p.diff, 2), dist.fmtTR(p.statistic, 3), `[${dist.fmtTR(p.ciLow, 2)}, ${dist.fmtTR(p.ciHigh, 2)}]`, dist.fmtP(p.pAdj), p.significant ? 'Anlamlı' : 'Fark Yok']
            : [`${p.group2} − ${p.group1}`, dist.fmtTR(p.diff, 2), dist.fmtTR(p.statistic, 3), dist.fmtP(p.pAdj), p.significant ? 'Anlamlı' : 'Fark Yok'],
          highlight: p.significant
        }))
      };
    }

    return { descriptiveTables, assumptionTables, mainTable, detailTables, postHocTable, dfTxt };
  }

  /* --------------------------------------------------------------------------
   * 5 Bölümlü Birleşik Rapor Veri Modeli
   * ------------------------------------------------------------------------ */
  function buildUnifiedReportModel(bundle, meta) {
    meta = meta || {};
    const datasetName = bundle.datasetName || 'Yüklenen Veri Seti';
    const rows = bundle.rows || [];
    const profiles = bundle.profiles || [];
    const rawProblems = bundle.problems || [];
    const customCharts = bundle.customCharts || [];

    const author = (meta.author || '').trim() || 'Araştırmacı / Öğrenci';
    const institution = (meta.institution || '').trim() || 'Hacettepe Üniversitesi · İstatistik Bölümü';
    const date = (meta.date || '').trim() || todayTR();
    const notes = (meta.notes || '').trim();
    const title = (meta.title || '').trim() || `${datasetName} — Kapsamlı İstatistiksel Analiz Raporu`;

    // 2. Veri İnceleme Tabloları (tüm veri seti için genel özet)
    const dictTable = {
      title: 'Tablo 2.1. Değişken Sözlüğü ve Ölçme Düzeyleri',
      headers: ['Değişken Adı', 'Ölçme Düzeyi', 'Geçerli n', 'Eksik', 'Tekil Değer'],
      rows: profiles.map(p => ({
        cells: [p.name, p.scaleLabel || p.type, String(p.n), String(p.missing || 0), String(p.nUnique)]
      }))
    };

    const numProfiles = profiles.filter(p => p.isNumeric && !p.isIdLike);
    const numSummaryTable = numProfiles.length ? {
      title: 'Tablo 2.2. Sayısal Değişkenlerin Genel Tanımlayıcı İstatistikleri',
      headers: ['Değişken', 'n', 'Ort.', 'SS', 'Medyan', 'ÇAG', 'Min', 'Maks', 'Çarpıklık', 'Aykırı'],
      rows: numProfiles.map(p => {
        const s = p.summary || desc.summary(rows.map(r => r[p.name]));
        return {
          cells: [
            p.name, String(s.n), dist.fmtTR(s.mean, 2), dist.fmtTR(s.sd, 2),
            dist.fmtTR(s.median, 2), dist.fmtTR(s.iqr, 2), dist.fmtTR(s.min, 2), dist.fmtTR(s.max, 2),
            dist.fmtTR(s.skewness, 2), String(s.outliersTukey ? s.outliersTukey.length : 0)
          ]
        };
      })
    } : null;

    const catProfiles = profiles.filter(p => !p.isNumeric && !p.isIdLike);
    const catSummaryTable = catProfiles.length ? {
      title: 'Tablo 2.3. Kategorik Değişkenlerin Dağılım Özeti',
      headers: ['Değişken', 'Geçerli n', 'Kategori Sayısı', 'En Sık Kategori (Mod)', 'Oran'],
      rows: catProfiles.map(p => {
        const f = desc.frequencyTable(rows.map(r => r[p.name]));
        const top = f.rows[0] || { value: '—', count: 0, pct: 0 };
        return { cells: [p.name, String(f.total), String(f.nLevels), `${top.value} (${top.count})`, `%${dist.fmtTR(top.pct, 1)}`] };
      })
    } : null;

    // Sıralı benzersiz Şekil numaralandırması (1..M)
    let figCounter = 0;
    const allFigures = [];

    const edaCharts = customCharts
      .filter(c => !c.target || c.target === 'eda')
      .map(c => {
        figCounter++;
        const fig = {
          figId: `eda_${c.id}`,
          figNumber: figCounter,
          title: c.title,
          caption: c.caption || c.title,
          svg: c.svg,
          rCode: c.rCode || '',
          pyCode: c.pyCode || '',
          section: '2. Veri İnceleme'
        };
        allFigures.push(fig);
        return fig;
      });

    // Problemleri zenginleştir
    const problems = rawProblems.map((prob, idx) => {
      const pNum = idx + 1;
      const an = prob.analysis;
      const res = an.result;
      const exp = prob.explained;
      const built = buildProblemTables(an);
      const pTitle = (prob.title || '').trim() || autoProblemTitle(prob.config, an);
      const collected = collectCharts(an);
      const autoList = (prob.autoCharts || collected.map(c => ({ figKey: c.key, enabled: true, caption: c.caption, svg: c.svg, rCode: c.rCode || '', pyCode: c.pyCode || '' })))
        .filter(c => c.enabled !== false);
      const linkedCustom = customCharts.filter(c => c.target === prob.id);

      const figures = [];
      autoList.forEach(ac => {
        figCounter++;
        const matchCollected = collected.find(c => c.key === ac.figKey);
        const fig = {
          figId: `${prob.id}_${ac.figKey}`,
          figNumber: figCounter,
          title: ac.caption,
          caption: ac.caption,
          svg: ac.svg,
          rCode: ac.rCode || (matchCollected ? matchCollected.rCode : '') || '',
          pyCode: ac.pyCode || (matchCollected ? matchCollected.pyCode : '') || '',
          section: `4.${pNum} ${pTitle}`
        };
        figures.push(fig);
        allFigures.push(fig);
      });
      linkedCustom.forEach(cc => {
        figCounter++;
        const fig = {
          figId: `${prob.id}_${cc.id}`,
          figNumber: figCounter,
          title: cc.title,
          caption: cc.caption || cc.title,
          svg: cc.svg,
          rCode: cc.rCode || '',
          pyCode: cc.pyCode || '',
          section: `4.${pNum} ${pTitle}`
        };
        figures.push(fig);
        allFigures.push(fig);
      });

      const normFail = an.assumptions.normality?.some(r => r.passed === false);
      const varFail = an.assumptions.variance?.some(v => v.isPrimary && v.passed === false);
      const contFail = an.assumptions.contingency && !an.assumptions.contingency.passed;
      const assumpSummary = contFail
        ? 'Beklenen frekans < 5'
        : normFail
          ? 'Normal değil'
          : varFail
            ? 'Varyans heterojen'
            : (an.assumptions.normality?.length || an.assumptions.contingency ? 'Varsayımlar sağlandı' : 'Çok değişkenli / ön koşul yok');

      return {
        id: prob.id,
        number: pNum,
        title: pTitle,
        question: (prob.question || '').trim() || `${pTitle} kapsamında istatistiksel olarak anlamlı bir fark veya ilişki var mıdır?`,
        alpha: res.alpha ?? prob.config.alpha ?? 0.05,
        hypotheses: res.hypotheses,
        methodName: res.name,
        postHocName: an.postHoc ? an.postHoc.name : null,
        assumpSummary,
        contingencyNote: an.assumptions.contingency ? an.assumptions.contingency.note : null,
        reasonParagraph: an.reasonChain.map(stripMd).join(' '),
        verdictBadge: exp.verdictBadge,
        reject: res.reject,
        statisticLabel: res.statisticLabel,
        statisticVal: dist.fmtTR(res.statistic, 3),
        dfTxt: built.dfTxt,
        pTxt: res.p !== null && res.p !== undefined ? dist.fmtP(res.p) : '—',
        effectTxt: res.effectSize ? `${res.effectSize.name} = ${dist.fmtTR(res.effectSize.value, 3)}` : '—',
        academicSentence: exp.academicSentence,
        descriptiveTables: built.descriptiveTables,
        assumptionTables: built.assumptionTables,
        mainTable: built.mainTable,
        detailTables: built.detailTables,
        postHocTable: built.postHocTable,
        figures,
        rCode: prob.rCode || '',
        pyCode: prob.pyCode || ''
      };
    });

    // Tablo 3.1 — İncelenecek Problemler Matrisi
    const planTable = {
      title: 'Tablo 3.1. İncelenecek Problemler, Varsayım Durumu ve Seçilen Yöntemler',
      headers: ['No', 'İncelenen Problem', 'Varsayım Durumu', 'Seçilen Yöntem', 'α'],
      rows: problems.map(p => ({
        cells: [`P${p.number}`, p.title, p.assumpSummary, p.postHocName ? `${p.methodName} + ${p.postHocName}` : p.methodName, dist.fmtTR(p.alpha, 2)]
      }))
    };

    // Tablo 5.1 — Toplu Sonuç Özet Tablosu
    const summaryResultsTable = {
      title: 'Tablo 5.1. Tüm Problemlerin Toplu İstatistiksel Sonuç Özeti',
      headers: ['No', 'Problem', 'Yöntem', 'İstatistik', 'sd', 'p-değeri', 'Etki Büyüklüğü', 'Karar'],
      rows: problems.map(p => ({
        cells: [
          `P${p.number}`, p.title, p.methodName,
          `${p.statisticLabel} = ${p.statisticVal}`, p.dfTxt, p.pTxt, p.effectTxt,
          p.reject === true ? 'H₀ Red' : p.reject === false ? 'H₀ Reddedilemedi' : 'Keşifsel'
        ],
        highlight: p.reject === true
      }))
    };

    const introText = (meta.intro || '').trim() ||
      `Bu rapor, ${datasetName} veri seti (N = ${rows.length} gözlem, ${profiles.length} değişken) üzerinde belirlenen ${problems.length} araştırma problemini ve ${allFigures.length} istatistiksel grafiği bütüncül olarak incelemek amacıyla Kamgouz ile hazırlanmıştır. Her problem için önce veri özellikleri ve istatistiksel varsayımlar (normallik, varyans homojenliği, beklenen frekanslar) denetlenmiş, ardından uygun parametrik veya parametrik olmayan yöntem uygulanmıştır.`;

    return {
      isUnified: true,
      palette: getPal(),
      meta: { title, author, institution, date, notes, intro: introText },
      datasetName,
      rowCount: rows.length,
      colCount: profiles.length,
      problemCount: problems.length,
      figureCount: allFigures.length,
      dictTable,
      numSummaryTable,
      catSummaryTable,
      customTables: Array.isArray(bundle.customTables) ? bundle.customTables : [],
      dataPrepOps: Array.isArray(bundle.dataPrepOps) ? bundle.dataPrepOps : [],
      edaCharts,
      planTable,
      problems,
      summaryResultsTable,
      allFigures
    };
  }

  /* Geriye dönük uyumluluk: Tekil analiz çağrısını 5 bölümlü modele sarar */
  function buildReportModel(analysis, explained, config, meta) {
    return buildUnifiedReportModel({
      datasetName: config.datasetName || 'Yüklenen Veri',
      headers: config.profiles.map(p => p.name),
      rows: config.rows,
      profiles: config.profiles,
      problems: [{
        id: 'prob_1',
        title: autoProblemTitle(config, analysis),
        config,
        analysis,
        explained,
        rCode: ''
      }],
      customCharts: []
    }, meta);
  }

  /* --------------------------------------------------------------------------
   * HTML Renderers
   * ------------------------------------------------------------------------ */
  function renderHtmlTable(tbl) {
    if (!tbl) return '';
    return `<div class="rpt-table-block">
      <div class="rpt-table-title">${esc(tbl.title)}</div>
      <table class="rpt-table">
        <thead><tr>${tbl.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${tbl.rows.map(r => `<tr class="${r.highlight ? 'rpt-hi' : ''}">${r.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  function renderApaTableInline(tbl) {
    if (!tbl) return '';
    const head = (tbl.headers || []).map((h, i) => `<th class="${i === 0 ? 'apa-left' : 'apa-num'}">${esc(h)}</th>`).join('');
    const body = (tbl.rows || []).map(r => {
      const cls = [
        r.isCategoryHeader ? 'apa-cat-head' : '',
        r.isSubRow ? 'apa-subrow' : '',
        r.highlight ? 'apa-sig' : ''
      ].filter(Boolean).join(' ');
      return `<tr class="${cls}">${(r.cells || []).map((c, i) => `<td class="${i === 0 ? 'apa-left' : 'apa-num'}">${esc(c)}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="apa-table-block">
      <div class="apa-table-title">${esc(tbl.title)}</div>
      <table class="apa-table rpt-table">
        <thead><tr>${head}</tr></thead>
        <tbody>${body}</tbody>
      </table>
      ${tbl.footnote ? `<div class="apa-table-note"><em>Not.</em> ${esc(tbl.footnote)}</div>` : ''}
    </div>`;
  }

  function renderFigGrid(figs, imgMap) {
    if (!figs || !figs.length) return '';
    return `<div class="rpt-fig-grid ${figs.length === 1 ? 'rpt-fig-single' : ''}">` +
      figs.map(f => {
        const body = (imgMap && imgMap[f.figId])
          ? `<img src="${imgMap[f.figId].dataUrl}" alt="${esc(f.caption)}" style="max-width:100%;height:auto;"/>`
          : f.svg;
        return `<figure class="rpt-fig">${body}<figcaption><strong>Şekil ${f.figNumber}.</strong> ${esc(f.caption)}</figcaption></figure>`;
      }).join('') +
      `</div>`;
  }

  function renderReportPreviewHTML(uModel, opts) {
    opts = opts || {};
    const imgMap = opts.imgMap || null;
    const toc = opts.includeToc ? `
      <nav class="rpt-toc">
        <strong>İçindekiler:</strong>
        <a href="#sec-1">1. Giriş</a> ·
        <a href="#sec-2">2. Veri İnceleme</a> ·
        <a href="#sec-3">3. Veri Analizi ve İncelenecek Problemler</a> ·
        <a href="#sec-4">4. Problemlerin İncelenmesi</a> ·
        <a href="#sec-5">5. Sonuçlar</a>
      </nav>` : '';

    const problemsHtml = uModel.problems.map(p => `
      <div class="rpt-problem" id="prob-${p.number}">
        <h3>4.${p.number}. Problem ${p.number}: ${esc(p.title)}</h3>
        <p class="rpt-justify"><strong>Araştırma Sorusu:</strong> ${esc(p.question)}</p>
        <div class="rpt-hyp">
          <strong>H₀:</strong> ${esc(p.hypotheses.h0)}<br/>
          <strong>H₁:</strong> ${esc(p.hypotheses.h1)}
        </div>
        ${p.assumptionTables.map(renderHtmlTable).join('')}
        ${p.contingencyNote ? `<p class="rpt-justify">${esc(p.contingencyNote)}</p>` : ''}
        <p class="rpt-justify"><strong>Varsayım ve Yöntem Seçimi:</strong> ${esc(p.reasonParagraph)}</p>
        ${p.figures.length ? `<div class="rpt-subhead">Grafiksel İnceleme</div>${renderFigGrid(p.figures, imgMap)}` : ''}
        ${p.descriptiveTables.map(renderHtmlTable).join('')}
        ${renderHtmlTable(p.mainTable)}
        ${p.detailTables.map(renderHtmlTable).join('')}
        ${p.postHocTable ? renderHtmlTable(p.postHocTable) : ''}
        <div class="rpt-finding">
          <span class="rpt-badge">${esc(p.verdictBadge)}</span>
          <p class="rpt-justify" style="margin:0;">${esc(p.academicSentence)}</p>
        </div>
      </div>`).join('');

    const sigCount = uModel.problems.filter(p => p.reject === true).length;
    const nsCount = uModel.problems.filter(p => p.reject === false).length;

    return `<article class="a4-paper" style="${palCssVars(uModel.palette)}">
      <header class="rpt-head">
        <div class="rpt-inst">${esc(uModel.meta.institution)}</div>
        <h1>${esc(uModel.meta.title)}</h1>
        <div class="rpt-meta">
          <span><strong>Hazırlayan:</strong> ${esc(uModel.meta.author)}</span>
          <span><strong>Tarih:</strong> ${esc(uModel.meta.date)}</span>
          <span><strong>Veri:</strong> ${esc(uModel.datasetName)} (N = ${uModel.rowCount})</span>
          <span><strong>Kapsam:</strong> ${uModel.problemCount} Test · ${uModel.figureCount} Grafik</span>
        </div>
      </header>
      ${toc}

      <section class="rpt-sec" id="sec-1">
        <h2>1. Giriş</h2>
        <p class="rpt-justify">${esc(uModel.meta.intro)}</p>
      </section>

      <section class="rpt-sec" id="sec-2">
        <h2>2. Veri İnceleme</h2>
        <p class="rpt-justify">İncelenen <strong>${esc(uModel.datasetName)}</strong> veri setinde toplam <strong>${uModel.rowCount}</strong> gözlem ve <strong>${uModel.colCount}</strong> değişken yer almaktadır. Değişkenlerin ölçme düzeyleri, eksik değer durumları ve genel dağılım istatistikleri aşağıda sunulmuştur.</p>
        ${(uModel.dataPrepOps && uModel.dataPrepOps.length) ? `<p class="rpt-justify"><strong>Veri Ön-İşleme Adımları:</strong> ${uModel.dataPrepOps.map(op => esc(op.summaryTR || op)).join(' · ')}</p>` : ''}
        ${renderHtmlTable(uModel.dictTable)}
        ${uModel.numSummaryTable ? renderHtmlTable(uModel.numSummaryTable) : ''}
        ${uModel.catSummaryTable ? renderHtmlTable(uModel.catSummaryTable) : ''}
        ${(uModel.customTables || []).map(ct => renderApaTableInline(ct)).join('')}
        ${uModel.edaCharts.length ? `<div class="rpt-subhead">Veri İnceleme Grafikleri</div>${renderFigGrid(uModel.edaCharts, imgMap)}` : ''}
      </section>

      <section class="rpt-sec" id="sec-3">
        <h2>3. Veri Analizi ve İncelenecek Problemler</h2>
        <p class="rpt-justify">Çalışmada her bir araştırma problemi için değişkenlerin ölçme düzeyi ve dağılım varsayımları değerlendirilmiştir. Sayısal karşılaştırmalarda normallik <strong>Shapiro–Wilk</strong> testiyle, varyans homojenliği ise normallik sağlanıyorsa <strong>Bartlett</strong> ve <strong>F</strong> testleriyle, sağlanmıyorsa normallikten etkilenmeyen <strong>Medyan Merkezli Levene (Brown–Forsythe)</strong> testiyle sınanmıştır. Çapraz tablolarda beklenen frekans kuralı kontrol edilmiştir. Belirlenen ${uModel.problemCount} problem Tablo 3.1'de özetlenmiştir.</p>
        ${renderHtmlTable(uModel.planTable)}
      </section>

      <section class="rpt-sec" id="sec-4">
        <h2>4. Problemlerin İncelenmesi (Grafikler ve İstatistiksel Testler)</h2>
        ${problemsHtml}
      </section>

      <section class="rpt-sec" id="sec-5">
        <h2>5. Sonuçlar</h2>
        <p class="rpt-justify">Toplam <strong>${uModel.problemCount}</strong> analiz sonucunda <strong>${sigCount}</strong> problemde istatistiksel olarak anlamlı bulgu elde edilmiş (H₀ reddedilmiştir), <strong>${nsCount}</strong> problemde ise sıfır hipotezi reddedilememiştir. Tüm problemlerin toplu özeti Tablo 5.1'de verilmiştir.</p>
        ${renderHtmlTable(uModel.summaryResultsTable)}
        <div class="rpt-conclusion">
          <div class="rpt-badge">GENEL DEĞERLENDİRME</div>
          <ul class="rpt-sum-list">
            ${uModel.problems.map(p => `<li><strong>Problem ${p.number} (${esc(p.title)}):</strong> ${esc(p.academicSentence)}</li>`).join('')}
          </ul>
          ${uModel.meta.notes ? `<p class="rpt-justify" style="margin:10px 0 0 0;"><strong>Araştırmacı Ek Notu:</strong> ${esc(uModel.meta.notes)}</p>` : ''}
        </div>
      </section>

      <footer class="rpt-foot">Kamgouz ile otomatik oluşturulmuştur.</footer>
    </article>`;
  }

  function buildStandaloneReportCSS(pal) {
    const p = pal || getPal();
    return `
    body{font-family:Georgia,"Times New Roman",serif;background:${p.softBg};margin:0;padding:24px;color:${p.dark};line-height:1.55;}
    .a4-paper{max-width:860px;margin:0 auto;background:#fff;padding:48px 54px;border:1px solid ${p.border};border-radius:4px;}
    .rpt-head{border-bottom:3px solid ${p.primary};padding-bottom:16px;margin-bottom:20px;}
    .rpt-inst{font-family:-apple-system,Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:.05em;color:${p.accent};text-transform:uppercase;}
    .rpt-head h1{margin:6px 0 10px 0;font-size:24px;line-height:1.25;color:${p.primary};}
    .rpt-meta{display:flex;flex-wrap:wrap;gap:14px;font-family:-apple-system,Arial,sans-serif;font-size:12px;color:#475569;}
    .rpt-toc{background:${p.softBg};border:1px solid ${p.border};border-radius:4px;padding:10px 14px;margin-bottom:22px;font-family:-apple-system,Arial,sans-serif;font-size:12px;}
    .rpt-toc a{color:${p.primary};text-decoration:none;font-weight:700;}
    .rpt-sec{margin-bottom:26px;}
    .rpt-sec h2{font-family:-apple-system,Arial,sans-serif;font-size:16px;color:${p.primary};border-bottom:2px solid ${p.border};padding-bottom:4px;margin:0 0 12px 0;}
    .rpt-problem{border:1px solid ${p.border};border-left:4px solid ${p.secondary};border-radius:4px;padding:14px 16px;margin-bottom:18px;page-break-inside:avoid;}
    .rpt-problem h3{font-family:-apple-system,Arial,sans-serif;font-size:14.5px;color:${p.dark};margin:0 0 8px 0;}
    .rpt-subhead{font-family:-apple-system,Arial,sans-serif;font-size:12.5px;font-weight:700;color:${p.primary};margin:12px 0 6px 0;}
    .rpt-justify{text-align:justify;font-size:13px;}
    .rpt-hyp{background:${p.softBg};border-left:3.5px solid ${p.accent};padding:8px 12px;border-radius:2px;font-size:12.8px;margin:8px 0;}
    .rpt-table-block{margin:11px 0;}
    .rpt-table-title{font-family:-apple-system,Arial,sans-serif;font-size:12px;font-weight:700;margin-bottom:4px;color:${p.dark};}
    .rpt-table{width:100%;border-collapse:collapse;font-family:-apple-system,Arial,sans-serif;font-size:11.5px;border-top:1.5px solid ${p.dark};border-bottom:1.5px solid ${p.dark};}
    .rpt-table th,.rpt-table td{border:none;border-bottom:1px solid ${p.border};padding:6px 8px;text-align:left;font-variant-numeric:tabular-nums;}
    .rpt-table th{background:${p.softBg};border-bottom:1.5px solid ${p.dark};font-weight:700;color:${p.dark};}
    .rpt-table tbody tr:hover td{background:${p.softBg};}
    .rpt-table tr.rpt-hi td{background:${p.hiBg};color:${p.hiText};font-weight:600;}
    .apa-table-block{margin:14px 0;}
    .apa-table-title{font-family:-apple-system,Arial,sans-serif;font-size:12px;font-weight:700;color:${p.dark};margin-bottom:5px;}
    table.apa-table{width:100%;border-collapse:collapse;border-top:2px solid ${p.dark};border-bottom:2px solid ${p.dark};font-family:-apple-system,Arial,sans-serif;font-size:11.5px;}
    table.apa-table th,table.apa-table td{border:none;padding:5px 8px;background:transparent;color:${p.dark};}
    table.apa-table thead th{border-bottom:1px solid ${p.dark};background:transparent;color:${p.dark};font-weight:700;}
    table.apa-table .apa-left{text-align:left;}
    table.apa-table .apa-num{text-align:right;white-space:nowrap;}
    table.apa-table tr.apa-cat-head td{font-weight:700;padding-top:8px;}
    table.apa-table tr.apa-subrow td.apa-left{padding-left:20px;color:#334155;}
    table.apa-table tr.apa-sig td:last-child{font-weight:700;color:${p.primary};}
    .apa-table-note{font-family:-apple-system,Arial,sans-serif;font-size:10.5px;color:#475569;margin-top:4px;line-height:1.4;}
    .rpt-fig-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:8px 0;}
    .rpt-fig-grid.rpt-fig-single{grid-template-columns:1fr;max-width:560px;margin:8px auto;}
    .rpt-fig{margin:0;border:1px solid ${p.border};padding:8px;border-radius:4px;background:#fff;page-break-inside:avoid;}
    .rpt-fig svg,.rpt-fig img{width:100%;height:auto;display:block;}
    .rpt-fig figcaption{font-family:-apple-system,Arial,sans-serif;font-size:10.5px;color:#475569;margin-top:5px;text-align:center;}
    .rpt-finding{background:${p.softBg};border:1px solid ${p.border};border-left:4px solid ${p.secondary};border-radius:2px;padding:10px 12px;margin-top:10px;}
    .rpt-conclusion{background:${p.hiBg};border:1px solid ${p.border};border-left:4px solid ${p.primary};padding:14px 16px;border-radius:2px;}
    .rpt-badge{font-family:-apple-system,Arial,sans-serif;display:inline-block;background:${p.primary};color:#fff;font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:2px;margin-bottom:6px;}
    .rpt-sum-list{margin:4px 0 0 0;padding-left:18px;font-size:12.8px;}
    .rpt-sum-list li{margin-bottom:6px;}
    .rpt-foot{margin-top:26px;border-top:1px solid ${p.border};padding-top:10px;font-family:-apple-system,Arial,sans-serif;font-size:10.5px;color:#64748b;text-align:center;}
    @page{size:A4 portrait;margin:14mm 12mm;}
    @media print{
      html,body{background:#fff !important;padding:0 !important;margin:0 !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
      .rpt-toc{display:none !important;}
      .a4-paper{border:none !important;box-shadow:none !important;padding:0 !important;margin:0 !important;max-width:100% !important;width:100% !important;}
      .rpt-sec h2,.rpt-subhead,.rpt-table-title,.apa-table-title{break-after:avoid;page-break-after:avoid;}
      .rpt-fig,.rpt-table-block,.apa-table-block,.rpt-hyp,.rpt-finding,.rpt-conclusion{break-inside:avoid;page-break-inside:avoid;}
      .rpt-problem{break-inside:auto;page-break-inside:auto;}
    }
  `;
  }

  function buildStandaloneReportHTML(uModel, opts) {
    opts = opts || {};
    const pal = uModel.palette || getPal();
    let bodyHtml = renderReportPreviewHTML(uModel, { includeToc: !opts.forPrint });
    const resolver = globalThis.IAYB && globalThis.IAYB.d3GalleryRenderers && globalThis.IAYB.d3GalleryRenderers.resolveSvgVariables;
    if (typeof resolver === 'function' && bodyHtml.includes('var(--')) {
      bodyHtml = bodyHtml.replace(/<svg\b[\s\S]*?<\/svg>/g, svgChunk =>
        svgChunk.includes('var(--') ? resolver(svgChunk, true) : svgChunk
      );
    }
    return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"/><title>${esc(uModel.meta.title)}</title><style>${buildStandaloneReportCSS(pal)}</style></head>
<body>${bodyHtml}</body>
</html>`;
  }

  async function buildWordDocBlob(uModel) {
    const pal = uModel.palette || getPal();
    const imgMap = {};
    for (const f of uModel.allFigures) {
      const png = await pptx.svgToPngDataUrl(f.svg, 980, 580);
      if (png) imgMap[f.figId] = png;
    }
    const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"/><title>${esc(uModel.meta.title)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:${pal.dark};line-height:1.4;}
  h1{font-size:18pt;color:${pal.primary};margin:0 0 6pt 0;}
  h2{font-size:13.5pt;color:${pal.primary};border-bottom:1.5pt solid ${pal.border};padding-bottom:2pt;margin:14pt 0 6pt 0;}
  h3{font-size:11.5pt;color:${pal.dark};margin:10pt 0 4pt 0;}
  .rpt-inst{font-size:9pt;font-weight:bold;color:${pal.accent};text-transform:uppercase;}
  .rpt-meta{font-size:9.5pt;color:#475569;margin-bottom:8pt;}
  .rpt-problem{border-left:3pt solid ${pal.secondary};padding-left:8pt;margin-bottom:12pt;}
  .rpt-hyp{background:${pal.softBg};border-left:3pt solid ${pal.accent};padding:5pt 8pt;margin:5pt 0;}
  table.rpt-table{width:100%;border-collapse:collapse;font-size:9pt;margin:5pt 0;}
  table.rpt-table th, table.rpt-table td{border:0.75pt solid ${pal.border};padding:3.5pt 5pt;}
  table.rpt-table th{background:${pal.primary};color:#fff;font-weight:bold;}
  table.apa-table{border-top:1.5pt solid ${pal.dark};border-bottom:1.5pt solid ${pal.dark};border-left:none;border-right:none;}
  table.apa-table th, table.apa-table td{border:none;background:transparent;color:${pal.dark};}
  table.apa-table thead th{border-bottom:0.75pt solid ${pal.dark};font-weight:bold;color:${pal.dark};background:transparent;}
  table.apa-table .apa-num{text-align:right;}
  table.apa-table tr.apa-cat-head td{font-weight:bold;}
  table.apa-table tr.apa-subrow td.apa-left{padding-left:14pt;}
  .apa-table-note{font-size:8.5pt;color:#475569;margin-top:3pt;}
  tr.rpt-hi td{background:${pal.hiBg};color:${pal.hiText};font-weight:bold;}
  .rpt-finding,.rpt-conclusion{background:${pal.softBg};border-left:4pt solid ${pal.primary};padding:6pt 9pt;margin:6pt 0;}
  .rpt-badge{font-weight:bold;color:${pal.primary};font-size:9pt;}
  figure{margin:6pt 0;text-align:center;}
  figcaption{font-size:8.5pt;color:#475569;}
  .rpt-foot{font-size:8pt;color:#64748b;text-align:center;margin-top:14pt;border-top:0.5pt solid ${pal.border};padding-top:5pt;}
</style></head>
<body>${renderReportPreviewHTML(uModel, { imgMap, includeToc: false })}</body></html>`;
    return new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  }

  function buildCombinedRScript(uModel) {
    const parts = [
      '# ===================================================================',
      `# Kamgouz — Birleşik R Betiği: ${uModel.meta.title}`,
      `# Veri: ${uModel.datasetName} (N = ${uModel.rowCount}) | ${uModel.problemCount} Problem | ${uModel.figureCount} Grafik`,
      '# ===================================================================',
      '# veri <- read.csv("veri.csv")',
      'summary(veri)',
      ''
    ];
    if ((uModel.customTables || []).length) {
      parts.push('# --- Özel APA Tablo 1 ---');
      uModel.customTables.forEach(ct => { if (ct.rCode) parts.push(ct.rCode); });
      parts.push('');
    }
    if (uModel.edaCharts.length) {
      parts.push('# --- Veri İnceleme Grafikleri ---');
      uModel.edaCharts.forEach(f => { if (f.rCode) parts.push(`# Şekil ${f.figNumber}: ${f.title}\n${f.rCode}`); });
      parts.push('');
    }
    uModel.problems.forEach(p => {
      parts.push(`# --- Problem ${p.number}: ${p.title} ---`);
      parts.push(p.rCode || `# ${p.methodName}`);
      p.figures.filter(f => f.rCode).forEach(f => parts.push(`# Şekil ${f.figNumber}: ${f.title}\n${f.rCode}`));
      parts.push('');
    });
    return parts.join('\n');
  }

  function buildCombinedPythonScript(uModel) {
    const parts = [
      '# ===================================================================',
      `# Kamgouz — Birleşik Python Betiği: ${uModel.meta.title}`,
      `# Veri: ${uModel.datasetName} (N = ${uModel.rowCount}) | ${uModel.problemCount} Problem | ${uModel.figureCount} Grafik`,
      '# ===================================================================',
      'import numpy as np',
      'import pandas as pd',
      '# veri = pd.read_csv("veri.csv")',
      'print(veri.describe(include="all"))',
      ''
    ];
    if ((uModel.customTables || []).length) {
      parts.push('# --- Özel APA Tablo 1 ---');
      uModel.customTables.forEach(ct => { if (ct.pyCode) parts.push(ct.pyCode); });
      parts.push('');
    }
    if (uModel.edaCharts.length) {
      parts.push('# --- Veri İnceleme Grafikleri ---');
      uModel.edaCharts.forEach(f => { if (f.pyCode) parts.push(`# Şekil ${f.figNumber}: ${f.title}\n${f.pyCode}`); });
      parts.push('');
    }
    uModel.problems.forEach(p => {
      parts.push(`# --- Problem ${p.number}: ${p.title} ---`);
      parts.push(p.pyCode || `# ${p.methodName}`);
      p.figures.filter(f => f.pyCode).forEach(f => parts.push(`# Şekil ${f.figNumber}: ${f.title}\n${f.pyCode}`));
      parts.push('');
    });
    return parts.join('\n');
  }

  function buildQuartoReportQMD(uModel) {
    const pSecs = uModel.problems.map(p => `### 4.${p.number}. Problem ${p.number}: ${p.title}

- **Araştırma Sorusu:** ${p.question}
- **$H_0$:** ${p.hypotheses.h0}
- **$H_1$:** ${p.hypotheses.h1}
- **Yöntem:** ${p.methodName} ($\\alpha = ${dist.fmtTR(p.alpha, 2)}$)

${p.reasonParagraph}

**Bulgu:** ${p.verdictBadge} — ${p.academicSentence}

\`\`\`{r}
${p.rCode || '# Analiz kodu'}
\`\`\`
`).join('\n');

    return `---
title: "${uModel.meta.title.replace(/"/g, '\\"')}"
author: "${uModel.meta.author.replace(/"/g, '\\"')}"
date: today
lang: tr
format:
  html:
    toc: true
    toc-depth: 3
    code-fold: true
    embed-resources: true
execute:
  warning: false
  message: false
---

## 1. Giriş

${uModel.meta.intro}

## 2. Veri İnceleme

Veri seti: **${uModel.datasetName}** ($N = ${uModel.rowCount}$ gözlem, ${uModel.colCount} değişken).

\`\`\`{r}
# veri <- read.csv("veri.csv")
summary(veri)
${(uModel.customTables || []).filter(ct => ct.rCode).map(ct => ct.rCode).join('\n')}
${uModel.edaCharts.filter(f => f.rCode).map(f => f.rCode).join('\n')}
\`\`\`

## 3. Veri Analizi ve İncelenecek Problemler

${uModel.problems.map(p => `- **P${p.number}:** ${p.title} → *${p.methodName}*`).join('\n')}

## 4. Problemlerin İncelenmesi

${pSecs}

## 5. Sonuçlar

${uModel.problems.map(p => `- **Problem ${p.number}:** ${p.academicSentence}`).join('\n')}

${uModel.meta.notes ? `\n> **Ek Değerlendirme:** ${uModel.meta.notes}\n` : ''}
`;
  }

  function buildSummaryTSV(uModel) {
    const blocks = [];
    const dump = t => {
      if (!t) return;
      blocks.push(t.title);
      blocks.push(t.headers.join('\t'));
      t.rows.forEach(r => blocks.push(r.cells.join('\t')));
      if (t.footnote) blocks.push(`Not. ${t.footnote}`);
      blocks.push('');
    };
    dump(uModel.dictTable);
    dump(uModel.numSummaryTable);
    (uModel.customTables || []).forEach(dump);
    dump(uModel.planTable);
    uModel.problems.forEach(p => {
      blocks.push(`=== PROBLEM ${p.number}: ${p.title} ===`);
      p.assumptionTables.forEach(dump);
      dump(p.mainTable);
      p.detailTables.forEach(dump);
      if (p.postHocTable) dump(p.postHocTable);
      blocks.push(p.academicSentence);
      blocks.push('');
    });
    dump(uModel.summaryResultsTable);
    return blocks.join('\n');
  }

  return {
    collectCharts,
    autoProblemTitle,
    buildUnifiedReportModel,
    buildReportModel,
    renderReportPreviewHTML,
    buildStandaloneReportHTML,
    buildWordDocBlob,
    buildQuartoReportQMD,
    buildCombinedRScript,
    buildCombinedPythonScript,
    buildSummaryTSV
  };
});
