# Kamgouz — Proje Hafızası, Mimari Kurallar ve Yol Haritası (`v8.0`)

> Bu dosya Antigravity yerel ve bulut (**Remote Agents**) ajanları tarafından her oturumda otomatik okunur.
> Depo: `https://github.com/cookatan/Kamgouz` · Canlı Site (GitHub Pages): `https://cookatan.github.io/Kamgouz/`
> Sürüm Geçmişi (`v1.0 → v8.0`): [CHANGELOG.md](CHANGELOG.md)

---

## 1. Ajan Devam Protokolü
- **Kullanıcı *"çalışmamız nerede kaldı?"* dediğinde:**
  1. Bölüm 4'teki `v6.0` Faz 4'te bekleyen **11 görsel üretim** durumunu hatırlat (`30, 32–34, 39–40, 43–44, 48–50` — isteğe bağlı, kullanıcı onayıyla ve görsel kotası müsaitse üretilecek).
  2. Bölüm 6'daki kalan `[ ]` teknik borç maddesini (`v6.2.4` `--embed-prompts`) özetle.
- **Kullanıcı *"şuradan / Faz X'ten / devam et"* dediğinde:**
  1. İlgili fazın veya iyileştirme maddesinin tüm alt gereksinimlerini uygula.
  2. `python3 build_portable_html.py` ile `dist/Kamgouz-Mobil-TekDosya.html` dosyasını yeniden derle; `sw.js` (`CACHE_NAME`) ve `index.html` (`?v=...`) sürümünü artır.
  3. Node / Playwright ile canlı tarayıcı (`1440×900` masaüstü & `390×844` mobil) doğrulaması yap, sıfır konsol/sayfa hatası ile doğrula.
  4. Bu dosyadaki (`AGENTS.md`) ilgili maddeleri `[x]` olarak güncelle ve değişiklik özetini [CHANGELOG.md](CHANGELOG.md) dosyasına ekle.
  5. Commit at ve kullanıcı istediğinde push et. **Bulut / sandbox ortamında `origin main` üzerine doğrudan push `HTTP 403` verirse**, yeni bir özellik dalına push edip `gh pr create` ile PR aç ve (onaylıysa) `gh pr merge --merge --delete-branch` ile `main` dalına birleştir.

---

## 2. Mimari ve Tasarım Kuralları (Değişmez İlkeler)
- **Sunucusuz Saf İstemci Yapısı:** Harici CDN / npm bağımlılığı olmadan saf HTML, CSS ve IIFE JS modülleri (`root.IAYB` / `root.Kamgouz`) kullanılır. Yüklenen kullanıcı verileri yalnızca tarayıcıda işlenir.
- **Dil:** Tüm arayüz, grafik etiketleri, raporlar ve açıklamalar **Türkçe**dir.
- **Renk Paleti (60-30-10 Al & Kırık Beyaz — Yalnızca Açık Tema):**
  - `%60` `--bg-primary: #F7F5F2` (Sıcak Kırık Beyaz) ve `--surface-card: #FFFFFF` (Kart yüzeyi), `%30` `--bg-secondary: #2B1B17` / `--text-primary: #2B1B17` (Yağız Kahve-Siyah) ve `--text-muted: #5C4D49`, `%10` `--accent: #8B1E1E` / `--accent-hover: #6E1616` (Koyu Al / Vişne), `--border-subtle: rgba(43, 27, 23, 0.12)`. Koyu tema, tema değiştirici ve `prefers-color-scheme: dark` kesinlikle yoktur.
- **Form & Estetik:** MacBook G2 squircle köşeler (`corner-shape: squircle`), emojisiz ve yumuşak AI-slop gradyanı olmayan editoryal görünüm.
- **Üst Bar (`.topbar`):** En üste sıfır (`top: 0`), duyuru şeridi yok. Solda `Kamgouz` (`#brandHome` → Ana Sayfa), sağda `Eğitim`, `Araçlar` hover mega-menüleri ve **`Topluluk`** (`#btnNavCommunity` → Blog & Paylaşımlar) + `.joined-actions` (Kurulum, Arama, Hesabım `#btnAccountTop`, Hamburger).

---

