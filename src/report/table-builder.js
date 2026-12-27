/* ============================================================================
 * Kamgouz — Özel Akademik Özet Tablo Kurucu (APA 7. Sürüm Tablo 1)
 * ----------------------------------------------------------------------------
 * Seçilen gruplama değişkenine göre Ortalama ± SS, Medyan (ÇAG) ve n (%)
 * değerlerini otomatik normallik/homojenlik seçimli p-değerleriyle üretir.
 * Saf JavaScript (CommonJS + globalThis.IAYB.tableBuilder).
 * ============================================================================ */
(function (root, factory) {
  let dist, desc, assumptions, tests, profiler;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    desc = require('../core/descriptive.js');
    assumptions = require('../core/assumptions.js');
    tests = require('../core/tests.js');
    profiler = require('../engine/profiler.js');
  } else {
    const I = root.IAYB || {};
    dist = I.dist;
    desc = I.desc;
    assumptions = I.assumptions;
    tests = I.tests;
    profiler = I.profiler;
  }
  const api = factory(dist, desc, assumptions, tests, profiler);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.tableBuilder = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, desc, assumptions, tests, profiler) {
  'use strict';

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isMiss(v) {
    if (v === null || v === undefined) return true;
    const s = String(v).trim();
    return s === '' || /^(na|nan|null|n\/a|-)$/i.test(s);
  }

  function fmtNum(x, digits) {
    if (!Number.isFinite(x)) return '—';
    return dist && typeof dist.fmtTR === 'function' ? dist.fmtTR(x, digits) : x.toFixed(digits).replace('.', ',');
  }

  function fmtP(p) {
    if (p === null || p === undefined || !Number.isFinite(p)) return '—';
    return dist && typeof dist.fmtP === 'function' ? dist.fmtP(p) : p.toFixed(3);
  }

  function fmtMeanSd(vals) {
    const nums = desc.cleanNumeric(vals).values;
    if (!nums.length) return '—';
    const s = desc.summary(nums);
    if (!Number.isFinite(s.mean)) return '—';
    const sdTxt = Number.isFinite(s.sd) ? fmtNum(s.sd, 2) : '—';
    return `${fmtNum(s.mean, 2)} ± ${sdTxt}`;
  }

  function fmtMedianIqr(vals) {
    const nums = desc.cleanNumeric(vals).values;
    if (!nums.length) return '—';
    const s = desc.summary(nums);
    if (!Number.isFinite(s.median)) return '—';
    const iqrTxt = Number.isFinite(s.iqr) ? fmtNum(s.iqr, 2) : '—';
    return `${fmtNum(s.median, 2)} (${iqrTxt})`;
  }

  function testNumericAcrossGroups(groupItems, alpha) {
    const valid = groupItems.filter(g => desc.cleanNumeric(g.values).values.length >= 2);
    if (valid.length < 2) return { p: null, testName: '' };

    const normOk = valid.every(g => {
      const nums = desc.cleanNumeric(g.values).values;
      if (nums.length < 3) return false;
      try {
        const sw = assumptions.shapiroWilk(nums, alpha);
        return sw && sw.passed === true;
      } catch {
        return false;
      }
    });

    try {
      if (valid.length === 2) {
        const v1 = desc.cleanNumeric(valid[0].values).values;
        const v2 = desc.cleanNumeric(valid[1].values).values;
        if (normOk) {
          let eqVar = false;
          try {
            const lev = assumptions.leveneTest([v1, v2], 'median', alpha);
            eqVar = Boolean(lev && lev.passed === true);
          } catch {}
          const r = tests.twoSampleTTest(v1, v2, { equalVar: eqVar, alpha });
          return { p: r.p, testName: eqVar ? 'Student t' : 'Welch t' };
        }
        const r = tests.mannWhitneyU(v1, v2, { alpha });
        return { p: r.p, testName: 'Mann–Whitney U' };
      }

      const cleanObjs = valid.map(g => ({ label: g.label, values: desc.cleanNumeric(g.values).values }));
      const cleanArrs = cleanObjs.map(g => g.values);
      if (normOk) {
        let eqVar = false;
        try {
          const lev = assumptions.leveneTest(cleanArrs, 'median', alpha);
          eqVar = Boolean(lev && lev.passed === true);
        } catch {}
        if (eqVar) {
          const r = tests.oneWayAnova(cleanObjs, alpha);
          return { p: r.p, testName: 'Tek yönlü ANOVA' };
        }
        const r = tests.welchAnova(cleanObjs, alpha);
        return { p: r.p, testName: 'Welch ANOVA' };
      }
      const r = tests.kruskalWallis(cleanObjs, alpha);
      return { p: r.p, testName: 'Kruskal–Wallis' };
    } catch {
      return { p: null, testName: '' };
    }
  }

  function testCategoricalAcrossGroups(rows, varCol, groupCol, alpha) {
    const a = [];
    const b = [];
    rows.forEach(r => {
      if (!isMiss(r[varCol]) && !isMiss(r[groupCol])) {
        a.push(String(r[varCol]).trim());
        b.push(String(r[groupCol]).trim());
      }
    });
    if (a.length < 2) return { p: null, testName: '' };
    try {
      const ct = desc.buildContingencyTable(a, b);
      if (ct.rowLabels.length < 2 || ct.colLabels.length < 2) return { p: null, testName: '' };
      const chk = assumptions.checkContingencyAssumptions(ct.matrix);
      const is2x2 = ct.rowLabels.length === 2 && ct.colLabels.length === 2;
      if (is2x2 && chk && !chk.passed) {
        const r = tests.fisherExactTest(ct, alpha);
        return { p: r.p, testName: 'Fisher kesin' };
      }
      const r = tests.chiSquareIndependence(ct, { alpha });
      return { p: r.p, testName: 'Ki-kare' };
    } catch {
      return { p: null, testName: '' };
    }
  }

  function buildApaTable1(opts) {
    opts = opts || {};
    const rows = opts.rows || [];
    const profiles = opts.profiles || (profiler ? profiler.profileDataset(opts.headers || [], rows) : []);
    const allHeaders = opts.headers || profiles.map(p => p.name);
    const rawGroup = opts.groupCol || '';
    const hasGroup = Boolean(rawGroup && !rawGroup.startsWith('(Grupsuz') && allHeaders.includes(rawGroup));
    const groupCol = hasGroup ? rawGroup : null;
    const numericFormat = opts.numericFormat || 'auto';
    const includeP = hasGroup && opts.includeP !== false;
    const alpha = typeof opts.alpha === 'number' ? opts.alpha : 0.05;

    let selectedCols = Array.isArray(opts.selectedCols) && opts.selectedCols.length
      ? opts.selectedCols.filter(c => allHeaders.includes(c) && c !== groupCol)
      : profiles.filter(p => !p.isIdLike && p.name !== groupCol).slice(0, 8).map(p => p.name);

    if (!selectedCols.length) {
      throw new Error('Tablo 1 için en az bir değişken seçin.');
    }

    // Gruplama
    const groupOrder = [];
    const groupBuckets = new Map();
    if (groupCol) {
      rows.forEach(r => {
        if (isMiss(r[groupCol])) return;
        const g = String(r[groupCol]).trim();
        if (!groupBuckets.has(g)) {
          groupOrder.push(g);
          groupBuckets.set(g, []);
        }
        groupBuckets.get(g).push(r);
      });
    }
    const useGroups = hasGroup && groupOrder.length >= 2 && groupOrder.length <= 12;
    const usedGroupList = useGroups ? groupOrder : [];
    const totalN = useGroups ? usedGroupList.reduce((s, g) => s + groupBuckets.get(g).length, 0) : rows.length;
    const showP = useGroups && includeP;

    const headers = ['Değişken', `Tüm Örneklem (N = ${totalN})`];
    usedGroupList.forEach(g => headers.push(`${g} (n = ${groupBuckets.get(g).length})`));
    if (showP) headers.push('p-değeri');

    const tableRows = [];
    const usedTests = new Set();

    selectedCols.forEach(col => {
      const prof = profiles.find(p => p.name === col);
      const isNum = prof ? Boolean(prof.isNumeric) : false;

      if (isNum) {
        const allVals = rows.map(r => r[col]);
        const groupVals = usedGroupList.map(g => ({ label: g, values: groupBuckets.get(g).map(r => r[col]) }));
        let pVal = null;
        let testName = '';
        if (showP) {
          const tRes = testNumericAcrossGroups(groupVals, alpha);
          pVal = tRes.p;
          testName = tRes.testName;
          if (testName) usedTests.add(testName);
        }

        let fmt = numericFormat;
        if (fmt === 'auto') {
          const cleanAll = desc.cleanNumeric(allVals).values;
          let isNorm = false;
          if (cleanAll.length >= 3) {
            try {
              const sw = assumptions.shapiroWilk(cleanAll, alpha);
              isNorm = Boolean(sw && sw.passed === true);
            } catch {}
          }
          fmt = isNorm ? 'mean_sd' : 'median_iqr';
        }

        if (fmt === 'both') {
          const cells1 = [`${col}, Ort. ± SS`, fmtMeanSd(allVals)];
          usedGroupList.forEach((_, gi) => cells1.push(fmtMeanSd(groupVals[gi].values)));
          if (showP) cells1.push(pVal !== null ? fmtP(pVal) : '—');
          tableRows.push({ cells: cells1, highlight: pVal !== null && pVal < alpha });

          const cells2 = [`${col}, Medyan (ÇAG)`, fmtMedianIqr(allVals)];
          usedGroupList.forEach((_, gi) => cells2.push(fmtMedianIqr(groupVals[gi].values)));
          if (showP) cells2.push('');
          tableRows.push({ cells: cells2, isSubRow: true });
        } else {
          const useMean = fmt === 'mean_sd';
          const labelSuffix = useMean ? 'Ort. ± SS' : 'Medyan (ÇAG)';
          const fn = useMean ? fmtMeanSd : fmtMedianIqr;
          const cells = [`${col}, ${labelSuffix}`, fn(allVals)];
          usedGroupList.forEach((_, gi) => cells.push(fn(groupVals[gi].values)));
          if (showP) cells.push(pVal !== null ? fmtP(pVal) : '—');
          tableRows.push({ cells, highlight: pVal !== null && pVal < alpha });
        }
      } else {
        // Kategorik değişken: başlık satırı + girintili düzeyler
        const validRowsAll = rows.filter(r => !isMiss(r[col]));
        const levels = Array.from(new Set(validRowsAll.map(r => String(r[col]).trim())));
        levels.sort((a, b) => a.localeCompare(b, 'tr-TR'));

        let pVal = null;
        if (showP) {
          const tRes = testCategoricalAcrossGroups(rows, col, groupCol, alpha);
          pVal = tRes.p;
          if (tRes.testName) usedTests.add(tRes.testName);
        }

        const headCells = [`${col}, n (%)`, ''];
        usedGroupList.forEach(() => headCells.push(''));
        if (showP) headCells.push(pVal !== null ? fmtP(pVal) : '—');
        tableRows.push({ cells: headCells, isCategoryHeader: true, highlight: pVal !== null && pVal < alpha });

        levels.slice(0, 12).forEach(lvl => {
          const allCount = validRowsAll.filter(r => String(r[col]).trim() === lvl).length;
          const allPct = validRowsAll.length ? (allCount / validRowsAll.length) * 100 : 0;
          const cells = [lvl, `${allCount} (%${fmtNum(allPct, 1)})`];
          usedGroupList.forEach(g => {
            const gValid = groupBuckets.get(g).filter(r => !isMiss(r[col]));
            const gCnt = gValid.filter(r => String(r[col]).trim() === lvl).length;
            const gPct = gValid.length ? (gCnt / gValid.length) * 100 : 0;
            cells.push(`${gCnt} (%${fmtNum(gPct, 1)})`);
          });
          if (showP) cells.push('');
          tableRows.push({ cells, isSubRow: true });
        });
      }
    });

    const title = (opts.title || '').trim() || (groupCol
      ? `Tablo 1. ${groupCol} Gruplarına Göre Demografik ve Betimsel Özellikler`
      : 'Tablo 1. Örneklem Betimsel Özellikleri');

    const footParts = ['Sayısal değişkenler ortalama ± standart sapma (Ort. ± SS) veya medyan (çeyrekler arası genişlik, ÇAG); kategorik değişkenler frekans (%) olarak özetlenmiştir.'];
    if (showP && usedTests.size) {
      footParts.push(`Uygulanan karşılaştırma testleri: ${Array.from(usedTests).join(', ')} (α = ${fmtNum(alpha, 2)}).`);
    }
    const footnote = footParts.join(' ');

    const colVecR = selectedCols.map(c => `"${c}"`).join(', ');
    const rCode = [
      `# Kamgouz — ${title}`,
      'library(gtsummary)',
      `vars <- c(${colVecR})`,
      groupCol
        ? `tbl_summary(veri[, c(vars, "${groupCol}")], by = "${groupCol}") %>% add_p() %>% add_overall()`
        : 'tbl_summary(veri[, vars])'
    ].join('\n');

    const pyCode = [
      `# Kamgouz — ${title}`,
      'import pandas as pd',
      `cols = [${colVecR}]`,
      groupCol
        ? `print(veri.groupby("${groupCol}")[cols].describe(include="all"))`
        : 'print(veri[cols].describe(include="all"))'
    ].join('\n');

    return {
      isApaTable1: true,
      title,
      groupCol: groupCol || '',
      numericFormat,
      includeP: showP,
      selectedCols,
      headers,
      rows: tableRows,
      footnote,
      rCode,
      pyCode
    };
  }

  function renderApaTableHTML(tbl) {
    if (!tbl) return '';
    const head = tbl.headers.map((h, idx) =>
      `<th class="${idx === 0 ? 'apa-left' : 'apa-num'}">${esc(h)}</th>`
    ).join('');
    const body = tbl.rows.map(r => {
      const cls = [
        r.isCategoryHeader ? 'apa-cat-head' : '',
        r.isSubRow ? 'apa-subrow' : '',
        r.highlight ? 'apa-sig' : ''
      ].filter(Boolean).join(' ');
      const tds = r.cells.map((c, idx) =>
        `<td class="${idx === 0 ? 'apa-left' : 'apa-num'}">${esc(c)}</td>`
      ).join('');
      return `<tr class="${cls}">${tds}</tr>`;
    }).join('');
    return `
      <div class="apa-table-block">
        <div class="apa-table-title">${esc(tbl.title)}</div>
        <div class="table-wrap">
          <table class="apa-table rpt-table">
            <thead><tr>${head}</tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${tbl.footnote ? `<div class="apa-table-note"><em>Not.</em> ${esc(tbl.footnote)}</div>` : ''}
      </div>
    `;
  }

  function tableToTSV(tbl) {
    if (!tbl) return '';
    const lines = [tbl.title, tbl.headers.join('\t')];
    tbl.rows.forEach(r => lines.push(r.cells.join('\t')));
    if (tbl.footnote) lines.push(`Not. ${tbl.footnote}`);
    return lines.join('\n');
  }

  return {
    buildApaTable1,
    renderApaTableHTML,
    tableToTSV
  };
});
