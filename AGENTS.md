# Kamgouz — Proje Hafızası, Mimari Kurallar ve Yol Haritası (`v6.0 → v6.2`)

> Bu dosya Antigravity yerel ve bulut (**Remote Agents**) ajanları tarafından her oturumda otomatik okunur.
> Depo: `https://github.com/cookatan/Kamgouz` · Canlı Site (GitHub Pages): `https://cookatan.github.io/Kamgouz/`
> Sürüm Geçmişi (`v1.0 → v6.0`): [CHANGELOG.md](CHANGELOG.md)

---

## 1. Ajan Devam Protokolü
- **Kullanıcı *"çalışmamız nerede kaldı?"* dediğinde:**
  1. Bölüm 4'teki `v6.0` Faz 4'te bekleyen **21 görsel üretim** durumunu hatırlat (isteğe bağlı, kullanıcı onayıyla ve görsel kotası müsaitse üretilecek).
  2. Bölüm 5'teki **`v6.2` Küçük İyileştirmeler ve Teknik Borç Notları** altındaki `[ ]` maddelerini sırasıyla özetle.
- **Kullanıcı *"şuradan / Faz X'ten / v6.2'den devam et"* dediğinde:**
  1. İlgili fazın veya `v6.2` maddesinin tüm alt gereksinimlerini uygula.
  2. `python3 build_portable_html.py` ile `dist/Kamgouz-Mobil-TekDosya.html` dosyasını yeniden derle; `sw.js` (`CACHE_NAME`) ve `index.html` (`?v=...`) sürümünü artır.
  3. Node / Playwright ile canlı tarayıcı (`1440×900` masaüstü & `390×844` mobil) doğrulaması yap, sıfır konsol/sayfa hatası ve ekran görüntüsüyle doğrula.
  4. Bu dosyadaki (`AGENTS.md`) ilgili maddeleri `[x]` olarak güncelle ve değişiklik özetini [CHANGELOG.md](CHANGELOG.md) dosyasına ekle.
  5. Commit at ve kullanıcı istediğinde push et. **Bulut / sandbox ortamında `origin main` üzerine doğrudan push `HTTP 403` verirse**, yeni bir özellik dalına push edip `gh pr create` ile PR aç ve (onaylıysa) `gh pr merge --merge --delete-branch` ile `main` dalına birleştir.

---

## 2. Mimari ve Tasarım Kuralları (Değişmez İlkeler)
- **Sunucusuz Saf İstemci Yapısı:** Harici CDN / npm bağımlılığı olmadan saf HTML, CSS ve IIFE JS modülleri (`root.IAYB` / `root.Kamgouz`) kullanılır. Yüklenen kullanıcı verileri yalnızca tarayıcıda işlenir.
- **Dil:** Tüm arayüz, grafik etiketleri, raporlar ve açıklamalar **Türkçe**dir.
- **Renk Paleti (60-30-10):**
  - *Koyu Tema (`data-theme="dark"`):* `#0A0C0E` / `#13161A` zemin, `#232830` kenarlık, `#4A8B8C` teal, `#B88A44` amber, `#F2F2EE` metin.
  - *Açık Tema (`data-theme="light"`):* `#F4F4F0` kırık beyaz zemin, `#FFFFFF` yüzey, `#DCDCD4` kenarlık, `#3A7374` teal, `#A37632` amber, `#0A0C0E` metin.
- **Form & Estetik:** MacBook G2 squircle köşeler (`corner-shape: squircle`), emojisiz ve yumuşak AI-slop gradyanı olmayan editoryal görünüm.
- **Üst Bar (`.topbar`):** En üste sıfır (`top: 0`), duyuru şeridi yok. Solda `Kamgouz` (`#brandHome` → Ana Sayfa), sağda yalnızca `Eğitim` ve `Araçlar` hover mega-menüleri + `.joined-actions` (Kurulum, Tema, Arama, Hesabım `#btnAccountTop`, Hamburger).