## 3. Tamamlananlar (`v5.0` — Yayında)
- [x] **İstatistik Motoru & Raporlama:** Hacettepe İstatistik kapsamına dayalı 31 test, varsayım denetimi, 37 hazır örnek veri (`src/io/sample-datasets.js`), 11 karar şeması, çoklu test kuyruğu, A4 akademik rapor (PDF/Word/Quarto), 16:9 PowerPoint (`.pptx`) ve R / Python kod üretimi.
- [x] **Eğitim:** 8 ders modülü ve 20 canlı vaka (`src/ui/education.js`).
- [x] **174 Gerçek Örnek Verili Observable `@d3/gallery` Grafiği:** `src/viz/d3-dataset-adapter.js` + `src/viz/d3-gallery-renderers.js` + `src/ui/charts-gallery.js`.
- [x] **50 `/kod` Prompt Galerisi & Tam Ekran Lightbox:** `src/viz/prismind-prompts-data.js` + `src/ui/prompts-gallery.js` + `#pm-lightbox` (**39/50** gerçek AI render tamamlandı, **11** slot bekliyor: `30, 32–34, 39–40, 43–44, 48–50`).

---

## 4. `v6.0` Çalışma Planı ve Durum (`PR #1` · `e451415` ve `PR #2` · `4152257` ile `main` Dalında)
- [x] **Faz 1 (`c12631c`):** `kamgouz-theme` anahtar eşitliği, `680px` mobil alt çubuk eşiği, editoryal cila, `140ms` geçiş ve `Ctrl/Cmd+K` komut paleti (`src/ui/command-palette.js`).
- [x] **Faz 2 (`8287ce2`):** Veri hazırlama çekmecesi (`src/engine/data-prep.js`), APA 7 Tablo 1 kurucu (`src/report/table-builder.js`) ve kullanıcı verisiyle 174 D3 grafiği.
- [x] **Faz 3 (`6ed775f`):** `LocalIndexedDBDriver`, `CloudAuthAdapter`, favorileme (`★`) ve `Hesabım` paneli (`src/ui/account-panel.js`).
- [x] **Faz 4 — Eğitim çapraz bağlantıları (`324b079`):** `#edu-cross-links` ve 13 yeni prompt görseli (toplam **29/50**).
- [ ] *(İsteğe bağlı — görsel kotası yenilenince)* Kalan **11** fotogerçekçi prompt görseli (`30, 32–34, 39–40, 43–44, 48–50`).

---

## 5. `v10.0` — Alan Odaklı İstatistiksel Eğitim, Örnek ve Raporlama Platformu Mimarisi — `[TAMAMLANDI]`
- [x] **Navbar & 6 Bölümlü Ana Sayfa (`index.html`, `styles/main.css`, `src/ui/app.js`):**
  - Sade tek satır üst bar: Solda `Kamgouz`, ortada `Eğitimler`, `Uygulamalı Örnekler`, `Raporlama`, `Hakkında`, sağda yardımcı ikonlar ve tek `#8B1E1E` `Rapor Oluştur` CTA butonu.
  - Hero: Sol değer önerisi + `Eğitimlere Başla` (`#8B1E1E`) & `Örnek Raporu İncele` (outline) butonları; sağda `tabular-nums` metrikli ve vektörel grafikli `#FFFFFF` Mini Rapor Önizleme Kartı.
  - 4 sütunlu 8 Eğitim Modülü gridi (zorluk rozeti + tahmini süre + özet), Uygulamalı Örnekler (R/Python kod + `Kopyala` + yayın kalitesinde tablo + yorum), 3 sütunlu Raporlama Vitrini, `Hakkında` bölümü ve 4 sütunlu Footer (`© 2026 Kamgouz`).
- [x] **Veri, Kod ve Grafik Görselleştirme Standartları (`output-palettes.js`, `charts.js`, `d3-gallery-renderers.js`, `charts-gallery.js`, `report-builder.js`):**
  - Varsayılan `kamgouz_editorial` / `Kamgouz · Editoryal` grafik paleti (`#8B1E1E` ana seri, `#2B1B17` ikincil seri, `#9E8F8A` referans çizgisi, `rgba(43, 27, 23, 0.08)` ızgara).
  - Tüm istatistik tablolarında dikey çizgisiz yatay yayın düzeni, satır `:hover` vurgusu ve `font-variant-numeric: tabular-nums`; tüm kod bloklarında `JetBrains Mono` ve sağ üstte çalışan `Kopyala` butonu.
