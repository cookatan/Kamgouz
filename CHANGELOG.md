# Kamgouz — Sürüm Geçmişi (`v1.0` → `v8.0`)

> Bu belge, Kamgouz platformunda `v1.0`'dan `v8.0`'a kadar eklenen, güncellenen ve kaldırılan tüm özellikleri kronolojik olarak kayıt altına alır.
>
> **Kaynak Notu:** Git depo geçmişi `v4.1` ilk commit'inden (`95c06df`, 2026-12-26) başlamaktadır. `v1.0`–`v4.0` arası sürümler kaynak modül başlıkları ve mimari katmanlardan; `v4.1`–`v7.1` arası sürümler ise doğrudan Git commit ve Pull Request kayıtlarından derlenmiştir.

---

## Sürüm Özet Tablosu

| Sürüm | Tarih / Referans | Öne Çıkan Dönüm Noktası | Kapsam / Modül Sayısı |
| :--- | :--- | :--- | :--- |
| **`v10.0`** | 2026-12-30 · `main` | Alan odaklı platform mimarisi: yeni Navbar + 6 bölümlü Ana Sayfa, `#8B1E1E`/`#2B1B17`/`#9E8F8A` grafik paleti, dikey çizgisiz `tabular-nums` yayın tabloları, kod `Kopyala` butonları ve masaüstü sticky `İçindekiler` | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v10.0` |
| **`v9.2`** | 2026-12-30 · `main` | Ek kalite standartları: `0.2s cubic-bezier(0.4, 0, 0.2, 1)` motion disiplini, kutu-içinde-kutu temizliği, bölüm başına tek `#8B1E1E` buton, `65ch` satır sınırı ve mobil A4 tablo kaydırma | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v9.2` |
| **`v9.1`** | 2026-12-30 · `main` | Denetim düzeltmeleri: açık tema WebP vitrin + 50/50 WebP promptlar, `<main>`/tek `<h1>`/SEO meta, `2×2` mega-menü, `Tukey HSD` etiket ve ölü kod temizliği | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v9.1` |
| **`v9.0`** | 2026-12-30 · `main` | 60-30-10 Al & Kırık Beyaz yalnızca açık tema (`#F7F5F2` / `#2B1B17` / `#8B1E1E`), `Fraunces`/`Inter` tipografi, editoryal Hero ve WCAG AA `:focus-visible` cilası | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v9.0` |
| **`v8.1`** | 2026-12-29 · `main` | Tekil kırık beyaz tema (`#F4F4F0` / `#FFFFFF`), tam tarayıcı Geri/İleri geçmişi (`pushState`/`popstate` + alt görünümler) ve üst bar doğrudan navigasyon düzeltmesi | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v8.1` |
| **`v8.0`** | 2026-12-29 · `main` | Gerçek `d3.v7.min.js` + TopoJSON haritalar (177 ülke, ABD 50 eyalet, Türkiye 81 il), 360° döndürülebilir 3B küre ve beyaz kağıt üzerinde `Python · Matplotlib` / `R · ggplot2` çıktı stilleri | **32 JS modülü + 4 vendor** · `kamgouz-pwa-v8.0` |
| **`v7.3`** | 2026-12-29 · `main` | 16 yeni Observable `@d3/gallery` veri seti (**37 hazır set**), 174 grafiğe otomatik en uygun veri eşlemesi, Türkiye 81 il/Dünya/ABD/Uçuş/Deprem haritaları ve mobil detay düzeltmesi | **32 JS modülü** · `kamgouz-pwa-v7.3` |
| **`v7.2`** | 2026-12-29 · `main` | 174 D3 grafiği ve analiz grafiklerinin Observable `@d3/gallery` yayın/raporlama kalitesine yükseltilmesi + 10 yeni AI prompt görseli (**39/50**) | **32 JS modülü** · `kamgouz-pwa-v7.2` |
| **`v7.1`** | 2026-12-28 · `v7.1-uyelik-blog` | Kullanıcı profili / çoklu üyelik sistemi ve topluluk/blog eklendi; raporlama PDF çıktı hatası ve tespit edilen teknik aksaklıklar düzeltildi | **32 JS modülü** · `kamgouz-pwa-v7.1` |
| **`v6.0`** | 2026-12-27 · PR #1 (`e451415`), PR #2 (`4152257`) | Genel arama (`Ctrl/Cmd+K`), veri ön-işleme, APA Tablo 1, aktif veriyle 174 D3 grafiği, `IndexedDB` Hesabım & favorileme, eğitim çapraz bağlantıları, 29/50 AI prompt görseli | **31 JS modülü** · `kamgouz-pwa-v6.4` |
| **`v5.0`** | 2026-12-26 / 27 · `a91cd2b`, `3c89642` | 174 D3 grafiğinin tamamının 21 gerçek örnek veriye bağlanması, 50 görsel prompt galerisi (16 gerçek AI render) ve `AGENTS.md` | 27 JS modülü · 21 örnek veri |
| **`v4.1`** | 2026-12-26 · `95c06df`..`8478b63` | İlk GitHub yayını (52 dosya), GitHub Pages kurulumu (`cookatan.github.io/Kamgouz/`) | 26 JS modülü · GitHub Pages |
| **`v4.0`** | Mimari dönüm noktası (`v4.1` öncesi) | 174 Observable D3 katalogu, 50 Prismind `/kod` prompt kütüphanesi, 60-30-10 editoryal tema ve çevrimdışı PWA / tek dosya derleyici | 26 JS modülü · 7 HTML sayfası |
| **`v3.0`** | Mimari dönüm noktası (`v4.0` öncesi) | 8 Hacettepe İstatistik eğitim modülü (20 canlı vaka), çok sayfalı arayüz ve özel açılır menüler | 17+ JS modülü |
| **`v2.0`** | Mimari dönüm noktası (`v3.0` öncesi) | Çoklu-test akademik rapor üretici (PDF/HTML/Word/Quarto) ve 16:9 saf JS PowerPoint (`.pptx`) dışa aktarıcı | 14+ JS modülü |
| **`v1.0`** | Mimari dönüm noktası (çekirdek) | Sunucusuz istatistiksel analiz, varsayım denetimi, 31 test, 11 karar şeması, Türkçe yorumlayıcı ve R/Python kod üretici | 11 çekirdek JS modülü |

---

## `v10.0` — Alan Odaklı İstatistiksel Eğitim, Örnek ve Raporlama Platformu Mimarisi
**Tarih:** 2026-12-30 · **Özet:** Platform bilgi mimarisi, grafik renk uyumu, yayın kalitesinde tablolar ve masaüstü okuma deneyimi (`sticky` İçindekiler + `3px solid #8B1E1E` callout) alan odaklı standartlara yükseltildi.

