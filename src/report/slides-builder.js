/* ============================================================================
 * Kamgouz — Birleşik Çoklu-Problem Otomatik Sunum Üretici (v2)
 * ----------------------------------------------------------------------------
 * Tüm 5 rapor bölümünü, eklenen tüm testleri ve özel grafikleri 16:9 slaytlara
 * dönüştürür. Benzersiz `figId` ile PNG grafikleri `.pptx` içine gömer.
 * ============================================================================ */
(function (root, factory) {
  let dist, report, pptx, palettes;
  if (typeof module === 'object' && module.exports) {
    dist = require('../core/distributions.js');
    report = require('./report-builder.js');
    pptx = require('./pptx-exporter.js');
    palettes = require('../viz/output-palettes.js');
  } else {
    dist = root.IAYB.dist;
    report = root.IAYB.report;
    pptx = root.IAYB.pptx;
    palettes = root.IAYB.palettes;
  }
  const api = factory(dist, report, pptx, palettes);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.slides = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dist, report, pptx, palettes) {
  'use strict';

  function getPal(deck) {
    if (deck && deck.palette) return deck.palette;
    if (palettes && typeof palettes.getActive === 'function') return palettes.getActive();
    return {
      primary: '#1F4E79', secondary: '#2E75B6', accent: '#B45309', dark: '#1E293B',
      border: '#CBD5E1', softBg: '#F1F5F9', hiBg: '#E6EFF8', hiText: '#1F4E79'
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

  function chunk(arr, size) {
    const out = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
  }

  function buildSlideDeckFromUnified(uModel) {
    const slides = [];

    // 1. Kapak
    slides.push({
      kind: 'cover',
      badge: 'İSTATİSTİK ANALİZ YARDIMCI BİRİMİ',
      title: uModel.meta.title,
      subtitle: `${uModel.datasetName} · ${uModel.problemCount} İstatistiksel Problem · ${uModel.figureCount} Grafik`,
      metaLines: [
        `Kurum / Ders: ${uModel.meta.institution}`,
        `Hazırlayan: ${uModel.meta.author}    |    Tarih: ${uModel.meta.date}`,
        `Veri Boyutu: N = ${uModel.rowCount} gözlem, ${uModel.colCount} değişken`
      ]
    });

    // 2. Giriş & Veri İnceleme Özeti
    slides.push({
      kind: 'content',
      section: '1–2 · GİRİŞ VE VERİ İNCELEME',
      title: 'Çalışma Kapsamı ve Değişken Özeti',
      table: uModel.numSummaryTable
        ? {
            title: uModel.numSummaryTable.title,
            headers: ['Değişken', 'n', 'Ort.', 'SS', 'Medyan', 'Min–Maks'],
            rows: uModel.numSummaryTable.rows.slice(0, 7).map(r => ({
              cells: [r.cells[0], r.cells[1], r.cells[2], r.cells[3], r.cells[4], `${r.cells[6]} – ${r.cells[7]}`]
            }))
          }
        : uModel.dictTable,
      bullets: [
        `Veri seti: ${uModel.datasetName} (N = ${uModel.rowCount}, ${uModel.colCount} değişken)`,
        `Toplam ${uModel.problemCount} istatistiksel problem ve ${uModel.figureCount} grafik incelenmiştir.`
      ]
    });

    // 2B. Özel APA Tablo 1 Özetleri (varsa)
    (uModel.customTables || []).forEach((ct, ti) => {
      slides.push({
        kind: 'content',
        section: '2 · APA TABLO 1 ÖZETİ',
        title: ct.title || `APA Tablo 1 (${ti + 1})`,
        table: {
          title: ct.title,
          headers: ct.headers,
          rows: (ct.rows || []).slice(0, 12).map(r => ({ cells: r.cells, highlight: r.highlight }))
        },
        bullets: ct.footnote ? [ct.footnote] : []
      });
    });

    // 3. Veri İnceleme Grafikleri (varsa 2'şerli slaytlar)
    chunk(uModel.edaCharts, 2).forEach((pair, gi) => {
      slides.push({
        kind: 'content',
        section: '2 · VERİ İNCELEME GRAFİKLERİ',
        title: `Keşifsel Görselleştirme (${gi + 1})`,
        chartKeys: pair.map(f => f.figId),
        svgs: pair.map(f => ({ key: f.figId, svg: f.svg, caption: `Şekil ${f.figNumber}. ${f.caption}` }))
      });
    });

    // 4. İncelenecek Problemler Matrisi
    slides.push({
      kind: 'content',
      section: '3 · VERİ ANALİZİ VE PROBLEMLER',
      title: 'İncelenecek Problemler ve Seçilen Yöntemler',
      table: uModel.planTable,
      bullets: [
        'Tüm problemlerde normallik (Shapiro–Wilk), varyans homojenliği (Bartlett / Levene) ve beklenen frekans varsayımları denetlenmiştir.'
      ],
      highlightBox: true
    });

    // 5. Her Problem İçin Bulgular, Post-Hoc ve Grafikler
    uModel.problems.forEach(p => {
      slides.push({
        kind: 'content',
        section: `4.${p.number} · PROBLEM ${p.number}`,
        title: p.title,
        kpis: [
          { label: p.statisticLabel, value: p.statisticVal, sub: 'Test İstatistiği' },
          { label: 'Serbestlik Derecesi', value: p.dfTxt, sub: 'sd' },
          { label: 'p-Değeri', value: p.pTxt, sub: `α = ${dist.fmtTR(p.alpha, 2)}`, accent: p.reject === true },
          { label: 'Etki / Varsayım', value: p.effectTxt.split('=')[1]?.trim() || '—', sub: p.effectTxt.split('=')[0]?.trim() || '' }
        ],
        table: p.detailTables.length ? p.detailTables[0] : p.mainTable,
        bullets: [`${p.verdictBadge} — ${p.academicSentence}`],
        highlightBox: true
      });

      if (p.postHocTable) {
        slides.push({
          kind: 'content',
          section: `4.${p.number} · POST-HOC`,
          title: `Problem ${p.number}: ${p.postHocTable.title}`,
          table: p.postHocTable
        });
      }

      chunk(p.figures, 2).forEach((pair, gi) => {
        slides.push({
          kind: 'content',
          section: `4.${p.number} · PROBLEM ${p.number} GRAFİKLERİ`,
          title: `${p.title} — Grafikler${p.figures.length > 2 ? ` (${gi + 1})` : ''}`,
          chartKeys: pair.map(f => f.figId),
          svgs: pair.map(f => ({ key: f.figId, svg: f.svg, caption: `Şekil ${f.figNumber}. ${f.caption}` }))
        });
      });
    });

    // Son Slayt: Toplu Sonuçlar
    slides.push({
      kind: 'content',
      section: '5 · SONUÇLAR',
      title: 'Genel Sonuçlar ve Toplu Özet',
      table: uModel.summaryResultsTable,
      bullets: uModel.meta.notes ? [uModel.meta.notes] : [
        `İncelenen ${uModel.problemCount} problemden ${uModel.problems.filter(x => x.reject === true).length} tanesinde anlamlı sonuç elde edilmiştir.`
      ],
      highlightBox: true
    });

    return {
      title: uModel.meta.title,
      author: uModel.meta.author,
      institution: uModel.meta.institution,
      date: uModel.meta.date,
      palette: uModel.palette || getPal(),
      model: uModel,
      slides
    };
  }

  function buildSlideDeck(analysis, explained, config, meta) {
    const uModel = report.buildReportModel(analysis, explained, config, meta);
    return buildSlideDeckFromUnified(uModel);
  }

  function renderSingleSlideInner(slide, idx, total, pal) {
    const pv = palCssVars(pal);
    if (slide.kind === 'cover') {
      return `<div class="slide-frame slide-cover" style="${pv}">
        <div class="slide-cover-bar"></div>
        <div class="slide-cover-body">
          <div class="slide-badge">${esc(slide.badge)}</div>
          <h1>${esc(slide.title)}</h1>
          <p class="slide-sub">${esc(slide.subtitle)}</p>
          <div class="slide-cover-meta">${(slide.metaLines || []).map(l => `<div>${esc(l)}</div>`).join('')}</div>
        </div>
      </div>`;
    }
    const kpiHtml = (slide.kpis && slide.kpis.length)
      ? `<div class="sl-kpis">${slide.kpis.map(k => `<div class="sl-kpi ${k.accent ? 'sl-kpi-acc' : ''}"><div class="sl-kl">${esc(k.label)}</div><div class="sl-kv">${esc(k.value)}</div><div class="sl-ks">${esc(k.sub || '')}</div></div>`).join('')}</div>`
      : '';
    const tblHtml = slide.table
      ? `<table class="sl-tbl"><thead><tr>${slide.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${slide.table.rows.slice(0, 7).map(r => `<tr class="${r.highlight ? 'sl-hi' : ''}">${r.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      : '';
    const chartHtml = (slide.svgs && slide.svgs.length)
      ? `<div class="sl-charts ${slide.svgs.length === 1 ? 'single' : ''}">${slide.svgs.map(f => `<div class="sl-chart-box">${f.svg}<div class="sl-cap">${esc(f.caption)}</div></div>`).join('')}</div>`
      : '';
    const bulletsHtml = (slide.bullets && slide.bullets.length)
      ? `<ul class="sl-bullets ${slide.highlightBox ? 'sl-hi-box' : ''}">${slide.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`
      : '';

    return `<div class="slide-frame" style="${pv}">
      <div class="sl-head">
        <div class="sl-sec">${esc(slide.section)}</div>
        <h2>${esc(slide.title)}</h2>
      </div>
      <div class="sl-body">
        ${kpiHtml}
        ${chartHtml}
        ${tblHtml}
        ${bulletsHtml}
      </div>
      <div class="sl-foot">
        <span>Kamgouz</span>
        <span>${idx + 1} / ${total}</span>
      </div>
    </div>`;
  }

  function renderSlideStageHTML(deck, activeIdx) {
    const safeIdx = Math.max(0, Math.min(deck.slides.length - 1, activeIdx || 0));
    const main = renderSingleSlideInner(deck.slides[safeIdx], safeIdx, deck.slides.length, deck.palette);
    const thumbs = deck.slides.map((s, i) => `
      <button type="button" class="sl-thumb ${i === safeIdx ? 'active' : ''}" data-sidx="${i}">
        <span class="sl-tn">${i + 1}</span>
        <span class="sl-tt">${esc(s.title)}</span>
      </button>`).join('');
    return `
      <div class="sl-stage-wrap">
        <div class="sl-stage">${main}</div>
        <div class="sl-controls">
          <button type="button" class="btn btn-sm" id="slPrev">← Önceki Slayt</button>
          <span style="font-size:12.5px;font-weight:700;color:var(--text-muted);">Slayt ${safeIdx + 1} / ${deck.slides.length}</span>
          <button type="button" class="btn btn-sm" id="slNext">Sonraki Slayt →</button>
        </div>
        <div class="sl-thumbs">${thumbs}</div>
      </div>`;
  }

  function buildStandaloneSlidesHTML(deck) {
    const p = getPal(deck);
    const allSlides = deck.slides.map((s, i) => `<section class="deck-slide ${i === 0 ? 'active' : ''}">${renderSingleSlideInner(s, i, deck.slides.length, p)}</section>`).join('\n');
    return `<!DOCTYPE html>
<html lang="tr"><head><meta charset="UTF-8"/><title>${esc(deck.title)} — Sunum</title>
<style>
  *{box-sizing:border-box;} body{margin:0;background:#1e293b;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;height:100vh;display:flex;align-items:center;justify-content:center;overflow:hidden;}
  .deck-slide{display:none;width:96vw;max-width:1180px;aspect-ratio:16/9;}
  .deck-slide.active{display:block;}
  .slide-frame{width:100%;height:100%;background:#fff;border-radius:4px;display:flex;flex-direction:column;overflow:hidden;border:1px solid ${p.border};}
  .slide-cover{background:${p.primary};color:#fff;} .slide-cover-bar{height:10px;background:${p.accent};}
  .slide-cover-body{flex:1;padding:56px 64px;display:flex;flex-direction:column;justify-content:center;}
  .slide-badge{color:#e2e8f0;font-weight:700;font-size:13px;letter-spacing:.08em;margin-bottom:14px;}
  .slide-cover h1{font-size:38px;margin:0 0 12px 0;line-height:1.2;} .slide-sub{font-size:19px;color:#e2e8f0;margin:0 0 32px 0;}
  .slide-cover-meta{background:${p.dark};border:1px solid ${p.border};border-radius:4px;padding:16px 20px;font-size:14px;color:#fff;line-height:1.8;}
  .sl-head{background:${p.primary};border-bottom:3px solid ${p.accent};color:#fff;padding:16px 32px;} .sl-sec{font-size:11px;font-weight:700;color:#e2e8f0;letter-spacing:.08em;} .sl-head h2{margin:2px 0 0 0;font-size:22px;}
  .sl-body{flex:1;padding:20px 32px;display:flex;flex-direction:column;gap:12px;overflow:hidden;}
  .sl-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;}
  .sl-kpi{background:${p.softBg};border:1px solid ${p.border};border-radius:4px;padding:10px 12px;} .sl-kpi-acc{background:${p.hiBg};border-color:${p.accent};}
  .sl-kl{font-size:10px;font-weight:700;color:${p.primary};text-transform:uppercase;} .sl-kpi-acc .sl-kl{color:${p.hiText};} .sl-kv{font-size:22px;font-weight:800;color:${p.dark};margin:2px 0;} .sl-ks{font-size:10px;color:#475569;}
  .sl-tbl{width:100%;border-collapse:collapse;font-size:11.5px;} .sl-tbl th,.sl-tbl td{border:1px solid ${p.border};padding:6px 8px;text-align:left;}
  .sl-tbl th{background:${p.primary};color:#fff;} .sl-hi td{background:${p.hiBg};color:${p.hiText};font-weight:700;}
  .sl-charts{display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:1;align-items:center;}
  .sl-charts.single{grid-template-columns:1fr;max-width:740px;margin:0 auto;}
  .sl-chart-box svg{width:100%;height:auto;max-height:360px;display:block;}
  .sl-cap{text-align:center;font-size:10.5px;color:#475569;margin-top:4px;}
  .sl-bullets{margin:0;padding:10px 16px 10px 28px;font-size:13.5px;color:${p.dark};line-height:1.5;}
  .sl-hi-box{background:${p.softBg};border:1px solid ${p.border};border-left:4px solid ${p.accent};border-radius:2px;}
  .sl-foot{display:flex;justify-content:space-between;padding:8px 32px;border-top:1px solid ${p.border};font-size:11px;color:#64748b;}
  .nav-bar{position:fixed;bottom:14px;right:18px;display:flex;gap:8px;z-index:20;}
  .nav-bar button{background:${p.dark};color:#fff;border:1px solid ${p.border};padding:6px 12px;border-radius:4px;cursor:pointer;font-weight:700;}
  .nav-bar button:hover{background:${p.accent};}
  @page{size:A4 landscape;margin:0;}
  @media print{body{display:block;height:auto;overflow:visible;background:#fff;}.nav-bar{display:none;}.deck-slide{display:block!important;width:297mm;height:210mm;max-width:none;page-break-after:always;}.slide-frame{border-radius:0;border:none;}}
</style></head>
<body>${allSlides}
<div class="nav-bar"><button onclick="go(-1)">←</button><button onclick="go(1)">→</button><button onclick="document.documentElement.requestFullscreen?.()">Tam Ekran</button></div>
<script>let cur=0;const els=[...document.querySelectorAll('.deck-slide')];function go(d){els[cur].classList.remove('active');cur=(cur+d+els.length)%els.length;els[cur].classList.add('active');}document.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='f')document.documentElement.requestFullscreen?.();});</script></body></html>`;
  }

  async function buildPPTXBlob(deck) {
    const pngMap = {};
    const allFigs = (deck.model && deck.model.allFigures) || [];
    for (const f of allFigs) {
      const png = await pptx.svgToPngDataUrl(f.svg, 1100, 660);
      if (png) pngMap[f.figId] = png;
    }
    const bytes = pptx.generatePPTXBytes(deck, pngMap);
    return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }

  function buildQuartoRevealQMD(deck) {
    const m = deck.model;
    const pSlides = (m.problems || []).map(p => `## Problem ${p.number}: ${p.title}

- **Yöntem:** ${p.methodName}
- **İstatistik:** ${p.statisticLabel} = ${p.statisticVal}, p = ${p.pTxt}
- **Karar:** ${p.verdictBadge}

${p.academicSentence}
`).join('\n---\n\n');

    return `---
title: "${m.meta.title.replace(/"/g, '\\"')}"
author: "${m.meta.author.replace(/"/g, '\\"')}"
institute: "${m.meta.institution.replace(/"/g, '\\"')}"
date: today
lang: tr
format:
  revealjs:
    theme: simple
    slide-number: true
    transition: fade
---

## 1. Giriş ve Veri İnceleme

${m.meta.intro}

---

## 2. İncelenecek Problemler

${(m.problems || []).map(p => `- **P${p.number}:** ${p.title} (${p.methodName})`).join('\n')}

---

${pSlides}

---

## Sonuçlar

${(m.problems || []).map(p => `- **P${p.number}:** ${p.academicSentence}`).join('\n')}
`;
  }

  return {
    buildSlideDeckFromUnified,
    buildSlideDeck,
    renderSingleSlideInner,
    renderSlideStageHTML,
    buildStandaloneSlidesHTML,
    buildPPTXBlob,
    buildQuartoRevealQMD
  };
});