- [x] **Okuma Deneyimi (`education.js`, `app.js`, `styles/main.css`):** Eğitim (`#eduStickyToc`) ve Raporlama (`#reportStickyToc`) sayfalarında masaüstü sabit (`sticky`) İçindekiler çubuğu, `max-width: 65ch` okuma genişliği ve sol kenarı `3px solid #8B1E1E` bilgi/uyarı (`.callout`) kutuları.

---

## 5A. `v9.2` — Ek Kalite ve Ürün Standartları (Motion, Anti-Pattern & `65ch`) — `[TAMAMLANDI]`
- [x] **Hareket (Motion) Disiplini (`styles/main.css`):** Tüm geçişler `0.2s cubic-bezier(0.4, 0, 0.2, 1)` standardına alındı; sürekli döngüsel `.d3-thumb-anim` (`infinite`) animasyonu kaldırıldı ve `@media (prefers-reduced-motion: reduce)` korundu.
- [x] **Anti-Pattern Temizliği (`index.html`, `styles/main.css`, `education.js`, `community-blog.js`):**
  - *Kutu İçinde Kutu Yasağı:* `.hero-spec-panel`, `.showcase-media-split`, `.edu-goals`, `.chart-meta-box`, `.a4-wrap` ve `.prep-section` iç içe kart katmanları düzleştirildi; `.blog-card` tek katmanlı editoryal kart haline getirildi.
  - *Bölüm Başına Tek Birincil (`#8B1E1E`) Buton:* İkincil butonlar çerçeveli (`outline`) veya `.k-text-link` yapıldı; `#home-curriculum`, `.report-context-bar`, `#tab-rpt-tables`, `#dataPrepDrawer`, `Analiz` ve `Eğitim` görünümlerinde aynı anda en fazla 1 dolgulu `#8B1E1E` buton görünür kılındı.
  - *`max-width: 65ch` Okunabilirlik & Mobil Tablo Taşması:* Tüm paragraflar `65ch` ile sınırlandı; `.rpt-table-block` içine `overflow-x: auto` eklenerek `390px` mobilde A4 rapor tablolarının kırpılması önlendi.
- [x] **Doğrulama & Tek Dosya:** `sw.js` (`kamgouz-pwa-v9.2`), `dist/Kamgouz-Mobil-TekDosya.html`, WebKit `jsc` ve canlı tarayıcı (`1440×900` & `390×844`) sıfır hata ile doğrulandı.

---

## 5A. `v9.1` — Denetim Düzeltmeleri, Açık Tema WebP Vitrin & 50/50 WebP Promptlar — `[TAMAMLANDI]`
- [x] **Görseller & WebP Optimizasyonu:** Eski koyu tema PNG vitrin görselleri (`2,38 MB`) yeni 60-30-10 açık tema `assets/media/showcase-workspace.webp` (`35 KB`) + `engine-architecture.webp` (`82 KB`) ve `og-cover.jpg` ile değiştirildi; kalan 11 prompt slotu tamamlanarak **50/50** prompt görseli `.webp` formatına (`1,79 MB`) dönüştürüldü.
- [x] **Erişilebilirlik (A11y) & SEO:** Tekil `<main id="mainContent">`, `.skip-link`, Hero'da tek görünür `<h1>`, dinamik `document.title`, 5 eksik form `aria-label`/`<label>`, mutlak `og:image`/`canonical`/`twitter:card`, 7 yönlendirme HTML meta etiketleri ve Footer (`© 2026 Kamgouz`, `Topluluk`, GitHub linki) tamamlandı.
- [x] **UI/UX & Grafik Düzeltmeleri:** `.topbar-inner` `1360px` hizalaması, opak `2×2` `Araçlar` mega-menüsü, `:active` durumları, `#pasteErrorBox` satır içi hata kutusu, `Tukey HSD` sağ etiket ayrışması, `768px` 2 sütunlu D3 galeri önizleme dengesi, Topluluk örnek SVG paleti (`#8B1E1E`/`#2B1B17`) ve ölü Hero JS/CSS temizliği uygulandı.
- [x] **Doğrulama & Tek Dosya:** `sw.js` (`kamgouz-pwa-v9.1`), `dist/Kamgouz-Mobil-TekDosya.html` (`2,76 MB`), WebKit `jsc` ve canlı tarayıcı (`360×800`, `768×1024`, `1280×800`, `1920×1080`) sıfır hata ile doğrulandı.

