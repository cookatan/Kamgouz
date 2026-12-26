# Kamgouz

Hacettepe Üniversitesi İstatistik Bölümü ders kapsamına (`İST155/156`, `İST347`, `İST373`, `İST377`, `İST432`) dayalı, **60-30-10 Koyu Lacivert Tema** ve **Kırık Beyaz Açık Tema** destekli, sunucusuz istatistiksel karar, **174 canlı D3 grafik**, **50 görsel `/kod` promptu**, **R & Python kod üretimi** ve akademik raporlama platformu.

- **Canlı Web Sitesi (GitHub Pages):** `https://cookatan.github.io/Kamgouz/`

## Öne Çıkan Özellikler (v4.1)
- **31 İstatistiksel Test & Karar Ağacı:** Otomatik ölçme düzeyi profilleme, Shapiro–Wilk / Lilliefors normallik, Levene / Bartlett / F varyans homojenliği ve Cochran kuralı denetimi.
- **174 Canlı D3 Grafik (`Observable @d3/gallery`):** 14 kategoride etkileşimli SVG görselleştirmeler + her grafik için R ve Python kodu.
- **50 Görsel `/kod` Prompt Kütüphanesi:** 10 kategoride `4:3` örnek görsel çıktısı ve tek tıkla kopyalanabilir promptlar.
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
- **[analiz.html](analiz.html)** — Veri girişi, karar şeması, varsayım denetimi, 31 test, R & Python kodu.
- **[grafikler.html](grafikler.html)** — Observable `@d3/gallery` kapsamındaki 14 kategori / 174 canlı animasyonlu & etkileşimli grafik.
- **[promptlar.html](promptlar.html)** — 10 kategoride 50 hazır `/kod` görsel prompt galerisi.
- **[raporlama.html](raporlama.html)** — Çoklu test ve 10 özel grafik türü ile birleşik A4 rapor ve 16:9 sunum.