### Eklenenler & Güncellenenler
- **Navbar & 6 Bölümlü Ana Sayfa (`index.html`, `styles/main.css`, `src/ui/app.js`):**
  - Üst menü tek satırda `Kamgouz` (sol), `Eğitimler` · `Uygulamalı Örnekler` · `Raporlama` · `Hakkında` (orta) ve yardımcı ikonlar + tek `#8B1E1E` `Rapor Oluştur` CTA (sağ) yapısına kavuşturuldu.
  - Hero sol sütununa değer önerisi başlığı ve çift aksiyon (`Eğitimlere Başla` + `Örnek Raporu İncele`), sağ sütununa `#FFFFFF` yüzeyli ve `tabular-nums` metrikli **Mini Rapor & Grafik Önizleme Kartı** eklendi.
  - 4 sütunlu **Eğitim Modülleri** gridi (Başlangıç / Orta / İleri zorluk rozeti ve tahmini süre), **Uygulamalı Örnekler** (R/Python kod + `Kopyala` + dikey çizgisiz özet tablo), **Raporlama Sistemi Vitrini**, **Hakkında** bölümü ve 4 sütunlu **Footer** oluşturuldu.
- **Grafik Paleti, Tabular Nums ve Yayın Tabloları (`output-palettes.js`, `charts.js`, `d3-gallery-renderers.js`, `charts-gallery.js`, `report-builder.js`):**
  - Varsayılan grafik paleti `#8B1E1E` (ana seri), `#2B1B17` (karşılaştırma), `#9E8F8A` (referans çizgisi) ve `rgba(43, 27, 23, 0.08)` (ızgara) olarak eşitlendi.
  - İstatistik tablolarında dikey kenarlıklar kaldırıldı, `tabular-nums` zorunlu kılındı; tüm kod bloklarına `JetBrains Mono` ve sağ üst `Kopyala` butonu eklendi.
- **Okuma Deneyimi (`education.js`, `app.js`, `styles/main.css`):** Eğitim (`#eduStickyToc`) ve Raporlama (`#reportStickyToc`) ekranlarına masaüstü sabit İçindekiler çubuğu ve `3px solid #8B1E1E` `.callout` kutuları eklendi.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v10.0`) ve `dist/Kamgouz-Mobil-TekDosya.html` yeniden derlendi.

---

## `v9.2` — Ek Kalite ve Ürün Standartları (Motion, Anti-Pattern ve `65ch` Disiplini)
**Tarih:** 2026-12-30 · **Özet:** Hareket geçişleri `0.2s cubic-bezier(0.4, 0, 0.2, 1)` ile standartlaştırıldı; kutu-içinde-kutu katmanları düzleştirildi, bölüm başına tek `#8B1E1E` birincil buton kuralı uygulandı ve paragraflar `65ch` ile sınırlandı.

### Eklenenler & Güncellenenler
- **Motion Disiplini (`styles/main.css`):** `--ease-smooth: cubic-bezier(0.4, 0, 0.2, 1)`, sürekli `.d3-thumb-anim` `infinite` döngüsü kaldırıldı, `prefers-reduced-motion` korundu.
- **Anti-Pattern & Okunabilirlik (`index.html`, `styles/main.css`, `education.js`, `community-blog.js`):**
  - `.hero-spec-panel`, `.showcase-media-split`, `.edu-goals`, `.chart-meta-box`, `.a4-wrap` ve `.prep-section` iç içe kart katmanları düzleştirildi.
  - İkincil butonlar çerçeveli (`outline`) / `.k-text-link` yapıldı; her bölümde en fazla tek dolgulu `#8B1E1E` birincil buton bırakıldı ve `"Turkuaz = Seçilen Yol"` rozeti `"Koyu Al = Seçilen Yol"` olarak güncellendi.
  - Paragraf ve uzun metinlere `max-width: 65ch` eklendi; `.rpt-table-block` `overflow-x: auto` ile `390px` mobil A4 tablo kırpılması giderildi.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v9.2`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v9.1` — Denetim Düzeltmeleri, Açık Tema WebP Vitrin ve 50/50 WebP Prompt Kütüphanesi
