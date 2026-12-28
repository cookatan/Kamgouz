/* ============================================================================
 * Kamgouz — Genel Komut & Arama Paleti (Ctrl+K / Cmd+K)
 * ----------------------------------------------------------------------------
 * 8 Eğitim Modülü, 31 İstatistik Testi, 174 D3 Grafiği ve 50 Görsel Promptu
 * (toplam 263 öğe) tek modaldan Türkçe katlamalı aramayla bulup açar.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.commandPalette = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let initialized = false;
  let isOpen = false;
  let activeScope = 'all';
  let activeIndex = 0;
  let query = '';
  let cachedItems = null;
  let currentResults = [];
  let lastFocused = null;

  const SCOPES = [
    { id: 'all', label: 'Tümü' },
    { id: 'education', label: 'Eğitim' },
    { id: 'test', label: 'Testler' },
    { id: 'chart', label: 'D3 Grafikler' },
    { id: 'prompt', label: 'Promptlar' },
    { id: 'post', label: 'Topluluk' }
  ];

  const SCOPE_META = {
    education: { badge: 'EĞİTİM', short: 'Eğitim Modülü' },
    test: { badge: 'TEST', short: 'İstatistik Testi' },
    chart: { badge: 'D3 GRAFİK', short: 'D3 Grafik' },
    prompt: { badge: 'PROMPT', short: 'Görsel Prompt' },
    post: { badge: 'TOPLULUK', short: 'Blog Paylaşımı' }
  };

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function foldTR(str) {
    return String(str ?? '')
      .toLocaleLowerCase('tr')
      .replace(/ı/g, 'i')
      .replace(/i̇/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildIndex(I) {
    const ref = I || globalThis.IAYB || {};
    const items = [];

    // 1. Eğitim Modülleri (8)
    const eduMods = (ref.education && Array.isArray(ref.education.MODULES)) ? ref.education.MODULES : [];
    eduMods.forEach(m => {
      const sourcesTxt = Array.isArray(m.sources) ? m.sources.join(' · ') : '';
      items.push({
        type: 'education',
        id: m.id,
        title: m.shortTitle || m.title,
        subtitle: sourcesTxt ? `${sourcesTxt} — ${m.summary || ''}` : (m.summary || ''),
        badge: `MODÜL ${m.order || ''}`.trim(),
        keywords: `${m.title || ''} ${m.shortTitle || ''} ${sourcesTxt} ${m.summary || ''}`,
        foldedTitle: foldTR(m.shortTitle || m.title),
        foldedAll: foldTR(`${m.id} ${m.title || ''} ${m.shortTitle || ''} ${sourcesTxt} ${m.summary || ''} ${(m.goals || []).join(' ')}`)
      });
    });

    // 2. İstatistik Testleri (31)
    const testMap = (ref.decision && ref.decision.TEST_INFO) ? ref.decision.TEST_INFO : {};
    Object.entries(testMap).forEach(([testId, info]) => {
      items.push({
        type: 'test',
        id: testId,
        title: info.title,
        subtitle: `${info.family || 'Test'} · ${info.when || ''}`,
        badge: info.family || 'TEST',
        keywords: `${testId} ${info.rFunc || ''} ${info.when || ''}`,
        foldedTitle: foldTR(info.title),
        foldedAll: foldTR(`${testId} ${info.title} ${info.family || ''} ${info.rFunc || ''} ${info.when || ''}`)
      });
    });

    // 3. Observable D3 Grafikleri (174)
    const charts = (ref.d3GalleryData && Array.isArray(ref.d3GalleryData.CHARTS)) ? ref.d3GalleryData.CHARTS : [];
    charts.forEach(ch => {
      items.push({
        type: 'chart',
        id: ch.id,
        title: ch.titleTR || ch.title,
        subtitle: `${ch.title} · ${ch.category} — ${ch.desc || ''}`,
        badge: ch.category || 'D3',
        keywords: `${ch.title} ${ch.slug || ''} ${ch.recommendedData || ''}`,
        foldedTitle: foldTR(`${ch.titleTR || ''} ${ch.title || ''}`),
        foldedAll: foldTR(`${ch.id} ${ch.titleTR || ''} ${ch.title || ''} ${ch.category || ''} ${ch.kind || ''} ${ch.slug || ''} ${ch.desc || ''} ${ch.recommendedData || ''}`)
      });
    });

    // 4. Görsel Promptlar (50)
    const prompts = (ref.prismindPromptsData && Array.isArray(ref.prismindPromptsData.PROMPTS)) ? ref.prismindPromptsData.PROMPTS : [];
    prompts.forEach(pm => {
      items.push({
        type: 'prompt',
        id: pm.id,
        title: `${pm.code} — ${pm.catLabel}`,
        subtitle: `${pm.desc || ''} (${pm.format || '4:3'})`,
        badge: pm.code,
        keywords: `${pm.code} ${pm.slug || ''} ${pm.prompt || ''}`,
        foldedTitle: foldTR(`${pm.code} ${pm.slug || ''} ${pm.catLabel || ''}`),
        foldedAll: foldTR(`${pm.id} ${pm.code} ${pm.slug || ''} ${pm.catLabel || ''} ${pm.category || ''} ${pm.desc || ''} ${pm.prompt || ''}`)
      });
    });

    // 5. Topluluk / Blog Paylaşımları
    const posts = (ref.storage && typeof ref.storage.listPosts === 'function') ? ref.storage.listPosts() : [];
    posts.forEach(pt => {
      items.push({
        type: 'post',
        id: pt.id,
        title: pt.title,
        subtitle: `${pt.authorDisplay || '@uye'} · ${pt.category || 'Topluluk'} — ${pt.studyTopic || ''}`,
        badge: 'BLOG',
        keywords: `${pt.authorUsername || ''} ${(pt.tags || []).join(' ')} ${pt.datasetInfo || ''}`,
        foldedTitle: foldTR(pt.title),
        foldedAll: foldTR(`${pt.id} ${pt.title} ${pt.studyTopic || ''} ${pt.datasetInfo || ''} ${pt.summary || ''} ${pt.authorDisplay || ''} ${pt.authorUsername || ''} ${pt.category || ''} ${(pt.tags || []).join(' ')}`)
      });
    });

    return items;
  }

  function getIndex() {
    if (!cachedItems || !cachedItems.length) {
      cachedItems = buildIndex();
    }
    return cachedItems;
  }

  function scoreItem(item, fq, tokens) {
    if (!fq) return 1;
    if (item.foldedTitle === fq || item.badge && foldTR(item.badge) === fq) return 120;
    let score = 0;
    if (item.foldedTitle.startsWith(fq)) score += 90;
    else if (item.foldedTitle.includes(fq)) score += 65;
    else if (item.foldedAll.includes(fq)) score += 35;

    let allTokensMatch = true;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      if (item.foldedTitle.includes(tok)) {
        score += 22;
      } else if (item.foldedAll.includes(tok)) {
        score += 10;
      } else {
        allTokensMatch = false;
        break;
      }
    }
    return allTokensMatch ? score : 0;
  }

  function searchItems(q, scope, indexOverride) {
    const idx = indexOverride || getIndex();
    const s = scope || 'all';
    const fq = foldTR(q);
    const tokens = fq ? fq.split(' ').filter(Boolean) : [];

    const filtered = [];
    for (let i = 0; i < idx.length; i++) {
      const it = idx[i];
      if (s !== 'all' && it.type !== s) continue;
      const sc = scoreItem(it, fq, tokens);
      if (sc > 0) filtered.push({ item: it, score: sc, order: i });
    }

    if (fq) {
      filtered.sort((a, b) => (b.score - a.score) || (a.order - b.order));
    }
    return filtered.map(x => x.item);
  }

  function countByScope(idx) {
    const counts = { all: idx.length, education: 0, test: 0, chart: 0, prompt: 0, post: 0 };
    idx.forEach(it => {
      if (counts[it.type] !== undefined) counts[it.type]++;
    });
    return counts;
  }

  function executeItem(item) {
    if (!item) return;
    const I = globalThis.IAYB || {};
    close();
    if (item.type === 'education') {
      if (typeof I.navigate === 'function') I.navigate('education', { moduleId: item.id });
    } else if (item.type === 'test') {
      if (typeof I.openTestInAnalysis === 'function') I.openTestInAnalysis(item.id);
      else if (typeof I.navigate === 'function') I.navigate('analysis');
    } else if (item.type === 'chart') {
      if (typeof I.navigate === 'function') I.navigate('charts');
      if (I.chartsGallery && typeof I.chartsGallery.openChart === 'function') {
        I.chartsGallery.openChart(item.id);
      }
    } else if (item.type === 'prompt') {
      if (typeof I.navigate === 'function') I.navigate('prompts');
      if (I.promptsGallery && typeof I.promptsGallery.openPrompt === 'function') {
        I.promptsGallery.openPrompt(item.id);
      }
    } else if (item.type === 'post') {
      if (typeof I.navigate === 'function') I.navigate('community');
      if (I.communityBlog && typeof I.communityBlog.openPost === 'function') {
        I.communityBlog.openPost(item.id);
      }
    }
  }

  function getEls() {
    return {
      backdrop: document.getElementById('cmdPaletteModal'),
      input: document.getElementById('cmdPaletteInput'),
      scopes: document.getElementById('cmdPaletteScopes'),
      list: document.getElementById('cmdPaletteList'),
      status: document.getElementById('cmdPaletteStatus'),
      closeBtn: document.getElementById('cmdPaletteClose')
    };
  }

  function renderScopes() {
    const { scopes } = getEls();
    if (!scopes) return;
    const counts = countByScope(getIndex());
    scopes.innerHTML = SCOPES.map(sc => `
      <button type="button" class="k-pill cmd-scope-btn ${activeScope === sc.id ? 'active' : ''}" data-cmd-scope="${sc.id}" role="tab" aria-selected="${activeScope === sc.id ? 'true' : 'false'}">
        ${esc(sc.label)} <span class="cmd-scope-cnt">${counts[sc.id]}</span>
      </button>
    `).join('');

    scopes.querySelectorAll('[data-cmd-scope]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeScope = btn.dataset.cmdScope;
        activeIndex = 0;
        renderScopes();
        renderResults();
        const { input } = getEls();
        if (input) input.focus();
      });
    });
  }

  function updateActiveHighlight() {
    const { list } = getEls();
    if (!list) return;
    const rows = list.querySelectorAll('.cmd-item');
    rows.forEach((row, idx) => {
      const sel = idx === activeIndex;
      row.classList.toggle('is-active', sel);
      row.setAttribute('aria-selected', sel ? 'true' : 'false');
      if (sel && typeof row.scrollIntoView === 'function') {
        row.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function renderResults() {
    const { list, status } = getEls();
    if (!list) return;
    const allMatched = searchItems(query, activeScope);
    const maxShown = query.trim() ? 80 : 60;
    currentResults = allMatched.slice(0, maxShown);
    if (activeIndex >= currentResults.length) activeIndex = 0;

    if (status) {
      status.textContent = query.trim()
        ? `${allMatched.length} eşleşme${allMatched.length > maxShown ? ` (ilk ${maxShown} gösteriliyor)` : ''}`
        : `Toplam ${allMatched.length} kayıt${allMatched.length > maxShown ? ` · ilk ${maxShown} listeleniyor` : ''}`;
    }

    if (!currentResults.length) {
      list.innerHTML = `<div class="cmd-empty"><strong>Sonuç bulunamadı.</strong><span>"${esc(query.trim())}" için farklı bir Türkçe veya İngilizce terim deneyin (ör. welch, sankey, /xray, anova).</span></div>`;
      return;
    }

    list.innerHTML = currentResults.map((item, idx) => {
      const meta = SCOPE_META[item.type] || { badge: item.type.toUpperCase(), short: item.type };
      return `
        <button type="button" class="cmd-item ${idx === activeIndex ? 'is-active' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIndex ? 'true' : 'false'}">
          <div class="cmd-item-main">
            <span class="cmd-badge cmd-badge-${esc(item.type)}">${esc(meta.badge)}</span>
            <div class="cmd-item-copy">
              <strong>${esc(item.title)}</strong>
              <span>${esc(item.subtitle)}</span>
            </div>
          </div>
          <span class="cmd-item-meta">${esc(item.badge)}</span>
        </button>
      `;
    }).join('');

    list.querySelectorAll('.cmd-item').forEach(btn => {
      const idx = Number(btn.dataset.cmdIdx);
      btn.addEventListener('mouseenter', () => {
        activeIndex = idx;
        updateActiveHighlight();
      });
      btn.addEventListener('click', () => executeItem(currentResults[idx]));
    });
  }

  function open(initialQuery) {
    const { backdrop, input } = getEls();
    if (!backdrop) return;
    if (!initialized) init();
    lastFocused = document.activeElement;
    isOpen = true;
    activeIndex = 0;
    if (typeof initialQuery === 'string') {
      query = initialQuery;
    }
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    if (input) input.value = query;
    renderScopes();
    renderResults();
    setTimeout(() => {
      if (input) {
        input.focus();
        input.select();
      }
    }, 20);
  }

  function close() {
    const { backdrop } = getEls();
    if (!backdrop || !isOpen) return;
    isOpen = false;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch {}
    }
    lastFocused = null;
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  function init() {
    if (initialized) return;
    initialized = true;
    cachedItems = null;

    const { backdrop, input, closeBtn } = getEls();
    if (backdrop) {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) close();
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', close);
    }
    if (input) {
      input.addEventListener('input', e => {
        query = e.target.value;
        activeIndex = 0;
        renderResults();
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (currentResults.length) {
            activeIndex = (activeIndex + 1) % currentResults.length;
            updateActiveHighlight();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (currentResults.length) {
            activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
            updateActiveHighlight();
          }
        } else if (e.key === 'Enter') {
          if (currentResults[activeIndex]) {
            e.preventDefault();
            executeItem(currentResults[activeIndex]);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      });
    }

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        toggle();
        return;
      }
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        close();
      }
    });
    window.addEventListener('kamgouz:storage-changed', ev => {
      const reason = ev && ev.detail && ev.detail.reason;
      if (reason === 'posts' || reason === 'hydrate' || reason === 'auth' || reason === 'reset') {
        cachedItems = null;
      }
    });
  }

  return {
    init,
    open,
    close,
    toggle,
    buildIndex,
    searchItems,
    foldTR,
    isOpen: () => isOpen
  };
});
