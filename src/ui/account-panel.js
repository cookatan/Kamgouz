/* ============================================================================
 * Kamgouz — Hesabım Paneli (v6.0 Faz 3)
 * ----------------------------------------------------------------------------
 * - Yerel profil düzenleme + LocalIndexedDBDriver / CloudAuthAdapter durumu
 * - .kamgouz.json arşiv dışa ve içe aktarma
 * - 4 Sekme: Favori Grafiklerim, Favori Promptlarım, Kayıtlı Raporlarım,
 *   Ürettiğim Görseller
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
  let initialized = false;

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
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

  function render() {
    const { I, storage, modal } = getRefs();
    if (!modal || !storage) return;

    const st = storage.getStatus();
    const prof = storage.getProfile();
    const statusEl = modal.querySelector('#accDriverBadge');
    if (statusEl) {
      statusEl.textContent = `${st.driver} Aktif · ${st.cloud.label}`;
    }
    const nameIn = modal.querySelector('#accProfileName');
    const instIn = modal.querySelector('#accProfileInst');
    if (nameIn && document.activeElement !== nameIn) nameIn.value = prof.name || '';
    if (instIn && document.activeElement !== instIn) instIn.value = prof.institution || '';

    const favCharts = storage.listFavorites('chart');
    const favEdu = storage.listFavorites('education');
    const favPrompts = storage.listFavorites('prompt');
    const reports = storage.listReports();
    const media = storage.listMedia();

    const tabsEl = modal.querySelector('#accTabs');
    if (tabsEl) {
      const tabDefs = [
        { id: 'fav-charts', label: `Favori Grafiklerim (${favCharts.length + favEdu.length})` },
        { id: 'fav-prompts', label: `Favori Promptlarım (${favPrompts.length})` },
        { id: 'reports', label: `Kayıtlı Raporlarım (${reports.length})` },
        { id: 'media', label: `Ürettiğim Görseller (${media.length})` }
      ];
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

    const panel = modal.querySelector('#accTabContent');
    if (!panel) return;

    if (activeTab === 'fav-charts') {
      const chartRows = favCharts.map(f => `
        <div class="acc-list-item">
          <div class="acc-list-main">
            <span class="badge badge-primary">D3 GRAFİK</span>
            <div>
              <strong>${esc(f.title)}</strong>
              <span>${esc(f.subtitle || f.id)}</span>
            </div>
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
            <div>
              <strong>${esc(f.title)}</strong>
              <span>${esc(f.subtitle || f.id)}</span>
            </div>
          </div>
          <div class="acc-list-actions">
            <button type="button" class="btn btn-sm btn-primary" data-acc-open-edu="${esc(f.id)}">Modülü Aç</button>
            <button type="button" class="btn btn-sm" data-acc-unfav="education" data-acc-id="${esc(f.id)}">Kaldır</button>
          </div>
        </div>`).join('');

      panel.innerHTML = (chartRows || eduRows)
        ? `<div class="acc-list">${chartRows}${eduRows}</div>`
        : `<div class="acc-empty">Henüz favori grafik veya eğitim modülü eklenmedi. Grafikler veya Eğitim sayfasındaki <strong>☆</strong> simgesiyle kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-open-chart]').forEach(btn => {
        btn.addEventListener('click', () => {
          close();
          if (typeof I.navigate === 'function') I.navigate('charts');
          if (I.chartsGallery && typeof I.chartsGallery.openChart === 'function') I.chartsGallery.openChart(btn.dataset.accOpenChart);
        });
      });
      panel.querySelectorAll('[data-acc-open-edu]').forEach(btn => {
        btn.addEventListener('click', () => {
          close();
          if (typeof I.navigate === 'function') I.navigate('education', { moduleId: btn.dataset.accOpenEdu });
        });
      });
      panel.querySelectorAll('[data-acc-unfav]').forEach(btn => {
        btn.addEventListener('click', () => {
          storage.toggleFavorite(btn.dataset.accUnfav, btn.dataset.accId);
          render();
        });
      });
    } else if (activeTab === 'fav-prompts') {
      const promptData = (I.prismindPromptsData && I.prismindPromptsData.PROMPTS) || [];
      panel.innerHTML = favPrompts.length
        ? `<div class="acc-list">${favPrompts.map(f => {
            const pm = promptData.find(x => x.id === f.id);
            return `
              <div class="acc-list-item">
                <div class="acc-list-main">
                  <span class="badge badge-primary">${esc(pm ? pm.code : 'PROMPT')}</span>
                  <div>
                    <strong>${esc(f.title)}</strong>
                    <span>${esc(pm ? pm.desc : (f.subtitle || f.id))}</span>
                  </div>
                </div>
                <div class="acc-list-actions">
                  ${pm ? `<button type="button" class="btn btn-sm" data-acc-copy-pm="${esc(pm.id)}">Kopyala</button>` : ''}
                  <button type="button" class="btn btn-sm btn-primary" data-acc-open-pm="${esc(f.id)}">Aç</button>
                  <button type="button" class="btn btn-sm" data-acc-unfav="prompt" data-acc-id="${esc(f.id)}">Kaldır</button>
                </div>
              </div>`;
          }).join('')}</div>`
        : `<div class="acc-empty">Henüz favori prompt eklenmedi. 50 /kod galerisindeki <strong>☆</strong> simgesiyle kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-copy-pm]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pm = promptData.find(x => x.id === btn.dataset.accCopyPm);
          if (pm && navigator.clipboard) {
            navigator.clipboard.writeText(pm.prompt);
            notify(`${pm.code} prompt kopyalandı`);
          }
        });
      });
      panel.querySelectorAll('[data-acc-open-pm]').forEach(btn => {
        btn.addEventListener('click', () => {
          close();
          if (typeof I.navigate === 'function') I.navigate('prompts');
          if (I.promptsGallery && typeof I.promptsGallery.openPrompt === 'function') I.promptsGallery.openPrompt(btn.dataset.accOpenPm);
        });
      });
      panel.querySelectorAll('[data-acc-unfav]').forEach(btn => {
        btn.addEventListener('click', () => {
          storage.toggleFavorite('prompt', btn.dataset.accId);
          render();
        });
      });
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
                <button type="button" class="btn btn-sm btn-primary" data-acc-open-rpt="${esc(r.id)}">Raporu Aç</button>
                <button type="button" class="btn btn-sm" data-acc-dl-html="${esc(r.id)}">HTML</button>
                <button type="button" class="btn btn-sm" data-acc-dl-doc="${esc(r.id)}">Word</button>
                <button type="button" class="btn btn-sm" data-acc-del-rpt="${esc(r.id)}">Sil</button>
              </div>
            </div>`).join('')}</div>`
        : `<div class="acc-empty">Henüz kayıtlı rapor yok. Raporlama sayfasındaki <strong>Arşive Kaydet</strong> düğmesiyle çalışmanızı tarayıcı içine kaydedebilirsiniz.</div>`;

      panel.querySelectorAll('[data-acc-open-rpt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rec = storage.getReport(btn.dataset.accOpenRpt);
          if (rec && typeof I.reopenSavedReport === 'function') {
            close();
            I.reopenSavedReport(rec);
          }
        });
      });
      panel.querySelectorAll('[data-acc-dl-html]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rec = storage.getReport(btn.dataset.accDlHtml);
          if (rec && typeof I.exportSavedReportHTML === 'function') I.exportSavedReportHTML(rec);
        });
      });
      panel.querySelectorAll('[data-acc-dl-doc]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rec = storage.getReport(btn.dataset.accDlDoc);
          if (rec && typeof I.exportSavedReportWord === 'function') I.exportSavedReportWord(rec);
        });
      });
      panel.querySelectorAll('[data-acc-del-rpt]').forEach(btn => {
        btn.addEventListener('click', () => {
          storage.deleteReport(btn.dataset.accDelRpt);
          render();
          notify('Kayıtlı rapor silindi');
        });
      });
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
          : `<div class="acc-empty" style="margin-top:12px;">Henüz kişisel görsel eklenmedi. Yukarıdan görsel yükleyerek arşivleyebilirsiniz.</div>`}
      `;

      const fileIn = panel.querySelector('#accMediaFile');
      if (fileIn) {
        fileIn.addEventListener('change', async e => {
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
      }
      panel.querySelectorAll('[data-acc-dl-med]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = storage.listMedia().find(x => x.id === btn.dataset.accDlMed);
          if (!m) return;
          const a = document.createElement('a');
          a.href = m.dataUrl;
          a.download = `${m.title.toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '_') || 'kamgouz_gorsel'}.jpg`;
          a.click();
        });
      });
      panel.querySelectorAll('[data-acc-del-med]').forEach(btn => {
        btn.addEventListener('click', () => {
          storage.deleteMedia(btn.dataset.accDelMed);
          render();
          notify('Görsel silindi');
        });
      });
    }
  }

  function open(tab) {
    if (!initialized) init();
    if (tab) activeTab = tab;
    const { modal } = getRefs();
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    render();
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

    const saveProfBtn = modal.querySelector('#btnAccSaveProfile');
    if (saveProfBtn) {
      saveProfBtn.addEventListener('click', () => {
        const name = (modal.querySelector('#accProfileName')?.value || '').trim();
        const inst = (modal.querySelector('#accProfileInst')?.value || '').trim();
        storage.saveProfile({ name, institution: inst });
        notify('Profil kaydedildi');
      });
    }

    const expBtn = modal.querySelector('#btnAccExport');
    if (expBtn) {
      expBtn.addEventListener('click', () => {
        const json = storage.exportArchiveJSON();
        const stamp = new Date().toISOString().slice(0, 10);
        downloadFile(json, `kamgouz-arsiv-${stamp}.kamgouz.json`, 'application/json;charset=utf-8');
        notify('Arşiv dışa aktarıldı (.kamgouz.json)');
      });
    }

    const impBtn = modal.querySelector('#btnAccImport');
    const impIn = modal.querySelector('#accImportInput');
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

    window.addEventListener('kamgouz:storage-changed', () => {
      if (modal.classList.contains('open')) render();
    });
  }

  return { init, open, close, render };
});
