# Kamgouz

Hacettepe Üniversitesi İstatistik Bölümü ders kapsamına (`İST155/156`, `İST347`, `İST373`, `İST377`, `İST432`) dayalı, **60-30-10 Koyu Lacivert Tema** ve **Kırık Beyaz Açık Tema** destekli, sunucusuz istatistiksel karar, **174 canlı D3 grafik**, **50 görsel `/kod` promptu**, **R & Python kod üretimi**, akademik raporlama, **üyelik profili** ve **topluluk blog** platformu.

- **Canlı Web Sitesi (GitHub Pages):** `https://cookatan.github.io/Kamgouz/`

## Öne Çıkan Özellikler (v7.1)
- **Kullanıcı Profili ve Çoklu Üyelik Sistemi (`IndexedDB` v2):** Ad, soyad, telefon numarası ve benzersiz kullanıcı adıyla kayıt/giriş; `PBKDF2-SHA256` / saf JS `SHA-256` şifre karması, canlı şifre güç ölçer, gerçek adı gizleme (`yalnızca @kullanici_adi`), 2 yöntemli **Şifremi Unuttum** (Kurtarma Kodu veya Telefon + Güvenlik Sorusu) ve kullanıcıya özel izole favori/rapor/görsel arşivi.
- **Topluluk ve Blog Paylaşımları (`topluluk.html`):** Kendi verinizle oluşturduğunuz grafik çıktılarını, R/Python kodlarını, çalışmanın konusunu ve bulgularını paylaşma; beğeni, yorum, favorileme (`★`), Türkçe arama, SVG XSS temizliği, `.kamgouz-post.json` paket aktarımı ve opsiyonel Supabase bulut eşitleme.
- **İzole A4 PDF & Çoklu Test Raporu:** Tek seferde yalnızca A4 akademik rapor olarak PDF yazdırma (hem düğmeden hem `Ctrl+P` / `Cmd+P` ile), Word (`.doc`), PowerPoint (`.pptx`), Quarto (`.qmd`) ve birleşik R / Python betiği.
- **31 İstatistiksel Test & Karar Ağacı:** Otomatik ölçme düzeyi profilleme, Shapiro–Wilk / Lilliefors normallik, Levene / Bartlett / F varyans homojenliği ve Cochran kuralı denetimi.
- **Genel Komut ve Arama Paleti (`Ctrl/Cmd + K`):** Eğitim modülleri, istatistik testleri, 174 D3 grafiği, 50 görsel prompt ve topluluk blog yazılarını tek pencereden arayıp açma.
- **Veri Hazırlama Çekmecesi & APA 7 Tablo 1:** Tip dönüşümü, eksik veri temizleme/doldurma, satır filtreleme, `log10`/`ln`/`sqrt`/`Z-skoru` dönüşümleri ve varsayım kontrollü **Tablo 1** kurucu.
- **174 Canlı D3 Grafik (`Observable @d3/gallery`):** 14 kategoride gerçek örnek verili ve **"Aktif Yüklenen Verim"** destekli SVG görselleştirmeler, **"Görsellerime Kaydet"**, **"Toplulukta Paylaş"** ve **"Rapora Görsel Olarak Ekle"**.
- **50 Görsel `/kod` Prompt Kütüphanesi:** 10 kategoride görsel çıktılı, tam ekran lightbox destekli promptlar (29/50 fotogerçekçi AI render tamamlandı).
- **Eğitim & Çapraz Bağlantılar:** 8 Hacettepe istatistik ders modülü, 20 canlı vaka ve ilgili D3 grafikleri ile araçlara çapraz bağlantılar.

## Telefonda ve Web'de Kullanım (PWA)
1. **GitHub Pages Üzerinden (Önerilen):**
   - `https://cookatan.github.io/Kamgouz/` adresini telefonunuzda açın.
   - **iPhone (Safari):** `Paylaş` → **`Ana Ekrana Ekle`**
   - **Android (Chrome):** `⋮` → **`Uygulamayı yükle`** / **`Ana ekrana ekle`**
   - Service Worker (`sw.js`, `kamgouz-pwa-v7.1`) tüm dosyaları önbelleğe aldığı için kurulum sonrası internetsiz de çalışır.
2. **Yerel Wi-Fi Üzerinden:**
   - Klasördeki **`telefonda-ac.command`** dosyasına çift tıklayın (veya `python3 serve_mobile.py` çalıştırın).
3. **Tek Dosya Çevrimdışı Açılış (AirDrop / Dosyalar):**
   - **[dist/Kamgouz-Mobil-TekDosya.html](dist/Kamgouz-Mobil-TekDosya.html)** dosyasını doğrudan açabilirsiniz (güncellemek için `python3 build_portable_html.py`).
4. **Yerel Mağaza Paketi (Capacitor):**
   - `capacitor.config.json` hazırdır (`npx cap add ios` / `npx cap add android`).

## Sayfalar ve Giriş Dosyaları
- **[index.html](index.html)** — Ana Sayfa + tüm modüller ve mobil alt sekme çubuğu (4 sekme).
- **[egitim.html](egitim.html)** — 8 ders modülü, canlı grafik laboratuvarı, R & Python kodları.
- **[araclar.html](araclar.html)** — Araçlar stüdyosu giriş noktası.
- **[analiz.html](analiz.html)** — Veri girişi, veri hazırlama, karar şeması, varsayım denetimi, 31 test, R & Python kodu.
- **[grafikler.html](grafikler.html)** — Observable `@d3/gallery` kapsamındaki 14 kategori / 174 canlı animasyonlu & etkileşimli grafik.
- **[promptlar.html](promptlar.html)** — 10 kategoride 50 hazır `/kod` görsel prompt galerisi.
- **[topluluk.html](topluluk.html)** — Kullanıcı raporları, grafik çıktıları ve kod paylaşımları (Blog / Topluluk).
- **[raporlama.html](raporlama.html)** — Çoklu test, APA Tablo 1, izole A4 PDF rapor ve 16:9 sunum.

## Dokümantasyon
- **[CHANGELOG.md](CHANGELOG.md)** — `v1.0` → `v7.1` sürüm geçmişi (eklenenler, güncellenenler ve düzeltilenler).
- **[AGENTS.md](AGENTS.md)** — Mimari ilkeler, proje hafızası ve kalan teknik notlar.
