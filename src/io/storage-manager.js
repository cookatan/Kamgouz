/* ============================================================================
 * Kamgouz — Birleşik Sunucusuz Kayıt Motoru (v6.0 Faz 3)
 * ----------------------------------------------------------------------------
 * - Varsayılan sürücü: LocalIndexedDBDriver (`kamgouz_v6_db`, 4 object store:
 *   profile, favorites, reports, media) + anlık senkron okuma önbelleği.
 * - `indexedDB` desteklenmeyen ortamlarda bellek/localStorage yedeğine düşer.
 * - Gelecekte Supabase vb. bağlamak için hazır CloudAuthAdapter soketi sunar.
 * - `.kamgouz.json` arşiv dışa / içe aktarma desteği içerir.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.storage = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DB_NAME = 'kamgouz_v6_db';
  const DB_VERSION = 1;
  const STORES = ['profile', 'favorites', 'reports', 'media'];
  const LS_BACKUP_KEY = 'kamgouz-v6-archive-cache';

  const DEFAULT_PROFILE = {
    name: 'Araştırmacı / Öğrenci',
    institution: 'Hacettepe Üniversitesi · İstatistik Bölümü',
    updatedAt: null
  };

  /* --------------------------------------------------------------------------
   * CloudAuthAdapter Soketi (Supabase / REST / Bulut Tak-Çıkar Arayüzü)
   * ------------------------------------------------------------------------ */
  class CloudAuthAdapter {
    constructor(opts) {
      opts = opts || {};
      this.provider = opts.provider || 'ready-socket';
      this.endpoint = opts.endpoint || '';
      this.anonKey = opts.anonKey || '';
      this.user = null;
      this.configured = Boolean(opts.configured && this.endpoint);
    }
    configure(opts) {
      opts = opts || {};
      if (opts.provider) this.provider = opts.provider;
      if (opts.endpoint !== undefined) this.endpoint = String(opts.endpoint || '');
      if (opts.anonKey !== undefined) this.anonKey = String(opts.anonKey || '');
      this.configured = Boolean(this.endpoint);
      return this.getStatus();
    }
    isConfigured() {
      return this.configured;
    }
    getStatus() {
      return {
        provider: this.provider,
        configured: this.configured,
        signedIn: Boolean(this.user),
        user: this.user,
        label: this.configured
          ? `${this.provider} bağlı${this.user ? ` (${this.user.email || 'oturum açık'})` : ''}`
          : 'CloudAuthAdapter Hazır'
      };
    }
    async signIn() {
      if (!this.configured) {
        throw new Error('Bulut sağlayıcısı henüz yapılandırılmadı. Verileriniz tarayıcı içi IndexedDB üzerinde güvenle saklanıyor.');
      }
      return { ok: false, message: 'Sağlayıcı signIn() metodu uygulanmadı.' };
    }
    async signOut() {
      this.user = null;
      return { ok: true };
    }
    async syncUp(/* archiveObj */) {
      if (!this.configured) return { ok: false, skipped: true };
      return { ok: false, skipped: true };
    }
    async syncDown() {
      if (!this.configured) return null;
      return null;
    }
  }

  /* --------------------------------------------------------------------------
   * LocalIndexedDBDriver + InMemory / localStorage Fallback
   * ------------------------------------------------------------------------ */
  function createDefaultCache() {
    return {
      profile: Object.assign({}, DEFAULT_PROFILE),
      favorites: {}, // key: `${type}:${id}` -> { key, type, id, title, subtitle, addedAt }
      reports: [],   // [{ id, title, datasetName, savedAt, problemCount, figureCount, payload }]
      media: []      // [{ id, title, code, format, dataUrl, addedAt }]
    };
  }

  let cache = createDefaultCache();
  let driverName = 'InMemoryFallbackDriver';
  let dbInstance = null;
  let initPromise = null;
  let cloudAdapter = new CloudAuthAdapter();

  function favKey(type, itemId) {
    return `${type}:${itemId}`;
  }

  function makeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function emitChanged(reason) {
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('kamgouz:storage-changed', { detail: { reason: reason || 'update' } }));
      } catch {}
    }
  }

  function saveBackupToLS() {
    try {
      if (typeof localStorage === 'undefined') return;
      const lite = {
        profile: cache.profile,
        favorites: cache.favorites,
        reports: cache.reports.map(r => Object.assign({}, r)),
        mediaCount: cache.media.length
      };
      // Büyük veri URL'lerini localStorage kotasını aşmamak için yalnızca IndexedDB'de sakla
      localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(lite));
    } catch {}
  }

  function hydrateFromLS() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(LS_BACKUP_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.profile) cache.profile = Object.assign({}, DEFAULT_PROFILE, parsed.profile);
      if (parsed && parsed.favorites && typeof parsed.favorites === 'object') cache.favorites = parsed.favorites;
      if (parsed && Array.isArray(parsed.reports)) cache.reports = parsed.reports;
    } catch {}
  }

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined' || !indexedDB) {
        reject(new Error('indexedDB desteklenmiyor'));
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('favorites')) db.createObjectStore('favorites', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('reports')) db.createObjectStore('reports', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('indexedDB açılamadı'));
    });
  }

  function idbGetAll(db, storeName) {
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  function idbPut(db, storeName, record) {
    if (!db) return Promise.resolve();
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function idbDelete(db, storeName, key) {
    if (!db) return Promise.resolve();
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function idbClear(db, storeName) {
    if (!db) return Promise.resolve();
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function hydrateFromIDB(db) {
    const [profArr, favArr, repArr, mediaArr] = await Promise.all([
      idbGetAll(db, 'profile'),
      idbGetAll(db, 'favorites'),
      idbGetAll(db, 'reports'),
      idbGetAll(db, 'media')
    ]);
    const mainProf = profArr.find(p => p.id === 'default');
    if (mainProf) {
      cache.profile = Object.assign({}, DEFAULT_PROFILE, mainProf);
    }
    if (favArr.length) {
      const map = {};
      favArr.forEach(f => { if (f && f.key) map[f.key] = f; });
      cache.favorites = map;
    }
    if (repArr.length) {
      cache.reports = repArr.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
    }
    if (mediaArr.length) {
      cache.media = mediaArr.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
    }
    saveBackupToLS();
    emitChanged('hydrate');
  }

  function init() {
    if (initPromise) return initPromise;
    hydrateFromLS();
    if (typeof localStorage !== 'undefined') driverName = 'LocalStorageFallbackDriver';
    initPromise = idbOpen()
      .then(async db => {
        dbInstance = db;
        driverName = 'LocalIndexedDBDriver';
        await hydrateFromIDB(db);
        return getStatus();
      })
      .catch(() => {
        dbInstance = null;
        return getStatus();
      });
    return initPromise;
  }

  function getStatus() {
    return {
      driver: driverName,
      indexedDbActive: Boolean(dbInstance),
      cloud: cloudAdapter.getStatus(),
      counts: {
        favorites: Object.keys(cache.favorites).length,
        reports: cache.reports.length,
        media: cache.media.length
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Profil İşlemleri
   * ------------------------------------------------------------------------ */
  function getProfile() {
    return Object.assign({}, cache.profile);
  }

  function saveProfile(prof) {
    prof = prof || {};
    cache.profile = {
      id: 'default',
      name: String(prof.name || DEFAULT_PROFILE.name).trim() || DEFAULT_PROFILE.name,
      institution: String(prof.institution || DEFAULT_PROFILE.institution).trim() || DEFAULT_PROFILE.institution,
      updatedAt: new Date().toISOString()
    };
    saveBackupToLS();
    idbPut(dbInstance, 'profile', Object.assign({ id: 'default' }, cache.profile));
    emitChanged('profile');
    return getProfile();
  }

  /* --------------------------------------------------------------------------
   * Favorileme İşlemleri (chart | prompt | education)
   * ------------------------------------------------------------------------ */
  function isFavorite(type, itemId) {
    return Boolean(cache.favorites[favKey(type, itemId)]);
  }

  function toggleFavorite(type, itemId, meta) {
    const key = favKey(type, itemId);
    if (cache.favorites[key]) {
      delete cache.favorites[key];
      saveBackupToLS();
      idbDelete(dbInstance, 'favorites', key);
      emitChanged('favorites');
      return false;
    }
    const rec = {
      key,
      type,
      id: itemId,
      title: (meta && meta.title) || String(itemId),
      subtitle: (meta && meta.subtitle) || '',
      addedAt: new Date().toISOString()
    };
    cache.favorites[key] = rec;
    saveBackupToLS();
    idbPut(dbInstance, 'favorites', rec);
    emitChanged('favorites');
    return true;
  }

  function listFavorites(type) {
    const all = Object.values(cache.favorites);
    const filtered = type ? all.filter(f => f.type === type) : all;
    return filtered.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  }

  /* --------------------------------------------------------------------------
   * Rapor Arşivi İşlemleri
   * ------------------------------------------------------------------------ */
  function saveReport(entry) {
    entry = entry || {};
    const id = entry.id || makeId('rpt');
    const rec = {
      id,
      title: String(entry.title || 'Adsız Rapor'),
      datasetName: String(entry.datasetName || 'Veri Seti'),
      savedAt: entry.savedAt || new Date().toISOString(),
      problemCount: Number(entry.problemCount || 0),
      figureCount: Number(entry.figureCount || 0),
      tableCount: Number(entry.tableCount || 0),
      payload: entry.payload || null
    };
    const idx = cache.reports.findIndex(r => r.id === id);
    if (idx >= 0) cache.reports[idx] = rec;
    else cache.reports.unshift(rec);
    saveBackupToLS();
    idbPut(dbInstance, 'reports', rec);
    emitChanged('reports');
    return rec;
  }

  function listReports() {
    return cache.reports.slice();
  }

  function getReport(id) {
    return cache.reports.find(r => r.id === id) || null;
  }

  function deleteReport(id) {
    cache.reports = cache.reports.filter(r => r.id !== id);
    saveBackupToLS();
    idbDelete(dbInstance, 'reports', id);
    emitChanged('reports');
    return true;
  }

  /* --------------------------------------------------------------------------
   * Ürettiğim Görseller (Media Galeri)
   * ------------------------------------------------------------------------ */
  function saveMedia(entry) {
    entry = entry || {};
    if (!entry.dataUrl) throw new Error('Görsel verisi boş.');
    const id = entry.id || makeId('med');
    const rec = {
      id,
      title: String(entry.title || 'Görsel Çıktısı').trim(),
      code: String(entry.code || '').trim(),
      format: String(entry.format || '4:3').trim(),
      dataUrl: entry.dataUrl,
      addedAt: entry.addedAt || new Date().toISOString()
    };
    cache.media.unshift(rec);
    idbPut(dbInstance, 'media', rec);
    emitChanged('media');
    return rec;
  }

  function listMedia() {
    return cache.media.slice();
  }

  function deleteMedia(id) {
    cache.media = cache.media.filter(m => m.id !== id);
    idbDelete(dbInstance, 'media', id);
    emitChanged('media');
    return true;
  }

  /* --------------------------------------------------------------------------
   * .kamgouz.json Arşiv Dışa / İçe Aktarma
   * ------------------------------------------------------------------------ */
  function exportArchiveObject() {
    return {
      format: 'kamgouz.archive',
      version: '6.0',
      exportedAt: new Date().toISOString(),
      profile: getProfile(),
      favorites: listFavorites(),
      reports: listReports(),
      media: listMedia()
    };
  }

  function exportArchiveJSON() {
    return JSON.stringify(exportArchiveObject(), null, 2);
  }

  async function importArchiveJSON(rawJson, opts) {
    opts = opts || {};
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || typeof parsed !== 'object' || parsed.format !== 'kamgouz.archive') {
      throw new Error('Geçersiz arşiv dosyası (.kamgouz.json formatı bekleniyor).');
    }
    const replace = Boolean(opts.replace);
    if (replace) {
      cache = createDefaultCache();
      if (dbInstance) {
        await Promise.all(STORES.map(s => idbClear(dbInstance, s)));
      }
    }
    if (parsed.profile) {
      saveProfile(parsed.profile);
    }
    let favAdded = 0;
    if (Array.isArray(parsed.favorites)) {
      parsed.favorites.forEach(f => {
        if (!f || !f.type || !f.id) return;
        const key = f.key || favKey(f.type, f.id);
        const rec = {
          key,
          type: f.type,
          id: f.id,
          title: f.title || String(f.id),
          subtitle: f.subtitle || '',
          addedAt: f.addedAt || new Date().toISOString()
        };
        cache.favorites[key] = rec;
        idbPut(dbInstance, 'favorites', rec);
        favAdded++;
      });
    }
    let repAdded = 0;
    if (Array.isArray(parsed.reports)) {
      parsed.reports.forEach(r => {
        if (!r || !r.id) return;
        saveReport(r);
        repAdded++;
      });
    }
    let medAdded = 0;
    if (Array.isArray(parsed.media)) {
      parsed.media.forEach(m => {
        if (!m || !m.dataUrl) return;
        const id = m.id || makeId('med');
        if (!cache.media.some(x => x.id === id)) {
          const rec = Object.assign({}, m, { id });
          cache.media.unshift(rec);
          idbPut(dbInstance, 'media', rec);
          medAdded++;
        }
      });
    }
    saveBackupToLS();
    emitChanged('import');
    return {
      ok: true,
      favorites: favAdded,
      reports: repAdded,
      media: medAdded
    };
  }

  function registerCloudAdapter(adapter) {
    if (!adapter || typeof adapter.getStatus !== 'function') {
      throw new Error('Geçersiz CloudAuthAdapter nesnesi.');
    }
    cloudAdapter = adapter;
    emitChanged('cloud');
    return cloudAdapter;
  }

  function getCloudAdapter() {
    return cloudAdapter;
  }

  function getCloudStatus() {
    return cloudAdapter.getStatus();
  }

  // Testlerde bellek sıfırlamak için yardımcı
  function _resetForTest() {
    cache = createDefaultCache();
    emitChanged('reset');
  }

  return {
    DB_NAME,
    CloudAuthAdapter,
    init,
    getStatus,
    getProfile,
    saveProfile,
    isFavorite,
    toggleFavorite,
    listFavorites,
    saveReport,
    listReports,
    getReport,
    deleteReport,
    saveMedia,
    listMedia,
    deleteMedia,
    exportArchiveObject,
    exportArchiveJSON,
    importArchiveJSON,
    registerCloudAdapter,
    getCloudAdapter,
    getCloudStatus,
    _resetForTest
  };
});
