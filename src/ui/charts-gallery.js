/* ============================================================================
 * Kamgouz — Observable @d3/gallery Grafik Galerisi & Detay Görünümü (v4.0)
 * ----------------------------------------------------------------------------
 * - Örnekler -> Grafikler altında yer alır; üstte Grafikler / Promptlar geçişi sunar.
 * - Observable @d3/gallery mimarisiyle 14 kategori bölümü ve 174 grafik kartı.
 * - Kart tıklanınca üstte büyük canlı grafik, aşağı kaydırınca R / Python kodu.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.chartsGallery = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let activeCat = 'ALL';
  let searchQuery = '';
  let activeChartId = null;
  let activeCodeLang = 'r';
  let activeSampleOverride = null;
  let activeColOverrides = { x: '', y: '', g: '' };
  let activeGlobeOverride = null;

  function renderPlotStyleControls(rend) {
    const cur = (rend && typeof rend.getPlotTheme === 'function') ? rend.getPlotTheme() : 'kamgouz';
    return `
      <div class="d3-plot-style-bar" role="group" aria-label="Bilimsel Çıktı Stili">
        <span class="d3-style-lbl">Çıktı Stili:</span>
        <button type="button" class="k-pill ${cur === 'kamgouz' ? 'active' : ''}" data-plot-style="kamgouz">Kamgouz · Editoryal</button>
        <button type="button" class="k-pill ${cur === 'matplotlib' ? 'active' : ''}" data-plot-style="matplotlib">Python · Matplotlib</button>
        <button type="button" class="k-pill ${cur === 'ggplot2' ? 'active' : ''}" data-plot-style="ggplot2">R · ggplot2</button>
      </div>`;
  }

  function bindPlotStyleControls(mount, rend) {
    mount.querySelectorAll('[data-plot-style]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (rend && typeof rend.setPlotTheme === 'function') {
          rend.setPlotTheme(btn.dataset.plotStyle);
          render();
        }
      });
    });
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getRefs() {
    return {
      data: globalThis.IAYB.d3GalleryData,
      adapter: globalThis.IAYB.d3Adapter,
      rend: globalThis.IAYB.d3GalleryRenderers,
      mount: document.getElementById('d3-gallery-mount')
    };
  }

  function renderSubSwitcher() {
    return `
      <div class="subworkspace-bar" role="navigation" aria-label="Araçlar alt bölümleri">
        <button type="button" class="subws-btn" data-goto-page="report">Raporlama</button>
        <button type="button" class="subws-btn active" data-goto-page="charts">Grafikler (174 D3)</button>
        <button type="button" class="subws-btn" data-goto-page="prompts">Promptlar (50 /kod)</button>
        <button type="button" class="subws-btn" data-goto-page="analysis">Veri &amp; Test Analizi</button>
      </div>
    `;
  }

  function bindSubSwitcher(mount) {
    mount.querySelectorAll('[data-goto-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (globalThis.IAYB && typeof globalThis.IAYB.navigate === 'function') {
          globalThis.IAYB.navigate(btn.dataset.gotoPage);
        }
      });
    });
  }

  function storageApi() {
    return globalThis.IAYB && globalThis.IAYB.storage;
  }

  function renderCard(item, rend, adapter) {
    const modeBadge = item.isAnimated
      ? '<span class="d3-mode-badge">ANİMASYON</span>'
      : item.isInteractive
        ? '<span class="d3-mode-badge">ETKİLEŞİM</span>'
        : '';
    const st = storageApi();
    const isFav = Boolean(st && st.isFavorite('chart', item.id));
    const b = adapter ? adapter.resolveBinding(item) : null;
    const dataBadge = b
      ? `<strong>${esc(b.shortTitle)}</strong> · n=${b.n} · ${esc(b.colsSummary)}`
      : `<strong>Veri:</strong> ${esc(item.recommendedData || 'Tablosal')}`;
    return `
      <div class="d3-card" role="button" tabindex="0" data-d3-id="${esc(item.id)}" title="${esc(item.desc)}">
        <div class="d3-card-thumb">${rend.renderThumbnailSVG(item)}</div>
        <div class="d3-card-meta">
          <div class="d3-card-toprow">
            <span class="d3-card-cat">${esc(item.category)}</span>
            <div class="d3-card-top-right">
              ${modeBadge}
              <button type="button" class="fav-star-btn ${isFav ? 'is-fav' : ''}" data-fav-chart="${esc(item.id)}" aria-pressed="${isFav ? 'true' : 'false'}" aria-label="${esc(item.titleTR)} favorilere ${isFav ? 'çıkar' : 'ekle'}" title="${isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}">${isFav ? '★' : '☆'}</button>
            </div>
          </div>
          <span class="d3-card-title">${esc(item.titleTR)}</span>
          <span class="d3-card-sub">${esc(item.title)}</span>
          <div class="d3-card-data">${dataBadge}</div>
        </div>
      </div>`;
  }

  function render() {
    const { data, adapter, rend, mount } = getRefs();
    if (!mount || !data || !rend) return;

    if (activeChartId) {
      const item = data.getById(activeChartId);
      if (item) {
        renderDetail(mount, data, adapter, rend, item);
        return;
      }
      activeChartId = null;
    }
    renderGrid(mount, data, adapter, rend);
  }

  function renderGrid(mount, data, adapter, rend) {
    const q = searchQuery.trim().toLowerCase();
    const st = storageApi();
    const favIds = new Set((st ? st.listFavorites('chart') : []).map(f => f.id));
    const baseList = activeCat === 'FAV'
      ? data.CHARTS.filter(item => favIds.has(item.id))
      : data.getByCategory(activeCat);
    const list = baseList.filter(item => {
      if (!q) return true;
      return item.title.toLowerCase().includes(q) ||
        item.titleTR.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        (item.recommendedData || '').toLowerCase().includes(q);
    });

    const catPills = [
      `<button type="button" class="k-pill ${activeCat === 'ALL' ? 'active' : ''}" data-d3-cat="ALL">Tümü (${data.CHARTS.length})</button>`,
      `<button type="button" class="k-pill fav-filter-pill ${activeCat === 'FAV' ? 'active' : ''}" data-d3-cat="FAV">★ Favorilerim (${favIds.size})</button>`,
      ...data.CATEGORIES.map(cat =>
        `<button type="button" class="k-pill ${activeCat === cat.id ? 'active' : ''}" data-d3-cat="${esc(cat.id)}">${esc(cat.label)} (${cat.count})</button>`
      )
    ].join('');

    let bodyHtml = '';
    if (activeCat === 'ALL' && !q) {
      bodyHtml = data.CATEGORIES.map(cat => {
        const items = data.getByCategory(cat.id);
        return `
          <section class="d3-cat-section" id="d3-cat-${esc(cat.id.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">
            <div class="d3-cat-sec-head">
              <h3>${esc(cat.label)} <span>${esc(cat.id)}</span></h3>
              <span class="badge badge-primary">${items.length} Grafik</span>
            </div>
            <div class="d3-grid">${items.map(it => renderCard(it, rend, adapter)).join('')}</div>
          </section>
        `;
      }).join('');
    } else {
      const emptyMsg = activeCat === 'FAV'
        ? '<p class="k-muted">Henüz favori grafik eklenmedi. Kartların sağ üstündeki ☆ yıldızına tıklayarak kaydedebilirsiniz.</p>'
        : '<p class="k-muted">Aramanızla eşleşen grafik bulunamadı.</p>';
      bodyHtml = `<div class="d3-grid">${list.map(it => renderCard(it, rend, adapter)).join('') || emptyMsg}</div>`;
    }

    mount.innerHTML = `
      ${renderSubSwitcher()}
      <div class="d3-gallery-head">
        <div>
          <div class="k-eyebrow">ARAÇLAR / D3 GRAFİK KATALOĞU</div>
          <h2 class="k-h2">D3 &amp; İstatistiksel Grafik Şeması (${data.CHARTS.length})</h2>
          <p class="k-muted">Observable @d3/gallery düzeninde ${data.CATEGORIES.length} kategoriye ayrılmış ${data.CHARTS.length} grafik. Bir karta tıkladığınızda üstte canlı grafik, aşağı kaydırdığınızda R ve Python kodu açılır.</p>
        </div>
        <div class="d3-search-wrap">
          <input id="d3-search-input" type="search" class="k-input" placeholder="Grafik veya veri türü ara (ör. sankey, treemap, qq)..." value="${esc(searchQuery)}" />
        </div>
      </div>
      <div class="d3-cat-bar">${catPills}</div>
      <div class="d3-count-line" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <span>Gösterilen: <strong>${list.length}</strong> / ${data.CHARTS.length} grafik</span>
        ${renderPlotStyleControls(rend)}
      </div>
      ${bodyHtml}
    `;

    bindSubSwitcher(mount);
    bindPlotStyleControls(mount, rend);

    const searchEl = mount.querySelector('#d3-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        searchQuery = e.target.value;
        renderGrid(mount, data, adapter, rend);
        const again = mount.querySelector('#d3-search-input');
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      });
    }

    mount.querySelectorAll('[data-d3-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.d3Cat;
        render();
        if (globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
          globalThis.IAYB.syncRouteHistory();
        }
      });
    });

    mount.querySelectorAll('[data-fav-chart]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const cid = btn.dataset.favChart;
        const item = data.getById(cid);
        if (!st || !item) return;
        const added = st.toggleFavorite('chart', cid, { title: item.titleTR, subtitle: `${item.title} · ${item.category}` });
        if (typeof globalThis.IAYB.showToast === 'function') {
          globalThis.IAYB.showToast(added ? `"${item.titleTR}" favorilere eklendi` : `"${item.titleTR}" favorilerden çıkarıldı`);
        }
        renderGrid(mount, data, adapter, rend);
      });
    });

    mount.querySelectorAll('[data-d3-id]').forEach(card => {
      const openIt = () => {
        activeChartId = card.dataset.d3Id;
        activeSampleOverride = null;
        activeColOverrides = { x: '', y: '', g: '' };
        activeGlobeOverride = null;
        render();
        if (globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
          globalThis.IAYB.syncRouteHistory();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      card.addEventListener('click', openIt);
      card.addEventListener('keydown', e => {
        if (e.target.closest('.fav-star-btn')) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); }
      });
    });
  }

  function renderDetail(mount, data, adapter, rend, item) {
    const activeDs = (globalThis.IAYB && typeof globalThis.IAYB.getActiveDataset === 'function')
      ? globalThis.IAYB.getActiveDataset()
      : null;
    if (activeSampleOverride === null && activeDs && activeDs.isCustom) {
      activeSampleOverride = '__ACTIVE__';
    }

    const colOv = activeSampleOverride === '__ACTIVE__' ? activeColOverrides : null;
    const b = adapter ? adapter.resolveBinding(item, activeSampleOverride, colOv) : null;
    const compat = adapter ? adapter.getCompatibleDatasets(item) : [];
    const codeObj = (adapter && b)
      ? adapter.generateRealChartCode(item, b)
      : data.getChartCode(item);
    const activeCode = activeCodeLang === 'py' ? codeObj.pyCode : codeObj.rCode;

    const dsOptions = compat.map(ds =>
      `<option value="${esc(ds.key)}" ${b && ds.key === b.sampleKey ? 'selected' : ''}>${ds.recommended ? '★ ' : ''}${esc(ds.title)} (n=${ds.n})${ds.recommended ? ' — Önerilen' : ''}</option>`
    ).join('');

    const colSelectorsHtml = (b && b.sampleKey === '__ACTIVE__' && Array.isArray(b.headers) && b.headers.length) ? `
      <div class="d3-col-map-bar">
        <div class="d3-col-field">
          <label for="d3-col-x">X Ekseni</label>
          <select id="d3-col-x" class="k-input">${b.headers.map(h => `<option value="${esc(h)}" ${h === b.xCol ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select>
        </div>
        <div class="d3-col-field">
          <label for="d3-col-y">Y / Değer</label>
          <select id="d3-col-y" class="k-input">${b.headers.map(h => `<option value="${esc(h)}" ${h === b.yCol ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select>
        </div>
        <div class="d3-col-field">
          <label for="d3-col-g">Grup / Kategori</label>
          <select id="d3-col-g" class="k-input">${b.headers.map(h => `<option value="${esc(h)}" ${h === b.gCol ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select>
        </div>
      </div>` : '';

    const isWorldLike = b && (b.geoScope === 'world' || item.kind === 'geo-projection');
    const isGlobeNow = activeGlobeOverride !== null
      ? activeGlobeOverride
      : (item.id.includes('world-tour') || item.id.includes('versor') || item.id.includes('orthographic') || item.id.includes('clipped') || item.id.includes('graticule') || item.id.includes('smooth-zooming'));
    const viewState = activeGlobeOverride !== null ? { globe: activeGlobeOverride } : null;

    const previewTable = (b && b.previewRows && b.previewRows.length) ? `
      <div class="d3-sample-preview">
        <div class="d3-preview-head">
          <span>${b.sampleKey === '__ACTIVE__' ? 'AKTİF YÜKLENEN VERİ ÖNİZLEMESİ' : 'KULLANILAN ÖRNEK VERİ ÖNİZLEMESİ'} (İLK ${b.previewRows.length} / ${b.n} SATIR)</span>
          <span>${esc(b.colsSummary)}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr>${b.previewHeaders.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${b.previewRows.map(r => `<tr>${b.previewHeaders.map(h => `<td>${esc(r[h])}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>` : '';

    const st = storageApi();
    const isFav = Boolean(st && st.isFavorite('chart', item.id));

    mount.innerHTML = `
      ${renderSubSwitcher()}
      <div class="d3-detail-wrap">
        <div class="d3-detail-top">
          <button type="button" class="k-btn k-btn-ghost" id="d3-back-btn">← Galeriye Dön</button>
          <div class="d3-detail-actions">
            <button type="button" class="k-btn k-btn-ghost fav-detail-btn ${isFav ? 'is-fav' : ''}" id="d3-fav-detail-btn" aria-pressed="${isFav ? 'true' : 'false'}">${isFav ? '★ Favoride' : '☆ Favori'}</button>
            <a href="#d3-code-section" class="k-btn k-btn-ghost" id="d3-scroll-code">↓ Koda İn</a>
            <button type="button" class="k-btn k-btn-ghost" id="d3-save-media-btn">Görsellerime Kaydet</button>
            <button type="button" class="k-btn k-btn-ghost" id="d3-share-blog-btn">Toplulukta Paylaş</button>
            <button type="button" class="k-btn k-btn-teal" id="d3-add-to-report-btn">Rapora Görsel Olarak Ekle</button>
            <button type="button" class="k-btn k-btn-primary" id="d3-dl-svg-btn">SVG İndir</button>
          </div>
        </div>

        <div class="d3-detail-header">
          <span class="d3-badge">${esc(item.category)} · ${esc(item.slug)}</span>
          <h2 class="k-h2">${esc(item.titleTR)} <span class="d3-en-title">/ ${esc(item.title)}</span></h2>
        </div>

        <div class="d3-info-grid">
          <div class="d3-info-card">
            <span class="d3-info-label">GRAFİK AÇIKLAMASI</span>
            <p>${esc(item.desc)}</p>
          </div>
          <div class="d3-info-card">
            <span class="d3-info-label">ÖNERİLEN VERİ TÜRÜ</span>
            <p><strong>${esc(item.recommendedData || 'Tablosal / Sayısal Veri')}</strong></p>
          </div>
        </div>

        ${b ? `
        <div class="d3-dataset-bar">
          <div class="d3-dataset-bar-left">
            <label for="d3-dataset-select">Örnek Veri Seti</label>
            <select id="d3-dataset-select" class="k-input">${dsOptions}</select>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${renderPlotStyleControls(rend)}
            ${isWorldLike ? `<button type="button" class="k-pill ${isGlobeNow ? 'active' : ''}" id="d3-globe-toggle-btn">3B Küre Modu</button>` : ''}
            <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="d3-open-analysis-btn">Analiz Aracında Aç →</button>
          </div>
        </div>
        ${colSelectorsHtml}` : ''}

        <div class="d3-stage" id="d3-detail-svg-box">
          ${rend.renderFullChartSVG(item, activeSampleOverride, colOv, viewState)}
        </div>

        ${previewTable}

        <section id="d3-code-section" class="d3-code-section">
          <div class="d3-code-bar">
            <div>
              <div class="k-eyebrow">UYGULAMA KODU</div>
              <h3 class="k-h3">${esc(item.titleTR)} — R &amp; Python Kodu (${esc(b ? b.shortTitle : '')})</h3>
            </div>
            <div class="d3-lang-switch" role="tablist">
              <button type="button" class="k-pill ${activeCodeLang === 'r' ? 'active' : ''}" data-d3-lang="r">R Kodu</button>
              <button type="button" class="k-pill ${activeCodeLang === 'py' ? 'active' : ''}" data-d3-lang="py">Python Kodu</button>
              <button type="button" class="k-btn k-btn-ghost" id="d3-copy-code-btn">Kodu Kopyala</button>
            </div>
          </div>
          <pre class="k-code-block"><code id="d3-code-content">${esc(activeCode)}</code></pre>
        </section>
      </div>
    `;

    bindSubSwitcher(mount);

    const dsSelect = mount.querySelector('#d3-dataset-select');
    bindPlotStyleControls(mount, rend);
    const globeToggleBtn = mount.querySelector('#d3-globe-toggle-btn');
    if (globeToggleBtn) {
      globeToggleBtn.addEventListener('click', () => {
        activeGlobeOverride = !isGlobeNow;
        renderDetail(mount, data, adapter, rend, item);
      });
    }
    if (dsSelect) {
      dsSelect.addEventListener('change', e => {
        activeSampleOverride = e.target.value;
        activeColOverrides = { x: '', y: '', g: '' };
        renderDetail(mount, data, adapter, rend, item);
      });
    }

    ['x', 'y', 'g'].forEach(axis => {
      const sel = mount.querySelector(`#d3-col-${axis}`);
      if (sel) {
        sel.addEventListener('change', e => {
          activeColOverrides[axis] = e.target.value;
          renderDetail(mount, data, adapter, rend, item);
        });
      }
    });

    const favDetailBtn = mount.querySelector('#d3-fav-detail-btn');
    if (favDetailBtn) {
      favDetailBtn.addEventListener('click', () => {
        if (!st) return;
        const added = st.toggleFavorite('chart', item.id, { title: item.titleTR, subtitle: `${item.title} · ${item.category}` });
        if (typeof globalThis.IAYB.showToast === 'function') {
          globalThis.IAYB.showToast(added ? `"${item.titleTR}" favorilere eklendi` : `"${item.titleTR}" favorilerden çıkarıldı`);
        }
        renderDetail(mount, data, adapter, rend, item);
      });
    }

    const addReportBtn = mount.querySelector('#d3-add-to-report-btn');
    if (addReportBtn) {
      addReportBtn.addEventListener('click', () => {
        const svg = mount.querySelector('#d3-detail-svg-box svg');
        if (!svg) return;
        const resolvedSvg = typeof rend.resolveSvgVariables === 'function'
          ? rend.resolveSvgVariables(svg.outerHTML, true)
          : svg.outerHTML;
        const dsLabel = b ? `${b.shortTitle} (n=${b.n})` : 'D3';
        if (globalThis.IAYB && typeof globalThis.IAYB.addD3ChartToReport === 'function') {
          globalThis.IAYB.addD3ChartToReport({
            chartId: item.id,
            title: `${item.titleTR} — ${dsLabel}`,
            caption: `${item.titleTR} (${item.title}) · ${dsLabel}`,
            svg: resolvedSvg,
            rCode: codeObj.rCode || '',
            pyCode: codeObj.pyCode || '',
            target: 'eda'
          });
          addReportBtn.textContent = 'Rapora Eklendi';
          setTimeout(() => { addReportBtn.textContent = 'Rapora Görsel Olarak Ekle'; }, 1600);
        }
      });
    }

    const saveMediaBtn = mount.querySelector('#d3-save-media-btn');
    if (saveMediaBtn) {
      saveMediaBtn.addEventListener('click', () => {
        const svg = mount.querySelector('#d3-detail-svg-box svg');
        if (!svg || !st || typeof st.saveMedia !== 'function') return;
        const resolvedSvg = typeof rend.resolveSvgVariables === 'function'
          ? rend.resolveSvgVariables(svg.outerHTML, true)
          : svg.outerHTML;
        let dataUrl = '';
        try {
          const b64 = btoa(unescape(encodeURIComponent(resolvedSvg)));
          dataUrl = `data:image/svg+xml;base64,${b64}`;
        } catch {
          dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(resolvedSvg)}`;
        }
        const dsLabel = b ? `${b.shortTitle} (n=${b.n})` : 'D3';
        st.saveMedia({
          title: `${item.titleTR} — ${dsLabel}`,
          code: item.id,
          format: 'D3 SVG',
          dataUrl
        });
        saveMediaBtn.textContent = 'Kaydedildi';
        setTimeout(() => { saveMediaBtn.textContent = 'Görsellerime Kaydet'; }, 1600);
        if (globalThis.IAYB && typeof globalThis.IAYB.showToast === 'function') {
          globalThis.IAYB.showToast(`"${item.titleTR}" Hesabım → Görsellerim arşivine kaydedildi`);
        }
      });
    }

    const shareBlogBtn = mount.querySelector('#d3-share-blog-btn');
    if (shareBlogBtn) {
      shareBlogBtn.addEventListener('click', () => {
        const svg = mount.querySelector('#d3-detail-svg-box svg');
        if (!svg) return;
        const resolvedSvg = typeof rend.resolveSvgVariables === 'function'
          ? rend.resolveSvgVariables(svg.outerHTML, true)
          : svg.outerHTML;
        const dsLabel = b ? `${b.shortTitle} (n=${b.n})` : 'Örnek Veri';
        const I = globalThis.IAYB || {};
        if (typeof I.navigate === 'function') I.navigate('community');
        if (I.communityBlog && typeof I.communityBlog.openComposer === 'function') {
          I.communityBlog.openComposer({
            draft: {
              postType: 'chart',
              category: 'D3 & Veri Görselleştirme',
              title: `${item.titleTR} — ${b ? b.shortTitle : 'Veri Görselleştirmesi'}`,
              studyTopic: `${item.desc} (${dsLabel} verisi ile üretilmiştir.)`,
              datasetInfo: dsLabel,
              summary: `${item.titleTR} (${item.title}) grafiği ${dsLabel} üzerinde oluşturuldu. Kullanılan veri türü: ${item.recommendedData || 'Tablosal / Sayısal Veri'}.`,
              chartSvg: resolvedSvg,
              rCode: codeObj.rCode || '',
              pyCode: codeObj.pyCode || '',
              tags: [item.slug, 'd3', 'gorsellestirme'].filter(Boolean)
            }
          });
        }
      });
    }

    const openAnalysisBtn = mount.querySelector('#d3-open-analysis-btn');
    if (openAnalysisBtn && b) {
      openAnalysisBtn.addEventListener('click', () => {
        if (b.sampleKey === '__ACTIVE__') {
          if (globalThis.IAYB && typeof globalThis.IAYB.navigate === 'function') {
            globalThis.IAYB.navigate('analysis');
          }
        } else if (globalThis.IAYB && typeof globalThis.IAYB.openSampleInAnalysis === 'function') {
          globalThis.IAYB.openSampleInAnalysis(b.sampleKey);
        }
      });
    }

    const stageBox = mount.querySelector('#d3-detail-svg-box');
    if (stageBox && typeof rend.attachStageBehavior === 'function') {
      rend.attachStageBehavior(stageBox, item, activeSampleOverride, colOv, viewState);
    }

    const scrollCodeBtn = mount.querySelector('#d3-scroll-code');
    if (scrollCodeBtn) {
      scrollCodeBtn.addEventListener('click', e => {
        e.preventDefault();
        const sec = mount.querySelector('#d3-code-section');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    mount.querySelector('#d3-back-btn').addEventListener('click', () => {
      activeChartId = null;
      activeSampleOverride = null;
      activeColOverrides = { x: '', y: '', g: '' };
      activeGlobeOverride = null;
      render();
      if (globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
        globalThis.IAYB.syncRouteHistory();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    mount.querySelectorAll('[data-d3-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCodeLang = btn.dataset.d3Lang;
        renderDetail(mount, data, adapter, rend, item);
      });
    });

    mount.querySelector('#d3-copy-code-btn').addEventListener('click', () => {
      const code = activeCodeLang === 'py' ? codeObj.pyCode : codeObj.rCode;
      if (navigator.clipboard) navigator.clipboard.writeText(code);
      const btn = mount.querySelector('#d3-copy-code-btn');
      btn.textContent = 'Kopyalandı';
      setTimeout(() => { btn.textContent = 'Kodu Kopyala'; }, 1400);
    });

    mount.querySelector('#d3-dl-svg-btn').addEventListener('click', () => {
      const svg = mount.querySelector('#d3-detail-svg-box svg');
      if (!svg) return;
      const raw = typeof rend.resolveSvgVariables === 'function' ? rend.resolveSvgVariables(svg.outerHTML) : svg.outerHTML;
      const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.id}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function openChart(id, opts) {
    activeChartId = id || null;
    activeSampleOverride = null;
    activeColOverrides = { x: '', y: '', g: '' };
    activeGlobeOverride = null;
    render();
    if ((!opts || !opts.silentHistory) && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
      globalThis.IAYB.syncRouteHistory();
    }
  }

  function getRouteState() {
    return {
      chart: activeChartId || null,
      cat: activeCat !== 'ALL' ? activeCat : null
    };
  }

  function applyRouteState(rs) {
    const nextCat = (rs && rs.cat) ? rs.cat : 'ALL';
    const nextChart = (rs && rs.chart) ? rs.chart : null;
    if (nextChart !== activeChartId) {
      activeSampleOverride = null;
      activeColOverrides = { x: '', y: '', g: '' };
      activeGlobeOverride = null;
    }
    activeCat = nextCat;
    activeChartId = nextChart;
    render();
  }

  function init() {
    render();
  }

  return {
    init,
    render,
    openChart,
    getRouteState,
    applyRouteState
  };
});
