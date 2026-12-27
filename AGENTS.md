# Kamgouz — Proje Hafızası, Mimari Kurallar ve Yol Haritası (`v5.0 → v6.0`)

> Bu dosya Antigravity yerel ve bulut (**Remote Agents**) ajanları tarafından her oturumda otomatik okunur.
> Depo: `https://github.com/cookatan/Kamgouz` · Canlı Site (GitHub Pages): `https://cookatan.github.io/Kamgouz/`

---

## 1. Ajan Devam Protokolü
- **Kullanıcı *"çalışmamız nerede kaldı?"* dediğinde:**
  1. Aşağıdaki `[x]` / `[ ]` durum listesini okuyarak tamamlananları ve sıradaki ilk `[ ]` fazını özetle.
  2. Faz 4'teki bekleyen **21 görsel üretim** durumunu da hatırlat ve bunları üretip üretmeyeceğini sor (görsel kotası müsaitse).
- **Kullanıcı *"şuradan / Faz X'ten devam et"* dediğinde:**
  1. İlgili fazın tüm maddelerini uygula.
  2. `python3 build_portable_html.py` ile `dist/Kamgouz-Mobil-TekDosya.html` dosyasını yeniden derle; `sw.js` (`CACHE_NAME`) ve `index.html` (`?v=...`) sürümünü artır.
  3. JXA (`osascript -l JavaScript` veya Node) + canlı tarayıcı (`1440×900` masaüstü & `390×844` mobil) doğrulaması yap, ekran görüntüsüyle doğrula.
  4. Bu dosyadaki (`AGENTS.md`) ilgili maddeleri `[x]` olarak güncelle, commit at ve kullanıcı istediğinde `origin main` üzerine push et.

---

## 2. Mimari ve Tasarım Kuralları (Değişmez İlkeler)
- **Sunucusuz Saf İstemci Yapısı:** Harici CDN / npm bağımlılığı olmadan saf HTML, CSS ve IIFE JS modülleri (`root.IAYB` / `root.Kamgouz`) kullanılır. Yüklenen kullanıcı verileri yalnızca tarayıcıda işlenir.
- **Dil:** Tüm arayüz, grafik etiketleri, raporlar ve açıklamalar **Türkçe**dir.
- **Renk Paleti (60-30-10):**
  - *Koyu Tema (`data-theme="dark"`):* `#0A0C0E` / `#13161A` zemin, `#232830` kenarlık, `#4A8B8C` teal, `#B88A44` amber, `#F2F2EE` metin.
  - *Açık Tema (`data-theme="light"`):* `#F4F4F0` kırık beyaz zemin, `#FFFFFF` yüzey, `#DCDCD4` kenarlık, `#3A7374` teal, `#A37632` amber, `#0A0C0E` metin.
- **Form & Estetik:** MacBook G2 squircle köşeler (`corner-shape: squircle`), emojisiz ve yumuşak AI-slop gradyanı olmayan editoryal görünüm.
- **Üst Bar (`.topbar`):** En üste sıfır (`top: 0`), duyuru şeridi yok. Solda `Kamgouz` (`#brandHome` → Ana Sayfa), sağda yalnızca `Eğitim` ve `Araçlar` hover mega-menüleri + `.joined-actions` (Kurulum, Tema, Arama, Hamburger).

---

## 3. Tamamlananlar (`v5.0` — Yayında)
- [x] **İstatistik Motoru & Raporlama:** Hacettepe İstatistik kapsamına dayalı 31 test, varsayım denetimi, 21 hazır örnek veri (`src/io/sample-datasets.js`), 11 karar şeması, çoklu test kuyruğu, A4 akademik rapor (PDF/Word/Quarto), 16:9 PowerPoint (`.pptx`) ve R / Python kod üretimi.
- [x] **Eğitim:** 8 ders modülü ve 20 canlı vaka (`src/ui/education.js`).
- [x] **174 Gerçek Örnek Verili Observable `@d3/gallery` Grafiği:** `src/viz/d3-dataset-adapter.js` + `src/viz/d3-gallery-renderers.js` + `src/ui/charts-gallery.js`. Tüm grafikler gerçek örnek verilerden çizilir; detay ekranında canlı **Örnek Veri Seti Seçici** (`#d3-dataset-select`), 5 satırlık veri önizleme tablosu ve gerçek sütun adlı R/Python kodu bulunur.
- [x] **50 `/kod` Prompt Galerisi & Tam Ekran Lightbox:** `src/viz/prismind-prompts-data.js` + `src/ui/prompts-gallery.js` + `#pm-lightbox`.
  - Gerçek AI render'ı tamamlanan **29** slot (`assets/prompts/pm-XX.jpg`): `01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 36, 37, 42, 47`.
  - Geçici yüksek çözünürlüklü önizleme ile doldurulmuş, gerçek AI render'ı **bekleyen 21** slot (tam promptlar `src/viz/prismind-prompts-data.js` içinde): `26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38, 39, 40, 41, 43, 44, 45, 46, 48, 49, 50`.
