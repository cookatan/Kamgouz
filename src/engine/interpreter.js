/* ============================================================================
 * Kamgouz — Öğretici Türkçe Yorumlayıcı (v1.0)
 * ----------------------------------------------------------------------------
 * İstatistiksel sonuçları öğrenciye öğretici dille açıklar:
 * 1. Neden bu test seçildi?
 * 2. H₀ / H₁ karar mantığı (p-değeri ve tablo değeri kıyası)
 * 3. Etki büyüklüğü ve pratik önem uyarısı
 * 4. Sık yapılan hatalar & İST347/İST377 pedagojik kutucukları
 * 5. Akademik raporlama (APA / Quarto) özet cümlesi
 * ============================================================================ */
(function (root, factory) {
  const dist = (typeof module === 'object' && module.exports)
    ? require('../core/distributions.js')
    : root.IAYB.dist;
  const api = factory(dist);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.interpreter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist) {
  'use strict';

  function explain(analysis) {
    const res = analysis.result;
    if (!res) return null;
    const pTxt = dist.fmtP(res.p);
    const alphaTxt = dist.fmtTR(res.alpha ?? 0.05, 2);
    const steps = [];
    const warnings = [];
    let verdictBadge = '';
    let academicSentence = '';

    // 1. Neden bu test?
    steps.push({
      title: '1. Neden Bu Test Seçildi?',
      body: analysis.reasonChain.join(' ')
    });

    const pRel = String(pTxt).startsWith('<') ? `p ${pTxt}` : `p = ${pTxt}`;
    // 2. Karar kuralı
    if (res.p !== null && res.p !== undefined) {
      if (res.reject) {
        verdictBadge = 'H₀ REDDEDİLDİ (İstatistiksel Olarak Anlamlı)';
        steps.push({
          title: '2. Hipotez Kararı (p < α)',
          body: `Hesaplanan olasılık değeri ${pRel}, seçtiğimiz anlamlılık düzeyi α = ${alphaTxt} değerinden küçüktür. Bu durum, "sıfır hipotezi (${res.hypotheses.h0}) doğru olsaydı böyle ya da daha uç bir sonucu gözlemleme olasılığımız çok düşüktür" anlamına gelir. Dolayısıyla H₀ reddedilir ve H₁ desteklenir.`
        });
      } else {
        verdictBadge = 'H₀ REDDEDİLEMEDİ (Yeterli Kanıt Yok)';
        steps.push({
          title: '2. Hipotez Kararı (p ≥ α)',
          body: `Hesaplanan ${pRel}, anlamlılık düzeyi α = ${alphaTxt} değerinden küçük değildir. Bu nedenle H₀ (${res.hypotheses.h0}) reddedilemez. Unutma: bu sonuç "kesinlikle fark/ilişki yoktur" değil, "elimizdeki örneklem fark/ilişki olduğunu kanıtlamak için yeterli değildir" demektir.`
        });
      }
    } else {
      verdictBadge = 'KEŞİFSEL / BETİMSEL ÇÖZÜMLEME';
      steps.push({
        title: '2. Çözümleme Amacı',
        body: `Bu yöntem bir H₀ kabul/ret testi değil, çok değişkenli yapıyı özetlemeye veya alt grupları keşfetmeye yönelik bir çözümleme tekniğidir.`
      });
    }

    // 3. Etki büyüklüğü
    if (res.effectSize && Number.isFinite(res.effectSize.value)) {
      steps.push({
        title: '3. Etki Büyüklüğü ve Pratik Önem',
        body: `${res.effectSize.name} = ${dist.fmtTR(res.effectSize.value, 3)} → **${res.effectSize.interpretation}**. p-değeri yalnızca farkın/ilişkinin tesadüfen olup olmadığını söyler; gerçek hayatta ne kadar önemli olduğunu etki büyüklüğü ve güven aralığı gösterir.`
      });
      if (res.reject && Math.abs(res.effectSize.value) < 0.15 && (res.id.includes('t') || res.id.includes('anova') || res.id.includes('cor'))) {
        warnings.push('Sonuç istatistiksel olarak anlamlı (p < α) ancak etki büyüklüğü oldukça küçük görünüyor. Örneklem sayısı büyük olduğunda önemsiz farklar bile anlamlı çıkabilir!');
      }
    }

    // 4. Test bazlı özel pedagojik yorum ve akademik rapor cümlesi
    switch (res.id) {
      case 'one-sample-t':
      case 'one-sample-z':
        academicSentence = `Örneklem ortalaması (${dist.fmtTR(res.mean, 2)}, SS = ${dist.fmtTR(res.sd, 2)}), test değeri olan ${dist.fmtTR(res.mu0, 2)} ile ${res.reject ? 'istatistiksel olarak anlamlı düzeyde farklıdır' : 'anlamlı düzeyde farklı değildir'} (${res.statisticLabel}${res.df !== null ? '_' + res.df : ''} = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, ${res.effectSize.name} = ${dist.fmtTR(res.effectSize.value, 2)}).`;
        break;
      case 'student-t':
      case 'welch-t': {
        const g1 = res.groups[0], g2 = res.groups[1];
        academicSentence = `${g1.label} grubunun ortalaması (${dist.fmtTR(g1.mean, 2)}, SS = ${dist.fmtTR(g1.sd, 2)}) ile ${g2.label} grubunun ortalaması (${dist.fmtTR(g2.mean, 2)}, SS = ${dist.fmtTR(g2.sd, 2)}) arasında ${res.reject ? 'istatistiksel olarak anlamlı bir fark bulunmuştur' : 'istatistiksel olarak anlamlı bir fark bulunamamıştır'} (${res.id === 'welch-t' ? 'Welch ' : 'Student '}t(${dist.fmtTR(res.df, res.id === 'welch-t' ? 1 : 0)}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, fark için %95 GA: [${dist.fmtTR(res.ci[0], 2)}, ${dist.fmtTR(res.ci[1], 2)}], Cohen's d = ${dist.fmtTR(res.effectSize.value, 2)}).`;
        if (res.id === 'student-t') {
          warnings.push('İST347 İpucu: Önce F testi yapıp sonra t-testi seçmek yerine doğrudan Welch t-testi kullanmak da modern istatistikte önerilir; iki testin sonuçlarını karşılaştırma tablosundan görebilirsin.');
        }
        break;
      }
      case 'mann-whitney-u': {
        const g1 = res.groups[0], g2 = res.groups[1];
        academicSentence = `Mann–Whitney U testi sonucuna göre ${g1.label} (Medyan = ${dist.fmtTR(g1.median, 2)}, Sıra Ort. = ${dist.fmtTR(g1.meanRank, 1)}) ve ${g2.label} (Medyan = ${dist.fmtTR(g2.median, 2)}, Sıra Ort. = ${dist.fmtTR(g2.meanRank, 1)}) grupları arasında ${res.reject ? 'anlamlı fark bulunmuştur' : 'anlamlı fark bulunamamıştır'} (W = ${dist.fmtTR(res.statistic, 1)}, Z = ${dist.fmtTR(res.z, 2)}, ${pRel}, r = ${dist.fmtTR(res.effectSize.value, 2)}).`;
        warnings.push('Mann–Whitney U testi yalnızca iki grubun dağılım şekilleri benzerse doğrudan "medyanları" karşılaştırır; genel olarak bir gruptaki değerin diğerinden büyük olma eğilimini (sıra konumunu) sınar.');
        break;
      }
      case 'paired-t':
        academicSentence = `İki eşleştirilmiş ölçüm arasındaki ortalama fark (${dist.fmtTR(res.diff, 2)}, SS = ${dist.fmtTR(res.sd, 2)}) istatistiksel olarak ${res.reject ? 'anlamlıdır' : 'anlamlı değildir'} (t(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, %95 GA: [${dist.fmtTR(res.ci[0], 2)}, ${dist.fmtTR(res.ci[1], 2)}], d_z = ${dist.fmtTR(res.effectSize.value, 2)}).`;
        warnings.push('Bağımlı veriyi yanlışlıkla bağımsız t-testi ile analiz etmek, bireyler arası doğal değişkenliği hata terimine ekler ve testin gücünü düşürür (İST347 s.162).');
        break;
      case 'paired-wilcoxon':
        academicSentence = `Eşleştirilmiş Wilcoxon işaretli sıra testi sonucuna göre iki ölçüm arasındaki fark ${res.reject ? 'istatistiksel olarak anlamlıdır' : 'anlamlı değildir'} (V = ${dist.fmtTR(res.statistic, 1)}, ${pRel}, r = ${dist.fmtTR(res.effectSize.value, 2)}).`;
        break;
      case 'one-way-anova':
      case 'welch-anova': {
        const ph = analysis.postHoc;
        let phText = '';
        if (res.reject && ph) {
          const sigs = ph.pairs.filter(p => p.significant).map(p => `${p.group2}–${p.group1}`);
          phText = sigs.length
            ? ` ${ph.name} post-hoc testine göre anlamlı fark bulunan çiftler: ${sigs.join(', ')}.`
            : ` Genel test anlamlı olmasına rağmen ${ph.name} düzeltmeli ikili karşılaştırmalarda anlamlı çift saptanmamıştır.`;
        }
        academicSentence = `Gruplar arasında istatistiksel olarak ${res.reject ? 'anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'} (${res.name}, F(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, η² = ${dist.fmtTR(res.effectSize.value, 3)}).${phText}`;
        warnings.push('3+ grubu ikili t-testleriyle tek tek karşılaştırmak I. tip hata olasılığını hızla şişirir (3 grupta %14, 10 testte %40). Önce genel ANOVA/Kruskal–Wallis, anlamlıysa düzeltilmiş Post-Hoc uygulanmalıdır.');
        break;
      }
      case 'kruskal-wallis': {
        const ph = analysis.postHoc;
        let phText = '';
        if (res.reject && ph) {
          const sigs = ph.pairs.filter(p => p.significant).map(p => `${p.group2}–${p.group1}`);
          phText = sigs.length
            ? ` ${ph.name} testine göre anlamlı fark bulunan çiftler: ${sigs.join(', ')}.`
            : ` Düzeltilmiş ikili karşılaştırmalarda anlamlı çift bulunamadı.`;
        }
        academicSentence = `Kruskal–Wallis H testi sonucuna göre gruplar arasında ${res.reject ? 'istatistiksel olarak anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'} (H(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, η²_H = ${dist.fmtTR(res.effectSize.value, 3)}).${phText}`;
        break;
      }
      case 'two-way-anova': {
        const intRow = res.table[2];
        academicSentence = `İki yönlü ANOVA sonucuna göre ${res.nameA} × ${res.nameB} etkileşimi ${intRow.p < res.alpha ? 'istatistiksel olarak anlamlıdır' : 'anlamlı değildir'} (F(${intRow.df}, ${res.table[3].df}) = ${dist.fmtTR(intRow.F, 2)}, p = ${dist.fmtP(intRow.p)}).`;
        if (intRow.p < res.alpha) {
          warnings.push('Etkileşim terimi anlamlı! Etkileşim anlamlı olduğunda ana etkileri tek başına yorumlamak yanıltıcı olabilir; bir faktörün etkisini diğer faktörün her düzeyinde ayrı ayrı inceleyin (Etkileşim grafiğine bak).');
        }
        break;
      }
      case 'chi-square-indep':
      case 'fisher-exact':
        academicSentence = `${res.name} sonucuna göre iki kategorik değişken ${res.reject ? 'birbirinden bağımsız değildir (anlamlı ilişki vardır)' : 'birbirinden bağımsızdır'} (${pRel}, Cramér's V = ${dist.fmtTR(res.effectSize.value, 3)}).`;
        if (res.assumption && !res.assumption.passed && res.id === 'chi-square-indep') {
          warnings.push('Beklenen frekansların %20\'sinden fazlası < 5 veya en az biri < 1 olduğu için Ki-Kare yerine **Fisher Kesin Testi** raporlanmalıdır.');
        }
        break;
      case 'pearson-cor':
      case 'spearman-cor':
      case 'kendall-cor':
        academicSentence = `${res.xName || 'X'} ve ${res.yName || 'Y'} arasında ${res.reject ? 'istatistiksel olarak anlamlı' : 'anlamlı olmayan'}, ${res.statistic >= 0 ? 'pozitif' : 'negatif'} yönlü ${res.effectSize.interpretation.toLocaleLowerCase('tr-TR')} bir ilişki bulunmuştur (${res.statisticLabel} = ${dist.fmtTR(res.statistic, 3)}, ${pRel}).`;
        warnings.push('Korelasyon nedensellik değildir! İki değişken arasında güçlü ilişki olması birinin diğerine neden olduğunu kanıtlamaz; üçüncü bir karıştırıcı değişken etkili olabilir.');
        break;
      case 'simple-regression':
      case 'multiple-regression':
        academicSentence = `Kurulan ${res.name} modeli istatistiksel olarak ${res.reject ? 'anlamlıdır' : 'anlamlı değildir'} (F(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, R² = ${dist.fmtTR(res.r2, 3)}, Düzeltilmiş R² = ${dist.fmtTR(res.adjR2, 3)}, σ̂ = ${dist.fmtTR(res.sigma, 3)}).`;
        if (res.prediction && res.prediction.extrapolated) {
          warnings.push(`Dışkestirim (extrapolation) uyarısı: Tahmin istenen X₀ = ${dist.fmtTR(res.prediction.x0, 2)} değeri gözlenen veri aralığının dışındadır!`);
        }
        if (res.diagnostics && res.diagnostics.maxVif >= 5) {
          warnings.push(`Çoklu doğrusal bağlantı uyarısı: En yüksek VIF = ${dist.fmtTR(res.diagnostics.maxVif, 2)}. VIF ≥ 5 (veya 10) olduğunda katsayıların standart hataları şişer.`);
        }
        break;
      case 'logistic-regression':
        academicSentence = `İkili lojistik regresyon modeli istatistiksel olarak ${res.reject ? 'anlamlıdır' : 'anlamlı değildir'} (LR χ²(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, McFadden R² = ${dist.fmtTR(res.mcFaddenR2, 3)}, Doğruluk = %${dist.fmtTR(res.confusion.accuracy * 100, 1)}).`;
        break;
      case 'pca':
        academicSentence = `İlk iki temel bileşen (TB1: %${dist.fmtTR(res.components[0].variancePct, 1)}, TB2: %${dist.fmtTR(res.components[1]?.variancePct || 0, 1)}) toplam varyansın %${dist.fmtTR(res.statistic, 1)}'ini açıklamaktadır. Kaiser ölçütüne (λ > 1) göre ${res.kaiserCount} bileşen tutulması önerilir.`;
        break;
      case 'manova':
      case 'hotelling-t2':
        academicSentence = `${res.name} sonucuna göre grupların ortalama vektörleri arasında ${res.reject ? 'istatistiksel olarak anlamlı bir fark vardır' : 'anlamlı bir fark yoktur'} (Wilks Λ = ${dist.fmtTR(res.wilks, 4)}, F(${res.df}) = ${dist.fmtTR(res.statistic, 2)}, ${pRel}, Kısmi η² = ${dist.fmtTR(res.effectSize.value, 3)}).`;
        break;
      case 'clustering':
        academicSentence = `${res.k} kümeli K-Means çözümü, standartlaştırılmış toplam varyansın %${dist.fmtTR(res.bssRatio * 100, 1)}'ini (BSS/TSS) açıklamaktadır.`;
        break;
      default:
        academicSentence = `${res.name} sonucu: ${pRel} (${res.reject ? 'H₀ reddedildi' : 'H₀ reddedilemedi'}).`;
    }

    // Genel normallik notları
    if (analysis.assumptions && analysis.assumptions.notes && analysis.assumptions.notes.length) {
      warnings.push(...analysis.assumptions.notes);
    }

    return {
      verdictBadge,
      isReject: res.reject,
      steps,
      warnings,
      academicSentence
    };
  }

  return { explain };
});
