/* ============================================================================
 * Kamgouz — Hesabım, Çoklu Üyelik, Şifre Kurtarma ve Bulut Paneli (v7.1)
 * ----------------------------------------------------------------------------
 * - Oturum kapalıyken: Giriş Yap / Üye Ol / Şifremi Unuttum akışları,
 *   canlı kullanıcı adı uygunluğu, 4 kademeli şifre güç çubuğu,
 *   gerçek ad gizleme seçeneği ve tek seferlik Kurtarma Kodu ekranı.
 * - Oturum açıkken: Profil/Gizlilik düzenleme, şifre değiştirme, kurtarma
 *   kodu yenileme, opsiyonel Supabase REST bulut eşitleme, `.kamgouz.json`
 *   dışa/içe aktarma ve 5 sekme (Favori Grafikler, Favori Promptlar,
 *   Kayıtlı Raporlar [PDF/HTML/Word/Paylaş], Ürettiğim Görseller,
 *   Paylaşımlarım).
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.accountPanel = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let activeTab = 'fav-charts';
  let authMode = 'signin'; // 'signin' | 'register' | 'forgot'
  let forgotMethod = 'code'; // 'code' | 'phone_question'
  let forgotChallenge = null;
  let pendingRecoveryCode = '';
  let pendingRecoveryTitle = '';
  let authError = '';
  let showProfileEditor = false;
  let showCloudDrawer = false;
  let onAuthSuccess = null;
  let initialized = false;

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
      return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
    } catch {
      return String(iso);
    }
  }

  function getRefs() {
    return {
      I: globalThis.IAYB || {},
      storage: globalThis.IAYB && globalThis.IAYB.storage,
      modal: document.getElementById('accountModal'),
      body: document.getElementById('accountBody')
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

  function compressImageToDataUrl(file, maxDim) {
    maxDim = maxDim || 960;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Görsel okunamadı.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Desteklenmeyen görsel formatı.'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          } catch (e) {
            reject(e);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function syncTopbarButton() {
    const { storage } = getRefs();
    const btn = document.getElementById('btnAccountTop');
    if (!btn || !storage) return;
    const user = storage.getCurrentUser();
    if (user) {
      const initial = (user.firstName || user.username || 'U').charAt(0).toLocaleUpperCase('tr');
      const shortName = user.username.length > 10 ? user.username.slice(0, 9) + '…' : user.username;
      btn.classList.add('has-session');
      btn.setAttribute('aria-label', `Hesabım (@${user.username})`);
      btn.title = `Hesabım: ${user.publicAuthorLabel}`;
      btn.innerHTML = `<span class="acc-top-chip"><span class="acc-top-avatar">${esc(initial)}</span><span class="acc-top-name">@${esc(shortName)}</span></span>`;
    } else {
      btn.classList.remove('has-session');
      btn.setAttribute('aria-label', 'Giriş Yap / Üye Ol (Hesabım)');
      btn.title = 'Giriş Yap / Üye Ol (Hesabım)';
      btn.innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="6.8" r="3.2" /><path d="M4 16.6c0-3 2.7-5 6-5s6 2 6 5" /></svg>`;
    }
  }

  function renderPwMeterHtml(prefix) {
    return `
      <div class="acc-pw-meter" id="${prefix}Meter">
        <div class="acc-pw-bars">
          <span class="acc-pw-bar"></span><span class="acc-pw-bar"></span>
          <span class="acc-pw-bar"></span><span class="acc-pw-bar"></span>
        </div>
        <span class="acc-pw-label" id="${prefix}Label">Şifre girin</span>
      </div>
      <div class="acc-pw-checks" id="${prefix}Checks">
        <span data-chk="lenOk">8+ karakter</span>
        <span data-chk="alphaNum">Harf ve rakam</span>
        <span data-chk="notCommon">Kolay değil</span>
        <span data-chk="noPersonal">Kişisel bilgi yok</span>
      </div>`;
  }

  function updatePwMeter(prefix, pw, ctx) {
    const { storage } = getRefs();
    if (!storage) return null;
    const ev = storage.evaluatePasswordStrength(pw, ctx || {});
    const meter = document.getElementById(`${prefix}Meter`);
    const label = document.getElementById(`${prefix}Label`);
    const checks = document.getElementById(`${prefix}Checks`);
    if (meter) {
      meter.dataset.score = String(ev.score);
      meter.querySelectorAll('.acc-pw-bar').forEach((bar, i) => {
        bar.classList.toggle('on', i < ev.score);
      });
    }
    if (label) {
      label.textContent = pw ? `${ev.label}${ev.errors.length ? ` · ${ev.errors[0]}` : ''}` : 'Şifre girin';
      label.classList.toggle('err', Boolean(pw && !ev.valid));
      label.classList.toggle('ok', Boolean(pw && ev.valid));
    }
    if (checks) {
      const map = {
        lenOk: ev.checks.lenOk,
        alphaNum: ev.checks.hasLetter && ev.checks.hasDigit,
        notCommon: ev.checks.notCommon,
        noPersonal: ev.checks.noPersonal
      };
      Object.entries(map).forEach(([k, pass]) => {
        const el = checks.querySelector(`[data-chk="${k}"]`);
        if (el) el.classList.toggle('pass', Boolean(pw && pass));
      });
    }
    return ev;
  }

  function bindPwToggle(container) {
    container.querySelectorAll('[data-toggle-pw]').forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = container.querySelector(`#${btn.dataset.togglePw}`);
        if (!inp) return;
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        btn.textContent = isPw ? 'Gizle' : 'Göster';
      });
    });
  }

  function renderRecoveryBox(body) {
    body.innerHTML = `
      <div class="acc-recovery-box">
        <div class="k-eyebrow" style="color:var(--accent-amber);">ÖNEMLİ · TEK SEFERLİK KURTARMA KODU</div>
        <h3>${esc(pendingRecoveryTitle || 'Kurtarma Kodunuzu Güvenli Bir Yere Kaydedin')}</h3>
        <p>Bu platform sunucusuz çalıştığı için şifrenizi unuttuğunuzda hesabınızı bu kodla (veya telefon + güvenlik sorusuyla) kurtarabilirsiniz. Güvenlik nedeniyle kod veritabanında açık saklanmaz ve bu ekran kapandıktan sonra tekrar gösterilmez.</p>
        <div class="acc-recovery-code" id="accRecoveryCodeText">${esc(pendingRecoveryCode)}</div>
        <div class="acc-archive-bar" style="justify-content:center;border-top:none;padding-top:4px;">
          <button type="button" class="btn btn-sm btn-teal" id="btnCopyRecovery">Kodu Kopyala</button>
          <button type="button" class="btn btn-sm" id="btnDlRecovery">.txt Olarak İndir</button>
          <button type="button" class="btn btn-sm btn-primary" id="btnDoneRecovery">Kodu Kaydettim, Devam Et</button>
        </div>
      </div>`;

    const copyBtn = body.querySelector('#btnCopyRecovery');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(pendingRecoveryCode);
      notify('Kurtarma kodu panoya kopyalandı');
    });
    const dlBtn = body.querySelector('#btnDlRecovery');
    if (dlBtn) dlBtn.addEventListener('click', () => {
      const u = getRefs().storage.getCurrentUser();
      const txt = `Kamgouz Hesap Kurtarma Kodu\nKullanıcı Adı: @${u ? u.username : 'uye'}\nTarih: ${fmtDateTR(new Date().toISOString())}\nKurtarma Kodu: ${pendingRecoveryCode}\n\nNot: Bu kodu güvenli bir yerde saklayın. Şifre sıfırlamada kullanılır.`;
      downloadFile(txt, `kamgouz-kurtarma-${u ? u.username : 'kod'}.txt`, 'text/plain;charset=utf-8');
    });
    const doneBtn = body.querySelector('#btnDoneRecovery');
    if (doneBtn) doneBtn.addEventListener('click', () => {
      pendingRecoveryCode = '';
      pendingRecoveryTitle = '';
      const cb = onAuthSuccess;
      onAuthSuccess = null;
      if (typeof cb === 'function') {
        close();
        cb();
      } else {
        render();
      }
    });
  }

  function renderTabsAndContent(container, storage, I) {
    const favCharts = storage.listFavorites('chart');
    const favEdu = storage.listFavorites('education');
    const favPrompts = storage.listFavorites('prompt');
    const favPosts = storage.listFavorites('post');
    const reports = storage.listReports();
    const media = storage.listMedia();
    const user = storage.getCurrentUser();
    const myPosts = user ? storage.listPosts({ postType: 'mine' }) : [];

    const tabsEl = container.querySelector('#accTabs');
    if (tabsEl) {
      const tabDefs = [
        { id: 'fav-charts', label: `Favori Grafikler (${favCharts.length + favEdu.length})` },
        { id: 'fav-prompts', label: `Favori Promptlar (${favPrompts.length})` },
        { id: 'reports', label: `Raporlarım (${reports.length})` },
        { id: 'media', label: `Görsellerim (${media.length})` }
      ];
      if (user) {
        tabDefs.push({ id: 'my-posts', label: `Paylaşımlarım (${myPosts.length})` });
      } else if (favPosts.length) {
        tabDefs.push({ id: 'fav-posts', label: `Favori Yazılar (${favPosts.length})` });
      }
      if (!tabDefs.some(t => t.id === activeTab)) activeTab = 'fav-charts';

      tabsEl.innerHTML = tabDefs.map(t =>
        `<button type="button" class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-acc-tab="${t.id}">${esc(t.label)}</button>`
      ).join('');
      tabsEl.querySelectorAll('[data-acc-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.accTab;
          render();
        });
      });
    }

    const panel = container.querySelector('#accTabContent');
    if (!panel) return;

    if (activeTab === 'fav-charts') {
      const chartRows = favCharts.map(f => `
        <div class="acc-list-item">
          <div class="acc-list-main">
            <span class="badge badge-primary">D3 GRAFİK</span>
            <div><strong>${esc(f.title)}</strong><span>${esc(f.subtitle || f.id)}</span></div>
          </div>
          <div class="acc-list-actions">
            <button type="button" class="btn btn-sm btn-primary" data-acc-open-chart="${esc(f.id)}">Aç</button>
            <button type="button" class="btn btn-sm" data-acc-unfav="chart" data-acc-id="${esc(f.id)}">Kaldır</button>
          </div>
        </div>`).join('');
      const eduRows = favEdu.map(f => `
        <div class="acc-list-item">
          <div class="acc-list-main">
            <span class="badge badge-info">EĞİTİM</span>
            <div><strong>${esc(f.title)}</strong><span>${esc(f.subtitle || f.id)}</span></div>
          </div>
          <div class="acc-list-actions">
            <button type="button" class="btn btn-sm btn-primary" data-acc-open-edu="${esc(f.id)}">Modülü Aç</button>
            <button type="button" class="btn btn-sm" data-acc-unfav="education" data-acc-id="${esc(f.id)}">Kaldır</button>
          </div>
        </div>`).join('');

      panel.innerHTML = (chartRows || eduRows)
        ? `<div class="acc-list">${chartRows}${eduRows}</div>`
        : `<div class="acc-empty">Henüz favori grafik veya eğitim modülü eklenmedi. Grafikler veya Eğitim sayfasındaki <strong>☆</strong> simgesiyle kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-open-chart]').forEach(btn => btn.addEventListener('click', () => {
        close();
        if (typeof I.navigate === 'function') I.navigate('charts');
        if (I.chartsGallery && typeof I.chartsGallery.openChart === 'function') I.chartsGallery.openChart(btn.dataset.accOpenChart);
      }));
      panel.querySelectorAll('[data-acc-open-edu]').forEach(btn => btn.addEventListener('click', () => {
        close();
        if (typeof I.navigate === 'function') I.navigate('education', { moduleId: btn.dataset.accOpenEdu });
      }));
      panel.querySelectorAll('[data-acc-unfav]').forEach(btn => btn.addEventListener('click', () => {
        storage.toggleFavorite(btn.dataset.accUnfav, btn.dataset.accId);
        render();
      }));
    } else if (activeTab === 'fav-prompts') {
      const promptData = (I.prismindPromptsData && I.prismindPromptsData.PROMPTS) || [];
      panel.innerHTML = favPrompts.length
        ? `<div class="acc-list">${favPrompts.map(f => {
            const pm = promptData.find(x => x.id === f.id);
            return `
              <div class="acc-list-item">
                <div class="acc-list-main">
                  <span class="badge badge-primary">${esc(pm ? pm.code : 'PROMPT')}</span>
                  <div><strong>${esc(f.title)}</strong><span>${esc(pm ? pm.desc : (f.subtitle || f.id))}</span></div>
                </div>
                <div class="acc-list-actions">
                  ${pm ? `<button type="button" class="btn btn-sm" data-acc-copy-pm="${esc(pm.id)}">Kopyala</button>` : ''}
                  <button type="button" class="btn btn-sm btn-primary" data-acc-open-pm="${esc(f.id)}">Aç</button>
                  <button type="button" class="btn btn-sm" data-acc-unfav="prompt" data-acc-id="${esc(f.id)}">Kaldır</button>
                </div>
              </div>`;
          }).join('')}</div>`
        : `<div class="acc-empty">Henüz favori prompt eklenmedi. 50 /kod galerisindeki <strong>☆</strong> simgesiyle kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-copy-pm]').forEach(btn => btn.addEventListener('click', () => {
        const pm = promptData.find(x => x.id === btn.dataset.accCopyPm);
        if (pm && navigator.clipboard) { navigator.clipboard.writeText(pm.prompt); notify(`${pm.code} prompt kopyalandı`); }
      }));
      panel.querySelectorAll('[data-acc-open-pm]').forEach(btn => btn.addEventListener('click', () => {
        close();
        if (typeof I.navigate === 'function') I.navigate('prompts');
        if (I.promptsGallery && typeof I.promptsGallery.openPrompt === 'function') I.promptsGallery.openPrompt(btn.dataset.accOpenPm);
      }));
      panel.querySelectorAll('[data-acc-unfav]').forEach(btn => btn.addEventListener('click', () => {
        storage.toggleFavorite('prompt', btn.dataset.accId);
        render();
      }));
    } else if (activeTab === 'reports') {
      panel.innerHTML = reports.length
        ? `<div class="acc-list">${reports.map(r => `
            <div class="acc-list-item">
              <div class="acc-list-main">
                <span class="badge badge-primary">RAPOR</span>
                <div>
                  <strong>${esc(r.title)}</strong>
                  <span>${esc(r.datasetName)} · ${r.problemCount} test · ${r.figureCount} grafik · ${fmtDateTR(r.savedAt)}</span>
                </div>
              </div>
              <div class="acc-list-actions">
                <button type="button" class="btn btn-sm btn-primary" data-acc-open-rpt="${esc(r.id)}">Aç</button>
                <button type="button" class="btn btn-sm btn-teal" data-acc-pdf-rpt="${esc(r.id)}">PDF</button>
                <button type="button" class="btn btn-sm" data-acc-dl-html="${esc(r.id)}">HTML</button>
                <button type="button" class="btn btn-sm" data-acc-dl-doc="${esc(r.id)}">Word</button>
                <button type="button" class="btn btn-sm" data-acc-share-rpt="${esc(r.id)}">Toplulukta Paylaş</button>
                <button type="button" class="btn btn-sm" data-acc-del-rpt="${esc(r.id)}">Sil</button>
              </div>
            </div>`).join('')}</div>`
        : `<div class="acc-empty">Henüz kayıtlı rapor yok. Raporlama sayfasındaki <strong>Arşive Kaydet</strong> düğmesiyle çalışmanızı kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-open-rpt]').forEach(btn => btn.addEventListener('click', () => {
        const rec = storage.getReport(btn.dataset.accOpenRpt);
        if (rec && typeof I.reopenSavedReport === 'function') { close(); I.reopenSavedReport(rec); }
      }));
      panel.querySelectorAll('[data-acc-pdf-rpt]').forEach(btn => btn.addEventListener('click', () => {
        const rec = storage.getReport(btn.dataset.accPdfRpt);
        if (rec && typeof I.exportSavedReportPDF === 'function') I.exportSavedReportPDF(rec);
      }));
      panel.querySelectorAll('[data-acc-dl-html]').forEach(btn => btn.addEventListener('click', () => {
        const rec = storage.getReport(btn.dataset.accDlHtml);
        if (rec && typeof I.exportSavedReportHTML === 'function') I.exportSavedReportHTML(rec);
      }));
      panel.querySelectorAll('[data-acc-dl-doc]').forEach(btn => btn.addEventListener('click', () => {
        const rec = storage.getReport(btn.dataset.accDlDoc);
        if (rec && typeof I.exportSavedReportWord === 'function') I.exportSavedReportWord(rec);
      }));
      panel.querySelectorAll('[data-acc-share-rpt]').forEach(btn => btn.addEventListener('click', () => {
        const rec = storage.getReport(btn.dataset.accShareRpt);
        if (!rec) return;
        close();
        if (typeof I.navigate === 'function') I.navigate('community');
        if (I.communityBlog && typeof I.communityBlog.openComposerFromReport === 'function') {
          I.communityBlog.openComposerFromReport(rec);
        }
      }));
      panel.querySelectorAll('[data-acc-del-rpt]').forEach(btn => btn.addEventListener('click', () => {
        storage.deleteReport(btn.dataset.accDelRpt);
        render();
        notify('Kayıtlı rapor silindi');
      }));
    } else if (activeTab === 'media') {
      panel.innerHTML = `
        <div class="acc-media-upload">
          <div class="row-2" style="margin-bottom:8px;">
            <div class="field" style="margin:0;">
              <label for="accMediaTitle">Başlık</label>
              <input type="text" id="accMediaTitle" placeholder="Ör. Regresyon Diyagramı" />
            </div>
            <div class="field" style="margin:0;">
              <label for="accMediaCode">Etiket / /kod</label>
              <input type="text" id="accMediaCode" placeholder="Ör. /dataviz" />
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label class="btn btn-teal btn-sm" for="accMediaFile" style="cursor:pointer;">Görsel Yükle (.png / .jpg / .webp)</label>
            <input type="file" id="accMediaFile" accept="image/*" hidden />
            <span style="font-size:11.5px;color:var(--text-muted);">Yüklenen görseller 960px JPEG olarak tarayıcı içi IndexedDB'ye kaydedilir.</span>
          </div>
        </div>
        ${media.length
          ? `<div class="acc-media-grid">${media.map(m => `
              <div class="acc-media-card">
                <img src="${esc(m.dataUrl)}" alt="${esc(m.title)}" />
                <div class="acc-media-meta">
                  <strong>${esc(m.title)}</strong>
                  <span>${esc(m.code || 'Özel')} · ${fmtDateTR(m.addedAt)}</span>
                  <div class="acc-media-actions">
                    <button type="button" class="btn btn-sm" data-acc-dl-med="${esc(m.id)}">İndir</button>
                    <button type="button" class="btn btn-sm" data-acc-del-med="${esc(m.id)}">Sil</button>
                  </div>
                </div>
              </div>`).join('')}</div>`
          : `<div class="acc-empty" style="margin-top:12px;">Henüz kişisel görsel eklenmedi. Yukarıdan yükleyebilir veya D3 Grafik detayından <strong>Görsellerime Kaydet</strong> diyebilirsiniz.</div>`}`;

      const fileIn = panel.querySelector('#accMediaFile');
      if (fileIn) fileIn.addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageToDataUrl(f, 960);
          const titleEl = panel.querySelector('#accMediaTitle');
          const codeEl = panel.querySelector('#accMediaCode');
          storage.saveMedia({
            title: (titleEl && titleEl.value.trim()) || f.name.replace(/\.[^.]+$/, ''),
            code: (codeEl && codeEl.value.trim()) || '/gorsel',
            format: 'özel',
            dataUrl
          });
          notify('Görsel IndexedDB arşivine kaydedildi');
          render();
        } catch (err) {
          notify('Görsel eklenemedi: ' + err.message);
        } finally {
          fileIn.value = '';
        }
      });
      panel.querySelectorAll('[data-acc-dl-med]').forEach(btn => btn.addEventListener('click', () => {
        const m = storage.listMedia().find(x => x.id === btn.dataset.accDlMed);
        if (!m) return;
        const ext = String(m.dataUrl).startsWith('data:image/svg') ? 'svg' : (String(m.dataUrl).startsWith('data:image/png') ? 'png' : 'jpg');
        const a = document.createElement('a');
        a.href = m.dataUrl;
        a.download = `${m.title.toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '_') || 'kamgouz_gorsel'}.${ext}`;
        a.click();
      }));
      panel.querySelectorAll('[data-acc-del-med]').forEach(btn => btn.addEventListener('click', () => {
        storage.deleteMedia(btn.dataset.accDelMed);
        render();
        notify('Görsel silindi');
      }));
    } else if (activeTab === 'my-posts') {
      panel.innerHTML = myPosts.length
        ? `<div class="acc-list">${myPosts.map(p => `
            <div class="acc-list-item">
              <div class="acc-list-main">
                <span class="badge badge-primary">${esc(p.postType === 'chart' ? 'GRAFİK' : (p.postType === 'case' ? 'VAKA' : 'RAPOR'))}</span>
                <div>
                  <strong>${esc(p.title)}</strong>
                  <span>${esc(p.authorDisplay)} · ${(p.likedBy || []).length} beğeni · ${(p.comments || []).length} yorum · ${fmtDateTR(p.createdAt)}</span>
                </div>
              </div>
              <div class="acc-list-actions">
                <button type="button" class="btn btn-sm btn-primary" data-acc-open-post="${esc(p.id)}">Görüntüle</button>
                <button type="button" class="btn btn-sm" data-acc-edit-post="${esc(p.id)}">Düzenle</button>
                <button type="button" class="btn btn-sm" data-acc-del-post="${esc(p.id)}">Sil</button>
              </div>
            </div>`).join('')}</div>`
        : `<div class="acc-empty">Henüz topluluk paylaşımınız yok. <strong>Topluluk</strong> sayfasından ilk grafik veya rapor paylaşımınızı oluşturabilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-open-post]').forEach(btn => btn.addEventListener('click', () => {
        close();
        if (typeof I.navigate === 'function') I.navigate('community');
        if (I.communityBlog && typeof I.communityBlog.openPost === 'function') I.communityBlog.openPost(btn.dataset.accOpenPost);
      }));
      panel.querySelectorAll('[data-acc-edit-post]').forEach(btn => btn.addEventListener('click', () => {
        const post = storage.getPost(btn.dataset.accEditPost);
        close();
        if (typeof I.navigate === 'function') I.navigate('community');
        if (post && I.communityBlog && typeof I.communityBlog.openComposer === 'function') I.communityBlog.openComposer({ editPost: post });
      }));
      panel.querySelectorAll('[data-acc-del-post]').forEach(btn => btn.addEventListener('click', () => {
        try {
          storage.deletePost(btn.dataset.accDelPost);
          notify('Paylaşım silindi');
          render();
        } catch (err) {
          notify(err.message);
        }
      }));
    } else if (activeTab === 'fav-posts') {
      panel.innerHTML = favPosts.length
        ? `<div class="acc-list">${favPosts.map(f => `
            <div class="acc-list-item">
              <div class="acc-list-main">
                <span class="badge badge-primary">BLOG</span>
                <div><strong>${esc(f.title)}</strong><span>${esc(f.subtitle || '')}</span></div>
              </div>
              <div class="acc-list-actions">
                <button type="button" class="btn btn-sm btn-primary" data-acc-open-post="${esc(f.id)}">Aç</button>
                <button type="button" class="btn btn-sm" data-acc-unfav="post" data-acc-id="${esc(f.id)}">Kaldır</button>
              </div>
            </div>`).join('')}</div>`
        : `<div class="acc-empty">Henüz favori paylaşım eklenmedi.</div>`;
      panel.querySelectorAll('[data-acc-open-post]').forEach(btn => btn.addEventListener('click', () => {
        close();
        if (typeof I.navigate === 'function') I.navigate('community');
        if (I.communityBlog && typeof I.communityBlog.openPost === 'function') I.communityBlog.openPost(btn.dataset.accOpenPost);
      }));
      panel.querySelectorAll('[data-acc-unfav]').forEach(btn => btn.addEventListener('click', () => {
        storage.toggleFavorite('post', btn.dataset.accId);
        render();
      }));
    }
  }

  function renderCloudSettingsHtml(storage) {
    const cs = storage.getCloudStatus();
    const adapter = storage.getCloudAdapter();
    return `
      <div class="acc-subdrawer">
        <div class="acc-status-row" style="margin-bottom:8px;">
          <strong style="font-size:12.5px;">Bulut Eşitleme (İsteğe Bağlı · Supabase REST)</strong>
          <span class="badge ${cs.configured ? 'badge-ok' : 'badge-info'}">${esc(cs.label)}</span>
        </div>
        <p style="font-size:11.5px;color:var(--text-muted);margin:0 0 10px;">Yapılandırılmadığında sıfır dış ağ isteği atılır; tüm veriler tarayıcı içi IndexedDB'de kalır. Kendi Supabase projenizi bağlamak isterseniz URL ve Anon Key girin.</p>
        <div class="row-2" style="margin-bottom:8px;">
          <div class="field" style="margin:0;">
            <label for="accCloudUrl">Supabase Project URL</label>
            <input type="url" id="accCloudUrl" value="${esc(adapter.endpoint || '')}" placeholder="https://xxxx.supabase.co" />
          </div>
          <div class="field" style="margin:0;">
            <label for="accCloudKey">Anon Public Key</label>
            <input type="password" id="accCloudKey" value="${esc(adapter.anonKey || '')}" placeholder="eyJhbGci..." />
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-primary" id="btnCloudSave">Bağlantıyı Kaydet</button>
          <button type="button" class="btn btn-sm btn-teal" id="btnCloudPush" ${cs.configured ? '' : 'disabled'}>Buluta Yükle</button>
          <button type="button" class="btn btn-sm" id="btnCloudPull" ${cs.configured ? '' : 'disabled'}>Buluttan Al</button>
          ${cs.configured ? `<button type="button" class="btn btn-sm" id="btnCloudClear">Bağlantıyı Kaldır</button>` : ''}
        </div>
      </div>`;
  }

  function bindCloudSettings(container, storage) {
    const saveBtn = container.querySelector('#btnCloudSave');
    if (saveBtn) saveBtn.addEventListener('click', () => {
      const endpoint = (container.querySelector('#accCloudUrl')?.value || '').trim();
      const anonKey = (container.querySelector('#accCloudKey')?.value || '').trim();
      if (!endpoint || !anonKey) { notify('URL ve Anon Key alanlarını doldurun.'); return; }
      storage.configureCloudAdapter({ endpoint, anonKey });
      notify('Bulut adaptörü yapılandırıldı');
      render();
    });
    const clearBtn = container.querySelector('#btnCloudClear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      storage.configureCloudAdapter({});
      notify('Bulut bağlantısı kaldırıldı; yerel IndexedDB aktif');
      render();
    });
    const pushBtn = container.querySelector('#btnCloudPush');
    if (pushBtn) pushBtn.addEventListener('click', async () => {
      try {
        await storage.getCloudAdapter().syncUp(storage.exportArchiveObject());
        notify('Arşiv buluta yüklendi');
      } catch (err) {
        notify('Buluta yüklenemedi: ' + err.message);
      }
    });
    const pullBtn = container.querySelector('#btnCloudPull');
    if (pullBtn) pullBtn.addEventListener('click', async () => {
      try {
        const u = storage.getCurrentUser();
        const data = await storage.getCloudAdapter().syncDown(u ? u.username : 'default');
        if (!data) { notify('Bulutta kayıtlı arşiv bulunamadı'); return; }
        await storage.importArchiveJSON(data);
        notify('Bulut arşivi içe aktarıldı');
        render();
      } catch (err) {
        notify('Buluttan alınamadı: ' + err.message);
      }
    });
  }

  function renderSignedOutView(body, storage, I) {
    const st = storage.getStatus();
    const guestCount = st.counts.favorites + st.counts.reports + st.counts.media;
    const qs = storage.SECURITY_QUESTIONS || [];

    const errBanner = authError ? `<div class="acc-auth-error" role="alert">${esc(authError)}</div>` : '';
    let formHtml = '';

    if (authMode === 'signin') {
      formHtml = `
        <form id="accSignInForm" class="acc-auth-form" novalidate>
          <div class="field">
            <label for="accLoginId">Kullanıcı Adı veya Telefon Numarası</label>
            <input type="text" id="accLoginId" placeholder="@kullanici_adi veya 05XX XXX XX XX" autocomplete="username" />
          </div>
          <div class="field">
            <label for="accLoginPw">Şifre</label>
            <div class="acc-pw-wrap">
              <input type="password" id="accLoginPw" placeholder="Şifreniz" autocomplete="current-password" />
              <button type="button" class="acc-pw-eye" data-toggle-pw="accLoginPw">Göster</button>
            </div>
          </div>
          <div class="acc-form-row-inline">
            <label class="acc-check-label"><input type="checkbox" id="accLoginRemember" checked /> Oturumu açık tut</label>
            <button type="button" class="acc-link-btn" id="btnGotoForgot">Şifremi Unuttum?</button>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Giriş Yap</button>
        </form>`;
    } else if (authMode === 'register') {
      formHtml = `
        <form id="accRegisterForm" class="acc-auth-form" novalidate>
          <div class="row-2">
            <div class="field">
              <label for="accRegFirst">Ad</label>
              <input type="text" id="accRegFirst" placeholder="Ör. Deniz" autocomplete="given-name" />
            </div>
            <div class="field">
              <label for="accRegLast">Soyad</label>
              <input type="text" id="accRegLast" placeholder="Ör. Yılmaz" autocomplete="family-name" />
            </div>
          </div>
          <div class="row-2">
            <div class="field">
              <label for="accRegUser">Kullanıcı Adı (Benzersiz)</label>
              <input type="text" id="accRegUser" placeholder="deniz_yilmaz" autocomplete="username" />
              <div class="acc-field-hint" id="accRegUserHint">3–24 karakter: a-z, 0-9, nokta ve alt çizgi</div>
            </div>
            <div class="field">
              <label for="accRegPhone">Telefon Numarası</label>
              <input type="tel" id="accRegPhone" placeholder="05XX XXX XX XX" autocomplete="tel" />
              <div class="acc-field-hint">Hiçbir zaman herkese açık paylaşılmaz.</div>
            </div>
          </div>
          <label class="acc-privacy-box">
            <input type="checkbox" id="accRegHideName" checked />
            <span><strong>Gerçek adımı gizle</strong> — Blog paylaşımlarında ve yorumlarda yalnızca <code>@kullanici_adi</code> görünsün.</span>
          </label>
          <div class="field">
            <label for="accRegInst">Kurum / Bölüm (İsteğe Bağlı)</label>
            <input type="text" id="accRegInst" placeholder="Hacettepe Üniversitesi · İstatistik Bölümü" />
          </div>
          <div class="row-2">
            <div class="field">
              <label for="accRegPw">Şifre</label>
              <div class="acc-pw-wrap">
                <input type="password" id="accRegPw" placeholder="En az 8 karakter, harf + rakam" autocomplete="new-password" />
                <button type="button" class="acc-pw-eye" data-toggle-pw="accRegPw">Göster</button>
              </div>
            </div>
            <div class="field">
              <label for="accRegPw2">Şifre Tekrar</label>
              <div class="acc-pw-wrap">
                <input type="password" id="accRegPw2" placeholder="Şifrenizi tekrar girin" autocomplete="new-password" />
                <button type="button" class="acc-pw-eye" data-toggle-pw="accRegPw2">Göster</button>
              </div>
            </div>
          </div>
          ${renderPwMeterHtml('accRegPw')}
          <div class="row-2" style="margin-top:8px;">
            <div class="field">
              <label for="accRegSecQ">Güvenlik Sorusu (Şifre Kurtarma)</label>
              <select id="accRegSecQ">${qs.map(q => `<option value="${esc(q.id)}">${esc(q.text)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label for="accRegSecA">Güvenlik Yanıtı</label>
              <input type="text" id="accRegSecA" placeholder="Kısa ve hatırlayacağınız yanıt" />
            </div>
          </div>
          ${guestCount > 0 ? `<label class="acc-check-label" style="margin:6px 0 10px;"><input type="checkbox" id="accRegMigrate" checked /> Mevcut misafir arşivimi (${st.counts.favorites} favori, ${st.counts.reports} rapor, ${st.counts.media} görsel) yeni hesabıma aktar</label>` : ''}
          <button type="submit" class="btn btn-primary btn-block">Üye Ol ve Kurtarma Kodunu Oluştur</button>
        </form>`;
    } else {
      formHtml = `
        <div class="acc-auth-form">
          <div class="field">
            <label for="accForgotUser">Kullanıcı Adınız</label>
            <div style="display:flex;gap:8px;">
              <input type="text" id="accForgotUser" value="${esc(forgotChallenge ? forgotChallenge.username : '')}" placeholder="@kullanici_adi" style="flex:1;" />
              <button type="button" class="btn btn-sm btn-teal" id="btnFindForgotUser">Hesabı Bul</button>
            </div>
          </div>
          ${forgotChallenge ? `
            <div class="acc-method-switch">
              <button type="button" class="k-pill ${forgotMethod === 'code' ? 'active' : ''}" data-forgot-method="code">1. Kurtarma Kodu</button>
              <button type="button" class="k-pill ${forgotMethod === 'phone_question' ? 'active' : ''}" data-forgot-method="phone_question">2. Telefon + Güvenlik Sorusu</button>
            </div>
            <form id="accForgotResetForm" novalidate>
              ${forgotMethod === 'code' ? `
                <div class="field">
                  <label for="accForgotCode">Kayıt Kurtarma Kodu (KMGZ-XXXX-XXXX)</label>
                  <input type="text" id="accForgotCode" placeholder="KMGZ-XXXX-XXXX" />
                </div>` : `
                <div class="field">
                  <label for="accForgotPhone">Kayıtlı Telefon Numarası (İpucu: ${esc(forgotChallenge.maskedPhone)})</label>
                  <input type="tel" id="accForgotPhone" placeholder="05XX XXX XX XX" />
                </div>
                <div class="field">
                  <label for="accForgotAns">${esc(forgotChallenge.questionText)}</label>
                  <input type="text" id="accForgotAns" placeholder="Güvenlik sorusu yanıtınız" />
                </div>`}
              <div class="row-2">
                <div class="field">
                  <label for="accForgotNewPw">Yeni Şifre</label>
                  <div class="acc-pw-wrap">
                    <input type="password" id="accForgotNewPw" placeholder="En az 8 karakter" autocomplete="new-password" />
                    <button type="button" class="acc-pw-eye" data-toggle-pw="accForgotNewPw">Göster</button>
                  </div>
                </div>
                <div class="field">
                  <label for="accForgotNewPw2">Yeni Şifre Tekrar</label>
                  <div class="acc-pw-wrap">
                    <input type="password" id="accForgotNewPw2" placeholder="Tekrar girin" autocomplete="new-password" />
                    <button type="button" class="acc-pw-eye" data-toggle-pw="accForgotNewPw2">Göster</button>
                  </div>
                </div>
              </div>
              ${renderPwMeterHtml('accForgotPw')}
              <button type="submit" class="btn btn-primary btn-block" style="margin-top:8px;">Şifremi Sıfırla</button>
            </form>` : `<p style="font-size:12px;color:var(--text-muted);margin:4px 0 0;">Önce kullanıcı adınızı girip <strong>Hesabı Bul</strong> düğmesine basın. Kayıtta aldığınız kurtarma kodu veya telefon + güvenlik sorusuyla şifrenizi yenileyebilirsiniz.</p>`}
        </div>`;
    }

    body.innerHTML = `
      <div class="acc-profile-card">
        <div class="acc-status-row">
          <span class="badge badge-primary">${esc(st.driver)} Aktif · ${esc(st.cloud.label)}</span>
          <span style="font-size:11.5px;color:var(--text-muted);">Şifreler PBKDF2/SHA-256 karma ile saklanır</span>
        </div>
        <div class="acc-auth-tabs" role="tablist">
          <button type="button" class="tab-btn ${authMode === 'signin' ? 'active' : ''}" data-auth-mode="signin">Giriş Yap</button>
          <button type="button" class="tab-btn ${authMode === 'register' ? 'active' : ''}" data-auth-mode="register">Üye Ol</button>
          <button type="button" class="tab-btn ${authMode === 'forgot' ? 'active' : ''}" data-auth-mode="forgot">Şifremi Unuttum</button>
        </div>
        ${errBanner}
        ${formHtml}
      </div>
      <details class="acc-guest-details" ${guestCount > 0 ? '' : ''}>
        <summary>Misafir Arşivi (${st.counts.favorites} favori · ${st.counts.reports} rapor · ${st.counts.media} görsel) — Yedek &amp; Önizleme</summary>
        <div style="margin-top:12px;">
          <div class="acc-archive-bar" style="border-top:none;padding-top:0;margin-top:0;margin-bottom:10px;">
            <button type="button" class="btn btn-sm btn-teal" id="btnAccExport">.kamgouz.json Dışa Aktar</button>
            <button type="button" class="btn btn-sm" id="btnAccImport">.kamgouz.json İçe Aktar</button>
            <input type="file" id="accImportInput" accept=".json,.kamgouz.json,application/json" hidden />
          </div>
          <nav class="tabs" id="accTabs" role="tablist" style="margin-bottom:12px;"></nav>
          <div id="accTabContent"></div>
        </div>
      </details>`;

    bindPwToggle(body);

    body.querySelectorAll('[data-auth-mode]').forEach(btn => btn.addEventListener('click', () => {
      authMode = btn.dataset.authMode;
      authError = '';
      render();
    }));
    const gotoForgot = body.querySelector('#btnGotoForgot');
    if (gotoForgot) gotoForgot.addEventListener('click', () => { authMode = 'forgot'; authError = ''; render(); });

    const signInForm = body.querySelector('#accSignInForm');
    if (signInForm) signInForm.addEventListener('submit', async e => {
      e.preventDefault();
      authError = '';
      try {
        const res = await storage.signInUser({
          identifier: body.querySelector('#accLoginId').value,
          password: body.querySelector('#accLoginPw').value,
          rememberMe: body.querySelector('#accLoginRemember').checked
        });
        syncTopbarButton();
        notify(`Hoş geldiniz, @${res.user.username}`);
        const cb = onAuthSuccess;
        onAuthSuccess = null;
        if (typeof cb === 'function') { close(); cb(); }
        else render();
      } catch (err) {
        authError = err.message;
        render();
      }
    });

    const regForm = body.querySelector('#accRegisterForm');
    if (regForm) {
      const firstIn = body.querySelector('#accRegFirst');
      const lastIn = body.querySelector('#accRegLast');
      const userIn = body.querySelector('#accRegUser');
      const userHint = body.querySelector('#accRegUserHint');
      const phoneIn = body.querySelector('#accRegPhone');
      const pwIn = body.querySelector('#accRegPw');

      const checkUsernameLive = () => {
        if (!userIn || !userHint) return;
        const val = userIn.value.trim();
        if (!val) {
          userHint.className = 'acc-field-hint';
          userHint.textContent = '3–24 karakter: a-z, 0-9, nokta ve alt çizgi';
          return;
        }
        const chk = storage.validateUsername(val);
        if (chk.ok) {
          userHint.className = 'acc-field-hint ok';
          userHint.textContent = `@${chk.value} kullanılabilir`;
        } else {
          userHint.className = 'acc-field-hint err';
          const sugHtml = (chk.suggestions || []).map(s =>
            ` <button type="button" class="acc-sug-chip" data-use-uname="${esc(s)}">@${esc(s)}</button>`
          ).join('');
          userHint.innerHTML = `${esc(chk.error)}${sugHtml}`;
          userHint.querySelectorAll('[data-use-uname]').forEach(ch => ch.addEventListener('click', () => {
            userIn.value = ch.dataset.useUname;
            checkUsernameLive();
          }));
        }
      };

      const checkPwLive = () => updatePwMeter('accRegPw', pwIn.value, {
        username: userIn.value, firstName: firstIn.value, lastName: lastIn.value, phone: phoneIn.value
      });

      userIn.addEventListener('input', () => { checkUsernameLive(); checkPwLive(); });
      pwIn.addEventListener('input', checkPwLive);
      firstIn.addEventListener('input', checkPwLive);
      lastIn.addEventListener('input', checkPwLive);
      phoneIn.addEventListener('input', checkPwLive);

      regForm.addEventListener('submit', async e => {
        e.preventDefault();
        authError = '';
        try {
          const migEl = body.querySelector('#accRegMigrate');
          const res = await storage.registerUser({
            firstName: firstIn.value,
            lastName: lastIn.value,
            username: userIn.value,
            phone: phoneIn.value,
            showRealName: !body.querySelector('#accRegHideName').checked,
            institution: body.querySelector('#accRegInst').value,
            password: pwIn.value,
            passwordConfirm: body.querySelector('#accRegPw2').value,
            securityQuestionId: body.querySelector('#accRegSecQ').value,
            securityAnswer: body.querySelector('#accRegSecA').value,
            migrateGuestData: migEl ? migEl.checked : true
          });
          syncTopbarButton();
          pendingRecoveryCode = res.recoveryCode;
          pendingRecoveryTitle = `Hoş geldiniz @${res.user.username} — Kurtarma Kodunuzu Kaydedin`;
          notify(`Üyelik oluşturuldu: @${res.user.username}`);
          render();
        } catch (err) {
          authError = err.message;
          render();
        }
      });
    }

    const findForgotBtn = body.querySelector('#btnFindForgotUser');
    if (findForgotBtn) findForgotBtn.addEventListener('click', () => {
      const uname = (body.querySelector('#accForgotUser')?.value || '').trim();
      const ch = storage.getRecoveryChallenge(uname);
      if (!ch.ok) { forgotChallenge = null; authError = ch.error; }
      else { forgotChallenge = ch; authError = ''; }
      render();
    });
    body.querySelectorAll('[data-forgot-method]').forEach(btn => btn.addEventListener('click', () => {
      forgotMethod = btn.dataset.forgotMethod;
      authError = '';
      render();
    }));
    const forgotResetForm = body.querySelector('#accForgotResetForm');
    if (forgotResetForm && forgotChallenge) {
      const npw = body.querySelector('#accForgotNewPw');
      npw.addEventListener('input', () => updatePwMeter('accForgotPw', npw.value, { username: forgotChallenge.username }));
      forgotResetForm.addEventListener('submit', async e => {
        e.preventDefault();
        authError = '';
        try {
          const res = await storage.resetPasswordWithRecovery({
            username: forgotChallenge.username,
            method: forgotMethod,
            recoveryCode: body.querySelector('#accForgotCode')?.value || '',
            phone: body.querySelector('#accForgotPhone')?.value || '',
            securityAnswer: body.querySelector('#accForgotAns')?.value || '',
            newPassword: npw.value,
            newPasswordConfirm: body.querySelector('#accForgotNewPw2').value
          });
          pendingRecoveryCode = res.recoveryCode;
          pendingRecoveryTitle = 'Şifreniz Sıfırlandı — Yeni Kurtarma Kodunuz';
          forgotChallenge = null;
          authMode = 'signin';
          notify('Şifreniz başarıyla yenilendi');
          render();
        } catch (err) {
          authError = err.message;
          render();
        }
      });
    }

    bindArchiveButtons(body, storage);
    renderTabsAndContent(body, storage, I);
  }

  function renderSignedInView(body, storage, I, user) {
    const st = storage.getStatus();
    const initial = (user.firstName || user.username || 'U').charAt(0).toLocaleUpperCase('tr');

    body.innerHTML = `
      <div class="acc-profile-card">
        <div class="acc-user-hero">
          <div class="acc-avatar-lg">${esc(initial)}</div>
          <div class="acc-user-meta">
            <strong>${esc(user.fullName || user.username)} <span class="badge badge-primary">@${esc(user.username)}</span></strong>
            <span>Yayın Kimliği: <b>${esc(user.publicAuthorLabel)}</b> · Telefon: ${esc(user.maskedPhone)}</span>
            <span>${esc(user.institution || 'Kurum belirtilmedi')}</span>
          </div>
          <button type="button" class="btn btn-sm" id="btnAccSignOut">Çıkış Yap</button>
        </div>
        <div class="acc-status-row" style="margin-top:10px;margin-bottom:0;">
          <span class="badge badge-info">${esc(st.driver)} · ${esc(st.cloud.label)}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${showProfileEditor ? 'btn-primary' : ''}" id="btnToggleProfEdit">${showProfileEditor ? 'Düzenlemeyi Kapat' : 'Profili & Şifreyi Düzenle'}</button>
            <button type="button" class="btn btn-sm ${showCloudDrawer ? 'btn-teal' : ''}" id="btnToggleCloud">Bulut Eşitleme</button>
          </div>
        </div>
        ${showProfileEditor ? `
          <div class="acc-subdrawer">
            <h4 style="margin:0 0 10px;font-size:13px;">Profil Bilgileri ve Gizlilik</h4>
            <div class="row-2" style="margin-bottom:8px;">
              <div class="field" style="margin:0;"><label for="accEditFirst">Ad</label><input type="text" id="accEditFirst" value="${esc(user.firstName)}" /></div>
              <div class="field" style="margin:0;"><label for="accEditLast">Soyad</label><input type="text" id="accEditLast" value="${esc(user.lastName)}" /></div>
            </div>
            <div class="row-2" style="margin-bottom:8px;">
              <div class="field" style="margin:0;"><label for="accEditUser">Kullanıcı Adı</label><input type="text" id="accEditUser" value="${esc(user.username)}" /></div>
              <div class="field" style="margin:0;"><label for="accEditPhone">Yeni Telefon (İsteğe Bağlı)</label><input type="tel" id="accEditPhone" placeholder="Değiştirmek için girin (${esc(user.maskedPhone)})" /></div>
            </div>
            <div class="field" style="margin-bottom:8px;"><label for="accEditInst">Kurum / Bölüm</label><input type="text" id="accEditInst" value="${esc(user.institution)}" /></div>
            <div class="field" style="margin-bottom:8px;"><label for="accEditBio">Kısa Biyografi</label><input type="text" id="accEditBio" value="${esc(user.bio)}" placeholder="İlgi alanları (ör. biyoistatistik, zaman serisi)" /></div>
            <label class="acc-privacy-box" style="margin-bottom:10px;">
              <input type="checkbox" id="accEditHideName" ${user.showRealName ? '' : 'checked'} />
              <span><strong>Gerçek adımı gizle</strong> — Blogda yalnızca <code>@${esc(user.username)}</code> görünsün.</span>
            </label>
            <button type="button" class="btn btn-sm btn-primary" id="btnAccSaveProfile">Profili Güncelle</button>

            <hr style="border:none;border-top:1px solid var(--border-subtle);margin:14px 0;" />
            <h4 style="margin:0 0 8px;font-size:13px;">Şifre Değiştir &amp; Kurtarma Kodu Yenile</h4>
            <div class="row-2" style="margin-bottom:8px;">
              <div class="field" style="margin:0;"><label for="accCurPw">Mevcut Şifre</label><input type="password" id="accCurPw" placeholder="Mevcut şifreniz" /></div>
              <div class="field" style="margin:0;"><label for="accNewPw">Yeni Şifre</label><input type="password" id="accNewPw" placeholder="En az 8 karakter, harf + rakam" /></div>
            </div>
            <div class="field" style="margin-bottom:8px;"><label for="accNewPw2">Yeni Şifre Tekrar</label><input type="password" id="accNewPw2" placeholder="Yeni şifre tekrar" /></div>
            ${renderPwMeterHtml('accChgPw')}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <button type="button" class="btn btn-sm btn-teal" id="btnAccChangePw">Şifreyi Güncelle</button>
              <button type="button" class="btn btn-sm" id="btnAccRegenCode">Yeni Kurtarma Kodu Üret</button>
            </div>
          </div>` : ''}
        ${showCloudDrawer ? renderCloudSettingsHtml(storage) : ''}
        <div class="acc-archive-bar">
          <button type="button" class="btn btn-sm btn-teal" id="btnAccExport">.kamgouz.json Dışa Aktar</button>
          <button type="button" class="btn btn-sm" id="btnAccImport">.kamgouz.json İçe Aktar</button>
          <input type="file" id="accImportInput" accept=".json,.kamgouz.json,application/json" hidden />
        </div>
      </div>
      <nav class="tabs" id="accTabs" role="tablist" style="margin-bottom:12px;"></nav>
      <div id="accTabContent"></div>`;

    body.querySelector('#btnAccSignOut').addEventListener('click', () => {
      storage.signOutUser();
      showProfileEditor = false;
      showCloudDrawer = false;
      authMode = 'signin';
      authError = '';
      syncTopbarButton();
      notify('Oturum kapatıldı');
      render();
    });
    body.querySelector('#btnToggleProfEdit').addEventListener('click', () => { showProfileEditor = !showProfileEditor; render(); });
    body.querySelector('#btnToggleCloud').addEventListener('click', () => { showCloudDrawer = !showCloudDrawer; render(); });

    const saveProf = body.querySelector('#btnAccSaveProfile');
    if (saveProf) saveProf.addEventListener('click', async () => {
      try {
        await storage.updateUserProfile({
          firstName: body.querySelector('#accEditFirst').value,
          lastName: body.querySelector('#accEditLast').value,
          username: body.querySelector('#accEditUser').value,
          phone: body.querySelector('#accEditPhone').value,
          institution: body.querySelector('#accEditInst').value,
          bio: body.querySelector('#accEditBio').value,
          showRealName: !body.querySelector('#accEditHideName').checked
        });
        syncTopbarButton();
        notify('Profil ve gizlilik ayarları güncellendi');
        render();
      } catch (err) {
        notify('Hata: ' + err.message);
      }
    });

    const newPwIn = body.querySelector('#accNewPw');
    if (newPwIn) newPwIn.addEventListener('input', () => updatePwMeter('accChgPw', newPwIn.value, {
      username: user.username, firstName: user.firstName, lastName: user.lastName
    }));
    const chgBtn = body.querySelector('#btnAccChangePw');
    if (chgBtn) chgBtn.addEventListener('click', async () => {
      try {
        await storage.changePassword({
          currentPassword: body.querySelector('#accCurPw').value,
          newPassword: body.querySelector('#accNewPw').value,
          newPasswordConfirm: body.querySelector('#accNewPw2').value
        });
        notify('Şifreniz güncellendi');
        body.querySelector('#accCurPw').value = '';
        body.querySelector('#accNewPw').value = '';
        body.querySelector('#accNewPw2').value = '';
      } catch (err) {
        notify('Hata: ' + err.message);
      }
    });
    const regenBtn = body.querySelector('#btnAccRegenCode');
    if (regenBtn) regenBtn.addEventListener('click', async () => {
      try {
        const res = await storage.regenerateRecoveryCode(body.querySelector('#accCurPw').value);
        pendingRecoveryCode = res.recoveryCode;
        pendingRecoveryTitle = 'Yeni Kurtarma Kodunuz Üretildi';
        render();
      } catch (err) {
        notify('Önce mevcut şifrenizi girin: ' + err.message);
      }
    });

    if (showCloudDrawer) bindCloudSettings(body, storage);
    bindArchiveButtons(body, storage);
    renderTabsAndContent(body, storage, I);
  }

  function bindArchiveButtons(container, storage) {
    const expBtn = container.querySelector('#btnAccExport');
    if (expBtn) expBtn.addEventListener('click', () => {
      const json = storage.exportArchiveJSON();
      const stamp = new Date().toISOString().slice(0, 10);
      downloadFile(json, `kamgouz-arsiv-${stamp}.kamgouz.json`, 'application/json;charset=utf-8');
      notify('Arşiv dışa aktarıldı (.kamgouz.json)');
    });
    const impBtn = container.querySelector('#btnAccImport');
    const impIn = container.querySelector('#accImportInput');
    if (impBtn && impIn) {
      impBtn.addEventListener('click', () => impIn.click());
      impIn.addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const text = await f.text();
          const res = await storage.importArchiveJSON(text);
          render();
          notify(`Arşiv yüklendi: ${res.favorites} favori, ${res.reports} rapor, ${res.media} görsel`);
        } catch (err) {
          notify('Arşiv içe aktarılamadı: ' + err.message);
        } finally {
          impIn.value = '';
        }
      });
    }
  }

  function render() {
    const { I, storage, modal, body } = getRefs();
    if (!modal || !storage || !body) return;
    syncTopbarButton();
    if (pendingRecoveryCode) {
      renderRecoveryBox(body);
      return;
    }
    const user = storage.getCurrentUser();
    if (user) renderSignedInView(body, storage, I, user);
    else renderSignedOutView(body, storage, I);
  }

  function open(tab) {
    if (!initialized) init();
    if (tab) activeTab = tab;
    const { modal } = getRefs();
    if (!modal) return;
    authError = '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    render();
  }

  function openAuth(mode, callback) {
    if (!initialized) init();
    authMode = ['signin', 'register', 'forgot'].includes(mode) ? mode : 'signin';
    authError = '';
    onAuthSuccess = typeof callback === 'function' ? callback : null;
    open();
  }

  function close() {
    const { modal } = getRefs();
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function init() {
    if (initialized) return;
    initialized = true;
    const { modal, storage } = getRefs();
    if (!modal || !storage) return;

    modal.addEventListener('click', e => {
      if (e.target === modal) close();
    });
    const closeBtn = modal.querySelector('#closeAccountModal');
    if (closeBtn) closeBtn.addEventListener('click', close);

    window.addEventListener('kamgouz:storage-changed', () => {
      syncTopbarButton();
      if (modal.classList.contains('open')) render();
    });
    syncTopbarButton();
  }

  return { init, open, openAuth, close, render, syncTopbarButton };
});
