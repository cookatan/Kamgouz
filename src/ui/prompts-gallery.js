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
  let lightboxId = null;
  let pendingLightboxId = null;

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function render() {
    const mount = document.getElementById('prompts-gallery-mount');
    const data = globalThis.IAYB && globalThis.IAYB.prismindPromptsData;
    if (!mount || !data) return;

    const st = globalThis.IAYB && globalThis.IAYB.storage;
    const favIds = new Set((st ? st.listFavorites('prompt') : []).map(f => f.id));
    const q = searchQuery.trim().toLowerCase();
    const basePool = activeCat === 'FAV'
      ? data.PROMPTS.filter(item => favIds.has(item.id))
      : data.getByCategory(activeCat);
    const list = basePool.filter(item => {
      if (!q) return true;
      return item.code.toLowerCase().includes(q) ||
        item.catLabel.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q);
    });

    const catPills = [
      `<button type="button" class="k-pill ${activeCat === 'ALL' ? 'active' : ''}" data-pm-cat="ALL">Tümü (${data.PROMPTS.length})</button>`,
      `<button type="button" class="k-pill fav-filter-pill ${activeCat === 'FAV' ? 'active' : ''}" data-pm-cat="FAV">★ Favorilerim (${favIds.size})</button>`,
      ...data.CATEGORIES.map(c =>
        `<button type="button" class="k-pill ${activeCat === c.id ? 'active' : ''}" data-pm-cat="${esc(c.id)}">${esc(c.label)} (${c.count})</button>`
      )
    ].join('');

    const cardsHtml = list.map(item => {
      const isFav = favIds.has(item.id);
      return `
      <article class="pm-card">
        <div class="pm-thumb" data-pm-zoom="${esc(item.id)}" role="button" tabindex="0" aria-label="${esc(item.code)} görselini büyüt">
          <img src="${esc(item.image)}?v=9.1" alt="${esc(item.code)} — ${esc(item.desc)}" class="pm-img" width="640" height="480" loading="lazy" decoding="async" />
          <span class="pm-thumb-code">${esc(item.code)}</span>
          <span class="pm-thumb-fmt">${esc(item.format)}</span>
        </div>
        <div class="pm-cbody">
          <div class="pm-meta">
            <span class="pm-code">${esc(item.code)}</span>
            <span class="pm-tag">${esc(item.catLabel)}</span>
            <button type="button" class="fav-star-btn ${isFav ? 'is-fav' : ''}" data-fav-prompt="${esc(item.id)}" aria-pressed="${isFav ? 'true' : 'false'}" aria-label="${esc(item.code)} favorilere ${isFav ? 'çıkar' : 'ekle'}" title="${isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}" style="margin-left:auto;">${isFav ? '★' : '☆'}</button>
          </div>
          <p class="pm-desc">${esc(item.desc)}</p>
          <pre class="pm-prompt">${esc(item.prompt)}</pre>
          <button type="button" class="pm-copy" data-pm-copy="${esc(item.id)}">Prompt'u Kopyala</button>
        </div>
      </article>
    `;
    }).join('');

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

    const emptyMsg = activeCat === 'FAV'
      ? '<p class="k-muted">Henüz favori prompt eklenmedi. Kartların sağ üstündeki ☆ yıldızına tıklayarak kaydedebilirsiniz.</p>'
      : '<p class="k-muted">Aramanızla eşleşen prompt bulunamadı.</p>';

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
      <div class="pm-grid">${cardsHtml || emptyMsg}</div>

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

      <div class="pm-lightbox-backdrop" id="pm-lightbox" aria-hidden="true">
        <div class="pm-lightbox" role="dialog" aria-modal="true" aria-label="Prompt Görsel Önizleme">
          <div class="pm-lightbox-head">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="pm-code" id="pm-lb-code"></span>
              <span class="pm-tag" id="pm-lb-cat"></span>
              <button type="button" class="fav-star-btn" id="pm-lb-fav" aria-label="Favorilere ekle">☆</button>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="pm-lb-prev">← Önceki</button>
              <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="pm-lb-next">Sonraki →</button>
              <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="pm-lb-close">Kapat ✕</button>
            </div>
          </div>
          <img id="pm-lb-img" class="pm-lightbox-img" src="" alt="" />
          <p class="pm-desc" id="pm-lb-desc"></p>
          <pre class="pm-prompt" id="pm-lb-prompt"></pre>
          <button type="button" class="pm-copy" id="pm-lb-copy">Prompt'u Kopyala</button>
        </div>
      </div>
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
        if (globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
          globalThis.IAYB.syncRouteHistory();
        }
      });
    });

    mount.querySelectorAll('[data-fav-prompt]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const pid = btn.dataset.favPrompt;
        const item = data.PROMPTS.find(x => x.id === pid);
        if (!st || !item) return;
        const added = st.toggleFavorite('prompt', pid, { title: `${item.code} — ${item.catLabel}`, subtitle: item.desc });
        if (typeof globalThis.IAYB.showToast === 'function') {
          globalThis.IAYB.showToast(added ? `${item.code} favorilere eklendi` : `${item.code} favorilerden çıkarıldı`);
        }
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

    const lb = mount.querySelector('#pm-lightbox');
    function syncLbFav(item) {
      const fBtn = lb && lb.querySelector('#pm-lb-fav');
      if (!fBtn || !item) return;
      const isF = Boolean(st && st.isFavorite('prompt', item.id));
      fBtn.classList.toggle('is-fav', isF);
      fBtn.textContent = isF ? '★' : '☆';
      fBtn.setAttribute('aria-pressed', isF ? 'true' : 'false');
    }
    function openLightbox(id, opts) {
      const idx = list.findIndex(x => x.id === id);
      const item = idx >= 0 ? list[idx] : data.PROMPTS.find(x => x.id === id);
      if (!item || !lb) return;
      lightboxId = item.id;
      lb.querySelector('#pm-lb-code').textContent = `${item.code} (${item.format})`;
      lb.querySelector('#pm-lb-cat').textContent = item.catLabel;
      const img = lb.querySelector('#pm-lb-img');
      img.src = `${item.image}?v=9.1`;
      img.alt = `${item.code} — ${item.desc}`;
      lb.querySelector('#pm-lb-desc').textContent = item.desc;
      lb.querySelector('#pm-lb-prompt').textContent = item.prompt;
      syncLbFav(item);
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      if ((!opts || !opts.silentHistory) && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
        globalThis.IAYB.syncRouteHistory({ replace: Boolean(opts && opts.replaceHistory) });
      }
    }
    function closeLightbox(opts) {
      if (!lb) return;
      lightboxId = null;
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      if ((!opts || !opts.silentHistory) && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
        globalThis.IAYB.syncRouteHistory();
      }
    }
    function stepLightbox(dir) {
      const pool = list.length ? list : data.PROMPTS;
      const idx = pool.findIndex(x => x.id === lightboxId);
      if (idx < 0) return;
      const next = pool[(idx + dir + pool.length) % pool.length];
      openLightbox(next.id, { replaceHistory: true });
    }

    mount.querySelectorAll('[data-pm-zoom]').forEach(el => {
      el.addEventListener('click', () => openLightbox(el.dataset.pmZoom));
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(el.dataset.pmZoom); }
      });
    });
    if (lb) {
      lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
      lb.querySelector('#pm-lb-close').addEventListener('click', closeLightbox);
      lb.querySelector('#pm-lb-prev').addEventListener('click', () => stepLightbox(-1));
      lb.querySelector('#pm-lb-next').addEventListener('click', () => stepLightbox(1));
      const lbFavBtn = lb.querySelector('#pm-lb-fav');
      if (lbFavBtn) {
        lbFavBtn.addEventListener('click', () => {
          const item = data.PROMPTS.find(x => x.id === lightboxId);
          if (!st || !item) return;
          const added = st.toggleFavorite('prompt', item.id, { title: `${item.code} — ${item.catLabel}`, subtitle: item.desc });
          syncLbFav(item);
          if (typeof globalThis.IAYB.showToast === 'function') {
            globalThis.IAYB.showToast(added ? `${item.code} favorilere eklendi` : `${item.code} favorilerden çıkarıldı`);
          }
          // Kart ve sayaç durumunu lightbox kapatmadan güncelle
          const cardStar = mount.querySelector(`[data-fav-prompt="${item.id}"]`);
          if (cardStar) {
            cardStar.classList.toggle('is-fav', added);
            cardStar.textContent = added ? '★' : '☆';
            cardStar.setAttribute('aria-pressed', added ? 'true' : 'false');
          }
          const favPill = mount.querySelector('[data-pm-cat="FAV"]');
          if (favPill) favPill.textContent = `★ Favorilerim (${st.listFavorites('prompt').length})`;
        });
      }
      lb.querySelector('#pm-lb-copy').addEventListener('click', () => {
        const item = data.PROMPTS.find(x => x.id === lightboxId);
        if (!item) return;
        if (navigator.clipboard) navigator.clipboard.writeText(item.prompt);
        const btn = lb.querySelector('#pm-lb-copy');
        btn.classList.add('pm-done');
        btn.textContent = '✓ Kopyalandı';
        setTimeout(() => { btn.classList.remove('pm-done'); btn.textContent = "Prompt'u Kopyala"; }, 1400);
      });
    }

    if (pendingLightboxId) {
      const targetId = pendingLightboxId;
      pendingLightboxId = null;
      openLightbox(targetId, { silentHistory: true });
    }
  }

  function openPrompt(id, opts) {
    activeCat = 'ALL';
    searchQuery = '';
    pendingLightboxId = id;
    render();
    if ((!opts || !opts.silentHistory) && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
      globalThis.IAYB.syncRouteHistory();
    }
  }

  function getRouteState() {
    return {
      prompt: lightboxId || null,
      cat: activeCat !== 'ALL' ? activeCat : null
    };
  }

  function applyRouteState(rs) {
    activeCat = (rs && rs.cat) ? rs.cat : 'ALL';
    lightboxId = null;
    pendingLightboxId = (rs && rs.prompt) ? rs.prompt : null;
    render();
  }

  function init() {
    render();
  }

  return { init, render, openPrompt, getRouteState, applyRouteState };
});