---

## 5A. `v9.0` — 60-30-10 Al & Kırık Beyaz Editoryal Tasarım Sistemi (`#F7F5F2` / `#2B1B17` / `#8B1E1E`) — `[TAMAMLANDI]`
- [x] **`.agent-tools/` Referans Entegrasyonu (`.gitignore`):** `stylekit`, `obra/superpowers`, `addyosmani/agent-skills`, `mattpocock/skills` ve `linshenkx/prompt-optimizer` klonlanıp tasarım token, WCAG AA erişilebilirlik, anti-AI-slop ve doğrulama ilkeleri uygulandı.
- [x] **Tekil Açık Tema `:root` Token Katmanı (`styles/main.css`, `index.html`, `manifest.json`, `flowchart.js`, `app.js`, yönlendirme `.html` dosyaları):** `--bg-primary: #F7F5F2`, `--bg-secondary: #2B1B17`, `--accent: #8B1E1E`, `--surface-card: #FFFFFF`, `--text-primary: #2B1B17`, `--text-muted: #5C4D49`, `--border-subtle: rgba(43, 27, 23, 0.12)`, `--accent-hover: #6E1616`; `Fraunces` + `Inter` + `JetBrains Mono` tipografi, `1px` kenarlıklar ve `:focus-visible` halkası.
- [x] **Editoryal Hero (`index.html`, `styles/main.css`):** Sol hizalı başlık, tek cümlelik değer önerisi, tekil `#8B1E1E` CTA butonu ve sağda 2×2 modül özet kartı.
- [x] **Canlı Tarayıcı & PWA Doğrulaması:** `sw.js` (`kamgouz-pwa-v9.0`), `dist/Kamgouz-Mobil-TekDosya.html`, `1440×900` masaüstü ve `390×844` mobil canlı doğrulama (`0` hata, `0` taşma).

---

