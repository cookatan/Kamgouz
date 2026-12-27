/* ============================================================================
 * Kamgouz — Veri Ön-İşleme ve Dönüşüm Motoru (v6.0 Faz 2)
 * ----------------------------------------------------------------------------
 * Saf JavaScript (DOM bağımsız, CommonJS + globalThis.IAYB.dataPrep):
 *   - Değişken tipi zorlama (Sayısal ↔ Kategorik / 5 ölçme düzeyi)
 *   - Eksik veri (NA) satır silme veya medyan / ortalama / mod ile doldurma
 *   - Satır filtreleme (sayısal ve Türkçe metin karşılaştırma operatörleri)
 *   - Değişken dönüşümleri (log10, ln, sqrt, Z-skoru)
 * ============================================================================ */
(function (root, factory) {
  let desc, profiler;
  if (typeof module === 'object' && module.exports) {
    desc = require('../core/descriptive.js');
    profiler = require('./profiler.js');
  } else {
    desc = root.IAYB && root.IAYB.desc;
    profiler = root.IAYB && root.IAYB.profiler;
  }
  const api = factory(desc, profiler);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.dataPrep = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (desc, profiler) {
  'use strict';

  const VALID_TYPES = ['continuous', 'discrete', 'ordinal', 'nominal', 'binary'];

  function cloneRows(rows) {
    return (rows || []).map(r => Object.assign({}, r));
  }

  function isMissing(val) {
    if (val === null || val === undefined) return true;
    const s = String(val).trim();
    if (s === '') return true;
    return /^(na|nan|null|n\/a|-)$/i.test(s);
  }

  function parseNumTR(val) {
    if (isMissing(val)) return NaN;
    if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
    const norm = String(val).trim().replace(',', '.');
    if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(norm)) return NaN;
    const n = Number(norm);
    return Number.isFinite(n) ? n : NaN;
  }

  function fmtCleanNum(x, digits) {
    const d = digits === undefined ? 4 : digits;
    if (!Number.isFinite(x)) return '';
    const v = Number(x.toFixed(d));
    return Object.is(v, -0) ? '0' : String(v);
  }

  function uniqueColName(headers, baseName) {
    if (!headers.includes(baseName)) return baseName;
    let i = 2;
    while (headers.includes(`${baseName}_${i}`)) i++;
    return `${baseName}_${i}`;
  }

  function applyTypeOverride(profiles, rows, colName, targetType) {
    if (!VALID_TYPES.includes(targetType)) {
      throw new Error('Geçersiz değişken ölçme düzeyi seçildi.');
    }
    const p = (profiles || []).find(x => x.name === colName);
    if (!p) return profiles;

    const isNum = targetType === 'continuous' || targetType === 'discrete';
    p.type = targetType;
    p.isNumeric = isNum;
    p.scaleLabel = (profiler && profiler.SCALE_LABELS && profiler.SCALE_LABELS[targetType]) || targetType;

    const rawVals = (rows || []).map(r => r[colName]);
    if (isNum) {
      const nums = rawVals.map(parseNumTR).filter(Number.isFinite);
      if (desc && typeof desc.summary === 'function') {
        p.summary = desc.summary(nums);
      }
      p.n = nums.length;
      p.missing = (rows || []).length - nums.length;
    } else {
      const nonEmpty = rawVals.filter(v => !isMissing(v)).map(v => String(v).trim());
      if (desc && typeof desc.frequencyTable === 'function') {
        p.summary = desc.frequencyTable(nonEmpty);
      }
      p.n = nonEmpty.length;
      p.missing = (rows || []).length - nonEmpty.length;
    }
    return profiles;
  }

  function applyAllTypeOverrides(profiles, rows, overrides) {
    if (!overrides) return profiles;
    Object.keys(overrides).forEach(col => {
      if (profiles.some(p => p.name === col)) {
        applyTypeOverride(profiles, rows, col, overrides[col]);
      }
    });
    return profiles;
  }

  function computeMode(values) {
    const counts = new Map();
    let bestVal = '';
    let bestCount = -1;
    values.forEach(v => {
      if (isMissing(v)) return;
      const s = String(v).trim();
      const c = (counts.get(s) || 0) + 1;
      counts.set(s, c);
      if (c > bestCount) {
        bestCount = c;
        bestVal = s;
      }
    });
    return bestCount > 0 ? bestVal : '';
  }

  function handleMissing(headers, rows, opts) {
    opts = opts || {};
    const scope = opts.scope || '__ALL__';
    const strategy = opts.strategy || 'drop_rows';
    const targetCols = scope === '__ALL__' ? headers.slice() : [scope].filter(c => headers.includes(c));
    if (!targetCols.length) {
      throw new Error('Eksik veri işlemi için geçerli değişken bulunamadı.');
    }

    if (strategy === 'drop_rows') {
      const kept = [];
      let removedCount = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const hasMiss = targetCols.some(c => isMissing(r[c]));
        if (hasMiss) removedCount++;
        else kept.push(Object.assign({}, r));
      }
      if (!kept.length) {
        throw new Error('İşlem sonucunda hiç veri satırı kalmıyor.');
      }
      const scopeLabel = scope === '__ALL__' ? 'tüm değişkenler' : scope;
      return {
        headers: headers.slice(),
        rows: kept,
        removedCount,
        imputedCount: 0,
        summaryTR: removedCount > 0
          ? `Eksik veri silindi (${scopeLabel}): ${removedCount} satır çıkarıldı, ${kept.length} satır kaldı.`
          : `Eksik veri bulunamadı (${scopeLabel}); satır sayısı değişmedi (${kept.length}).`
      };
    }

    const newRows = cloneRows(rows);
    let imputedCount = 0;
    const details = [];

    targetCols.forEach(col => {
      const missingIndices = [];
      for (let i = 0; i < newRows.length; i++) {
        if (isMissing(newRows[i][col])) missingIndices.push(i);
      }
      if (!missingIndices.length) return;

      let fillVal = null;
      if (strategy === 'mean' || strategy === 'median') {
        const nums = [];
        for (let i = 0; i < newRows.length; i++) {
          const x = parseNumTR(newRows[i][col]);
          if (Number.isFinite(x)) nums.push(x);
        }
        if (!nums.length) return;
        const stat = strategy === 'mean'
          ? (desc ? desc.mean(nums) : nums.reduce((a, b) => a + b, 0) / nums.length)
          : (desc ? desc.median(nums) : nums.slice().sort((a, b) => a - b)[Math.floor(nums.length / 2)]);
        fillVal = fmtCleanNum(stat, 4);
      } else if (strategy === 'mode') {
        const m = computeMode(newRows.map(r => r[col]));
        if (m === '') return;
        fillVal = m;
      } else {
        throw new Error('Desteklenmeyen eksik veri stratejisi.');
      }

      missingIndices.forEach(idx => {
        newRows[idx][col] = fillVal;
        imputedCount++;
      });
      details.push(`${col} (${missingIndices.length} → ${fillVal})`);
    });

    const stratLabel = strategy === 'mean' ? 'ortalama' : strategy === 'median' ? 'medyan' : 'mod';
    return {
      headers: headers.slice(),
      rows: newRows,
      removedCount: 0,
      imputedCount,
      summaryTR: imputedCount > 0
        ? `Eksik veriler ${stratLabel} ile dolduruldu: ${imputedCount} hücre (${details.slice(0, 4).join(', ')}${details.length > 4 ? '…' : ''}).`
        : `Seçilen kapsamda doldurulacak eksik sayısal/kategorik hücre bulunamadı.`
    };
  }

  function filterRows(headers, rows, rule) {
    rule = rule || {};
    const col = rule.col;
    const op = rule.op || 'eq';
    const rawTarget = rule.value !== undefined && rule.value !== null ? String(rule.value).trim() : '';

    if (!col || !headers.includes(col)) {
      throw new Error('Filtreleme için geçerli bir sütun seçin.');
    }
    if (op !== 'not_empty' && rawTarget === '') {
      throw new Error('Filtre değerini girin.');
    }

    const numTarget = parseNumTR(rawTarget);
    const foldTarget = rawTarget.toLocaleLowerCase('tr-TR');

    const filtered = rows.filter(r => {
      const cell = r[col];
      if (op === 'not_empty') return !isMissing(cell);
      if (isMissing(cell)) return false;

      const cellNum = parseNumTR(cell);
      const bothNum = Number.isFinite(cellNum) && Number.isFinite(numTarget);
      const cellStr = String(cell).trim().toLocaleLowerCase('tr-TR');

      if (op === 'eq') return bothNum ? cellNum === numTarget : cellStr === foldTarget;
      if (op === 'neq') return bothNum ? cellNum !== numTarget : cellStr !== foldTarget;
      if (op === 'gt') return bothNum ? cellNum > numTarget : cellStr > foldTarget;
      if (op === 'gte') return bothNum ? cellNum >= numTarget : cellStr >= foldTarget;
      if (op === 'lt') return bothNum ? cellNum < numTarget : cellStr < foldTarget;
      if (op === 'lte') return bothNum ? cellNum <= numTarget : cellStr <= foldTarget;
      if (op === 'contains') return cellStr.includes(foldTarget);
      throw new Error('Bilinmeyen filtre operatörü.');
    }).map(r => Object.assign({}, r));

    if (!filtered.length) {
      throw new Error('Filtre koşuluna uyan gözlem bulunamadı.');
    }

    const opLabels = {
      eq: '=', neq: '≠', gt: '>', gte: '≥', lt: '<', lte: '≤',
      contains: 'içerir', not_empty: 'boş değil'
    };
    const expr = op === 'not_empty' ? `${col} boş değil` : `${col} ${opLabels[op] || op} "${rawTarget}"`;
    return {
      headers: headers.slice(),
      rows: filtered,
      beforeCount: rows.length,
      afterCount: filtered.length,
      summaryTR: `Filtre uygulandı (${expr}): ${rows.length} → ${filtered.length} gözlem.`
    };
  }

  function transformColumn(headers, rows, opts) {
    opts = opts || {};
    const col = opts.col;
    const fn = opts.fn || 'log10';
    const mode = opts.mode || 'new_col';

    if (!col || !headers.includes(col)) {
      throw new Error('Dönüşüm için geçerli bir sütun seçin.');
    }
    if (!['log10', 'ln', 'sqrt', 'zscore'].includes(fn)) {
      throw new Error('Geçersiz dönüşüm fonksiyonu seçildi.');
    }

    const parsed = rows.map(r => parseNumTR(r[col]));
    const finiteVals = parsed.filter(Number.isFinite);
    if (finiteVals.length < 2) {
      throw new Error(`"${col}" sütununda dönüşüm için yeterli sayısal değer bulunamadı.`);
    }

    let meanVal = 0;
    let sdVal = 1;
    if (fn === 'zscore') {
      meanVal = finiteVals.reduce((a, b) => a + b, 0) / finiteVals.length;
      const v = finiteVals.reduce((a, b) => a + (b - meanVal) * (b - meanVal), 0) / (finiteVals.length - 1);
      sdVal = Math.sqrt(v);
      if (!Number.isFinite(sdVal) || sdVal === 0) {
        throw new Error(`"${col}" sütununun standart sapması 0 olduğu için Z-skoru hesaplanamıyor.`);
      }
    }

    const suffix = fn === 'zscore' ? 'z' : fn;
    const nextHeaders = headers.slice();
    const targetCol = mode === 'replace' ? col : uniqueColName(nextHeaders, `${col}_${suffix}`);
    if (mode !== 'replace') nextHeaders.push(targetCol);

    let validCount = 0;
    let skippedCount = 0;
    const nextRows = rows.map((r, i) => {
      const copy = Object.assign({}, r);
      const x = parsed[i];
      if (!Number.isFinite(x)) {
        copy[targetCol] = '';
        skippedCount++;
        return copy;
      }
      let out = NaN;
      if (fn === 'log10') out = x > 0 ? Math.log10(x) : NaN;
      else if (fn === 'ln') out = x > 0 ? Math.log(x) : NaN;
      else if (fn === 'sqrt') out = x >= 0 ? Math.sqrt(x) : NaN;
      else if (fn === 'zscore') out = (x - meanVal) / sdVal;

      if (Number.isFinite(out)) {
        copy[targetCol] = fmtCleanNum(out, 4);
        validCount++;
      } else {
        copy[targetCol] = '';
        skippedCount++;
      }
      return copy;
    });

    if (validCount < 1) {
      throw new Error(`"${col}" sütununda ${fn} dönüşümüne uygun (pozitif / negatif olmayan) değer yok.`);
    }

    const fnLabels = { log10: 'log₁₀', ln: 'ln', sqrt: '√', zscore: 'Z-skoru' };
    return {
      headers: nextHeaders,
      rows: nextRows,
      targetCol,
      validCount,
      skippedCount,
      summaryTR: `${fnLabels[fn]} dönüşümü (${col} → ${targetCol}): ${validCount} değer üretildi${skippedCount ? `, ${skippedCount} boş/uygunsuz atlandı` : ''}.`
    };
  }

  return {
    VALID_TYPES,
    cloneRows,
    isMissing,
    parseNumTR,
    fmtCleanNum,
    applyTypeOverride,
    applyAllTypeOverrides,
    handleMissing,
    filterRows,
    transformColumn
  };
});
