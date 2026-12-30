/* ============================================================================
 * Kamgouz — Çevrimdışı PWA Service Worker (v10.0)
 * ----------------------------------------------------------------------------
 * Tüm HTML, CSS, 32 JS modülü, vendor kütüphaneleri ve harita verilerini
 * önbelleğe alarak çalışma sağlar. Network-first stratejisiyle
 * çevrimiçi iken güncel dosyaları alır, çevrimdışı iken önbellekten sunar.
 * ============================================================================ */
const CACHE_NAME = 'kamgouz-pwa-v10.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './egitim.html',
  './analiz.html',
  './araclar.html',
  './grafikler.html',
  './promptlar.html',
  './raporlama.html',
  './topluluk.html',
  './manifest.json',
  './styles/main.css',
  './assets/media/showcase-workspace.webp',
  './assets/media/engine-architecture.webp',
  './icons/icon.svg',
  './icons/icon-32.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './src/vendor/d3.v7.min.js',
  './src/vendor/topojson-client.min.js',
  './src/vendor/d3-sankey.min.js',
  './src/vendor/kamgouz-geo.js',
  './src/core/distributions.js',
  './src/core/descriptive.js',
  './src/core/assumptions.js',
  './src/core/tests.js',
  './src/core/multivariate.js',
  './src/io/parser.js',
  './src/io/sample-datasets.js',
  './src/io/storage-manager.js',
  './src/viz/d3-dataset-adapter.js',
  './src/engine/profiler.js',
  './src/engine/data-prep.js',
  './src/engine/decision-tree.js',
  './src/engine/interpreter.js',
  './src/engine/r-codegen.js',
  './src/viz/flowchart.js',
  './src/viz/output-palettes.js',
  './src/viz/charts.js',
  './src/viz/d3-gallery-data.js',
  './src/viz/d3-gallery-renderers.js',
  './src/viz/prismind-prompts-data.js',
  './src/report/pptx-exporter.js',
  './src/report/table-builder.js',
  './src/report/report-builder.js',
  './src/report/slides-builder.js',
  './src/ui/custom-select.js',
  './src/ui/education.js',
  './src/ui/charts-gallery.js',
  './src/ui/prompts-gallery.js',
  './src/ui/command-palette.js',
  './src/ui/account-panel.js',
  './src/ui/community-blog.js',
  './src/ui/app.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('kamgouz-pwa-') && k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