## 5A. `v8.1` — Tekil Kırık Beyaz Tema, Tam Tarayıcı Geçmişi (`pushState` / `popstate`) ve Üst Bar Doğrudan Navigasyon — `[TAMAMLANDI]`
- [x] **Tekil Kırık Beyaz Açık Tema (`index.html`, `styles/main.css`, `src/ui/app.js`, `manifest.json`, `src/viz/flowchart.js`, yönlendirme `.html` dosyaları):** `[data-theme="dark"]`, `#btnThemeTop`, `#btnTheme` ve tüm koyu mod kalıntıları kaldırıldı; `#F4F4F0` / `#FFFFFF` kalıcı tekil tema olarak sabitlendi.
- [x] **Tam Tarayıcı Geri/İleri Geçmişi (`src/ui/app.js`, `charts-gallery.js`, `education.js`, `prompts-gallery.js`, `community-blog.js`):** Sayfa ve alt görünüm durumları (`?page=...&chart=...&cat=...&tab=...&mod=...&prompt=...&post=...&view=...`) `history.pushState` / `popstate` ile senkronize edildi.
- [x] **Üst Bar & Mega-Menü Tıklama Kesinliği (`styles/main.css`, `src/ui/app.js`):** `.nav-mega-sheet::before` tıklama gölgesi kaldırıldı, `.topbar` `z-index: 90` yapıldı; herhangi bir alt görünümün derinindeyken üst bardan `Eğitim`, `Araçlar` veya `Topluluk` tıklandığında hedef sekme doğrudan açılır.
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v8.1`), `index.html` & `prompts-gallery.js` (`?v=8.1`), `dist/Kamgouz-Mobil-TekDosya.html` güncellendi; WebKit `jsc` ile doğrulandı.

---

## 5A. `v8.0` — Gerçek D3.js v7 + TopoJSON Haritalar + 360° Döndürülebilir 3B Küre + R (`ggplot2`) / Python (`matplotlib`) Çıktı Motoru — `[TAMAMLANDI]`
- [x] **Resmi D3.js v7 & Harita Paketi (`src/vendor/`):** `d3.v7.min.js`, `topojson-client.min.js`, `d3-sankey.min.js` ve `kamgouz-geo.js` (`world110m` 177 ülke, `usStates10m` 50 ABD eyaleti, `trProvinces` Türkiye 81 il gerçek sınırları).
- [x] **Gerçek Coğrafi Sınırlar & 360° Etkileşimli 3B Küre (`src/viz/d3-gallery-renderers.js`):** `d3.geoOrthographic()` kürelerde fare/dokunmatik sürükleme (`pointerdown`/`pointermove`/`pointerup`), yakınlaştırma (`+ / − / Sıfırla` & tekerlek) ve otomatik dönüş (`⟳`); Türkiye 81 il (`d3.geoMercator`), ABD 50 eyalet (`d3.geoAlbersUsa` + Dorling/Spike/Bivariate) ve Natural Earth 177 ülke (`ISO3`/Türkçe tam eşlemeli).
- [x] **Python `Matplotlib` & R `ggplot2` Bilimsel Çıktı Standardı (`src/viz/d3-gallery-renderers.js`, `src/viz/charts.js`, `src/ui/charts-gallery.js`):** Her zaman `#FFFFFF` beyaz yayın kağıdı, `rx="0"` keskin bilimsel çerçeve, dış eksen çentikleri, sağ kenar dışında dikey `colorbar()` ve bilimsel lejant kutusu, tek tıkla `Python · Matplotlib` / `R · ggplot2` stil seçici; `696/696` SVG WebKit `jsc` ile doğrulandı (`0` hata / `0` `NaN`).
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v8.0`), `index.html` & `prompts-gallery.js` (`?v=8.0`), `dist/Kamgouz-Mobil-TekDosya.html` güncellendi.

---

## 5A. `v7.3` — 174 D3 Grafiği İçin Otomatik En Uygun Örnek Veri Eşlemesi & 16 Yeni Observable Veri Seti (Toplam 37) — `[TAMAMLANDI]`
- [x] **16 Yeni Observable `@d3/gallery` Veri Seti (`src/io/sample-datasets.js` · 21 → 37):** `us_states_geo` (50 ABD eyaleti), `turkiye_iller` (81 il koordinatları & TÜİK metrikleri), `world_nations` (60 ülke Gapminder), `usgs_earthquakes` (60 küresel deprem), `airports_flights` (44 havalimanı & rota), `walmarts_growth` (54 mağaza açılış koordinatı), `aapl_ohlc` (64 hafta OHLCV), `tech_stocks` (5 hisse × 20 dönem), `industry_unemployment` (6 sektör × 14 yıl), `nasa_gistemp` (1880–2024 sıcaklık & CO₂), `energy_sankey` (30 enerji akışı), `flare_hierarchy` (48 yazılım sınıfı), `les_miserables_net` (48 karakter bağı), `stars_hr` (56 yıldız H-R diyagramı), `cancer_survival` (24 kanser sağkalım), `global_brands` (24 küresel marka).
- [x] **Otomatik En Uygun Eşleme & Çoklu Coğrafya/Seri/Ağ (`src/viz/d3-dataset-adapter.js`, `src/viz/d3-gallery-renderers.js`):** Her grafiğe kanonik `@d3/gallery` veri seti otomatik atanır ve seçicide `★ ... — Önerilen` olarak en üstte sunulur; Türkiye 81 il haritası, ABD 50 eyalet koroplet/kartogram, dünya haritası/küre, uçuş rotaları, deprem merkez üsleri, gerçek OHLC mumları, çoklu zaman serisi/streamgraph ve düğüm-kenar ağları doğrudan bağlı veriden çizilir.
- [x] **PWA, Mobil Taşma & Tek Dosya:** `sw.js` (`kamgouz-pwa-v7.3`), `index.html` & `prompts-gallery.js` (`?v=7.3`), `.d3-detail-wrap` mobil taşma düzeltmesi (`styles/main.css`) ve `dist/Kamgouz-Mobil-TekDosya.html` yeniden derlendi; canlı tarayıcı (`1440×900` & `390×844`) `0` hata ve `0px` taşma ile doğrulandı.

---

## 5A. `v7.2` — Observable `@d3/gallery` Yayın Kalitesinde Grafikler & +10 Prompt Görseli (39/50) — `[TAMAMLANDI]`
- [x] **Observable `@d3/gallery` Yayın Estetiği (`src/viz/d3-gallery-renderers.js`):** Tableau 10 dengeli renk paleti (tek seri çubuklarda steelblue `#4E79A7`), pürüzsüz RGB interpolasyonlu Sequential (`YlGnBu`) & Diverging (`RdBu`) skalalar, gerçek `niceTicks` yuvarlak eksen ölçekleri, Y ekseni üstte yatay (`↑ Başlık`), ince solid yatay ızgara, `tabular-nums` tipografi, doğrudan değer etiketleri, sürekli renk skalası çubuğu (`colorRamp`), kontrast-duyarlı hücre/dilim metinleri, altıgen harita (hex tile map), gerçek Chord yayları ve taşmayan Sankey etiketleri.
- [x] **Analiz & Raporlama Grafikleri (`src/viz/charts.js`):** `Inter` yayın tipografisi, sola hizalı editoryal başlık, kesikli kaba gridler yerine ince `#EDF0F4` solid ızgaralar ve temiz `#94A3B8` eksenler.
- [x] **+10 Yeni AI Prompt Görseli (`assets/prompts/`):** `pm-26, 27, 28, 29, 31, 35, 38, 41, 45, 46` (toplam **39/50** tamamlandı; kalan 11 slot görsel üretim kotası sıfırlandığında üretilecek).
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v7.2`), `index.html` & `prompts-gallery.js` (`?v=7.2`), `dist/Kamgouz-Mobil-TekDosya.html` yeniden derlendi; canlı tarayıcı (`1440×900` & `390×844`) 0 hata ile doğrulandı.

---

## 5B. `v7.1` — Kullanıcı Profili, Topluluk Blogu ve PDF Çıktı Düzeltmesi — `[TAMAMLANDI]`
- [x] **Raporlama PDF Çıktı Hatası Çözüldü:** `src/ui/app.js` (`printReportModel` gizli izole `iframe` `#kamgouzPrintFrame`), `src/report/report-builder.js` (`buildStandaloneReportHTML` SVG değişken çözümleme + `@page`/`@media print`), `styles/main.css` (doğrudan `Ctrl+P` / `Cmd+P` güvenlik katmanı).
- [x] **Çoklu Üyelik & Profil Sistemi (`src/io/storage-manager.js`, `src/ui/account-panel.js`):** `IndexedDB` v2 (`users` + `posts`), `PBKDF2-SHA256` / saf JS `SHA-256` karma, benzersiz kullanıcı adı & öneriler, telefon normalizasyonu ve tekrarlı/sahte numara engeli, canlı 4 kademeli şifre güç ölçer, 5 hatalı denemede 30 sn kilit, gerçek ad gizleme (`@kullanici_adi`), 2 yöntemli Şifremi Unuttum (Kurtarma Kodu VEYA Telefon + Güvenlik Sorusu), kullanıcı bazlı izole arşiv ve `guest` verilerini aktarma.
- [x] **Topluluk / Blog Bölümü (`src/ui/community-blog.js`, `topluluk.html`):** Üst bar **`Topluluk`** sekmesi, 3 örnek paylaşım, kendi verileriyle rapor/grafik/R/Python paylaşma, beğeni, yorum, favorileme (`★`), XSS SVG temizliği, `.kamgouz-post.json` dışa/içe aktarma, `Ctrl+K` dizinleme, D3 ve Raporlama ekranlarından tek tıkla **"Toplulukta Paylaş"**.
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v7.1`, **51 varlık / 32 JS modülü**), `manifest.json`, `index.html` & `prompts-gallery.js` (`?v=7.1`), `dist/Kamgouz-Mobil-TekDosya.html`.

---

## 6. Teknik Borç & İyileştirme Maddeleri (`v6.2` Takibi)
- [x] `v6.2.1` — D3 grafik detayından doğrudan `Hesabım → Görsellerim` arşivine kaydetme (`#d3-save-media-btn`).
- [x] `v6.2.2` — `localStorage` yedek boyutunun hafifletilmesi (`saveBackupToLS()` ağır `payload` verilerini `IndexedDB`'ye bırakır).
- [x] `v6.2.3` — `CloudAuthAdapter` ayar arayüzü ve opsiyonel `SupabaseRestCloudAdapter` bağlantısı.
- [ ] `v6.2.4` — `build_portable_html.py` için opsiyonel `--embed-prompts` modu (tek dosya HTML açılışında 50 prompt görselini Base64 gömme).
- [x] `v6.2.5` — `sw.js`, `build_portable_html.py` ve `manifest.json` başlık, modül sayısı (`32 JS modülü`) ve kısayol cilası.
