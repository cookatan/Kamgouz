/* ============================================================================
 * Kamgouz — Etkileşimli SVG Karar Şeması Çizici
 * ----------------------------------------------------------------------------
 * Seçilen analiz amacına göre karar ağacını SVG olarak çizer, varsayım
 * sonucuna göre izlenen yolu (activePath) vurgular ve test düğümlerine
 * tıklanınca öğretici bilgi kartı / alternatif test geçişi tetikler.
 * Ayrıca "Tam Karar Şeması Atlası" görünümünü üretir.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.flowchart = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TREES = {
    one_sample: {
      w: 880, h: 430,
      nodes: [
        { id: 'start', x: 440, y: 48, w: 230, h: 50, kind: 'start', title: 'Tek Örneklem Problemi', sub: 'Bilinen bir değere (μ₀ / p₀) karşı test' },
        { id: 'type_cat', x: 150, y: 155, w: 190, h: 48, kind: 'decision', title: 'İkili / Kategorik', sub: 'Oran karşılaştırma' },
        { id: 'type_num', x: 560, y: 155, w: 210, h: 48, kind: 'decision', title: 'Sayısal Değişken', sub: 'Normallik (Shapiro–Wilk)' },
        { id: 'one-proportion', x: 150, y: 275, w: 210, h: 56, kind: 'test', title: 'Tek Oran / Tam Binom', sub: 'binom.test() / Z oranı' },
        { id: 'norm_ok', x: 390, y: 270, w: 170, h: 44, kind: 'decision', title: 'Normal (p ≥ α)', sub: 'Parametrik dal' },
        { id: 'norm_fail', x: 690, y: 270, w: 190, h: 44, kind: 'decision', title: 'Normal Değil (p < α)', sub: 'Parametrik olmayan dal' },
        { id: 'one-sample-t', x: 340, y: 372, w: 170, h: 54, kind: 'test', title: 'Tek Örneklem t-Testi', sub: 'σ bilinmiyorsa' },
        { id: 'one-sample-z', x: 525, y: 372, w: 150, h: 54, kind: 'test', title: 'Z-Testi', sub: 'σ biliniyorsa / n≥30' },
        { id: 'wilcoxon-signed-rank', x: 690, y: 372, w: 165, h: 54, kind: 'test', title: 'Wilcoxon İşaretli Sıra', sub: 'Simetrik farklar' },
        { id: 'sign-test', x: 840, y: 372, w: 100, h: 54, kind: 'test', title: 'İşaret Testi', sub: 'Çarpık veri' }
      ],
      edges: [
        { from: 'start', to: 'type_cat', label: 'Kategorik' },
        { from: 'start', to: 'type_num', label: 'Sayısal' },
        { from: 'type_cat', to: 'one-proportion', label: 'Evet' },
        { from: 'type_num', to: 'norm_ok', label: 'p ≥ α' },
        { from: 'type_num', to: 'norm_fail', label: 'p < α' },
        { from: 'norm_ok', to: 'one-sample-t', label: 'σ belirsiz' },
        { from: 'norm_ok', to: 'one-sample-z', label: 'σ belli' },
        { from: 'norm_fail', to: 'wilcoxon-signed-rank', label: 'Simetrik' },
        { from: 'norm_fail', to: 'sign-test', label: 'Çarpık' }
      ]
    },
    compare_2_indep: {
      w: 880, h: 460,
      nodes: [
        { id: 'start', x: 440, y: 46, w: 240, h: 50, kind: 'start', title: '2 Bağımsız Grup', sub: 'Farklı bireylerden iki grup' },
        { id: 'y_cat', x: 150, y: 150, w: 185, h: 48, kind: 'decision', title: 'Kategorik Y', sub: '2×2 Oran / Tablo' },
        { id: 'y_num', x: 560, y: 150, w: 220, h: 48, kind: 'decision', title: 'Sayısal Y — Normallik', sub: 'Her grupta Shapiro–Wilk' },
        { id: 'two-proportions', x: 150, y: 270, w: 205, h: 56, kind: 'test', title: 'İki Bağımsız Oran', sub: 'prop.test()' },
        { id: 'norm_ok', x: 420, y: 268, w: 200, h: 48, kind: 'decision', title: 'Varyans Homojenliği', sub: 'F Testi & Levene (Medyan)' },
        { id: 'norm_fail', x: 720, y: 268, w: 190, h: 48, kind: 'decision', title: 'Normal Değil / Ordinal', sub: 'Parametrik olmayan dal' },
        { id: 'student-t', x: 315, y: 390, w: 185, h: 58, kind: 'test', title: 'Student t-Testi', sub: 'var.equal = TRUE' },
        { id: 'welch-t', x: 525, y: 390, w: 185, h: 58, kind: 'test', title: 'Welch t-Testi', sub: 'var.equal = FALSE (önerilen)' },
        { id: 'mann-whitney-u', x: 735, y: 390, w: 195, h: 58, kind: 'test', title: 'Mann–Whitney U', sub: 'wilcox.test()' }
      ],
      edges: [
        { from: 'start', to: 'y_cat', label: 'İkili/Kat.' },
        { from: 'start', to: 'y_num', label: 'Sayısal' },
        { from: 'y_cat', to: 'two-proportions', label: '2 düzey' },
        { from: 'y_num', to: 'norm_ok', label: 'p ≥ α' },
        { from: 'y_num', to: 'norm_fail', label: 'p < α' },
        { from: 'norm_ok', to: 'student-t', label: 'Homojen' },
        { from: 'norm_ok', to: 'welch-t', label: 'Homojen değil' },
        { from: 'norm_fail', to: 'mann-whitney-u', label: 'Uygula' }
      ]
    },
    compare_2_paired: {
      w: 840, h: 410,
      nodes: [
        { id: 'start', x: 420, y: 48, w: 250, h: 50, kind: 'start', title: '2 Bağımlı (Eşleştirilmiş) Ölçüm', sub: 'Önce–sonra / aynı birey' },
        { id: 'pair_cat', x: 170, y: 165, w: 195, h: 48, kind: 'decision', title: 'İkili (Binary) Ölçüm', sub: '2×2 uyumsuz çiftler' },
        { id: 'pair_num', x: 560, y: 165, w: 230, h: 48, kind: 'decision', title: 'Farkların (d = x₁−x₂) Normalliği', sub: 'Shapiro–Wilk testi' },
        { id: 'mcnemar', x: 170, y: 300, w: 205, h: 56, kind: 'test', title: 'McNemar Testi', sub: 'mcnemar.test()' },
        { id: 'diff_ok', x: 445, y: 268, w: 150, h: 40, kind: 'decision', title: 'Normal (p ≥ α)', sub: 'Parametrik' },
        { id: 'diff_fail', x: 675, y: 268, w: 170, h: 40, kind: 'decision', title: 'Normal Değil (p < α)', sub: 'Parametrik olmayan' },
        { id: 'paired-t', x: 445, y: 355, w: 195, h: 56, kind: 'test', title: 'Eşleştirilmiş t-Testi', sub: 't.test(..., paired=TRUE)' },
        { id: 'paired-wilcoxon', x: 675, y: 355, w: 205, h: 56, kind: 'test', title: 'Wilcoxon İşaretli Sıra', sub: 'wilcox.test(..., paired=TRUE)' }
      ],
      edges: [
        { from: 'start', to: 'pair_cat', label: 'İkili' },
        { from: 'start', to: 'pair_num', label: 'Sayısal' },
        { from: 'pair_cat', to: 'mcnemar', label: 'Evet' },
        { from: 'pair_num', to: 'diff_ok', label: 'p ≥ α' },
        { from: 'pair_num', to: 'diff_fail', label: 'p < α' },
        { from: 'diff_ok', to: 'paired-t', label: 'Uygula' },
        { from: 'diff_fail', to: 'paired-wilcoxon', label: 'Uygula' }
      ]
    },
    compare_k_indep: {
      w: 920, h: 500,
      nodes: [
        { id: 'start', x: 460, y: 44, w: 270, h: 50, kind: 'start', title: '3+ Bağımsız Grup Karşılaştırması', sub: 'Her grupta normallik (Shapiro–Wilk)' },
        { id: 'norm_ok', x: 295, y: 155, w: 230, h: 50, kind: 'decision', title: 'Normallik Sağlandı (p ≥ α)', sub: 'Bartlett + Levene (Medyan)' },
        { id: 'norm_fail', x: 715, y: 155, w: 230, h: 50, kind: 'decision', title: 'Normallik Sağlanmadı / Ordinal', sub: 'Levene (Medyan) bilgi amaçlı' },
        { id: 'var_ok', x: 165, y: 265, w: 175, h: 42, kind: 'decision', title: 'Varyanslar Homojen', sub: 'p ≥ α' },
        { id: 'var_fail', x: 430, y: 265, w: 190, h: 42, kind: 'decision', title: 'Varyanslar Homojen Değil', sub: 'p < α' },
        { id: 'one-way-anova', x: 165, y: 350, w: 205, h: 56, kind: 'test', title: 'Tek Yönlü ANOVA', sub: 'aov(y ~ g)' },
        { id: 'welch-anova', x: 430, y: 350, w: 205, h: 56, kind: 'test', title: 'Welch ANOVA', sub: 'oneway.test(y ~ g)' },
        { id: 'kruskal-wallis', x: 715, y: 350, w: 215, h: 56, kind: 'test', title: 'Kruskal–Wallis H', sub: 'kruskal.test(y ~ g)' },
        { id: 'posthoc_tukey', x: 165, y: 448, w: 185, h: 44, kind: 'posthoc', title: 'Post-Hoc: Tukey HSD', sub: 'Genel test anlamlıysa' },
        { id: 'posthoc_gh', x: 430, y: 448, w: 195, h: 44, kind: 'posthoc', title: 'Post-Hoc: Games–Howell', sub: 'Genel test anlamlıysa' },
        { id: 'posthoc_dunn', x: 715, y: 448, w: 215, h: 44, kind: 'posthoc', title: 'Post-Hoc: Dunn (Bonf./Holm)', sub: 'Genel test anlamlıysa' }
      ],
      edges: [
        { from: 'start', to: 'norm_ok', label: 'Tüm gruplar p ≥ α' },
        { from: 'start', to: 'norm_fail', label: 'En az 1 grup p < α' },
        { from: 'norm_ok', to: 'var_ok', label: 'p ≥ α' },
        { from: 'norm_ok', to: 'var_fail', label: 'p < α' },
        { from: 'var_ok', to: 'one-way-anova', label: '' },
        { from: 'var_fail', to: 'welch-anova', label: '' },
        { from: 'norm_fail', to: 'kruskal-wallis', label: '' },
        { from: 'one-way-anova', to: 'posthoc_tukey', label: 'p < α' },
        { from: 'welch-anova', to: 'posthoc_gh', label: 'p < α' },
        { from: 'kruskal-wallis', to: 'posthoc_dunn', label: 'p < α' }
      ]
    },
    compare_k_paired: {
      w: 840, h: 390,
      nodes: [
        { id: 'start', x: 420, y: 48, w: 260, h: 50, kind: 'start', title: '3+ Bağımlı (Tekrarlı) Ölçüm', sub: 'Aynı bireyde k ≥ 3 zaman/koşul' },
        { id: 'rm_bin', x: 165, y: 170, w: 190, h: 48, kind: 'decision', title: 'İkili (0/1) Ölçümler', sub: 'Başarı / durum' },
        { id: 'rm_num', x: 560, y: 170, w: 220, h: 48, kind: 'decision', title: 'Sayısal — Normallik', sub: 'Her zaman noktası Shapiro–Wilk' },
        { id: 'cochran-q', x: 165, y: 305, w: 205, h: 56, kind: 'test', title: 'Cochran Q Testi', sub: 'İkili bağımlı k ölçüm' },
        { id: 'norm_ok', x: 440, y: 248, w: 140, h: 36, kind: 'decision', title: 'p ≥ α', sub: '' },
        { id: 'norm_fail', x: 680, y: 248, w: 140, h: 36, kind: 'decision', title: 'p < α / Ordinal', sub: '' },
        { id: 'rm-anova', x: 440, y: 332, w: 205, h: 56, kind: 'test', title: 'Tekrarlı Ölçümler ANOVA', sub: 'GG küresellik düzeltmeli' },
        { id: 'friedman', x: 680, y: 332, w: 205, h: 56, kind: 'test', title: 'Friedman S Testi', sub: '+ Holm ikili Wilcoxon' }
      ],
      edges: [
        { from: 'start', to: 'rm_bin', label: 'İkili' },
        { from: 'start', to: 'rm_num', label: 'Sayısal' },
        { from: 'rm_bin', to: 'cochran-q', label: '' },
        { from: 'rm_num', to: 'norm_ok', label: 'Normal' },
        { from: 'rm_num', to: 'norm_fail', label: 'Normal değil' },
        { from: 'norm_ok', to: 'rm-anova', label: '' },
        { from: 'norm_fail', to: 'friedman', label: '' }
      ]
    },
    two_way_anova: {
      w: 760, h: 320,
      nodes: [
        { id: 'start', x: 380, y: 48, w: 260, h: 50, kind: 'start', title: 'İki Faktörlü Tasarım (Y ~ A * B)', sub: 'Ana etkiler + Etkileşim' },
        { id: 'norm_ok', x: 240, y: 155, w: 195, h: 44, kind: 'decision', title: 'Artıklar Normal (p ≥ α)', sub: 'Varsayım uygun' },
        { id: 'norm_fail', x: 530, y: 155, w: 205, h: 44, kind: 'decision', title: 'Artıklar Sapıyor (p < α)', sub: 'Dönüşüm / dikkatli yorum' },
        { id: 'two-way-anova', x: 380, y: 262, w: 270, h: 56, kind: 'test', title: 'İki Yönlü ANOVA (Tip II SS)', sub: 'A, B ve A×B etkileşimi' }
      ],
      edges: [
        { from: 'start', to: 'norm_ok', label: 'p ≥ α' },
        { from: 'start', to: 'norm_fail', label: 'p < α' },
        { from: 'norm_ok', to: 'two-way-anova', label: '' },
        { from: 'norm_fail', to: 'two-way-anova', label: '' }
      ]
    },
    categorical: {
      w: 840, h: 410,
      nodes: [
        { id: 'start', x: 420, y: 48, w: 250, h: 50, kind: 'start', title: 'Kategorik Değişken Analizi', sub: 'Frekans & Çapraz Tablo' },
        { id: 'one_cat', x: 165, y: 165, w: 195, h: 48, kind: 'decision', title: '1 Kategorik Değişken', sub: 'Beklenen oranlara uyum' },
        { id: 'two_cat', x: 565, y: 165, w: 230, h: 48, kind: 'decision', title: '2 Kategorik Değişken', sub: 'Beklenen frekans ≥ 5 (%80+)' },
        { id: 'chi-square-gof', x: 165, y: 300, w: 215, h: 56, kind: 'test', title: 'Ki-Kare Uyum İyiliği', sub: 'chisq.test(tablo)' },
        { id: 'exp_ok', x: 445, y: 260, w: 165, h: 40, kind: 'decision', title: 'Sağlandı (≥ %80)', sub: 'Hiçbiri < 1 değil' },
        { id: 'exp_fail', x: 685, y: 260, w: 175, h: 40, kind: 'decision', title: 'Sağlanmadı', sub: 'Küçük beklenen hücre' },
        { id: 'chi-square-indep', x: 445, y: 350, w: 210, h: 56, kind: 'test', title: 'Ki-Kare Bağımsızlık', sub: '2×2 için Yates düzeltmeli' },
        { id: 'fisher-exact', x: 685, y: 350, w: 205, h: 56, kind: 'test', title: 'Fisher Kesin Testi', sub: 'Tam / Monte Carlo p' }
      ],
      edges: [
        { from: 'start', to: 'one_cat', label: '1 değiş.' },
        { from: 'start', to: 'two_cat', label: '2 değiş.' },
        { from: 'one_cat', to: 'chi-square-gof', label: '' },
        { from: 'two_cat', to: 'exp_ok', label: 'Evet' },
        { from: 'two_cat', to: 'exp_fail', label: 'Hayır' },
        { from: 'exp_ok', to: 'chi-square-indep', label: '' },
        { from: 'exp_fail', to: 'fisher-exact', label: '' }
      ]
    },
    correlation: {
      w: 840, h: 370,
      nodes: [
        { id: 'start', x: 420, y: 48, w: 260, h: 50, kind: 'start', title: 'İki Sayısal/Sıralı İlişki', sub: 'Normallik + Aykırı Değer (|z|>3)' },
        { id: 'cor_ok', x: 220, y: 175, w: 220, h: 48, kind: 'decision', title: 'Normal & Aykırı Değer Yok', sub: 'Doğrusal ilişki' },
        { id: 'cor_fail', x: 605, y: 175, w: 230, h: 48, kind: 'decision', title: 'Normal Değil / Ordinal / Aykırı', sub: 'Monoton ilişki' },
        { id: 'pearson-cor', x: 220, y: 300, w: 215, h: 56, kind: 'test', title: 'Pearson r Korelasyonu', sub: 'cor.test(method="pearson")' },
        { id: 'spearman-cor', x: 495, y: 300, w: 205, h: 56, kind: 'test', title: 'Spearman r_s', sub: 'n ≥ 20 / genel' },
        { id: 'kendall-cor', x: 720, y: 300, w: 185, h: 56, kind: 'test', title: 'Kendall τ_b', sub: 'Küçük n / çok eşitlik' }
      ],
      edges: [
        { from: 'start', to: 'cor_ok', label: 'Evet' },
        { from: 'start', to: 'cor_fail', label: 'Hayır' },
        { from: 'cor_ok', to: 'pearson-cor', label: '' },
        { from: 'cor_fail', to: 'spearman-cor', label: 'n ≥ 20' },
        { from: 'cor_fail', to: 'kendall-cor', label: 'Küçük n' }
      ]
    },
    simple_regression: {
      w: 760, h: 320,
      nodes: [
        { id: 'start', x: 380, y: 48, w: 260, h: 50, kind: 'start', title: 'Basit Doğrusal Regresyon', sub: 'LINE Varsayım Kontrolleri' },
        { id: 'line_ok', x: 230, y: 155, w: 210, h: 44, kind: 'decision', title: 'Artık Varsayımları Uygun', sub: 'Normal & Eş varyans' },
        { id: 'line_warn', x: 530, y: 155, w: 220, h: 44, kind: 'decision', title: 'Varsayım Uyarısı Mevcut', sub: 'Dönüşüm değerlendirilebilir' },
        { id: 'simple-regression', x: 380, y: 262, w: 270, h: 56, kind: 'test', title: 'EKK Doğrusal Model (Y ~ X)', sub: 'GA + Kestirim Aralığı + Artıklar' }
      ],
      edges: [
        { from: 'start', to: 'line_ok', label: 'p ≥ α' },
        { from: 'start', to: 'line_warn', label: 'Uyarı' },
        { from: 'line_ok', to: 'simple-regression', label: '' },
        { from: 'line_warn', to: 'simple-regression', label: '' }
      ]
    },
    multiple_regression: {
      w: 760, h: 330,
      nodes: [
        { id: 'start', x: 380, y: 48, w: 250, h: 50, kind: 'start', title: 'Çoklu Açıklayıcılı Model', sub: 'Bağımlı değişkenin (Y) türü?' },
        { id: 'y_cont', x: 210, y: 165, w: 205, h: 46, kind: 'decision', title: 'Sürekli Sayısal Y', sub: 'VIF & Artık denetimi' },
        { id: 'y_bin', x: 550, y: 165, w: 205, h: 46, kind: 'decision', title: 'İkili (Binary) Y', sub: 'Olasılık / Odds modeli' },
        { id: 'multiple-regression', x: 210, y: 272, w: 240, h: 56, kind: 'test', title: 'Çoklu Doğrusal Regresyon', sub: 'lm(y ~ x1 + x2 + ...)' },
        { id: 'logistic-regression', x: 550, y: 272, w: 230, h: 56, kind: 'test', title: 'İkili Lojistik Regresyon', sub: 'glm(family = binomial)' }
      ],
      edges: [
        { from: 'start', to: 'y_cont', label: 'Sürekli' },
        { from: 'start', to: 'y_bin', label: 'İkili' },
        { from: 'y_cont', to: 'multiple-regression', label: '' },
        { from: 'y_bin', to: 'logistic-regression', label: '' }
      ]
    },
    multivariate: {
      w: 840, h: 330,
      nodes: [
        { id: 'start', x: 420, y: 48, w: 260, h: 50, kind: 'start', title: 'Çok Değişkenli Çözümleme', sub: 'Birden fazla sayısal değişken' },
        { id: 'mv_dim', x: 155, y: 165, w: 195, h: 46, kind: 'decision', title: 'Boyut İndirgeme', sub: 'Korelasyon yapısı' },
        { id: 'mv_group', x: 420, y: 165, w: 195, h: 46, kind: 'decision', title: 'Grup Karşılaştırma', sub: 'Ortalama vektörleri' },
        { id: 'mv_cluster', x: 685, y: 165, w: 195, h: 46, kind: 'decision', title: 'Benzerlik / Gruplama', sub: 'Etiketsiz yapı' },
        { id: 'pca', x: 155, y: 272, w: 210, h: 56, kind: 'test', title: 'PCA (Temel Bileşenler)', sub: 'Scree + Biplot' },
        { id: 'manova', x: 420, y: 272, w: 215, h: 56, kind: 'test', title: 'Hotelling T² / MANOVA', sub: 'Wilks Λ + Pillai İz' },
        { id: 'clustering', x: 685, y: 272, w: 215, h: 56, kind: 'test', title: 'Kümeleme Analizi', sub: 'K-Means + Ward Dendrogram' }
      ],
      edges: [
        { from: 'start', to: 'mv_dim', label: 'Özet' },
        { from: 'start', to: 'mv_group', label: 'Grup' },
        { from: 'start', to: 'mv_cluster', label: 'Küme' },
        { from: 'mv_dim', to: 'pca', label: '' },
        { from: 'mv_group', to: 'manova', label: '' },
        { from: 'mv_cluster', to: 'clustering', label: '' }
      ]
    }
  };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderSVG(treeId, activePath, activeTestId) {
    const tree = TREES[treeId] || TREES.compare_k_indep;
    const activeSet = new Set(activePath || []);
    const nodeMap = new Map(tree.nodes.map(n => [n.id, n]));
    const markerId = `arrow-${treeId}`;
    const markerActiveId = `arrow-active-${treeId}`;

    let edgesSvg = '';
    for (const e of tree.edges) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;
      const isActive = activeSet.has(e.from) && activeSet.has(e.to);
      const x1 = a.x, y1 = a.y + a.h / 2;
      const x2 = b.x, y2 = b.y - b.h / 2;
      const midY = (y1 + y2) / 2;
      const pathD = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2 - 2}`;
      const stroke = isActive ? 'var(--d3-c1, #4A8B8C)' : 'var(--d3-axis, #3A424F)';
      const sw = isActive ? 3.2 : 1.7;
      edgesSvg += `<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${sw}" marker-end="url(#${isActive ? markerActiveId : markerId})" class="fc-edge ${isActive ? 'fc-edge-active' : ''}"/>`;
      if (e.label) {
        const lx = (x1 + x2) / 2;
        const ly = midY - 4;
        edgesSvg += `<rect x="${lx - Math.max(24, e.label.length * 3.4)}" y="${ly - 10}" width="${Math.max(48, e.label.length * 6.8)}" height="18" rx="9" fill="${isActive ? 'var(--surface-2, #EAE5DD)' : 'var(--bg-elev, #EFECE6)'}" stroke="${isActive ? 'var(--d3-c1, #8B1E1E)' : 'var(--d3-axis, #5C4D49)'}" stroke-width="1"/>`;
        edgesSvg += `<text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10.5" font-weight="${isActive ? '700' : '500'}" fill="${isActive ? 'var(--d3-c1, #8B1E1E)' : 'var(--d3-muted, #5C4D49)'}">${esc(e.label)}</text>`;
      }
    }

    let nodesSvg = '';
    for (const n of tree.nodes) {
      const isActive = activeSet.has(n.id);
      const isWinner = n.id === activeTestId;
      const rx = n.kind === 'start' ? 24 : n.kind === 'decision' ? 14 : n.kind === 'posthoc' ? 20 : 15;
      const cls = ['fc-node', `fc-${n.kind}`, isActive ? 'fc-active' : '', isWinner ? 'fc-winner' : ''].join(' ');
      const clickAttr = (n.kind === 'test') ? `data-test-id="${n.id}" style="cursor:pointer"` : '';
      const subSvg = n.sub ? `<text x="${n.x}" y="${n.y + 12}" text-anchor="middle" font-size="10.5" class="fc-sub">${esc(n.sub)}</text>` : '';
      const titleY = n.sub ? n.y - 5 : n.y + 4;
      const badge = isWinner ? `<circle cx="${n.x + n.w / 2 - 8}" cy="${n.y - n.h / 2 + 8}" r="10" fill="var(--d3-c1, #8B1E1E)" stroke="var(--bg, #F7F5F2)" stroke-width="1.6"/><polyline points="${n.x + n.w / 2 - 12.2},${n.y - n.h / 2 + 8} ${n.x + n.w / 2 - 9.2},${n.y - n.h / 2 + 11.2} ${n.x + n.w / 2 - 3.6},${n.y - n.h / 2 + 5}" fill="none" stroke="var(--turq-ink, #FFFFFF)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : '';
      nodesSvg += `
        <g class="${cls}" ${clickAttr}>
          <rect x="${n.x - n.w / 2}" y="${n.y - n.h / 2}" width="${n.w}" height="${n.h}" rx="${rx}" />
          <text x="${n.x}" y="${titleY}" text-anchor="middle" font-size="12.5" font-weight="700" class="fc-title">${esc(n.title)}</text>
          ${subSvg}
          ${badge}
        </g>`;
    }

    return `
      <svg class="flowchart-svg" viewBox="0 0 ${tree.w + 40} ${tree.h + 20}" width="100%" role="img" aria-label="İstatistiksel karar şeması">
        <defs>
          <marker id="${markerId}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="var(--d3-axis, #5C4D49)"/>
          </marker>
          <marker id="${markerActiveId}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="var(--d3-c1, #8B1E1E)"/>
          </marker>
        </defs>
        <g transform="translate(20, 10)">
          ${edgesSvg}
          ${nodesSvg}
        </g>
      </svg>`;
  }

  return {
    TREES,
    renderSVG
  };
});
