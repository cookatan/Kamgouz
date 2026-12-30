/* ============================================================================
 * Kamgouz — Topluluk / Blog Paylaşım Bölümü (v7.1)
 * ----------------------------------------------------------------------------
 * - Kullanıcılar kendi verileriyle ürettikleri grafikleri (SVG / görsel),
 *   R ve Python kodlarını, çalışmanın ne üzerine yapıldığını ve bulgularını
 *   paylaşabilir.
 * - Gizlilik: gerçek ad gizleme tercihi ve telefonsuz herkese açık kartlar.
 * - Filtreleme, Türkçe arama, beğeni, yorum, favorileme (★), SVG XSS
 *   temizliği ve `.kamgouz-post.json` dışa / içe aktarma.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.communityBlog = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let activeView = 'list'; // 'list' | 'detail' | 'composer'
  let activePostId = null;
  let activeTypeFilter = 'ALL';
  let activeCatFilter = 'ALL';
  let activeSort = 'newest';
  let searchQuery = '';
  let activeCodeLang = 'r';
  let composerDraft = null;
  let editingPostId = null;

  const TYPE_LABELS = {
    ALL: 'Tümü',
    report: 'Rapor & Bulgular',
    chart: 'Grafik & Kod',
    case: 'Birleşik Vaka',
    mine: 'Paylaşımlarım',
    fav: '★ Favorilerim'
  };

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDateTR(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      const p = n => String(n).padStart(2, '0');
      return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
    } catch {
      return String(iso);
    }
  }

  function getRefs() {
    return {
      I: globalThis.IAYB || {},
      storage: globalThis.IAYB && globalThis.IAYB.storage,
      mount: document.getElementById('community-blog-mount')
    };
  }

  function notify(msg) {
    const { I } = getRefs();
    if (typeof I.showToast === 'function') I.showToast(msg);
  }

  function downloadFile(content, filename, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function typeBadge(t) {
    if (t === 'chart') return 'GRAFİK & KOD';
    if (t === 'case') return 'BİRLEŞİK VAKA';
    return 'RAPOR & BULGULAR';
  }

  function renderVisualPreview(post, storage) {
    if (post.chartImageDataUrl && String(post.chartImageDataUrl).startsWith('data:image/')) {
      return `<img src="${esc(post.chartImageDataUrl)}" alt="${esc(post.title)}" class="blog-visual-img" width="640" height="360" loading="lazy" decoding="async" />`;
    }
    if (post.chartSvg) {
      const clean = storage ? storage.sanitizeSvg(post.chartSvg) : '';
      if (clean) return `<div class="blog-visual-svg">${clean}</div>`;
    }
    return `<div class="blog-visual-empty">Görsel eklenmedi — ${esc(post.category || 'Veri Analizi')}</div>`;
  }

  function requireAuthThen(action) {
    const { I, storage } = getRefs();
    if (storage && storage.getCurrentUser()) {
      action();
      return;
    }
    if (I.accountPanel && typeof I.accountPanel.openAuth === 'function') {
      notify('Bu işlem için giriş yapın veya ücretsiz üye olun');
      I.accountPanel.openAuth('signin', action);
    }
  }

  function compressImage(file, maxDim) {
    maxDim = maxDim || 960;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Dosya okunamadı.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Desteklenmeyen görsel dosyası.'));
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.8));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderList(mount, storage, I) {
    const user = storage.getCurrentUser();
    const cats = storage.BLOG_CATEGORIES || [];
    const posts = storage.listPosts({
      postType: activeTypeFilter,
      category: activeCatFilter,
      query: searchQuery,
      sort: activeSort
    });

    const cardsHtml = posts.length
      ? `<div class="blog-grid">${posts.map(p => {
          const isFav = storage.isFavorite('post', p.id);
          const likedCount = (p.likedBy || []).length;
          const commentCount = (p.comments || []).length;
          const hasR = Boolean(p.rCode && p.rCode.trim());
          const hasPy = Boolean(p.pyCode && p.pyCode.trim());
          return `
            <article class="blog-card" data-blog-open="${esc(p.id)}">
              <div class="blog-card-top">
                <span class="badge badge-primary">${esc(typeBadge(p.postType))}</span>
                <button type="button" class="fav-star-btn ${isFav ? 'is-fav' : ''}" data-blog-fav="${esc(p.id)}" aria-label="Favorilere ekle veya çıkar" title="${isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}">${isFav ? '★' : '☆'}</button>
              </div>
              <div class="blog-card-media">${renderVisualPreview(p, storage)}</div>
              <div class="blog-card-body">
                <div class="blog-card-cat">${esc(p.category)}</div>
                <h3>${esc(p.title)}</h3>
                <p>${esc(p.studyTopic)}</p>
                ${(p.tags || []).length ? `<div class="blog-tags">${p.tags.slice(0, 4).map(t => `<span class="blog-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
              </div>
              <div class="blog-card-foot">
                <div class="blog-author-meta">
                  <strong>${esc(p.authorDisplay)}</strong>
                  <span>${fmtDateTR(p.createdAt)}</span>
                </div>
                <div class="blog-meta-right">
                  ${hasR ? '<span class="blog-lang-chip">R</span>' : ''}
                  ${hasPy ? '<span class="blog-lang-chip">Py</span>' : ''}
                  <span class="blog-stat">${likedCount} beğeni · ${commentCount} yorum</span>
                </div>
              </div>
            </article>`;
        }).join('')}</div>`
      : `<div class="acc-empty" style="margin-top:16px;">Bu filtreye uygun paylaşım bulunamadı. Farklı bir arama deneyin veya yeni bir analiz paylaşın.</div>`;

    mount.innerHTML = `
      <div class="blog-hero">
        <div>
          <div class="k-eyebrow">TOPLULUK &amp; ARAŞTIRMA GÜNLÜĞÜ</div>
          <h2 class="k-h2" style="margin:6px 0 8px;">Veri Analizi, Grafik ve Rapor Paylaşımları</h2>
          <p class="k-muted" style="margin:0;max-width:660px;">Kendi verinizle oluşturduğunuz grafik çıktılarını, R ve Python kodlarını, çalışmanızın ne üzerine yapıldığını ve bulgularınızı paylaşın. Telefon numaranız hiçbir zaman görüntülenmez; dilerseniz yalnızca kullanıcı adınız görünür.</p>
        </div>
        <div class="blog-hero-actions">
          ${user
            ? `<span class="badge badge-info">Yayın Kimliği: ${esc(user.publicAuthorLabel)}</span>`
            : `<button type="button" class="k-btn k-btn-ghost" id="btnBlogSignIn">Giriş Yap / Üye Ol</button>`}
          <button type="button" class="k-btn k-btn-primary" id="btnNewBlogPost">+ Yeni Paylaşım Oluştur</button>
          <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnImportBlogPkg">Paket Yükle (.json)</button>
          <input type="file" id="blogImportInput" accept=".json,.kamgouz-post.json,application/json" hidden />
        </div>
      </div>

      <div class="blog-notice">
        <span><strong>Sunucusuz Yerel &amp; Paket Paylaşımı:</strong> Paylaşımlar tarayıcınızda saklanır ve <code>.kamgouz-post.json</code> olarak dışa/içe aktarılabilir. Çoklu cihaz eşitlemesi için <strong>Hesabım → Bulut Eşitleme</strong> bölümünden kendi Supabase projenizi bağlayabilirsiniz.</span>
      </div>

      <div class="blog-toolbar">
        <div class="blog-type-pills" role="tablist">
          ${Object.entries(TYPE_LABELS).map(([k, lbl]) =>
            `<button type="button" class="k-pill ${k === 'fav' ? 'fav-filter-pill' : ''} ${activeTypeFilter === k ? 'active' : ''}" data-blog-type="${k}">${esc(lbl)}</button>`
          ).join('')}
        </div>
        <div class="blog-controls">
          <input type="search" id="blogSearchInput" class="blog-search" value="${esc(searchQuery)}" placeholder="Başlık, konu, @kullanici_adi, etiket veya kod ara..." />
          <select id="blogCatSelect" aria-label="Kategori filtresi">
            <option value="ALL" ${activeCatFilter === 'ALL' ? 'selected' : ''}>Tüm Alanlar</option>
            ${cats.map(c => `<option value="${esc(c)}" ${activeCatFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
          <select id="blogSortSelect" aria-label="Sıralama">
            <option value="newest" ${activeSort === 'newest' ? 'selected' : ''}>En Yeni</option>
            <option value="popular" ${activeSort === 'popular' ? 'selected' : ''}>En Çok Beğenilen</option>
          </select>
        </div>
      </div>

      ${cardsHtml}
    `;

    const signInBtn = mount.querySelector('#btnBlogSignIn');
    if (signInBtn) signInBtn.addEventListener('click', () => {
      if (I.accountPanel) I.accountPanel.openAuth('signin');
    });
    mount.querySelector('#btnNewBlogPost').addEventListener('click', () => {
      requireAuthThen(() => openComposer(null));
    });
    const impBtn = mount.querySelector('#btnImportBlogPkg');
    const impIn = mount.querySelector('#blogImportInput');
    impBtn.addEventListener('click', () => impIn.click());
    impIn.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const res = storage.importPostJSON(await f.text());
        notify(`${res.added} paylaşım topluluğa aktarıldı`);
        render();
      } catch (err) {
        notify('Paket yüklenemedi: ' + err.message);
      } finally {
        impIn.value = '';
      }
    });

    mount.querySelectorAll('[data-blog-type]').forEach(btn => btn.addEventListener('click', () => {
      activeTypeFilter = btn.dataset.blogType;
      render();
    }));
    const sIn = mount.querySelector('#blogSearchInput');
    if (sIn) sIn.addEventListener('input', e => {
      searchQuery = e.target.value;
      const pos = sIn.selectionStart;
      renderList(mount, storage, I);
      const next = mount.querySelector('#blogSearchInput');
      if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch {} }
    });
    mount.querySelector('#blogCatSelect').addEventListener('change', e => { activeCatFilter = e.target.value; render(); });
    mount.querySelector('#blogSortSelect').addEventListener('change', e => { activeSort = e.target.value; render(); });

    mount.querySelectorAll('[data-blog-fav]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      const post = storage.getPost(btn.dataset.blogFav);
      if (!post) return;
      const added = storage.toggleFavorite('post', post.id, { title: post.title, subtitle: `${post.authorDisplay} · ${post.category}` });
      notify(added ? 'Paylaşım favorilere eklendi' : 'Favorilerden çıkarıldı');
      render();
    }));
    mount.querySelectorAll('[data-blog-open]').forEach(card => card.addEventListener('click', () => {
      openPost(card.dataset.blogOpen);
    }));
  }

  function renderDetail(mount, storage, I) {
    const post = storage.getPost(activePostId);
    if (!post) {
      activeView = 'list';
      renderList(mount, storage, I);
      return;
    }
    const user = storage.getCurrentUser();
    const isOwner = Boolean(user && post.authorId === user.id);
    const isFav = storage.isFavorite('post', post.id);
    const isLiked = Boolean(user && (post.likedBy || []).includes(user.id));
    const hasR = Boolean(post.rCode && post.rCode.trim());
    const hasPy = Boolean(post.pyCode && post.pyCode.trim());
    if (activeCodeLang === 'r' && !hasR && hasPy) activeCodeLang = 'py';
    if (activeCodeLang === 'py' && !hasPy && hasR) activeCodeLang = 'r';
    const activeCode = activeCodeLang === 'py' ? (post.pyCode || '') : (post.rCode || '');

    mount.innerHTML = `
      <div class="blog-detail">
        <div class="blog-detail-nav">
          <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnBlogBack">← Topluluğa Dön</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="k-btn k-btn-ghost k-btn-sm fav-detail-btn ${isFav ? 'is-fav' : ''}" id="btnBlogDetailFav">${isFav ? '★ Favorilerde' : '☆ Favorilere Ekle'}</button>
            <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnBlogExportPkg">Paket İndir (.json)</button>
            ${isOwner ? `<button type="button" class="k-btn k-btn-teal k-btn-sm" id="btnBlogEditPost">Düzenle</button><button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnBlogDelPost">Sil</button>` : ''}
          </div>
        </div>

      <div class="blog-detail-head">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
            <span class="badge badge-primary">${esc(typeBadge(post.postType))}</span>
            <span class="badge badge-info">${esc(post.category)}</span>
          </div>
          <h2 class="blog-detail-title">${esc(post.title)}</h2>
          <div class="blog-detail-meta">
            <strong>Yazar: ${esc(post.authorDisplay)}</strong>
            <span>Yayın: ${fmtDateTR(post.createdAt)}</span>
            ${post.datasetInfo ? `<span>Veri: ${esc(post.datasetInfo)}</span>` : ''}
          </div>
          ${(post.tags || []).length ? `<div class="blog-tags" style="margin-top:10px;">${post.tags.map(t => `<span class="blog-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
        </div>

        <div class="blog-detail-stage">
          ${renderVisualPreview(post, storage)}
          ${(post.chartSvg || post.chartImageDataUrl) ? `<div style="text-align:right;margin-top:8px;"><button type="button" class="btn btn-sm" id="btnBlogDlVisual">Görseli İndir</button></div>` : ''}
        </div>

        <div class="blog-detail-grid">
          <section class="blog-info-card">
            <div class="k-eyebrow">1. ÇALIŞMA KONUSU &amp; VERİ BAĞLAMI</div>
            <p>${esc(post.studyTopic)}</p>
            ${post.datasetInfo ? `<div class="blog-dataset-note"><strong>Veri / Örneklem:</strong> ${esc(post.datasetInfo)}</div>` : ''}
          </section>
          <section class="blog-info-card">
            <div class="k-eyebrow">2. YÖNTEM &amp; İSTATİSTİKSEL BULGULAR</div>
            <p>${esc(post.summary).replace(/\n/g, '<br/>')}</p>
          </section>
        </div>

        ${(hasR || hasPy) ? `
          <section class="blog-code-box">
            <div class="d3-code-bar">
              <div>
                <div class="k-eyebrow">PAYLAŞILAN ANALİZ KODU</div>
                <h3 class="k-h3" style="margin:2px 0 0;">Yeniden Üretilebilir R &amp; Python Betiği</h3>
              </div>
              <div class="d3-lang-switch">
                ${hasR ? `<button type="button" class="k-pill ${activeCodeLang === 'r' ? 'active' : ''}" data-bd-lang="r">R Kodu</button>` : ''}
                ${hasPy ? `<button type="button" class="k-pill ${activeCodeLang === 'py' ? 'active' : ''}" data-bd-lang="py">Python Kodu</button>` : ''}
                <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnBlogCopyCode">Kodu Kopyala</button>
              </div>
            </div>
            <pre class="k-code-block"><code>${esc(activeCode)}</code></pre>
          </section>` : ''}

        <div class="blog-engage-bar">
          <button type="button" class="btn btn-sm ${isLiked ? 'btn-primary' : ''}" id="btnBlogLike">${isLiked ? 'Beğenildi' : 'Beğen'} (${(post.likedBy || []).length})</button>
          <span style="font-size:12.5px;color:var(--text-secondary);">${(post.comments || []).length} yorum</span>
        </div>

        <section class="blog-comments">
          <h3>Yorumlar ve Tartışma</h3>
          <form id="blogCommentForm" class="blog-comment-form">
            <textarea id="blogCommentInput" rows="3" placeholder="${user ? 'Çalışma veya kod hakkında yapıcı yorumunuzu yazın...' : 'Yorum yazmak için giriş yapın...'}" maxlength="600"></textarea>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <span style="font-size:11.5px;color:var(--text-muted);">${user ? `Yorum kimliği: ${esc(user.publicAuthorLabel)}` : 'Yorum eklerken giriş ekranı açılır.'}</span>
              <button type="submit" class="btn btn-sm btn-primary">Yorumu Gönder</button>
            </div>
          </form>
          <div class="blog-comment-list">
            ${(post.comments || []).length
              ? post.comments.map(c => `
                  <div class="blog-comment-item">
                    <div class="blog-comment-head">
                      <strong>${esc(c.authorDisplay)}</strong>
                      <span>${fmtDateTR(c.createdAt)}</span>
                      ${(user && (c.authorId === user.id || isOwner)) ? `<button type="button" class="btn btn-sm" data-del-cmt="${esc(c.id)}">Sil</button>` : ''}
                    </div>
                    <p>${esc(c.text)}</p>
                  </div>`).join('')
              : `<div class="acc-empty">Henüz yorum yapılmadı. İlk akademik değerlendirmeyi siz ekleyin.</div>`}
          </div>
        </section>
      </div>
    `;

    mount.querySelector('#btnBlogBack').addEventListener('click', () => {
      activeView = 'list';
      activePostId = null;
      render();
      if (I && typeof I.syncRouteHistory === 'function') I.syncRouteHistory();
    });
    mount.querySelector('#btnBlogDetailFav').addEventListener('click', () => {
      const added = storage.toggleFavorite('post', post.id, { title: post.title, subtitle: `${post.authorDisplay} · ${post.category}` });
      notify(added ? 'Paylaşım favorilere eklendi' : 'Favorilerden çıkarıldı');
      render();
    });
    mount.querySelector('#btnBlogExportPkg').addEventListener('click', () => {
      const json = storage.exportPostJSON(post.id);
      const slug = post.title.toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '_').slice(0, 40) || 'paylasim';
      downloadFile(json, `${slug}.kamgouz-post.json`, 'application/json;charset=utf-8');
      notify('Paylaşım paketi indirildi');
    });
    const dlVis = mount.querySelector('#btnBlogDlVisual');
    if (dlVis) dlVis.addEventListener('click', () => {
      if (post.chartImageDataUrl) {
        const a = document.createElement('a');
        a.href = post.chartImageDataUrl;
        a.download = `${post.id}.jpg`;
        a.click();
      } else if (post.chartSvg) {
        downloadFile(storage.sanitizeSvg(post.chartSvg), `${post.id}.svg`, 'image/svg+xml;charset=utf-8');
      }
    });
    if (isOwner) {
      mount.querySelector('#btnBlogEditPost').addEventListener('click', () => openComposer({ editPost: post }));
      mount.querySelector('#btnBlogDelPost').addEventListener('click', () => {
        try {
          storage.deletePost(post.id);
          activeView = 'list';
          activePostId = null;
          notify('Paylaşım silindi');
          render();
          if (I && typeof I.syncRouteHistory === 'function') I.syncRouteHistory();
        } catch (err) {
          notify(err.message);
        }
      });
    }
    mount.querySelectorAll('[data-bd-lang]').forEach(btn => btn.addEventListener('click', () => {
      activeCodeLang = btn.dataset.bdLang;
      render();
    }));
    const copyBtn = mount.querySelector('#btnBlogCopyCode');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(activeCode);
      notify('Kod panoya kopyalandı');
    });
    mount.querySelector('#btnBlogLike').addEventListener('click', () => {
      requireAuthThen(() => {
        storage.toggleLikePost(post.id);
        render();
      });
    });
    mount.querySelector('#blogCommentForm').addEventListener('submit', e => {
      e.preventDefault();
      const txt = mount.querySelector('#blogCommentInput').value;
      requireAuthThen(() => {
        try {
          storage.addPostComment(post.id, txt);
          notify('Yorum eklendi');
          render();
        } catch (err) {
          notify(err.message);
        }
      });
    });
    mount.querySelectorAll('[data-del-cmt]').forEach(btn => btn.addEventListener('click', () => {
      try {
        storage.deletePostComment(post.id, btn.dataset.delCmt);
        notify('Yorum silindi');
        render();
      } catch (err) {
        notify(err.message);
      }
    }));
  }

  function renderComposer(mount, storage, I) {
    const user = storage.getCurrentUser();
    if (!user) {
      requireAuthThen(() => render());
      return;
    }
    const cats = storage.BLOG_CATEGORIES || [];
    const d = composerDraft || {};
    const savedReports = storage.listReports();
    const savedMedia = storage.listMedia();
    const hideDefault = d.hideRealName !== undefined ? Boolean(d.hideRealName) : !user.showRealName;

    mount.innerHTML = `
      <div class="blog-composer" id="blogComposerPanel">
        <div class="blog-detail-nav">
          <button type="button" class="k-btn k-btn-ghost k-btn-sm" id="btnCancelComposer">← İptal / Topluluğa Dön</button>
          <span class="badge badge-info">${editingPostId ? 'PAYLAŞIMI DÜZENLE' : 'YENİ PAYLAŞIM'}</span>
        </div>

        <h2 class="k-h2" style="margin:6px 0 12px;">${editingPostId ? 'Paylaşımı Güncelle' : 'Rapor, Grafik veya Kod Paylaş'}</h2>

        <div class="blog-quick-fill">
          <button type="button" class="btn btn-sm btn-teal" id="btnFillFromActive">Aktif Analiz / Raporumdan Doldur</button>
          ${savedReports.length ? `
            <select id="blogPickReport" aria-label="Kayıtlı rapordan doldur">
              <option value="">Kayıtlı Raporlarımdan Seç…</option>
              ${savedReports.map(r => `<option value="${esc(r.id)}">${esc(r.title)} (${esc(r.datasetName)})</option>`).join('')}
            </select>` : ''}
          ${savedMedia.length ? `
            <select id="blogPickMedia" aria-label="Ürettiğim görsellerden seç">
              <option value="">Ürettiğim Görsellerden Seç…</option>
              ${savedMedia.map(m => `<option value="${esc(m.id)}">${esc(m.title)}</option>`).join('')}
            </select>` : ''}
          <label class="btn btn-sm" for="blogUploadImg" style="cursor:pointer;">Görsel Yükle (.png / .jpg / .svg)</label>
          <input type="file" id="blogUploadImg" accept="image/*,.svg" hidden />
        </div>

        <form id="blogComposerForm" class="blog-composer-form">
          <div class="row-2">
            <div class="field">
              <label for="blogPostType">Paylaşım Türü</label>
              <select id="blogPostType">
                <option value="report" ${(d.postType || 'report') === 'report' ? 'selected' : ''}>Rapor &amp; Bulgular</option>
                <option value="chart" ${d.postType === 'chart' ? 'selected' : ''}>Grafik &amp; Kod</option>
                <option value="case" ${d.postType === 'case' ? 'selected' : ''}>Birleşik Vaka Analizi</option>
              </select>
            </div>
            <div class="field">
              <label for="blogPostCategory">Alan Kategorisi</label>
              <select id="blogPostCategory">
                ${cats.map(c => `<option value="${esc(c)}" ${(d.category || cats[0]) === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label for="blogPostTitle">Paylaşım Başlığı</label>
            <input type="text" id="blogPostTitle" value="${esc(d.title || '')}" placeholder="Ör. Öğrenci Sınav Başarısında Çalışma Yöntemi Karşılaştırması" required />
          </div>

          <div class="field">
            <label for="blogStudyTopic">Rapor / Çalışma Ne Üzerine? (Amaç ve Araştırma Sorusu)</label>
            <textarea id="blogStudyTopic" rows="2" placeholder="Çalışmanın konusu, hipotezi veya hangi soruyu yanıtladığı..." required>${esc(d.studyTopic || '')}</textarea>
          </div>

          <div class="row-2">
            <div class="field">
              <label for="blogDatasetInfo">Veri Seti ve Örneklem Bilgisi</label>
              <input type="text" id="blogDatasetInfo" value="${esc(d.datasetInfo || '')}" placeholder="Ör. Anket Verisi · N = 120 gözlem, 6 değişken" />
            </div>
            <div class="field">
              <label for="blogTags">Etiketler (virgülle ayırın)</label>
              <input type="text" id="blogTags" value="${esc(Array.isArray(d.tags) ? d.tags.join(', ') : (d.tags || ''))}" placeholder="anova, tukey, ggplot2, python" />
            </div>
          </div>

          <div class="field">
            <label for="blogSummary">İstatistiksel Yöntem ve Temel Bulgular</label>
            <textarea id="blogSummary" rows="4" placeholder="Hangi varsayım kontrolleri ve testler uygulandı? Anlamlı sonuç ve yorum ne oldu?" required>${esc(d.summary || '')}</textarea>
          </div>

          <div class="field">
            <label>Grafik Çıktısı Önizleme</label>
            <div class="blog-detail-stage" id="blogComposerVisualPreview">
              ${renderVisualPreview({ title: d.title || 'Önizleme', category: d.category || '', chartSvg: d.chartSvg || '', chartImageDataUrl: d.chartImageDataUrl || '' }, storage)}
            </div>
            <details style="margin-top:8px;">
              <summary style="cursor:pointer;font-size:12px;color:var(--text-secondary);">Ham SVG Kodu Yapıştır / Düzenle (Otomatik XSS temizliği uygulanır)</summary>
              <textarea id="blogChartSvg" rows="4" style="margin-top:8px;font-family:var(--font-mono);font-size:11.5px;" placeholder="<svg viewBox='0 0 640 300'>...</svg>">${esc(d.chartSvg || '')}</textarea>
            </details>
          </div>

          <div class="row-2">
            <div class="field">
              <label for="blogRCode">R Kodu (İsteğe Bağlı)</label>
              <textarea id="blogRCode" rows="6" style="font-family:var(--font-mono);font-size:12px;" placeholder="# R analiz ve grafik kodunuz...">${esc(d.rCode || '')}</textarea>
            </div>
            <div class="field">
              <label for="blogPyCode">Python Kodu (İsteğe Bağlı)</label>
              <textarea id="blogPyCode" rows="6" style="font-family:var(--font-mono);font-size:12px;" placeholder="# Python analiz ve grafik kodunuz...">${esc(d.pyCode || '')}</textarea>
            </div>
          </div>

          <label class="acc-privacy-box">
            <input type="checkbox" id="blogHideName" ${hideDefault ? 'checked' : ''} />
            <span><strong>Gerçek adımı gizle</strong> — Bu paylaşımda görünecek kimlik: <code id="blogAuthorPreview">${esc(hideDefault ? `@${user.username}` : `${user.firstName} ${user.lastName} (@${user.username})`)}</code> (telefon numaranız asla eklenmez).</span>
          </label>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;">
            <button type="button" class="btn" id="btnCancelComposer2">İptal</button>
            <button type="submit" class="btn btn-primary">${editingPostId ? 'Değişiklikleri Kaydet' : 'Toplulukta Yayınla'}</button>
          </div>
        </form>
      </div>
    `;

    const syncDraftFromForm = () => {
      composerDraft = {
        postType: mount.querySelector('#blogPostType').value,
        category: mount.querySelector('#blogPostCategory').value,
        title: mount.querySelector('#blogPostTitle').value,
        studyTopic: mount.querySelector('#blogStudyTopic').value,
        datasetInfo: mount.querySelector('#blogDatasetInfo').value,
        tags: mount.querySelector('#blogTags').value,
        summary: mount.querySelector('#blogSummary').value,
        chartSvg: mount.querySelector('#blogChartSvg').value,
        chartImageDataUrl: (composerDraft && composerDraft.chartImageDataUrl) || '',
        rCode: mount.querySelector('#blogRCode').value,
        pyCode: mount.querySelector('#blogPyCode').value,
        hideRealName: mount.querySelector('#blogHideName').checked
      };
    };

    const goCancel = () => {
      activeView = editingPostId ? 'detail' : 'list';
      editingPostId = null;
      composerDraft = null;
      render();
      if (I && typeof I.syncRouteHistory === 'function') I.syncRouteHistory();
    };
    mount.querySelector('#btnCancelComposer').addEventListener('click', goCancel);
    mount.querySelector('#btnCancelComposer2').addEventListener('click', goCancel);

    mount.querySelector('#blogHideName').addEventListener('change', e => {
      const prev = mount.querySelector('#blogAuthorPreview');
      if (prev) prev.textContent = e.target.checked ? `@${user.username}` : `${user.firstName} ${user.lastName} (@${user.username})`;
    });
    mount.querySelector('#blogChartSvg').addEventListener('input', e => {
      syncDraftFromForm();
      composerDraft.chartImageDataUrl = '';
      mount.querySelector('#blogComposerVisualPreview').innerHTML = renderVisualPreview({
        title: composerDraft.title, category: composerDraft.category, chartSvg: e.target.value, chartImageDataUrl: ''
      }, storage);
    });

    mount.querySelector('#btnFillFromActive').addEventListener('click', () => {
      if (typeof I.getActiveReportDraftForBlog !== 'function') {
        notify('Aktif analiz verisi bulunamadı.');
        return;
      }
      const draft = I.getActiveReportDraftForBlog();
      if (!draft) { notify('Önce bir veri setiyle analiz çalıştırın.'); return; }
      composerDraft = Object.assign({}, draft, { hideRealName: mount.querySelector('#blogHideName').checked });
      renderComposer(mount, storage, I);
      notify('Aktif analiz ve kodlar forma aktarıldı');
    });

    const pickRpt = mount.querySelector('#blogPickReport');
    if (pickRpt) pickRpt.addEventListener('change', () => {
      const rec = storage.getReport(pickRpt.value);
      if (!rec) return;
      const draft = buildDraftFromReportRecord(rec);
      composerDraft = Object.assign({}, draft, { hideRealName: mount.querySelector('#blogHideName').checked });
      renderComposer(mount, storage, I);
    });

    const pickMed = mount.querySelector('#blogPickMedia');
    if (pickMed) pickMed.addEventListener('change', () => {
      const med = storage.listMedia().find(x => x.id === pickMed.value);
      if (!med) return;
      syncDraftFromForm();
      composerDraft.chartImageDataUrl = med.dataUrl;
      composerDraft.chartSvg = '';
      renderComposer(mount, storage, I);
    });

    mount.querySelector('#blogUploadImg').addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        syncDraftFromForm();
        if (f.name.toLowerCase().endsWith('.svg') || f.type === 'image/svg+xml') {
          composerDraft.chartSvg = storage.sanitizeSvg(await f.text());
          composerDraft.chartImageDataUrl = '';
        } else {
          composerDraft.chartImageDataUrl = await compressImage(f, 960);
          composerDraft.chartSvg = '';
        }
        renderComposer(mount, storage, I);
      } catch (err) {
        notify('Görsel eklenemedi: ' + err.message);
      } finally {
        e.target.value = '';
      }
    });

    mount.querySelector('#blogComposerForm').addEventListener('submit', e => {
      e.preventDefault();
      syncDraftFromForm();
      try {
        if (editingPostId) {
          storage.updatePost(editingPostId, Object.assign({}, composerDraft, {
            hideRealNameOverride: composerDraft.hideRealName
          }));
          activePostId = editingPostId;
          notify('Paylaşım güncellendi');
        } else {
          const created = storage.createPost(Object.assign({}, composerDraft, {
            hideRealNameOverride: composerDraft.hideRealName
          }));
          activePostId = created.id;
          notify('Paylaşım toplulukta yayınlandı');
        }
        editingPostId = null;
        composerDraft = null;
        activeView = 'detail';
        render();
        if (I && typeof I.syncRouteHistory === 'function') I.syncRouteHistory();
      } catch (err) {
        notify('Hata: ' + err.message);
      }
    });
  }

  function buildDraftFromReportRecord(rec) {
    const snap = rec && rec.payload && rec.payload.reportModelSnapshot;
    const I = globalThis.IAYB || {};
    const firstFig = snap && snap.allFigures && snap.allFigures[0];
    const firstProb = snap && snap.problems && snap.problems[0];
    const rCode = (I.report && snap && typeof I.report.buildCombinedRScript === 'function')
      ? I.report.buildCombinedRScript(snap)
      : (firstProb && firstProb.rCode) || '';
    const pyCode = (I.report && snap && typeof I.report.buildCombinedPythonScript === 'function')
      ? I.report.buildCombinedPythonScript(snap)
      : (firstProb && firstProb.pyCode) || '';
    return {
      postType: 'report',
      title: rec.title || 'İstatistiksel Analiz Raporu',
      studyTopic: (snap && snap.meta && snap.meta.intro) || `${rec.datasetName} veri seti üzerinde ${rec.problemCount} testli karşılaştırma ve değerlendirme çalışması.`,
      datasetInfo: `${rec.datasetName || 'Veri Seti'}${snap && snap.rowCount ? ` · N = ${snap.rowCount}` : ''}${rec.problemCount ? ` · ${rec.problemCount} test` : ''}`,
      summary: (firstProb && firstProb.academicSentence) || `${rec.problemCount} istatistiksel test ve ${rec.figureCount} grafik ile bulgular raporlandı.`,
      chartSvg: (firstFig && firstFig.svg) || '',
      chartImageDataUrl: '',
      rCode: String(rCode || '').slice(0, 12000),
      pyCode: String(pyCode || '').slice(0, 12000),
      tags: ['rapor', rec.datasetName ? rec.datasetName.toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '').slice(0, 18) : 'analiz'].filter(Boolean)
    };
  }

  function openPost(postId, opts) {
    activePostId = postId;
    activeView = 'detail';
    render();
    if ((!opts || !opts.silentHistory) && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
      globalThis.IAYB.syncRouteHistory();
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openComposer(opts) {
    opts = opts || {};
    requireAuthThen(() => {
      if (opts.editPost) {
        editingPostId = opts.editPost.id;
        composerDraft = Object.assign({}, opts.editPost);
      } else {
        editingPostId = null;
        composerDraft = opts.draft ? Object.assign({}, opts.draft) : null;
      }
      activeView = 'composer';
      render();
      if (!opts.silentHistory && globalThis.IAYB && typeof globalThis.IAYB.syncRouteHistory === 'function') {
        globalThis.IAYB.syncRouteHistory();
      }
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function openComposerFromReport(rec) {
    if (!rec) return;
    openComposer({ draft: buildDraftFromReportRecord(rec) });
  }

  function getRouteState() {
    return {
      post: activeView === 'detail' ? activePostId : null,
      view: activeView === 'composer' ? 'composer' : null
    };
  }

  function applyRouteState(rs) {
    if (rs && rs.post) {
      activePostId = rs.post;
      activeView = 'detail';
    } else if (rs && rs.view === 'composer') {
      activeView = 'composer';
    } else {
      activeView = 'list';
      activePostId = null;
    }
    render();
  }

  function render() {
    const { I, storage, mount } = getRefs();
    if (!mount || !storage) return;
    if (activeView === 'detail') renderDetail(mount, storage, I);
    else if (activeView === 'composer') renderComposer(mount, storage, I);
    else renderList(mount, storage, I);
  }

  function init() {
    const { mount } = getRefs();
    if (!mount) return;
    render();
  }

  return { init, render, openPost, openComposer, openComposerFromReport, getRouteState, applyRouteState };
});
