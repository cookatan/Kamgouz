/* ============================================================================
 * Kamgouz — Prismind 50 Hazır Görsel Prompt Galerisi (Örnekler -> Promptlar)
 * ----------------------------------------------------------------------------
 * - Prismind Media'nın 50 /kod yapısını görsel çıktı + prompt kartlarıyla sunar.
 * - Kategori filtreleri, arama, tek tıkla kopyalama, önerilen kombinasyonlar,
 *   modifier listesi ve yeniden kullanılabilir şablon içerir.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.promptsGallery = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let activeCat = 'ALL';
  let searchQuery = '';

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render() {
    const mount = document.getElementById('prompts-gallery-mount');
    const data = globalThis.IAYB && globalThis.IAYB.prismindPromptsData;
    if (!mount || !data) return;

    const q = searchQuery.trim().toLowerCase();
    const list = data.getByCategory(activeCat).filter(item => {
      if (!q) return true;
      return item.code.toLowerCase().includes(q) ||
        item.catLabel.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q);
    });

    const catPills = [
      `<button type="button" class="k-pill ${activeCat === 'ALL' ? 'active' : ''}" data-pm-cat="ALL">Tümü (${data.PROMPTS.length})</button>`,
      ...data.CATEGORIES.map(c =>
        `<button type="button" class="k-pill ${activeCat === c.id ? 'active' : ''}" data-pm-cat="${esc(c.id)}">${esc(c.label)} (${c.count})</button>`
      )
    ].join('');

    const cardsHtml = list.map(item => `
      <article class="pm-card">
        <div class="pm-thumb">${data.renderPromptVisualSVG(item)}</div>
        <div class="pm-cbody">
          <div class="pm-meta">
            <span class="pm-code">${esc(item.code)}</span>
            <span class="pm-tag">${esc(item.catLabel)}</span>
          </div>
          <p class="pm-desc">${esc(item.desc)}</p>
          <pre class="pm-prompt">${esc(item.prompt)}</pre>
          <button type="button" class="pm-copy" data-pm-copy="${esc(item.id)}">Prompt'u Kopyala</button>
        </div>
      </article>
    `).join('');

    const combosHtml = data.COMBINATIONS.map(c => `
      <div class="pm-ref-item">
        <strong>${esc(c.pair)}</strong>
        <p>${esc(c.desc)}</p>
      </div>
    `).join('');

    const modsHtml = data.MODIFIERS.map(m => `
      <div class="pm-ref-item">
        <strong>${esc(m.group)}</strong>
        <div class="pm-mod-pills">${m.items.map(it => `<span>${esc(it)}</span>`).join('')}</div>
      </div>
    `).join('');

    mount.innerHTML = `
      <div class="subworkspace-bar" role="navigation" aria-label="Araçlar alt bölümleri">
        <button type="button" class="subws-btn" data-goto-page="report">Raporlama</button>
        <button type="button" class="subws-btn" data-goto-page="charts">Grafikler (174 D3)</button>
        <button type="button" class="subws-btn active" data-goto-page="prompts">Promptlar (50 /kod)</button>
        <button type="button" class="subws-btn" data-goto-page="analysis">Veri &amp; Test Analizi</button>
      </div>

      <div class="pm-intro">
        <div class="d3-gallery-head">
          <div>
            <div class="k-eyebrow">ARAÇLAR / GÖRSEL PROMPT KÜTÜPHANESİ</div>
            <h2 class="k-h2">50 Hazır Görsel Kod — Örnek Çıktı &amp; Prompt</h2>
            <p class="k-muted">Her kartta prompt sonucunda oluşan görsel stil örneği, <code>/kod</code> etiketi, Türkçe açıklaması ve doğrudan kopyalanabilir prompt metni yer alır.</p>
          </div>
          <div class="d3-search-wrap">
            <input id="pm-search-input" type="search" class="k-input" placeholder="Prompt veya /kod ara (ör. /xray, /ui, /dataviz)..." value="${esc(searchQuery)}" />
          </div>
        </div>

        <div class="pm-how">
          <div class="pm-how-step"><span class="step-num">1</span><div><strong>Kodu Seç</strong><p>İhtiyacına uygun teknik, diyagram, 3D veya arayüz <code>/kod</code> şablonunu bul.</p></div></div>
          <div class="pm-how-step"><span class="step-num">2</span><div><strong>Konuyu Değiştir</strong><p>Şablondaki konuyu kendi projen, verin veya markanla değiştir.</p></div></div>
          <div class="pm-how-step"><span class="step-num">3</span><div><strong>Görsel Modele Ver</strong><p>Prompt'u kopyalayıp ChatGPT veya görsel üretim aracına yapıştır.</p></div></div>
        </div>
      </div>

      <div class="d3-cat-bar">${catPills}</div>
      <div class="d3-count-line">Gösterilen: <strong>${list.length}</strong> / ${data.PROMPTS.length} görsel prompt</div>
      <div class="pm-grid">${cardsHtml || '<p class="k-muted">Aramanızla eşleşen prompt bulunamadı.</p>'}</div>

      <section class="pm-ref">
        <div class="pm-two">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:12px;">Önerilen Kombinasyonlar</h3>
            <div class="pm-ref-list">${combosHtml}</div>
          </div>
          <div class="card">
            <h3 class="card-title" style="margin-bottom:12px;">Faydalı Modifier'lar</h3>
            <div class="pm-ref-list">${modsHtml}</div>
          </div>
        </div>
        <div class="card" style="margin-top:16px;">
          <div class="card-header">
            <h3 class="card-title">Yeniden Kullanılabilir Şablon</h3>
            <button type="button" class="k-btn k-btn-sm k-btn-primary" id="pm-copy-tpl">Şablonu Kopyala</button>
          </div>
          <pre class="k-code-block">${esc(data.REUSABLE_TEMPLATE)}</pre>
        </div>
      </section>
    `;

    mount.querySelectorAll('[data-goto-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (globalThis.IAYB && typeof globalThis.IAYB.navigate === 'function') {
          globalThis.IAYB.navigate(btn.dataset.gotoPage);
        }
      });
    });

    const searchEl = mount.querySelector('#pm-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        searchQuery = e.target.value;
        render();
        const again = mount.querySelector('#pm-search-input');
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      });
    }

    mount.querySelectorAll('[data-pm-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.pmCat;
        render();
      });
    });

    mount.querySelectorAll('[data-pm-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = data.PROMPTS.find(x => x.id === btn.dataset.pmCopy);
        if (!item) return;
        if (navigator.clipboard) navigator.clipboard.writeText(item.prompt);
        btn.classList.add('pm-done');
        btn.textContent = '✓ Kopyalandı';
        setTimeout(() => {
          btn.classList.remove('pm-done');
          btn.textContent = "Prompt'u Kopyala";
        }, 1400);
      });
    });

    const copyTpl = mount.querySelector('#pm-copy-tpl');
    if (copyTpl) {
      copyTpl.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText(data.REUSABLE_TEMPLATE);
        copyTpl.textContent = '✓ Kopyalandı';
        setTimeout(() => { copyTpl.textContent = 'Şablonu Kopyala'; }, 1400);
      });
    }
  }

  function init() {
    render();
  }

  return { init, render };
});