**Tarih:** 2026-12-30 · **Özet:** 7 kategorili profesyonellik denetiminde tespit edilen tüm Kritik, Orta ve İyileştirme bulguları giderildi; medya varlıkları WebP'ye dönüştürülerek toplam boyut ~%70 azaltıldı.

### Eklenenler & Güncellenenler
- **Görsel & WebP Optimizasyonu (`assets/media/*.webp`, `assets/prompts/*.webp`):**
  - Eski koyu tema PNG vitrin görselleri (`2,38 MB`) yeni 60-30-10 açık tema WebP illüstrasyonlarıyla (`117 KB`) değiştirildi; `og-cover.jpg` eklendi.
  - 6 yeni AI prompt görseli (`pm-30, 32, 39, 40, 48, 49`) ve 5 editoryal illüstrasyon (`pm-33, 34, 43, 44, 50`) dahil **50/50** prompt görseli `.webp` formatına (`1,79 MB`) dönüştürüldü.
- **Erişilebilirlik, SEO & Semantik Yapı (`index.html`, 7 yönlendirme HTML'i, `src/ui/app.js`, `src/ui/community-blog.js`):**
  - Tekil `<main id="mainContent">`, `.skip-link`, Hero'da tek `<h1>`, dinamik `document.title`, 5 form `aria-label`/`<label>`, mutlak Open Graph/Canonical etiketleri, `script defer` ve Footer (`© 2026 Kamgouz`, `Topluluk`, GitHub bağlantısı) eklendi.
- **UI/UX, Grafik & Kod Temizliği (`styles/main.css`, `src/viz/charts.js`, `src/viz/d3-gallery-renderers.js`, `src/io/storage-manager.js`):**
  - `.topbar-inner` `1360px` hizalaması, opak `2×2` `Araçlar` mega-menüsü, `:active` durumları, `#pasteErrorBox` satır içi hata doğrulaması, `Tukey HSD` sağ etiket ayrışması, `768px` 2 sütunlu D3 kart önizleme dengesi, Topluluk SVG palet uyumu ve ölü Hero JS/CSS temizliği yapıldı.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v9.1`) ve `dist/Kamgouz-Mobil-TekDosya.html` (`2,76 MB`) güncellendi.

---

## `v9.0` — 60-30-10 Al & Kırık Beyaz Editoryal Tasarım Sistemi (`#F7F5F2` / `#2B1B17` / `#8B1E1E`)
**Tarih:** 2026-12-30 · **Özet:** `.agent-tools/` referans repolarındaki token, anti-AI-slop ve erişilebilirlik standartları uygulanarak site tekil 60-30-10 Al & Kırık Beyaz açık temaya, `Fraunces` + `Inter` tipografiye ve sade editoryal Hero mimarisine geçirildi.

### Eklenenler & Güncellenenler
- **`:root` Tasarım Tokenları (`styles/main.css`):** `%60` `#F7F5F2` / `#FFFFFF`, `%30` `#2B1B17` / `#5C4D49`, `%10` `#8B1E1E` / `#6E1616` ve `1px solid var(--border-subtle)` ince kenarlıklar; kalın gölgeler ve eski teal/amber sabitleri kaldırıldı.
- **Tipografi & Erişilebilirlik (`index.html`, `styles/main.css`):** Başlıklarda `Fraunces`, gövdede `Inter`, kodlarda `JetBrains Mono`; tüm etkileşimli öğelerde `2px solid var(--accent)` `:focus-visible` klavye odak halkası.
- **Editoryal Hero (`index.html`, `styles/main.css`):** Video/canvas arka plan gürültüsü kaldırıldı; sol hizalı başlık, tek cümlelik değer önerisi, tek `#8B1E1E` CTA butonu ve sağda 2×2 modül özet kartı eklendi.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v9.0`), `index.html` & `prompts-gallery.js` (`?v=9.0`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v8.1` — Tekil Kırık Beyaz Tema, Tam Tarayıcı Geçmişi (`pushState` / `popstate`) ve Üst Bar Doğrudan Navigasyon
**Tarih:** 2026-12-29 · **Özet:** Karanlık tema ve tema değiştirme düğmeleri kaldırılarak site tekil kırık beyaz (`#F4F4F0` / `#FFFFFF`) temaya sabitlendi; sayfa ve alt görünüm durumları tarayıcı Geri/İleri tuşlarıyla senkronize edildi ve üst bar tıklama engeli giderildi.

### Eklenenler & Güncellenenler
- **Tekil Kırık Beyaz Tema (`index.html`, `styles/main.css`, `src/ui/app.js`, `manifest.json`, `src/viz/flowchart.js`, yönlendirme `.html` dosyaları):**
  - `[data-theme="dark"]` bloğu, `#btnThemeTop`, `#btnTheme` ve karanlık mod değişkenleri kaldırıldı; eski `localStorage` değerleri otomatik `'light'` olarak temizlenir.
- **Tam Tarayıcı Geri/İleri Geçmişi & Üst Bar Doğrudan Navigasyon (`src/ui/app.js`, `charts-gallery.js`, `education.js`, `prompts-gallery.js`, `community-blog.js`, `command-palette.js`, `account-panel.js`):**
  - `chart`, `cat`, `tab`, `mod`, `prompt`, `post`, `view` alt durumları URL parametreleri ve `history.pushState` / `popstate` ile senkronize edildi; her geri tuşu bir önceki alt seçimi veya sayfayı eksiksiz geri yükler.
  - `.nav-mega-sheet::before` tıklama gölgesi kaldırıldı ve `.topbar` `z-index: 90` yapıldı; alt görünümlerdeyken üst bardan `Eğitim`, `Araçlar` veya `Topluluk` tıklandığında hedef sayfa anında açılır.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v8.1`), `index.html` & `prompts-gallery.js` (`?v=8.1`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v8.0` — Gerçek D3.js v7, Gerçek TopoJSON Haritalar, 360° 3B Küre ve Python/R Bilimsel Çıktı Motoru
**Tarih:** 2026-12-29 · **Özet:** Yaklaşık el çizimi SVG şablonları kaldırılarak resmi `d3.v7.min.js`, `topojson-client`, `d3-sankey` ve gerçek Dünya/ABD/Türkiye 81 il harita sınırları entegre edildi; tüm grafikler `#FFFFFF` beyaz yayın kağıdı üzerinde `Python · Matplotlib` ve `R · ggplot2` çıktı stiline geçirildi.

### Eklenenler & Güncellenenler
- **Resmi D3 v7 & Coğrafi Vektör Paketi (`src/vendor/`):** `d3.v7.min.js`, `topojson-client.min.js`, `d3-sankey.min.js` ve `kamgouz-geo.js` (`world110m` 177 ülke, `usStates10m` 50 eyalet, `trProvinces` 81 il).
- **Gerçek Haritalar & 360° 3B Küre (`src/viz/d3-gallery-renderers.js`):**
  - `d3.geoOrthographic()` kürelerde fare/dokunmatik sürükleme, yakınlaştırma (`+ / − / Sıfırla` & tekerlek) ve otomatik dönüş (`⟳`).
  - Türkiye 81 il gerçek sınırları (`d3.geoMercator`), ABD 50 eyalet gerçek sınırları (`d3.geoAlbersUsa` + Dorling/Spike/Bivariate/Zoom-to-bounding-box) ve Natural Earth 177 ülke (`world_nations` tam eşlemeli).
- **Bilimsel Çıktı Temaları (`Python · Matplotlib` & `R · ggplot2`):**
  - Her iki temada `#FFFFFF` beyaz kağıt tuvali, `rx="0"` keskin dikdörtgenler, dış eksen çentikleri, sağ kenar dışında dikey `colorbar()` ve veriyle çakışmayan sağ lejant kutusu.
  - Gerçek `d3.treemap`, `d3.pack`, `d3.partition`, `d3.tree`/`d3.cluster`, `d3.sankey`, `d3.chord`, `d3.forceSimulation`, `d3.contourDensity`, `d3.Delaunay`, `d3.stack` (Streamgraph/Expand), Cleveland dot plot, Waterfall, Difference, H-R ters Y ekseni ve Focus+Context çift paneli.
  - `src/viz/charts.js` analiz/rapor grafiklerinde `rx="0"` ve keskin `#222222` eksen standardı.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v8.0`), `index.html` & `prompts-gallery.js` (`?v=8.0`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v7.3` — 174 D3 Grafiği İçin Otomatik En Uygun Örnek Veri Eşlemesi ve 16 Yeni Observable Veri Seti
**Tarih:** 2026-12-29 · **Özet:** Hazır örnek veri kütüphanesi 21'den **37 veri setine** çıkarıldı; harita, finans, çoklu zaman serisi, akış, hiyerarşi ve ağ grafiklerinin her biri doğrudan kendi kanonik Observable `@d3/gallery` veri setine otomatik bağlandı.

### Eklenenler & Güncellenenler
- **16 Yeni Observable `@d3/gallery` Veri Seti (`src/io/sample-datasets.js`):**
  - *Coğrafya & Harita:* `us_states_geo` (50 ABD eyaleti), `turkiye_iller` (Türkiye 81 il koordinatları ve TÜİK göstergeleri), `world_nations` (60 ülke Gapminder), `usgs_earthquakes` (60 küresel deprem), `airports_flights` (44 havalimanı ve aktarma rotası), `walmarts_growth` (54 mağaza açılış koordinatı).
  - *Finans, Zaman Serisi & İklim:* `aapl_ohlc` (64 haftalık AAPL OHLCV), `tech_stocks` (5 teknoloji hissesi × 20 dönem), `industry_unemployment` (6 sektör × 14 yıl), `nasa_gistemp` (1880–2024 sıcaklık anomalileri & CO₂).
  - *Hiyerarşi, Ağ, Bilim & Sıralama:* `energy_sankey` (30 enerji akışı), `flare_hierarchy` (48 yazılım sınıfı), `les_miserables_net` (48 karakter ilişkisi), `stars_hr` (56 yıldız H-R diyagramı), `cancer_survival` (24 kanser sağkalım oranı), `global_brands` (24 küresel marka değeri).
- **Adaptör & Çizici (`src/viz/d3-dataset-adapter.js`, `src/viz/d3-gallery-renderers.js`, `src/ui/charts-gallery.js`):**
  - Her grafik için en uygun veri seti otomatik seçilir ve `#d3-dataset-select` içinde `★ ... — Önerilen` olarak en üstte sunulur.
  - Türkiye 81 il haritası, ABD 50 eyalet koroplet/kartogram, düzlemsel/küresel dünya haritası, kavisli uçuş rotaları, deprem merkez üsleri, gerçek OHLC mumları, çoklu çizgi/streamgraph ve gerçek düğüm-kenar ağları çizilir; `Analiz` aktarımında tüm yeni setler tek tıkla hipotez testlerine girer.
- **Mobil Cila & Sürümleme:** `.d3-detail-wrap` `390px` mobil taşma düzeltmesi (`styles/main.css`), `sw.js` (`kamgouz-pwa-v7.3`), `index.html` (`37 Hazır Set`, `?v=7.3`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v7.2` — Observable `@d3/gallery` Yayın Kalitesinde Grafikler ve 39/50 AI Prompt Görseli
**Tarih:** 2026-12-29 · **Özet:** 174 D3 galeri grafiği ve istatistiksel rapor grafikleri Observable Plot / akademik yayın kalitesine yükseltildi; 10 yeni AI prompt görseli üretilerek kütüphane 39/50 seviyesine çıkarıldı.

### Güncellenenler & Eklenenler
- **Observable `@d3/gallery` Yayın Motoru (`src/viz/d3-gallery-renderers.js`):**
  - Çocuksu parlak çok-renkli çubuklar yerine resmi **Tableau 10** paleti ve tek serili grafiklerde editoryal steelblue (`#4E79A7`) standardı.
  - Pürüzsüz RGB interpolasyonlu **Sequential (`YlGnBu`)** ve **Diverging (`RdBu`, `-1..+1`)** renk skalaları, sürekli renk skalası çubuğu (`colorRamp`) ve arka plan luminansına göre kontrast-duyarlı metin rengi (`contrastText`).
  - Ham ondalıklı bölünme yerine gerçek `niceTicks` yuvarlak eksen ölçekleri, Y ekseni üstte yatay (`↑ Başlık`), ince solid yatay gridler, `tabular-nums` tipografi, doğrudan veri etiketleri, `R²` regresyon etiketi, altıgen ABD eyalet haritası (hex tile map), gerçek Chord dış yayları ve sağ kenardan taşmayan Sankey etiketleri.
- **Analiz & Raporlama Grafikleri (`src/viz/charts.js`):** `Inter` yayın tipografisi, sola hizalı editoryal başlık, kesikli gridler yerine ince solid `#EDF0F4` ızgara ve `#94A3B8` eksen çizgileri.
- **Prompt Galerisi (`assets/prompts/`):** 10 yeni AI görseli eklendi (`pm-26, 27, 28, 29, 31, 35, 38, 41, 45, 46` → toplam **39/50**). Kalan 11 slot (`30, 32–34, 39–40, 43–44, 48–50`) görsel üretim kotası sıfırlandığında tamamlanmak üzere kaydedildi.
- **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v7.2`), `index.html` & `prompts-gallery.js` (`?v=7.2`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v7.1` — Kullanıcı Profili, Topluluk Blogu ve Hata Düzeltmeleri
**Tarih:** 2026-12-28 · **Özet:** Kullanıcı profili, çoklu üyelik sistemi ve topluluk/blog paylaşım bölümü eklendi; raporlama PDF çıktı hatası ve tespit edilen teknik aksaklıklar düzeltildi.

### Eklenenler
- **Çoklu Üyelik ve Kullanıcı Profili (`src/io/storage-manager.js`, `src/ui/account-panel.js`):**
  - `IndexedDB` sürüm `2` (`users` ve `posts` object store'ları; toplam 6 depo) ile ad, soyad, benzersiz kullanıcı adı, telefon numarası ve şifre tabanlı çoklu hesap desteği.
  - Güvenlik ve doğrulama: Web Crypto `PBKDF2-SHA256` (`file://` için saf JS SHA-256 yedeği) ile tuzlu şifre karması (düz metin saklanmaz), yasaklı/çakışan kullanıcı adı denetimi ve boş öneriler, Türkçe/uluslararası telefon normalizasyonu ve tekrarlı numara engeli, canlı 4 kademeli şifre güç ölçer (kişisel bilgi ve yaygın şifre engeli), 5 hatalı denemede 30 sn geçici kilit.
  - Gizlilik: **"Gerçek adımı gizle (yalnızca `@kullanici_adi` görünsün)"** tercihi; telefon numarası hiçbir herkese açık alanda paylaşılmaz.
  - 2 yöntemli **Şifremi Unuttum** akışı: tek seferlik **`KMGZ-XXXX-XXXX` Kurtarma Kodu** veya **Kullanıcı Adı + Kayıtlı Telefon + Güvenlik Sorusu**.
  - Kullanıcı bazlı izole favori/rapor/görsel arşivi (`guest` verilerini yeni hesaba aktarma seçeneğiyle), **Profili & Şifreyi Düzenle**, **Bulut Eşitleme (Opsiyonel Supabase REST Adaptörü · `v6.2.3`)** ve **5 sekmeli Hesabım paneli** (*Favori Grafikler, Favori Promptlar, Raporlarım [PDF/HTML/Word/Toplulukta Paylaş], Görsellerim, Paylaşımlarım*).
- **Topluluk / Blog Paylaşım Bölümü (`src/ui/community-blog.js`, `topluluk.html`):**
  - Üst barda **`Topluluk`** sekmesi, `Araçlar` mega-menüsü, `.subworkspace-bar`, hamburger menüsü ve mobil alt sekme çubuğu (4. sekme).
  - Kullanıcıların kendi verileriyle ürettikleri grafik çıktılarını (SVG veya görsel), R ve Python kodlarını, çalışma konusunu, veri/örneklem bilgisini ve bulgularını paylaşabilecekleri kart akışı, detay görünümü, beğeni, yorum, favorileme (`★`), kategori/tür/arama filtreleri, SVG XSS temizliği ve `.kamgouz-post.json` dışa/içe aktarma.
  - 3 hazır akademik örnek paylaşım (`@biyoistatistik_ist`, `Selin Kaya (@ekonometri_ankara)`, `@veri_gorsellestirme`).
  - D3 grafik detayından ve Raporlama ekranından tek tıkla **"Toplulukta Paylaş"** ve D3 detayından **"Görsellerime Kaydet"** (`v6.2.1`) aksiyonları.
- **Genel Arama (`src/ui/command-palette.js`):** `Ctrl+K` / `Cmd+K` komut paletine **`Topluluk`** kapsamı eklendi ve yeni blog yazıları anında dizinleniyor.

### Düzeltilenler / Güncellenenler
- **Raporlama PDF Çıktı Hatası Düzeltildi (`src/report/report-builder.js`, `src/ui/app.js`, `styles/main.css`):** `PDF` ve `PDF Yazdır` düğmelerinin tüm web sayfasını yazdırması sorunu çözüldü. İzole gizli yazdırma `iframe`'i (`#kamgouzPrintFrame`) ve güçlendirilmiş `@media print` kuralları ile hem düğmelerden hem de `Ctrl+P` / `Cmd+P` ile **yalnızca A4 akademik rapor** yazdırılır; açık/koyu tema fark etmeden SVG renk değişkenleri A4 için çözümlenir.
- **`localStorage` Yedek Hafifletmesi (`v6.2.2`):** `saveBackupToLS()` artık ağır rapor `payload` içeriğini `localStorage`'a yazmıyor (`IndexedDB` tam veriyi saklıyor).
- **Sürümleme ve Kozmetik Temizlik (`v6.2.5`):** `sw.js` (`kamgouz-pwa-v7.1`, `32 JS modülü`), `build_portable_html.py` (`32 JS modülü`), `manifest.json` (`Topluluk & Blog` kısayolu), `index.html` & `prompts-gallery.js` (`?v=7.1`) ve `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## `v6.0` — Arayüz Bütünlüğü, Veri Hazırlama, APA Tablo 1 ve Sunucusuz Hesap Altyapısı
**Tarih:** 2026-12-27 · **Birleştirme:** PR #1 (`e451415`) · **Commitler:** `c12631c`, `8287ce2`, `6ed775f`, `324b079`, `61f31b9`

### Faz 1 — Arayüz Bütünlüğü, Akıcılık ve Genel Arama (`c12631c`)
**Eklenenler**
- `src/ui/command-palette.js` modülü ile üst bar arama butonu (`#btnTopSearch`) ve `Ctrl+K` / `Cmd+K` klavye kısayoluna bağlı **Genel Komut ve Arama Paleti** eklendi (toplam 263 dizinlenmiş öğe: 8 Eğitim Modülü, 31 İstatistik Testi, 174 D3 Grafiği, 50 Görsel Prompt).
- Sayfa geçişlerine `140ms` yumuşak geçiş animasyonu eklendi.

**Güncellenenler / Değişenler**
- `styles/main.css`: Mobil alt sekme çubuğunun (`#mobileTabbar`) geçiş eşiği `900px` / `960px` yerine **`680px`** olarak daraltıldı; yarım ekran masaüstü pencerelerinde üst menü korundu.
- `Analiz` ve `Raporlama` iç ekranlarının sekme, form ve kart stilleri `Ana Sayfa` ve `Grafikler` editoryal diliyle birleştirildi.

**Düzeltilenler / Kaldırılanlar**
- `index.html` (`kamgouz-theme`) ve `src/ui/app.js` (`kamgouz_theme`) arasındaki `localStorage` anahtar uyuşmazlığı eşitlendi; sayfa yenilemede oluşan tema kırpışması kaldırıldı.

### Faz 2 — Veri Ön-İşleme, APA Tablo 1 ve Kullanıcı Verisiyle 174 D3 Grafiği (`8287ce2`)
**Eklenenler**
- `src/engine/data-prep.js` (`IAYB.dataPrep`) ve `#dataPrepDrawer` çekmecesi: elle değişken tipi değiştirme (`Sayısal ↔ Kategorik`), eksik veri (`NA`) satır silme veya medyan / ortalama / mod ile doldurma, satır filtreleme ve `log10` / `ln` / `sqrt` / `Z-skoru` dönüşümleri.
- `src/report/table-builder.js` (`IAYB.tableBuilder`): seçilen gruplama değişkenine göre `Ortalama ± SS`, `Medyan (ÇAG)` ve `n (%)` ile varsayım kontrollü otomatik `p`-değerleri üreten **APA 7. Sürüm Tablo 1** kurucu; A4/HTML/Word/QMD/R/Python/TSV ve 16:9 sunum akışlarına entegre edildi.
- `src/viz/d3-dataset-adapter.js`, `src/viz/d3-gallery-renderers.js` ve `src/ui/charts-gallery.js`: `#d3-dataset-select` seçicisine **"Aktif Yüklenen Verim"** (`__ACTIVE__`) seçeneği, X / Y / Grup sütun eşleyicileri ve **"Rapora Görsel Olarak Ekle"** akışı eklendi.

**Güncellenenler / Değişenler**
- `src/report/report-builder.js` ve `src/report/slides-builder.js`, özel Tablo 1 ve rapora aktarılan D3 grafiklerini işleyecek şekilde genişletildi.

### Faz 3 — Sunucusuz Hesap Altyapısı, Favorileme (`★`) ve Arşiv (`6ed775f`)
**Eklenenler**
- `src/io/storage-manager.js` (`IAYB.storage`): tarayıcı içi **`LocalIndexedDBDriver`** (`kamgouz_v6_db`: `profile`, `favorites`, `reports`, `media` depoları), ileride Supabase vb. bağlamak için hazır **`CloudAuthAdapter`** soketi ve `.kamgouz.json` profil/favori/rapor/medya **Dışa Aktar / İçe Aktar** desteği.
- 174 D3 grafiği, 50 prompt kartı (lightbox dahil) ve 8 eğitim modülüne tek tıkla favori yıldızı (`★` / `☆`) ve `★ Favorilerim` filtresi.
- `src/ui/account-panel.js` ve `#accountModal`: 4 sekmeli **Hesabım** paneli (*Favori Grafiklerim*, *Favori Promptlarım*, *Kayıtlı Raporlarım* [yeniden açma / HTML / Word indirme], *Ürettiğim Görseller* [960px JPEG yükleme]).
- Üst bara `#btnAccountTop` ve raporlama görünümüne `#btnSaveReportTop` ("Arşive Kaydet") düğmeleri eklendi.

**Güncellenenler / Değişenler**
- `src/ui/app.js`, `src/ui/charts-gallery.js`, `src/ui/prompts-gallery.js` ve `src/ui/education.js` modülleri birleşik kayıt motoru ve favori olaylarıyla senkronize edildi.

### Faz 4 — Eğitim Çapraz Bağlantıları ve Fotogerçekçi Prompt Görselleri (`324b079`, `61f31b9`)
**Eklenenler**
- `src/ui/education.js`: 8 eğitim modülünün sonuna ilgili D3 grafiklerine ve analiz araçlarına doğrudan giden **`#edu-cross-links`** bağlantıları (içindekiler listesi entegrasyonuyla birlikte) eklendi.
- 13 yeni fotogerçekçi `/kod` prompt görseli üretilip `840px` JPEG `q=78` olarak `assets/prompts/pm-XX.jpg` konumuna kaydedildi: `04, 05, 08, 09, 10, 11, 16, 17, 20, 21, 23, 24, 25` (toplam gerçek AI görsel sayısı **16 → 29/50**).

**Güncellenenler / Değişenler**
- `sw.js` önbellek sürümü `kamgouz-pwa-v6.4` düzeyine yükseltildi (`49` çekirdek varlık, `31` JS modülü); `index.html` ve `src/ui/prompts-gallery.js` varlık sorguları `?v=6.4` yapıldı.
- `dist/Kamgouz-Mobil-TekDosya.html` yeniden derlendi.
- `AGENTS.md` içinde kalan gerçek AI görsel üretim sayısı **21** olarak güncellendi.

---

## `v5.0` — Gerçek Örnek Verili 174 D3 Grafiği ve 50 Görselli Prompt Galerisi
**Tarih:** 2026-12-26 / 2026-12-27 · **Commitler:** `a91cd2b`, `aadfde8`, `3c89642`

**Eklenenler**
- `src/viz/d3-dataset-adapter.js`: `IAYB.samples` içindeki 21 hazır örnek veri setini 174 Observable `@d3/gallery` grafiğinin tamamına bağlayan veri adaptörü.
- Grafik detay ekranında canlı **Örnek Veri Seti Seçici** (`#d3-dataset-select`), 5 satırlık gerçek veri önizleme tablosu ve seçili sütun adlarıyla üretilen R / Python kodu.
- `assets/prompts/pm-01.jpg`..`pm-50.jpg` görsel çıktı altyapısı (ilk **16** gerçek AI render: `01, 02, 03, 06, 07, 12, 13, 14, 15, 18, 19, 22, 36, 37, 42, 47`; kalan 34 slot yüksek çözünürlüklü geçici önizleme) ve tam ekran `#pm-lightbox`.
- `AGENTS.md`: Proje hafızası, değişmez mimari kurallar ve `v6.0` 4 fazlı yol haritası (`3c89642`).

**Güncellenenler / Değişenler**
- `src/viz/d3-gallery-renderers.js`, `src/ui/charts-gallery.js`, `src/ui/prompts-gallery.js` ve `styles/main.css` gerçek veri adaptörü ve lightbox deneyimi için yenilendi.
- `dist/Kamgouz-Mobil-TekDosya.html` ve `sw.js` güncellendi.

**Kaldırılanlar**
- D3 grafik detaylarındaki sentetik / yer tutucu örnek veriler kaldırılarak tüm 174 grafik gerçek örnek veri akışına geçirildi.

---

## `v4.1` — İlk GitHub Yayını ve GitHub Pages Dağıtımı
**Tarih:** 2026-12-26 · **Commitler:** `95c06df`, `01725e3`, `8478b63`

**Eklenenler**
- Kamgouz kaynak kodu (52 dosya, 36.874 satır) `https://github.com/cookatan/Kamgouz` deposunda yayımlandı.
- GitHub Pages dağıtımı (`https://cookatan.github.io/Kamgouz/`), `.nojekyll` ve `README.md` eklendi.

**Kaldırılanlar**
- Özel alan adı denemesi için eklenen `CNAME` dosyası (`01725e3`), standart GitHub Pages URL'sine dönülmesi için kaldırıldı (`8478b63`).

---

## `v4.0` — 174 D3 Galeri, 50 Prompt Kütüphanesi, Editoryal Tasarım ve Çevrimdışı PWA
*(Mimari dönüm noktası — `v4.1` ilk GitHub commit'i öncesinde tamamlandı)*

**Eklenenler**
- **Observable `@d3/gallery` Kataloğu:** 14 kategori / 174 etkileşimli SVG grafik (`src/viz/d3-gallery-data.js`, `src/viz/d3-gallery-renderers.js`, `src/ui/charts-gallery.js`).
- **Prismind 50 `/kod` Görsel Prompt Kütüphanesi:** 10 kategori, 5 kombinasyon, 6 değiştirici grubu ve yeniden kullanılabilir şablon (`src/viz/prismind-prompts-data.js`, `src/ui/prompts-gallery.js`).
- **Editoryal Görsel Sistem:** 60-30-10 Koyu (`#0A0C0E` / `#13161A` / `#4A8B8C` / `#B88A44`) ve Açık (`#F4F4F0` / `#FFFFFF` / `#3A7374` / `#A37632`) tema, MacBook G2 squircle köşe geometrisi (`styles/main.css`), üst bar mega-menüleri.
- **Çevrimdışı PWA & Mobil Dağıtım:** `sw.js` (network-first Service Worker), `manifest.json`, `icons/*` (SVG/PNG/maskable/apple-touch), `build_portable_html.py` + `dist/Kamgouz-Mobil-TekDosya.html`, `serve_mobile.py`, `telefonda-ac.command` ve `capacitor.config.json`.
- **Ayrı Giriş Sayfaları:** `index.html`, `egitim.html`, `analiz.html`, `araclar.html`, `grafikler.html`, `promptlar.html`, `raporlama.html`.

---

## `v3.0` — Hacettepe Eğitim Modülleri ve Çok Sayfalı Arayüz
*(Mimari dönüm noktası — kaynak modül yapısından derlendi)*

**Eklenenler**
- `src/ui/education.js`: Hacettepe `İST155/156`, `İST347`, `İST373`, `İST377`, `İST432` ders kapsamına dayalı **8 ders modülü** ve **20 canlı vaka**.
- `src/ui/app.js`: Ana Sayfa, Eğitim, Analiz ve Raporlama arasında gezinme ve çoklu problem/rapor kuyruğu orkestrasyonu.
- `src/ui/custom-select.js`: Tarayıcı varsayılan `<select>` menüleri yerine temaya uyumlu özel açılır seçici bileşeni.

---

## `v2.0` — Çoklu-Test Akademik Raporlama ve 16:9 PowerPoint Motoru
*(Mimari dönüm noktası — kaynak modül başlıklarından derlendi)*

**Eklenenler**
- `src/report/report-builder.js`: 5 bölümlü (Giriş, Veri İnceleme, Yöntem ve Varsayımlar, Bulgular, Sonuç) çoklu-test akademik rapor üretici — PDF (yazdırma), HTML, Word (`.doc`), Quarto (`.qmd`) ve birleşik R / Python betiği çıktısı.
- `src/report/slides-builder.js`: Tüm rapor bölümlerini ve özel grafikleri 16:9 slaytlara dönüştüren sunum kurucu.
- `src/report/pptx-exporter.js`: Harici CDN veya sunucu gerektirmeyen saf JavaScript `.pptx` ve SVG → PNG dışa aktarıcı.
- `src/viz/output-palettes.js`: Site arayüzünden bağımsız grafik, A4 rapor ve sunum renk şeması yöneticisi.

---

## `v1.0` — Sunucusuz İstatistiksel Karar ve Analiz Çekirdeği
*(Mimari dönüm noktası — kaynak modül başlıklarından derlendi)*

**Eklenenler**
- **Matematik ve İstatistik Çekirdeği:** `src/core/distributions.js` (olasılık dağılımları), `src/core/descriptive.js` (betimsel ve sağlam istatistikler), `src/core/assumptions.js` (Shapiro–Wilk, Lilliefors, Levene, Bartlett, F, Cochran), `src/core/tests.js` (31 parametrik / parametrik olmayan test), `src/core/multivariate.js` (PCA, Hotelling T² / tek yönlü MANOVA).
- **Karar, Yorum ve Kod Motoru:** `src/engine/profiler.js` (ölçme düzeyi algılama), `src/engine/decision-tree.js` (11 karar şeması), `src/engine/interpreter.js` (öğretici Türkçe yorumlayıcı), `src/engine/r-codegen.js` (R ve Python kod üretici).
- **Veri Girişi ve Temel Grafikler:** `src/io/parser.js` (CSV, TSV, TXT, pano ve çevrimdışı XLSX), `src/io/sample-datasets.js` (21 hazır R/Python/Hacettepe veri seti), `src/viz/charts.js` (saf SVG istatistiksel grafikler), `src/viz/flowchart.js` (etkileşimli karar şeması SVG çizici).
- **Doğrulama:** `tests/verify_against_r.R` (R referans çıktılarıyla çekirdek test doğrulama betiği).

---

## Planlananlar (Sonraki Çalışmalar)
- **`v6.0` Kalan Prompt Görselleri (İsteğe Bağlı):** Görsel üretim kotası ve kullanıcı onayıyla kalan **21** slot (`26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39, 40, 41, 43, 44, 45, 46, 48, 49, 50`) için fotogerçekçi `assets/prompts/pm-XX.jpg` görsellerinin üretilmesi.
- **`v6.2` Küçük İyileştirmeler ve Teknik Borç:** D3 → Ürettiğim Görseller doğrudan kayıt, `localStorage` yedek boyutunun hafifletilmesi, `CloudAuthAdapter` ayar arayüzü, `--embed-prompts` tek dosya modu ve kozmetik başlık/modül sayısı cilası. Detaylar için [AGENTS.md](AGENTS.md) Bölüm 5'e bakın.