- [x] **PWA & Tek Dosya:** `sw.js` (`kamgouz-pwa-v6.4`), `manifest.json`, `icons/*.png`, `dist/Kamgouz-Mobil-TekDosya.html`, GitHub Pages (`cookatan/Kamgouz`).

---

## 4. Sıradaki Çalışma Planı (`v6.0` Yol Haritası)

### Faz 1 — Arayüz Bütünlüğü, Akıcılık ve Genel Arama (`Cmd/Ctrl + K`)
- [x] **Tema anahtarı tutarlılığı:** `index.html` (`kamgouz-theme`) ve `src/ui/app.js` (`kamgouz_theme`) `localStorage` anahtarını eşitle (sayfa yenilemede tema kırpışmasını sıfırla).
- [x] **Mobil alt çubuk eşiği:** `styles/main.css` içindeki mobil alt sekme barı (`#mobileTabbar`) geçiş sınırını `900px`/`960px` yerine `680px` yap (yarım ekran masaüstü pencerelerinde üst menü korunsun).
- [x] **Analiz & Raporlama iç ekran cilası:** `Analiz` ve `Raporlama` sekme/form/kart stillerini `Ana Sayfa` ve `Grafikler` editoryal diliyle birleştir + sayfalara `140ms` yumuşak geçiş animasyonu ekle.
- [x] **Genel Komut & Arama Paleti (`#btnTopSearch` + `Ctrl/Cmd + K`):** 8 Eğitim Modülü, 31 İstatistik Testi, 174 D3 Grafiği ve 50 Görsel Promptu tek pencereden arayıp doğrudan açan hızlı arama modalı kur.

### Faz 2 — Veri Ön-İşleme, APA Tablo 1 ve Kullanıcı Verisiyle 174 D3 Grafiği
- [x] **Veri Hazırlama Çekmecesi (`src/engine/data-prep.js`):** Değişken tipini elle değiştirme (`Sayısal ↔ Kategorik`), eksik veri (`NA`) satır silme veya medyan/ortalama ile doldurma, satır filtreleme ve `log10` / `ln` / `sqrt` / `Z-skoru` dönüşümleri.
- [x] **Özel Akademik Özet Tablo Kurucu (`src/report/table-builder.js`):** Seçilen grup değişkenine göre `Ortalama ± SS`, `Medyan (IQR)` ve `n (%)` üreten APA formatlı **Tablo 1** oluşturucu ve rapora ekleme desteği.
- [x] **Kullanıcı Verisiyle 174 D3 Grafiği:** `src/ui/charts-gallery.js` içindeki `#d3-dataset-select` seçicisine **"Aktif Yüklenen Verim"** seçeneğini ekle; kullanıcının kendi verisiyle çizilen D3 grafiğini **"Rapora Görsel Olarak Ekle"** butonuyla doğrudan rapor kuyruğuna aktar.

### Faz 3 — Sunucusuz Hesap Altyapısı (`IndexedDB` + Bulut Soketi), Favorileme (`★`) ve Arşiv
- [x] **Birleşik Kayıt Motoru (`src/io/storage-manager.js`):**
  - Varsayılan olarak tarayıcı içi **`LocalIndexedDBDriver`** aktif çalışır (sunucu gerekmez; sayfa kapanınca veriler korunur).
  - İleride Supabase vb. bağlanabilmesi için arayüz kodunu değiştirmeden takılabilen **`CloudAuthAdapter`** soketi hazır tutulur.
  - `.kamgouz.json` formatında profil/favori/rapor arşivi **Dışa Aktar / İçe Aktar** desteği eklenir.
- [x] **Favorileme (`★`):** 174 D3 grafiği, 50 prompt kartı ve 8 eğitim modülüne tek tıkla favori yıldızı ekle.
- [x] **Hesabım Paneli:** Üst barda profil/giriş butonu; içeride **Favori Grafiklerim**, **Favori Promptlarım**, **Kayıtlı Raporlarım** (tıklayınca raporu yeniden açma/indirme) ve **Ürettiğim Görseller** sekmeleri.

### Faz 4 — Kalan 21 Fotogerçekçi Prompt Görseli & Eğitim Çapraz Bağlantıları
- [ ] Görsel üretim kotası müsait olduğunda ve kullanıcı onayladığında, Bölüm 3'te listelenen kalan **21** slot (`26–35, 38–41, 43–46, 48–50`) için `src/viz/prismind-prompts-data.js` metinleriyle `image-generator` görsellerini üret, maks. `840px` JPEG `q=78` ile `assets/prompts/pm-XX.jpg` olarak kaydet. *(13 görsel bu oturumda üretildi: `04, 05, 08, 09, 10, 11, 16, 17, 20, 21, 23, 24, 25`; toplam 29/50 tamamlandı, `gemini-nano-banana-3` kotası ~4s57dk sonra yenilenecek.)*
- [x] `src/ui/education.js` modüllerinin sonuna ilgili D3 grafiklerine ve araçlara giden çapraz bağlantılar ekle.
