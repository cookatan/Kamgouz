# Kamgouz

Hacettepe Üniversitesi İstatistik Bölümü ders kapsamına (`İST155/156`, `İST347`, `İST373`, `İST377`, `İST432`) dayalı, **60-30-10 Koyu Lacivert Tema** ve **Kırık Beyaz Açık Tema** destekli, sunucusuz istatistiksel karar, **174 canlı D3 grafik**, **50 görsel `/kod` promptu**, **R & Python kod üretimi** ve akademik raporlama platformu.

- **Canlı Web Sitesi (GitHub Pages):** `https://cookatan.github.io/Kamgouz/`

## Öne Çıkan Özellikler (v6.0)
- **31 İstatistiksel Test & Karar Ağacı:** Otomatik ölçme düzeyi profilleme, Shapiro–Wilk / Lilliefors normallik, Levene / Bartlett / F varyans homojenliği ve Cochran kuralı denetimi.
- **Genel Komut ve Arama Paleti (`Ctrl/Cmd + K`):** 8 eğitim modülü, 31 istatistik testi, 174 D3 grafiği ve 50 görsel promptu (toplam 263 öğe) tek pencereden arayıp doğrudan açma.
- **Veri Hazırlama Çekmecesi (`src/engine/data-prep.js`):** Elle değişken tipi değiştirme (`Sayısal ↔ Kategorik`), eksik veri (`NA`) temizleme veya medyan / ortalama / mod ile doldurma, satır filtreleme ve `log10` / `ln` / `sqrt` / `Z-skoru` dönüşümleri.
- **APA 7. Sürüm Tablo 1 Kurucu (`src/report/table-builder.js`):** Seçilen grup değişkenine göre `Ortalama ± SS`, `Medyan (ÇAG)`, `n (%)` ve varsayım kontrollü otomatik `p`-değerleriyle akademik özet tablo üretip rapora ve sunuma ekleme.
- **174 Canlı D3 Grafik (`Observable @d3/gallery`):** 14 kategoride gerçek örnek verili ve **"Aktif Yüklenen Verim"** destekli etkileşimli SVG görselleştirmeler, X/Y/Grup sütun eşleme, R/Python kodu ve tek tıkla **"Rapora Görsel Olarak Ekle"**.
- **50 Görsel `/kod` Prompt Kütüphanesi:** 10 kategoride görsel çıktılı, tam ekran lightbox destekli ve tek tıkla kopyalanabilir promptlar (29/50 fotogerçekçi AI render tamamlandı).
- **Sunucusuz Hesabım Paneli, Favorileme ve Arşiv (`IndexedDB`):** Tarayıcı içi kalıcı depolama (`LocalIndexedDBDriver`), gelecekte bulut bağlantısına hazır `CloudAuthAdapter` soketi, `★` favorileme, kayıtlı rapor arşivi (yeniden açma / HTML / Word), üretilen görseller ve `.kamgouz.json` dışa / içe aktarma.
- **Eğitim & Çapraz Bağlantılar:** 8 Hacettepe istatistik ders modülü, 20 canlı vaka ve her modülün sonunda ilgili D3 grafikleri ile analiz araçlarına doğrudan bağlantılar.
- **Çoklu Test Raporu & 16:9 Sunum:** Tek seferde PDF, Word (`.doc`), PowerPoint (`.pptx`), Quarto (`.qmd`) ve birleşik R / Python betiği çıktısı.

## Telefonda ve Web'de Kullanım (PWA)
1. **GitHub Pages Üzerinden (Önerilen):**
   - `https://cookatan.github.io/Kamgouz/` adresini telefonunuzda açın.
   - **iPhone (Safari):** `Paylaş` → **`Ana Ekrana Ekle`**
   - **Android (Chrome):** `⋮` → **`Uygulamayı yükle`** / **`Ana ekrana ekle`**
   - Service Worker (`sw.js`) tüm dosyaları önbelleğe aldığı için kurulum sonrası internetsiz / uçak modunda da tam ekran uygulama olarak çalışır.
2. **Yerel Wi-Fi Üzerinden:**
   - Klasördeki **`telefonda-ac.command`** dosyasına çift tıklayın (veya `python3 serve_mobile.py` çalıştırın) ve aynı Wi-Fi ağındaki telefonunuzdan gösterilen adresi açın.
3. **Tek Dosya Çevrimdışı Açılış (AirDrop / Dosyalar):**
   - **[dist/Kamgouz-Mobil-TekDosya.html](dist/Kamgouz-Mobil-TekDosya.html)** dosyasını AirDrop veya iCloud ile telefonunuza gönderip doğrudan açabilirsiniz (güncellemek için `python3 build_portable_html.py`).
4. **Yerel Mağaza Paketi (Capacitor):**
   - `capacitor.config.json` hazırdır (`npx cap add ios` / `npx cap add android`).

## Sayfalar ve Giriş Dosyaları
- **[index.html](index.html)** — Ana Sayfa + tüm modüller ve mobil alt sekme çubuğu.
- **[egitim.html](egitim.html)** — 8 ders modülü, canlı grafik laboratuvarı, R & Python kodları.
- **[araclar.html](araclar.html)** — Araçlar stüdyosu giriş noktası.
- **[analiz.html](analiz.html)** — Veri girişi, veri hazırlama, karar şeması, varsayım denetimi, 31 test, R & Python kodu.
- **[grafikler.html](grafikler.html)** — Observable `@d3/gallery` kapsamındaki 14 kategori / 174 canlı animasyonlu & etkileşimli grafik.
- **[promptlar.html](promptlar.html)** — 10 kategoride 50 hazır `/kod` görsel prompt galerisi.
- **[raporlama.html](raporlama.html)** — Çoklu test, APA Tablo 1 ve özel grafiklerle birleşik A4 rapor ve 16:9 sunum.

## Dokümantasyon
- **[CHANGELOG.md](CHANGELOG.md)** — `v1.0` → `v6.0` sürüm geçmişi (eklenenler, güncellenenler ve kaldırılanlar).
- **[AGENTS.md](AGENTS.md)** — Mimari ilkeler, proje hafızası ve detaylı **`v6.2`** küçük iyileştirme yol haritası.
