/* ============================================================================
 * Kamgouz — Arayüz Kontrolcüsü
 * 4 Sayfa (Ana Sayfa · Eğitim · Analiz · Rapor) · Hamburger İçerik Menüsü
 * Kullanıcı Seçimli Grafik ve Rapor Renk Şeması Yönetimi
 * ============================================================================ */
(function () {
  'use strict';

  const I = globalThis.IAYB;
  const dist = I.dist;
  const profiler = I.profiler;
  const decision = I.decision;
  const interpreter = I.interpreter;
  const rCode = I.rCode;
  const flowchart = I.flowchart;
  const charts = I.charts;
  const parser = I.parser;
  const samples = I.samples;
  const report = I.report;
  const slides = I.slides;
  const dataPrep = I.dataPrep;
  const tableBuilder = I.tableBuilder;

  const state = {
    page: 'home',
    analysisTab: 'tab-schema',
    reportTab: 'tab-rpt-builder',
    datasetName: '',
    sampleKey: 'birthwt',
    headers: [],
    rows: [],
    rawHeaders: [],
    rawRows: [],
    profiles: [],
    typeOverrides: {},
    dataPrepOps: [],
    goal: 'compare_k_indep',
    vars: {},
    alpha: 0.05,
    alternative: 'two.sided',
    postHocAdjust: 'bonferroni',
    overrideTest: null,
    analysis: null,
    explained: null,
    lastConfig: null,
    lastRCode: '',
    lastPyCode: '',
    anCodeLang: 'r',
    rptCodeLang: 'r',
    cgCodeLang: 'r',
    // v2 Çoklu Problem & Özel Grafik Kuyruğu + v6 Özel APA Tablo 1
    reportQueue: [],
    customCharts: [],
    customTables: [],
    probSeq: 1,
    chartSeq: 1,
    tableSeq: 1,
    reportModel: null,
    slideDeck: null,
    slideIdx: 0
  };

  const $ = id => document.getElementById(id);

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  I.showToast = showToast;

  function showError(msg) {
    const el = $('errorBanner');
    el.style.display = msg ? 'block' : 'none';
    el.textContent = msg ? 'Uyarı: ' + msg : '';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function safeFilename(base) {
    return String(base || 'kamgouz_rapor')
      .toLowerCase()
      .replace(/[^a-z0-9çğıöşü]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'kamgouz_rapor';
  }

  function getMeta() {
    return {
      title: $('metaTitle') ? $('metaTitle').value : '',
      author: $('metaAuthor') ? $('metaAuthor').value : 'Araştırmacı / Öğrenci',
      institution: $('metaInst') ? $('metaInst').value : 'Hacettepe Üniversitesi · İstatistik Bölümü',
      intro: $('metaIntro') ? $('metaIntro').value : '',
      notes: $('metaNotes') ? $('metaNotes').value : ''
    };
  }

  function updateQueueBadge() {
    const autoFigCount = state.reportQueue.reduce((s, p) => s + p.autoCharts.filter(c => c.enabled).length, 0);
    const totalFigs = autoFigCount + state.customCharts.length;
    const badge = $('queueBadge');
    if (badge) badge.textContent = `Rapor: ${state.reportQueue.length} Test · ${totalFigs} Grafik`;
    const cnt = $('navReportCount');
    if (cnt) cnt.textContent = String(state.reportQueue.length);
    const mCnt = $('mobileReportCount');
    if (mCnt) mCnt.textContent = String(state.reportQueue.length);
    const rptSum = $('rptDatasetSummary');
    if (rptSum) {
      const ds = state.datasetName || 'Veri bekleniyor';
      const rowsTxt = state.rows.length ? ` (${state.rows.length} satır × ${state.headers.length} sütun)` : '';
      rptSum.textContent = `${ds}${rowsTxt} · Kuyrukta ${state.reportQueue.length} Test, ${totalFigs} Grafik`;
    }
  }

  /* --------------------------------------------------------------------------
   * Grafik ve Rapor Renk Şeması Yönetimi (Site Temasından Bağımsız)
   * ------------------------------------------------------------------------ */
  function renderPaletteSwatches(containerId, pal) {
    const el = $(containerId);
    if (!el || !pal) return;
    const colors = [pal.primary, pal.secondary, pal.accent].concat((pal.series || []).slice(0, 5));
    const unique = Array.from(new Set(colors)).slice(0, 6);
    el.innerHTML = unique.map(c => `<span class="swatch-chip" style="background:${esc(c)}" title="${esc(c)}"></span>`).join('');
  }

  function applyOutputPalette(paletteId, customOverride, silent) {
    if (!I.palettes) return;
    const pal = I.palettes.setActive(paletteId, customOverride);
    const isCustom = pal.id === 'custom';
    const customCols = I.palettes.getCustomColors();

    ['outputPaletteSelectAn', 'outputPaletteSelectRpt'].forEach(id => {
      const sel = $(id);
      if (sel && sel.value !== pal.id) sel.value = pal.id;
    });
    ['customColorWrapAn', 'customColorWrapRpt'].forEach(id => {
      const w = $(id);
      if (w) w.style.display = isCustom ? 'flex' : 'none';
    });
    ['customColorPrimaryAn', 'customColorPrimaryRpt'].forEach(id => {
      const inp = $(id);
      if (inp && inp.value.toUpperCase() !== customCols.primary) inp.value = customCols.primary;
    });
    ['customColorAccentAn', 'customColorAccentRpt'].forEach(id => {
      const inp = $(id);
      if (inp && inp.value.toUpperCase() !== customCols.accent) inp.value = customCols.accent;
    });
    renderPaletteSwatches('paletteSwatchesAn', pal);
    renderPaletteSwatches('paletteSwatchesRpt', pal);

    // Kuyruktaki otomatik grafik SVG'lerini enabled bilgisini koruyarak yenile
    state.reportQueue.forEach(p => {
      const enabledMap = new Map(p.autoCharts.map(ac => [ac.figKey, ac.enabled]));
      p.autoCharts = report.collectCharts(p.analysis).map(c => ({
        figKey: c.key,
        enabled: enabledMap.has(c.key) ? enabledMap.get(c.key) : true,
        caption: c.caption,
        svg: c.svg
      }));
    });

    // Özel grafik SVG'lerini spec üzerinden yenile
    state.customCharts.forEach(c => {
      if (!c.spec || !state.rows.length) return;
      try {
        const rebuilt = charts.buildCustomChart(c.spec, state.rows, state.profiles);
        c.svg = rebuilt.svg;
      } catch {}
    });

    if (state.analysis) {
      renderAssumptionsTab(state.analysis);
      renderChartsTab(state.analysis);
    }
    if (state.rows.length) {
      previewCustomChart();
      renderReportViews();
    }
    if (state.eduApi && typeof state.eduApi.rerender === 'function') {
      state.eduApi.rerender();
    }
    if (I.customSelect && typeof I.customSelect.syncAll === 'function') {
      I.customSelect.syncAll();
    }
    if (!silent) showToast(`Grafik ve rapor renk şeması güncellendi: ${pal.label}`);
  }

  function initOutputPalettes() {
    if (!I.palettes) return;
    const list = I.palettes.list();
    const optsHtml = list.map(p => `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('');

    ['outputPaletteSelectAn', 'outputPaletteSelectRpt'].forEach(id => {
      const sel = $(id);
      if (!sel) return;
      sel.innerHTML = optsHtml;
      sel.addEventListener('change', () => applyOutputPalette(sel.value));
    });

    const bindColorPair = (pId, aId) => {
      const pEl = $(pId), aEl = $(aId);
      if (pEl) pEl.addEventListener('input', () => applyOutputPalette('custom', { primary: pEl.value, accent: aEl ? aEl.value : undefined }, true));
      if (aEl) aEl.addEventListener('input', () => applyOutputPalette('custom', { primary: pEl ? pEl.value : undefined, accent: aEl.value }, true));
    };
    bindColorPair('customColorPrimaryAn', 'customColorAccentAn');
    bindColorPair('customColorPrimaryRpt', 'customColorAccentRpt');

    const active = I.palettes.getActive();
    renderPaletteSwatches('paletteSwatchesAn', active);
    renderPaletteSwatches('paletteSwatchesRpt', active);
  }

  /* --------------------------------------------------------------------------
   * Hamburger İçerik Çekmecesi (Aktif Sayfa İçindekiler Dizini)
   * ------------------------------------------------------------------------ */
  function closeAllMegaMenus() {
    ['navEduDropdown', 'navToolsDropdown'].forEach(id => {
      const d = $(id);
      if (d) d.classList.remove('open');
      const b = d && d.querySelector('.nav-drop-trigger');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  function openDrawer() {
    closeAllMegaMenus();
    renderDrawerToc();
    const d = $('contentDrawer'), b = $('drawerBackdrop'), h = $('btnHamburger');
    if (d) { d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); }
    if (b) { b.classList.add('open'); b.setAttribute('aria-hidden', 'false'); }
    if (h) h.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    const d = $('contentDrawer'), b = $('drawerBackdrop'), h = $('btnHamburger');
    if (d) { d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); }
    if (b) { b.classList.remove('open'); b.setAttribute('aria-hidden', 'true'); }
    if (h) h.setAttribute('aria-expanded', 'false');
  }

  function smoothScrollToY(targetY, duration) {
    duration = duration || 620;
    const startY = window.scrollY || window.pageYOffset || 0;
    const diff = targetY - startY;
    if (Math.abs(diff) < 4) return;
    const t0 = performance.now();
    const easeOutQuint = x => 1 - Math.pow(1 - x, 5);
    const step = now => {
      const p = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, startY + diff * easeOutQuint(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function scrollToTarget(elId) {
    setTimeout(() => {
      const el = document.getElementById(elId);
      if (el) {
        const y = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - 72;
        smoothScrollToY(Math.max(0, y), 620);
      }
    }, 40);
  }

  function renderDrawerToc() {
    const toc = $('drawerPageToc');
    const titleEl = $('drawerTocTitle');
    if (!toc) return;

    document.querySelectorAll('#drawerGlobalNav [data-drawer-page]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.drawerPage === state.page);
    });

    const p = state.page;
    let html = '';

    if (p === 'home') {
      if (titleEl) titleEl.textContent = 'Ana Sayfa İçeriği';
      const items = [
        { id: 'home-hero', label: '00 · Hero ve Video Alanı' },
        { id: 'home-showcase', label: '01 · Platform Vitrini' },
        { id: 'home-manifesto', label: '02 · Mimari Yaklaşım' },
        { id: 'home-workflow', label: '03 · Platform Dizini (/0.1–/0.5)' },
        { id: 'home-curriculum', label: '04 · Ders Kapsamı ve Senaryolar' },
        { id: 'home-cta', label: '05 · Hemen Başlayın' }
      ];
      html = items.map(it => `<button type="button" class="drawer-item" data-toc-id="${it.id}">↳ ${esc(it.label)}</button>`).join('');
    } else if (p === 'charts') {
      if (titleEl) titleEl.textContent = 'D3 Grafik Galerisi (174)';
      const cats = (I.d3GalleryData && I.d3GalleryData.CATEGORIES) || [];
      html += `<button type="button" class="drawer-item" data-toc-d3-cat="ALL">↳ Tümü (174 Grafik)</button>`;
      html += cats.map(c => `<button type="button" class="drawer-item" data-toc-d3-cat="${esc(c.id)}">↳ ${esc(c.label)} (${c.count})</button>`).join('');
    } else if (p === 'education') {
      if (titleEl) titleEl.textContent = 'Eğitim Sayfası İçeriği';
      if (state.eduApi && typeof state.eduApi.getOutline === 'function') {
        const outline = state.eduApi.getOutline();
        html += `<div class="drawer-subhead">Aktif: ${esc(outline.moduleTitle)}</div>`;
        html += outline.sections.map(s => `<button type="button" class="drawer-item indent" data-toc-id="${s.id}">${esc(s.label)}</button>`).join('');
        html += `<div class="drawer-subhead">Tüm Ders Modülleri</div>`;
        html += outline.modules.map(m => `<button type="button" class="drawer-item ${m.active ? 'active' : ''}" data-toc-mod="${m.id}">${m.order}. ${esc(m.shortTitle)}</button>`).join('');
      }
    } else if (p === 'analysis') {
      if (titleEl) titleEl.textContent = 'Analiz Sayfası İçeriği';
      html += `<div class="drawer-subhead">Sol Panel Adımları</div>`;
      html += [
        { id: 'an-sec-data', label: '1. Veri Girişi' },
        { id: 'an-sec-vars', label: '2. Amaç ve Değişkenler' },
        { id: 'an-sec-types', label: '3. Değişken Türleri' },
        { id: 'an-sec-palette', label: '4. Grafik ve Rapor Renkleri' }
      ].map(it => `<button type="button" class="drawer-item indent" data-toc-id="${it.id}">${esc(it.label)}</button>`).join('');
      html += `<div class="drawer-subhead">Analiz Görünümleri</div>`;
      html += `<button type="button" class="drawer-item" data-toc-id="recBanner">Önerilen Test Özeti</button>`;
      html += [
        { tab: 'tab-schema', label: 'Karar Şeması' },
        { tab: 'tab-assumptions', label: 'Varsayım Denetimi' },
        { tab: 'tab-result', label: 'Test Sonucu ve Yorum' },
        { tab: 'tab-charts', label: 'Grafiksel Veri Analizi' },
        { tab: 'tab-rcode', label: 'R ve Quarto Kodu' }
      ].map(t => `<button type="button" class="drawer-item ${state.analysisTab === t.tab ? 'active' : ''}" data-toc-an-tab="${t.tab}">${esc(t.label)}</button>`).join('');
    } else if (p === 'report') {
      if (titleEl) titleEl.textContent = 'Rapor Sayfası İçeriği';
      html += `<div class="drawer-subhead">1. Rapor Kurgusu</div>`;
      html += [
        { tab: 'tab-rpt-builder', id: 'rpt-cfg-meta', label: 'Kimlik ve Giriş Bilgileri' },
        { tab: 'tab-rpt-builder', id: 'rpt-cfg-queue', label: 'Problem Kuyruğu' },
        { tab: 'tab-rpt-builder', id: 'rpt-cfg-charts', label: 'Özel Grafik Oluşturucu' }
      ].map(it => `<button type="button" class="drawer-item indent" data-toc-rpt-tab="${it.tab}" data-toc-target="${it.id}">${esc(it.label)}</button>`).join('');
      html += `<div class="drawer-subhead">2. Birleşik Rapor Bölümleri</div>`;
      html += [
        { id: 'sec-1', label: '1. Giriş' },
        { id: 'sec-2', label: '2. Veri İnceleme' },
        { id: 'sec-3', label: '3. Veri Analizi ve Problemler' },
        { id: 'sec-4', label: '4. Problemlerin İncelenmesi' },
        { id: 'sec-5', label: '5. Sonuçlar' }
      ].map(it => `<button type="button" class="drawer-item indent" data-toc-rpt-tab="tab-rpt-doc" data-toc-target="${it.id}">${esc(it.label)}</button>`).join('');
      html += `<div class="drawer-subhead">Diğer Çıktılar</div>`;
      html += `<button type="button" class="drawer-item ${state.reportTab === 'tab-rpt-slides' ? 'active' : ''}" data-toc-rpt-tab="tab-rpt-slides">3. Birleşik 16:9 Sunum</button>`;
      html += `<button type="button" class="drawer-item ${state.reportTab === 'tab-rpt-tables' ? 'active' : ''}" data-toc-rpt-tab="tab-rpt-tables">4. Resmi Tablolar ve R Betiği</button>`;
    } else if (p === 'community') {
      if (titleEl) titleEl.textContent = 'Topluluk & Araştırma Günlüğü';
      html += `<button type="button" class="drawer-item" data-toc-blog="list">↳ Tüm Paylaşımlar</button>`;
      html += `<button type="button" class="drawer-item" data-toc-blog="new">↳ + Yeni Paylaşım Oluştur</button>`;
    }

    toc.innerHTML = html;

    toc.querySelectorAll('[data-toc-id]').forEach(btn => {
      btn.addEventListener('click', () => { closeDrawer(); scrollToTarget(btn.dataset.tocId); });
    });
    toc.querySelectorAll('[data-toc-d3-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        const targetBtn = document.querySelector(`#d3-gallery-mount [data-d3-cat="${btn.dataset.tocD3Cat}"]`);
        if (targetBtn) targetBtn.click();
      });
    });
    toc.querySelectorAll('[data-toc-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        if (state.eduApi) state.eduApi.openModule(btn.dataset.tocMod);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    toc.querySelectorAll('[data-toc-an-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        activateTab(btn.dataset.tocAnTab, $('teachTabs'));
        scrollToTarget('teachTabs');
      });
    });
    toc.querySelectorAll('[data-toc-rpt-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        activateTab(btn.dataset.tocRptTab, $('reportTabs'));
        if (btn.dataset.tocRptTab !== 'tab-rpt-builder') renderReportViews();
        scrollToTarget(btn.dataset.tocTarget || 'reportTabs');
      });
    });
    toc.querySelectorAll('[data-toc-blog]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        if (btn.dataset.tocBlog === 'new' && I.communityBlog) I.communityBlog.openComposer();
        else if (I.communityBlog) { setPage('community'); I.communityBlog.render(); }
      });
    });
  }

  function closeTransientOverlays() {
    closeAllMegaMenus();
    closeDrawer();
    closeDataPrepDrawer();
    if (I.accountPanel && typeof I.accountPanel.close === 'function') I.accountPanel.close();
    if (I.commandPalette && typeof I.commandPalette.close === 'function') I.commandPalette.close();
    ['atlasModal', 'testModal', 'previewModal', 'pasteModal', 'installAppModal'].forEach(id => {
      const m = $(id);
      if (m) m.classList.remove('open');
    });
  }

  function syncRouteHistory(opts) {
    opts = opts || {};
    try {
      const route = getCurrentRouteState();
      const nextHref = buildUrlFromRoute(route);
      if (nextHref === window.location.href) {
        window.history.replaceState(route, '', nextHref);
        return;
      }
      if (opts.replace) {
        window.history.replaceState(route, '', nextHref);
      } else {
        window.history.pushState(route, '', nextHref);
      }
    } catch {}
  }
  function parseRouteFromLocation() {
    const valid = ['home', 'education', 'analysis', 'charts', 'prompts', 'report', 'community'];
    try {
      const params = new URLSearchParams(window.location.search);
      const qPage = params.get('page');
      const qMode = params.get('mode');
      const rawPage = qPage || (qMode === 'report' ? 'report' : qMode === 'teach' ? 'analysis' : (window.IAYB_DEFAULT_PAGE || 'home'));
      const page = valid.includes(rawPage) ? rawPage : 'home';
      return {
        page,
        chart: params.get('chart') || null,
        cat: params.get('cat') || null,
        tab: params.get('tab') || null,
        mod: params.get('mod') || null,
        prompt: params.get('prompt') || null,
        post: params.get('post') || null,
        view: params.get('view') || null
      };
    } catch {
      return { page: window.IAYB_DEFAULT_PAGE || 'home' };
    }
  }

  function getCurrentRouteState() {
    const p = state.page || 'home';
    const r = { page: p };
    if (p === 'charts' && I.chartsGallery && typeof I.chartsGallery.getRouteState === 'function') {
      const cs = I.chartsGallery.getRouteState();
      if (cs.chart) r.chart = cs.chart;
      if (cs.cat && cs.cat !== 'ALL') r.cat = cs.cat;
    } else if (p === 'prompts' && I.promptsGallery && typeof I.promptsGallery.getRouteState === 'function') {
      const ps = I.promptsGallery.getRouteState();
      if (ps.prompt) r.prompt = ps.prompt;
      if (ps.cat && ps.cat !== 'ALL') r.cat = ps.cat;
    } else if (p === 'community' && I.communityBlog && typeof I.communityBlog.getRouteState === 'function') {
      const bs = I.communityBlog.getRouteState();
      if (bs.post) r.post = bs.post;
      else if (bs.view) r.view = bs.view;
    } else if (p === 'education' && state.eduApi && typeof state.eduApi.getModuleId === 'function') {
      const mid = state.eduApi.getModuleId();
      if (mid && mid !== 'mod-descriptive') r.mod = mid;
    } else if (p === 'report') {
      if (state.reportTab && state.reportTab !== 'tab-rpt-builder') r.tab = state.reportTab;
    } else if (p === 'analysis') {
      if (state.analysisTab && state.analysisTab !== 'tab-schema') r.tab = state.analysisTab;
    }
    return r;
  }

  function buildUrlFromRoute(route) {
    const url = new URL(window.location.href);
    ['page', 'mode', 'chart', 'cat', 'tab', 'mod', 'prompt', 'post', 'view'].forEach(k => url.searchParams.delete(k));
    if (route.page && route.page !== 'home') {
      url.searchParams.set('page', route.page);
    }
    if (route.chart) url.searchParams.set('chart', route.chart);
    if (route.cat && route.cat !== 'ALL') url.searchParams.set('cat', route.cat);
    if (route.tab) url.searchParams.set('tab', route.tab);
    if (route.mod) url.searchParams.set('mod', route.mod);
    if (route.prompt) url.searchParams.set('prompt', route.prompt);
    if (route.post) url.searchParams.set('post', route.post);
    if (route.view) url.searchParams.set('view', route.view);
    return url.toString();
  }

  I.syncRouteHistory = syncRouteHistory;

  /* --------------------------------------------------------------------------
   * Sayfa Yönlendirme ve Sekme Yönetimi
   * ------------------------------------------------------------------------ */
  const PAGE_TITLES = {
    home: 'Kamgouz — İstatistik ve Veri Analizi Platformu',
    education: 'Eğitim Modülleri — Kamgouz',
    analysis: 'İstatistiksel Analiz (31 Test) — Kamgouz',
    charts: '174 D3 Grafik Galerisi — Kamgouz',
    prompts: '50 Görsel Prompt Kütüphanesi — Kamgouz',
    report: 'Birleşik Raporlama ve Sunum — Kamgouz',
    community: 'Topluluk ve Araştırma Günlüğü — Kamgouz'
  };

  function setPage(page, opts) {
    opts = opts || {};
    const valid = ['home', 'education', 'analysis', 'charts', 'prompts', 'report', 'community'];
    const target = valid.includes(page) ? page : 'home';
    state.page = target;
    if (typeof document !== 'undefined' && PAGE_TITLES[target]) {
      document.title = PAGE_TITLES[target];
    }

    closeTransientOverlays();

    document.querySelectorAll('.page-view').forEach(el => {
      el.classList.toggle('active', el.id === `page-${target}`);
    });
    document.querySelectorAll('.main-nav .nav-btn').forEach(btn => {
      if (btn.id === 'btnNavEdu') {
        btn.classList.toggle('active', target === 'education');
      } else if (btn.id === 'btnNavTools') {
        btn.classList.toggle('active', ['analysis', 'charts', 'prompts', 'community'].includes(target));
      } else if (btn.id === 'btnNavReport') {
        btn.classList.toggle('active', target === 'report');
      } else {
        btn.classList.toggle('active', btn.dataset.page === target);
      }
    });
    document.querySelectorAll('#mobileTabbar [data-mobile-page]').forEach(btn => {
      const mp = btn.dataset.mobilePage;
      const isMatch = mp === target || (mp === 'report' && ['report', 'analysis', 'charts', 'prompts'].includes(target));
      btn.classList.toggle('active', isMatch);
    });

    if (target === 'report') {
      if (opts.tab) state.reportTab = opts.tab;
      updateQueueBadge();
      refreshCustomChartTargetSelect();
      renderCustomChartControls();
      renderTable1Controls();
      renderCustomTablesList();
      renderQueuePanel();
      renderReportViews();
      activateTab(state.reportTab, $('reportTabs'), { silentHistory: true });
    } else if (target === 'analysis') {
      if (opts.tab) state.analysisTab = opts.tab;
      activateTab(state.analysisTab, $('teachTabs'), { silentHistory: true });
    } else if (target === 'charts') {
      if (I.chartsGallery && typeof I.chartsGallery.applyRouteState === 'function') {
        I.chartsGallery.applyRouteState({
          chart: opts.chartId || opts.chart || null,
          cat: opts.cat || 'ALL'
        }, { silentHistory: true });
      } else if (I.chartsGallery && typeof I.chartsGallery.render === 'function') {
        I.chartsGallery.render();
      }
    } else if (target === 'prompts') {
      if (I.promptsGallery && typeof I.promptsGallery.applyRouteState === 'function') {
        I.promptsGallery.applyRouteState({
          prompt: opts.promptId || opts.prompt || null,
          cat: opts.cat || 'ALL'
        }, { silentHistory: true });
      } else if (I.promptsGallery && typeof I.promptsGallery.render === 'function') {
        I.promptsGallery.render();
      }
    } else if (target === 'community') {
      if (I.communityBlog && typeof I.communityBlog.applyRouteState === 'function') {
        I.communityBlog.applyRouteState({
          post: opts.postId || opts.post || null,
          view: opts.view || null
        }, { silentHistory: true });
      } else if (I.communityBlog && typeof I.communityBlog.render === 'function') {
        I.communityBlog.render();
      }
    } else if (target === 'education') {
      if (state.eduApi && typeof state.eduApi.openModule === 'function') {
        state.eduApi.openModule(opts.moduleId || opts.mod, { pushHistory: false });
      }
    }

    renderDrawerToc();
    if (I.customSelect && typeof I.customSelect.syncAll === 'function') {
      I.customSelect.syncAll();
    }

    if (!opts.fromPopstate) {
      syncRouteHistory({ replace: Boolean(opts.replaceHistory || opts.noScroll) });
    }

    if (!opts.noScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
  I.navigate = setPage;
  I.getActiveReportDraftForBlog = function () {
    if (!state.analysis && !state.reportModel) return null;
    if (!state.reportModel) renderReportViews();
    const u = state.reportModel;
    const prob = (u && u.problems && u.problems[0]) || null;
    const fig = (u && u.allFigures && u.allFigures[0]) || null;
    const resolver = I.d3GalleryRenderers && I.d3GalleryRenderers.resolveSvgVariables;
    let svgStr = (fig && fig.svg) || '';
    if (svgStr && typeof resolver === 'function' && svgStr.includes('var(--')) {
      svgStr = resolver(svgStr, true);
    }
    const rScript = (u && report.buildCombinedRScript) ? report.buildCombinedRScript(u) : (state.lastRCode || '');
    const pyScript = (u && report.buildCombinedPythonScript) ? report.buildCombinedPythonScript(u) : (state.lastPyCode || '');
    return {
      postType: 'report',
      category: 'Biyoistatistik & Sağlık',
      title: (u && u.meta && u.meta.title) || `${state.datasetName || 'Veri'} — İstatistiksel Analiz`,
      studyTopic: (u && u.meta && u.meta.intro) || `${state.datasetName || 'Veri'} üzerinde ${prob ? prob.methodName : 'hipotez testi'} ile yapılan inceleme.`,
      datasetInfo: `${state.datasetName || 'Veri Seti'} · N = ${state.rows.length} gözlem, ${state.headers.length} değişken`,
      summary: (state.explained && state.explained.academicSentence) || (prob && prob.academicSentence) || '',
      chartSvg: svgStr,
      chartImageDataUrl: '',
      rCode: String(rScript || '').slice(0, 12000),
      pyCode: String(pyScript || '').slice(0, 12000),
      tags: [state.sampleKey || 'analiz', 'rapor'].filter(Boolean)
    };
  };
  I.openSampleInAnalysis = function (sampleKey) {
    if (sampleKey && samples[sampleKey]) {
      loadSample(sampleKey);
    }
    setPage('analysis');
  };
  I.getActiveDataset = function () {
    return {
      key: '__ACTIVE__',
      sampleKey: state.sampleKey,
      isCustom: !state.sampleKey || (state.dataPrepOps && state.dataPrepOps.length > 0),
      title: state.datasetName || 'Aktif Veri',
      headers: state.headers,
      rows: state.rows,
      profiles: state.profiles
    };
  };
  I.addD3ChartToReport = function (payload) {
    if (!payload || !payload.svg) return;
    state.customCharts.push({
      id: `d3chart_${state.chartSeq++}`,
      target: payload.target || 'eda',
      chartType: payload.chartId || 'd3-gallery',
      isD3Gallery: true,
      spec: null,
      title: payload.title || 'D3 Grafik',
      caption: payload.caption || payload.title || 'D3 Grafik',
      svg: payload.svg,
      rCode: payload.rCode || '',
      pyCode: payload.pyCode || ''
    });
    updateQueueBadge();
    renderQueuePanel();
    renderReportViews();
    showToast(`"${payload.title || 'D3 Grafik'}" rapor kuyruğuna eklendi`);
  };
  I.saveCurrentReportToArchive = function () {
    if (!I.storage) {
      showError('Yerel kayıt motoru kullanılamıyor.');
      return null;
    }
    if (!state.reportModel) renderReportViews();
    if (!state.reportModel) {
      showError('Kaydedilecek rapor henüz hazır değil.');
      return null;
    }
    const rec = I.storage.saveReport({
      title: state.reportModel.meta.title,
      datasetName: state.datasetName || 'Veri Seti',
      problemCount: state.reportModel.problemCount,
      figureCount: state.reportModel.figureCount,
      tableCount: (state.customTables || []).length,
      payload: {
        sampleKey: state.sampleKey,
        datasetName: state.datasetName,
        headers: state.headers,
        rows: state.rows,
        rawHeaders: state.rawHeaders,
        rawRows: state.rawRows,
        typeOverrides: state.typeOverrides,
        dataPrepOps: state.dataPrepOps,
        meta: getMeta(),
        reportQueue: state.reportQueue,
        customCharts: state.customCharts,
        customTables: state.customTables,
        goal: state.goal,
        vars: state.vars,
        alpha: state.alpha,
        alternative: state.alternative,
        reportModelSnapshot: state.reportModel
      }
    });
    showToast(`"${rec.title}" arşive kaydedildi`);
    return rec;
  };
  I.reopenSavedReport = function (rec) {
    if (!rec || !rec.payload) {
      showError('Kayıtlı rapor verisi eksik.');
      return;
    }
    const p = rec.payload;
    if (p.meta) {
      if ($('metaTitle')) $('metaTitle').value = p.meta.title || '';
      if ($('metaAuthor')) $('metaAuthor').value = p.meta.author || '';
      if ($('metaInst')) $('metaInst').value = p.meta.institution || '';
      if ($('metaIntro')) $('metaIntro').value = p.meta.intro || '';
      if ($('metaNotes')) $('metaNotes').value = p.meta.notes || '';
    }
    state.sampleKey = p.sampleKey || null;
    state.datasetName = p.datasetName || rec.datasetName || 'Kayıtlı Veri';
    state.headers = Array.isArray(p.headers) ? p.headers.slice() : state.headers;
    state.rows = Array.isArray(p.rows) ? (dataPrep ? dataPrep.cloneRows(p.rows) : p.rows) : state.rows;
    state.rawHeaders = Array.isArray(p.rawHeaders) ? p.rawHeaders.slice() : state.headers.slice();
    state.rawRows = Array.isArray(p.rawRows) ? (dataPrep ? dataPrep.cloneRows(p.rawRows) : p.rawRows) : state.rows.slice();
    state.typeOverrides = p.typeOverrides ? Object.assign({}, p.typeOverrides) : {};
    state.dataPrepOps = Array.isArray(p.dataPrepOps) ? p.dataPrepOps.slice() : [];
    state.reportQueue = Array.isArray(p.reportQueue) ? p.reportQueue.slice() : [];
    state.customCharts = Array.isArray(p.customCharts) ? p.customCharts.slice() : [];
    state.customTables = Array.isArray(p.customTables) ? p.customTables.slice() : [];
    state.profiles = profiler.profileDataset(state.headers, state.rows);
    if (dataPrep) dataPrep.applyAllTypeOverrides(state.profiles, state.rows, state.typeOverrides);
    if (p.goal) { state.goal = p.goal; if ($('goalSelect')) $('goalSelect').value = p.goal; }
    if (p.vars) state.vars = JSON.parse(JSON.stringify(p.vars));
    if (p.alpha) { state.alpha = p.alpha; if ($('alphaSelect')) $('alphaSelect').value = String(p.alpha); }
    if (p.alternative) { state.alternative = p.alternative; if ($('altSelect')) $('altSelect').value = p.alternative; }
    if ($('dataChip')) $('dataChip').textContent = `${state.rows.length} satır × ${state.headers.length} sütun`;
    renderVarTypes();
    renderDataPrepDrawer();
    renderDynamicVars();
    runAndRender();
    state.reportTab = 'tab-rpt-doc';
    setPage('report');
    activateTab('tab-rpt-doc', $('reportTabs'));
    showToast(`"${rec.title}" yeniden açıldı`);
  };
  I.exportSavedReportHTML = function (rec) {
    const uModel = rec && rec.payload && rec.payload.reportModelSnapshot;
    if (!uModel) { showError('Rapor HTML önbelleği bulunamadı; önce Raporu Aç ile yükleyin.'); return; }
    downloadBlob(new Blob([report.buildStandaloneReportHTML(uModel)], { type: 'text/html;charset=utf-8' }), `${safeFilename(uModel.meta.title)}_rapor.html`);
  };
  I.exportSavedReportWord = async function (rec) {
    const uModel = rec && rec.payload && rec.payload.reportModelSnapshot;
    if (!uModel) { showError('Rapor Word önbelleği bulunamadı; önce Raporu Aç ile yükleyin.'); return; }
    downloadBlob(await report.buildWordDocBlob(uModel), `${safeFilename(uModel.meta.title)}_rapor.doc`);
  };

  function printReportModel(uModel) {
    if (!uModel) {
      if (!state.reportModel) renderReportViews();
      uModel = state.reportModel;
    }
    if (!uModel) {
      showError('Yazdırılacak rapor henüz hazır değil.');
      return false;
    }
    try {
      const html = report.buildStandaloneReportHTML(uModel, { forPrint: true });
      let frame = document.getElementById('kamgouzPrintFrame');
      if (!frame) {
        frame = document.createElement('iframe');
        frame.id = 'kamgouzPrintFrame';
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('title', 'Rapor PDF Yazdırma Çerçevesi');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none;';
        document.body.appendChild(frame);
      }
      const win = frame.contentWindow;
      const doc = frame.contentDocument || (win && win.document);
      if (!doc || !win) throw new Error('Yazdırma çerçevesi oluşturulamadı.');
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch {
          setPage('report', { noScroll: true });
          activateTab('tab-rpt-doc', $('reportTabs'));
          window.print();
        }
      }, 180);
      return true;
    } catch {
      setPage('report', { noScroll: true });
      activateTab('tab-rpt-doc', $('reportTabs'));
      window.print();
      return false;
    }
  }
  I.printCurrentReport = () => printReportModel(state.reportModel);
  I.exportSavedReportPDF = function (rec) {
    const uModel = rec && rec.payload && rec.payload.reportModelSnapshot;
    if (!uModel) {
      showError('Rapor PDF önbelleği bulunamadı; önce Raporu Aç ile yükleyin.');
      return false;
    }
    return printReportModel(uModel);
  };

  const TEST_PRESETS = {
    'one-sample-t': { goal: 'one_sample', sampleKey: 'birthwt', vars: { y: 'Dogum_Agirligi', mu0: 3000 }, overrideTest: 'one-sample-t' },
    'one-sample-z': { goal: 'one_sample', sampleKey: 'birthwt', vars: { y: 'Dogum_Agirligi', mu0: 3000 }, overrideTest: 'one-sample-z' },
    'wilcoxon-signed-rank': { goal: 'one_sample', sampleKey: 'penguins', vars: { y: 'body_mass_g', mu0: 4000 }, overrideTest: 'wilcoxon-signed-rank' },
    'sign-test': { goal: 'one_sample', sampleKey: 'penguins', vars: { y: 'body_mass_g', mu0: 4000 }, overrideTest: 'sign-test' },
    'one-proportion': { goal: 'one_sample', sampleKey: 'titanic', vars: { y: 'survived', p0: 0.5, mu0: 0.5 }, overrideTest: null },
    'student-t': { goal: 'compare_2_indep', sampleKey: 'cats', vars: { y: 'Hwt', group: 'Sex' }, overrideTest: 'student-t' },
    'welch-t': { goal: 'compare_2_indep', sampleKey: 'cats', vars: { y: 'Hwt', group: 'Sex' }, overrideTest: 'welch-t' },
    'mann-whitney-u': { goal: 'compare_2_indep', sampleKey: 'cats', vars: { y: 'Hwt', group: 'Sex' }, overrideTest: 'mann-whitney-u' },
    'two-proportions': { goal: 'compare_2_indep', sampleKey: 'titanic', vars: { y: 'survived', group: 'sex' }, overrideTest: null },
    'paired-t': { goal: 'compare_2_paired', sampleKey: 'sleep', vars: { col1: 'Ilac_2', col2: 'Ilac_1' }, overrideTest: 'paired-t' },
    'paired-wilcoxon': { goal: 'compare_2_paired', sampleKey: 'sleep', vars: { col1: 'Ilac_2', col2: 'Ilac_1' }, overrideTest: 'paired-wilcoxon' },
    'mcnemar': { goal: 'compare_2_paired', sampleKey: 'birthwt', vars: { col1: 'Sigara', col2: 'Dusuk_Agirlik' }, overrideTest: null },
    'one-way-anova': { goal: 'compare_k_indep', sampleKey: 'birthwt', vars: { y: 'Dogum_Agirligi', group: 'Irk' }, overrideTest: 'one-way-anova' },
    'welch-anova': { goal: 'compare_k_indep', sampleKey: 'birthwt', vars: { y: 'Dogum_Agirligi', group: 'Irk' }, overrideTest: 'welch-anova' },
    'kruskal-wallis': { goal: 'compare_k_indep', sampleKey: 'birthwt', vars: { y: 'Dogum_Agirligi', group: 'Irk' }, overrideTest: 'kruskal-wallis' },
    'rm-anova': { goal: 'compare_k_paired', sampleKey: 'repeated', vars: { cols: ['On_Test', 'Ara_Test', 'Son_Test'] }, overrideTest: 'rm-anova' },
    'friedman': { goal: 'compare_k_paired', sampleKey: 'repeated', vars: { cols: ['On_Test', 'Ara_Test', 'Son_Test'] }, overrideTest: 'friedman' },
    'cochran-q': { goal: 'compare_k_paired', sampleKey: 'repeated', vars: { cols: ['On_Test', 'Ara_Test', 'Son_Test'] }, overrideTest: null, modalOnly: true },
    'two-way-anova': { goal: 'two_way_anova', sampleKey: 'toothgrowth', vars: { y: 'Dis_Uzunlugu', factorA: 'Takviye', factorB: 'Doz' }, overrideTest: null },
    'chi-square-gof': { goal: 'categorical', sampleKey: 'titanic', vars: { rowVar: 'passengerClass', colVar: '(Tek Değişken — Uyum İyiliği)' }, overrideTest: null },
    'chi-square-indep': { goal: 'categorical', sampleKey: 'titanic', vars: { rowVar: 'passengerClass', colVar: 'survived' }, overrideTest: 'chi-square-indep' },
    'fisher-exact': { goal: 'categorical', sampleKey: 'titanic', vars: { rowVar: 'passengerClass', colVar: 'survived' }, overrideTest: 'fisher-exact' },
    'pearson-cor': { goal: 'correlation', sampleKey: 'wine', vars: { x: 'Alkol', y: 'Kalite_Puani' }, overrideTest: 'pearson-cor' },
    'spearman-cor': { goal: 'correlation', sampleKey: 'wine', vars: { x: 'Alkol', y: 'Kalite_Puani' }, overrideTest: 'spearman-cor' },
    'kendall-cor': { goal: 'correlation', sampleKey: 'wine', vars: { x: 'Alkol', y: 'Kalite_Puani' }, overrideTest: 'kendall-cor' },
    'simple-regression': { goal: 'simple_regression', sampleKey: 'worms', vars: { x: 'Toprak_pH', y: 'Solucan_Yogunlugu', xNew: '' }, overrideTest: null },
    'multiple-regression': { goal: 'multiple_regression', sampleKey: 'mtcars', vars: { y: 'mpg', cols: ['wt', 'hp', 'cyl'] }, overrideTest: null },
    'logistic-regression': { goal: 'multiple_regression', sampleKey: 'pima', vars: { y: 'type', cols: ['glu', 'bmi', 'age', 'ped'] }, overrideTest: null },
    'pca': { goal: 'multivariate', sampleKey: 'usarrests', vars: { cols: ['Murder', 'Assault', 'UrbanPop', 'Rape'], group: '(Yok)', mvMode: 'pca', kClusters: 3 }, overrideTest: null },
    'manova': { goal: 'multivariate', sampleKey: 'crabs', vars: { cols: ['FL', 'RW', 'CL', 'CW', 'BD'], group: 'sp', mvMode: 'manova', kClusters: 2 }, overrideTest: null },
    'clustering': { goal: 'multivariate', sampleKey: 'usarrests', vars: { cols: ['Murder', 'Assault', 'UrbanPop', 'Rape'], group: '(Yok)', mvMode: 'clustering', kClusters: 3 }, overrideTest: null }
  };

  I.openTestInAnalysis = function (testId) {
    const preset = TEST_PRESETS[testId];
    const info = decision.TEST_INFO[testId];
    if (!preset) {
      setPage('analysis');
      if (info) openTestModal(testId);
      return;
    }
    const s = samples[preset.sampleKey];
    if (s) {
      state.sampleKey = preset.sampleKey;
      if ($('sampleSelect')) $('sampleSelect').value = preset.sampleKey;
      if ($('sampleMeta')) $('sampleMeta').innerHTML = `<strong>${esc(s.source)}</strong><br/>${esc(s.description)}`;
      state.goal = preset.goal;
      if ($('goalSelect')) $('goalSelect').value = preset.goal;
      state.datasetName = s.title;
      state.headers = s.headers.slice();
      state.rows = dataPrep ? dataPrep.cloneRows(s.rows) : s.rows;
      state.rawHeaders = s.headers.slice();
      state.rawRows = dataPrep ? dataPrep.cloneRows(s.rows) : s.rows;
      state.typeOverrides = {};
      state.dataPrepOps = [];
      state.profiles = profiler.profileDataset(state.headers, state.rows);
      state.reportQueue = [];
      state.customCharts = [];
      state.customTables = [];
      state.probSeq = 1;
      state.chartSeq = 1;
      state.tableSeq = 1;
      state.slideIdx = 0;
      if ($('dataChip')) $('dataChip').textContent = `${state.rows.length} satır × ${state.headers.length} sütun`;
      renderVarTypes();
      state.vars = JSON.parse(JSON.stringify(preset.vars));
      state.overrideTest = preset.overrideTest || null;
      renderDynamicVars();
      runAndRender();
      refreshCustomChartTargetSelect();
      renderCustomChartControls();
      renderTable1Controls();
      renderCustomTablesList();
      renderQueuePanel();
      updateQueueBadge();
    } else {
      state.goal = preset.goal;
      if ($('goalSelect')) $('goalSelect').value = preset.goal;
      state.overrideTest = preset.overrideTest || null;
      autoSelectVars();
      renderDynamicVars();
      runAndRender();
    }
    setPage('analysis');
    if (preset.modalOnly) {
      activateTab('tab-schema', $('teachTabs'));
      openTestModal(testId);
    } else {
      activateTab('tab-result', $('teachTabs'));
    }
    if (info) showToast(`${info.title} açıldı`);
  };
  I.TEST_PRESETS = TEST_PRESETS;

  function activateTab(tabId, navContainer, opts) {
    opts = opts || {};
    const scopeNav = navContainer || (state.page === 'report' ? $('reportTabs') : $('teachTabs'));
    if (!scopeNav) return;
    const pageRoot = scopeNav.closest('.page-view') || document;
    scopeNav.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    pageRoot.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === tabId));
    if (scopeNav.id === 'reportTabs') state.reportTab = tabId;
    if (scopeNav.id === 'teachTabs') state.analysisTab = tabId;
    renderDrawerToc();
    if (!opts.silentHistory) {
      syncRouteHistory();
    }
  }

  /* --------------------------------------------------------------------------
   * Kuyruk İşlemleri (Çoklu Problem & Özel Grafik)
   * ------------------------------------------------------------------------ */
  function addCurrentAnalysisToQueue(customTitle) {
    if (!state.analysis || !state.lastConfig) {
      showError('Önce geçerli bir test çalıştırın.');
      return;
    }
    const id = `prob_${state.probSeq++}`;
    const autoList = report.collectCharts(state.analysis).map(c => ({
      figKey: c.key,
      enabled: true,
      caption: c.caption,
      svg: c.svg,
      rCode: c.rCode || '',
      pyCode: c.pyCode || ''
    }));
    const item = {
      id,
      title: customTitle || report.autoProblemTitle(state.lastConfig, state.analysis),
      question: '',
      config: JSON.parse(JSON.stringify(state.lastConfig)),
      analysis: state.analysis,
      explained: state.explained,
      rCode: state.lastRCode,
      pyCode: state.lastPyCode,
      autoCharts: autoList
    };
    state.reportQueue.push(item);
    updateQueueBadge();
    refreshCustomChartTargetSelect();
    renderQueuePanel();
    renderReportViews();
    showToast(`"Problem ${state.reportQueue.length}" rapora eklendi`);
  }

  function fillAutoMultiBundle() {
    if (!state.rows.length) return;
    state.reportQueue = [];
    state.customCharts = [];
    state.probSeq = 1;
    state.chartSeq = 1;

    const nums = getNumCols();
    const cats2 = state.profiles.filter(p => p.nUnique === 2 && !p.isIdLike).map(p => p.name);
    const cats3 = state.profiles.filter(p => p.nUnique >= 3 && p.nUnique <= 10 && !p.isIdLike).map(p => p.name);
    const catsAll = getCatCols();

    const tryAdd = (goal, vars) => {
      try {
        const cfg = {
          datasetName: state.datasetName,
          rows: state.rows,
          profiles: state.profiles,
          goal, vars,
          alpha: state.alpha,
          alternative: 'two.sided',
          overrideTest: null,
          postHocAdjust: state.postHocAdjust
        };
        const an = decision.runAnalysis(cfg);
        const exp = interpreter.explain(an);
        const rc = rCode.generate(an, cfg);
        const pyc = typeof rCode.generatePython === 'function' ? rCode.generatePython(an, cfg) : '';
        const id = `prob_${state.probSeq++}`;
        state.reportQueue.push({
          id,
          title: report.autoProblemTitle(cfg, an),
          question: '',
          config: cfg,
          analysis: an,
          explained: exp,
          rCode: rc,
          pyCode: pyc,
          autoCharts: report.collectCharts(an).map(c => ({ figKey: c.key, enabled: true, caption: c.caption, svg: c.svg, rCode: c.rCode || '', pyCode: c.pyCode || '' }))
        });
      } catch {}
    };

    // Verideki sütun yapısına göre otomatik 3–4 farklı istatistiksel test
    if (nums[0] && cats3[0]) tryAdd('compare_k_indep', { y: nums[0], group: cats3[0] });
    if (nums[0] && cats2[0]) tryAdd('compare_2_indep', { y: nums[0], group: cats2[0] });
    if (cats3[0] && cats2[0]) tryAdd('categorical', { rowVar: cats3[0], colVar: cats2[0] });
    else if (catsAll.length >= 2) tryAdd('categorical', { rowVar: catsAll[0], colVar: catsAll[1] });
    if (nums.length >= 2) tryAdd('correlation', { x: nums[0], y: nums[1] });
    if (nums.length >= 2 && state.reportQueue.length < 4) tryAdd('simple_regression', { x: nums[1], y: nums[0] });
    if (!state.reportQueue.length && state.analysis) addCurrentAnalysisToQueue();

    // Otomatik 2 keşifsel grafik (2. Veri İnceleme bölümüne)
    const tryChart = (spec, target) => {
      try {
        const res = charts.buildCustomChart(spec, state.rows, state.profiles);
        state.customCharts.push({
          id: `cchart_${state.chartSeq++}`,
          target,
          chartType: spec.type,
          spec,
          title: res.defaultTitle,
          caption: res.defaultCaption,
          svg: res.svg,
          rCode: res.rCode,
          pyCode: res.pyCode || ''
        });
      } catch {}
    };
    if (nums[0]) tryChart({ type: 'histogram', y: nums[0] }, 'eda');
    if (nums.length >= 2) tryChart({ type: 'heatmap', cols: nums.slice(0, 6), method: 'pearson' }, 'eda');
    if (nums[0] && (cats3[0] || cats2[0]) && state.reportQueue[0]) {
      tryChart({ type: 'violin', y: nums[0], group: cats3[0] || cats2[0] }, state.reportQueue[0].id);
    }

    updateQueueBadge();
    refreshCustomChartTargetSelect();
    renderQueuePanel();
    renderReportViews();
    showToast(`${state.reportQueue.length} test ve ${state.customCharts.length} özel grafik hazırlandı`);
  }

  function renderQueuePanel() {
    const el = $('problemQueueList');
    if (!el) return;
    if (!state.reportQueue.length) {
      el.innerHTML = `<div class="callout" style="margin:0;">
        <p>Henüz rapora eklenmiş problem yok. Analiz sayfasından bir test seçip <strong>"Bu Testi Rapora Ekle"</strong> düğmesine basabilir veya <strong>"Örnek Paket Doldur"</strong> ile tek tıkla 3–4 testlik bir rapor oluşturabilirsiniz. <em>(Kuyruk boşken rapor aktif tekil analizi gösterir.)</em></p>
      </div>`;
    } else {
      el.innerHTML = state.reportQueue.map((p, idx) => `
        <div class="queue-item">
          <div class="queue-item-head">
            <span class="queue-num">Problem ${idx + 1}</span>
            <input type="text" class="queue-title-input" data-qidx="${idx}" value="${esc(p.title)}" title="Problem başlığını düzenle"/>
            <span class="badge ${p.analysis.result.reject === true ? 'badge-ok' : p.analysis.result.reject === false ? 'badge-warn' : 'badge-info'}">${esc(p.analysis.result.name)} · p=${dist.fmtP(p.analysis.result.p)}</span>
            <button type="button" class="btn btn-sm btn-q-up" data-qidx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-sm btn-q-dn" data-qidx="${idx}" ${idx === state.reportQueue.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn btn-sm btn-q-del" data-qidx="${idx}">Sil</button>
          </div>
          <div class="queue-charts-row">
            <strong>Otomatik Grafikler:</strong>
            ${p.autoCharts.length ? p.autoCharts.map((ac, ci) => `
              <label><input type="checkbox" class="chk-auto-chart" data-qidx="${idx}" data-cidx="${ci}" ${ac.enabled ? 'checked' : ''}/> ${esc(ac.caption.slice(0, 38))}</label>
            `).join('') : '<span>Yok</span>'}
          </div>
        </div>
      `).join('');

      el.querySelectorAll('.queue-title-input').forEach(inp => {
        inp.addEventListener('change', () => {
          state.reportQueue[Number(inp.dataset.qidx)].title = inp.value;
          refreshCustomChartTargetSelect();
          renderReportViews();
        });
      });
      el.querySelectorAll('.chk-auto-chart').forEach(chk => {
        chk.addEventListener('change', () => {
          state.reportQueue[Number(chk.dataset.qidx)].autoCharts[Number(chk.dataset.cidx)].enabled = chk.checked;
          updateQueueBadge();
          renderReportViews();
        });
      });
      el.querySelectorAll('.btn-q-up').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.qidx);
        if (i <= 0) return;
        const tmp = state.reportQueue[i - 1]; state.reportQueue[i - 1] = state.reportQueue[i]; state.reportQueue[i] = tmp;
        refreshCustomChartTargetSelect(); renderQueuePanel(); renderReportViews();
      }));
      el.querySelectorAll('.btn-q-dn').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.qidx);
        if (i >= state.reportQueue.length - 1) return;
        const tmp = state.reportQueue[i + 1]; state.reportQueue[i + 1] = state.reportQueue[i]; state.reportQueue[i] = tmp;
        refreshCustomChartTargetSelect(); renderQueuePanel(); renderReportViews();
      }));
      el.querySelectorAll('.btn-q-del').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.qidx);
        const removedId = state.reportQueue[i].id;
        state.reportQueue.splice(i, 1);
        state.customCharts.forEach(c => { if (c.target === removedId) c.target = 'eda'; });
        updateQueueBadge(); refreshCustomChartTargetSelect(); renderQueuePanel(); renderReportViews();
      }));
    }

    // Eklenen özel grafikler listesi
    const ccList = $('customChartsList');
    if (!ccList) return;
    if (!state.customCharts.length) {
      ccList.innerHTML = `<div style="font-size:12px;color:var(--text-soft);">Henüz özel grafik eklenmedi. Yukarıdaki oluşturucudan istediğiniz grafiği ekleyebilirsiniz.</div>`;
    } else {
      ccList.innerHTML = state.customCharts.map((c, idx) => {
        const pIdx = state.reportQueue.findIndex(p => p.id === c.target);
        const targetLabel = pIdx >= 0 ? `4.${pIdx + 1} Problem ${pIdx + 1}` : '2. Veri İnceleme';
        return `<div class="queue-item" style="border-left-color:var(--accent);padding:8px 11px;">
          <div class="queue-item-head">
            <span class="badge badge-info">${esc(targetLabel)}</span>
            <strong style="flex:1;font-size:12.5px;">${esc(c.title)}</strong>
            <button type="button" class="btn btn-sm btn-cc-del" data-cidx="${idx}">Sil</button>
          </div>
        </div>`;
      }).join('');
      ccList.querySelectorAll('.btn-cc-del').forEach(b => b.addEventListener('click', () => {
        state.customCharts.splice(Number(b.dataset.cidx), 1);
        updateQueueBadge(); renderQueuePanel(); renderReportViews();
      }));
    }
  }

  /* --------------------------------------------------------------------------
   * Özel Grafik Oluşturucu Kontrolleri (10 Tür)
   * ------------------------------------------------------------------------ */
  function refreshCustomChartTargetSelect() {
    const sel = $('cgTarget');
    if (!sel) return;
    const prev = sel.value;
    let h = `<option value="eda">2. Veri İnceleme Bölümü</option>`;
    state.reportQueue.forEach((p, idx) => {
      h += `<option value="${p.id}">4.${idx + 1} Problem ${idx + 1}: ${esc(p.title.slice(0, 34))}</option>`;
    });
    sel.innerHTML = h;
    if (prev && Array.from(sel.options).some(o => o.value === prev)) sel.value = prev;
    if (I.customSelect) I.customSelect.syncAll();
  }

  function renderCustomChartControls() {
    const typeSel = $('cgType');
    const box = $('cgVars');
    if (!typeSel || !box || !state.profiles.length) return;
    const t = typeSel.value || 'histogram';
    const nums = getNumCols();
    const cats = getCatCols();
    const all = state.headers;

    let h = '';
    if (t === 'histogram' || t === 'qq') {
      h = `<div class="field"><label>Sayısal Değişken</label><select id="cg_y">${optList(nums.length ? nums : all, nums[0])}</select></div>`;
    } else if (t === 'boxplot' || t === 'violin' || t === 'meanci') {
      h = `<div class="field"><label>Sayısal Değişken (Y)</label><select id="cg_y">${optList(nums.length ? nums : all, nums[0])}</select></div>
           <div class="field"><label>Grup Değişkeni (X)</label><select id="cg_group">${optList(cats.length ? cats : all, cats[0], t === 'boxplot' ? '(Yok)' : null)}</select></div>`;
    } else if (t === 'scatter') {
      h = `<div class="field"><label>X Ekseni (Sayısal)</label><select id="cg_x">${optList(nums.length ? nums : all, nums[0])}</select></div>
           <div class="field"><label>Y Ekseni (Sayısal)</label><select id="cg_y">${optList(nums.length ? nums : all, nums[1] || nums[0])}</select></div>
           <div class="field"><label>Renk Grubu (İsteğe bağlı)</label><select id="cg_group">${optList(cats.length ? cats : all, '(Yok)', '(Yok)')}</select></div>`;
    } else if (t === 'heatmap') {
      h = `<div class="field"><label>Yöntem</label><select id="cg_method"><option value="pearson">Pearson</option><option value="spearman">Spearman</option></select></div>
           <div class="field"><label>Sayısal Değişkenler (En az 2)</label>${checkList(nums.length ? nums : all, nums.slice(0, 5), 'cgcol')}</div>`;
    } else if (t === 'bar' || t === 'lollipop') {
      h = `<div class="field"><label>Kategorik Değişken</label><select id="cg_cat1">${optList(cats.length ? cats : all, cats[0] || all[0])}</select></div>`;
    } else if (t === 'stacked_bar') {
      h = `<div class="field"><label>Satır Kategorik Değişkeni</label><select id="cg_cat1">${optList(cats.length ? cats : all, cats[0] || all[0])}</select></div>
           <div class="field"><label>Renk (Yığın) Kategorik Değişkeni</label><select id="cg_cat2">${optList(cats.length ? cats : all, cats[1] || cats[0] || all[0])}</select></div>`;
    }
    box.innerHTML = h;
    box.querySelectorAll('select, input').forEach(el => el.addEventListener('change', previewCustomChart));
    if (I.customSelect) I.customSelect.syncAll();
    previewCustomChart();
  }

  function readCustomChartSpec() {
    const val = id => ($(id) ? $(id).value : undefined);
    const cols = Array.from(document.querySelectorAll('.var-check[data-prefix="cgcol"]:checked')).map(c => c.value);
    return {
      type: val('cgType'),
      title: val('cgTitle'),
      x: val('cg_x'),
      y: val('cg_y'),
      group: val('cg_group'),
      cat1: val('cg_cat1'),
      cat2: val('cg_cat2'),
      method: val('cg_method'),
      cols
    };
  }

  function previewCustomChart() {
    const prev = $('cgPreview');
    if (!prev || !state.rows.length) return;
    try {
      const built = charts.buildCustomChart(readCustomChartSpec(), state.rows, state.profiles);
      const code = state.cgCodeLang === 'py' ? (built.pyCode || '') : (built.rCode || '');
      prev.innerHTML = `${built.svg}
        <div class="chart-meta-box">
          <div><strong>Açıklama:</strong> ${esc(built.desc || built.defaultCaption || '')}</div>
          <div><strong>Önerilen Veri Türü:</strong> ${esc(built.recommendedData || 'Tablosal Veri')}</div>
        </div>
        <div class="chart-code-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>${state.cgCodeLang === 'py' ? 'Python Kodu' : 'R Kodu'}</strong>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="k-pill ${state.cgCodeLang === 'r' ? 'active' : ''}" data-cg-lang="r">R</button>
              <button type="button" class="k-pill ${state.cgCodeLang === 'py' ? 'active' : ''}" data-cg-lang="py">Python</button>
              <button type="button" class="code-copy-btn" data-copy-cg="true">Kopyala</button>
            </div>
          </div>
          <pre>${esc(code)}</pre>
        </div>`;
      prev.querySelectorAll('[data-cg-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.cgCodeLang = btn.dataset.cgLang;
          previewCustomChart();
        });
      });
      const cgCopyBtn = prev.querySelector('[data-copy-cg]');
      if (cgCopyBtn) {
        cgCopyBtn.addEventListener('click', () => {
          copyToClipboard(code, cgCopyBtn, 'Kopyala');
        });
      }
    } catch (err) {
      prev.innerHTML = `<div style="padding:24px;color:var(--danger);font-size:12.5px;">${esc(err.message)}</div>`;
    }
  }

  function addCustomChart() {
    try {
      const spec = readCustomChartSpec();
      const built = charts.buildCustomChart(spec, state.rows, state.profiles);
      const target = $('cgTarget') ? $('cgTarget').value : 'eda';
      state.customCharts.push({
        id: `cchart_${state.chartSeq++}`,
        target,
        chartType: spec.type,
        spec,
        title: built.defaultTitle,
        caption: built.defaultCaption,
        svg: built.svg,
        rCode: built.rCode,
        pyCode: built.pyCode || ''
      });
      $('cgTitle').value = '';
      updateQueueBadge();
      renderQueuePanel();
      renderReportViews();
      showToast('Özel grafik rapora eklendi');
    } catch (err) {
      showError('Grafik eklenemedi: ' + err.message);
    }
  }

  /* --------------------------------------------------------------------------
   * Başlangıç
   * ------------------------------------------------------------------------ */
  function init() {
    const goalSel = $('goalSelect');
    const atlasSel = $('atlasGoalSelect');
    decision.GOALS.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id; opt.textContent = g.label;
      goalSel.appendChild(opt); atlasSel.appendChild(opt.cloneNode(true));
    });

    // Özel grafik türleri
    const cgType = $('cgType');
    charts.CUSTOM_CHART_TYPES.forEach(ct => {
      const o = document.createElement('option');
      o.value = ct.id; o.textContent = ct.label;
      cgType.appendChild(o);
    });
    cgType.addEventListener('change', renderCustomChartControls);
    $('cgTitle').addEventListener('input', previewCustomChart);
    $('btnAddCustomChart').addEventListener('click', addCustomChart);

    // 37 Hazır örnek veri
    const sampleSel = $('sampleSelect');
    const cats = new Map();
    Object.entries(samples).forEach(([key, val]) => {
      const c = val.category || 'Diğer';
      if (!cats.has(c)) cats.set(c, []);
      cats.get(c).push({ key, val });
    });
    cats.forEach((items, catName) => {
      const og = document.createElement('optgroup');
      og.label = `${catName} (${items.length})`;
      items.forEach(({ key, val }) => {
        const o = document.createElement('option');
        o.value = key; o.textContent = val.title;
        og.appendChild(o);
      });
      sampleSel.appendChild(og);
    });
    sampleSel.addEventListener('change', () => loadSample(sampleSel.value));

    ['birthwt', 'penguins', 'titanic', 'mtcars'].forEach(k => {
      if (!samples[k]) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sample-pill'; b.textContent = k; b.title = samples[k].title;
      b.addEventListener('click', () => loadSample(k));
      $('sampleQuickList').appendChild(b);
    });

    // Sürükle-bırak
    const dz = $('dropzone'), fi = $('fileInput');
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
    fi.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); fi.value = ''; });

    // Hamburger İçerik Çekmecesi
    if ($('btnHamburger')) $('btnHamburger').addEventListener('click', openDrawer);
    if ($('btnCloseDrawer')) $('btnCloseDrawer').addEventListener('click', closeDrawer);
    if ($('drawerBackdrop')) $('drawerBackdrop').addEventListener('click', closeDrawer);
    document.querySelectorAll('#drawerGlobalNav [data-drawer-page]').forEach(btn => {
      btn.addEventListener('click', () => { closeDrawer(); setPage(btn.dataset.drawerPage); });
    });
    if ($('btnAccountTop')) $('btnAccountTop').addEventListener('click', () => { closeDrawer(); if (I.accountPanel) I.accountPanel.open(); });
    if ($('btnDrawerAccount')) $('btnDrawerAccount').addEventListener('click', () => { closeDrawer(); if (I.accountPanel) I.accountPanel.open(); });
    if ($('btnDrawerSearch')) $('btnDrawerSearch').addEventListener('click', () => { closeDrawer(); if (I.commandPalette && typeof I.commandPalette.open === 'function') I.commandPalette.open(); });
    if ($('btnDrawerDataPrep')) $('btnDrawerDataPrep').addEventListener('click', () => { closeDrawer(); openDataPrepDrawer(); });
    if ($('btnOpenDataPrep')) $('btnOpenDataPrep').addEventListener('click', openDataPrepDrawer);
    if ($('btnOpenDataPrepTop')) $('btnOpenDataPrepTop').addEventListener('click', openDataPrepDrawer);
    if ($('btnDrawerPaste')) $('btnDrawerPaste').addEventListener('click', () => { closeDrawer(); $('pasteModal').classList.add('open'); });
    if ($('btnDrawerAtlas')) $('btnDrawerAtlas').addEventListener('click', () => { closeDrawer(); $('atlasModal').classList.add('open'); renderAtlas(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeDrawer(); closeDataPrepDrawer(); closeAllMegaMenus(); if (I.accountPanel) I.accountPanel.close(); }
    });

    // Sayfa navigasyonu & hover mega-menüler (Eğitim, Araçlar)
    const brandHome = $('brandHome');
    if (brandHome) {
      brandHome.addEventListener('click', () => setPage('home'));
      brandHome.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPage('home'); } });
    }
    const megaTimers = {};
    [
      ['navEduDropdown', 'btnNavEdu', 'education'],
      ['navToolsDropdown', 'btnNavTools', null]
    ].forEach(([dropId, btnId, directPage]) => {
      const navDrop = $(dropId);
      const navDropBtn = $(btnId);
      if (!navDrop || !navDropBtn) return;

      const openMega = () => {
        if (megaTimers[dropId]) { clearTimeout(megaTimers[dropId]); megaTimers[dropId] = null; }
        ['navEduDropdown', 'navToolsDropdown'].forEach(otherId => {
          if (otherId !== dropId) {
            const od = $(otherId);
            if (od) od.classList.remove('open');
            const ob = od && od.querySelector('.nav-drop-trigger');
            if (ob) ob.setAttribute('aria-expanded', 'false');
          }
        });
        navDrop.classList.add('open');
        navDropBtn.setAttribute('aria-expanded', 'true');
      };
      const scheduleCloseMega = () => {
        if (megaTimers[dropId]) clearTimeout(megaTimers[dropId]);
        megaTimers[dropId] = setTimeout(() => {
          navDrop.classList.remove('open');
          navDropBtn.setAttribute('aria-expanded', 'false');
        }, 150);
      };

      navDrop.addEventListener('mouseenter', () => {
        if (window.innerWidth > 680) openMega();
      });
      navDrop.addEventListener('mouseleave', () => {
        if (window.innerWidth > 680) scheduleCloseMega();
      });
      navDropBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (directPage) {
          setPage(directPage);
          return;
        }
        const canHover = typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches;
        if (canHover || navDrop.classList.contains('open')) {
          setPage('analysis');
          return;
        }
        closeAllMegaMenus();
        openMega();
      });
      document.addEventListener('click', e => {
        if (!navDrop.contains(e.target)) {
          navDrop.classList.remove('open');
          navDropBtn.setAttribute('aria-expanded', 'false');
        }
      });
    });
    const topSearchBtn = $('btnTopSearch');
    if (topSearchBtn) {
      topSearchBtn.addEventListener('click', () => {
        if (I.commandPalette && typeof I.commandPalette.open === 'function') {
          I.commandPalette.open();
        } else {
          setPage('charts');
        }
      });
    }
    document.querySelectorAll('[data-an-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.anCodeLang = btn.dataset.anLang;
        document.querySelectorAll('[data-an-lang]').forEach(b => b.classList.toggle('active', b === btn));
        $('rCodeOutput').textContent = state.anCodeLang === 'py' ? state.lastPyCode : state.lastRCode;
      });
    });
    document.querySelectorAll('[data-rpt-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.rptCodeLang = btn.dataset.rptLang;
        document.querySelectorAll('[data-rpt-lang]').forEach(b => b.classList.toggle('active', b === btn));
        if (state.reportModel) {
          $('combinedRCodeOutput').textContent = state.rptCodeLang === 'py'
            ? report.buildCombinedPythonScript(state.reportModel)
            : report.buildCombinedRScript(state.reportModel);
        }
      });
    });
    document.querySelectorAll('[data-goto-page]').forEach(btn => {
      btn.addEventListener('click', () => setPage(btn.dataset.gotoPage));
    });
    document.querySelectorAll('[data-open-edu]').forEach(btn => {
      btn.addEventListener('click', () => setPage('education', { moduleId: btn.dataset.openEdu }));
    });
    document.querySelectorAll('[data-try-sample]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.trySample;
        const g = btn.dataset.tryGoal;
        loadSample(key);
        if (g) {
          state.goal = g;
          $('goalSelect').value = g;
          autoSelectVars();
          renderDynamicVars();
          runAndRender();
        }
        setPage('analysis');
      });
    });

    const queueBadge = $('queueBadge');
    if (queueBadge) queueBadge.addEventListener('click', () => setPage('report'));
    const homeAtlas = $('btnHomeAtlas');
    if (homeAtlas) homeAtlas.addEventListener('click', () => { $('atlasModal').classList.add('open'); renderAtlas(); });
    const gotoReportBanner = $('btnGotoReportFromBanner');
    if (gotoReportBanner) gotoReportBanner.addEventListener('click', () => setPage('report'));

    // Kuyruk butonları
    $('btnAddToReportSide').addEventListener('click', () => addCurrentAnalysisToQueue());
    $('btnAddToReportTop').addEventListener('click', () => addCurrentAnalysisToQueue());
    $('btnQueueAddCurrent').addEventListener('click', () => addCurrentAnalysisToQueue());
    if ($('btnQueueAddCurrentTop')) $('btnQueueAddCurrentTop').addEventListener('click', () => addCurrentAnalysisToQueue());
    $('btnAutoBundle').addEventListener('click', fillAutoMultiBundle);
    if ($('btnAutoBundleTop')) $('btnAutoBundleTop').addEventListener('click', fillAutoMultiBundle);
    if ($('btnSaveReportTop')) $('btnSaveReportTop').addEventListener('click', () => I.saveCurrentReportToArchive());
    if ($('btnTopPrint')) $('btnTopPrint').addEventListener('click', () => { setPage('report', { noScroll: true }); activateTab('tab-rpt-doc', $('reportTabs')); renderReportViews(); printReportModel(state.reportModel); });
    if ($('btnTopWord')) $('btnTopWord').addEventListener('click', async () => {
      if (!state.reportModel) renderReportViews();
      if (!state.reportModel) return;
      const b = $('btnTopWord'); const old = b.textContent; b.textContent = 'Hazırlanıyor…';
      try { downloadBlob(await report.buildWordDocBlob(state.reportModel), `${safeFilename(state.reportModel.meta.title)}_rapor.doc`); }
      finally { b.textContent = old; }
    });
    if ($('btnTopPptx')) $('btnTopPptx').addEventListener('click', async () => {
      if (!state.slideDeck) renderReportViews();
      if (!state.slideDeck) return;
      const b = $('btnTopPptx'); const old = b.textContent; b.textContent = 'Üretiliyor…';
      try { downloadBlob(await slides.buildPPTXBlob(state.slideDeck), `${safeFilename(state.slideDeck.title)}_sunum.pptx`); }
      finally { b.textContent = old; }
    });
    $('btnQueueClear').addEventListener('click', () => {
      state.reportQueue = []; state.customCharts = [];
      updateQueueBadge(); refreshCustomChartTargetSelect(); renderQueuePanel(); renderReportViews();
      showToast('Kuyruk temizlendi');
    });

    goalSel.addEventListener('change', () => { state.goal = goalSel.value; state.overrideTest = null; autoSelectVars(); renderDynamicVars(); runAndRender(); });
    $('alphaSelect').addEventListener('change', () => { state.alpha = Number($('alphaSelect').value); runAndRender(); });
    $('altSelect').addEventListener('change', () => { state.alternative = $('altSelect').value; runAndRender(); });
    $('btnRun').addEventListener('click', () => {
      readDynamicVars();
      runAndRender();
      if (window.innerWidth <= 960) scrollToTarget('recBanner');
    });
    $('btnResetOverride').addEventListener('click', () => { state.overrideTest = null; runAndRender(); });
    $('btnRefreshMeta').addEventListener('click', () => { renderReportViews(); showToast('Rapor ve sunum güncellendi'); });

    $('teachTabs').querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => activateTab(btn.dataset.tab, $('teachTabs'))));
    $('reportTabs').querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => { activateTab(btn.dataset.tab, $('reportTabs')); if (btn.dataset.tab !== 'tab-rpt-builder') renderReportViews(); }));

    document.documentElement.setAttribute('data-theme', 'light');
    try {
      localStorage.setItem('kamgouz-theme', 'light');
      localStorage.removeItem('kamgouz_theme');
    } catch {}

    const copyText = (txt, btn, origLabel) => {
      copyToClipboard(txt, btn, origLabel);
    };
    $('btnCopyR').addEventListener('click', () => copyText($('rCodeOutput').textContent, $('btnCopyR'), 'Kodu Kopyala'));
    $('btnCopyCombinedR').addEventListener('click', () => copyText($('combinedRCodeOutput').textContent, $('btnCopyCombinedR'), 'Kodu Kopyala'));
    $('btnCopyTSV').addEventListener('click', () => { if (state.reportModel) copyText(report.buildSummaryTSV(state.reportModel), $('btnCopyTSV'), 'Tüm Tabloları Kopyala (TSV)'); });

    // Dışa aktarım butonları
    $('btnPrintReport').addEventListener('click', () => { activateTab('tab-rpt-doc', $('reportTabs')); renderReportViews(); printReportModel(state.reportModel); });
    $('btnDlReportHtml').addEventListener('click', () => {
      if (!state.reportModel) return;
      downloadBlob(new Blob([report.buildStandaloneReportHTML(state.reportModel)], { type: 'text/html;charset=utf-8' }), `${safeFilename(state.reportModel.meta.title)}_rapor.html`);
    });
    $('btnDlWord').addEventListener('click', async () => {
      if (!state.reportModel) return;
      const b = $('btnDlWord'); b.textContent = 'Hazırlanıyor…';
      try { downloadBlob(await report.buildWordDocBlob(state.reportModel), `${safeFilename(state.reportModel.meta.title)}_rapor.doc`); }
      finally { b.textContent = 'Tek Word (.doc)'; }
    });
    $('btnDlReportQmd').addEventListener('click', () => {
      if (!state.reportModel) return;
      downloadBlob(new Blob([report.buildQuartoReportQMD(state.reportModel)], { type: 'text/plain;charset=utf-8' }), `${safeFilename(state.reportModel.meta.title)}.qmd`);
    });
    $('btnDlPptx').addEventListener('click', async () => {
      if (!state.slideDeck) return;
      const b = $('btnDlPptx'); b.textContent = 'Üretiliyor…';
      try { downloadBlob(await slides.buildPPTXBlob(state.slideDeck), `${safeFilename(state.slideDeck.title)}_sunum.pptx`); }
      finally { b.textContent = 'PowerPoint (.pptx)'; }
    });
    $('btnDlSlidesHtml').addEventListener('click', () => {
      if (!state.slideDeck) return;
      downloadBlob(new Blob([slides.buildStandaloneSlidesHTML(state.slideDeck)], { type: 'text/html;charset=utf-8' }), `${safeFilename(state.slideDeck.title)}_sunum.html`);
    });
    $('btnDlSlidesQmd').addEventListener('click', () => {
      if (!state.slideDeck) return;
      downloadBlob(new Blob([slides.buildQuartoRevealQMD(state.slideDeck)], { type: 'text/plain;charset=utf-8' }), `${safeFilename(state.slideDeck.title)}_sunum.qmd`);
    });
    $('btnFullscreenSlides').addEventListener('click', () => {
      if (!state.slideDeck) return;
      window.open(URL.createObjectURL(new Blob([slides.buildStandaloneSlidesHTML(state.slideDeck)], { type: 'text/html;charset=utf-8' })), '_blank', 'noopener,noreferrer');
    });

    document.addEventListener('keydown', e => {
      if (state.page !== 'report' || !state.slideDeck || !$('tab-rpt-slides').classList.contains('active')) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight') { state.slideIdx = Math.min(state.slideDeck.slides.length - 1, state.slideIdx + 1); renderSlideStage(); }
      if (e.key === 'ArrowLeft') { state.slideIdx = Math.max(0, state.slideIdx - 1); renderSlideStage(); }
    });

    // Modallar
    const clearPasteErr = () => {
      const box = $('pasteErrorBox');
      if (box) { box.style.display = 'none'; box.textContent = ''; }
    };
    $('btnPaste').addEventListener('click', () => { clearPasteErr(); $('pasteModal').classList.add('open'); });
    $('closePasteModal').addEventListener('click', () => $('pasteModal').classList.remove('open'));
    $('cancelPaste').addEventListener('click', () => $('pasteModal').classList.remove('open'));
    $('applyPaste').addEventListener('click', () => {
      try {
        clearPasteErr();
        const parsed = parser.parseCSV($('pasteArea').value);
        state.sampleKey = null;
        $('sampleMeta').textContent = 'Kullanıcı tarafından yapıştırılan veri seti.';
        setDataset('Yapıştırılan Veri', parsed.headers, parsed.rows);
        $('pasteModal').classList.remove('open');
        setPage('analysis');
      } catch (err) {
        const box = $('pasteErrorBox');
        if (box) {
          box.textContent = 'Veri ayrıştırılamadı: ' + err.message;
          box.style.display = 'block';
        }
      }
    });
    $('closeTestModal').addEventListener('click', () => $('testModal').classList.remove('open'));
    $('btnPreviewData').addEventListener('click', openPreview);
    $('closePreviewModal').addEventListener('click', () => $('previewModal').classList.remove('open'));
    $('btnAtlas').addEventListener('click', () => { $('atlasModal').classList.add('open'); renderAtlas(); });
    $('closeAtlasModal').addEventListener('click', () => $('atlasModal').classList.remove('open'));
    $('atlasGoalSelect').addEventListener('change', renderAtlas);

    // Eğitim Modülü Başlatma
    if (I.education && typeof I.education.initEducation === 'function') {
      state.eduApi = I.education.initEducation({
        onModuleChange: (modId, pushHistory) => {
          renderDrawerToc();
          if (pushHistory && state.page === 'education') {
            syncRouteHistory();
          }
        },
        onOpenInAnalysis: ({ sampleKey, goal, vars, alpha }) => {
          const s = samples[sampleKey];
          if (!s) return;
          state.alpha = alpha || 0.05;
          $('alphaSelect').value = String(state.alpha);
          state.sampleKey = sampleKey;
          $('sampleSelect').value = sampleKey;
          $('sampleMeta').innerHTML = `<strong>${esc(s.source)}</strong><br/>${esc(s.description)}`;
          state.goal = goal;
          $('goalSelect').value = goal;
          setDataset(s.title, s.headers, s.rows, vars);
          setPage('analysis');
          showToast(`"${s.title}" Analiz sayfasında açıldı`);
        },
        onAddToReport: ({ sampleKey, goal, vars, alpha, title }) => {
          const s = samples[sampleKey];
          if (!s) return;
          if (state.sampleKey !== sampleKey) {
            state.alpha = alpha || 0.05;
            $('alphaSelect').value = String(state.alpha);
            state.sampleKey = sampleKey;
            $('sampleSelect').value = sampleKey;
            $('sampleMeta').innerHTML = `<strong>${esc(s.source)}</strong><br/>${esc(s.description)}`;
            state.goal = goal;
            $('goalSelect').value = goal;
            setDataset(s.title, s.headers, s.rows, vars);
            addCurrentAnalysisToQueue(title);
            showToast(`"${s.title}" yüklendi ve rapor kuyruğuna eklendi`);
          } else {
            state.alpha = alpha || state.alpha;
            $('alphaSelect').value = String(state.alpha);
            state.goal = goal;
            $('goalSelect').value = goal;
            state.vars = JSON.parse(JSON.stringify(vars));
            renderDynamicVars();
            runAndRender();
            addCurrentAnalysisToQueue(title);
          }
          setPage('report');
        }
      });
    }

    initOutputPalettes();
    initPalantirHome();
    initMobilePWA();
    if (I.storage && typeof I.storage.init === 'function') {
      I.storage.init();
      window.addEventListener('kamgouz:storage-changed', ev => {
        const reason = ev && ev.detail && ev.detail.reason;
        if (reason === 'hydrate' || reason === 'auth' || reason === 'posts') {
          if (I.chartsGallery && typeof I.chartsGallery.render === 'function' && state.page === 'charts') I.chartsGallery.render();
          if (I.promptsGallery && typeof I.promptsGallery.render === 'function' && state.page === 'prompts') I.promptsGallery.render();
          if (state.eduApi && typeof state.eduApi.rerender === 'function' && state.page === 'education') state.eduApi.rerender();
          if (I.communityBlog && typeof I.communityBlog.render === 'function' && state.page === 'community' && reason !== 'posts') I.communityBlog.render();
        }
      });
    }
    if (I.chartsGallery && typeof I.chartsGallery.init === 'function') {
      I.chartsGallery.init();
    }
    if (I.promptsGallery && typeof I.promptsGallery.init === 'function') {
      I.promptsGallery.init();
    }
    if (I.communityBlog && typeof I.communityBlog.init === 'function') {
      I.communityBlog.init();
    }
    if (I.commandPalette && typeof I.commandPalette.init === 'function') {
      I.commandPalette.init();
    }
    if (I.accountPanel && typeof I.accountPanel.init === 'function') {
      I.accountPanel.init();
    }
    const shareReportBlogBtn = $('btnShareReportBlog');
    if (shareReportBlogBtn) {
      shareReportBlogBtn.addEventListener('click', () => {
        const draft = I.getActiveReportDraftForBlog();
        if (!draft) { showError('Önce bir analiz çalıştırın.'); return; }
        setPage('community');
        if (I.communityBlog && typeof I.communityBlog.openComposer === 'function') {
          I.communityBlog.openComposer({ draft });
        }
      });
    }
    initDataPrepDrawer();
    initTable1Builder();
    window.addEventListener('popstate', () => {
      const route = parseRouteFromLocation();
      setPage(route.page, Object.assign({}, route, { fromPopstate: true, noScroll: false }));
    });

    const startRoute = parseRouteFromLocation();
    loadSample('birthwt');
    setPage(startRoute.page, Object.assign({}, startRoute, { replaceHistory: true, noScroll: true }));
    if (I.customSelect && typeof I.customSelect.init === 'function') {
      I.customSelect.init();
    }
  }

  function initMobilePWA() {
    document.querySelectorAll('#mobileTabbar [data-mobile-page]').forEach(btn => {
      btn.addEventListener('click', () => setPage(btn.dataset.mobilePage));
    });

    const openInstall = () => {
      closeDrawer();
      if ($('installAppModal')) $('installAppModal').classList.add('open');
    };
    if ($('btnInstallTop')) $('btnInstallTop').addEventListener('click', openInstall);
    if ($('btnDrawerInstall')) $('btnDrawerInstall').addEventListener('click', openInstall);
    if ($('closeInstallModal')) $('closeInstallModal').addEventListener('click', () => $('installAppModal').classList.remove('open'));
    if ($('installAppModal')) {
      $('installAppModal').addEventListener('click', e => {
        if (e.target === $('installAppModal')) $('installAppModal').classList.remove('open');
      });
    }

    let deferredPrompt = null;
    const nativeBtn = $('btnNativeInstall');
    const statusEl = $('pwaStatusBadge');

    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      if (statusEl) statusEl.textContent = 'Kamgouz şu anda cihazınızda tam ekran uygulama (PWA) olarak çalışıyor.';
    }

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredPrompt = e;
      if (nativeBtn) nativeBtn.style.display = 'flex';
      if (statusEl) statusEl.textContent = 'Tek dokunuşla kurulum hazır. Aşağıdaki düğmeye basarak telefonunuza veya bilgisayarınıza yükleyebilirsiniz.';
    });

    if (nativeBtn) {
      nativeBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Kamgouz uygulama olarak kuruldu');
          nativeBtn.style.display = 'none';
        }
        deferredPrompt = null;
      });
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      navigator.serviceWorker.register('./sw.js').then(() => {
        if (statusEl && !deferredPrompt) {
          statusEl.textContent = 'Çevrimdışı Service Worker etkin. İnternet olmadan da çalışır ve Ana Ekrana Eklenebilir.';
        }
      }).catch(() => {});
    } else if (location.protocol === 'file:' && statusEl) {
      statusEl.textContent = 'Yerel dosya modunda çalışıyor. Telefona uygulama simgesi olarak eklemek için telefonda-ac.command ile Wi-Fi üzerinden açın.';
    }
  }

  function copyToClipboard(txt, btn, origLabel) {
    const done = () => {
      if (btn) {
        btn.textContent = 'Kopyalandı';
        setTimeout(() => { btn.textContent = origLabel || 'Kopyala'; }, 1600);
      }
      showToast('Panoya kopyalandı');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(txt).then(done).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = txt;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          done();
        } catch {}
      });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        done();
      } catch {}
    }
  }

  function initPalantirHome() {
    document.querySelectorAll('[data-scroll-about]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        closeTransientOverlays();
        if (state.page !== 'home') {
          setPage('home', { noScroll: true });
          requestAnimationFrame(() => scrollToTarget('home-about'));
        } else {
          scrollToTarget('home-about');
        }
      });
    });

    const heroSampleBtn = $('btnHeroSampleReport');
    if (heroSampleBtn) {
      heroSampleBtn.addEventListener('click', () => {
        if (!state.reportQueue.length) fillAutoMultiBundle();
        setPage('report', { tab: 'tab-rpt-doc' });
      });
    }

    const footerInstallBtn = $('btnFooterInstall');
    if (footerInstallBtn) {
      footerInstallBtn.addEventListener('click', () => {
        if ($('installAppModal')) $('installAppModal').classList.add('open');
      });
    }

    const HOME_EXAMPLES = {
      ttest: {
        sampleKey: 'birthwt',
        goal: 'compare_2_indep',
        dataset: 'ÖRNEK VERİ: BIRTHWT (N = 189)',
        title: 'Bağımsız İki Örneklem Welch t-Testi',
        verdict: 'H₀ Reddedildi · p = 0,007',
        verdictClass: 'badge-ok',
        formula: 't = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)',
        rCode: `# Doğum Ağırlığı: Sigara İçen vs İçmeyen Anneler\nshapiro.test(veri$bwt[veri$smoke == "Hayır"])\nshapiro.test(veri$bwt[veri$smoke == "Evet"])\n\n# Varyans homojenliği ve Welch t-testi\nvar.test(bwt ~ smoke, data = veri)\nt.test(bwt ~ smoke, data = veri, var.equal = FALSE)`,
        pyCode: `import scipy.stats as stats\n\ng0 = veri.loc[veri["smoke"] == "Hayır", "bwt"]\ng1 = veri.loc[veri["smoke"] == "Evet", "bwt"]\n\n# Normallik ve Welch t-testi\nprint(stats.shapiro(g0), stats.shapiro(g1))\nres = stats.ttest_ind(g0, g1, equal_var=False)\nprint(f"t = {res.statistic:.3f}, p = {res.pvalue:.4f}")`,
        tableHtml: `<table><thead><tr><th>Grup / Ölçüt</th><th class="num">n</th><th class="num">Ortalama</th><th class="num">SS</th><th class="num">t (sd)</th><th class="num">p-değeri</th></tr></thead><tbody><tr><td><strong>Sigara: Hayır</strong></td><td class="num">115</td><td class="num">3055,70</td><td class="num">752,66</td><td class="num" rowspan="2">2,730 (170,1)</td><td class="num" rowspan="2">0,0070**</td></tr><tr><td><strong>Sigara: Evet</strong></td><td class="num">74</td><td class="num">2771,92</td><td class="num">659,63</td></tr></tbody></table>`,
        interp: 'Sigara kullanmayan annelerin bebeklerinin doğum ağırlığı ortalaması (3055,70 ± 752,66 g), sigara kullananlara göre (2771,92 ± 659,63 g) istatistiksel olarak anlamlı düzeyde daha yüksektir (t(170,1) = 2,730, p = 0,007, Cohen d = 0,396).'
      },
      anova: {
        sampleKey: 'penguins',
        goal: 'compare_k_indep',
        dataset: 'ÖRNEK VERİ: PALMER PENGUENS (N = 333)',
        title: 'Tek Yönlü ANOVA ve Tukey HSD Post-Hoc',
        verdict: 'H₀ Reddedildi · p < 0,001',
        verdictClass: 'badge-ok',
        formula: 'F = KO_Grup / KO_Hata · η² = KT_Grup / KT_Toplam',
        rCode: `# Üç Penguen Türünde Gaga Uzunluğu Karşılaştırması\nfit <- aov(bill_length_mm ~ species, data = veri)\nsummary(fit)\n\n# İkili farklar için Tukey HSD\nTukeyHSD(fit, conf.level = 0.95)`,
        pyCode: `import statsmodels.api as sm\nfrom statsmodels.formula.api import ols\nfrom statsmodels.stats.multicomp import pairwise_tukeyhsd\n\nmod = ols("bill_length_mm ~ C(species)", data=veri).fit()\nprint(sm.stats.anova_lm(mod, typ=2))\nprint(pairwise_tukeyhsd(veri["bill_length_mm"], veri["species"]))`,
        tableHtml: `<table><thead><tr><th>Varyans Kaynağı</th><th class="num">KT</th><th class="num">sd</th><th class="num">KO</th><th class="num">F</th><th class="num">p-değeri</th></tr></thead><tbody><tr class="sig-row"><td><strong>Tür (species)</strong></td><td class="num">7015,4</td><td class="num">2</td><td class="num">3507,7</td><td class="num">397,30</td><td class="num">&lt; 0,0001***</td></tr><tr><td><strong>Hata (Artık)</strong></td><td class="num">2913,5</td><td class="num">330</td><td class="num">8,83</td><td class="num">—</td><td class="num">—</td></tr></tbody></table>`,
        interp: 'Adelie, Chinstrap ve Gentoo türleri arasında gaga uzunluğu bakımından yüksek düzeyde anlamlı fark vardır (F(2, 330) = 397,30, p < 0,001, η² = 0,707). Tukey HSD sonuçlarına göre üç tür de birbirinden anlamlı biçimde ayrışmaktadır.'
      },
      reg: {
        sampleKey: 'mtcars',
        goal: 'simple_regression',
        dataset: 'ÖRNEK VERİ: MTCARS (N = 32)',
        title: 'Basit Doğrusal Regresyon Modeli',
        verdict: 'R² = 0,753 · p < 0,001',
        verdictClass: 'badge-ok',
        formula: 'Ŷ = b₀ + b₁·X · R² = KT_Reg / KT_Top',
        rCode: `# Araç Ağırlığının (wt) Yakıt Tüketimine (mpg) Etkisi\nfit <- lm(mpg ~ wt, data = veri)\nsummary(fit)\nconfint(fit, level = 0.95)`,
        pyCode: `import statsmodels.formula.api as smf\n\nmodel = smf.ols("mpg ~ wt", data=veri).fit()\nprint(model.summary())`,
        tableHtml: `<table><thead><tr><th>Parametre</th><th class="num">Katsayı (b)</th><th class="num">SH</th><th class="num">t</th><th class="num">p-değeri</th></tr></thead><tbody><tr><td><strong>Sabit (b₀)</strong></td><td class="num">37,285</td><td class="num">1,878</td><td class="num">19,858</td><td class="num">&lt; 0,0001***</td></tr><tr class="sig-row"><td><strong>Ağırlık (wt)</strong></td><td class="num">−5,344</td><td class="num">0,559</td><td class="num">−9,559</td><td class="num">&lt; 0,0001***</td></tr></tbody></table>`,
        interp: 'Araç ağırlığındaki her 1000 lb artış, galon başına mil (mpg) değerini ortalama 5,344 birim azaltmaktadır (F(1, 30) = 91,38, p < 0,001). Model yakıt tüketimi varyansının %75,3’ünü açıklamaktadır.'
      }
    };
    let activeHomeEx = 'ttest';
    let activeHomeLang = 'r';

    const renderHomeExample = () => {
      const ex = HOME_EXAMPLES[activeHomeEx] || HOME_EXAMPLES.ttest;
      if ($('homeExampleFormula')) $('homeExampleFormula').textContent = ex.formula;
      if ($('homeExampleCode')) $('homeExampleCode').textContent = activeHomeLang === 'py' ? ex.pyCode : ex.rCode;
      if ($('homeExampleDataset')) $('homeExampleDataset').textContent = ex.dataset;
      if ($('homeExampleTitle')) $('homeExampleTitle').textContent = ex.title;
      if ($('homeExampleVerdict')) {
        $('homeExampleVerdict').textContent = ex.verdict;
        $('homeExampleVerdict').className = `badge ${ex.verdictClass}`;
      }
      if ($('homeExampleTableWrap')) $('homeExampleTableWrap').innerHTML = ex.tableHtml;
      if ($('homeExampleInterpText')) $('homeExampleInterpText').textContent = ex.interp;
    };

    document.querySelectorAll('[data-home-ex]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeHomeEx = btn.dataset.homeEx;
        document.querySelectorAll('[data-home-ex]').forEach(b => b.classList.toggle('active', b === btn));
        renderHomeExample();
      });
    });
    document.querySelectorAll('[data-home-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeHomeLang = btn.dataset.homeLang;
        document.querySelectorAll('[data-home-lang]').forEach(b => b.classList.toggle('active', b === btn));
        renderHomeExample();
      });
    });
    if ($('btnCopyHomeExample')) {
      $('btnCopyHomeExample').addEventListener('click', () => {
        const codeTxt = $('homeExampleCode') ? $('homeExampleCode').textContent : '';
        copyToClipboard(codeTxt, $('btnCopyHomeExample'), 'Kopyala');
      });
    }
    if ($('btnRunHomeExample')) {
      $('btnRunHomeExample').addEventListener('click', () => {
        const ex = HOME_EXAMPLES[activeHomeEx] || HOME_EXAMPLES.ttest;
        loadSample(ex.sampleKey);
        if (ex.goal) {
          state.goal = ex.goal;
          if ($('goalSelect')) $('goalSelect').value = ex.goal;
          autoSelectVars();
          renderDynamicVars();
          runAndRender();
        }
        setPage('analysis');
      });
    }
    renderHomeExample();

    const lines = document.querySelectorAll('.reveal-line');
    if (lines.length && typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('is-visible'); });
      }, { threshold: 0.2 });
      lines.forEach(el => io.observe(el));
    } else {
      lines.forEach(el => el.classList.add('is-visible'));
    }

    let scrollTick = false;
    window.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        const vh = window.innerHeight || 800;
        lines.forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.top < vh * 0.88 && r.bottom > 0) el.classList.add('is-visible');
        });
      });
    }, { passive: true });
  }

  function renderAtlas() { $('atlasContainer').innerHTML = flowchart.renderSVG($('atlasGoalSelect').value, [], null); }

  async function handleFile(file) {
    try {
      showError('');
      const name = file.name.toLowerCase();
      const parsed = name.endsWith('.xlsx') ? await parser.parseXLSX(await file.arrayBuffer()) : parser.parseCSV(await file.text());
      state.sampleKey = null;
      $('sampleMeta').textContent = `Yerel dosyadan yüklendi: ${file.name}`;
      setDataset(file.name, parsed.headers, parsed.rows);
    } catch (err) { showError('Dosya okunamadı: ' + err.message); }
  }

  function loadSample(key) {
    const s = samples[key]; if (!s) return;
    state.sampleKey = key;
    $('sampleSelect').value = key;
    $('sampleMeta').innerHTML = `<strong>${esc(s.source)}</strong><br/>${esc(s.description)}`;
    state.goal = s.suggestedGoal || 'compare_k_indep';
    $('goalSelect').value = state.goal;
    setDataset(s.title, s.headers, s.rows, s.suggestedVars);
  }

  function setDataset(name, headers, rows, suggestedVars, opts) {
    opts = opts || {};
    state.datasetName = name;
    state.headers = headers.slice();
    state.rows = dataPrep ? dataPrep.cloneRows(rows) : rows;
    if (!opts.keepRaw) {
      state.rawHeaders = headers.slice();
      state.rawRows = dataPrep ? dataPrep.cloneRows(rows) : rows;
      state.typeOverrides = {};
      state.dataPrepOps = [];
      state.customTables = [];
      state.tableSeq = 1;
    }
    state.profiles = profiler.profileDataset(state.headers, state.rows);
    if (dataPrep && state.typeOverrides) {
      dataPrep.applyAllTypeOverrides(state.profiles, state.rows, state.typeOverrides);
    }
    state.overrideTest = null;
    if (!opts.keepQueue) {
      state.reportQueue = [];
      state.customCharts = [];
      state.probSeq = 1;
      state.chartSeq = 1;
      state.slideIdx = 0;
    }
    $('dataChip').textContent = `${state.rows.length} satır × ${state.headers.length} sütun`;
    renderVarTypes();
    renderDataPrepDrawer();
    state.vars = suggestedVars ? JSON.parse(JSON.stringify(suggestedVars)) : getAutoVars();
    renderDynamicVars();
    runAndRender();
    refreshCustomChartTargetSelect();
    renderCustomChartControls();
    renderTable1Controls();
    renderCustomTablesList();
    renderQueuePanel();
    updateQueueBadge();
  }

  function refreshAfterDataPrep() {
    state.profiles = profiler.profileDataset(state.headers, state.rows);
    if (dataPrep) {
      dataPrep.applyAllTypeOverrides(state.profiles, state.rows, state.typeOverrides);
    }
    state.overrideTest = null;
    if ($('dataChip')) $('dataChip').textContent = `${state.rows.length} satır × ${state.headers.length} sütun`;
    renderVarTypes();
    renderDataPrepDrawer();
    renderDynamicVars();
    runAndRender();
    refreshCustomChartTargetSelect();
    renderCustomChartControls();
    renderTable1Controls();
    renderCustomTablesList();
    updateQueueBadge();
  }

  function renderVarTypes() {
    const el = $('varTypesList');
    if (!el) return;
    el.innerHTML = state.profiles.map((p, idx) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--border);">
        <div style="min-width:0;"><div style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(p.name)}">${esc(p.name)}</div>
        <div style="font-size:10.5px;color:var(--text-soft);">n=${p.n}${p.missing ? `, eksik=${p.missing}` : ''} · ${p.nUnique} tekil</div></div>
        <select data-pidx="${idx}" class="ptype-select" style="width:132px;padding:4px 6px;font-size:11px;">
          ${Object.entries(profiler.SCALE_LABELS).map(([k, lbl]) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
      </div>`).join('');
    el.querySelectorAll('.ptype-select').forEach(sel => sel.addEventListener('change', () => {
      const p = state.profiles[Number(sel.dataset.pidx)];
      if (!p) return;
      state.typeOverrides[p.name] = sel.value;
      if (dataPrep) {
        dataPrep.applyTypeOverride(state.profiles, state.rows, p.name, sel.value);
      } else {
        p.type = sel.value;
      }
      state.overrideTest = null;
      renderDataPrepDrawer();
      renderDynamicVars();
      runAndRender();
      renderCustomChartControls();
      renderTable1Controls();
      showToast(`"${p.name}" türü güncellendi: ${profiler.SCALE_LABELS[sel.value] || sel.value}`);
    }));
  }

  /* --------------------------------------------------------------------------
   * Veri Hazırlama & Dönüşüm Çekmecesi (v6.0 Faz 2)
   * ------------------------------------------------------------------------ */
  function openDataPrepDrawer() {
    closeDrawer();
    closeAllMegaMenus();
    renderDataPrepDrawer();
    const dr = $('dataPrepDrawer'), bd = $('dataPrepBackdrop');
    if (dr) { dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); }
    if (bd) { bd.classList.add('open'); bd.setAttribute('aria-hidden', 'false'); }
    if (I.customSelect && typeof I.customSelect.syncAll === 'function') I.customSelect.syncAll();
  }
  I.openDataPrepDrawer = openDataPrepDrawer;

  function closeDataPrepDrawer() {
    const dr = $('dataPrepDrawer'), bd = $('dataPrepBackdrop');
    if (dr) { dr.classList.remove('open'); dr.setAttribute('aria-hidden', 'true'); }
    if (bd) { bd.classList.remove('open'); bd.setAttribute('aria-hidden', 'true'); }
  }
  I.closeDataPrepDrawer = closeDataPrepDrawer;

  function renderDataPrepDrawer() {
    const status = $('prepDatasetStatus');
    if (status) {
      status.textContent = `${state.datasetName || '—'} · ${state.rows.length} satır × ${state.headers.length} sütun`;
    }
    const typesEl = $('prepTypesList');
    if (typesEl) {
      typesEl.innerHTML = state.profiles.map((p, idx) => {
        const isNum = Boolean(p.isNumeric);
        return `
          <div class="prep-type-row">
            <div class="prep-type-info">
              <strong title="${esc(p.name)}">${esc(p.name)}</strong>
              <span>n=${p.n}${p.missing ? ` · eksik=${p.missing}` : ''} · ${p.nUnique} tekil</span>
            </div>
            <div class="prep-type-controls">
              <button type="button" class="prep-quick-toggle ${isNum ? 'is-num' : 'is-cat'}" data-prep-flip="${idx}" title="Sayısal / Kategorik geçişi">
                ${isNum ? 'Sayısal' : 'Kategorik'}
              </button>
              <select class="ptype-select prep-type-sel" data-prep-pidx="${idx}" style="width:128px;padding:4px 6px;font-size:11px;">
                ${Object.entries(profiler.SCALE_LABELS).map(([k, lbl]) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${lbl}</option>`).join('')}
              </select>
            </div>
          </div>`;
      }).join('');

      typesEl.querySelectorAll('[data-prep-flip]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = state.profiles[Number(btn.dataset.prepFlip)];
          if (!p) return;
          const nextType = p.isNumeric ? 'nominal' : 'continuous';
          state.typeOverrides[p.name] = nextType;
          if (dataPrep) dataPrep.applyTypeOverride(state.profiles, state.rows, p.name, nextType);
          else p.type = nextType;
          state.dataPrepOps.push({ kind: 'type', summaryTR: `"${p.name}" → ${profiler.SCALE_LABELS[nextType] || nextType}` });
          refreshAfterDataPrep();
          showToast(`"${p.name}" → ${profiler.SCALE_LABELS[nextType] || nextType}`);
        });
      });
      typesEl.querySelectorAll('.prep-type-sel').forEach(sel => {
        sel.addEventListener('change', () => {
          const p = state.profiles[Number(sel.dataset.prepPidx)];
          if (!p) return;
          state.typeOverrides[p.name] = sel.value;
          if (dataPrep) dataPrep.applyTypeOverride(state.profiles, state.rows, p.name, sel.value);
          else p.type = sel.value;
          state.dataPrepOps.push({ kind: 'type', summaryTR: `"${p.name}" → ${profiler.SCALE_LABELS[sel.value] || sel.value}` });
          refreshAfterDataPrep();
          showToast(`"${p.name}" → ${profiler.SCALE_LABELS[sel.value] || sel.value}`);
        });
      });
    }

    const missScope = $('prepMissingScope');
    if (missScope) {
      const prev = missScope.value;
      missScope.innerHTML = `<option value="__ALL__">Tüm Değişkenler</option>` +
        state.headers.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('');
      if (prev && Array.from(missScope.options).some(o => o.value === prev)) missScope.value = prev;
    }
    const fCol = $('prepFilterCol');
    if (fCol) {
      const prev = fCol.value;
      fCol.innerHTML = state.headers.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('');
      if (prev && Array.from(fCol.options).some(o => o.value === prev)) fCol.value = prev;
    }
    const tCol = $('prepTransCol');
    if (tCol) {
      const prev = tCol.value;
      const nums = getNumCols();
      const pool = nums.length ? nums : state.headers;
      tCol.innerHTML = pool.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('');
      if (prev && Array.from(tCol.options).some(o => o.value === prev)) tCol.value = prev;
    }
    const hist = $('prepHistoryList');
    if (hist) {
      hist.innerHTML = state.dataPrepOps.length
        ? state.dataPrepOps.slice().reverse().map(op => `<li>${esc(op.summaryTR)}</li>`).join('')
        : '<li>Henüz ön-işleme adımı uygulanmadı.</li>';
    }
    if (I.customSelect && typeof I.customSelect.syncAll === 'function') I.customSelect.syncAll();
  }

  function initDataPrepDrawer() {
    if ($('btnCloseDataPrep')) $('btnCloseDataPrep').addEventListener('click', closeDataPrepDrawer);
    if ($('dataPrepBackdrop')) $('dataPrepBackdrop').addEventListener('click', closeDataPrepDrawer);
    if ($('btnPrepReset')) {
      $('btnPrepReset').addEventListener('click', () => {
        if (!state.rawRows.length) return;
        state.headers = state.rawHeaders.slice();
        state.rows = dataPrep ? dataPrep.cloneRows(state.rawRows) : state.rawRows.slice();
        state.typeOverrides = {};
        state.dataPrepOps = [];
        refreshAfterDataPrep();
        showToast('Orijinal veriye sıfırlandı');
      });
    }
    if ($('btnPrepApplyMissing')) {
      $('btnPrepApplyMissing').addEventListener('click', () => {
        if (!dataPrep || !state.rows.length) return;
        try {
          const res = dataPrep.handleMissing(state.headers, state.rows, {
            scope: $('prepMissingScope').value,
            strategy: $('prepMissingStrategy').value
          });
          state.headers = res.headers;
          state.rows = res.rows;
          state.dataPrepOps.push({ kind: 'missing', summaryTR: res.summaryTR });
          refreshAfterDataPrep();
          showToast(res.summaryTR);
        } catch (err) {
          showError(err.message);
        }
      });
    }
    if ($('btnPrepApplyFilter')) {
      $('btnPrepApplyFilter').addEventListener('click', () => {
        if (!dataPrep || !state.rows.length) return;
        try {
          const res = dataPrep.filterRows(state.headers, state.rows, {
            col: $('prepFilterCol').value,
            op: $('prepFilterOp').value,
            value: $('prepFilterVal').value
          });
          state.headers = res.headers;
          state.rows = res.rows;
          state.dataPrepOps.push({ kind: 'filter', summaryTR: res.summaryTR });
          refreshAfterDataPrep();
          showToast(res.summaryTR);
        } catch (err) {
          showError(err.message);
        }
      });
    }
    if ($('btnPrepApplyTrans')) {
      $('btnPrepApplyTrans').addEventListener('click', () => {
        if (!dataPrep || !state.rows.length) return;
        try {
          const res = dataPrep.transformColumn(state.headers, state.rows, {
            col: $('prepTransCol').value,
            fn: $('prepTransFn').value,
            mode: $('prepTransMode').value
          });
          state.headers = res.headers;
          state.rows = res.rows;
          state.dataPrepOps.push({ kind: 'transform', summaryTR: res.summaryTR });
          refreshAfterDataPrep();
          showToast(res.summaryTR);
        } catch (err) {
          showError(err.message);
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
   * Özel Akademik Özet Tablo Kurucu — APA Tablo 1 (v6.0 Faz 2)
   * ------------------------------------------------------------------------ */
  function readTable1Options() {
    const grp = $('t1GroupCol') ? $('t1GroupCol').value : '';
    const cols = Array.from(document.querySelectorAll('.var-check[data-prefix="t1col"]:checked')).map(c => c.value);
    return {
      rows: state.rows,
      profiles: state.profiles,
      headers: state.headers,
      groupCol: grp,
      selectedCols: cols,
      numericFormat: $('t1NumFormat') ? $('t1NumFormat').value : 'auto',
      includeP: $('t1IncludeP') ? $('t1IncludeP').checked : true,
      alpha: state.alpha,
      title: $('t1Title') ? $('t1Title').value : ''
    };
  }

  function renderTable1Controls() {
    const gSel = $('t1GroupCol');
    const vBox = $('t1VarsBox');
    if (!gSel || !vBox || !state.profiles.length) return;
    const prevGrp = gSel.value;
    const cats = getCatCols();
    const grpOpts = ['(Grupsuz — Genel Özet)'].concat(cats);
    gSel.innerHTML = grpOpts.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    if (prevGrp && Array.from(gSel.options).some(o => o.value === prevGrp)) gSel.value = prevGrp;
    else if (cats[0]) gSel.value = cats[0];

    const prevChecked = new Set(Array.from(document.querySelectorAll('.var-check[data-prefix="t1col"]:checked')).map(c => c.value));
    const usable = state.profiles.filter(p => !p.isIdLike).map(p => p.name);
    const defaultSel = prevChecked.size
      ? usable.filter(n => prevChecked.has(n))
      : usable.filter(n => n !== gSel.value).slice(0, 6);
    vBox.innerHTML = checkList(usable, defaultSel, 't1col');
    vBox.querySelectorAll('input').forEach(inp => inp.addEventListener('change', previewTable1));
    if (I.customSelect && typeof I.customSelect.syncAll === 'function') I.customSelect.syncAll();
    previewTable1();
  }

  function previewTable1() {
    const box = $('t1Preview');
    if (!box || !tableBuilder || !state.rows.length) return;
    try {
      const tbl = tableBuilder.buildApaTable1(readTable1Options());
      state._lastTable1 = tbl;
      box.innerHTML = tableBuilder.renderApaTableHTML(tbl);
    } catch (err) {
      state._lastTable1 = null;
      box.innerHTML = `<div style="padding:18px;color:var(--danger);font-size:12.5px;">${esc(err.message)}</div>`;
    }
  }

  function renderCustomTablesList() {
    const list = $('customTablesList');
    if (!list) return;
    if (!state.customTables.length) {
      list.innerHTML = `<div style="font-size:12px;color:var(--text-soft);">Henüz rapora APA Tablo 1 eklenmedi. Yukarıdaki ayarlarla önizleyip ekleyebilirsiniz.</div>`;
      return;
    }
    list.innerHTML = state.customTables.map((t, idx) => `
      <div class="queue-item" style="border-left-color:var(--accent-amber);padding:8px 11px;">
        <div class="queue-item-head">
          <span class="badge badge-primary">APA TABLO 1</span>
          <strong style="flex:1;font-size:12.5px;">${esc(t.title)}</strong>
          <button type="button" class="btn btn-sm btn-ct-del" data-tidx="${idx}">Sil</button>
        </div>
      </div>`).join('');
    list.querySelectorAll('.btn-ct-del').forEach(b => {
      b.addEventListener('click', () => {
        state.customTables.splice(Number(b.dataset.tidx), 1);
        renderCustomTablesList();
        renderReportViews();
      });
    });
  }

  function initTable1Builder() {
    if ($('t1GroupCol')) $('t1GroupCol').addEventListener('change', previewTable1);
    if ($('t1NumFormat')) $('t1NumFormat').addEventListener('change', previewTable1);
    if ($('t1IncludeP')) $('t1IncludeP').addEventListener('change', previewTable1);
    if ($('t1Title')) $('t1Title').addEventListener('input', previewTable1);
    if ($('btnAddTable1ToReport')) {
      $('btnAddTable1ToReport').addEventListener('click', () => {
        if (!tableBuilder || !state.rows.length) return;
        try {
          const tbl = tableBuilder.buildApaTable1(readTable1Options());
          tbl.id = `tbl1_${state.tableSeq++}`;
          state.customTables.push(tbl);
          renderCustomTablesList();
          renderReportViews();
          showToast('APA Tablo 1 rapora eklendi');
        } catch (err) {
          showError(err.message);
        }
      });
    }
    if ($('btnCopyTable1Tsv')) {
      $('btnCopyTable1Tsv').addEventListener('click', () => {
        if (!tableBuilder) return;
        try {
          const tbl = state._lastTable1 || tableBuilder.buildApaTable1(readTable1Options());
          copyText(tableBuilder.tableToTSV(tbl), $('btnCopyTable1Tsv'), 'TSV Kopyala');
        } catch (err) {
          showError(err.message);
        }
      });
    }
  }

  function getNumCols() { return state.profiles.filter(p => p.isNumeric && !p.isIdLike).map(p => p.name); }
  function getCatCols() { return state.profiles.filter(p => p.nUnique >= 2 && p.nUnique <= 12).map(p => p.name); }

  function getAutoVars() {
    const nums = getNumCols(), cats = getCatCols();
    const cats2 = state.profiles.filter(p => p.nUnique === 2).map(p => p.name);
    const cats3 = state.profiles.filter(p => p.nUnique >= 3 && p.nUnique <= 10).map(p => p.name);
    const g = state.goal;
    if (g === 'one_sample') return { y: nums[0] || state.headers[0], mu0: '' };
    if (g === 'compare_2_indep') return { y: nums[0] || state.headers[0], group: cats2[0] || cats[0] || '' };
    if (g === 'compare_2_paired') return { col1: nums[1] || nums[0] || '', col2: nums[0] || '' };
    if (g === 'compare_k_indep') return { y: nums[0] || '', group: cats3[0] || cats[0] || '' };
    if (g === 'compare_k_paired') return { cols: nums.slice(0, 3) };
    if (g === 'two_way_anova') return { y: nums[0] || '', factorA: cats[0] || '', factorB: cats[1] || cats[0] || '' };
    if (g === 'categorical') return { rowVar: cats[0] || '', colVar: cats[1] || '(Tek Değişken — Uyum İyiliği)' };
    if (g === 'correlation') return { x: nums[0] || '', y: nums[1] || nums[0] || '' };
    if (g === 'simple_regression') return { x: nums[1] || nums[0] || '', y: nums[0] || '', xNew: '' };
    if (g === 'multiple_regression') return { y: nums[0] || '', cols: nums.slice(1, 4) };
    if (g === 'multivariate') return { cols: nums.slice(0, 4), group: cats3[0] || cats[0] || '(Yok)', mvMode: 'pca', kClusters: 3 };
    return {};
  }

  function autoSelectVars() { state.vars = getAutoVars(); }
  function optList(items, selected, includeNone) {
    let h = includeNone ? `<option value="${esc(includeNone)}">${esc(includeNone)}</option>` : '';
    items.forEach(it => { h += `<option value="${esc(it)}" ${it === selected ? 'selected' : ''}>${esc(it)}</option>`; });
    return h;
  }
  function checkList(items, selectedArr, idPrefix) {
    const set = new Set(selectedArr || []);
    return `<div class="multi-checks">${items.map((it, i) => `<label><input type="checkbox" class="var-check" data-prefix="${idPrefix}" value="${esc(it)}" ${set.has(it) ? 'checked' : ''} id="${idPrefix}_${i}"/> ${esc(it)}</label>`).join('')}</div>`;
  }

  function renderDynamicVars() {
    const box = $('dynamicVars'), all = state.headers, nums = getNumCols(), cats = getCatCols(), g = state.goal;
    let html = '';
    $('altField').style.visibility = ['one_sample', 'compare_2_indep', 'compare_2_paired'].includes(g) ? 'visible' : 'hidden';
    if (g === 'one_sample') html = `<div class="field"><label>İncelenecek Değişken</label><select id="v_y">${optList(all, state.vars.y)}</select></div><div class="field"><label>Test Değeri (μ₀ veya p₀ ∈ [0,1])</label><input type="number" step="any" id="v_mu0" value="${esc(state.vars.mu0 ?? '')}" placeholder="Boşsa ortalama / 0,5"/></div>`;
    else if (g === 'compare_2_indep' || g === 'compare_k_indep') {
      html = `<div class="field"><label>Bağımlı Değişken (Y)</label><select id="v_y">${optList(all, state.vars.y)}</select></div><div class="field"><label>Gruplama Değişkeni (X)</label><select id="v_group">${optList(cats.length ? cats : all, state.vars.group)}</select></div>`;
      if (g === 'compare_k_indep') html += `<div class="field"><label>Dunn Post-Hoc Düzeltme</label><select id="v_adjust"><option value="bonferroni" ${state.postHocAdjust === 'bonferroni' ? 'selected' : ''}>Bonferroni</option><option value="holm" ${state.postHocAdjust === 'holm' ? 'selected' : ''}>Holm</option></select></div>`;
    } else if (g === 'compare_2_paired') html = `<div class="field"><label>1. Ölçüm</label><select id="v_col1">${optList(all, state.vars.col1)}</select></div><div class="field"><label>2. Ölçüm</label><select id="v_col2">${optList(all, state.vars.col2)}</select></div>`;
    else if (g === 'compare_k_paired') html = `<div class="field"><label>Tekrarlı Ölçüm Sütunları (En az 3)</label>${checkList(all, state.vars.cols, 'rmcol')}</div>`;
    else if (g === 'two_way_anova') html = `<div class="field"><label>Bağımlı Sayısal (Y)</label><select id="v_y">${optList(nums.length ? nums : all, state.vars.y)}</select></div><div class="field"><label>Faktör A</label><select id="v_factorA">${optList(cats.length ? cats : all, state.vars.factorA)}</select></div><div class="field"><label>Faktör B</label><select id="v_factorB">${optList(cats.length ? cats : all, state.vars.factorB)}</select></div>`;
    else if (g === 'categorical') html = `<div class="field"><label>1. Kategorik (Satır)</label><select id="v_rowVar">${optList(cats.length ? cats : all, state.vars.rowVar)}</select></div><div class="field"><label>2. Kategorik (Sütun)</label><select id="v_colVar">${optList(cats.length ? cats : all, state.vars.colVar, '(Tek Değişken — Uyum İyiliği)')}</select></div>`;
    else if (g === 'correlation') html = `<div class="field"><label>1. Değişken (X)</label><select id="v_x">${optList(nums.length ? nums : all, state.vars.x)}</select></div><div class="field"><label>2. Değişken (Y)</label><select id="v_y">${optList(nums.length ? nums : all, state.vars.y)}</select></div>`;
    else if (g === 'simple_regression') html = `<div class="field"><label>Bağımsız (X)</label><select id="v_x">${optList(nums.length ? nums : all, state.vars.x)}</select></div><div class="field"><label>Bağımlı (Y)</label><select id="v_y">${optList(nums.length ? nums : all, state.vars.y)}</select></div><div class="field"><label>Tahmin X₀ (Opsiyonel)</label><input type="number" step="any" id="v_xNew" value="${esc(state.vars.xNew ?? '')}"/></div>`;
    else if (g === 'multiple_regression') html = `<div class="field"><label>Bağımlı (Y — sürekli/ikili)</label><select id="v_y">${optList(all, state.vars.y)}</select></div><div class="field"><label>Açıklayıcı Değişkenler</label>${checkList(nums.length ? nums : all, state.vars.cols, 'regx')}</div>`;
    else if (g === 'multivariate') html = `<div class="field"><label>Yöntem</label><select id="v_mvMode"><option value="pca" ${state.vars.mvMode === 'pca' ? 'selected' : ''}>PCA</option><option value="manova" ${state.vars.mvMode === 'manova' ? 'selected' : ''}>Hotelling T² / MANOVA</option><option value="clustering" ${state.vars.mvMode === 'clustering' ? 'selected' : ''}>Kümeleme</option></select></div><div class="field"><label>Sayısal Değişkenler</label>${checkList(nums.length ? nums : all, state.vars.cols, 'mvcol')}</div><div class="field"><label>Grup Değişkeni</label><select id="v_group">${optList(cats.length ? cats : all, state.vars.group, '(Yok)')}</select></div><div class="field"><label>Küme Sayısı (k)</label><input type="number" id="v_k" min="2" max="8" value="${esc(state.vars.kClusters || 3)}"/></div>`;
    box.innerHTML = html;
    box.querySelectorAll('select, input').forEach(el => el.addEventListener('change', () => { readDynamicVars(); state.overrideTest = null; runAndRender(); }));
    if (I.customSelect) I.customSelect.syncAll();
  }

  function readDynamicVars() {
    const val = id => ($(id) ? $(id).value : undefined);
    const checked = p => Array.from(document.querySelectorAll(`.var-check[data-prefix="${p}"]:checked`)).map(c => c.value);
    const g = state.goal;
    if (g === 'one_sample') { const m = val('v_mu0'); state.vars = { y: val('v_y'), mu0: m, p0: m !== '' ? m : 0.5 }; }
    else if (g === 'compare_2_indep' || g === 'compare_k_indep') { state.vars = { y: val('v_y'), group: val('v_group') }; if ($('v_adjust')) state.postHocAdjust = val('v_adjust'); }
    else if (g === 'compare_2_paired') state.vars = { col1: val('v_col1'), col2: val('v_col2') };
    else if (g === 'compare_k_paired') state.vars = { cols: checked('rmcol') };
    else if (g === 'two_way_anova') state.vars = { y: val('v_y'), factorA: val('v_factorA'), factorB: val('v_factorB') };
    else if (g === 'categorical') state.vars = { rowVar: val('v_rowVar'), colVar: val('v_colVar') };
    else if (g === 'correlation') state.vars = { x: val('v_x'), y: val('v_y') };
    else if (g === 'simple_regression') state.vars = { x: val('v_x'), y: val('v_y'), xNew: val('v_xNew') };
    else if (g === 'multiple_regression') state.vars = { y: val('v_y'), cols: checked('regx') };
    else if (g === 'multivariate') state.vars = { mvMode: val('v_mvMode'), cols: checked('mvcol'), group: val('v_group'), kClusters: Number(val('v_k')) || 3 };
  }

  /* --------------------------------------------------------------------------
   * Analiz Çalıştırma ve Render
   * ------------------------------------------------------------------------ */
  function runAndRender() {
    try {
      showError('');
      const config = {
        datasetName: state.datasetName, rows: state.rows, profiles: state.profiles,
        goal: state.goal, vars: state.vars, alpha: state.alpha, alternative: state.alternative,
        overrideTest: state.overrideTest, postHocAdjust: state.postHocAdjust
      };
      const analysis = decision.runAnalysis(config);
      const explained = interpreter.explain(analysis);
      const rc = rCode.generate(analysis, config);
      const pyc = typeof rCode.generatePython === 'function' ? rCode.generatePython(analysis, config) : '';
      state.lastConfig = config; state.analysis = analysis; state.explained = explained; state.lastRCode = rc; state.lastPyCode = pyc;

      renderBanner(analysis, explained);
      renderFlowchartTab(analysis);
      renderAssumptionsTab(analysis);
      renderResultTab(analysis, explained);
      renderChartsTab(analysis);
      $('rCodeOutput').textContent = state.anCodeLang === 'py' ? pyc : rc;
      renderReportViews();
    } catch (err) {
      showError(err.message);
      $('recTitle').textContent = 'Seçimi kontrol edin';
      $('recSub').textContent = err.message;
      $('recVerdictArea').innerHTML = '';
    }
  }

  function renderReportViews() {
    if (!state.analysis && !state.reportQueue.length) return;
    const problems = state.reportQueue.length
      ? state.reportQueue
      : [{
          id: 'prob_auto',
          title: report.autoProblemTitle(state.lastConfig, state.analysis),
          config: state.lastConfig,
          analysis: state.analysis,
          explained: state.explained,
          rCode: state.lastRCode,
          pyCode: state.lastPyCode,
          autoCharts: report.collectCharts(state.analysis).map(c => ({ figKey: c.key, enabled: true, caption: c.caption, svg: c.svg, rCode: c.rCode || '', pyCode: c.pyCode || '' }))
        }];
    const uModel = report.buildUnifiedReportModel({
      datasetName: state.datasetName,
      headers: state.headers,
      rows: state.rows,
      profiles: state.profiles,
      problems,
      customCharts: state.customCharts,
      customTables: state.customTables,
      dataPrepOps: state.dataPrepOps
    }, getMeta());

    state.reportModel = uModel;
    state.slideDeck = slides.buildSlideDeckFromUnified(uModel);
    state.slideIdx = Math.min(state.slideIdx, state.slideDeck.slides.length - 1);

    $('reportPreviewContainer').innerHTML = report.renderReportPreviewHTML(uModel);
    renderReportStickyToc(uModel);
    renderSlideStage();
    renderOfficialTables(uModel);
    $('combinedRCodeOutput').textContent = state.rptCodeLang === 'py'
      ? report.buildCombinedPythonScript(uModel)
      : report.buildCombinedRScript(uModel);
  }

  function renderReportStickyToc(uModel) {
    const tocEl = $('reportStickyToc');
    if (!tocEl || !uModel) return;
    const items = [
      { target: 'sec-1', label: '1. Giriş', sub: false },
      { target: 'sec-2', label: '2. Veri İnceleme', sub: false },
      { target: 'sec-3', label: '3. Analiz ve Problemler', sub: false },
      { target: 'sec-4', label: '4. Problemlerin İncelenmesi', sub: false },
      ...(uModel.problems || []).map(p => ({ target: `prob-${p.number}`, label: `4.${p.number} ${p.title}`, sub: true })),
      { target: 'sec-5', label: '5. Sonuçlar', sub: false }
    ];
    tocEl.innerHTML = items.map(it =>
      `<button type="button" class="sticky-toc-link ${it.sub ? 'is-sub' : ''}" data-rpt-jump="${esc(it.target)}">${esc(it.label)}</button>`
    ).join('');
    tocEl.querySelectorAll('[data-rpt-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        tocEl.querySelectorAll('.sticky-toc-link').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const el = document.getElementById(btn.dataset.rptJump);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderSlideStage() {
    if (!state.slideDeck) return;
    const wrap = $('slidesPreviewContainer');
    wrap.innerHTML = slides.renderSlideStageHTML(state.slideDeck, state.slideIdx);
    const prev = $('slPrev'), next = $('slNext');
    if (prev) prev.addEventListener('click', () => { state.slideIdx = Math.max(0, state.slideIdx - 1); renderSlideStage(); });
    if (next) next.addEventListener('click', () => { state.slideIdx = Math.min(state.slideDeck.slides.length - 1, state.slideIdx + 1); renderSlideStage(); });
    wrap.querySelectorAll('.sl-thumb').forEach(btn => btn.addEventListener('click', () => { state.slideIdx = Number(btn.dataset.sidx); renderSlideStage(); }));
    let touchStartX = 0;
    const stageEl = wrap.querySelector('.sl-stage');
    if (stageEl) {
      stageEl.addEventListener('touchstart', e => {
        if (e.touches && e.touches[0]) touchStartX = e.touches[0].clientX;
      }, { passive: true });
      stageEl.addEventListener('touchend', e => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 50) {
          if (dx < 0 && state.slideIdx < state.slideDeck.slides.length - 1) {
            state.slideIdx++;
            renderSlideStage();
          } else if (dx > 0 && state.slideIdx > 0) {
            state.slideIdx--;
            renderSlideStage();
          }
        }
      }, { passive: true });
    }
  }

  function renderOfficialTables(uModel) {
    const tbl = t => t ? `<div style="margin-bottom:13px;"><div style="font-size:12.5px;font-weight:700;margin-bottom:4px;color:var(--primary-ink);">${esc(t.title)}</div><div class="table-wrap"><table><thead><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr class="${r.highlight ? 'sig-row' : ''}">${r.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>` : '';
    let h = tbl(uModel.dictTable) + tbl(uModel.numSummaryTable);
    (uModel.customTables || []).forEach(ct => {
      h += tableBuilder ? tableBuilder.renderApaTableHTML(ct) : tbl(ct);
    });
    h += tbl(uModel.planTable);
    uModel.problems.forEach(p => {
      h += `<h4 style="margin:14px 0 6px 0;color:var(--primary-ink);">4.${p.number}. ${esc(p.title)}</h4>`;
      p.assumptionTables.forEach(t => { h += tbl(t); });
      h += tbl(p.mainTable);
      p.detailTables.forEach(t => { h += tbl(t); });
      h += tbl(p.postHocTable);
    });
    h += tbl(uModel.summaryResultsTable);
    $('officialTablesContainer').innerHTML = h;
  }

  function renderBanner(analysis, explained) {
    const res = analysis.result;
    $('recBadge').textContent = analysis.overridden ? 'KULLANICI SEÇİMİ (KARŞILAŞTIRMA)' : 'SİSTEM ÖNERİSİ';
    $('recTitle').textContent = res.name;
    $('recSub').textContent = analysis.reasonChain[0] || '';
    $('btnResetOverride').style.display = analysis.overridden ? 'inline-flex' : 'none';
    if (res.p !== null && res.p !== undefined) {
      $('recVerdictArea').innerHTML = `<div style="text-align:right;"><span class="badge ${res.reject ? 'badge-ok' : 'badge-warn'}" style="font-size:12px;padding:6px 12px;">${esc(explained.verdictBadge)}</span><div style="font-size:12px;color:var(--text-soft);margin-top:4px;">${res.statisticLabel} = <strong>${dist.fmtTR(res.statistic, 3)}</strong> · p = <strong>${dist.fmtP(res.p)}</strong></div></div>`;
    } else {
      $('recVerdictArea').innerHTML = `<span class="badge badge-info" style="font-size:12px;padding:6px 12px;">KEŞİFSEL ÇÖZÜMLEME</span>`;
    }
  }

  function renderFlowchartTab(analysis) {
    const fc = $('flowchartContainer');
    fc.innerHTML = flowchart.renderSVG(analysis.treeId, analysis.activePath, analysis.activeTestId);
    fc.querySelectorAll('.fc-node.fc-test[data-test-id]').forEach(n => n.addEventListener('click', () => openTestModal(n.dataset.testId)));
    $('reasonList').innerHTML = analysis.reasonChain.map(r => `<li>${r.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</li>`).join('');
  }

  function openTestModal(testId) {
    const info = decision.TEST_INFO[testId]; if (!info) return;
    $('testModalTitle').textContent = info.title;
    const canSwitch = !['pca', 'manova', 'clustering', 'two-way-anova', 'chi-square-gof', 'one-proportion', 'two-proportions', 'mcnemar', 'cochran-q', 'simple-regression', 'multiple-regression', 'logistic-regression'].includes(testId);
    $('testModalBody').innerHTML = `<p><span class="badge badge-primary">${esc(info.family)}</span></p><p style="font-size:13.5px;"><strong>Ne zaman kullanılır?</strong><br/>${esc(info.when)}</p><p style="font-size:13px;"><strong>R Karşılığı:</strong> <code>${esc(info.rFunc)}</code></p>${canSwitch ? `<button type="button" class="btn btn-primary" id="btnSwitchToTest">Bu Testi Mevcut Veride Hesapla</button>` : ''}`;
    $('testModal').classList.add('open');
    const swBtn = $('btnSwitchToTest');
    if (swBtn) swBtn.addEventListener('click', () => { state.overrideTest = testId; $('testModal').classList.remove('open'); runAndRender(); });
  }

  function renderAssumptionsTab(analysis) {
    const el = $('assumptionsContent'), a = analysis.assumptions;
    let html = '';
    if (a.normality && a.normality.length) {
      html += `<h3 class="card-title" style="margin-bottom:8px;">1. Normallik Testleri ve Şekil Ölçüleri</h3><div class="table-wrap" style="margin-bottom:14px;"><table><thead><tr><th>Grup / Seri</th><th class="num">n</th><th class="num">Shapiro–Wilk W</th><th class="num">p-değeri</th><th class="num">Çarpıklık</th><th class="num">Basıklık</th><th class="num">Aykırı</th><th>Karar</th></tr></thead><tbody>${a.normality.map(r => `<tr><td><strong>${esc(r.group)}</strong></td><td class="num">${r.n}</td><td class="num">${dist.fmtTR(r.W, 4)}</td><td class="num">${dist.fmtP(r.p)}</td><td class="num">${r.summary ? dist.fmtTR(r.summary.skewness, 2) : '—'}</td><td class="num">${r.summary ? dist.fmtTR(r.summary.kurtosis, 2) : '—'}</td><td class="num">${r.summary ? r.summary.outliersTukey.length : '—'}</td><td>${r.passed === true ? '<span class="badge badge-ok">Normal</span>' : r.passed === false ? '<span class="badge badge-fail">Normal Değil</span>' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (a.variance && a.variance.length) {
      html += `<h3 class="card-title" style="margin-bottom:8px;">2. Varyans Homojenliği Testleri</h3><div class="table-wrap" style="margin-bottom:14px;"><table><thead><tr><th>Test</th><th class="num">İstatistik</th><th class="num">sd</th><th class="num">p-değeri</th><th>Karar</th><th>Açıklama</th></tr></thead><tbody>${a.variance.map(v => `<tr class="${v.isPrimary ? 'sig-row' : ''}"><td><strong>${esc(v.test)}</strong> ${v.isPrimary ? '<span class="badge badge-primary">Esas</span>' : ''}</td><td class="num">${dist.fmtTR(v.F !== undefined ? v.F : v.statistic, 4)}</td><td class="num">${v.df1 !== undefined ? `${v.df1}, ${v.df2}` : (v.df ?? '—')}</td><td class="num">${dist.fmtP(v.p)}</td><td>${v.passed === true ? '<span class="badge badge-ok">Homojen</span>' : v.passed === false ? '<span class="badge badge-fail">Homojen Değil</span>' : '—'}</td><td style="white-space:normal;font-size:11.5px;color:var(--text-soft);">${esc(v.note || '')}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (a.contingency) html += `<h3 class="card-title" style="margin-bottom:8px;">Beklenen Frekans Kontrolü</h3><div class="callout ${a.contingency.passed ? '' : 'callout-warn'}"><p>${esc(a.contingency.note)}</p></div>`;
    if (!html) html = `<p style="color:var(--text-soft);">Biçimsel normallik veya varyans homojenliği ön koşulu bulunmamaktadır.</p>`;

    const ecd = analysis.extraChartData;
    let diagPlots = '';
    if (ecd.type === 'single_num') diagPlots = `<div class="charts-grid" style="margin-top:12px;"><div class="chart-card">${charts.histogram(ecd.values, { title: `${ecd.colName} — Histogram`, xLabel: ecd.colName, refLine: ecd.mu0 })}</div><div class="chart-card">${charts.qqPlot(ecd.values, { title: `${ecd.colName} — Normal Q-Q` })}</div></div>`;
    else if (ecd.type === 'groups' && ecd.groups) diagPlots = `<div class="charts-grid" style="margin-top:12px;">` + ecd.groups.slice(0, 4).map(g => `<div class="chart-card">${charts.qqPlot(g.values, { title: `Q-Q: ${g.label} (n=${g.values.length})`, w: 400, h: 250 })}</div>`).join('') + `</div>`;
    else if (ecd.type === 'paired') diagPlots = `<div class="charts-grid" style="margin-top:12px;"><div class="chart-card">${charts.histogram(ecd.diffs, { title: 'Farklar (d) — Histogram', xLabel: 'Fark' })}</div><div class="chart-card">${charts.qqPlot(ecd.diffs, { title: 'Farklar (d) — Normal Q-Q' })}</div></div>`;
    else if (ecd.type === 'regression' || ecd.type === 'multi_reg') diagPlots = `<div class="charts-grid" style="margin-top:12px;"><div class="chart-card">${charts.qqPlot(ecd.reg.residuals, { title: 'Artıklar — Normal Q-Q' })}</div><div class="chart-card">${charts.residualsPlot(ecd.reg.fitted, ecd.reg.residuals)}</div></div>`;
    el.innerHTML = html + diagPlots;
  }

  function renderResultTab(analysis, explained) {
    const res = analysis.result;
    let html = `<div class="kpi-grid">
      <div class="kpi-box"><div class="kpi-label">${esc(res.statisticLabel)}</div><div class="kpi-val">${dist.fmtTR(res.statistic, 3)}</div><div class="kpi-sub">${esc(res.criticalInfo || '')}</div></div>
      <div class="kpi-box"><div class="kpi-label">Serbestlik Derecesi (sd)</div><div class="kpi-val">${res.df !== null && res.df !== undefined ? (typeof res.df === 'number' ? dist.fmtTR(res.df, Number.isInteger(res.df) ? 0 : 2) : esc(res.df)) : '—'}</div></div>
      <div class="kpi-box"><div class="kpi-label">p-Değeri</div><div class="kpi-val" style="color:${res.reject === true ? 'var(--ok)' : res.reject === false ? 'var(--warn)' : 'inherit'};">${res.p !== null && res.p !== undefined ? dist.fmtP(res.p) : '—'}</div><div class="kpi-sub">${res.p !== null && res.p !== undefined ? `α = ${dist.fmtTR(res.alpha, 2)} (${dist.fmtSigStars(res.p)})` : 'Betimsel'}</div></div>
      ${res.effectSize ? `<div class="kpi-box"><div class="kpi-label">${esc(res.effectSize.name)}</div><div class="kpi-val">${dist.fmtTR(res.effectSize.value, 3)}</div><div class="kpi-sub">${esc(res.effectSize.interpretation)}</div></div>` : ''}
    </div><div class="callout"><h4>Hipotezler</h4><p><strong>H₀:</strong> ${esc(res.hypotheses.h0)} &nbsp;|&nbsp; <strong>H₁:</strong> ${esc(res.hypotheses.h1)}</p></div>`;

    const built = report.buildUnifiedReportModel({ datasetName: state.datasetName, rows: state.rows, profiles: state.profiles, problems: [{ id: 'tmp', config: state.lastConfig, analysis, explained, rCode: '' }], customCharts: [] }, {}).problems[0];
    const tbl = t => t ? `<h4 style="margin:14px 0 6px 0;font-size:13.5px;">${esc(t.title)}</h4><div class="table-wrap"><table><thead><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr class="${r.highlight ? 'sig-row' : ''}">${r.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    built.descriptiveTables.forEach(t => { html += tbl(t); });
    built.detailTables.forEach(t => { html += tbl(t); });
    if (built.postHocTable) html += tbl(built.postHocTable);

    html += `<h4 style="margin:18px 0 6px 0;font-size:14px;">Öğretici Türkçe Yorum</h4>`;
    explained.steps.forEach(st => { html += `<div class="callout"><h4>${esc(st.title)}</h4><p>${st.body.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p></div>`; });
    explained.warnings.forEach(w => { html += `<div class="callout callout-warn"><h4>Önemli İstatistiksel Uyarı</h4><p>${w.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p></div>`; });
    html += `<div class="callout callout-academic"><h4>Raporda Kullanabileceğiniz Özet Cümle</h4><p>${esc(explained.academicSentence)}</p></div>`;

    if (analysis.alternatives && analysis.alternatives.length) {
      html += `<h4 style="margin:16px 0 6px 0;font-size:13.5px;">Alternatif Testlerle Karşılaştırma</h4><div class="table-wrap"><table><thead><tr><th>Test</th><th class="num">İstatistik</th><th class="num">p-değeri</th><th>Karar</th><th></th></tr></thead><tbody>${analysis.alternatives.map(alt => `<tr><td>${esc(alt.name)}</td><td class="num">${alt.statisticLabel} = ${dist.fmtTR(alt.statistic, 3)}</td><td class="num">${dist.fmtP(alt.p)}</td><td>${alt.reject ? '<span class="badge badge-ok">Anlamlı</span>' : '<span class="badge badge-warn">Anlamlı değil</span>'}</td><td><button type="button" class="btn btn-sm btn-alt-switch" data-tid="${alt.id}">Ana Test Yap</button></td></tr>`).join('')}</tbody></table></div>`;
    }
    $('resultContent').innerHTML = html;
    $('resultContent').querySelectorAll('.btn-alt-switch').forEach(b => b.addEventListener('click', () => { state.overrideTest = b.dataset.tid; runAndRender(); }));
  }

  function renderChartsTab(analysis) {
    const figs = report.collectCharts(analysis);
    $('chartsContainer').innerHTML = figs.length
      ? figs.map(f => `<div class="chart-card" id="ch_${f.key}">
          ${f.svg}
          <div class="chart-meta-box">
            <div><strong>Açıklama:</strong> ${esc(f.desc || f.caption || '')}</div>
            <div><strong>Önerilen Veri Türü:</strong> ${esc(f.recommendedData || 'Tablosal Veri')}</div>
          </div>
          <div class="chart-actions">
            <div style="display:flex;gap:6px;">
              <button type="button" class="k-pill active" data-ch-lang="r" data-target="ch_${f.key}">R Kodu</button>
              <button type="button" class="k-pill" data-ch-lang="py" data-target="ch_${f.key}">Python Kodu</button>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm btn-copy-ch" data-target="ch_${f.key}">Kopyala</button>
              <button type="button" class="btn btn-sm btn-dl-svg" data-target="ch_${f.key}" data-name="${esc(f.key)}">SVG İndir</button>
            </div>
          </div>
          <div class="chart-code-panel" data-r="${esc(f.rCode || '')}" data-py="${esc(f.pyCode || '')}">
            <strong class="ch-code-lbl">R Kodu:</strong>
            <pre>${esc(f.rCode || '')}</pre>
          </div>
        </div>`).join('')
      : '<p style="color:var(--text-soft);">Bu analiz için ek grafik bulunmuyor.</p>';

    $('chartsContainer').querySelectorAll('[data-ch-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = $(btn.dataset.target);
        if (!card) return;
        const lang = btn.dataset.chLang;
        card.querySelectorAll('[data-ch-lang]').forEach(b => b.classList.toggle('active', b === btn));
        const panel = card.querySelector('.chart-code-panel');
        if (panel) {
          panel.querySelector('.ch-code-lbl').textContent = lang === 'py' ? 'Python Kodu:' : 'R Kodu:';
          panel.querySelector('pre').textContent = lang === 'py' ? panel.dataset.py : panel.dataset.r;
        }
      });
    });

    $('chartsContainer').querySelectorAll('.btn-copy-ch').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = $(btn.dataset.target);
        const pre = card && card.querySelector('.chart-code-panel pre');
        if (pre) copyText(pre.textContent, btn, 'Kopyala');
      });
    });

    $('chartsContainer').querySelectorAll('.btn-dl-svg').forEach(btn => btn.addEventListener('click', () => {
      const svgEl = $(btn.dataset.target).querySelector('svg');
      if (svgEl) {
        const resolver = I.d3GalleryRenderers && I.d3GalleryRenderers.resolveSvgVariables;
        const svgStr = resolver ? resolver(svgEl.outerHTML) : svgEl.outerHTML;
        downloadBlob(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), `kamgouz_${btn.dataset.name}.svg`);
      }
    }));
  }

  function openPreview() {
    $('previewTitle').textContent = `${state.datasetName} (ilk 30 / ${state.rows.length} satır)`;
    const showRows = state.rows.slice(0, 30);
    $('previewBody').innerHTML = `<table><thead><tr><th>#</th>${state.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${showRows.map((r, i) => `<tr><td>${i + 1}</td>${state.headers.map(h => `<td>${esc(r[h])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('previewModal').classList.add('open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
