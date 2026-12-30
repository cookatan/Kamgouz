/* ============================================================================
 * Kamgouz — Prismind Media 50 Hazır /kod Görsel Prompt Kütüphanesi (v4.0)
 * ----------------------------------------------------------------------------
 * Kaynak: https://prismindmedia.com/chatgpt-gorsel-promptlari/
 * 10 Kategori, 50 verbatim /kod promptu, 5 önerilen kombinasyon, 6 modifier
 * grubu, yeniden kullanılabilir şablon ve her kod için sahneye özel 4:3 SVG.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.prismindPromptsData = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CATEGORIES = [
    { id: 'teknik', label: 'Teknik & Kesit', count: 5 },
    { id: 'diyagram', label: 'Diyagram & Süreç', count: 6 },
    { id: '3d', label: '3D & Perspektif', count: 3 },
    { id: 'arayuz', label: 'Arayüz & Ürün', count: 3 },
    { id: 'marka', label: 'Marka & Sunum', count: 8 },
    { id: 'fotograf', label: 'Fotoğraf & Film', count: 3 },
    { id: 'stil', label: 'Stil & Estetik', count: 7 },
    { id: 'illustrasyon', label: 'İllüstrasyon', count: 6 },
    { id: 'editoryal', label: 'Editoryal & Sosyal', count: 5 },
    { id: 'veri', label: 'Veri & Harita', count: 4 }
  ];

  function p(num, code, category, catLabel, desc, prompt, format) {
    return {
      id: `pm-${code.slice(1)}`,
      num,
      code,
      slug: code.slice(1),
      category,
      catLabel,
      desc,
      prompt,
      format: format || '4:3',
      image: `assets/prompts/pm-${String(num).padStart(2, '0')}.webp`
    };
  }

  const PROMPTS = [
    // 1. Teknik & Kesit (1-5)
    p(1, '/xray', 'teknik', 'Teknik & Kesit', 'Bir nesnenin iç yapısını veya gizli mekanizmasını ortaya çıkarır.', '/xray an ultrathin open laptop revealing battery, motherboard, SSD and fans through a translucent shell. Photorealistic technical illustration, dark background, glowing contour lines. 4:3 format. No text, no logos, no brands.', '4:3'),
    p(2, '/explodedview', 'teknik', 'Teknik & Kesit', 'Parçaları patlatılmış (exploded) görünümde ayırır.', '/explodedview a DSLR camera with body, lens, mirror, sensor and battery floating apart and aligned along one axis. Neutral grey background, studio light, soft shadows. 4:3 format. No text, no logos.', '4:3'),
    p(3, '/blueprint', 'teknik', 'Teknik & Kesit', 'Çizgi, ölçü ve anotasyonlarla mavi teknik plan.', '/blueprint a professional quadcopter drone, top and side view with dimensions and axis lines. Classic blue technical plan, thin white stroke, background grid. 4:3 format. No logos.', '4:3'),
    p(4, '/cutaway', 'teknik', 'Teknik & Kesit', 'İç yapıyı gösteren kesit (cross-section) görünümü.', '/cutaway an espresso machine sliced in half, showing boiler, pump, water circuit and portafilter. Clean cut, realistic materials, side light. 4:3 format. No text, no brands.', '4:3'),
    p(5, '/anatomy', 'teknik', 'Teknik & Kesit', 'Bir nesne, sistem veya kavramın anatomik parçalanışı.', '/anatomy of a sales funnel drawn as a sectioned organ: awareness, interest, decision and close, each layer in a different tone. Scientific plate style, bone-white background. 4:3 format. Legible English labels.', '4:3'),

    // 2. Diyagram & Süreç (6-11)
    p(6, '/infographic', 'diyagram', 'Diyagram & Süreç', 'Yapılandırılmış, açıklayıcı infografik.', '/infographic how a technical SEO audit works in five blocks: crawling, indexing, performance, content and linking. Clean design, three colours, flat icons, generous white space. Vertical 4:5 format. Legible English text, five blocks maximum.', '4:5'),
    p(7, '/beforeafter', 'diyagram', 'Diyagram & Süreç', 'Görsel önce / sonra karşılaştırması.', '/beforeafter a landing page split in two halves: left cluttered, messy and slow; right clean, hierarchical and conversion-driven. 16:9 format, marked centre divider. No real text, only simulated blocks.', '16:9'),
    p(8, '/timeline', 'diyagram', 'Diyagram & Süreç', 'Görsel zaman çizelgesi.', '/timeline horizontal of a web project with six milestones: briefing, architecture, design, development, testing and launch. Flat style, one accent colour, simple icons. 16:9 format. Short English labels.', '16:9'),
    p(9, '/flowchart', 'diyagram', 'Diyagram & Süreç', 'Akış şeması veya süreç diyagramı.', '/flowchart of the lead capture and qualification process, with diamond decision nodes and two final branches. Clean style, light background, crisp arrows. 4:3 format. Legible English text.', '4:3'),
    p(10, '/mindmap', 'diyagram', 'Diyagram & Süreç', 'Zihin haritası (mind map).', '/mindmap of an SEO content strategy with a central node and four branches: research, production, distribution and measurement. Organic stroke, soft palette. 4:3 format. English labels.', '4:3'),
    p(11, '/diagram', 'diyagram', 'Diyagram & Süreç', 'Teknik veya kavramsal şema.', '/diagram of a web architecture with browser, CDN, server, cache layer and database connected by arrows. Clean technical style, rounded boxes, two colours. 16:9 format.', '16:9'),

    // 3. 3D & Perspektif (12-14)
    p(12, '/isometric', '3d', '3D & Perspektif', 'İzometrik 3D perspektif.', '/isometric a small AI automation office: desks, servers, screens with charts and plants. Clean isometric perspective, three-colour palette, soft shadows. 1:1 format. No text.', '1:1'),
    p(13, '/3d', '3d', '3D & Perspektif', '3D render veya üç boyutlu görünüm.', '/3d an automation icon made of gears and a lightning bolt, frosted glass and brushed metal materials. Neutral gradient background, soft studio light. 1:1 format. No text.', '1:1'),
    p(14, '/clay', '3d', '3D & Perspektif', 'Kil (clay) dokusunda 3D illüstrasyon.', '/clay a friendly round-bodied assistant robot waving, matte plasticine finish, pastel palette. Plain light background, soft shadow. 1:1 format. No text.', '1:1'),

    // 4. Arayüz & Ürün (15-17)
    p(15, '/wireframe', 'arayuz', 'Arayüz & Ürün', 'Arayüzün yapısal wireframe\'i (düşük detay).', '/wireframe low-fidelity homepage for an agency: header, hero, three services, case studies and footer. Grey boxes, simulated text lines, no colour. 4:3 format.', '4:3'),
    p(16, '/ui', 'arayuz', 'Arayüz & Ürün', 'Ürün arayüzü tasarımı.', '/ui of a dark-theme SaaS analytics panel: sidebar, metric cards, line chart and table. Crisp typography, one accent colour. 16:9 format. Legible placeholder text.', '16:9'),
    p(17, '/dashboard', 'arayuz', 'Arayüz & Ürün', 'Metrik veya kontrol paneli.', '/dashboard of campaign performance with four KPI cards, a bar chart and a funnel. Light theme, tidy grid, one accent colour. 16:9 format. Placeholder figures.', '16:9'),

    // 5. Marka & Sunum (18-25)
    p(18, '/poster', 'marka', 'Marka & Sunum', 'Tanıtım afişi.', '/poster for an artificial intelligence event: central geometric shape, large typography, two inks and generous negative space. Vertical 4:5 format. English text, three lines maximum.', '4:5'),
    p(19, '/editorial', 'marka', 'Marka & Sunum', 'Editoryal sanat yönetimiyle görsel/kapak.', '/editorial half-body portrait of a consultant in a minimalist office, side window light, sober palette, negative space on the left for a headline. 4:5 format. No text.', '4:5'),
    p(20, '/productshot', 'marka', 'Marka & Sunum', 'Ticari ürün fotoğrafçılığı.', '/productshot of an unbranded smartphone on a marble pedestal, neutral gradient background, studio light with a soft reflection and short shadow. 1:1 format. No logos.', '1:1'),
    p(21, '/mockup', 'marka', 'Marka & Sunum', 'Bir tasarımın cihaz veya yüzey üzerinde sunumu.', '/mockup of a website shown at once on laptop, phone and tablet on a light desk, three-quarter view, natural light. 16:9 format. Simulated screens, no logos.', '16:9'),
    p(22, '/packaging', 'marka', 'Marka & Sunum', 'Ambalaj tasarımı veya görselleştirmesi.', '/packaging of a premium coffee bag with a minimalist two-ink label, next to loose beans. Matte background, warm side light. 1:1 format. Fictional brand, no real logos.', '1:1'),
    p(23, '/logo', 'marka', 'Marka & Sunum', 'Kimlik veya logo konsepti.', '/logo abstract mark for an automation platform: connected nodes forming an N, uniform geometric stroke, monochrome on a light background. 1:1 format. Fictional brand.', '1:1'),
    p(24, '/brandboard', 'marka', 'Marka & Sunum', 'Marka panosu: renk, tipografi ve varlıklar.', '/brandboard for a Mediterranean tech brand: five-colour palette, two typefaces, textures and three icons laid out on a grid. 4:3 format. Fictional brand, short labels.', '4:3'),
    p(25, '/moodboard', 'marka', 'Marka & Sunum', 'Görsel ilham panosu (moodboard).', '/moodboard for a sustainable tourism brand: nine-image mosaic with coastline, natural materials, typography and a warm palette. 4:3 format. No text over the photos.', '4:3'),

    // 6. Fotoğraf & Film (26-28)
    p(26, '/photorealistic', 'fotograf', 'Fotoğraf & Film', 'Gerçekçi fotoğrafik görünüm.', '/photorealistic half-body professional portrait beside a window, soft diffused light, neutral blurred background, realistic skin and fabric detail. 4:5 format. No text.', '4:5'),
    p(27, '/cinematic', 'fotograf', 'Fotoğraf & Film', 'Sinematik estetik.', '/cinematic a coastal city at dawn seen from a viewpoint, low mist, anamorphic flares and a cool palette with a warm accent. 16:9 format. No text.', '16:9'),
    p(28, '/filmstill', 'fotograf', 'Fotoğraf & Film', 'Film karesi (film still).', '/filmstill of an entrepreneur working at night in front of two screens, monitor light on the face, film grain and high contrast. 16:9 format. No text.', '16:9'),

    // 7. Stil & Estetik (29-35)
    p(29, '/vintage', 'stil', 'Stil & Estetik', 'Retro veya eskitilmiş görünüm.', '/vintage travel poster of a Mediterranean coast in 1950s style: flat illustration, desaturated colours, printed-paper texture. Vertical 4:5 format. English text, one line only.', '4:5'),
    p(30, '/retro', 'stil', 'Stil & Estetik', 'Geçmiş bir dönemin estetiği.', '/retro a 1990s computer interface on a CRT screen: grey windows, bevelled buttons, bitmap font and a faint phosphor glow. 4:3 format.', '4:3'),
    p(31, '/pixelart', 'stil', 'Stil & Estetik', 'Pixel art.', '/pixelart of a developer\'s office seen from the side: desk, two monitors, mug and plant. 16-colour palette, crisp pixels with no anti-aliasing. 1:1 format.', '1:1'),
    p(32, '/watercolor', 'stil', 'Stil & Estetik', 'Suluboya.', '/watercolor of a Mediterranean cove with boats and a cliff, loose brushwork, wet edges and visible paper. 4:3 format. No text.', '4:3'),
    p(33, '/vector', 'stil', 'Stil & Estetik', 'Temiz vektör illüstrasyon.', '/vector a set of nine digital marketing icons on a grid: search, funnel, chart, mail, chat, gear, target, cloud and phone. Uniform stroke, two colours. 1:1 format.', '1:1'),
    p(34, '/minimal', 'stil', 'Stil & Estetik', 'Minimalist tasarım.', '/minimal cover for a local SEO guide: a single geometric shape, two colours, generous white space and small type at the bottom. 4:5 format. English text, two words.', '4:5'),
    p(35, '/flatdesign', 'stil', 'Stil & Estetik', 'Düz (flat) tasarım, solid şekil ve renkler.', '/flatdesign of an e-commerce checkout process in four steps: catalogue, cart, payment and delivery. Solid shapes, no shadows, four-colour palette. 16:9 format.', '16:9'),

    // 8. İllüstrasyon (36-41)
    p(36, '/sketch', 'illustrasyon', 'İllüstrasyon', 'Kurşun kalem veya mürekkep eskizi.', '/sketch pencil drawing of a landing page in a grid notebook, with handwritten notes and arrows. Top-down photo of the notebook, natural light. 4:3 format.', '4:3'),
    p(37, '/handdrawn', 'illustrasyon', 'İllüstrasyon', 'Elle çizilmiş illüstrasyon.', '/handdrawn a four-step automation process joined by hand-drawn arrows, black marker stroke and one colour accent. White background. 16:9 format.', '16:9'),
    p(38, '/handwritten', 'illustrasyon', 'İllüstrasyon', 'El yazısı notlar stili.', '/handwritten visual explanation of how an AI agent works, with handwriting, underlines and small drawings. Cream paper, blue and red ink. 4:3 format. Short, legible English text.', '4:3'),
    p(39, '/stickynotes', 'illustrasyon', 'İllüstrasyon', 'Yapışkan not (sticky note) panosu.', '/stickynotes a monthly planning board with four columns of coloured sticky notes on a white wall, some slightly askew. 16:9 format. Very short English text.', '16:9'),
    p(40, '/comic', 'illustrasyon', 'İllüstrasyon', 'Çizgi roman şeridi veya sayfası.', '/comic three-panel strip about the chaos of managing contacts without a CRM: papers everywhere, a ringing phone and an endless spreadsheet. Inked style with halftones. 4:3 format. Empty speech bubbles.', '4:3'),
    p(41, '/cartoon', 'illustrasyon', 'İllüstrasyon', 'Karikatür stilinde illüstrasyon.', '/cartoon of a friendly robot ticking off items on a huge list, thick outline, flat saturated colours. Plain light background. 1:1 format. No text.', '1:1'),

    // 9. Editoryal & Sosyal (42-46)
    p(42, '/collage', 'editoryal', 'Editoryal & Sosyal', 'Editoryal veya sanatsal kolaj.', '/collage editorial piece on AI and marketing trends: magazine cut-outs, geometric shapes, torn-paper textures and a three-ink palette. 4:3 format. No legible text.', '4:3'),
    p(43, '/magazinecover', 'editoryal', 'Editoryal & Sosyal', 'Dergi kapağı.', '/magazinecover of a tech magazine about the future of SEO: strong central image, large masthead on top and three side headlines. Vertical 4:5 format. Fictional magazine, short English text.', '4:5'),
    p(44, '/socialpost', 'editoryal', 'Editoryal & Sosyal', 'Sosyal medya kreatifi.', '/socialpost vertical about business automation: flat colour background, geometric shape, space for a headline on top and a brand mark at the bottom. 4:5 format. English text, six words maximum.', '4:5'),
    p(45, '/thumbnail', 'editoryal', 'Editoryal & Sosyal', 'Video küçük resmi (thumbnail).', '/thumbnail video thumbnail about building AI agents: expressive face on the left, large icon on the right, high contrast and a coloured border. 16:9 format. English text, three words maximum.', '16:9'),
    p(46, '/story', 'editoryal', 'Editoryal & Sosyal', 'Dikey story görseli.', '/story vertical ad for a free SEO audit: gradient background, diagonal shape, central space for a headline and a clear bottom area for the button. 9:16 format. English text, one line.', '9:16'),

    // 10. Veri & Harita (47-50)
    p(47, '/map', 'veri', 'Veri & Harita', 'Resimli veya bilgilendirici harita.', '/map illustrated tourist map of a Mediterranean coastal region with villages, beaches and roads, hand-drawn icons and a warm palette. 4:3 format. Legible English labels.', '4:3'),
    p(48, '/dataviz', 'veri', 'Veri & Harita', 'Veri görselleştirme.', '/dataviz of organic traffic growth over twelve months: rising area chart with marked milestones and a side panel of three figures. Light background, one accent colour. 16:9 format. Placeholder figures.', '16:9'),
    p(49, '/network', 'veri', 'Veri & Harita', 'Düğüm, ilişki ve bağlantı ağı.', '/network of tools connected in an automation: one central node and eight satellites joined by glowing lines of varying thickness. Dark background. 1:1 format. No logos.', '1:1'),
    p(50, '/splitview', 'veri', 'Veri & Harita', 'İki perspektif/duruma bölünmüş görünüm.', '/splitview the same scene split in two: on the left a person working alone among papers; on the right the same person assisted by AI interfaces. Same light and framing in both halves. 16:9 format. No text.', '16:9')
  ];

  const COMBINATIONS = [
    { pair: '/xray + /blueprint', desc: 'Yarı saydam iç mekanizma ve ölçü çizgilerini tek teknik sunumda birleştirir.' },
    { pair: '/ui + /mockup', desc: 'Üretilen analitik panel tasarımını gerçekçi laptop ve telefon ekranlarına yerleştirir.' },
    { pair: '/isometric + /dataviz', desc: 'İzometrik 3B çalışma alanı içinde veri grafikleri ve metrik ekranları üretir.' },
    { pair: '/beforeafter + /wireframe', desc: 'Karmaşık eski düzen ile temiz yeni arayüz hiyerarşisini yan yana kıyaslar.' },
    { pair: '/minimal + /brandboard', desc: 'Az renkli sade geometrik kimliği kapsamlı marka panosuna dönüştürür.' }
  ];

  const MODIFIERS = [
    { group: 'Format', items: ['16:9 format', '4:3 format', '1:1 format', 'Vertical 4:5 format', '9:16 format'] },
    { group: 'Kompozisyon', items: ['generous negative space', 'three-quarter view', 'top-down view', 'centred framing'] },
    { group: 'Işık', items: ['soft studio light', 'side window light', 'subtle rim light', 'natural diffused light'] },
    { group: 'Estetik', items: ['three-colour palette', 'two inks', 'matte finish', 'uniform geometric stroke'] },
    { group: 'Tutarlılık', items: ['consistent framing', 'same light in both halves', 'tidy grid', 'fictional brand'] },
    { group: 'Kısıtlar', items: ['No text', 'no logos', 'no brands', 'placeholder figures only'] }
  ];

  const REUSABLE_TEMPLATE = '/[kod] [Ana konu ve sahne tarifi]. [Malzeme, ışık, kamera açısı ve renk paleti]. [16:9 | 4:3 | 1:1 | 4:5] format. No text, no logos, no brands.';

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderPromptVisualSVG(item) {
    const s = item.slug;
    let bg = '#0D1117';
    let inner = '';

    if (s === 'xray') {
      bg = '#070B12';
      inner = `<polygon points="80,220 320,220 348,258 52,258" fill="#131D2B" stroke="#4A8B8C" stroke-width="1.5"/>
        <rect x="86" y="48" width="228" height="162" rx="10" fill="#0B1420" stroke="#4A8B8C" stroke-width="2"/>
        <rect x="110" y="72" width="84" height="62" rx="6" fill="none" stroke="#6DA8A9" stroke-width="1.6"/>
        <circle cx="248" cy="102" r="26" fill="none" stroke="#4A8B8C" stroke-width="1.6" stroke-dasharray="5,3"/>
        <circle cx="248" cy="102" r="10" fill="#B88A44" fill-opacity="0.8"/>
        <rect x="110" y="152" width="180" height="36" rx="5" fill="#4A8B8C" fill-opacity="0.22" stroke="#4A8B8C"/>`;
    } else if (s === 'explodedview') {
      bg = '#2A2F36';
      inner = `<line x1="60" y1="150" x2="340" y2="150" stroke="#9AA3AF" stroke-dasharray="4,4"/>
        <rect x="66" y="114" width="66" height="72" rx="8" fill="#13161A" stroke="#D1D5DB"/>
        <rect x="150" y="122" width="22" height="56" rx="4" fill="#4A8B8C"/>
        <circle cx="204" cy="150" r="28" fill="none" stroke="#E5E7EB" stroke-width="4"/>
        <rect x="248" y="126" width="18" height="48" rx="3" fill="#B88A44"/>
        <ellipse cx="304" cy="150" rx="22" ry="38" fill="#1F2937" stroke="#9CA3AF" stroke-width="2"/>`;
    } else if (s === 'blueprint') {
      bg = '#0E3A66';
      for (let x = 20; x < 400; x += 24) inner += `<line x1="${x}" y1="0" x2="${x}" y2="300" stroke="#ffffff" stroke-opacity="0.1"/>`;
      for (let y = 20; y < 300; y += 24) inner += `<line x1="0" y1="${y}" x2="400" y2="${y}" stroke="#ffffff" stroke-opacity="0.1"/>`;
      inner += `<line x1="120" y1="90" x2="280" y2="210" stroke="#ffffff" stroke-width="2.2"/>
        <line x1="280" y1="90" x2="120" y2="210" stroke="#ffffff" stroke-width="2.2"/>
        <rect x="174" y="124" width="52" height="52" rx="8" fill="#0E3A66" stroke="#ffffff" stroke-width="2"/>
        ${[[120,90],[280,90],[120,210],[280,210]].map(([cx,cy]) => `<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="6,3"/>`).join('')}
        <line x1="90" y1="252" x2="310" y2="252" stroke="#93C5FD" stroke-width="1.2"/>`;
    } else if (s === 'cutaway' || s === 'anatomy') {
      bg = s === 'anatomy' ? '#F4F1EA' : '#161B22';
      const stroke = s === 'anatomy' ? '#1F2937' : '#E5E7EB';
      inner = `<path d="M110,60 L290,60 L250,120 L150,120 Z" fill="#4A8B8C" fill-opacity="0.85" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M150,124 L250,124 L228,182 L172,182 Z" fill="#6DA8A9" fill-opacity="0.85" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M172,186 L228,186 L214,244 L186,244 Z" fill="#B88A44" fill-opacity="0.9" stroke="${stroke}" stroke-width="1.5"/>`;
    } else if (s === 'beforeafter' || s === 'splitview') {
      bg = '#11161D';
      inner = `<rect x="20" y="24" width="174" height="252" rx="8" fill="#1F242D"/>
        <rect x="206" y="24" width="174" height="252" rx="8" fill="#142326" stroke="#4A8B8C"/>
        <line x1="200" y1="16" x2="200" y2="284" stroke="#B88A44" stroke-width="2.5"/>
        <rect x="34" y="48" width="90" height="28" rx="4" fill="#6B7280" transform="rotate(-4 34 48)"/>
        <rect x="90" y="110" width="84" height="44" rx="4" fill="#9CA3AF" transform="rotate(6 90 110)"/>
        <rect x="42" y="182" width="118" height="32" rx="4" fill="#4B5563" transform="rotate(-3 42 182)"/>
        <rect x="224" y="48" width="138" height="26" rx="5" fill="#4A8B8C"/>
        <rect x="224" y="90" width="64" height="64" rx="6" fill="#232E33" stroke="#4A8B8C"/>
        <rect x="298" y="90" width="64" height="64" rx="6" fill="#232E33" stroke="#B88A44"/>
        <rect x="224" y="170" width="138" height="72" rx="6" fill="#1D2A30"/>`;
    } else if (s === 'timeline' || s === 'flowchart' || s === 'mindmap' || s === 'diagram' || s === 'infographic') {
      bg = '#F6F5F0';
      if (s === 'mindmap') {
        inner = `<line x1="200" y1="150" x2="96" y2="82" stroke="#3A7374" stroke-width="2.5"/>
          <line x1="200" y1="150" x2="304" y2="82" stroke="#A37632" stroke-width="2.5"/>
          <line x1="200" y1="150" x2="96" y2="218" stroke="#3A7374" stroke-width="2.5"/>
          <line x1="200" y1="150" x2="304" y2="218" stroke="#A37632" stroke-width="2.5"/>
          <circle cx="200" cy="150" r="34" fill="#0A0C0E"/>
          ${[[96,82,'#3A7374'],[304,82,'#A37632'],[96,218,'#3A7374'],[304,218,'#A37632']].map(([x,y,c]) => `<rect x="${x-36}" y="${y-18}" width="72" height="36" rx="10" fill="${c}"/>`).join('')}`;
      } else {
        inner = `<rect x="44" y="54" width="110" height="44" rx="8" fill="#3A7374"/>
          <polygon points="200,118 244,150 200,182 156,150" fill="#A37632"/>
          <rect x="246" y="54" width="110" height="44" rx="8" fill="#0A0C0E"/>
          <rect x="246" y="202" width="110" height="44" rx="8" fill="#3A7374"/>
          <path d="M154,76 L246,76 M200,98 L200,118 M244,150 L300,150 L300,202" fill="none" stroke="#0A0C0E" stroke-width="2"/>`;
      }
    } else if (s === 'isometric' || s === '3d' || s === 'clay') {
      bg = s === 'clay' ? '#F3EFEA' : '#11161E';
      inner = `<polygon points="200,56 304,114 200,172 96,114" fill="#4A8B8C"/>
        <polygon points="96,114 200,172 200,248 96,190" fill="#396E6F"/>
        <polygon points="304,114 200,172 200,248 304,190" fill="#294D4E"/>
        <circle cx="200" cy="112" r="24" fill="#B88A44"/>`;
    } else if (s === 'ui' || s === 'dashboard' || s === 'wireframe' || s === 'mockup') {
      const dark = s === 'ui';
      bg = dark ? '#0A0C0E' : '#EFECE4';
      const panel = dark ? '#13161A' : '#FFFFFF';
      const ink = dark ? '#4A8B8C' : '#3A7374';
      inner = `<rect x="34" y="34" width="332" height="232" rx="12" fill="${panel}" stroke="#303742"/>
        <rect x="46" y="46" width="64" height="208" rx="6" fill="${dark ? '#1A1F26' : '#E5E2D9'}"/>
        <rect x="122" y="46" width="74" height="52" rx="6" fill="${ink}" fill-opacity="0.25" stroke="${ink}"/>
        <rect x="204" y="46" width="74" height="52" rx="6" fill="#B88A44" fill-opacity="0.22" stroke="#B88A44"/>
        <rect x="286" y="46" width="68" height="52" rx="6" fill="${ink}" fill-opacity="0.25" stroke="${ink}"/>
        <polyline points="130,224 176,184 224,198 282,138 342,152" fill="none" stroke="${ink}" stroke-width="3"/>`;
    } else if (s === 'dataviz' || s === 'network' || s === 'map') {
      bg = s === 'network' ? '#080B10' : '#F4F4F0';
      if (s === 'network') {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const nx = 200 + Math.cos(a) * 96, ny = 150 + Math.sin(a) * 86;
          inner += `<line x1="200" y1="150" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#4A8B8C" stroke-width="${1.5 + (i % 3)}"/>`;
          inner += `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="12" fill="${i % 3 === 0 ? '#B88A44' : '#4A8B8C'}"/>`;
        }
        inner += `<circle cx="200" cy="150" r="22" fill="#F2F2EE" stroke="#4A8B8C" stroke-width="4"/>`;
      } else {
        inner = `<path d="M40,220 L110,188 L175,196 L245,126 L310,110 L360,72 L360,248 L40,248 Z" fill="#3A7374" fill-opacity="0.28"/>
          <polyline points="40,220 110,188 175,196 245,126 310,110 360,72" fill="none" stroke="#3A7374" stroke-width="3.2"/>
          <circle cx="245" cy="126" r="6" fill="#A37632"/><circle cx="360" cy="72" r="6" fill="#A37632"/>`;
      }
    } else if (s === 'pixelart') {
      bg = '#1B1F27';
      const cols = ['#4A8B8C', '#B88A44', '#6DA8A9', '#F2F2EE'];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 12; c++) {
          if ((r + c) % 3 === 0) {
            inner += `<rect x="${56 + c * 24}" y="${54 + r * 24}" width="20" height="20" fill="${cols[(r + c) % 4]}"/>`;
          }
        }
      }
    } else if (s === 'logo' || s === 'minimal' || s === 'poster') {
      bg = '#F4F4F0';
      inner = `<circle cx="140" cy="150" r="56" fill="#0A0C0E"/>
        <circle cx="248" cy="150" r="56" fill="#3A7374" fill-opacity="0.88"/>
        <circle cx="200" cy="96" r="22" fill="#A37632"/>`;
    } else {
      bg = (item.num % 2 === 0) ? '#13161A' : '#EFECE4';
      const c1 = (item.num % 2 === 0) ? '#4A8B8C' : '#3A7374';
      const c2 = (item.num % 2 === 0) ? '#B88A44' : '#A37632';
      inner = `<rect x="44" y="42" width="312" height="216" rx="12" fill="none" stroke="${c1}" stroke-width="2" stroke-opacity="0.5"/>
        <circle cx="150" cy="146" r="54" fill="${c1}" fill-opacity="0.82"/>
        <rect x="198" y="96" width="108" height="108" rx="16" fill="${c2}" fill-opacity="0.85"/>`;
    }

    return `<svg viewBox="0 0 400 300" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(item.code)} örnek görsel">
      <rect width="400" height="300" fill="${bg}"/>
      ${inner}
      <rect x="14" y="14" width="54" height="22" rx="6" fill="#0A0C0E" fill-opacity="0.72"/>
      <text x="41" y="29" text-anchor="middle" fill="#F2F2EE" font-size="11" font-family="ui-monospace,monospace" font-weight="700">${esc(item.format)}</text>
    </svg>`;
  }

  function getByCategory(catId) {
    if (!catId || catId === 'ALL') return PROMPTS;
    return PROMPTS.filter(x => x.category === catId);
  }

  return {
    CATEGORIES,
    PROMPTS,
    COMBINATIONS,
    MODIFIERS,
    REUSABLE_TEMPLATE,
    renderPromptVisualSVG,
    getByCategory
  };
});
