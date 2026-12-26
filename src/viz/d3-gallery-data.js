/* ============================================================================
 * Kamgouz — Observable @d3/gallery Tam Katalog Verisi (14 Kategori, 174 Grafik)
 * ----------------------------------------------------------------------------
 * Observable @d3/gallery envanterindeki 14 kategori ve 174 grafik kartını,
 * Türkçe açıklamalarını ve R / Python uygulama kodlarını içerir.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.d3GalleryData = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CATEGORIES = [
    { id: 'Animation', label: 'Animasyon', count: 23 },
    { id: 'Interaction', label: 'Etkileşim', count: 9 },
    { id: 'Analysis', label: 'Analiz', count: 14 },
    { id: 'Hierarchies', label: 'Hiyerarşiler', count: 14 },
    { id: 'Networks', label: 'Ağlar', count: 11 },
    { id: 'Bars', label: 'Çubuklar', count: 14 },
    { id: 'Lines', label: 'Çizgiler', count: 15 },
    { id: 'Areas', label: 'Alanlar', count: 11 },
    { id: 'Dots', label: 'Noktalar', count: 11 },
    { id: 'Radial', label: 'Radyal', count: 5 },
    { id: 'Annotation', label: 'Açıklama', count: 8 },
    { id: 'Maps', label: 'Haritalar', count: 22 },
    { id: 'Essays', label: 'Denemeler', count: 4 },
    { id: 'Just for fun', label: 'Eğlence & Deneysel', count: 13 }
  ];

  function slugify(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const KIND_DATA_TYPES = {
    bar: '1 Kategorik + 1 Sürekli Sayısal',
    barh: '1 Kategorik (Sıralı) + 1 Sürekli Sayısal',
    lollipop: '1 Kategorik + 1 Sürekli Sayısal',
    'dot-plot': '1–2 Kategorik + 1 Sürekli Sayısal',
    'grouped-bar': '2 Kategorik (Grup × Alt Grup) + 1 Sayısal',
    'stacked-bar': '2 Kategorik (Grup × Bileşen) + 1 Sayısal / Oran',
    marimekko: '2 Kategorik + 2 Sayısal (Genişlik × Yükseklik)',
    'diverging-bar': '1 Kategorik + Pozitif/Negatif Sapma veya Likert',
    line: 'Sıralı Zaman Serisi (Tarih/Adım × 1 Sayısal)',
    area: 'Sıralı Zaman Serisi (Tarih × 1 Pozitif Sayısal)',
    sparkline: 'Çoklu Kompakt Zaman Serisi (Tarih × Metrik)',
    horizon: 'Yoğun Zaman Serisi (Tarih × Çoklu Kanal)',
    'multi-line': 'Çoklu Zaman Serisi (Tarih × Kategori × Sayısal)',
    'stacked-area': 'Çoklu Zaman Serisi (Tarih × Bileşen × Hacim)',
    streamgraph: 'Çoklu Zaman Serisi (Tarih × Kategori × Akış Hacmi)',
    bump: 'Çoklu Zaman Serisi (Dönem × Kategori × Sıra)',
    slope: 'İki Dönemli Eşleştirilmiş Ölçüm (Önce–Sonra × Grup)',
    candlestick: 'Finansal Zaman Serisi (Tarih + OHLC Fiyat)',
    bollinger: 'Finansal Zaman Serisi (Tarih + Kapanış Fiyatı)',
    band: 'Sıralı Eksen + Alt/Üst Güven veya Tahmin Sınırları',
    ridgeline: '1 Sürekli Sayısal Dağılım × Kategorik Grup',
    scatter: '2 Sürekli Sayısal Değişken (X, Y) ± Grup',
    'interactive-brush': '2 Sürekli Sayısal Değişken (X, Y) ± Grup',
    hexbin: 'Yoğun 2 Sürekli Sayısal Koordinat (X, Y)',
    contour: '2B Sürekli Yüzey / Yoğunluk Alanı (X, Y, Z)',
    bubble: '2 Sürekli Sayısal (X, Y) + 1 Boyut + 1 Grup',
    beeswarm: '1 Sürekli Sayısal + 1 Kategorik Grup',
    boxplot: '1 Sürekli Sayısal + 1 Kategorik Grup',
    violin: '1 Sürekli Sayısal + 1 Kategorik Grup',
    histogram: '1 Sürekli Sayısal Değişken (Frekans Dağılımı)',
    kde: '1 Sürekli Sayısal Değişken (Yoğunluk Eğrisi)',
    qq: '1 Sürekli Sayısal Değişken (Teorik Normallik Kontrolü)',
    splom: '3+ Sürekli Sayısal Değişken (İkili Matris)',
    heatmap: '2 Kategorik/Tarih Ekseni + 1 Yoğunluk Matrisi',
    calendar: 'Günlük Tarih Serisi (Tarih × Günlük Metrik)',
    treemap: 'Hiyerarşik Ağaç (Üst Dal → Alt Dal) + Pozitif Büyüklük',
    sunburst: 'Hiyerarşik Ağaç / Oturum Dizisi + Pozitif Büyüklük',
    'circle-pack': 'Hiyerarşik Ağaç + Pozitif Büyüklük',
    icicle: 'Hiyerarşik Ağaç + Pozitif Büyüklük',
    'indented-tree': 'Hiyerarşik Ağaç + Düğüm Özellikleri',
    dendrogram: 'Hiyerarşik Kümeleme / Taksonomi Ağacı',
    'radial-tree': 'Hiyerarşik Ağaç / Filogenetik Uzaklık',
    force: 'Ağ Verisi: Düğümler (Nodes) + Kenarlar (Links)',
    arc: 'Sıralı Düğümler + Ağırlıklı Bağlantılar',
    'edge-bundling': 'Hiyerarşik Düğümler + Çapraz Bağımlılık Kenarları',
    sankey: 'Ağırlıklı Akış Matrisi (Kaynak × Hedef × Hacim)',
    chord: 'Kare Akış Matrisi (N × N Karşılıklı Hacim)',
    pie: '1 Kategorik + Oransal Pay (≤ 7 Dilim)',
    donut: '1 Kategorik + Oransal Pay + Merkez Özeti',
    'radial-bar': 'Döngüsel Kategori / Saat × Pozitif Değer',
    radar: '3–8 Ölçeklendirilmiş Sayısal Metrik × Profil',
    choropleth: 'Coğrafi Bölge Sınırları (GeoJSON) + Bölgesel Metrik',
    cartogram: 'Coğrafi Bölge Sınırları + Ölçeklenebilir Büyüklük',
    'bubble-map': 'Coğrafi Koordinat (Enlem, Boylam) + Büyüklük',
    'spike-map': 'Coğrafi Koordinat (Enlem, Boylam) + Yoğunluk/Yükseklik',
    'geo-projection': 'Küresel Vektör Coğrafya (GeoJSON / TopoJSON)',
    voronoi: '2B Nokta Koordinatları (X, Y) + Etki Alanı',
    delaunay: '2B Nokta Koordinatları (X, Y) + Üçgen Ağı',
    spiral: 'Parametrik / Matematiksel Dizi',
    gear: 'Parametrik Kinematik / Açısal Hız Verisi',
    orbit: 'Zamansal Konum & Hız Vektörleri',
    essay: 'Öğretici Kavram & Örnek Dizi Verisi'
  };

  function c(category, title, kind, titleTR, desc, recommendedData) {
    return {
      id: `${slugify(category)}-${slugify(title)}`,
      category,
      title,
      titleTR: titleTR || title,
      kind,
      slug: `@d3/${slugify(title)}`,
      desc: desc || `${title} — Observable @d3/gallery ${category} kategorisi örneği.`,
      recommendedData: recommendedData || KIND_DATA_TYPES[kind] || 'Tablosal / Sayısal Veri',
      isAnimated: category === 'Animation',
      isInteractive: category === 'Interaction'
    };
  }

  const CHARTS = [
    // 1. Animation (23)
    c('Animation', 'Animated treemap', 'treemap', 'Animasyonlu Ağaç Haritası', 'Zaman içinde değişen hiyerarşik oranları yumuşak geçişlerle gösteren ağaç haritası.'),
    c('Animation', 'Temporal force-directed graph', 'force', 'Zamansal Kuvvet Yönelimli Ağ', 'Düğüm ve bağlantıların zaman adımlarıyla eklendiği dinamik ağ grafiği.'),
    c('Animation', 'Connected scatterplot', 'line', 'Bağlantılı Serpilme Grafiği', 'İki değişkenin zaman eksenindeki ortak yörüngesini çizgiyle birleştiren grafik.'),
    c('Animation', 'The wealth & health of nations', 'bubble', 'Ulusların Zenginliği ve Sağlığı', 'Kişi başı gelir, yaşam süresi ve nüfusu yıllık baloncuk animasyonuyla sunar.'),
    c('Animation', 'Scatterplot tour', 'scatter', 'Serpilme Turu', 'Çok boyutlu kümeler arasında kamera geçişleri yapan serpilme grafiği.'),
    c('Animation', 'Bar chart race', 'barh', 'Çubuk Grafik Yarışı', 'Sıralamaların dönemler boyunca animasyonlu olarak yer değiştirdiği yatay çubuklar.'),
    c('Animation', 'Stacked-to-grouped bars', 'grouped-bar', 'Yığılmıştan Grupluya Çubuklar', 'Toplam ve alt grup karşılaştırması arasında geçiş yapan çubuk düzeni.'),
    c('Animation', 'Streamgraph transitions', 'streamgraph', 'Akış Grafiği Geçişleri', 'Farklı taban çizgisi (wiggle/silhouette) modları arasında akan katmanlar.'),
    c('Animation', 'Smooth zooming', 'geo-projection', 'Yumuşak Yakınlaştırma', 'İki odak noktası arasında logaritmik ölçekli dairesel kamera geçişi.'),
    c('Animation', 'Zoomable icicle', 'icicle', 'Yakınlaştırılabilir Buz Sarkıtı', 'Tıklanan hiyerarşi düğümüne yatay/dikey odaklanan bölümleme grafiği.'),
    c('Animation', 'Zoomable sunburst', 'sunburst', 'Yakınlaştırılabilir Güneş Patlaması', 'Halka katmanlarına tıklayarak alt ağaçlara inen radyal hiyerarşi.'),
    c('Animation', 'Zoomable treemap', 'treemap', 'Yakınlaştırılabilir Ağaç Haritası', 'Alt dikdörtgenlere tıklayarak derinleşen interaktif alan hiyerarşisi.'),
    c('Animation', 'Zoomable circle packing', 'circle-pack', 'Yakınlaştırılabilir Daire Paketleme', 'İç içe çemberler üzerinde odaklı yakınlaştırma sunan hiyerarşi.'),
    c('Animation', 'Collapsible tree', 'dendrogram', 'Katlanabilir Ağaç', 'Düğümlere tıklayarak dalları açıp kapatan klasik D3 ağaç yapısı.'),
    c('Animation', 'World tour', 'geo-projection', 'Dünya Turu', 'Üç boyutlu ortografik küre üzerinde ülkeler arası dönen harita turu.'),
    c('Animation', 'Walmarts growth', 'bubble-map', 'Büyüme Zaman Çizelgesi Haritası', 'Mağaza veya tesis açılışlarının yıllara göre coğrafi yayılımı.'),
    c('Animation', 'Orthographic to equirectangular', 'geo-projection', 'Ortografikten Eşdikdörtgene', 'Küresel ve düzlemsel harita projeksiyonları arasında sürekli dönüşüm.'),
    c('Animation', 'Animated line chart', 'line', 'Animasyonlu Çizgi Grafiği', 'Zaman serisinin soldan sağa çizilerek ilerlediği stroke-dashoffset animasyonu.'),
    c('Animation', 'Pie chart update', 'donut', 'Pasta Grafik Güncellemesi', 'Veri seti değiştiğinde dilim açılarını pürüzsüz enterpolasyonla günceller.'),
    c('Animation', 'Arc tween', 'donut', 'Yay Geçişi (Arc Tween)', 'Radyal gösterge yaylarının hedef değere akıcı biçimde ilerlemesi.'),
    c('Animation', 'Phases of the moon', 'radial-bar', 'Ayın Evreleri', 'Döngüsel zaman verisini küresel gölgelendirme ve takvim düzeninde gösterir.'),
    c('Animation', 'Solar terminator', 'geo-projection', 'Güneş Terminatörü', 'Dünya haritası üzerinde anlık gece-gündüz sınırını hesaplar.'),
    c('Animation', 'Force-directed lattice', 'force', 'Kuvvet Yönelimli Kafes', 'Düzenli ızgara topolojisinin fiziksel yay kuvvetleriyle dengelenmesi.'),

    // 2. Interaction (9)
    c('Interaction', 'Brushable scatterplot', 'interactive-brush', 'Fırçalanabilir Serpilme', 'Dikdörtgen seçim kutusuyla alt küme noktalarını vurgulayan serpilme grafiği.'),
    c('Interaction', 'Brushable scatterplot matrix', 'splom', 'Fırçalanabilir Serpilme Matrisi', 'Çok değişkenli çiftlerin tamamında eşzamanlı fırça seçimi yapar.'),
    c('Interaction', 'Crossfilter', 'histogram', 'Çoklu Çapraz Filtre', 'Birden fazla histogram üzerinde aralık seçerek diğer grafikleri anlık süzer.'),
    c('Interaction', 'Index chart', 'multi-line', 'Endeks Grafiği', 'İmlecin bulunduğu tarihe göre tüm serileri %100 tabanına normalize eder.'),
    c('Interaction', 'Focus + context', 'area', 'Odak + Bağlam', 'Alttaki genel zaman serisi fırçası ile üstteki yakın görünümü kontrol eder.'),
    c('Interaction', 'Versor dragging', 'geo-projection', 'Küresel Sürükleme', 'Kuaterniyon tabanlı 3B küre döndürme etkileşimi.'),
    c('Interaction', 'Sequences sunburst', 'sunburst', 'Sıralı Güneş Patlaması', 'Kullanıcı oturumu/tıklama dizilerinin oranlarını ekmek kırıntısıyla izler.'),
    c('Interaction', 'Zoom to bounding box', 'choropleth', 'Sınırlayıcı Kutuya Yakınlaş', 'Seçilen bölge veya eyalet sınırına otomatik ölçeklenen vektör harita.'),
    c('Interaction', 'Pan & zoom', 'scatter', 'Kaydır ve Yakınlaştır', 'Fare tekerleği ve sürükleme ile 2B uzayda serbest gezinme.'),

    // 3. Analysis (14)
    c('Analysis', 'Moving average', 'line', 'Hareketli Ortalama', 'Günlük gürültüyü yumuşatan N günlük hareketli ortalama eğrisi.'),
    c('Analysis', 'Bollinger bands', 'bollinger', 'Bollinger Bantları', 'Hareketli ortalama etrafında ±k standart sapma volatilite kanalı.'),
    c('Analysis', 'Box plot', 'boxplot', 'Kutu Grafiği', 'Çeyrekler arası aralık (IQR), medyan ve aykırı değerleri özetler.'),
    c('Analysis', 'Histogram', 'histogram', 'Histogram', 'Sürekli değişkenin sınıf aralıklarına göre frekans dağılımı.'),
    c('Analysis', 'Kernel density estimation', 'kde', 'Çekirdek Yoğunluk Tahmini', 'Parametrik olmayan pürüzsüz olasılık yoğunluk eğrisi.'),
    c('Analysis', 'Density contours', 'contour', 'Yoğunluk Konturları', 'İki boyutlu nokta bulutunun eş yoğunluk seviyelerini çizgilerle gösterir.'),
    c('Analysis', 'Volcano contours', 'contour', 'Volkan Konturları', 'Yükseklik veya skaler alan verisinin topoğrafik eşyükselti haritası.'),
    c('Analysis', 'Hexbin', 'hexbin', 'Altıgen Kutu (Hexbin)', 'Yoğun serpilme verisini altıgen hücrelerde sayarak renkler.'),
    c('Analysis', 'Hexbin (area)', 'hexbin', 'Alan Ölçekli Hexbin', 'Altıgen yarıçapını hücre içindeki gözlem sayısına orantılar.'),
    c('Analysis', 'Hexbin map', 'bubble-map', 'Altıgen Harita', 'Coğrafi koordinatları altıgen ızgarada özetleyen mekansal analiz.'),
    c('Analysis', 'Q-Q plot', 'qq', 'Q-Q Grafiği', 'Örneklem kantillerini teorik normal dağılım kantilleriyle karşılaştırır.'),
    c('Analysis', 'Normal quantile plot', 'qq', 'Normal Kantil Grafiği', 'Normallik varsayımının görsel sapma ve kuyruk denetimi.'),
    c('Analysis', 'Parallel coordinates', 'multi-line', 'Paralel Koordinatlar', 'Çok değişkenli gözlemleri paralel eksenler boyunca çoklu çizgilerle sunar.'),
    c('Analysis', 'Scatterplot matrix', 'splom', 'Serpilme Matrisi (SPLOM)', 'Tüm sayısal değişken çiftlerinin ikili dağılım matrisi.'),

    // 4. Hierarchies (14)
    c('Hierarchies', 'Treemap', 'treemap', 'Ağaç Haritası', 'İç içe dikdörtgenlerle hiyerarşik büyüklükleri kompakt biçimde gösterir.'),
    c('Hierarchies', 'Cascaded treemap', 'treemap', 'Basamaklı Ağaç Haritası', 'Üst kategorileri gölgeli basamaklarla ayıran derin ağaç haritası.'),
    c('Hierarchies', 'Nested treemap', 'treemap', 'İç İçe Ağaç Haritası', 'Her ebeveyn düğüm için başlık bandı bırakan hiyerarşik kutular.'),
    c('Hierarchies', 'Pack', 'circle-pack', 'Daire Paketleme', 'Alanları iç içe teğet dairelerle görselleştirir.'),
    c('Hierarchies', 'Sunburst', 'sunburst', 'Güneş Patlaması', 'Kökten dışa doğru eşmerkezli halkalarla açılan hiyerarşi.'),
    c('Hierarchies', 'Icicle', 'icicle', 'Buz Sarkıtı Grafiği', 'Dikey veya yatay şeritler halinde bölünmüş hiyerarşik yapı.'),
    c('Hierarchies', 'Tidy tree', 'dendrogram', 'Düzenli Ağaç', 'Reingold-Tilford algoritmasıyla dengelenmiş düğüm-bağlantı ağacı.'),
    c('Hierarchies', 'Radial tidy tree', 'radial-tree', 'Radyal Düzenli Ağaç', 'Dairesel koordinatlarda simetrik yayılan ağaç diyagramı.'),
    c('Hierarchies', 'Cluster', 'dendrogram', 'Küme Dendrogramı', 'Tüm yaprak düğümleri aynı hizada hizalayan hiyerarşik kümeleme ağacı.'),
    c('Hierarchies', 'Radial cluster', 'radial-tree', 'Radyal Küme Dendrogramı', 'Yaprakları dış çemberde toplayan radyal dendrogram.'),
    c('Hierarchies', 'Indented tree', 'indented-tree', 'Girintili Ağaç', 'Dosya gezgini tarzında hiyerarşik liste ve değer sütunları.'),
    c('Hierarchies', 'Phylogenetic tree', 'radial-tree', 'Filogenetik Ağaç', 'Evrimsel veya taksonomik uzaklıkları dal uzunluklarıyla gösterir.'),
    c('Hierarchies', 'Force-directed tree', 'force', 'Kuvvet Yönelimli Ağaç', 'Fizik simülasyonuyla esnek yerleşimli ağaç topolojisi.'),
    c('Hierarchies', 'Voronoi treemap', 'voronoi', 'Voronoi Ağaç Haritası', 'Çokgen hücreleri ağırlıklarına göre bölen organik hiyerarşi.'),

    // 5. Networks (11)
    c('Networks', 'Force-directed graph', 'force', 'Kuvvet Yönelimli Ağ', 'Çekim ve itim kuvvetleriyle düğümleri dengeleyen ağ grafiği.'),
    c('Networks', 'Disjoint force-directed graph', 'force', 'Ayrık Bileşenli Ağ', 'Birbirinden kopuk alt ağları merkeze doğru düzenli toplar.'),
    c('Networks', 'Mobile patent suits', 'force', 'Yönlü Patent Ağı', 'Ok uçlu ve eğri kenarlı yönlü ilişki ağı.'),
    c('Networks', 'Arc diagram', 'arc', 'Yay Diyagramı', 'Tek eksen üzerinde dizili düğümler arası yay bağlantıları.'),
    c('Networks', 'Sankey', 'sankey', 'Sankey Akış Diyagramı', 'Kaynaklardan hedeflere akan hacimleri şerit kalınlığıyla gösterir.'),
    c('Networks', 'Hierarchical edge bundling', 'edge-bundling', 'Hiyerarşik Kenar Demetleme', 'Dairesel düğümler arası bağlantıları ortak demetlerde toplar.'),
    c('Networks', 'Hierarchical edge bundling (2)', 'edge-bundling', 'Demetli Bağımlılık Ağı', 'Modül bağımlılıklarını gelen/giden renk kodlu demetlerle ayırır.'),
    c('Networks', 'Chord diagram', 'chord', 'Kiriş (Chord) Diyagramı', 'Matris akışlarını çember etrafında şeritlerle görselleştirir.'),
    c('Networks', 'Chord diagram (directed)', 'chord', 'Yönlü Kiriş Diyagramı', 'Asimetrik akış yönlerini ok uçlu kirişlerle ayırt eder.'),
    c('Networks', 'Chord dependency diagram', 'chord', 'Bağımlılık Kiriş Diyagramı', 'Yazılım veya ticaret bağımlılıklarının karşılıklı matris akışı.'),
    c('Networks', 'Bipartite graph', 'sankey', 'İki Parçalı Ağ', 'İki ayrı kategori kümesi arasındaki ağırlıklı eşleşmeler.'),

    // 6. Bars (14)
    c('Bars', 'Bar chart', 'bar', 'Dikey Çubuk Grafiği', 'Kategorik değerleri dikey sütun yükseklikleriyle karşılaştırır.'),
    c('Bars', 'Horizontal bar chart', 'barh', 'Yatay Çubuk Grafiği', 'Uzun kategori etiketleri ve sıralamalar için ideal yatay çubuklar.'),
    c('Bars', 'Diverging bar chart', 'diverging-bar', 'Iraksak Çubuk Grafiği', 'Sıfır ekseninin iki yanına uzanan pozitif/negatif değişim çubukları.'),
    c('Bars', 'Stacked bar chart', 'stacked-bar', 'Yığılmış Çubuk Grafiği', 'Toplam değerin alt kategorilere göre mutlak dağılımı.'),
    c('Bars', 'Stacked horizontal bar chart', 'barh', 'Yatay Yığılmış Çubuk', 'Yatay eksende alt bileşenleri biriktiren karşılaştırma grafiği.'),
    c('Bars', 'Stacked normalized horizontal bar', 'stacked-bar', '%100 Yığılmış Çubuk', 'Her kategoriyi %100 toplamına normalize eden oransal çubuklar.'),
    c('Bars', 'Diverging stacked bar chart', 'diverging-bar', 'Iraksak Yığılmış Çubuk', 'Likert ölçeği veya anket yanıtlarını merkez eksende dengeler.'),
    c('Bars', 'Grouped bar chart', 'grouped-bar', 'Gruplu Çubuk Grafiği', 'Alt grupları yan yana sütunlarla doğrudan kıyaslar.'),
    c('Bars', 'Grouped horizontal bar chart', 'barh', 'Yatay Gruplu Çubuk', 'Çoklu seri kategorik kıyaslamayı yatay düzende sunar.'),
    c('Bars', 'Marimekko chart', 'marimekko', 'Marimekko Grafiği', 'Hem genişlik hem yüksekliğin iki farklı metriği temsil ettiği mozaik.'),
    c('Bars', 'World history timeline', 'barh', 'Tarihsel Zaman Şeridi', 'Başlangıç ve bitiş aralıklarını yatay Gantt şeritleriyle gösterir.'),
    c('Bars', 'Calendar', 'calendar', 'Takvim Isı Haritası', 'Günlük zaman serisini hafta × gün ızgarasında renk ölçeğiyle sunar.'),
    c('Bars', 'Waterfall chart', 'diverging-bar', 'Şelale Grafiği', 'Başlangıç değerine eklenen ve çıkarılan kümülatif etkileri izler.'),
    c('Bars', 'ICICLE / Partition bar', 'icicle', 'Bölümlenmiş Çubuk', 'Tek eksenli hiyerarşik pay dağılımı.'),

    // 7. Lines (15)
    c('Lines', 'Line chart', 'line', 'Çizgi Grafiği', 'Sürekli zaman veya sıralı eksen boyunca eğilim çizgisi.'),
    c('Lines', 'Line chart, missing data', 'line', 'Eksik Verili Çizgi Grafiği', 'Kayıp gözlemleri kesikli hat veya boşluklarla açıkça işaretler.'),
    c('Lines', 'Multi-line chart', 'multi-line', 'Çoklu Çizgi Grafiği', 'Birden fazla seriyi aynı ölçek üzerinde renklerle kıyaslar.'),
    c('Lines', 'Change line chart', 'line', 'Değişim Çizgi Grafiği', 'Referans taban değerine göre yüzdelik veya mutlak değişim.'),
    c('Lines', 'Marey’s trains', 'multi-line', 'Marey Tren Çizelgesi', 'İstasyonlar ve zaman arasında sefer eğimlerini gösteren klasik diyagram.'),
    c('Lines', 'Slope chart', 'slope', 'Eğim Grafiği', 'İki zaman noktası arasındaki sıra ve değer değişimini doğrularla bağlar.'),
    c('Lines', 'Bump chart', 'bump', 'Sıralama (Bump) Grafiği', 'Dönemler boyunca sıra değişimlerini yumuşak eğrilerle izler.'),
    c('Lines', 'Cancer survival rates', 'slope', 'Sağkalım Eğim Grafiği', 'Kohortlar arası 5 ve 10 yıllık oran kıyaslaması.'),
    c('Lines', 'Candlestick chart', 'candlestick', 'Mum (Candlestick) Grafiği', 'Açılış, kapanış, en yüksek ve en düşük finansal aralıkları çizer.'),
    c('Lines', 'Variable-color line', 'line', 'Değişken Renkli Çizgi', 'Eğim veya eşik değerine göre çizgi boyunca renk değiştiren seri.'),
    c('Lines', 'Gradient encoding', 'line', 'Gradyan Kodlamalı Çizgi', 'Sıcaklık veya anomali ölçeğini sürekli renk geçişiyle gösterir.'),
    c('Lines', 'Threshold encoding', 'line', 'Eşik Kodlamalı Çizgi', 'Belirlenen kritik sınırın üstünü ve altını farklı renklendirir.'),
    c('Lines', 'Inline labels', 'multi-line', 'Satır İçi Etiketli Çizgi', 'Lejant yerine doğrudan çizgi sonlarına veya üstüne etiket yerleştirir.'),
    c('Lines', 'Directly labelled line chart', 'multi-line', 'Doğrudan Etiketli Çizgiler', 'Okuma hızını artıran sağ kenar hizalı seri etiketleri.'),
    c('Lines', 'Sparklines', 'sparkline', 'Kıvılcım Çizgileri (Sparkline)', 'Tablo satırlarına sığan kompakt mikro zaman serileri.'),

    // 8. Areas (11)
    c('Areas', 'Area chart', 'area', 'Alan Grafiği', 'Eğri ile taban çizgisi arasındaki alanı doldurarak hacmi vurgular.'),
    c('Areas', 'Area chart, missing data', 'area', 'Eksik Verili Alan Grafiği', 'Kesintili zaman aralıklarında alanı bölerek gösterir.'),
    c('Areas', 'Stacked area chart', 'stacked-area', 'Yığılmış Alan Grafiği', 'Birden çok serinin toplam hacim içindeki kümülatif katkısı.'),
    c('Areas', 'Normalized stacked area chart', 'stacked-area', '%100 Yığılmış Alan', 'Zaman içinde bileşenlerin oransal pay değişimini gösterir.'),
    c('Areas', 'Streamgraph', 'streamgraph', 'Akış Grafiği', 'Simetrik merkez eksen etrafında akan organik kategori katmanları.'),
    c('Areas', 'Difference chart', 'band', 'Fark Alan Grafiği', 'İki seri arasındaki pozitif ve negatif farkı ayrı renklerle tarar.'),
    c('Areas', 'Band chart', 'band', 'Bant Grafiği', 'Alt ve üst güven/tahmin sınırları arasındaki aralığı gösterir.'),
    c('Areas', 'Ridge line plot', 'ridgeline', 'Sırt Çizgisi (Ridgeline) Grafiği', 'Grupların yoğunluk dağılımlarını hafif bindirmeli katmanlarda sunar.'),
    c('Areas', 'Horizon chart', 'horizon', 'Ufuk (Horizon) Grafiği', 'Yüksek yoğunluklu serileri katlanmış renk bantlarıyla sıkıştırır.'),
    c('Areas', 'Realtime horizon chart', 'horizon', 'Gerçek Zamanlı Ufuk Grafiği', 'Kayan zaman penceresinde çok kanallı telemetri izleme.'),
    c('Areas', 'Stacked area with labels', 'stacked-area', 'Etiketli Yığılmış Alan', 'Her katmanın en geniş bölgesine otomatik etiket yerleştiren alan.'),

    // 9. Dots (11)
    c('Dots', 'Scatterplot', 'scatter', 'Serpilme Grafiği', 'İki sürekli değişken arasındaki korelasyon ve dağılım yapısı.'),
    c('Dots', 'Scatterplot with shapes', 'scatter', 'Şekilli Serpilme Grafiği', 'Kategorik grupları farklı geometrik simgelerle kodlar.'),
    c('Dots', 'Bubble chart', 'bubble', 'Baloncuk Grafiği', 'Üçüncü sayısal boyutu daire alanıyla kodlayan kategorik/serpilme düzeni.'),
    c('Dots', 'Spike map / Dot density', 'scatter', 'Nokta Yoğunluk Dağılımı', 'Alt birim yoğunluklarını nokta dağılımıyla yansıtır.'),
    c('Dots', 'Dot plot', 'dot-plot', 'Nokta Grafiği', 'Sıralı kategorik değerleri sıfır tabanlı tek boyutlu noktalarla sunar.'),
    c('Dots', 'Cleveland dot plot', 'dot-plot', 'Cleveland Nokta Grafiği', 'İki veya daha fazla grubun farkını yatay çizgiyle bağlayan nokta kıyaslaması.'),
    c('Dots', 'Beeswarm', 'beeswarm', 'Arı Sürüsü (Beeswarm)', 'Çakışmayı önleyerek tek eksende tüm bireysel gözlemleri gösterir.'),
    c('Dots', 'Beeswarm mirrored', 'beeswarm', 'Aynalı Arı Sürüsü', 'Merkez eksenin iki yanında simetrik dağılan nokta kümesi.'),
    c('Dots', 'Hertzsprung-Russell diagram', 'scatter', 'Hertzsprung-Russell Diyagramı', 'Ters eksenli ve renk sıcaklığı kodlu astronomik serpilme grafiği.'),
    c('Dots', 'Global temperature trends', 'scatter', 'Küresel Sıcaklık Anomalileri', 'Tarihsel referans çizgisi etrafında renk kodlu yıllık sapmalar.'),
    c('Dots', 'Bubble map (categorical)', 'bubble', 'Kategorik Baloncuk Kümesi', 'Kuvvet yerleşimli gruplanmış baloncuklar.'),

    // 10. Radial (5)
    c('Radial', 'Pie chart', 'pie', 'Pasta Grafiği', 'Bütünün parçalarını açısal dilimlerle gösteren klasik grafik.'),
    c('Radial', 'Donut chart', 'donut', 'Halka (Donut) Grafiği', 'Merkezi boşaltılmış, özet metrik taşıyabilen pasta düzeni.'),
    c('Radial', 'Radial area chart', 'radar', 'Radyal Alan Grafiği', 'Döngüsel zaman veya çok boyutlu profilleri kutupsal alanda çizer.'),
    c('Radial', 'Radial stacked bar chart', 'radial-bar', 'Radyal Yığılmış Çubuk', 'Dairesel eksen etrafında dışa doğru büyüyen yığılmış çubuklar.'),
    c('Radial', 'Radar / Spider chart', 'radar', 'Radar (Örümcek Ağı) Grafiği', 'Çoklu değişken skorlarını eşmerkezli çokgen eksenlerde kıyaslar.'),

    // 11. Annotation (8)
    c('Annotation', 'Line chart with tooltip', 'line', 'İpuçlu Çizgi Grafiği', 'En yakın veri noktasına kilitlenen etkileşimli bilgi balonu.'),
    c('Annotation', 'Multi-line tooltip', 'multi-line', 'Çoklu Seri İpucu', 'Tek dikey kılavuz çizgisi üzerinde tüm serilerin değerlerini listeler.'),
    c('Annotation', 'Voronoi labels', 'voronoi', 'Voronoi Etiket Yerleşimi', 'Etiket çakışmasını en aza indiren Voronoi hücre merkezli yerleştirme.'),
    c('Annotation', 'Occlusion', 'scatter', 'Çakışma Gizleme', 'Önem sırasına göre çakışan etiketleri otomatik gizleyen düzen.'),
    c('Annotation', 'Graticule labels', 'geo-projection', 'Enlem-Boylam Etiketleri', 'Harita ızgara çizgilerinin kenar koordinat etiketlemesi.'),
    c('Annotation', 'Styled axes', 'line', 'Özel Stil Eksenler', 'Kesikli kılavuz çizgileri ve temiz tipografik eksen biçimlendirmesi.'),
    c('Annotation', 'Color legend', 'heatmap', 'Renk Lejantı', 'Sürekli, aralıklı ve kategorik renk ölçekleri için standart lejant.'),
    c('Annotation', 'Annotated trendline', 'scatter', 'Açıklamalı Eğilim Doğrusu', 'Önemli kırılma noktalarını ok ve notlarla vurgulayan grafik.'),

    // 12. Maps (22)
    c('Maps', 'Choropleth', 'choropleth', 'Koroplet Harita', 'İdari bölgeleri sayısal gösterge yoğunluğuna göre renklendirir.'),
    c('Maps', 'Bivariate choropleth', 'choropleth', 'İki Değişkenli Koroplet', 'İki metriği 3×3 renk matrisiyle aynı haritada birleştirir.'),
    c('Maps', 'Value-by-alpha map', 'choropleth', 'Alfa Değerli Harita', 'İkinci değişkeni saydamlık (alpha) kanalıyla kodlayan harita.'),
    c('Maps', 'Dot density map', 'bubble-map', 'Nokta Yoğunluk Haritası', 'Nüfus veya olay dağılımını çok sayıda küçük noktayla gösterir.'),
    c('Maps', 'Spike map', 'spike-map', 'Sivri Uç (Spike) Haritası', 'Bölgesel büyüklükleri harita üzerinde dikey iğne yüksekliğiyle sunar.'),
    c('Maps', 'Bubble map', 'bubble-map', 'Baloncuk Haritası', 'Bölge merkezlerine orantılı daireler yerleştiren tematik harita.'),
    c('Maps', 'Non-contiguous cartogram', 'cartogram', 'Ayrık Kartogram', 'Bölgeleri kendi içinde ölçekleyerek değer büyüklüğünü vurgular.'),
    c('Maps', 'Dorling cartogram', 'cartogram', 'Dorling Kartogramı', 'Coğrafi bölgeleri komşuluğu koruyan orantılı dairelere dönüştürür.'),
    c('Maps', 'World map', 'geo-projection', 'Dünya Haritası (Natural Earth)', 'Doğal Dünya projeksiyonuyla temiz kıta ve ülke sınırları.'),
    c('Maps', 'Projection comparison', 'geo-projection', 'Projeksiyon Karşılaştırması', 'Farklı harita projeksiyonlarının alan ve açı bozulmalarını kıyaslar.'),
    c('Maps', 'Tissot’s indicatrix', 'geo-projection', 'Tissot İndikatrisi', 'Harita projeksiyon bozulmalarını eşmerkezli elipslerle ölçer.'),
    c('Maps', 'Antimeridian cutting', 'geo-projection', '180° Meridyen Kesimi', 'Tarih değiştirme çizgisini aşan poligonların doğru kırpılması.'),
    c('Maps', 'U.S. state map', 'choropleth', 'Bölgesel Vektör Harita', 'TopoJSON tabanlı il/eyalet sınır katmanı.'),
    c('Maps', 'County-level choropleth', 'choropleth', 'İlçe Düzeyi Koroplet', 'Yüksek çözünürlüklü alt idari birim yoğunluk haritası.'),
    c('Maps', 'State hexgrid', 'hexbin', 'Altıgen Bölge Izgarası', 'Her idari birimi eşit boyutlu altıgenle temsil eden harita.'),
    c('Maps', 'Voronoi airmap', 'voronoi', 'Voronoi Havalimanı Haritası', 'En yakın istasyon etki alanlarını küresel Voronoi hücreleriyle çizer.'),
    c('Maps', 'Vector field', 'contour', 'Rüzgar / Akım Vektör Alanı', 'Yön ve hız büyüklüğünü oklarla gösteren meteorolojik harita.'),
    c('Maps', 'Earthquakes', 'bubble-map', 'Deprem Büyüklük Haritası', 'Sismik olayları derinlik ve büyüklüğe göre haritalar.'),
    c('Maps', 'Contours (geo)', 'contour', 'Coğrafi Kontur Haritası', 'Sürekli mekansal yüzeyin eşdeğer kontur katmanları.'),
    c('Maps', 'Raster + vector', 'geo-projection', 'Raster ve Vektör Katman', 'Kabartma/ısı tabanı üzerine vektör sınır bindirmesi.'),
    c('Maps', 'Flight routes', 'arc', 'Uçuş Rotaları Haritası', 'Büyük daire (great-circle) yaylarıyla küresel bağlantılar.'),
    c('Maps', 'Clipped map', 'geo-projection', 'Kırpılmış Projeksiyon', 'Özel sınır poligonuna göre maskelenmiş harita görünümü.'),

    // 13. Essays (4)
    c('Essays', 'Learn D3', 'essay', 'D3 Temelleri Denemesi', 'Veri bağlama, ölçekler ve eksenlerin adım adım görsel anlatımı.'),
    c('Essays', 'The grammar of graphics', 'essay', 'Grafik Dilbilgisi', 'Estetik eşleme, geometriler ve istatistiksel dönüşüm katmanları.'),
    c('Essays', 'Color schemes', 'heatmap', 'Renk Şemaları Rehberi', 'Ardışık, ıraksak ve kategorik renk paletlerinin algısal tasarımı.'),
    c('Essays', 'Visualizing uncertainty', 'band', 'Belirsizliği Görselleştirme', 'Güven aralıkları, kestirim bantları ve olasılık dağılımlarının sunumu.'),

    // 14. Just for fun (13)
    c('Just for fun', 'Polar clock', 'radial-bar', 'Kutupsal Saat', 'Saniye, dakika, saat ve günü eşmerkezli yaylarla gösteren saat.'),
    c('Just for fun', 'Epicyclic gearing', 'gear', 'Episiklik Dişli Sistemi', 'Birbirini döndüren parametrik dişli çarkların kinematik animasyonu.'),
    c('Just for fun', 'Owls to the max', 'circle-pack', 'Dörtlü Ağaç (Quadtree) Bölme', 'Görüntü varyansına göre kareleri özyinelemeli alt karelere böler.'),
    c('Just for fun', 'Voronoi stippling', 'voronoi', 'Voronoi Noktalama', 'Lloyd gevşetmesiyle yoğunluğa göre dağılan estetik nokta bulutu.'),
    c('Just for fun', 'Delaunay triangulation', 'delaunay', 'Delaunay Üçgenlemesi', 'Nokta kümesi üzerinde maksimum iç açılı üçgen ağı oluşturur.'),
    c('Just for fun', 'Ulam spiral', 'spiral', 'Ulam Asal Spirali', 'Tam sayı spiralinde asal sayıların diyagonal örüntülerini gösterir.'),
    c('Just for fun', 'Word cloud', 'bubble', 'Kelime Bulutu', 'Terim frekanslarını çakışmasız tipografik yerleşimle sunar.'),
    c('Just for fun', 'Phyllotaxis', 'spiral', 'Fillotaksi Spirali', 'Altın açı (137.5°) ile doğadaki ayçiçeği tohum dizilimini üretir.'),
    c('Just for fun', '10PRINT', 'delaunay', '10PRINT Labirent', 'Rastgele diyagonal çizgilerle üretilen geometrik labirent deseni.'),
    c('Just for fun', 'Random walk', 'line', 'Rastgele Yürüyüş', 'Stokastik adımların birikimli yörüngesini çizer.'),
    c('Just for fun', 'Mandelbrot / Julia', 'contour', 'Fraktal Kontur', 'Karmaşık düzlemde kaçış zamanı fraktal yoğunluk yüzeyi.'),
    c('Just for fun', 'Gravity & orbits', 'orbit', 'Yörünge Dinamiği', 'Merkezi çekim alanı etrafında Kepler yörüngeleri.'),
    c('Just for fun', 'Boids flocking', 'force', 'Sürü (Boids) Simülasyonu', 'Hizalama, ayrılma ve birleşme kurallarıyla hareket eden parçacıklar.')
  ];

  function getChartCode(item) {
    const title = item.title;
    const ttlTR = item.titleTR || title;
    const k = item.kind;
    let rCode = '';
    let pyCode = '';

    if (k === 'bar' || k === 'barh' || k === 'grouped-bar' || k === 'stacked-bar' || k === 'diverging-bar' || k === 'marimekko') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'df <- data.frame(',
        '  kategori = c("A", "B", "C", "D", "E", "F"),',
        '  deger    = c(42, 68, 35, 81, 54, 63),',
        '  grup     = c("G1", "G1", "G2", "G2", "G1", "G2")',
        ')',
        k === 'barh'
          ? `ggplot(df, aes(reorder(kategori, deger), deger)) +\n  geom_col(fill = "#4A8B8C") + coord_flip() +\n  labs(title = "${ttlTR}", x = NULL, y = "Değer") + theme_minimal()`
          : k === 'grouped-bar'
            ? `ggplot(df, aes(kategori, deger, fill = grup)) +\n  geom_col(position = "dodge") + scale_fill_manual(values = c("#4A8B8C", "#B88A44")) +\n  labs(title = "${ttlTR}") + theme_minimal()`
            : k === 'stacked-bar'
              ? `ggplot(df, aes(grup, deger, fill = kategori)) +\n  geom_col(position = "fill") + labs(title = "${ttlTR}", y = "Oran") + theme_minimal()`
              : k === 'diverging-bar'
                ? `df$fark <- df$deger - mean(df$deger)\nggplot(df, aes(reorder(kategori, fark), fark, fill = fark > 0)) +\n  geom_col() + coord_flip() + labs(title = "${ttlTR}") + theme_minimal()`
                : `ggplot(df, aes(kategori, deger)) +\n  geom_col(fill = "#4A8B8C") + labs(title = "${ttlTR}") + theme_minimal()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Matplotlib & Seaborn)`,
        'import pandas as pd',
        'import seaborn as sns',
        'import matplotlib.pyplot as plt',
        '',
        'df = pd.DataFrame({',
        '    "kategori": ["A", "B", "C", "D", "E", "F"],',
        '    "deger": [42, 68, 35, 81, 54, 63],',
        '    "grup": ["G1", "G1", "G2", "G2", "G1", "G2"]',
        '})',
        k === 'barh'
          ? `df_s = df.sort_values("deger")\nplt.barh(df_s["kategori"], df_s["deger"], color="#4A8B8C")`
          : k === 'grouped-bar'
            ? `sns.barplot(data=df, x="kategori", y="deger", hue="grup", palette=["#4A8B8C", "#B88A44"])`
            : k === 'diverging-bar'
              ? `df["fark"] = df["deger"] - df["deger"].mean()\ncolors = ["#4A8B8C" if v > 0 else "#F59E0B" for v in df["fark"]]\nplt.barh(df["kategori"], df["fark"], color=colors)`
              : `plt.bar(df["kategori"], df["deger"], color="#4A8B8C")`,
        `plt.title("${ttlTR}")`,
        'plt.tight_layout(); plt.show()'
      ].join('\n');
    } else if (k === 'line' || k === 'multi-line' || k === 'slope' || k === 'bump' || k === 'sparkline' || k === 'candlestick' || k === 'bollinger') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'set.seed(42)',
        'df <- data.frame(t = 1:40, y = cumsum(rnorm(40, 0.4, 2.2)), y2 = cumsum(rnorm(40, 0.2, 1.8)))',
        k === 'multi-line'
          ? `ggplot(df, aes(t)) + geom_line(aes(y = y, colour = "Seri A"), linewidth = 1) +\n  geom_line(aes(y = y2, colour = "Seri B"), linewidth = 1) +\n  labs(title = "${ttlTR}") + theme_minimal()`
          : k === 'bollinger'
            ? `library(zoo)\ndf$ma <- rollmean(df$y, 7, fill = NA)\ndf$sd <- rollapply(df$y, 7, sd, fill = NA)\nggplot(df, aes(t, y)) + geom_ribbon(aes(ymin = ma - 2*sd, ymax = ma + 2*sd), alpha = 0.2, fill = "#4A8B8C") + geom_line() + geom_line(aes(y = ma), colour = "#4A8B8C") + theme_minimal()`
            : `ggplot(df, aes(t, y)) + geom_line(colour = "#4A8B8C", linewidth = 1.1) +\n  labs(title = "${ttlTR}", x = "Zaman", y = "Değer") + theme_minimal()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Matplotlib & Pandas)`,
        'import numpy as np, pandas as pd, matplotlib.pyplot as plt',
        'rng = np.random.default_rng(42)',
        't = np.arange(1, 41)',
        'y = np.cumsum(rng.normal(0.4, 2.2, size=40))',
        k === 'bollinger'
          ? 's = pd.Series(y)\nma = s.rolling(7).mean(); sd = s.rolling(7).std()\nplt.fill_between(t, ma - 2*sd, ma + 2*sd, color="#4A8B8C", alpha=0.2)\nplt.plot(t, y, color="#94A3B8"); plt.plot(t, ma, color="#4A8B8C")'
          : k === 'multi-line'
            ? 'y2 = np.cumsum(rng.normal(0.2, 1.8, size=40))\nplt.plot(t, y, color="#4A8B8C", label="Seri A")\nplt.plot(t, y2, color="#B88A44", label="Seri B"); plt.legend()'
            : 'plt.plot(t, y, color="#4A8B8C", linewidth=2)',
        `plt.title("${ttlTR}"); plt.tight_layout(); plt.show()`
      ].join('\n');
    } else if (k === 'area' || k === 'stacked-area' || k === 'streamgraph' || k === 'horizon' || k === 'band' || k === 'ridgeline') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'df <- expand.grid(x = 1:30, grup = c("A", "B", "C"))',
        'df$y <- abs(sin(df$x / 4 + as.numeric(df$grup)) * 15 + 10)',
        `ggplot(df, aes(x, y, fill = grup)) + geom_area(alpha = 0.75) +\n  scale_fill_manual(values = c("#4A8B8C", "#396E6F", "#B88A44")) +\n  labs(title = "${ttlTR}") + theme_minimal()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Matplotlib)`,
        'import numpy as np, matplotlib.pyplot as plt',
        'x = np.arange(1, 31)',
        'y1 = np.abs(np.sin(x / 4) * 15 + 10)',
        'y2 = np.abs(np.cos(x / 5) * 12 + 8)',
        'y3 = np.abs(np.sin(x / 3 + 1) * 10 + 7)',
        'plt.stackplot(x, y1, y2, y3, labels=["A", "B", "C"], colors=["#4A8B8C", "#396E6F", "#B88A44"], alpha=0.8)',
        `plt.legend(); plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'scatter' || k === 'bubble' || k === 'beeswarm' || k === 'dot-plot' || k === 'splom' || k === 'interactive-brush' || k === 'qq' || k === 'histogram' || k === 'kde' || k === 'boxplot' || k === 'violin' || k === 'heatmap' || k === 'contour' || k === 'hexbin') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'set.seed(42)',
        'df <- data.frame(x = rnorm(120), y = rnorm(120), g = sample(c("G1", "G2", "G3"), 120, TRUE), s = runif(120, 2, 10))',
        'df$y <- 0.65 * df$x + df$y * 0.7',
        k === 'histogram' || k === 'kde'
          ? `ggplot(df, aes(x)) + geom_histogram(aes(y = after_stat(density)), bins = 18, fill = "#396E6F", alpha = 0.5) + geom_density(colour = "#4A8B8C", linewidth = 1.1) + labs(title = "${ttlTR}") + theme_minimal()`
          : k === 'boxplot' || k === 'violin'
            ? `ggplot(df, aes(g, y, fill = g)) + geom_${k === 'violin' ? 'violin' : 'boxplot'}(alpha = 0.7) + labs(title = "${ttlTR}") + theme_minimal()`
            : k === 'qq'
              ? `ggplot(df, aes(sample = x)) + stat_qq(colour = "#4A8B8C") + stat_qq_line() + labs(title = "${ttlTR}") + theme_minimal()`
              : k === 'hexbin'
                ? `ggplot(df, aes(x, y)) + geom_hex() + scale_fill_viridis_c() + labs(title = "${ttlTR}") + theme_minimal()`
                : `ggplot(df, aes(x, y, colour = g, size = s)) + geom_point(alpha = 0.78) + labs(title = "${ttlTR}") + theme_minimal()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Seaborn & SciPy)`,
        'import numpy as np, pandas as pd, seaborn as sns, matplotlib.pyplot as plt',
        'rng = np.random.default_rng(42)',
        'x = rng.normal(size=120)',
        'df = pd.DataFrame({"x": x, "y": 0.65 * x + rng.normal(scale=0.7, size=120), "g": rng.choice(["G1", "G2", "G3"], 120), "s": rng.uniform(20, 200, 120)})',
        k === 'histogram' || k === 'kde'
          ? 'sns.histplot(df["x"], kde=True, color="#4A8B8C")'
          : k === 'boxplot'
            ? 'sns.boxplot(data=df, x="g", y="y", palette=["#4A8B8C", "#396E6F", "#B88A44"])'
            : k === 'violin'
              ? 'sns.violinplot(data=df, x="g", y="y", palette=["#4A8B8C", "#396E6F", "#B88A44"])'
              : k === 'qq'
                ? 'from scipy import stats\nstats.probplot(df["x"], dist="norm", plot=plt)'
                : k === 'hexbin'
                  ? 'plt.hexbin(df["x"], df["y"], gridsize=18, cmap="YlGnBu")'
                  : 'sns.scatterplot(data=df, x="x", y="y", hue="g", size="s", palette=["#4A8B8C", "#B88A44", "#A78BFA"])',
        `plt.title("${ttlTR}"); plt.tight_layout(); plt.show()`
      ].join('\n');
    } else if (k === 'sankey') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / networkD3)`,
        'library(networkD3)',
        'nodes <- data.frame(name = c("Giriş", "Temizleme", "ANOVA", "Regresyon", "Rapor"))',
        'links <- data.frame(source = c(0,0,1,1,2,3), target = c(1,2,2,3,4,4), value = c(40,20,25,15,45,15))',
        'sankeyNetwork(Links = links, Nodes = nodes, Source = "source", Target = "target", Value = "value", NodeID = "name")'
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Plotly Graph Objects)`,
        'import plotly.graph_objects as go',
        'fig = go.Figure(go.Sankey(',
        '    node=dict(label=["Giriş", "Temizleme", "ANOVA", "Regresyon", "Rapor"], color="#4A8B8C"),',
        '    link=dict(source=[0,0,1,1,2,3], target=[1,2,2,3,4,4], value=[40,20,25,15,45,15])',
        '))',
        `fig.update_layout(title_text="${ttlTR}"); fig.show()`
      ].join('\n');
    } else if (k === 'chord') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / circlize)`,
        'library(circlize)',
        'mat <- matrix(c(0,12,8, 10,0,15, 6,9,0), nrow = 3, dimnames = list(c("A","B","C"), c("A","B","C")))',
        'chordDiagram(mat, grid.col = c("#4A8B8C", "#B88A44", "#6DA8A9"))'
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / HoloViews Chord)`,
        'import pandas as pd, holoviews as hv',
        'hv.extension("bokeh")',
        'links = pd.DataFrame([("A","B",12),("A","C",8),("B","C",15),("C","A",6)], columns=["source","target","value"])',
        'hv.Chord(links).opts(cmap="Teal", edge_color="source")'
      ].join('\n');
    } else if (k === 'dendrogram' || k === 'radial-tree') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / stats::hclust)`,
        'hc <- hclust(dist(scale(USArrests)), method = "ward.D2")',
        `plot(hc, main = "${ttlTR}", xlab = "", sub = "")`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / SciPy Dendrogram)`,
        'from scipy.cluster.hierarchy import linkage, dendrogram',
        'import seaborn as sns, matplotlib.pyplot as plt',
        'df = sns.load_dataset("iris").drop(columns=["species"])',
        'Z = linkage(df, method="ward")',
        `dendrogram(Z, truncate_mode="level", p=4); plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'pie' || k === 'donut' || k === 'radial-bar' || k === 'radar') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'df <- data.frame(kat = c("A","B","C","D"), pay = c(35, 28, 22, 15))',
        k === 'radar'
          ? `ggplot(df, aes(kat, pay, group = 1)) + geom_polygon(fill = "#4A8B8C", alpha = 0.35, colour = "#4A8B8C") + coord_polar() + labs(title = "${ttlTR}") + theme_minimal()`
          : `ggplot(df, aes(x = ${k === 'donut' ? 2 : '""'}, y = pay, fill = kat)) + geom_col() + coord_polar("y") + ${k === 'donut' ? 'xlim(0.5, 2.5) + ' : ''}labs(title = "${ttlTR}") + theme_void()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Matplotlib)`,
        'import matplotlib.pyplot as plt',
        'labels = ["A", "B", "C", "D"]; sizes = [35, 28, 22, 15]',
        'colors = ["#4A8B8C", "#B88A44", "#6DA8A9", "#C99B52"]',
        k === 'donut'
          ? `plt.pie(sizes, labels=labels, colors=colors, wedgeprops=dict(width=0.42), autopct="%1.0f%%")`
          : `plt.pie(sizes, labels=labels, colors=colors, autopct="%1.0f%%")`,
        `plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'calendar') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        'df <- expand.grid(hafta = 1:20, gun = factor(1:7))',
        'df$deger <- runif(nrow(df), 0, 100)',
        `ggplot(df, aes(hafta, gun, fill = deger)) + geom_tile(colour = "#13161A") + scale_fill_gradient(low = "#1B2028", high = "#4A8B8C") + labs(title = "${ttlTR}") + theme_minimal()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Seaborn Heatmap)`,
        'import numpy as np, seaborn as sns, matplotlib.pyplot as plt',
        'data = np.random.default_rng(42).uniform(0, 100, size=(7, 20))',
        `sns.heatmap(data, cmap="YlGnBu", linewidths=0.8); plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'voronoi' || k === 'delaunay') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / deldir)`,
        'library(deldir)',
        'set.seed(42); x <- runif(30); y <- runif(30)',
        `plot(deldir(x, y), wlines = "${k === 'voronoi' ? 'tess' : 'triang'}", main = "${ttlTR}")`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / SciPy Spatial)`,
        `import numpy as np, matplotlib.pyplot as plt\nfrom scipy.spatial import ${k === 'voronoi' ? 'Voronoi, voronoi_plot_2d' : 'Delaunay'}`,
        'pts = np.random.default_rng(42).random((30, 2))',
        k === 'voronoi'
          ? 'vor = Voronoi(pts); voronoi_plot_2d(vor, show_vertices=False)'
          : 'tri = Delaunay(pts); plt.triplot(pts[:,0], pts[:,1], tri.simplices, color="#4A8B8C"); plt.plot(pts[:,0], pts[:,1], "o", color="#B88A44")',
        `plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'treemap' || k === 'sunburst' || k === 'circle-pack' || k === 'icicle' || k === 'indented-tree') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / treemap & igraph)`,
        'library(treemap)',
        'df <- data.frame(',
        '  ana = c("İstatistik", "İstatistik", "Veri", "Veri", "Model", "Model"),',
        '  alt = c("ANOVA", "t-Testi", "Temizleme", "Dönüşüm", "Regresyon", "PCA"),',
        '  deger = c(32, 24, 28, 18, 40, 22)',
        ')',
        `treemap(df, index = c("ana", "alt"), vSize = "deger", title = "${ttlTR}")`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Plotly Express)`,
        'import plotly.express as px',
        'df = {',
        '    "ana": ["İstatistik", "İstatistik", "Veri", "Veri", "Model", "Model"],',
        '    "alt": ["ANOVA", "t-Testi", "Temizleme", "Dönüşüm", "Regresyon", "PCA"],',
        '    "deger": [32, 24, 28, 18, 40, 22]',
        '}',
        `fig = px.${k === 'sunburst' ? 'sunburst' : 'treemap'}(df, path=["ana", "alt"], values="deger", title="${ttlTR}")`,
        'fig.show()'
      ].join('\n');
    } else if (k === 'force' || k === 'sankey' || k === 'chord' || k === 'arc' || k === 'edge-bundling') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / igraph)`,
        'library(igraph)',
        'kenarlar <- data.frame(from = c("A","A","B","C","D","E"), to = c("B","C","D","E","F","A"))',
        'g <- graph_from_data_frame(kenarlar, directed = TRUE)',
        `plot(g, vertex.color = "#4A8B8C", vertex.size = 24, main = "${ttlTR}")`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / NetworkX)`,
        'import networkx as nx, matplotlib.pyplot as plt',
        'G = nx.Graph([("A","B"), ("A","C"), ("B","D"), ("C","E"), ("D","F"), ("E","A")])',
        'pos = nx.spring_layout(G, seed=42)',
        'nx.draw(G, pos, with_labels=True, node_color="#4A8B8C", node_size=700, edge_color="#64748B")',
        `plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    } else if (k === 'choropleth' || k === 'cartogram' || k === 'spike-map' || k === 'bubble-map' || k === 'geo-projection') {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / sf & ggplot2)`,
        'library(ggplot2); library(maps)',
        'world <- map_data("world")',
        `ggplot(world, aes(long, lat, group = group)) +\n  geom_polygon(fill = "#0D141B", colour = "#4A8B8C", linewidth = 0.25) +\n  coord_quickmap() + labs(title = "${ttlTR}") + theme_void()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Plotly Express)`,
        'import plotly.express as px',
        'df = px.data.gapminder().query("year == 2007")',
        `fig = px.choropleth(df, locations="iso_alpha", color="lifeExp", hover_name="country", title="${ttlTR}", color_continuous_scale="Teal")`,
        'fig.show()'
      ].join('\n');
    } else {
      rCode = [
        `# Kamgouz — ${ttlTR} (R / ggplot2)`,
        'library(ggplot2)',
        't <- seq(0, 6 * pi, length.out = 240)',
        'df <- data.frame(x = t * cos(t), y = t * sin(t), v = t)',
        `ggplot(df, aes(x, y, colour = v)) + geom_path(linewidth = 1) +\n  scale_colour_gradient(low = "#396E6F", high = "#4A8B8C") +\n  coord_equal() + labs(title = "${ttlTR}") + theme_void()`
      ].join('\n');

      pyCode = [
        `# Kamgouz — ${ttlTR} (Python / Matplotlib)`,
        'import numpy as np, matplotlib.pyplot as plt',
        't = np.linspace(0, 6 * np.pi, 240)',
        'plt.plot(t * np.cos(t), t * np.sin(t), color="#4A8B8C", linewidth=1.8)',
        `plt.axis("equal"); plt.title("${ttlTR}"); plt.show()`
      ].join('\n');
    }

    return { rCode, pyCode, title, ttlTR };
  }

  function getByCategory(catId) {
    if (!catId || catId === 'ALL') return CHARTS;
    return CHARTS.filter(x => x.category === catId);
  }

  function getById(id) {
    return CHARTS.find(x => x.id === id) || null;
  }

  return {
    CATEGORIES,
    CHARTS,
    getChartCode,
    getByCategory,
    getById
  };
});
