/* ============================================================================
 * Kamgouz — R & Python Kod Üretici
 * ----------------------------------------------------------------------------
 * Seçilen analizi ve gerçek sütun adlarını birebir R / Python koduna dönüştürür.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.rCode = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function q(name) {
    return /[^A-Za-z0-9._]/.test(name) ? `\`${name}\`` : name;
  }

  function generate(analysis, config) {
    const res = analysis.result;
    if (!res) return '# Analiz sonucu bulunamadı.';
    const v = config.vars || {};
    const alpha = config.alpha ?? 0.05;
    const alt = config.alternative || 'two.sided';
    const header = [
      '# ===================================================================',
      `# Kamgouz — Otomatik R Kodu — ${res.name}`,
      `# Anlamlılık düzeyi: alpha = ${alpha}`,
      '# ===================================================================',
      '# veri <- read.csv("veri.csv")  # Kendi dosyanızı buradan okuyun',
      ''
    ].join('\n');

    let body = '';
    switch (res.id) {
      case 'one-sample-t':
      case 'one-sample-z':
      case 'wilcoxon-signed-rank':
      case 'sign-test':
        body = [
          `x <- na.omit(veri$${q(v.y)})`,
          `shapiro.test(x)`,
          `qqnorm(x); qqline(x, col = "red")`,
          '',
          res.id === 'one-sample-t'
            ? `t.test(x, mu = ${res.mu0}, alternative = "${alt}")`
            : res.id === 'wilcoxon-signed-rank'
              ? `wilcox.test(x, mu = ${res.mu0}, alternative = "${alt}", exact = FALSE)`
              : res.id === 'sign-test'
                ? `binom.test(sum(x > ${res.mu0}), sum(x != ${res.mu0}), p = 0.5, alternative = "${alt}")`
                : `z <- (mean(x) - ${res.mu0}) / (sd(x) / sqrt(length(x)))\nc(Z = z, p = 2 * (1 - pnorm(abs(z))))`
        ].join('\n');
        break;
      case 'one-proportion':
        body = `binom.test(${res.success}, ${res.n}, p = ${res.p0}, alternative = "${alt}")`;
        break;
      case 'two-proportions':
        body = `prop.test(c(${res.x1}, ${res.x2}), c(${res.n1}, ${res.n2}), alternative = "${alt}")`;
        break;
      case 'student-t':
      case 'welch-t':
      case 'mann-whitney-u':
        body = [
          `# Varsayım kontrolleri`,
          `tapply(veri$${q(v.y)}, veri$${q(v.group)}, shapiro.test)`,
          `var.test(${q(v.y)} ~ ${q(v.group)}, data = veri)`,
          `car::leveneTest(${q(v.y)} ~ as.factor(${q(v.group)}), data = veri, center = median)`,
          '',
          `# Ana test`,
          res.id === 'student-t'
            ? `t.test(${q(v.y)} ~ ${q(v.group)}, data = veri, var.equal = TRUE, alternative = "${alt}")`
            : res.id === 'welch-t'
              ? `t.test(${q(v.y)} ~ ${q(v.group)}, data = veri, var.equal = FALSE, alternative = "${alt}")`
              : `wilcox.test(${q(v.y)} ~ ${q(v.group)}, data = veri, exact = FALSE, alternative = "${alt}")`
        ].join('\n');
        break;
      case 'paired-t':
      case 'paired-wilcoxon':
        body = [
          `fark <- veri$${q(v.col1)} - veri$${q(v.col2)}`,
          `shapiro.test(fark)`,
          res.id === 'paired-t'
            ? `t.test(veri$${q(v.col1)}, veri$${q(v.col2)}, paired = TRUE, alternative = "${alt}")`
            : `wilcox.test(veri$${q(v.col1)}, veri$${q(v.col2)}, paired = TRUE, exact = FALSE, alternative = "${alt}")`
        ].join('\n');
        break;
      case 'mcnemar':
        body = `tablo <- table(veri$${q(v.col1)}, veri$${q(v.col2)})\nmcnemar.test(tablo)`;
        break;
      case 'one-way-anova':
      case 'welch-anova':
      case 'kruskal-wallis':
        body = [
          `veri$${q(v.group)} <- as.factor(veri$${q(v.group)})`,
          '',
          `# 1. Normallik (Shapiro-Wilk)`,
          `tapply(veri$${q(v.y)}, veri$${q(v.group)}, shapiro.test)`,
          '',
          `# 2. Varyans Homojenliği`,
          `bartlett.test(${q(v.y)} ~ ${q(v.group)}, data = veri)`,
          `car::leveneTest(${q(v.y)} ~ ${q(v.group)}, data = veri, center = median)`,
          '',
          `# 3. Ana Test ve Post-Hoc`,
          res.id === 'one-way-anova'
            ? `model <- aov(${q(v.y)} ~ ${q(v.group)}, data = veri)\nsummary(model)\nTukeyHSD(model)`
            : res.id === 'welch-anova'
              ? `oneway.test(${q(v.y)} ~ ${q(v.group)}, data = veri, var.equal = FALSE)\nrstatix::games_howell_test(veri, ${q(v.y)} ~ ${q(v.group)})`
              : `kruskal.test(${q(v.y)} ~ ${q(v.group)}, data = veri)\nrstatix::dunn_test(veri, ${q(v.y)} ~ ${q(v.group)}, p.adjust.method = "${config.postHocAdjust || 'bonferroni'}")`
        ].join('\n');
        break;
      case 'rm-anova':
      case 'friedman': {
        const colList = (v.cols || []).map(q).join(', ');
        body = [
          `matris <- as.matrix(na.omit(veri[, c(${(v.cols || []).map(c => `"${c}"`).join(', ')})]))`,
          res.id === 'friedman'
            ? `friedman.test(matris)`
            : `# library(tidyr); library(rstatix)\n# Uzun formata çevirip anova_test() kullanabilirsiniz\n# Sütunlar: ${colList}`
        ].join('\n');
        break;
      }
      case 'two-way-anova':
        body = [
          `veri$${q(v.factorA)} <- as.factor(veri$${q(v.factorA)})`,
          `veri$${q(v.factorB)} <- as.factor(veri$${q(v.factorB)})`,
          `model <- lm(${q(v.y)} ~ ${q(v.factorA)} * ${q(v.factorB)}, data = veri)`,
          `car::Anova(model, type = 2)`,
          `interaction.plot(veri$${q(v.factorB)}, veri$${q(v.factorA)}, veri$${q(v.y)})`
        ].join('\n');
        break;
      case 'chi-square-gof':
        body = `tablo <- table(veri$${q(v.rowVar)})\nchisq.test(tablo)`;
        break;
      case 'chi-square-indep':
      case 'fisher-exact':
        body = [
          `tablo <- table(veri$${q(v.rowVar)}, veri$${q(v.colVar)})`,
          `tablo`,
          `chisq.test(tablo)$expected`,
          res.id === 'fisher-exact'
            ? `fisher.test(tablo, simulate.p.value = TRUE, B = 10000)`
            : `chisq.test(tablo)`
        ].join('\n');
        break;
      case 'pearson-cor':
      case 'spearman-cor':
      case 'kendall-cor': {
        const method = res.id === 'spearman-cor' ? 'spearman' : res.id === 'kendall-cor' ? 'kendall' : 'pearson';
        body = [
          `plot(veri$${q(v.x)}, veri$${q(v.y)}, xlab = "${v.x}", ylab = "${v.y}")`,
          `cor.test(veri$${q(v.x)}, veri$${q(v.y)}, method = "${method}")`
        ].join('\n');
        break;
      }
      case 'simple-regression':
        body = [
          `model <- lm(${q(v.y)} ~ ${q(v.x)}, data = veri)`,
          `summary(model)`,
          `confint(model)`,
          `par(mfrow = c(2, 2)); plot(model); par(mfrow = c(1, 1))`,
          `shapiro.test(residuals(model))`
        ].join('\n');
        break;
      case 'multiple-regression': {
        const rhs = (v.cols || []).map(q).join(' + ');
        body = [
          `model <- lm(${q(v.y)} ~ ${rhs}, data = veri)`,
          `summary(model)`,
          `car::vif(model)`,
          `shapiro.test(residuals(model))`
        ].join('\n');
        break;
      }
      case 'logistic-regression': {
        const rhs = (v.cols || []).map(q).join(' + ');
        body = [
          `model <- glm(${q(v.y)} ~ ${rhs}, data = veri, family = binomial)`,
          `summary(model)`,
          `exp(cbind(OR = coef(model), confint.default(model)))`
        ].join('\n');
        break;
      }
      case 'pca':
        body = [
          `X <- na.omit(veri[, c(${(v.cols || []).map(c => `"${c}"`).join(', ')})])`,
          `pca <- prcomp(X, scale. = TRUE)`,
          `summary(pca)`,
          `biplot(pca)`
        ].join('\n');
        break;
      case 'manova':
      case 'hotelling-t2':
        body = [
          `Y <- as.matrix(veri[, c(${(v.cols || []).map(c => `"${c}"`).join(', ')})])`,
          `fit <- manova(Y ~ as.factor(veri$${q(v.group)}))`,
          `summary(fit, test = "Wilks")`,
          `summary.aov(fit)`
        ].join('\n');
        break;
      case 'clustering':
        body = [
          `X <- scale(na.omit(veri[, c(${(v.cols || []).map(c => `"${c}"`).join(', ')})]))`,
          `set.seed(42)`,
          `km <- kmeans(X, centers = ${res.k})`,
          `hc <- hclust(dist(X), method = "${res.linkage === 'ward' ? 'ward.D2' : res.linkage}")`,
          `plot(hc)`
        ].join('\n');
        break;
      default:
        body = '# Bu analiz için R şablonu hazırlanıyor.';
    }

    return header + body;
  }

  function pyStr(name) {
    return JSON.stringify(String(name ?? ''));
  }

  function generatePython(analysis, config) {
    const res = analysis && analysis.result;
    if (!res) return '# Analiz sonucu bulunamadı.';
    const v = (config && config.vars) || {};
    const alpha = config && config.alpha !== undefined ? config.alpha : 0.05;
    const alt = (config && config.alternative) || 'two.sided';
    const pyAlt = alt === 'two.sided' ? 'two-sided' : alt;
    const header = [
      '# ===================================================================',
      `# Kamgouz — Otomatik Python Kodu — ${res.name}`,
      `# Anlamlılık düzeyi: alpha = ${alpha}`,
      '# ===================================================================',
      'import numpy as np',
      'import pandas as pd',
      'from scipy import stats',
      '# veri = pd.read_csv("veri.csv")  # Kendi dosyanızı buradan okuyun',
      ''
    ].join('\n');

    let body = '';
    switch (res.id) {
      case 'one-sample-t':
      case 'one-sample-z':
      case 'wilcoxon-signed-rank':
      case 'sign-test': {
        const y = v.y || 'y';
        const mu0 = res.mu0 ?? v.mu0 ?? config.mu0 ?? 0;
        body = [
          `x = pd.to_numeric(veri[${pyStr(y)}], errors="coerce").dropna()`,
          `print("Shapiro-Wilk:", stats.shapiro(x))`,
          res.id === 'one-sample-t'
            ? `print(stats.ttest_1samp(x, popmean=${mu0}, alternative=${pyStr(pyAlt)}))`
            : res.id === 'one-sample-z'
              ? `z = (x.mean() - ${mu0}) / (x.std(ddof=1) / np.sqrt(len(x)))\np_val = 2 * stats.norm.sf(abs(z))\nprint({"z": z, "p": p_val})`
              : res.id === 'wilcoxon-signed-rank'
                ? `print(stats.wilcoxon(x - ${mu0}, alternative=${pyStr(pyAlt)}))`
                : `pos = int((x > ${mu0}).sum()); neg = int((x < ${mu0}).sum())\nprint(stats.binomtest(pos, pos + neg, 0.5, alternative=${pyStr(pyAlt)}))`
        ].join('\n');
        break;
      }

      case 'one-proportion': {
        const c1 = v.rowVar || v.cat1 || 'kategori';
        const p0 = res.p0 ?? v.p0 ?? config.p0 ?? 0.5;
        body = [
          `tab = veri[${pyStr(c1)}].dropna().value_counts()`,
          `print(tab)`,
          `print(stats.binomtest(int(tab.iloc[0]), int(tab.sum()), p=${p0}, alternative=${pyStr(pyAlt)}))`
        ].join('\n');
        break;
      }

      case 'two-proportions': {
        const c1 = v.group || v.rowVar || v.cat1 || 'grup';
        const c2 = v.y || v.colVar || v.cat2 || 'sonuc';
        body = [
          `from statsmodels.stats.proportion import proportions_ztest`,
          `ct = pd.crosstab(veri[${pyStr(c1)}], veri[${pyStr(c2)}])`,
          `print(ct)`,
          `stat, p_val = proportions_ztest(ct.iloc[:, 0].values, ct.sum(axis=1).values)`,
          `print({"z": stat, "p": p_val})`
        ].join('\n');
        break;
      }

      case 'student-t':
      case 'welch-t':
      case 'mann-whitney-u': {
        const y = v.y || 'y';
        const g = v.group || 'grup';
        body = [
          `df = veri[[${pyStr(y)}, ${pyStr(g)}]].dropna()`,
          `gruplar = [grp[${pyStr(y)}].astype(float).values for _, grp in df.groupby(${pyStr(g)})]`,
          `print("Levene:", stats.levene(*gruplar))`,
          res.id === 'student-t'
            ? `print(stats.ttest_ind(gruplar[0], gruplar[1], equal_var=True, alternative=${pyStr(pyAlt)}))`
            : res.id === 'welch-t'
              ? `print(stats.ttest_ind(gruplar[0], gruplar[1], equal_var=False, alternative=${pyStr(pyAlt)}))`
              : `print(stats.mannwhitneyu(gruplar[0], gruplar[1], alternative=${pyStr(pyAlt)}))`
        ].join('\n');
        break;
      }

      case 'paired-t':
      case 'paired-wilcoxon': {
        const y1 = v.col1 || v.y1 || v.cat1 || 'oncesi';
        const y2 = v.col2 || v.y2 || v.cat2 || 'sonrasi';
        body = [
          `df = veri[[${pyStr(y1)}, ${pyStr(y2)}]].dropna()`,
          `fark = df[${pyStr(y2)}].astype(float) - df[${pyStr(y1)}].astype(float)`,
          `print("Fark Shapiro:", stats.shapiro(fark))`,
          res.id === 'paired-t'
            ? `print(stats.ttest_rel(df[${pyStr(y1)}], df[${pyStr(y2)}], alternative=${pyStr(pyAlt)}))`
            : `print(stats.wilcoxon(df[${pyStr(y1)}], df[${pyStr(y2)}], alternative=${pyStr(pyAlt)}))`
        ].join('\n');
        break;
      }

      case 'mcnemar': {
        const c1 = v.col1 || v.rowVar || v.cat1 || 'oncesi';
        const c2 = v.col2 || v.colVar || v.cat2 || 'sonrasi';
        body = [
          `from statsmodels.stats.contingency_tables import mcnemar`,
          `ct = pd.crosstab(veri[${pyStr(c1)}], veri[${pyStr(c2)}])`,
          `print(mcnemar(ct, exact=False, correction=True))`
        ].join('\n');
        break;
      }

      case 'one-way-anova':
      case 'welch-anova':
      case 'kruskal-wallis': {
        const y = v.y || 'y';
        const g = v.group || 'grup';
        body = [
          `import statsmodels.api as sm`,
          `from statsmodels.formula.api import ols`,
          `from statsmodels.stats.multicomp import pairwise_tukeyhsd`,
          `df = veri[[${pyStr(y)}, ${pyStr(g)}]].dropna()`,
          `gruplar = [grp[${pyStr(y)}].astype(float).values for _, grp in df.groupby(${pyStr(g)})]`,
          `print("Levene:", stats.levene(*gruplar))`,
          res.id === 'one-way-anova'
            ? `model = ols(f"Q('${y}') ~ C(Q('${g}'))", data=df).fit()\nprint(sm.stats.anova_lm(model, typ=2))\nprint(pairwise_tukeyhsd(df[${pyStr(y)}], df[${pyStr(g)}], alpha=${alpha}))`
            : res.id === 'welch-anova'
              ? `from statsmodels.stats.oneway import anova_oneway\nprint(anova_oneway(df[${pyStr(y)}], df[${pyStr(g)}], use_var="unequal"))`
              : `print(stats.kruskal(*gruplar))`
        ].join('\n');
        break;
      }

      case 'rm-anova':
      case 'friedman': {
        const cols = (v.cols || ['t1', 't2', 't3']);
        const pyCols = cols.map(pyStr).join(', ');
        body = [
          `df = veri[[${pyCols}]].dropna()`,
          res.id === 'rm-anova'
            ? `from statsmodels.stats.anova import AnovaRM\ndf_long = df.reset_index().melt(id_vars="index", var_name="zaman", value_name="skor")\nprint(AnovaRM(df_long, depvar="skor", subject="index", within=["zaman"]).fit())`
            : `print(stats.friedmanchisquare(*[df[c].values for c in [${pyCols}]]))`
        ].join('\n');
        break;
      }

      case 'two-way-anova': {
        const y = v.y || 'y';
        const f1 = v.factorA || 'faktorA';
        const f2 = v.factorB || 'faktorB';
        body = [
          `import statsmodels.api as sm`,
          `from statsmodels.formula.api import ols`,
          `df = veri[[${pyStr(y)}, ${pyStr(f1)}, ${pyStr(f2)}]].dropna()`,
          `model = ols(f"Q('${y}') ~ C(Q('${f1}')) * C(Q('${f2}'))", data=df).fit()`,
          `print(sm.stats.anova_lm(model, typ=2))`
        ].join('\n');
        break;
      }

      case 'chi-square-gof': {
        const c1 = v.rowVar || v.cat1 || 'kategori';
        body = [
          `tab = veri[${pyStr(c1)}].dropna().value_counts()`,
          `print(tab)`,
          `print(stats.chisquare(tab.values))`
        ].join('\n');
        break;
      }

      case 'chi-square-indep':
      case 'fisher-exact': {
        const c1 = v.rowVar || v.cat1 || 'satir';
        const c2 = v.colVar || v.cat2 || 'sutun';
        body = [
          `ct = pd.crosstab(veri[${pyStr(c1)}], veri[${pyStr(c2)}])`,
          `print(ct)`,
          res.id === 'chi-square-indep'
            ? `chi2, p, dof, ex = stats.chi2_contingency(ct)\nprint({"chi2": chi2, "df": dof, "p": p})`
            : `print(stats.fisher_exact(ct))`
        ].join('\n');
        break;
      }

      case 'pearson-cor':
      case 'spearman-cor':
      case 'kendall-cor': {
        const x = v.x || 'x';
        const y = v.y || 'y';
        const fn = res.id === 'pearson-cor' ? 'pearsonr' : res.id === 'spearman-cor' ? 'spearmanr' : 'kendalltau';
        body = [
          `df = veri[[${pyStr(x)}, ${pyStr(y)}]].dropna()`,
          `r, p = stats.${fn}(df[${pyStr(x)}], df[${pyStr(y)}])`,
          `print({"stat": r, "p": p})`
        ].join('\n');
        break;
      }

      case 'simple-regression': {
        const x = v.x || 'x';
        const y = v.y || 'y';
        body = [
          `import statsmodels.api as sm`,
          `df = veri[[${pyStr(x)}, ${pyStr(y)}]].dropna()`,
          `X = sm.add_constant(df[${pyStr(x)}])`,
          `model = sm.OLS(df[${pyStr(y)}], X).fit()`,
          `print(model.summary())`
        ].join('\n');
        break;
      }

      case 'multiple-regression': {
        const y = v.y || 'y';
        const xs = (v.cols && v.cols.length ? v.cols : v.xs) || ['x1', 'x2'];
        const pyXs = xs.map(pyStr).join(', ');
        body = [
          `import statsmodels.api as sm`,
          `from statsmodels.stats.outliers_influence import variance_inflation_factor`,
          `df = veri[[${pyStr(y)}, ${pyXs}]].dropna()`,
          `X = sm.add_constant(df[[${pyXs}]])`,
          `model = sm.OLS(df[${pyStr(y)}], X).fit()`,
          `print(model.summary())`,
          `print([variance_inflation_factor(X.values, i) for i in range(1, X.shape[1])])`
        ].join('\n');
        break;
      }

      case 'logistic-regression': {
        const y = v.y || 'y';
        const xs = (v.cols && v.cols.length ? v.cols : v.xs) || ['x1', 'x2'];
        const pyXs = xs.map(pyStr).join(', ');
        body = [
          `import statsmodels.api as sm`,
          `df = veri[[${pyStr(y)}, ${pyXs}]].dropna()`,
          `y_bin = pd.Categorical(df[${pyStr(y)}]).codes`,
          `X = sm.add_constant(df[[${pyXs}]])`,
          `model = sm.Logit(y_bin, X).fit()`,
          `print(model.summary())`,
          `print("Odds Ratios:\\n", np.exp(model.params))`
        ].join('\n');
        break;
      }

      case 'pca': {
        const cols = v.cols || ['x1', 'x2', 'x3'];
        const pyCols = cols.map(pyStr).join(', ');
        body = [
          `from sklearn.preprocessing import StandardScaler`,
          `from sklearn.decomposition import PCA`,
          `X = StandardScaler().fit_transform(veri[[${pyCols}]].dropna())`,
          `pca = PCA().fit(X)`,
          `print("Açıklanan Varyans Oranları:", pca.explained_variance_ratio_)`
        ].join('\n');
        break;
      }

      case 'manova':
      case 'hotelling-t2': {
        const ys = (v.cols && v.cols.length ? v.cols : v.ys) || ['y1', 'y2'];
        const g = v.group || 'grup';
        const pyYs = ys.map(pyStr).join(', ');
        body = [
          `from statsmodels.multivariate.manova import MANOVA`,
          `df = veri[[${pyYs}, ${pyStr(g)}]].dropna()`,
          `lhs = " + ".join([f"Q('{c}')" for c in [${pyYs}]])`,
          `fit = MANOVA.from_formula(f"{lhs} ~ C(Q('${g}'))", data=df)`,
          `print(fit.mv_test())`
        ].join('\n');
        break;
      }

      case 'clustering': {
        const cols = v.cols || ['x1', 'x2', 'x3'];
        const k = res.k ?? v.kClusters ?? config.k ?? 3;
        const pyCols = cols.map(pyStr).join(', ');
        body = [
          `from sklearn.preprocessing import StandardScaler`,
          `from sklearn.cluster import KMeans`,
          `from scipy.cluster.hierarchy import linkage, dendrogram`,
          `X = StandardScaler().fit_transform(veri[[${pyCols}]].dropna())`,
          `km = KMeans(n_clusters=${k}, n_init=25, random_state=42).fit(X)`,
          `print("Küme Merkezleri:\\n", km.cluster_centers_)`,
          `Z = linkage(X, method="ward")`
        ].join('\n');
        break;
      }

      default:
        body = `# ${res.name} için Python şablonu hazırlandı.`;
    }

    return header + body;
  }

  return { generate, generatePython };
});
