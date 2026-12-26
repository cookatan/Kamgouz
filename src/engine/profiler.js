/* ============================================================================
 * Kamgouz — Otomatik Değişken Profilleme ve Ölçme Düzeyi Algılama
 * ----------------------------------------------------------------------------
 * İST377 Bölüm 1 (Sınıflama/Sıralama/Eşit Aralıklı/Oransal) ve İST347 uyumlu.
 * Saf JavaScript (DOM bağımsız).
 * ============================================================================ */
(function (root, factory) {
  const desc = (typeof module === 'object' && module.exports)
    ? require('../core/descriptive.js')
    : root.IAYB.desc;
  const api = factory(desc);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.profiler = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (desc) {
  'use strict';

  const ORDINAL_HINTS = [
    'düşük', 'orta', 'yüksek', 'az', 'çok', 'kötü', 'iyi', 'pekiyi', 'zayıf',
    'kesinlikle', 'katılıyorum', 'katılmıyorum', 'küçük', 'büyük', 'ilköğretim',
    'lise', 'lisans', 'doktora', 'standart', 'çok yüksek', 'düşük (≤5)', 'orta (6)', 'yüksek (≥7)'
  ];

  const SCALE_LABELS = {
    continuous: 'Sürekli (Nicel)',
    discrete: 'Kesikli (Sayım / Tam Sayı)',
    ordinal: 'Sıralı (Ordinal)',
    nominal: 'Sınıflama (Nominal)',
    binary: 'İkili (Binary)'
  };

  function profileColumn(name, values) {
    const nonEmpty = [];
    let missing = 0;
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (v === null || v === undefined || String(v).trim() === '') {
        missing++;
      } else {
        nonEmpty.push(String(v).trim());
      }
    }
    const n = nonEmpty.length;
    const uniq = Array.from(new Set(nonEmpty));
    const nUnique = uniq.length;

    // Sayısallık kontrolü
    let numCount = 0;
    let intCount = 0;
    const numVals = [];
    for (let i = 0; i < n; i++) {
      const norm = nonEmpty[i].replace(',', '.');
      if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(norm)) {
        const x = Number(norm);
        if (Number.isFinite(x)) {
          numCount++;
          numVals.push(x);
          if (Number.isInteger(x)) intCount++;
        }
      }
    }
    const numericRatio = n > 0 ? numCount / n : 0;
    const isNumeric = numericRatio >= 0.9 && numCount >= 2;
    const isIdLike = /id|kimlik|no|sıra|ogrenci|öğrenci/i.test(name) && nUnique === n && n > 5;

    let detectedType = 'nominal';
    if (nUnique === 2) {
      detectedType = 'binary';
    } else if (isNumeric) {
      const allInt = intCount === numCount;
      if (allInt && nUnique <= 6 && n >= 15) {
        detectedType = 'ordinal';
      } else if (allInt && nUnique <= Math.max(15, n * 0.4)) {
        detectedType = 'discrete';
      } else {
        detectedType = 'continuous';
      }
    } else {
      const joined = uniq.map(u => u.toLowerCase()).join(' ');
      if (ORDINAL_HINTS.some(h => joined.includes(h)) && nUnique <= 8) {
        detectedType = 'ordinal';
      } else {
        detectedType = 'nominal';
      }
    }

    const summary = isNumeric ? desc.summary(numVals) : desc.frequencyTable(nonEmpty);
    return {
      name,
      n,
      missing,
      nUnique,
      uniqueSample: uniq.slice(0, 6),
      isNumeric,
      isIdLike,
      detectedType,
      type: detectedType, // Kullanıcı isterse arayüzden değiştirebilir
      scaleLabel: SCALE_LABELS[detectedType],
      summary
    };
  }

  function profileDataset(headers, rows) {
    return headers.map(h => profileColumn(h, rows.map(r => r[h])));
  }

  function isMetricType(type) {
    return type === 'continuous' || type === 'discrete';
  }

  function isCategoricalType(type) {
    return type === 'nominal' || type === 'binary' || type === 'ordinal';
  }

  return {
    SCALE_LABELS,
    profileColumn,
    profileDataset,
    isMetricType,
    isCategoricalType
  };
});
