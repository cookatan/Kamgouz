/* ============================================================================
 * Kamgouz — Eğitim Modülü Motoru (8 Kapsamlı Hacettepe İstatistik Modülü)
 * ----------------------------------------------------------------------------
 * İST155/156, İST347, İST373, İST377 ve İST432 ders kaynaklarından derlenmiş
 * konu anlatımları + canlı veri üzerinde anlık grafikler, karar yolu ve
 * istatistiksel test hesaplamaları.
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, profiler, decision, interpreter, rCode, flowchart, charts, samples, report;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    desc = require('../core/descriptive.js');
    profiler = require('../engine/profiler.js');
    decision = require('../engine/decision-tree.js');
    interpreter = require('../engine/interpreter.js');
    rCode = require('../engine/r-codegen.js');
    flowchart = require('../viz/flowchart.js');
    charts = require('../viz/charts.js');
    samples = require('../io/sample-datasets.js');
    report = require('../report/report-builder.js');
  } else {
    const I = root.IAYB;
    dist = I.dist; desc = I.desc; profiler = I.profiler; decision = I.decision;
    interpreter = I.interpreter; rCode = I.rCode; flowchart = I.flowchart;
    charts = I.charts; samples = I.samples; report = I.report;
  }
  const api = factory(dist, desc, profiler, decision, interpreter, rCode, flowchart, charts, samples, report);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.education = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, profiler, decision, interpreter, rCode, flowchart, charts, samples, report) {
  'use strict';

  const MODULES = [
    {
      id: 'mod-descriptive',
      order: 1,
      level: 'Başlangıç',
      duration: '15 dk',
      shortTitle: 'Betimsel İstatistik & Aykırı Değer',
      title: 'Betimsel İstatistikler, Dağılım Şekli ve Aykırı Değerler',
      sources: ['İST155 Ders 9–10', 'İST347 Böl. 7'],
      summary: 'Merkezi eğilim, yayılım, normal dağılım (deneysel kural), çarpıklık/basıklık ve Tukey/Z-skoru ile aykırı değer tespiti.',
      goals: [
        'Simetrik ve çarpık dağılımlarda ortalama–standart sapma ile medyan–IQR çiftlerinden doğru olanı seçmek.',
        'Normal dağılımın 68–95–99,7 deneysel kuralını ve çarpıklık/basıklık işaretlerini yorumlamak.',
        'Kutu grafiği (Tukey çitleri) ve Z-skoru yöntemleriyle aykırı değerleri belirlemek.'
      ],
      sections: [
        {
          heading: '1. Konum ve Yayılım Ölçüleri',
          body: 'Bir sayısal değişkeni özetlerken yalnızca merkeze değil, yayılıma da bakılır. Aykırı değerlere duyarlı olmayan sağlam (robust) ölçüler çarpık dağılımlarda tercih edilir.',
          bullets: [
            '<strong>Konum:</strong> Aritmetik ortalama (<em>x̄</em>) simetrik veride uygundur; uç değerlerden kolay etkilenir. <strong>Medyan</strong> (Q₂) ve %10 budanmış ortalama daha dayanıklıdır.',
            '<strong>Yayılım:</strong> Standart sapma (<em>s</em>) ortalama etrafındaki sapmayı; çeyrekler açıklığı (<em>IQR = Q₃ − Q₁</em>) ve <em>MAD</em> (normal tutarlılığı için × 1,4826) medyan etrafındaki yayılımı ölçer.',
            '<strong>Göreli Yayılım:</strong> Farklı birim veya ölçekteki değişkenleri kıyaslamak için <em>Değişim Katsayısı (DK = s / x̄)</em> kullanılır.'
          ]
        },
        {
          heading: '2. Normal Dağılım ve Şekil Ölçüleri',
          body: 'Abraham de Moivre tarafından ortaya konan ve Gauss ile geliştirilen Normal dağılım N(μ, σ²) simetrik çan eğrisidir. Deneysel kurala göre gözlemlerin belirli oranları ortalama etrafındaki standart sapma aralıklarında yer alır.',
          formula: 'μ ± 1σ ≈ %68,26   |   μ ± 2σ ≈ %95,44   |   μ ± 3σ ≈ %99,74',
          bullets: [
            '<strong>Sağa (Pozitif) Çarpık:</strong> Uzun kuyruk sağdadır, çarpıklık &gt; 0 ve tipik olarak <em>x̄ &gt; Medyan</em> olur.',
            '<strong>Sola (Negatif) Çarpık:</strong> Uzun kuyruk soldadır, çarpıklık &lt; 0 ve tipik olarak <em>x̄ &lt; Medyan</em> olur.',
            '<strong>Basıklık (Kurtosis):</strong> Normal dağılımda artık basıklık ≈ 0’dır. Pozitif değer sivri ve kalın kuyruklu (leptokurtik), negatif değer basık dağılıma işaret eder.'
          ]
        },
        {
          heading: '3. Aykırı Değer İncelemesi (İST155 Ders 10)',
          body: 'Aykırı değerler ölçüm/veri giriş hatasından, örnekleme hatasından veya gerçek bir uç alt gruptan kaynaklanabilir. Otomatik silinmeden önce mutlaka grafikte incelenmelidir.',
          formula: 'Tukey Çitleri: [ Q₁ − 1,5·IQR ,  Q₃ + 1,5·IQR ]   |   Z-Skoru: | (xᵢ − x̄) / s | ≥ 3',
          table: {
            headers: ['Yöntem', 'Ölçüt / Kural', 'Ne Zaman Uygun?'],
            rows: [
              ['Kutu Grafiği (Tukey)', 'Q₁ − 1,5·IQR altı veya Q₃ + 1,5·IQR üstü', 'Çarpık verilerde en güvenilir genel kural'],
              ['Standart Z-Skoru', '|Z| ≥ 3 (bazı uygulamalarda |Z| ≥ 2)', 'Veri yaklaşık normal dağıldığında'],
              ['MAD / Sağlam Z', 'Medyan ve 1,4826·MAD tabanlı sapma', 'Çok sayıda uç değer bulunan küçük örneklemlerde']
            ]
          }
        }
      ],
      cases: [
        {
          id: 'desc-penguins',
          label: 'Palmer Penguenleri (body_mass_g)',
          sampleKey: 'penguins',
          goal: 'one_sample',
          vars: { y: 'body_mass_g', mu0: 4000 },
          alpha: 0.05,
          focusNote: 'Penguen vücut ağırlığı sağa çarpık olduğu için ortalama (≈ 4207 g) medyandan (4050 g) yüksektir; Shapiro–Wilk ve Q-Q grafiği normallik sapmasını açıkça gösterir.'
        },
        {
          id: 'desc-birthwt',
          label: 'Doğum Ağırlığı (birthwt)',
          sampleKey: 'birthwt',
          goal: 'one_sample',
          vars: { y: 'Dogum_Agirligi', mu0: 3000 },
          alpha: 0.05,
          focusNote: '189 bebeğin doğum ağırlığında dağılım oldukça simetriktir; referans değer μ₀ = 3000 g çizgisi ile konum ve aykırı değerler birlikte incelenebilir.'
        }
      ]
    },
    {
      id: 'mod-gva',
      order: 2,
      level: 'Başlangıç',
      duration: '20 dk',
      shortTitle: 'Grafiksel Veri Analizi (İST432)',
      title: 'Grafiksel Veri Analizi ve Doğru Grafik Seçimi',
      sources: ['İST432 GVA', 'İST347 Böl. 6'],
      summary: 'Anscombe ilkesi, katmanlı grafik mantığı (ggplot2), veri türüne göre grafik seçimi ve etkileşimli mini grafik laboratuvarı.',
      goals: [
        'Özet istatistiklere veya hipotez testlerine geçmeden önce veriyi görselleştirmenin neden zorunlu olduğunu kavramak.',
        'Sayısal ve kategorik değişken kombinasyonlarına göre en bilgi verici grafiği seçmek.',
        'Çubuk grafiklerinde 0 tabanı kuralı gibi temel görselleştirme ilkelerini uygulamak.'
      ],
      sections: [
        {
          heading: '1. Önce Veriye Bakın (Anscombe İlkesi)',
          body: 'İST347 ders notlarında vurgulandığı gibi aynı ortalama, standart sapma ve korelasyona sahip dört veri seti (Anscombe dörtlüsü) serpilme grafiğinde bambaşka örüntüler (doğrusalsızlık, aykırı değer, kaldıraç noktası) gösterebilir. Bu nedenle her testten önce grafik çizilir.',
          bullets: [
            '<strong>Katmanlı Mantık (ggplot2):</strong> Veri + estetik eşleme (<em>aes</em>) + geometrik nesne (<em>geom</em>) + ölçek ve başlık katmanları.',
            '<strong>Dürüst Eksen İlkesi:</strong> Çubuk ve lolipop grafiklerinde y-ekseni mutlaka <strong>0’dan başlamalıdır</strong>; aksi halde küçük farklar abartılı görünür.',
            '<strong>Aşırı Örtüşme (Overplotting):</strong> Büyük örneklemlerde kutu grafiği üzerine şeffaf <em>jitter</em> noktaları eklemek veya <em>keman (violin)</em> grafiği kullanmak dağılımı netleştirir.'
          ]
        },
        {
          heading: '2. Hangi Soruya Hangi Grafik?',
          body: 'Araştırma sorusu ve değişkenlerin ölçme düzeyi doğru grafik türünü belirler:',
          table: {
            headers: ['Veri Yapısı', 'Önerilen Grafik', 'Gösterdiği Bilgi'],
            rows: [
              ['1 Sayısal', 'Histogram + Normal Eğri, Q-Q', 'Çarpıklık, çok modluluk, normallik sapması'],
              ['1 Sayısal × Grup', 'Kutu + Jitter, Keman, Ort. + %95 GA', 'Merkez, yayılım, uç değer ve grup farkı'],
              ['2 Sayısal (± Grup)', 'Serpilme (Scatter) + Eğilim', 'İlişki yönü, doğrusallık ve alt grup kümeleri'],
              ['Çoklu Sayısal', 'Korelasyon Isı Haritası', 'Tüm ikili ilişkilerin tek bakışta özeti'],
              ['1 Kategorik', 'Çubuk / Lolipop (0 tabanlı)', 'Kategori frekansları ve yüzdeleri'],
              ['2 Kategorik', '%100 Yığılmış / Gruplanmış Çubuk', 'Gruplar arası oran farklılıkları']
            ]
          }
        }
      ],
      hasGvaLab: true,
      cases: [
        {
          id: 'gva-penguins',
          label: 'Penguen Yüzgeç–Ağırlık (Kruskal / ANOVA)',
          sampleKey: 'penguins',
          goal: 'compare_k_indep',
          vars: { y: 'flipper_length_mm', group: 'species' },
          alpha: 0.05,
          focusNote: 'Aşağıdaki grafik laboratuvarında aynı veri seti için Keman, Ortalama+%95 GA ve Gruplu Serpilme grafiklerini anında karşılaştırabilirsiniz.'
        },
        {
          id: 'gva-titanic',
          label: 'Titanic Sınıf × Hayatta Kalma',
          sampleKey: 'titanic',
          goal: 'categorical',
          vars: { rowVar: 'passengerClass', colVar: 'survived' },
          alpha: 0.05,
          focusNote: 'Kategorik değişkenlerde hem mutlak sayıları (gruplanmış çubuk) hem koşullu oranları (%100 yığılmış çubuk) incelemek sınıf etkisini netleştirir.'
        }
      ]
    },
    {
      id: 'mod-assumptions',
      order: 3,
      level: 'Başlangıç',
      duration: '15 dk',
      shortTitle: 'Normallik & Varyans Homojenliği',
      title: 'Normallik ve Varyans Homojenliği Denetimi',
      sources: ['İST155 Ders 9', 'İST347 Böl. 9.7 & 11.3'],
      summary: 'Shapiro–Wilk, Lilliefors, F testi, Bartlett ve Levene (medyan) testleriyle parametrik / parametrik olmayan yol seçimi.',
      goals: [
        'Normallik için Q-Q grafiği ile Shapiro–Wilk / Lilliefors testlerini birlikte değerlendirmek.',
        'Varyans homojenliğinde Bartlett ve Levene (Medyan / Brown–Forsythe) arasındaki farkı bilmek.',
        'Varsayım ihlalinde karar ağacının neden Welch veya parametrik olmayan teste geçtiğini görmek.'
      ],
      sections: [
        {
          heading: '1. Normallik Kontrolü: Görsel + Biçimsel',
          body: 'Varsayım testlerinde H₀ genellikle “varsayım sağlanır” yönündedir. Dolayısıyla <strong>p ≥ α</strong> olduğunda varsayım ihlali için kanıt yoktur; <strong>p &lt; α</strong> olduğunda ihlal tespit edilir.',
          bullets: [
            '<strong>Shapiro–Wilk (W):</strong> Özellikle küçük ve orta örneklemlerde gücü en yüksek normallik testidir (H₀: Veri normal dağılır).',
            '<strong>Lilliefors (Düzeltilmiş K-S):</strong> Ortalama ve standart sapma örneklemden tahmin edildiğinde kullanılan düzeltilmiş Kolmogorov–Smirnov testidir.',
            '<strong>Q-Q Grafiği Okuma:</strong> Noktalar 45° referans çizgisi üzerindeyse normaldir; S-şekli kalın/ince kuyruklara, yay/kavis ise çarpıklığa işaret eder.'
          ]
        },
        {
          heading: '2. Varyans Homojenliği (Eş-Varyanslılık)',
          body: 'Bağımsız grupların ortalamaları kıyaslanırken gruplar arası yayılımın benzer olup olmadığı sınanır (H₀: σ₁² = σ₂² = … = σₖ²).',
          table: {
            headers: ['Test', 'Grup Sayısı', 'Ne Zaman Esas Alınır?'],
            rows: [
              ['F Testi', '2 Grup', 'Her iki grup normal dağılıyorsa hızlı varyans oranı kontrolü'],
              ['Bartlett Testi', 'k ≥ 2 Grup', 'Normallik varsayımı sağlandığında güçlüdür; çarpıklığa duyarlıdır'],
              ['Levene (Medyan)', 'k ≥ 2 Grup', 'Brown–Forsythe uyarlaması; normallikten sapmaya karşı en dayanıklı test']
            ]
          }
        },
        {
          heading: '3. Örneklem Büyüklüğü Uyarısı',
          body: 'Çok büyük örneklemlerde (ör. n &gt; 200) Shapiro–Wilk ve Levene testleri pratikte önemsiz küçük sapmaları bile istatistiksel olarak anlamlı (p &lt; 0,05) bulabilir. Bu yüzden her zaman Q-Q grafiği ve grup kutu grafikleriyle birlikte karar verilmelidir.'
        }
      ],
      cases: [
        {
          id: 'asm-iris',
          label: 'Varsayımlar Sağlanıyor (iris — Sepal.Width)',
          sampleKey: 'iris',
          goal: 'compare_k_indep',
          vars: { y: 'Sepal.Width', group: 'Species' },
          alpha: 0.05,
          focusNote: 'Tüm türlerde Shapiro–Wilk p ≥ 0,05 ve varyanslar homojen olduğu için karar şeması doğrudan parametrik Tek Yönlü ANOVA + Tukey HSD yolunu seçer.'
        },
        {
          id: 'asm-insect',
          label: 'Varsayımlar İhlal (InsectSprays)',
          sampleKey: 'insectsprays',
          goal: 'compare_k_indep',
          vars: { y: 'count', group: 'spray' },
          alpha: 0.05,
          focusNote: 'Bazı ilaç gruplarında sayım verisi çarpık ve varyanslar belirgin biçimde farklı olduğundan sistem otomatik olarak Kruskal–Wallis H + Dunn dalına geçer.'
        }
      ]
    },
    {
      id: 'mod-two-sample',
      order: 4,
      level: 'Orta',
      duration: '20 dk',
      shortTitle: 'Tek & İki Örneklem Testleri',
      title: 'Hipotez Testi Mantığı, Tek ve İki Örneklem Testleri',
      sources: ['İST156 Ders 5–6', 'İST347 Böl. 11', 'İST377'],
      summary: 'H₀/H₁ kurulumu, I./II. tip hata, p-değeri yorumu, Student/Welch t, Mann–Whitney U ve eşleştirilmiş testler.',
      goals: [
        'Yokluk (H₀) ve seçenek (H₁) hipotezlerini kurup p-değerini ve etki büyüklüğünü doğru yorumlamak.',
        '2 bağımsız grupta Student t, Welch t ve Mann–Whitney U seçimini gerekçelendirmek.',
        'Bağımlı (önce–sonra) ölçümlerde fark serisinin (d = x₁ − x₂) normalliğine göre test seçmek.'
      ],
      sections: [
        {
          heading: '1. Hipotez Testinin Mantığı ve Hata Türleri',
          body: 'İstatistiksel çıkarsama, örneklem verisinden kitle parametresi hakkında olasılıklı karar verme sürecidir. p-değeri, H₀ doğru iken gözlenen ya da daha uç bir test istatistiği elde etme olasılığıdır; p &lt; α ise H₀ reddedilir.',
          table: {
            headers: ['Karar', 'H₀ Gerçekte Doğru', 'H₀ Gerçekte Yanlış'],
            rows: [
              ['H₀ Reddedilmedi', 'Doğru Karar (1 − α)', 'II. Tip Hata (β)'],
              ['H₀ Reddedildi', 'I. Tip Hata (α)', 'Doğru Karar / Testin Gücü (1 − β)']
            ]
          }
        },
        {
          heading: '2. Bağımsız vs Bağımlı İki Örneklem Testleri',
          bullets: [
            '<strong>2 Bağımsız Grup (Normal + Eşit Varyans):</strong> Student <em>t</em>-testi (<code>var.equal = TRUE</code>).',
            '<strong>2 Bağımsız Grup (Normal + Farklı Varyans):</strong> Welch <em>t</em>-testi (<code>var.equal = FALSE</code>; İST347’de güvenli varsayılan olarak önerilir).',
            '<strong>2 Bağımsız Grup (Normal Değil / Sıralı):</strong> Mann–Whitney <em>U</em> (Wilcoxon sıra toplamı) testi.',
            '<strong>2 Bağımlı / Eşleştirilmiş Ölçüm:</strong> Ham serilerin değil, <strong>farkların (dᵢ = x₁ᵢ − x₂ᵢ)</strong> normalliği sınanır. Normal ise Eşleştirilmiş <em>t</em>, değilse Wilcoxon İşaretli Sıra testi kullanılır.'
          ],
          formula: 'Cohen d = (x̄₁ − x̄₂) / s_p   |   Küçük: 0,20 · Orta: 0,50 · Büyük: 0,80'
        }
      ],
      cases: [
        {
          id: 'two-cats',
          label: '2 Bağımsız Grup (cats — Kalp Ağırlığı)',
          sampleKey: 'cats',
          goal: 'compare_2_indep',
          vars: { y: 'Hwt', group: 'Sex' },
          alpha: 0.05,
          focusNote: 'Erkek ve dişi kediler birbirinden bağımsız iki gruptur. Normallik ve varyans denetimi sonrası uygun iki örneklem testi otomatik seçilir.'
        },
        {
          id: 'two-sleep',
          label: '2 Bağımlı Ölçüm (sleep — Uyku İlacı)',
          sampleKey: 'sleep',
          goal: 'compare_2_paired',
          vars: { col1: 'Ilac_2', col2: 'Ilac_1' },
          alpha: 0.05,
          focusNote: 'Aynı 10 bireye iki farklı ilaç uygulanmıştır; değişim (slope) grafiği bireysel eğilimlerin tamamına yakınında artış olduğunu gösterir.'
        }
      ]
    },
    {
      id: 'mod-anova',
      order: 5,
      level: 'Orta',
      duration: '25 dk',
      shortTitle: 'ANOVA, Kruskal–Wallis & Post-Hoc',
      title: 'Varyans Analizi (ANOVA), Kruskal–Wallis ve Post-Hoc Testler',
      sources: ['İST347 Böl. 12', 'birthwt Uygulaması'],
      summary: 'Kareler toplamı ayrıştırması, aile-bazlı hata kontrolü, Tek Yönlü / Welch / İki Yönlü / Tekrarlı ANOVA ve Kruskal–Wallis.',
      goals: [
        'Üç veya daha fazla grubu karşılaştırırken neden ikili t-testleri yerine ANOVA yapıldığını açıklamak.',
        'Varsayım sonuçlarına göre Tukey HSD, Games–Howell ve Dunn post-hoc testlerini doğru eşleştirmek.',
        'İki yönlü ANOVA’da etkileşim (A × B) grafiğini yorumlamak.'
      ],
      sections: [
        {
          heading: '1. Neden İkili t-Testleri Değil de ANOVA?',
          body: 'k grup arasında m = k(k−1)/2 ikili karşılaştırma vardır. Her biri α = 0,05 düzeyinde ayrı ayrı yapıldığında en az bir yanlış red olasılığı hızla büyür (ör. 4 grupta 6 test → %26,5; 5 grupta 10 test → %40,1).',
          formula: 'Aile-Bazlı Hata = 1 − (1 − α)ᵐ   |   KT_Toplam = KT_GruplarArası + KT_Hata   |   η² = KT_GA / KT_T'
        },
        {
          heading: '2. 3+ Grup Karar Kuralı ve Post-Hoc Eşleşmesi',
          table: {
            headers: ['Koşul', 'Ana Test', 'Anlamlıysa Post-Hoc'],
            rows: [
              ['Bağımsız, Normal + Homojen Varyans', 'Tek Yönlü ANOVA (F)', 'Tukey HSD'],
              ['Bağımsız, Normal + Heterojen Varyans', 'Welch ANOVA (F*)', 'Games–Howell'],
              ['Bağımsız, Normal Değil / Sıralı', 'Kruskal–Wallis (H)', 'Dunn (Bonferroni / Holm)'],
              ['Bağımlı (Tekrarlı), Normal', 'Tekrarlı Ölçümler ANOVA', 'Bonferroni Eşleştirilmiş t'],
              ['Bağımlı (Tekrarlı), Normal Değil', 'Friedman S Testi', 'Eşleştirilmiş Wilcoxon'],
              ['2 Kategorik Faktör + Sayısal Y', 'İki Yönlü ANOVA (Tip II)', 'Etkileşim Grafiği + Hücre Ort.']
            ]
          }
        }
      ],
      cases: [
        {
          id: 'anova-birthwt',
          label: 'Tek Yönlü ANOVA (birthwt — Irk)',
          sampleKey: 'birthwt',
          goal: 'compare_k_indep',
          vars: { y: 'Dogum_Agirligi', group: 'Irk' },
          alpha: 0.05,
          focusNote: 'Tüm ırk gruplarında normallik ve homojenlik sağlandığında klasik Tek Yönlü ANOVA ve ardından Tukey HSD güven aralıkları grafiği üretilir.'
        },
        {
          id: 'anova-penguins',
          label: 'Kruskal–Wallis + Dunn (penguins)',
          sampleKey: 'penguins',
          goal: 'compare_k_indep',
          vars: { y: 'body_mass_g', group: 'species' },
          alpha: 0.05,
          focusNote: 'Normallik varsayımı sağlanmadığında Kruskal–Wallis H testi ve Bonferroni/Holm düzeltmeli Dunn post-hoc karşılaştırmaları devreye girer.'
        },
        {
          id: 'anova-tooth',
          label: 'İki Yönlü ANOVA (ToothGrowth)',
          sampleKey: 'toothgrowth',
          goal: 'two_way_anova',
          vars: { y: 'Dis_Uzunlugu', factorA: 'Takviye', factorB: 'Doz' },
          alpha: 0.05,
          focusNote: 'Takviye türü (OJ/VC) ile Doz (0,5/1/2) arasındaki etkileşim çizgilerinin paralel olmaması etkileşim etkisini görselleştirir.'
        },
        {
          id: 'anova-repeated',
          label: 'Tekrarlı Ölçümler (Ön–Ara–Son Test)',
          sampleKey: 'repeated',
          goal: 'compare_k_paired',
          vars: { cols: ['On_Test', 'Ara_Test', 'Son_Test'] },
          alpha: 0.05,
          focusNote: 'Aynı 15 öğrencinin 3 farklı zamandaki sınav puanları bağımlı ölçüm yapısına sahiptir; normalliğe göre Tekrarlı ANOVA veya Friedman uygulanır.'
        }
      ]
    },
    {
      id: 'mod-categorical',
      order: 6,
      level: 'Orta',
      duration: '18 dk',
      shortTitle: 'Ki-Kare & Fisher Kesin Testi',
      title: 'Kategorik Veri Analizi: Ki-Kare ve Fisher Kesin Testi',
      sources: ['İST347 Böl. 7.5 & 11.9', 'İST373', 'İST377'],
      summary: 'Çapraz tablolar, beklenen frekanslar, Cochran kuralı, Fisher kesin testi, McNemar ve Cramér V / Odds Oranı.',
      goals: [
        'İki kategorik değişkenin bağımsızlık hipotezini ve beklenen frekans (Eᵢⱼ) hesabını kavramak.',
        'Cochran kuralı bozulduğunda neden Fisher Kesin Testine geçildiğini bilmek.',
        'Ki-kare anlamlılığını Cramér V veya Odds Oranı ile yorumlamak.'
      ],
      sections: [
        {
          heading: '1. Beklenen Frekanslar ve Pearson Ki-Kare',
          body: 'Bağımsızlık altında bir hücrenin beklenen frekansı, satır ve sütun toplamlarının çarpımının genel toplama bölümüyle bulunur. Gözlenen ve beklenen frekanslar arasındaki fark büyüdükçe χ² istatistiği artar.',
          formula: 'Eᵢⱼ = (Satırᵢ × Sütunⱼ) / N   |   χ² = Σ [ (Oᵢⱼ − Eᵢⱼ)² / Eᵢⱼ ]   |   sd = (r − 1)(c − 1)'
        },
        {
          heading: '2. Cochran Kuralı, Yates ve Fisher Kesin Testi',
          bullets: [
            '<strong>Cochran Kuralı:</strong> Hiçbir hücrede <em>Eᵢⱼ &lt; 1</em> olmamalı ve <em>Eᵢⱼ &lt; 5</em> olan hücrelerin oranı <strong>%20’yi aşmamalıdır</strong>.',
            '<strong>Fisher Kesin Testi:</strong> Cochran kuralı bozulduğunda veya küçük örneklemli 2×2 tablolarda olasılıklar hipergeometrik dağılımla tam hesaplanır.',
            '<strong>McNemar Testi:</strong> Aynı bireylerin önce/sonra iki ikili (Evet/Hayır) ölçümünü karşılaştırırken kullanılır.',
            '<strong>Etki Büyüklüğü:</strong> Büyük N’de küçük ilişkiler bile anlamlı çıkabilir; ilişkinin gücü <strong>Cramér V</strong> (0–1) ve 2×2 tablolarda <strong>Odds Oranı (OR)</strong> ile raporlanır.'
          ]
        }
      ],
      cases: [
        {
          id: 'cat-titanic',
          label: 'Titanic Sınıf × Hayatta Kalma',
          sampleKey: 'titanic',
          goal: 'categorical',
          vars: { rowVar: 'passengerClass', colVar: 'survived' },
          alpha: 0.05,
          focusNote: '1046 yolcuda kamara sınıfı ile hayatta kalma durumu arasındaki bağımsızlık testi ve çapraz tablo çubuk grafiği üretilir.'
        },
        {
          id: 'cat-birthwt',
          label: 'Sigara × Düşük Doğum Ağırlığı (2×2)',
          sampleKey: 'birthwt',
          goal: 'categorical',
          vars: { rowVar: 'Sigara', colVar: 'Dusuk_Agirlik' },
          alpha: 0.05,
          focusNote: '2×2 tabloda hem Ki-Kare (Yates/Pearson) hem de Odds Oranı (OR) üzerinden sigara içme riskinin yorumunu görebilirsiniz.'
        }
      ]
    },
    {
      id: 'mod-regression',
      order: 7,
      level: 'İleri',
      duration: '25 dk',
      shortTitle: 'Korelasyon & Regresyon',
      title: 'Korelasyon ve Doğrusal / Lojistik Regresyon',
      sources: ['İST156 Ders 7–8', 'İST347 Böl. 13'],
      summary: 'Pearson, Spearman, Kendall korelasyonu; EKK ile basit/çoklu doğrusal regresyon, artık tanısı ve ikili lojistik regresyon.',
      goals: [
        'Pearson r, Spearman rₛ ve Kendall τ_b katsayılarını doğru veri koşullarında seçmek.',
        'Basit regresyonda eğim, kesişim, R², güven bandı ve kestirim bandı farkını yorumlamak.',
        'Artık grafiklerinden doğrusallık ve eş-varyanslılık varsayımlarını denetlemek; ikili Y’de lojistik regresyonu okumak.'
      ],
      sections: [
        {
          heading: '1. Korelasyon Katsayıları',
          body: 'Korelasyon ilişkinin yönünü ve gücünü (−1 ile +1 arası) ölçer; <strong>korelasyon nedensellik anlamına gelmez</strong>.',
          table: {
            headers: ['Katsayı', 'Varsayım / Ölçek', 'Güçlü Yönü'],
            rows: [
              ['Pearson (r)', 'Çift değişkenli normal, doğrusal, aykırı değer yok', 'En yüksek istatistiksel güç'],
              ['Spearman (rₛ)', 'Sıra (rank) tabanlı, monoton ilişki', 'Çarpıklık ve uç değerlere dayanıklı'],
              ['Kendall (τ_b)', 'Uyumlu/uyumsuz çift oranları', 'Küçük örneklem ve bol eşit (tie) değerde iyi']
            ]
          }
        },
        {
          heading: '2. Basit, Çoklu ve Lojistik Regresyon',
          formula: 'Y = β₀ + β₁X + ε   |   Lojistik: ln[ p / (1−p) ] = β₀ + β₁X₁ + … + βₖXₖ  (OR = e^β)',
          bullets: [
            '<strong>En Küçük Kareler (EKK):</strong> Artık kareler toplamı Σ(yᵢ − ŷᵢ)² değerini en küçükleyen β̂₀ ve β̂₁ tahminlerini bulur.',
            '<strong>Güven vs Kestirim Bandı:</strong> Güven bandı (dar) verilen X’te <em>ortalama</em> Y’yi; kestirim bandı (geniş) <em>tek bir yeni gözlemi</em> kapsar.',
            '<strong>Artık Analizi:</strong> Artıklar vs Tahminler grafiğinde rastgele bulut (huni/eğri yok) ve Artık Q-Q grafiğinde doğrusallık aranır.'
          ]
        }
      ],
      cases: [
        {
          id: 'reg-worms',
          label: 'Basit Regresyon (worms — İST347)',
          sampleKey: 'worms',
          goal: 'simple_regression',
          vars: { x: 'Toprak_pH', y: 'Solucan_Yogunlugu' },
          alpha: 0.05,
          focusNote: 'İST347 Bölüm 13.5’teki klasik worms örneği: Toprak pH düzeyinin solucan yoğunluğu üzerindeki doğrusal etkisi, %95 güven/kestirim bantları ve artık tanısı.'
        },
        {
          id: 'reg-wine',
          label: 'Korelasyon (winequality — Alkol × Kalite)',
          sampleKey: 'wine',
          goal: 'correlation',
          vars: { x: 'Alkol', y: 'Kalite_Puani' },
          alpha: 0.05,
          focusNote: 'Kalite puanı kesikli/sıralı eğilim gösterdiğinden sistem normallik kontrolüyle Pearson ve Spearman sonuçlarını yan yana kıyaslar.'
        },
        {
          id: 'reg-pima',
          label: 'İkili Lojistik Regresyon (Pima Diyabet)',
          sampleKey: 'pima',
          goal: 'multiple_regression',
          vars: { y: 'type', cols: ['glu', 'bmi', 'age', 'ped'] },
          alpha: 0.05,
          focusNote: 'Bağımlı değişken ikili (Yes/No) olduğunda sistem otomatik olarak Lojistik Regresyon (GLM) seçer ve her açıklayıcı için Odds Oranlarını (OR) raporlar.'
        }
      ]
    },
    {
      id: 'mod-multivariate',
      order: 8,
      level: 'İleri',
      duration: '25 dk',
      shortTitle: 'PCA, MANOVA & Kümeleme',
      title: 'Çok Değişkenli Çözümleme: PCA, MANOVA ve Kümeleme',
      sources: ['Çok Değişkenli Çözümleme', 'İST432'],
      summary: 'Boyut indirgeme (Scree + Biplot), çoklu yanıt grup testi (Wilks Λ / Pillai) ve K-Means / Ward dendrogram kümeleme.',
      goals: [
        'Korelasyon matrisi üzerinden Temel Bileşenler Analizi (PCA) özdeğerlerini ve Biplot oklarını yorumlamak.',
        'Birden fazla bağımlı değişken varken ayrı ANOVA’lar yerine neden MANOVA yapıldığını açıklamak.',
        'K-Means ve Ward hiyerarşik kümeleme dendrogramının keşifsel kullanımını kavramak.'
      ],
      sections: [
        {
          heading: '1. Üç Temel Çok Değişkenli Yaklaşım',
          table: {
            headers: ['Yöntem', 'Amaç', 'Temel Çıktı / Kriter'],
            rows: [
              ['PCA (Temel Bileşenler)', 'Boyut indirgeme ve değişken yapısı', 'Özdeğerler (Kaiser λ &gt; 1), Açıklanan % Varyans, Scree &amp; Biplot'],
              ['Hotelling T² / MANOVA', 'Gruplar arası ortalama vektör farkı', 'Wilks Λ, Pillai izi, yaklaşık F ve p-değeri'],
              ['Kümeleme (K-Means / Ward)', 'Etiketsiz benzer gözlem gruplama', 'Standartlaştırılmış uzaklık, küme profilleri, Dendrogram']
            ]
          }
        },
        {
          heading: '2. Ölçekleme (Standardizasyon) Gerekliliği',
          body: 'Farklı birimlerdeki değişkenler (ör. nüfus yüzdesi ve saldırı oranı) aynı analizde kullanıldığında büyük varyanslı değişken sonucu domine eder. Bu nedenle PCA ve kümeleme öncesinde değişkenler Z-standartlaştırmasına (ortalama = 0, ss = 1) tabi tutulur.'
        }
      ],
      cases: [
        {
          id: 'mv-pca',
          label: 'PCA (USArrests — Scree & Biplot)',
          sampleKey: 'usarrests',
          goal: 'multivariate',
          vars: { cols: ['Murder', 'Assault', 'UrbanPop', 'Rape'], group: '(Yok)', mvMode: 'pca', kClusters: 3 },
          alpha: 0.05,
          focusNote: 'ABD eyaletlerindeki 4 suç/nüfus değişkeninin 2 temel bileşende nasıl özetlendiğini Scree ve Biplot üzerinde inceleyin.'
        },
        {
          id: 'mv-manova',
          label: 'MANOVA (crabs — Wilks Λ)',
          sampleKey: 'crabs',
          goal: 'multivariate',
          vars: { cols: ['FL', 'RW', 'CL', 'CW', 'BD'], group: 'sp', mvMode: 'manova', kClusters: 2 },
          alpha: 0.05,
          focusNote: '200 yengeçte 5 morfolojik ölçümün iki tür (B/O) arasında eşzamanlı olarak farklılaşıp farklılaşmadığını sınar.'
        },
        {
          id: 'mv-cluster',
          label: 'Kümeleme (USArrests — Dendrogram)',
          sampleKey: 'usarrests',
          goal: 'multivariate',
          vars: { cols: ['Murder', 'Assault', 'UrbanPop', 'Rape'], group: '(Yok)', mvMode: 'clustering', kClusters: 3 },
          alpha: 0.05,
          focusNote: 'Standartlaştırılmış uzaklıklar üzerinden Ward hiyerarşik kümeleme dendrogramı ve K-Means küme dağılımı oluşturulur.'
        }
      ]
    }
  ];

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function runCaseAnalysis(caseObj, alphaOverride) {
    const s = samples[caseObj.sampleKey];
    if (!s) throw new Error('Örnek veri bulunamadı: ' + caseObj.sampleKey);
    const profiles = profiler.profileDataset(s.headers, s.rows);
    const cfg = {
      datasetName: s.title,
      rows: s.rows,
      profiles,
      goal: caseObj.goal,
      vars: JSON.parse(JSON.stringify(caseObj.vars)),
      alpha: alphaOverride || caseObj.alpha || 0.05,
      alternative: 'two.sided',
      overrideTest: null,
      postHocAdjust: 'bonferroni'
    };
    const analysis = decision.runAnalysis(cfg);
    const explained = interpreter.explain(analysis);
    const rc = rCode.generate(analysis, cfg);
    const pyc = typeof rCode.generatePython === 'function' ? rCode.generatePython(analysis, cfg) : '';
    let figs = report.collectCharts(analysis);
    if (!figs.length) {
      // Lojistik regresyon ve MANOVA gibi ek varsayılan grafiği olmayan örnekler için bağlamsal grafikler
      try {
        if (caseObj.goal === 'multiple_regression' && caseObj.vars.y && caseObj.vars.cols && caseObj.vars.cols[0]) {
          const b1 = charts.buildCustomChart({ type: 'boxplot', y: caseObj.vars.cols[0], group: caseObj.vars.y }, s.rows, profiles);
          figs.push({ key: 'edu_bp', caption: `${caseObj.vars.y} gruplarına göre ${caseObj.vars.cols[0]} dağılımı`, svg: b1.svg });
          if (caseObj.vars.cols.length >= 2) {
            const b2 = charts.buildCustomChart({ type: 'heatmap', cols: caseObj.vars.cols.slice(0, 5), method: 'pearson' }, s.rows, profiles);
            figs.push({ key: 'edu_hm', caption: `Açıklayıcı değişkenler korelasyon ısı haritası`, svg: b2.svg });
          }
        } else if (caseObj.goal === 'multivariate' && caseObj.vars.cols && caseObj.vars.cols.length >= 2) {
          const b1 = charts.buildCustomChart({ type: 'scatter', x: caseObj.vars.cols[0], y: caseObj.vars.cols[1], group: caseObj.vars.group || '(Yok)' }, s.rows, profiles);
          figs.push({ key: 'edu_sc', caption: `${caseObj.vars.group || 'Grup'} ayrımında ${caseObj.vars.cols[0]} vs ${caseObj.vars.cols[1]}`, svg: b1.svg });
          const b2 = charts.buildCustomChart({ type: 'heatmap', cols: caseObj.vars.cols.slice(0, 5), method: 'pearson' }, s.rows, profiles);
          figs.push({ key: 'edu_hm', caption: `Çok değişkenli korelasyon matrisi`, svg: b2.svg });
        }
      } catch {}
    }
    return { sample: s, profiles, config: cfg, analysis, explained, rCode: rc, pyCode: pyc, figs };
  }

  function initEducation(callbacks) {
    callbacks = callbacks || {};
    const navEl = document.getElementById('eduNavList');
    const searchEl = document.getElementById('eduSearchInput');
    const contentEl = document.getElementById('eduContentContainer');
    if (!navEl || !contentEl) return { openModule() {} };

    const eduState = {
      moduleId: MODULES[0].id,
      caseIdx: 0,
      alpha: 0.05,
      showFlowchart: true,
      gvaSample: 'penguins',
      gvaType: 'violin',
      gvaCodeLang: 'r',
      demoCodeLang: 'r',
      filter: ''
    };

    function renderNav() {
      const q = (eduState.filter || '').toLocaleLowerCase('tr-TR').trim();
      const filtered = MODULES.filter(m => {
        if (!q) return true;
        const hay = `${m.title} ${m.shortTitle} ${m.summary} ${m.sources.join(' ')}`.toLocaleLowerCase('tr-TR');
        return hay.includes(q);
      });
      if (!filtered.length) {
        navEl.innerHTML = `<div style="font-size:12px;color:var(--text-soft);padding:12px;">Aramanızla eşleşen modül bulunamadı.</div>`;
        return;
      }
      const st = globalThis.IAYB && globalThis.IAYB.storage;
      navEl.innerHTML = filtered.map(m => {
        const isFav = Boolean(st && st.isFavorite('education', m.id));
        return `
        <div class="edu-nav-item ${m.id === eduState.moduleId ? 'active' : ''}" role="button" tabindex="0" data-mod-id="${m.id}">
          <span class="edu-nav-num">${m.order}</span>
          <span class="edu-nav-meta">
            <strong>${esc(m.shortTitle)}</strong>
            <small>${esc(m.level || 'Orta')} · ${esc(m.duration || '20 dk')} · ${esc(m.sources[0] || '')}</small>
          </span>
          <button type="button" class="fav-star-btn ${isFav ? 'is-fav' : ''}" data-fav-edu="${esc(m.id)}" aria-pressed="${isFav ? 'true' : 'false'}" aria-label="${esc(m.shortTitle)} favorilere ${isFav ? 'çıkar' : 'ekle'}" title="${isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}" style="margin-left:auto;flex-shrink:0;">${isFav ? '★' : '☆'}</button>
        </div>
      `;
      }).join('');
      navEl.querySelectorAll('[data-fav-edu]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const mid = btn.dataset.favEdu;
          const m = MODULES.find(x => x.id === mid);
          if (!st || !m) return;
          const added = st.toggleFavorite('education', mid, { title: m.shortTitle, subtitle: m.sources.join(' · ') });
          if (typeof globalThis.IAYB.showToast === 'function') {
            globalThis.IAYB.showToast(added ? `"${m.shortTitle}" favorilere eklendi` : `"${m.shortTitle}" favorilerden çıkarıldı`);
          }
          renderNav();
          renderModule();
        });
      });
      navEl.querySelectorAll('.edu-nav-item').forEach(btn => {
        btn.addEventListener('click', () => openModule(btn.dataset.modId, { pushHistory: true }));
        btn.addEventListener('keydown', e => {
          if (e.target.closest('.fav-star-btn')) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModule(btn.dataset.modId, { pushHistory: true }); }
        });
      });
    }

    function renderSectionBlock(sec, idx) {
      const bullets = sec.bullets && sec.bullets.length
        ? `<ul class="edu-bullets">${sec.bullets.map(b => `<li>${b}</li>`).join('')}</ul>` : '';
      const formula = sec.formula ? `<div class="edu-formula">${esc(sec.formula)}</div>` : '';
      const tbl = sec.table
        ? `<div class="table-wrap" style="margin-top:10px;"><table><thead><tr>${sec.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map(r => `<tr>${r.map(c => `<td style="white-space:normal;">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
      return `<div class="edu-sec-card" id="edu-sec-${idx}">
        <h3>${esc(sec.heading)}</h3>
        ${sec.body ? `<p>${sec.body}</p>` : ''}
        ${formula}${bullets}${tbl}
      </div>`;
    }

    function renderGvaLab() {
      const s = samples[eduState.gvaSample] || samples.penguins;
      const profs = profiler.profileDataset(s.headers, s.rows);
      const nums = profs.filter(p => p.isNumeric && !p.isIdLike).map(p => p.name);
      const cats = profs.filter(p => p.nUnique >= 2 && p.nUnique <= 12).map(p => p.name);
      let svg = '';
      let rSnippet = '';
      let pySnippet = '';
      let gvaMeta = { desc: '', recommendedData: '' };
      try {
        let spec = { type: eduState.gvaType };
        if (eduState.gvaType === 'histogram' || eduState.gvaType === 'qq') spec.y = nums[0];
        else if (eduState.gvaType === 'boxplot' || eduState.gvaType === 'violin' || eduState.gvaType === 'meanci') {
          spec.y = nums[0]; spec.group = cats[0] || '(Yok)';
        } else if (eduState.gvaType === 'scatter') {
          spec.x = nums[0]; spec.y = nums[1] || nums[0]; spec.group = cats[0] || '(Yok)';
        } else if (eduState.gvaType === 'heatmap') {
          spec.cols = nums.slice(0, 5); spec.method = 'pearson';
        } else if (eduState.gvaType === 'bar' || eduState.gvaType === 'lollipop') {
          spec.cat1 = cats[0] || s.headers[0];
        } else if (eduState.gvaType === 'stacked_bar') {
          spec.cat1 = cats[0] || s.headers[0]; spec.cat2 = cats[1] || cats[0] || s.headers[0];
        }
        const built = charts.buildCustomChart(spec, s.rows, profs);
        svg = built.svg;
        rSnippet = built.rCode || '';
        pySnippet = built.pyCode || '';
        gvaMeta = { desc: built.desc || built.defaultCaption || '', recommendedData: built.recommendedData || 'Tablosal Veri' };
      } catch (err) {
        svg = `<div style="padding:20px;color:var(--danger);font-size:12.5px;">Bu grafik türü seçilen veri için uygun değil: ${esc(err.message)}</div>`;
      }
      const gvaSnippet = eduState.gvaCodeLang === 'py' ? pySnippet : rSnippet;
      return `<div class="card edu-lab-card" id="edu-gva-lab">
        <div class="card-header">
          <h3 class="card-title">Etkileşimli Grafik Laboratuvarı</h3>
          <span class="badge badge-info">İST432 · Canlı SVG</span>
        </div>
        <div class="row-2" style="margin-bottom:12px;">
          <div class="field" style="margin:0;">
            <label for="eduGvaSample">Örnek Veri Seti</label>
            <select id="eduGvaSample">
              <option value="penguins" ${eduState.gvaSample === 'penguins' ? 'selected' : ''}>Palmer Penguenleri (penguins)</option>
              <option value="birthwt" ${eduState.gvaSample === 'birthwt' ? 'selected' : ''}>Doğum Ağırlığı (birthwt)</option>
              <option value="iris" ${eduState.gvaSample === 'iris' ? 'selected' : ''}>Iris Çiçek Ölçümleri (iris)</option>
              <option value="titanic" ${eduState.gvaSample === 'titanic' ? 'selected' : ''}>Titanic Yolcuları (titanic)</option>
              <option value="wine" ${eduState.gvaSample === 'wine' ? 'selected' : ''}>Şarap Kalitesi (winequality)</option>
            </select>
          </div>
          <div class="field" style="margin:0;">
            <label for="eduGvaType">Grafik Türü</label>
            <select id="eduGvaType">
              ${charts.CUSTOM_CHART_TYPES.map(ct => `<option value="${ct.id}" ${eduState.gvaType === ct.id ? 'selected' : ''}>${esc(ct.label)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="chart-card">${svg}${gvaMeta.desc ? `<div class="chart-meta-box"><div><strong>Açıklama:</strong> ${esc(gvaMeta.desc)}</div><div><strong>Önerilen Veri Türü:</strong> ${esc(gvaMeta.recommendedData)}</div></div>` : ''}</div>
        ${gvaSnippet ? `<div style="margin-top:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:11.5px;color:var(--text-muted);">${eduState.gvaCodeLang === 'py' ? 'Python Karşılığı:' : 'R Karşılığı:'}</strong>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="k-pill ${eduState.gvaCodeLang === 'r' ? 'active' : ''}" data-edu-gva-lang="r">R</button>
              <button type="button" class="k-pill ${eduState.gvaCodeLang === 'py' ? 'active' : ''}" data-edu-gva-lang="py">Python</button>
              <button type="button" class="code-copy-btn" id="btnEduCopyGva">Kopyala</button>
            </div>
          </div>
          <pre class="code-block" id="eduGvaCodeOutput" style="margin-top:5px;padding:10px 13px;font-size:11.6px;">${esc(gvaSnippet)}</pre>
        </div>` : ''}
      </div>`;
    }

    function renderModule() {
      const mod = MODULES.find(m => m.id === eduState.moduleId) || MODULES[0];
      const safeIdx = Math.max(0, Math.min(mod.cases.length - 1, eduState.caseIdx));
      const activeCase = mod.cases[safeIdx];
      let run;
      try {
        run = runCaseAnalysis(activeCase, eduState.alpha);
      } catch (err) {
        contentEl.innerHTML = `<div class="error-box">Örnek analiz hesaplanamadı: ${esc(err.message)}</div>`;
        return;
      }

      const an = run.analysis;
      const res = an.result;
      const exp = run.explained;

      // Varsayım kısa özeti tablosu
      let assumpHtml = '';
      if (an.assumptions.normality && an.assumptions.normality.length) {
        assumpHtml += `<div class="table-wrap" style="margin:10px 0;"><table><thead><tr><th>Grup / Seri</th><th class="num">n</th><th class="num">Shapiro–Wilk W</th><th class="num">p-değeri</th><th>Karar</th></tr></thead><tbody>${an.assumptions.normality.map(r => `<tr><td><strong>${esc(r.group)}</strong></td><td class="num">${r.n}</td><td class="num">${dist.fmtTR(r.W, 4)}</td><td class="num">${dist.fmtP(r.p)}</td><td>${r.passed === true ? '<span class="badge badge-ok">Normal</span>' : r.passed === false ? '<span class="badge badge-fail">Normal Değil</span>' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
      }
      if (an.assumptions.variance && an.assumptions.variance.length) {
        assumpHtml += `<div class="table-wrap" style="margin:10px 0;"><table><thead><tr><th>Varyans Testi</th><th class="num">İstatistik</th><th class="num">p-değeri</th><th>Karar</th></tr></thead><tbody>${an.assumptions.variance.map(v => `<tr class="${v.isPrimary ? 'sig-row' : ''}"><td><strong>${esc(v.test)}</strong></td><td class="num">${dist.fmtTR(v.F !== undefined ? v.F : v.statistic, 3)}</td><td class="num">${dist.fmtP(v.p)}</td><td>${v.passed === true ? '<span class="badge badge-ok">Homojen</span>' : v.passed === false ? '<span class="badge badge-fail">Homojen Değil</span>' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
      }
      if (an.assumptions.contingency) {
        assumpHtml += `<div class="callout ${an.assumptions.contingency.passed ? '' : 'callout-warn'}"><p>${esc(an.assumptions.contingency.note)}</p></div>`;
      }

      const modIdx = MODULES.findIndex(m => m.id === mod.id);
      const prevMod = modIdx > 0 ? MODULES[modIdx - 1] : null;
      const nextMod = modIdx < MODULES.length - 1 ? MODULES[modIdx + 1] : null;

      // Görsel karar şeması (açık/kapalı)
      const fcHtml = eduState.showFlowchart
        ? `<div class="flowchart-wrap" style="margin-top:10px;">${flowchart.renderSVG(an.treeId, an.activePath, an.activeTestId)}</div>`
        : '';

      // Ek grafikler (sayısal betimsel özet varsa histogram/qq/boxplot da garantile)
      const chartCardsHtml = run.figs.length
        ? `<div class="charts-grid">${run.figs.slice(0, 4).map(f => `<div class="chart-card">${f.svg}<div class="edu-fig-cap">${esc(f.caption)}</div><div class="chart-meta-box"><div><strong>Açıklama:</strong> ${esc(f.desc || f.caption)}</div><div><strong>Önerilen Veri Türü:</strong> ${esc(f.recommendedData || 'Tablosal Veri')}</div></div></div>`).join('')}</div>`
        : `<div class="callout"><p>Bu örnek için üretilecek grafik bulunamadı.</p></div>`;

      const stEdu = globalThis.IAYB && globalThis.IAYB.storage;
      const modIsFav = Boolean(stEdu && stEdu.isFavorite('education', mod.id));

      contentEl.innerHTML = `
        <div class="edu-hero">
          <div class="edu-source-row" style="align-items:center;">
            <span class="badge badge-primary">Modül ${mod.order} / ${MODULES.length}</span>
            <span class="edu-lvl-badge" data-level="${esc(mod.level || 'Orta')}">${esc(mod.level || 'Orta')} · ${esc(mod.duration || '20 dk')}</span>
            ${mod.sources.map(src => `<span class="badge badge-info">${esc(src)}</span>`).join('')}
            <button type="button" class="btn btn-sm fav-edu-head-btn ${modIsFav ? 'is-fav' : ''}" id="btnEduFavModule" aria-pressed="${modIsFav ? 'true' : 'false'}" style="margin-left:auto;">${modIsFav ? '★ Favorilerde' : '☆ Modülü Favorile'}</button>
          </div>
          <h2>${esc(mod.title)}</h2>
          <p>${esc(mod.summary)}</p>
          <div class="edu-goals" id="edu-goals">
            <strong>Öğrenme Hedefleri</strong>
            <ul>${mod.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="edu-sections-grid">
          ${mod.sections.map((s, idx) => renderSectionBlock(s, idx)).join('')}
        </div>

        ${mod.hasGvaLab ? renderGvaLab() : ''}

        <div class="card edu-demo-card" id="edu-live-demo">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <h3 class="card-title">Canlı Örnek Üzerinden Grafikler ve Test Uygulaması</h3>
              <div style="font-size:11.8px;color:var(--text-soft);margin-top:2px;">Gerçek hesaplama motoru üzerinde çalışır; değerler R çıktılarıyla birebir uyumludur.</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <label for="eduAlphaSelect" style="font-size:11.5px;font-weight:700;color:var(--text-muted);">α:</label>
              <select id="eduAlphaSelect" class="cs-compact-src" style="width:104px;">
                <option value="0.01" ${eduState.alpha === 0.01 ? 'selected' : ''}>0,01 (%1)</option>
                <option value="0.05" ${eduState.alpha === 0.05 ? 'selected' : ''}>0,05 (%5)</option>
                <option value="0.10" ${eduState.alpha === 0.10 ? 'selected' : ''}>0,10 (%10)</option>
              </select>
            </div>
          </div>

          <div class="edu-case-tabs" role="tablist">
            ${mod.cases.map((c, idx) => `<button type="button" class="edu-case-btn ${idx === safeIdx ? 'active' : ''}" data-cidx="${idx}">${esc(c.label)}</button>`).join('')}
          </div>

          <div class="callout" style="margin:10px 0;">
            <h4>Örnek Odak Noktası — ${esc(run.sample.title)} (${run.sample.rows.length} gözlem)</h4>
            <p>${esc(activeCase.focusNote)}</p>
          </div>

          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Seçilen Yöntem</div><div class="kpi-val" style="font-size:15.5px;">${esc(res.name)}</div><div class="kpi-sub">${esc(exp.verdictBadge)}</div></div>
            <div class="kpi-box"><div class="kpi-label">${esc(res.statisticLabel)}</div><div class="kpi-val">${dist.fmtTR(res.statistic, 3)}</div><div class="kpi-sub">${res.df !== null && res.df !== undefined ? `sd = ${typeof res.df === 'number' ? dist.fmtTR(res.df, Number.isInteger(res.df) ? 0 : 2) : esc(res.df)}` : 'Çok değişkenli'}</div></div>
            <div class="kpi-box"><div class="kpi-label">p-Değeri</div><div class="kpi-val" style="color:${res.reject === true ? 'var(--ok)' : res.reject === false ? 'var(--warn)' : 'inherit'};">${res.p !== null && res.p !== undefined ? dist.fmtP(res.p) : '—'}</div><div class="kpi-sub">${res.p !== null && res.p !== undefined ? `α = ${dist.fmtTR(eduState.alpha, 2)} (${dist.fmtSigStars(res.p)})` : 'Keşifsel'}</div></div>
            ${res.effectSize ? `<div class="kpi-box"><div class="kpi-label">${esc(res.effectSize.name)}</div><div class="kpi-val">${dist.fmtTR(res.effectSize.value, 3)}</div><div class="kpi-sub">${esc(res.effectSize.interpretation)}</div></div>` : ''}
          </div>

          <div class="edu-action-row">
            <button type="button" class="btn btn-primary" id="btnEduOpenAnalysis">Bu Örneği Analiz Sayfasında Aç</button>
            <button type="button" class="btn btn-teal" id="btnEduAddReport">Bu Örneği Rapor Sayfasına Aktar</button>
            <button type="button" class="btn btn-sm" id="btnEduToggleFC">${eduState.showFlowchart ? 'Karar Şemasını Gizle' : 'Karar Şemasını Göster'}</button>
          </div>

          ${fcHtml}

          ${assumpHtml ? `<h4 class="edu-subhead">Varsayım Denetim Özeti</h4>${assumpHtml}` : ''}

          <h4 class="edu-subhead" id="edu-demo-charts">Örnek Grafikler</h4>
          ${chartCardsHtml}

          <div class="callout callout-academic" style="margin-top:14px;">
            <h4>Örnek Akademik Rapor Yorumu</h4>
            <p>${esc(exp.academicSentence)}</p>
          </div>

          <div style="margin-top:12px;" id="edu-demo-rcode">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:12.5px;color:var(--text-muted);">Birebir Uyumlu ${eduState.demoCodeLang === 'py' ? 'Python' : 'R'} Kodu</strong>
              <div style="display:flex;gap:6px;align-items:center;">
                <button type="button" class="k-pill ${eduState.demoCodeLang === 'r' ? 'active' : ''}" data-edu-demo-lang="r">R Kodu</button>
                <button type="button" class="k-pill ${eduState.demoCodeLang === 'py' ? 'active' : ''}" data-edu-demo-lang="py">Python Kodu</button>
                <button type="button" class="btn btn-sm" id="btnEduCopyR">Kodu Kopyala</button>
              </div>
            </div>
            <pre class="code-block" style="font-size:11.6px;max-height:240px;">${esc(eduState.demoCodeLang === 'py' ? run.pyCode : run.rCode)}</pre>
          </div>
        </div>

        <div class="edu-pager">
          ${prevMod ? `<button type="button" class="btn" id="btnEduPrev">← ${esc(prevMod.shortTitle)}</button>` : '<span></span>'}
          ${nextMod ? `<button type="button" class="btn" id="btnEduNext">${esc(nextMod.shortTitle)} →</button>` : '<span></span>'}
        </div>
      `;

      // Olay bağlama
      const eduFavHead = document.getElementById('btnEduFavModule');
      if (eduFavHead && stEdu) {
        eduFavHead.addEventListener('click', () => {
          const added = stEdu.toggleFavorite('education', mod.id, { title: mod.shortTitle, subtitle: mod.sources.join(' · ') });
          if (typeof globalThis.IAYB.showToast === 'function') {
            globalThis.IAYB.showToast(added ? `"${mod.shortTitle}" favorilere eklendi` : `"${mod.shortTitle}" favorilerden çıkarıldı`);
          }
          renderNav();
          renderModule();
        });
      }
      contentEl.querySelectorAll('.edu-case-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          eduState.caseIdx = Number(btn.dataset.cidx);
          renderModule();
        });
      });

      const alphaSel = document.getElementById('eduAlphaSelect');
      if (alphaSel) alphaSel.addEventListener('change', () => { eduState.alpha = Number(alphaSel.value); renderModule(); });

      const gvaSampleSel = document.getElementById('eduGvaSample');
      if (gvaSampleSel) gvaSampleSel.addEventListener('change', () => { eduState.gvaSample = gvaSampleSel.value; renderModule(); });

      const gvaTypeSel = document.getElementById('eduGvaType');
      if (gvaTypeSel) gvaTypeSel.addEventListener('change', () => { eduState.gvaType = gvaTypeSel.value; renderModule(); });

      contentEl.querySelectorAll('[data-edu-gva-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          eduState.gvaCodeLang = btn.dataset.eduGvaLang;
          renderModule();
        });
      });

      contentEl.querySelectorAll('[data-edu-demo-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          eduState.demoCodeLang = btn.dataset.eduDemoLang;
          renderModule();
        });
      });

      const toggleFC = document.getElementById('btnEduToggleFC');
      if (toggleFC) toggleFC.addEventListener('click', () => { eduState.showFlowchart = !eduState.showFlowchart; renderModule(); });

      const openAn = document.getElementById('btnEduOpenAnalysis');
      if (openAn && callbacks.onOpenInAnalysis) {
        openAn.addEventListener('click', () => callbacks.onOpenInAnalysis({
          sampleKey: activeCase.sampleKey,
          goal: activeCase.goal,
          vars: JSON.parse(JSON.stringify(activeCase.vars)),
          alpha: eduState.alpha
        }));
      }

      const addRep = document.getElementById('btnEduAddReport');
      if (addRep && callbacks.onAddToReport) {
        addRep.addEventListener('click', () => callbacks.onAddToReport({
          sampleKey: activeCase.sampleKey,
          goal: activeCase.goal,
          vars: JSON.parse(JSON.stringify(activeCase.vars)),
          alpha: eduState.alpha,
          title: activeCase.label,
          config: run.config,
          analysis: run.analysis,
          explained: run.explained,
          rCode: run.rCode,
          pyCode: run.pyCode
        }));
      }

      const copyBtn = document.getElementById('btnEduCopyR');
      if (copyBtn) copyBtn.addEventListener('click', () => {
        const txt = eduState.demoCodeLang === 'py' ? run.pyCode : run.rCode;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(() => {
            copyBtn.textContent = 'Kopyalandı';
            setTimeout(() => { copyBtn.textContent = 'Kodu Kopyala'; }, 1500);
          });
        }
      });

      const gvaCopyBtn = document.getElementById('btnEduCopyGva');
      const gvaCodeEl = document.getElementById('eduGvaCodeOutput');
      if (gvaCopyBtn && gvaCodeEl && navigator.clipboard) {
        gvaCopyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(gvaCodeEl.textContent || '').then(() => {
            gvaCopyBtn.textContent = 'Kopyalandı';
            setTimeout(() => { gvaCopyBtn.textContent = 'Kopyala'; }, 1500);
          });
        });
      }

      const eduTocEl = document.getElementById('eduStickyToc');
      if (eduTocEl) {
        const tocItems = [
          { id: 'edu-goals', label: 'Öğrenme Hedefleri', sub: false },
          ...mod.sections.map((s, idx) => ({ id: `edu-sec-${idx}`, label: s.heading, sub: false })),
          ...(mod.hasGvaLab ? [{ id: 'edu-gva-lab', label: 'Grafik Laboratuvarı', sub: false }] : []),
          { id: 'edu-live-demo', label: 'Canlı Örnek Analizi', sub: false },
          { id: 'edu-demo-charts', label: 'Örnek Grafikler', sub: true },
          { id: 'edu-demo-rcode', label: 'R & Python Kodu', sub: true }
        ];
        eduTocEl.innerHTML = tocItems.map(it =>
          `<button type="button" class="sticky-toc-link ${it.sub ? 'is-sub' : ''}" data-edu-jump="${esc(it.id)}">${esc(it.label)}</button>`
        ).join('');
        eduTocEl.querySelectorAll('[data-edu-jump]').forEach(btn => {
          btn.addEventListener('click', () => {
            eduTocEl.querySelectorAll('.sticky-toc-link').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const el = document.getElementById(btn.dataset.eduJump);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        });
      }

      const CROSS_LINKS = {
        'mod-descriptive': {
          charts: [
            { id: 'analysis-histogram', label: 'Histogram' },
            { id: 'analysis-box-plot', label: 'Kutu Grafiği' },
            { id: 'analysis-kernel-density-estimation', label: 'Yoğunluk (KDE)' },
            { id: 'areas-ridge-line-plot', label: 'Sırt Çizgisi (Ridgeline)' }
          ],
          tools: [
            { kind: 'prep', label: 'Veri Hazırlama Çekmecesi' },
            { kind: 'test', id: 'one-sample-t', label: 'Tek Örneklem t-Testi' },
            { kind: 'report', label: 'APA Tablo 1 Kurucu' }
          ]
        },
        'mod-gva': {
          charts: [
            { id: 'dots-scatterplot', label: 'Serpilme Grafiği' },
            { id: 'analysis-scatterplot-matrix', label: 'Serpilme Matrisi (SPLOM)' },
            { id: 'bars-marimekko-chart', label: 'Marimekko' },
            { id: 'networks-sankey', label: 'Sankey Akış Diyagramı' }
          ],
          tools: [
            { kind: 'charts', label: '174 D3 Grafik Galerisi' },
            { kind: 'prompts', label: '50 /kod Prompt Kütüphanesi' },
            { kind: 'test', id: 'pearson-cor', label: 'Korelasyon Analizi' }
          ]
        },
        'mod-assumptions': {
          charts: [
            { id: 'analysis-q-q-plot', label: 'Q-Q Grafiği' },
            { id: 'analysis-normal-quantile-plot', label: 'Normal Kantil Grafiği' },
            { id: 'analysis-histogram', label: 'Histogram' },
            { id: 'analysis-box-plot', label: 'Kutu Grafiği' }
          ],
          tools: [
            { kind: 'prep', label: 'Dönüşümler (log₁₀ / √ / Z)' },
            { kind: 'test', id: 'welch-t', label: 'Welch t-Testi' },
            { kind: 'test', id: 'mann-whitney-u', label: 'Mann–Whitney U' }
          ]
        },
        'mod-two-sample': {
          charts: [
            { id: 'analysis-box-plot', label: 'Kutu Grafiği' },
            { id: 'dots-beeswarm', label: 'Arı Sürüsü (Beeswarm)' },
            { id: 'lines-slope-chart', label: 'Eğim Grafiği (Slope)' },
            { id: 'analysis-kernel-density-estimation', label: 'Yoğunluk (KDE)' }
          ],
          tools: [
            { kind: 'test', id: 'student-t', label: 'Student t-Testi' },
            { kind: 'test', id: 'welch-t', label: 'Welch t-Testi' },
            { kind: 'test', id: 'paired-t', label: 'Eşleştirilmiş t-Testi' },
            { kind: 'test', id: 'paired-wilcoxon', label: 'Wilcoxon İşaretli Sıra' }
          ]
        },
        'mod-anova': {
          charts: [
            { id: 'analysis-box-plot', label: 'Kutu Grafiği' },
            { id: 'dots-beeswarm', label: 'Arı Sürüsü (Beeswarm)' },
            { id: 'areas-ridge-line-plot', label: 'Sırt Çizgisi (Ridgeline)' },
            { id: 'analysis-normal-quantile-plot', label: 'Normal Kantil' }
          ],
          tools: [
            { kind: 'test', id: 'one-way-anova', label: 'Tek Yönlü ANOVA' },
            { kind: 'test', id: 'welch-anova', label: 'Welch ANOVA' },
            { kind: 'test', id: 'kruskal-wallis', label: 'Kruskal–Wallis' },
            { kind: 'test', id: 'two-way-anova', label: 'İki Yönlü ANOVA' }
          ]
        },
        'mod-categorical': {
          charts: [
            { id: 'bars-grouped-bar-chart', label: 'Gruplu Çubuk' },
            { id: 'bars-stacked-bar-chart', label: 'Yığılmış Çubuk' },
            { id: 'bars-marimekko-chart', label: 'Marimekko' },
            { id: 'networks-sankey', label: 'Sankey Akışı' }
          ],
          tools: [
            { kind: 'test', id: 'chi-square-indep', label: 'Ki-Kare Bağımsızlık' },
            { kind: 'test', id: 'fisher-exact', label: 'Fisher Kesin Testi' },
            { kind: 'test', id: 'mcnemar', label: 'McNemar Testi' }
          ]
        },
        'mod-regression': {
          charts: [
            { id: 'dots-scatterplot', label: 'Serpilme Grafiği' },
            { id: 'interaction-brushable-scatterplot', label: 'Fırçalanabilir Serpilme' },
            { id: 'analysis-density-contours', label: 'Yoğunluk Konturu' },
            { id: 'analysis-hexbin', label: 'Hexbin' }
          ],
          tools: [
            { kind: 'test', id: 'pearson-cor', label: 'Pearson Korelasyon' },
            { kind: 'test', id: 'simple-regression', label: 'Basit Doğrusal Regresyon' },
            { kind: 'test', id: 'multiple-regression', label: 'Çoklu Regresyon' },
            { kind: 'test', id: 'logistic-regression', label: 'Lojistik Regresyon' }
          ]
        },
        'mod-multivariate': {
          charts: [
            { id: 'analysis-parallel-coordinates', label: 'Paralel Koordinatlar' },
            { id: 'radial-radar-spider-chart', label: 'Radar Grafiği' },
            { id: 'hierarchies-cluster', label: 'Hiyerarşik Küme' },
            { id: 'networks-chord-diagram', label: 'Chord Diyagramı' }
          ],
          tools: [
            { kind: 'test', id: 'pca', label: 'Temel Bileşenler (PCA)' },
            { kind: 'test', id: 'manova', label: 'Hotelling T² / MANOVA' },
            { kind: 'test', id: 'clustering', label: 'Kümeleme Analizi' }
          ]
        }
      };
      const xl = CROSS_LINKS[mod.id] || { charts: [], tools: [] };
      const crossLinksHtml = `
        <div class="card" id="edu-cross-links" style="margin-top:14px;">
          <div class="card-header">
            <h3 class="card-title">İlgili D3 Grafikleri ve Platform Araçları</h3>
            <span class="badge badge-info">Çapraz Bağlantılar</span>
          </div>
          <div class="edu-cross-grid">
            <div class="edu-cross-col">
              <h4>Önerilen D3 Grafikleri</h4>
              <div class="edu-cross-list">
                ${xl.charts.map(c => `<button type="button" class="edu-cross-chip" data-edu-chart="${esc(c.id)}">${esc(c.label)} →</button>`).join('')}
              </div>
            </div>
            <div class="edu-cross-col">
              <h4>İlgili Testler &amp; Araçlar</h4>
              <div class="edu-cross-list">
                ${xl.tools.map(t => `<button type="button" class="edu-cross-chip tool" data-edu-tool-kind="${esc(t.kind)}" data-edu-tool-id="${esc(t.id || '')}">${esc(t.label)} →</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      const pagerAnchor = contentEl.querySelector('.edu-pager');
      if (pagerAnchor) {
        pagerAnchor.insertAdjacentHTML('beforebegin', crossLinksHtml);
      } else {
        contentEl.insertAdjacentHTML('beforeend', crossLinksHtml);
      }

      contentEl.querySelectorAll('[data-edu-chart]').forEach(btn => {
        btn.addEventListener('click', () => {
          const I = globalThis.IAYB || {};
          if (typeof I.navigate === 'function') I.navigate('charts', { chartId: btn.dataset.eduChart });
        });
      });
      contentEl.querySelectorAll('[data-edu-tool-kind]').forEach(btn => {
        btn.addEventListener('click', () => {
          const I = globalThis.IAYB || {};
          const k = btn.dataset.eduToolKind;
          const id = btn.dataset.eduToolId;
          if (k === 'test' && typeof I.openTestInAnalysis === 'function') I.openTestInAnalysis(id);
          else if (k === 'prep') {
            if (typeof I.navigate === 'function') I.navigate('analysis');
            if (typeof I.openDataPrepDrawer === 'function') I.openDataPrepDrawer();
          } else if (k === 'report' && typeof I.navigate === 'function') I.navigate('report');
          else if (k === 'charts' && typeof I.navigate === 'function') I.navigate('charts');
          else if (k === 'prompts' && typeof I.navigate === 'function') I.navigate('prompts');
        });
      });

      const pBtn = document.getElementById('btnEduPrev');
      if (pBtn && prevMod) pBtn.addEventListener('click', () => openModule(prevMod.id, { pushHistory: true }));
      const nBtn = document.getElementById('btnEduNext');
      if (nBtn && nextMod) nBtn.addEventListener('click', () => openModule(nextMod.id, { pushHistory: true }));

      if (globalThis.IAYB && globalThis.IAYB.customSelect && typeof globalThis.IAYB.customSelect.syncAll === 'function') {
        globalThis.IAYB.customSelect.syncAll();
      }
    }

    function getOutline() {
      const mod = MODULES.find(m => m.id === eduState.moduleId) || MODULES[0];
      const sections = [{ id: 'edu-goals', label: 'Öğrenme Hedefleri' }];
      mod.sections.forEach((s, idx) => sections.push({ id: `edu-sec-${idx}`, label: s.heading }));
      if (mod.hasGvaLab) sections.push({ id: 'edu-gva-lab', label: 'Etkileşimli Grafik Laboratuvarı' });
      sections.push({ id: 'edu-live-demo', label: 'Canlı Örnek Uygulaması' });
      sections.push({ id: 'edu-demo-charts', label: 'Örnek Grafikler' });
      sections.push({ id: 'edu-demo-rcode', label: 'R & Python Kodu' });
      sections.push({ id: 'edu-cross-links', label: 'İlgili D3 Grafikleri ve Araçlar' });
      return {
        moduleId: mod.id,
        moduleTitle: mod.shortTitle,
        sections,
        modules: MODULES.map(m => ({ id: m.id, order: m.order, shortTitle: m.shortTitle, active: m.id === mod.id }))
      };
    }

    function openModule(modId, opts) {
      if (modId && MODULES.some(m => m.id === modId)) {
        if (eduState.moduleId !== modId) {
          eduState.moduleId = modId;
          eduState.caseIdx = 0;
        }
      }
      renderNav();
      renderModule();
      if (callbacks.onModuleChange) callbacks.onModuleChange(eduState.moduleId, Boolean(opts && opts.pushHistory));
    }

    function rerender() {
      renderNav();
      renderModule();
    }

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        eduState.filter = searchEl.value;
        renderNav();
      });
    }

    renderNav();
    renderModule();
    return { openModule, rerender, getOutline, getModuleId: () => eduState.moduleId, MODULES };
  }

  return {
    MODULES,
    runCaseAnalysis,
    initEducation
  };
});