---

## 3. Tamamlananlar (`v5.0` — Yayında)
- [x] **İstatistik Motoru & Raporlama:** Hacettepe İstatistik kapsamına dayalı 31 test, varsayım denetimi, 21 hazır örnek veri (`src/io/sample-datasets.js`), 11 karar şeması, çoklu test kuyruğu, A4 akademik rapor (PDF/Word/Quarto), 16:9 PowerPoint (`.pptx`) ve R / Python kod üretimi.
- [x] **Eğitim:** 8 ders modülü ve 20 canlı vaka (`src/ui/education.js`).
- [x] **174 Gerçek Örnek Verili Observable `@d3/gallery` Grafiği:** `src/viz/d3-dataset-adapter.js` + `src/viz/d3-gallery-renderers.js` + `src/ui/charts-gallery.js`. Tüm grafikler gerçek örnek verilerden çizilir; detay ekranında canlı **Örnek Veri Seti Seçici** (`#d3-dataset-select`), 5 satırlık veri önizleme tablosu ve gerçek sütun adlı R/Python kodu bulunur.
- [x] **50 `/kod` Prompt Galerisi & Tam Ekran Lightbox:** `src/viz/prismind-prompts-data.js` + `src/ui/prompts-gallery.js` + `#pm-lightbox`.
  - Gerçek AI render'ı tamamlanan **29** slot (`assets/prompts/pm-XX.jpg`): `01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 36, 37, 42, 47`.
  - Geçici yüksek çözünürlüklü önizleme ile doldurulmuş, gerçek AI render'ı **bekleyen 21** slot (tam promptlar `src/viz/prismind-prompts-data.js` içinde): `26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39, 40, 41, 43, 44, 45, 46, 48, 49, 50`.
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v6.4`, 49 varlık / 31 JS modülü), `manifest.json`, `icons/*.png`, `dist/Kamgouz-Mobil-TekDosya.html`, GitHub Pages (`cookatan/Kamgouz`).

---

## 4. `v6.0` Çalışma Planı ve Durum (`PR #1` · `e451415` ile `main` Dalında Yayında)

### Faz 1 — Arayüz Bütünlüğü, Akıcılık ve Genel Arama (`Cmd/Ctrl + K`) — `[TAMAMLANDI · c12631c]`
- [x] **Tema anahtarı tutarlılığı:** `index.html` (`kamgouz-theme`) ve `src/ui/app.js` (`kamgouz_theme`) `localStorage` anahtarını eşitle (sayfa yenilemede tema kırpışmasını sıfırla).
- [x] **Mobil alt çubuk eşiği:** `styles/main.css` içindeki mobil alt sekme barı (`#mobileTabbar`) geçiş sınırını `900px`/`960px` yerine `680px` yap (yarım ekran masaüstü pencerelerinde üst menü korunsun).
- [x] **Analiz & Raporlama iç ekran cilası:** `Analiz` ve `Raporlama` sekme/form/kart stillerini `Ana Sayfa` ve `Grafikler` editoryal diliyle birleştir + sayfalara `140ms` yumuşak geçiş animasyonu ekle.
- [x] **Genel Komut & Arama Paleti (`#btnTopSearch` + `Ctrl/Cmd + K`):** 8 Eğitim Modülü, 31 İstatistik Testi, 174 D3 Grafiği ve 50 Görsel Promptu tek pencereden arayıp doğrudan açan hızlı arama modalı kur (`src/ui/command-palette.js`).

### Faz 2 — Veri Ön-İşleme, APA Tablo 1 ve Kullanıcı Verisiyle 174 D3 Grafiği — `[TAMAMLANDI · 8287ce2]`
- [x] **Veri Hazırlama Çekmecesi (`src/engine/data-prep.js`):** Değişken tipini elle değiştirme (`Sayısal ↔ Kategorik`), eksik veri (`NA`) satır silme veya medyan/ortalama ile doldurma, satır filtreleme ve `log10` / `ln` / `sqrt` / `Z-skoru` dönüşümleri.
- [x] **Özel Akademik Özet Tablo Kurucu (`src/report/table-builder.js`):** Seçilen grup değişkenine göre `Ortalama ± SS`, `Medyan (IQR)` ve `n (%)` üreten APA formatlı **Tablo 1** oluşturucu ve rapora ekleme desteği.
- [x] **Kullanıcı Verisiyle 174 D3 Grafiği:** `src/ui/charts-gallery.js` içindeki `#d3-dataset-select` seçicisine **"Aktif Yüklenen Verim"** seçeneğini ekle; kullanıcının kendi verisiyle çizilen D3 grafiğini **"Rapora Görsel Olarak Ekle"** butonuyla doğrudan rapor kuyruğuna aktar.

### Faz 3 — Sunucusuz Hesap Altyapısı (`IndexedDB` + Bulut Soketi), Favorileme (`★`) ve Arşiv — `[TAMAMLANDI · 6ed775f]`
- [x] **Birleşik Kayıt Motoru (`src/io/storage-manager.js`):**
  - Varsayılan olarak tarayıcı içi **`LocalIndexedDBDriver`** aktif çalışır (sunucu gerekmez; sayfa kapanınca veriler korunur).
  - İleride Supabase vb. bağlanabilmesi için arayüz kodunu değiştirmeden takılabilen **`CloudAuthAdapter`** soketi hazır tutulur.
  - `.kamgouz.json` formatında profil/favori/rapor arşivi **Dışa Aktar / İçe Aktar** desteği eklenir.
- [x] **Favorileme (`★`):** 174 D3 grafiği, 50 prompt kartı ve 8 eğitim modülüne tek tıkla favori yıldızı ekle.
- [x] **Hesabım Paneli:** Üst barda profil/giriş butonu (`#btnAccountTop`); içeride **Favori Grafiklerim**, **Favori Promptlarım**, **Kayıtlı Raporlarım** (tıklayınca raporu yeniden açma/indirme) ve **Ürettiğim Görseller** sekmeleri (`src/ui/account-panel.js`).

### Faz 4 — Kalan 21 Fotogerçekçi Prompt Görseli & Eğitim Çapraz Bağlantıları — `[KISMİ · 324b079, 61f31b9]`
- [ ] *(İsteğe bağlı — kullanıcı onayıyla ertelendi)* Görsel üretim kotası müsait olduğunda ve kullanıcı onayladığında, Bölüm 3'te listelenen kalan **21** slot (`26–35, 38–41, 43–46, 48–50`) için `src/viz/prismind-prompts-data.js` metinleriyle `image-generator` görsellerini üret, maks. `840px` JPEG `q=78` ile `assets/prompts/pm-XX.jpg` olarak kaydet. *(13 görsel PR #1'de tamamlandı: `04, 05, 08, 09, 10, 11, 16, 17, 20, 21, 23, 24, 25`; toplam **29/50** gerçek AI render tamamlandı.)*
- [x] `src/ui/education.js` modüllerinin sonuna ilgili D3 grafiklerine ve araçlara giden `#edu-cross-links` çapraz bağlantıları eklendi.

---

## 5. `v6.2` Küçük İyileştirmeler ve Teknik Borç Notları

> Aşağıdaki maddeler `v6.0` yayını sırasında tespit edilen küçük iyileştirme ve bakım işleridir. İleriki oturumlarda kullanıcı istediğinde tek tek veya toplu olarak uygulanabilir.

### [ ] `v6.2.1` — D3 Grafik Detayından Doğrudan "Ürettiğim Görseller" Arşivine Kaydetme
- **Hedef Dosya / Sembol:** `src/ui/charts-gallery.js` (`renderDetail`, `#d3-dl-svg-btn` / `#d3-add-to-report-btn` aksiyon barı), `src/io/storage-manager.js` (`saveMedia`), `src/ui/account-panel.js` (`render` → `media` sekmesi).
- **Mevcut Durum & Sorun:** Grafik detay ekranında `SVG İndir` ve `Rapora Görsel Olarak Ekle` aksiyonları mevcut, ancak kullanıcının aktif veya örnek verisiyle ürettiği bir D3 grafiğini doğrudan `Hesabım → Ürettiğim Görseller` arşivine kaydetme düğmesi bulunmuyor.
- **Önerilen Uygulama:** Detay aksiyon barına `#d3-save-media-btn` ("Görsellerime Kaydet") butonu ekle. Tıklandığında `rend.resolveSvgVariables(svg.outerHTML, true)` çıktısını Canvas üzerinden en fazla `960px` PNG/JPEG veya güvenli `data:image/svg+xml;base64,...` veri URL'sine dönüştürüp `IAYB.storage.saveMedia({ title, code: item.id, format: 'D3 SVG', dataUrl })` ile IndexedDB `media` deposuna kaydet ve kısa bir toast bildirimi göster.
- **Doğrulama / Kabul Ölçütü:** Kaydetme sonrası sayfa yenilendiğinde görsel `Hesabım → Ürettiğim Görseller` sekmesinde görünmeli, indirilebilir ve silinebilir olmalıdır.

### [ ] `v6.2.2` — `localStorage` Yedek Boyutunun Hafifletilmesi
- **Hedef Dosya / Sembol:** `src/io/storage-manager.js` (`saveBackupToLS`, `hydrateFromLS`, `LS_BACKUP_KEY = 'kamgouz-v6-archive-cache'`).
- **Mevcut Durum & Sorun:** `saveBackupToLS()` şu an `cache.reports.map(r => Object.assign({}, r))` ile tüm `payload` (HTML/SVG verileri dahil) içeriğini `localStorage`'a kopyalıyor. Çok sayıda ağır rapor arşivlendiğinde tarayıcının ~5 MB `localStorage` kotası dolup `QuotaExceededError` sessizce yutulabilir; oysa tam veri zaten `IndexedDB` (`kamgouz_v6_db`) içinde saklanmaktadır.
- **Önerilen Uygulama:** `saveBackupToLS()` içinde `reports` listesini yalnızca özet üstveri alanlarıyla (`id`, `title`, `datasetName`, `savedAt`, `problemCount`, `figureCount`, `tableCount`, `hasFullPayload: true`) sınırla. Tam `payload` yalnızca `IndexedDB` `reports` deposundan okunsun (`hydrateFromIDB` tamamlanınca tam nesneler belleğe yüklenir). `IndexedDB`'nin bulunmadığı ortamlarda (`driverName !== 'LocalIndexedDBDriver'`) yalnızca en son 3 raporun `payload`'ını tutacak şekilde güvenli bir sınır uygula.
- **Doğrulama / Kabul Ölçütü:** 20+ büyük rapor kaydedildiğinde `localStorage['kamgouz-v6-archive-cache']` boyutu `< 100 KB` kalmalı ve `IndexedDB` üzerinden tüm raporlar eksiksiz yeniden açılabilmelidir.

### [ ] `v6.2.3` — `CloudAuthAdapter` Ayar Arayüzü ve Gerçek Bulut Eşitleme Bağlantısı
- **Hedef Dosya / Sembol:** `src/io/storage-manager.js` (`CloudAuthAdapter`, `registerCloudAdapter`, `getCloudStatus`), `src/ui/account-panel.js` (`#accountModal` üst durum alanı / yeni ayar çekmecesi), `styles/main.css`.
- **Mevcut Durum & Sorun:** `CloudAuthAdapter` soketi (`configure`, `signIn`, `signOut`, `syncUp`, `syncDown`) mimari olarak hazır durumda, ancak kullanıcı arayüzünde sağlayıcı URL/anahtar yapılandırma veya oturum açma/eşitleme akışı henüz bağlı değil.
- **Önerilen Uygulama:** `Hesabım` paneline açılır/kapanır **"Bulut Eşitleme (İsteğe Bağlı)"** bölümü ekle. Harici SDK/CDN eklemeden saf `fetch` tabanlı hafif bir Supabase REST/Auth (veya özel REST uç noktası) adaptörü tanımla (`email + magic link / şifre` veya anon/JWT oturum; çakışma çözümünde `updatedAt` zaman damgası kıyaslaması). Sunucusuz varsayılan kullanım kesinlikle bozulmamalı; yapılandırılmadığında sıfır ağ isteği atılmalıdır.
- **Doğrulama / Kabul Ölçütü:** Yapılandırılmadığında sıfır dış ağ isteği; yapılandırıldığında `syncUp` / `syncDown` çağrıları `exportArchiveObject()` / `importArchiveJSON()` biçimiyle kayıpsız çalışmalıdır.

### [ ] `v6.2.4` — Tek Dosya Mobil HTML İçin Opsiyonel `--embed-prompts` Modu
- **Hedef Dosya / Sembol:** `build_portable_html.py`, `src/ui/prompts-gallery.js`.
- **Mevcut Durum & Sorun:** `build_portable_html.py` yalnızca `index.html` içindeki statik `assets/...` etiketlerini Base64 gömer; `src/ui/prompts-gallery.js` içinde çalışma zamanında dinamik oluşturulan `assets/prompts/pm-01.jpg`..`pm-50.jpg` yolları, `dist/Kamgouz-Mobil-TekDosya.html` AirDrop ile tek başına açıldığında görünmez (kırık önizleme riski veya yalnızca SVG geri dönüşü oluşur).
- **Önerilen Uygulama:** `build_portable_html.py` betiğine `--embed-prompts` CLI bayrağı ekle. Varsayılan derleme kapalı kalarak ana dosyanın ~6.3 MB boyutunu korusun; `--embed-prompts` verildiğinde `assets/prompts/pm-01.jpg`..`pm-50.jpg` dosyalarını `window.__KAMGOUZ_EMBEDDED_PROMPTS__` haritası olarak Base64 gömüp `dist/Kamgouz-Mobil-TekDosya-TamMedya.html` çıktısını üretsin. `src/ui/prompts-gallery.js` içinde görsel URL çözümlenirken varsa bu haritayı kullan, ayrıca `onerror` durumunda `renderPromptVisualSVG(item)` geri dönüşünü garanti et.
- **Doğrulama / Kabul Ölçütü:** `--embed-prompts` ile üretilen tek dosya `file://` protokolünde ve internetsiz açıldığında 50 prompt görselinin tamamı eksiksiz görünmeli; varsayılan derlemenin boyutu büyümemelidir.

### [ ] `v6.2.5` — Kozmetik Başlık, Modül Sayısı ve Manifest Cilası
- **Hedef Dosya / Sembol:** `sw.js` (satır 2 ve 4: `v4.0` / `25 JS modülü` → `v6.2` / `31 JS modülü`), `build_portable_html.py` (satır 4: `23 JS modülünü` → `31 JS modülünü`), `manifest.json` (kısayol açıklamalarına APA Tablo 1 / Hesabım veya `Ctrl+K` vurgusu ve tutarlı açıklama metni).
- **Mevcut Durum & Sorun:** İşlevsel hata yok; ancak eski sürüm yorumları ve modül sayıları geliştirici/ajan bakımında kafa karışıklığı oluşturabiliyor.
- **Önerilen Uygulama:** Yorum ve docstring sayılarını gerçek **31 JS modülü** ve güncel `v6.2` sürümüyle eşitle; `sw.js` `CACHE_NAME` sürümünü `v6.2` yayını sırasında artır.
- **Doğrulama / Kabul Ölçütü:** `rg "23 JS|25 JS|\(v4\.0\)" sw.js build_portable_html.py` komutu sıfır sonuç döndürmelidir.
