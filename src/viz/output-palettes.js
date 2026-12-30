/* ============================================================================
 * Kamgouz — Grafik ve Rapor Renk Şeması Yöneticisi
 * ----------------------------------------------------------------------------
 * İnternet sitesi arayüz renklerinden tamamen bağımsız olarak grafiklerin,
 * A4 raporların, Word (.doc), HTML raporların, 16:9 sunumların ve PPTX
 * dosyalarının kullanıcı tarafından seçilen akademik paletle üretilmesini sağlar.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.palettes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PRESETS = [
    {
      id: 'kamgouz_editorial',
      label: 'Kamgouz Editoryal (Koyu Al & Yağız)',
      primary: '#8B1E1E',
      secondary: '#2B1B17',
      accent: '#6E1616',
      ref: '#9E8F8A',
      dark: '#2B1B17',
      border: '#DDD6CE',
      softBg: '#F7F5F2',
      hiBg: '#F6ECEB',
      hiText: '#8B1E1E',
      series: ['#8B1E1E', '#2B1B17', '#9E8F8A', '#5C4D49', '#B24C4C', '#4A3733', '#C28D85', '#7A6A65']
    },
    {
      id: 'classic_academic',
      label: 'Akademik Lacivert ve Arduvaz',
      primary: '#1F4E79',
      secondary: '#2E75B6',
      accent: '#B45309',
      dark: '#1E293B',
      border: '#CBD5E1',
      softBg: '#F1F5F9',
      hiBg: '#E6EFF8',
      hiText: '#1F4E79',
      series: ['#1F4E79', '#2E75B6', '#B45309', '#475569', '#0F766E', '#64748B', '#1D4ED8', '#78350F']
    },
    {
      id: 'okabe_ito',
      label: 'R / Okabe–Ito (Renk Körlüğü Dostu)',
      primary: '#0072B2',
      secondary: '#009E73',
      accent: '#D55E00',
      dark: '#1F2937',
      border: '#CBD5E1',
      softBg: '#F0F7FC',
      hiBg: '#E5F2FA',
      hiText: '#005689',
      series: ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9', '#374151', '#8C564B']
    },
    {
      id: 'forest_emerald',
      label: 'Zümrüt Yeşili ve Toprak',
      primary: '#1B5E4A',
      secondary: '#2E8B6E',
      accent: '#9A3412',
      dark: '#1C2B26',
      border: '#C6DCD4',
      softBg: '#EFF7F4',
      hiBg: '#E0F0EA',
      hiText: '#1B5E4A',
      series: ['#1B5E4A', '#2E8B6E', '#9A3412', '#4B6B60', '#52A388', '#7C5836', '#7FA398', '#2C473F']
    },
    {
      id: 'crimson_thesis',
      label: 'Kurumsal Tez (Koyu Kırmızı ve Gri)',
      primary: '#7F1D1D',
      secondary: '#334155',
      accent: '#92400E',
      dark: '#1E293B',
      border: '#CBD5E1',
      softBg: '#F8FAFC',
      hiBg: '#FCE8E8',
      hiText: '#7F1D1D',
      series: ['#7F1D1D', '#334155', '#92400E', '#64748B', '#B91C1C', '#475569', '#94A3B8', '#78350F']
    },
    {
      id: 'monochrome',
      label: 'Siyah-Beyaz Akademik Baskı',
      primary: '#111827',
      secondary: '#4B5563',
      accent: '#1F2937',
      dark: '#111827',
      border: '#D1D5DB',
      softBg: '#F3F4F6',
      hiBg: '#E5E7EB',
      hiText: '#111827',
      series: ['#111827', '#4B5563', '#6B7280', '#9CA3AF', '#1F2937', '#374151', '#71717A', '#A1A1AA']
    },
    {
      id: 'custom',
      label: 'Özel Renk Seçimi (Kullanıcı Tanımlı)',
      primary: '#1D4ED8',
      secondary: '#0F766E',
      accent: '#B45309',
      dark: '#1E293B',
      border: '#CBD5E1',
      softBg: '#F1F5F9',
      hiBg: '#E5EDFC',
      hiText: '#1D4ED8',
      series: ['#1D4ED8', '#0F766E', '#B45309', '#475569', '#3B82F6', '#14B8A6', '#64748B', '#78350F']
    }
  ];

  let activeId = 'kamgouz_editorial';
  let customColors = { primary: '#8B1E1E', accent: '#2B1B17' };

  function normHex(hex, fallback) {
    const s = String(hex || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
    if (/^[0-9a-fA-F]{6}$/.test(s)) return '#' + s.toUpperCase();
    return fallback;
  }

  function hexToRgb(hex) {
    const h = normHex(hex, '#1F4E79').slice(1);
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgbToHex(r, g, b) {
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function mixHex(hexA, hexB, t) {
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
  }

  function hexNoHash(hex) {
    return normHex(hex, '#1F4E79').slice(1);
  }

  function buildCustomPalette(primaryHex, accentHex) {
    const p = normHex(primaryHex, '#1D4ED8');
    const a = normHex(accentHex, '#0F766E');
    const sec = mixHex(p, a, 0.55);
    const pLight = mixHex(p, '#FFFFFF', 0.35);
    const aLight = mixHex(a, '#FFFFFF', 0.35);
    return {
      id: 'custom',
      label: 'Özel Renk Seçimi (Kullanıcı Tanımlı)',
      primary: p,
      secondary: sec,
      accent: a,
      dark: '#1E293B',
      border: '#CBD5E1',
      softBg: mixHex(p, '#FFFFFF', 0.94),
      hiBg: mixHex(p, '#FFFFFF', 0.86),
      hiText: mixHex(p, '#000000', 0.15),
      series: [p, a, sec, '#475569', pLight, aLight, '#64748B', mixHex(p, '#000000', 0.25)]
    };
  }

  function list() {
    return PRESETS.map(p => (p.id === 'custom' ? buildCustomPalette(customColors.primary, customColors.accent) : Object.assign({}, p, { series: p.series.slice() })));
  }

  function getActive() {
    if (activeId === 'custom') {
      return buildCustomPalette(customColors.primary, customColors.accent);
    }
    const found = PRESETS.find(p => p.id === activeId) || PRESETS[0];
    return Object.assign({}, found, { series: found.series.slice() });
  }

  function setActive(id, custom) {
    if (custom && typeof custom === 'object') {
      if (custom.primary) customColors.primary = normHex(custom.primary, customColors.primary);
      if (custom.accent) customColors.accent = normHex(custom.accent, customColors.accent);
    }
    if (PRESETS.some(p => p.id === id)) {
      activeId = id;
    }
    return getActive();
  }

  function getCustomColors() {
    return { primary: customColors.primary, accent: customColors.accent };
  }

  function cssVarsString(pal) {
    const p = pal || getActive();
    return [
      `--out-primary:${p.primary}`,
      `--out-secondary:${p.secondary}`,
      `--out-accent:${p.accent}`,
      `--out-dark:${p.dark}`,
      `--out-border:${p.border}`,
      `--out-soft:${p.softBg}`,
      `--out-hi-bg:${p.hiBg}`,
      `--out-hi-text:${p.hiText}`
    ].join(';');
  }

  return {
    PRESETS,
    list,
    getActive,
    setActive,
    getCustomColors,
    hexNoHash,
    hexToRgb,
    mixHex,
    cssVarsString
  };
});
