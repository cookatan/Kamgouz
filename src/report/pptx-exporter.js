/* ============================================================================
 * Kamgouz — Çevrimdışı Saf JS PowerPoint (.pptx) & SVG→PNG Dışa Aktarıcı
 * ----------------------------------------------------------------------------
 * Dış CDN / kütüphane gerektirmez, file:// protokolü üzerinde ve JXA/Node
 * ortamında (DOM gerektirmeyen ZIP/XML üretimi) doğrudan çalışır.
 * ============================================================================ */
(function (root, factory) {
  let palettes;
  if (typeof module === 'object' && module.exports) {
    palettes = require('../viz/output-palettes.js');
  } else {
    palettes = root.IAYB.palettes;
  }
  const api = factory(palettes);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.pptx = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (palettes) {
  'use strict';

  function getPal(deck) {
    if (deck && deck.palette) return deck.palette;
    if (palettes && typeof palettes.getActive === 'function') return palettes.getActive();
    return {
      primary: '#1F4E79', secondary: '#2E75B6', accent: '#B45309', dark: '#1E293B',
      border: '#CBD5E1', softBg: '#F1F5F9', hiBg: '#E6EFF8', hiText: '#1F4E79',
      series: ['#1F4E79', '#2E75B6', '#B45309', '#475569', '#0F766E', '#64748B']
    };
  }
  function hexNo(c) {
    if (palettes && typeof palettes.hexNoHash === 'function') return palettes.hexNoHash(c);
    return String(c || '1F4E79').replace('#', '').toUpperCase();
  }

  /* --------------------------------------------------------------------------
   * UTF-8 Encoder (TextEncoder olmayan eski/JXA ortamları için fallback)
   * ------------------------------------------------------------------------ */
  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function dataUrlToBytes(dataUrl) {
    const idx = dataUrl.indexOf(',');
    if (idx < 0) return null;
    const b64 = dataUrl.slice(idx + 1);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /* --------------------------------------------------------------------------
   * SVG -> PNG Data URL (Tarayıcıda 2× çözünürlük, beyaz arka plan)
   * ------------------------------------------------------------------------ */
  function svgToPngDataUrl(svgString, width, height) {
    return new Promise(resolve => {
      if (typeof document === 'undefined' || typeof Image === 'undefined' || !svgString) {
        resolve(null);
        return;
      }
      try {
        // CSS değişkenlerini açık renk değerlerine dönüştür (bağımsız SVG çizimi için)
        const cleanSvg = svgString
          .replace(/var\(--chart-bg,\s*[^)]+\)/g, '#ffffff')
          .replace(/var\(--chart-ink,\s*[^)]+\)/g, '#0f172a')
          .replace(/var\(--text-main,\s*[^)]+\)/g, '#0f172a')
          .replace(/var\(--surface,\s*[^)]+\)/g, '#ffffff')
          .replace(/var\(--border-strong,\s*[^)]+\)/g, '#cbd5e1');
        const w = width || 1200;
        const h = height || 720;
        const vbMatch = cleanSvg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
        const srcW = vbMatch ? parseFloat(vbMatch[1]) : w;
        const srcH = vbMatch ? parseFloat(vbMatch[2]) : h;
        const scale = Math.min(2.2, w / Math.max(1, srcW));
        const cw = Math.round(srcW * scale);
        const ch = Math.round(srcH * scale);

        const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          URL.revokeObjectURL(url);
          try {
            resolve({ dataUrl: canvas.toDataURL('image/png'), width: cw, height: ch });
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };
        img.src = url;
      } catch {
        resolve(null);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * CRC32 + Saf JS ZIP Arşivleyici (STORE method = 0, UTF-8 bayrağı = 0x0800)
   * ------------------------------------------------------------------------ */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    // entries: [{ name: string, data: Uint8Array | string }]
    const norm = entries.map(e => {
      const nameBytes = utf8Bytes(e.name);
      const dataBytes = typeof e.data === 'string' ? utf8Bytes(e.data) : e.data;
      return { nameBytes, dataBytes, crc: crc32(dataBytes), offset: 0 };
    });

    let totalLocal = 0;
    let totalCentral = 0;
    norm.forEach(e => {
      totalLocal += 30 + e.nameBytes.length + e.dataBytes.length;
      totalCentral += 46 + e.nameBytes.length;
    });
    const out = new Uint8Array(totalLocal + totalCentral + 22);
    const view = new DataView(out.buffer);
    let ptr = 0;

    // Local File Headers + Data
    norm.forEach(e => {
      e.offset = ptr;
      view.setUint32(ptr, 0x04034b50, true); ptr += 4;
      view.setUint16(ptr, 20, true); ptr += 2;          // version needed
      view.setUint16(ptr, 0x0800, true); ptr += 2;      // UTF-8 flag
      view.setUint16(ptr, 0, true); ptr += 2;           // method = STORE
      view.setUint16(ptr, 0, true); ptr += 2;           // mod time
      view.setUint16(ptr, 0x5421, true); ptr += 2;      // mod date
      view.setUint32(ptr, e.crc, true); ptr += 4;
      view.setUint32(ptr, e.dataBytes.length, true); ptr += 4;
      view.setUint32(ptr, e.dataBytes.length, true); ptr += 4;
      view.setUint16(ptr, e.nameBytes.length, true); ptr += 2;
      view.setUint16(ptr, 0, true); ptr += 2;           // extra length
      out.set(e.nameBytes, ptr); ptr += e.nameBytes.length;
      out.set(e.dataBytes, ptr); ptr += e.dataBytes.length;
    });

    const cdStart = ptr;
    norm.forEach(e => {
      view.setUint32(ptr, 0x02014b50, true); ptr += 4;
      view.setUint16(ptr, 20, true); ptr += 2;          // version made by
      view.setUint16(ptr, 20, true); ptr += 2;          // version needed
      view.setUint16(ptr, 0x0800, true); ptr += 2;      // UTF-8 flag
      view.setUint16(ptr, 0, true); ptr += 2;           // method = STORE
      view.setUint16(ptr, 0, true); ptr += 2;           // mod time
      view.setUint16(ptr, 0x5421, true); ptr += 2;      // mod date
      view.setUint32(ptr, e.crc, true); ptr += 4;
      view.setUint32(ptr, e.dataBytes.length, true); ptr += 4;
      view.setUint32(ptr, e.dataBytes.length, true); ptr += 4;
      view.setUint16(ptr, e.nameBytes.length, true); ptr += 2;
      view.setUint16(ptr, 0, true); ptr += 2;           // extra
      view.setUint16(ptr, 0, true); ptr += 2;           // comment
      view.setUint16(ptr, 0, true); ptr += 2;           // disk start
      view.setUint16(ptr, 0, true); ptr += 2;           // internal attrs
      view.setUint32(ptr, 0, true); ptr += 4;           // external attrs
      view.setUint32(ptr, e.offset, true); ptr += 4;
      out.set(e.nameBytes, ptr); ptr += e.nameBytes.length;
    });

    const cdSize = ptr - cdStart;
    view.setUint32(ptr, 0x06054b50, true); ptr += 4;
    view.setUint16(ptr, 0, true); ptr += 2;
    view.setUint16(ptr, 0, true); ptr += 2;
    view.setUint16(ptr, norm.length, true); ptr += 2;
    view.setUint16(ptr, norm.length, true); ptr += 2;
    view.setUint32(ptr, cdSize, true); ptr += 4;
    view.setUint32(ptr, cdStart, true); ptr += 4;
    view.setUint16(ptr, 0, true); ptr += 2;
    return out;
  }

  /* --------------------------------------------------------------------------
   * OpenXML .pptx Yardımcıları (16:9: 12192000 × 6858000 EMU)
   * ------------------------------------------------------------------------ */
  const SLIDE_W = 12192000;
  const SLIDE_H = 6858000;

  function xEsc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function spRect(id, name, x, y, cx, cy, fillHex, lineHex) {
    const ln = lineHex
      ? `<a:ln w="12700"><a:solidFill><a:srgbClr val="${lineHex}"/></a:solidFill></a:ln>`
      : `<a:ln><a:noFill/></a:ln>`;
    return `<p:sp>
      <p:nvSpPr><p:cNvPr id="${id}" name="${xEsc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        <a:solidFill><a:srgbClr val="${fillHex}"/></a:solidFill>
        ${ln}
      </p:spPr>
    </p:sp>`;
  }

  function spText(id, name, x, y, cx, cy, paragraphs, opts) {
    opts = opts || {};
    const anchor = opts.valign || 't';
    const fill = opts.fill ? `<a:solidFill><a:srgbClr val="${opts.fill}"/></a:solidFill>` : `<a:noFill/>`;
    const ln = opts.border ? `<a:ln w="12700"><a:solidFill><a:srgbClr val="${opts.border}"/></a:solidFill></a:ln>` : `<a:ln><a:noFill/></a:ln>`;
    const mar = opts.pad !== undefined ? opts.pad : 72000;
    const ps = paragraphs.map(p => {
      const sz = (p.size || 16) * 100;
      const b = p.bold ? '1' : '0';
      const algn = p.align || 'l';
      const col = p.color || '0F172A';
      const spcAft = p.spaceAfter !== undefined ? p.spaceAfter * 100 : 400;
      const prefix = p.bullet ? '• ' : '';
      return `<a:p>
        <a:pPr algn="${algn}"><a:spcAft><a:spcPts val="${spcAft}"/></a:spcAft></a:pPr>
        <a:r>
          <a:rPr lang="tr-TR" sz="${sz}" b="${b}" dirty="0">
            <a:solidFill><a:srgbClr val="${col}"/></a:solidFill>
            <a:latin typeface="Calibri"/>
          </a:rPr>
          <a:t>${xEsc(prefix + (p.text || ''))}</a:t>
        </a:r>
      </a:p>`;
    }).join('');
    return `<p:sp>
      <p:nvSpPr><p:cNvPr id="${id}" name="${xEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        ${fill}${ln}
      </p:spPr>
      <p:txBody>
        <a:bodyPr wrap="square" anchor="${anchor}" lIns="${mar}" rIns="${mar}" tIns="${mar}" bIns="${mar}"/>
        <a:lstStyle/>
        ${ps}
      </p:txBody>
    </p:sp>`;
  }

  function spTable(id, x, y, cx, cy, tableObj, pal) {
    const p = pal || getPal();
    const P = hexNo(p.primary), HB = hexNo(p.hiBg), HT = hexNo(p.hiText), SB = hexNo(p.softBg), D = hexNo(p.dark), B = hexNo(p.border);
    const headers = tableObj.headers || [];
    const rows = (tableObj.rows || []).slice(0, 10);
    const colCount = Math.max(1, headers.length);
    const colW = Math.floor(cx / colCount);
    const rowCount = 1 + rows.length;
    const rowH = Math.min(480000, Math.floor(cy / Math.max(1, rowCount)));

    const gridCols = headers.map(() => `<a:gridCol w="${colW}"/>`).join('');
    const makeCell = (text, isHeader, isAlt, isHighlight) => {
      const bg = isHeader ? P : isHighlight ? HB : isAlt ? SB : 'FFFFFF';
      const fg = isHeader ? 'FFFFFF' : isHighlight ? HT : D;
      const b = (isHeader || isHighlight) ? '1' : '0';
      const sz = headers.length >= 6 ? 1050 : 1200;
      return `<a:tc>
        <a:txBody>
          <a:bodyPr lIns="60000" rIns="60000" tIns="40000" bIns="40000" anchor="ctr"/>
          <a:lstStyle/>
          <a:p>
            <a:pPr algn="${isHeader ? 'ctr' : 'l'}"/>
            <a:r>
              <a:rPr lang="tr-TR" sz="${sz}" b="${b}" dirty="0">
                <a:solidFill><a:srgbClr val="${fg}"/></a:solidFill>
                <a:latin typeface="Calibri"/>
              </a:rPr>
              <a:t>${xEsc(text)}</a:t>
            </a:r>
          </a:p>
        </a:txBody>
        <a:tcPr marL="45720" marR="45720" marT="28575" marB="28575">
          <a:lnL w="6350"><a:solidFill><a:srgbClr val="${B}"/></a:solidFill></a:lnL>
          <a:lnR w="6350"><a:solidFill><a:srgbClr val="${B}"/></a:solidFill></a:lnR>
          <a:lnT w="6350"><a:solidFill><a:srgbClr val="${B}"/></a:solidFill></a:lnT>
          <a:lnB w="6350"><a:solidFill><a:srgbClr val="${B}"/></a:solidFill></a:lnB>
          <a:solidFill><a:srgbClr val="${bg}"/></a:solidFill>
        </a:tcPr>
      </a:tc>`;
    };

    const hRow = `<a:tr h="${rowH}">${headers.map(h => makeCell(h, true, false, false)).join('')}</a:tr>`;
    const dRows = rows.map((r, ri) => {
      const cells = Array.isArray(r) ? r : r.cells;
      const hi = Boolean(!Array.isArray(r) && r.highlight);
      return `<a:tr h="${rowH}">${cells.map(c => makeCell(c, false, ri % 2 === 1, hi)).join('')}</a:tr>`;
    }).join('');

    return `<p:graphicFrame>
      <p:nvGraphicFramePr>
        <p:cNvPr id="${id}" name="Table ${id}"/>
        <p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr>
        <p:nvPr/>
      </p:nvGraphicFramePr>
      <p:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${rowH * rowCount}"/></p:xfrm>
      <a:graphic>
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">
          <a:tbl>
            <a:tblPr firstRow="1" bandRow="1"/>
            <a:tblGrid>${gridCols}</a:tblGrid>
            ${hRow}${dRows}
          </a:tbl>
        </a:graphicData>
      </a:graphic>
    </p:graphicFrame>`;
  }

  function spPic(id, rId, x, y, cx, cy) {
    return `<p:pic>
      <p:nvPicPr>
        <p:cNvPr id="${id}" name="Chart ${id}"/>
        <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
        <p:nvPr/>
      </p:nvPicPr>
      <p:blipFill>
        <a:blip r:embed="${rId}"/>
        <a:stretch><a:fillRect/></a:stretch>
      </p:blipFill>
      <p:spPr>
        <a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
      </p:spPr>
    </p:pic>`;
  }

  function wrapSlideXML(shapesXml) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapesXml}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  function buildSlideContent(slide, slideIdx, totalSlides, chartRels, pal) {
    const p = pal || getPal();
    const P = hexNo(p.primary), S = hexNo(p.secondary), A = hexNo(p.accent), D = hexNo(p.dark);
    const B = hexNo(p.border), SB = hexNo(p.softBg), HB = hexNo(p.hiBg), HT = hexNo(p.hiText);
    let shapes = '';
    let nextId = 2;

    if (slide.kind === 'cover') {
      shapes += spRect(nextId++, 'Bg', 0, 0, SLIDE_W, SLIDE_H, P);
      shapes += spRect(nextId++, 'SidePanel', Math.round(SLIDE_W * 0.78), 0, Math.round(SLIDE_W * 0.22), SLIDE_H, D);
      shapes += spRect(nextId++, 'AccentBand', 0, 0, SLIDE_W, 140000, A);
      shapes += spRect(nextId++, 'AccentBar', 720000, 1450000, 1200000, 72000, 'FFFFFF');
      shapes += spText(nextId++, 'Badge', 720000, 950000, 7200000, 420000, [
        { text: slide.badge || 'İSTATİSTİK ANALİZ YARDIMCI BİRİMİ', size: 12, bold: true, color: 'E2E8F0' }
      ]);
      shapes += spText(nextId++, 'Title', 720000, 1700000, 8200000, 1900000, [
        { text: slide.title, size: 34, bold: true, color: 'FFFFFF', spaceAfter: 12 },
        { text: slide.subtitle || '', size: 19, color: 'E2E8F0' }
      ]);
      const meta = slide.metaLines || [];
      shapes += spText(nextId++, 'MetaBox', 720000, 4700000, 10700000, 1300000,
        meta.map(m => ({ text: m, size: 14, color: 'FFFFFF', spaceAfter: 4 })),
        { fill: D, border: B, pad: 180000 }
      );
      return wrapSlideXML(shapes);
    }

    // Standart içerik slaytı şablonu (düz blok başlık)
    shapes += spRect(nextId++, 'Bg', 0, 0, SLIDE_W, SLIDE_H, 'FFFFFF');
    shapes += spRect(nextId++, 'HeaderBar', 0, 0, SLIDE_W, 1060000, P);
    shapes += spRect(nextId++, 'HeaderLine', 0, 1060000, SLIDE_W, 45000, A);
    shapes += spText(nextId++, 'HeaderText', 560000, 180000, 10800000, 760000, [
      { text: slide.section || 'İSTATİSTİK ANALİZ YARDIMCI BİRİMİ', size: 10, bold: true, color: 'E2E8F0', spaceAfter: 1 },
      { text: slide.title, size: 24, bold: true, color: 'FFFFFF', spaceAfter: 0 }
    ], { valign: 'ctr', pad: 30000 });

    let cursorY = 1320000;

    // KPI kutuları
    if (slide.kpis && slide.kpis.length) {
      const kCount = slide.kpis.length;
      const gap = 180000;
      const availW = SLIDE_W - 1120000;
      const boxW = Math.floor((availW - gap * (kCount - 1)) / kCount);
      slide.kpis.forEach((k, i) => {
        const bx = 560000 + i * (boxW + gap);
        shapes += spText(nextId++, `KPI_${i}`, bx, cursorY, boxW, 1180000, [
          { text: k.label.toUpperCase(), size: 10, bold: true, color: k.accent ? HT : P, spaceAfter: 4 },
          { text: k.value, size: 22, bold: true, color: k.accent ? A : D, spaceAfter: 2 },
          { text: k.sub || '', size: 10, color: '475569', spaceAfter: 0 }
        ], { fill: k.accent ? HB : SB, border: k.accent ? A : B, valign: 'ctr', pad: 120000 });
      });
      cursorY += 1380000;
    }

    // Grafik görselleri (varsa ve PNG başarıyla çevrildiyse)
    if (chartRels && chartRels.length) {
      const gCount = chartRels.length;
      const gap = 220000;
      const availW = SLIDE_W - 1120000;
      const imgW = gCount === 1 ? Math.min(availW, 8200000) : Math.floor((availW - gap * (gCount - 1)) / gCount);
      const imgH = 3950000;
      const startX = gCount === 1 ? Math.floor((SLIDE_W - imgW) / 2) : 560000;
      chartRels.forEach((rel, i) => {
        const aspect = rel.width && rel.height ? rel.width / rel.height : 1.55;
        let fitW = imgW;
        let fitH = Math.round(fitW / aspect);
        if (fitH > imgH) { fitH = imgH; fitW = Math.round(fitH * aspect); }
        const px = startX + i * (imgW + gap) + Math.floor((imgW - fitW) / 2);
        const py = cursorY + Math.floor((imgH - fitH) / 2);
        shapes += spPic(nextId++, rel.rId, px, py, fitW, fitH);
      });
      cursorY += imgH + 140000;
    }

    // Tablo
    if (slide.table && slide.table.headers && slide.table.headers.length) {
      const tableH = Math.min(3900000, SLIDE_H - cursorY - 760000);
      shapes += spTable(nextId++, 560000, cursorY, SLIDE_W - 1120000, Math.max(1200000, tableH), slide.table, p);
      cursorY += Math.min(tableH, (Math.min(10, slide.table.rows.length) + 1) * 480000) + 160000;
    }

    // Madde işaretleri / Not kutusu
    if (slide.bullets && slide.bullets.length && cursorY < SLIDE_H - 950000) {
      const remH = SLIDE_H - cursorY - 620000;
      shapes += spText(nextId++, 'Bullets', 560000, cursorY, SLIDE_W - 1120000, remH,
        slide.bullets.map(b => ({ text: b, size: 15, color: D, bullet: true, spaceAfter: 8 })),
        { fill: slide.highlightBox ? HB : null, border: slide.highlightBox ? A : null, pad: 120000 }
      );
    }

    // Alt bilgi (footer)
    shapes += spRect(nextId++, 'FootLine', 560000, SLIDE_H - 480000, SLIDE_W - 1120000, 14000, B);
    shapes += spText(nextId++, 'FooterLeft', 560000, SLIDE_H - 430000, 8000000, 320000, [
      { text: 'Kamgouz — Otomatik Sunum', size: 9.5, color: '64748B', spaceAfter: 0 }
    ], { pad: 20000 });
    shapes += spText(nextId++, 'FooterRight', SLIDE_W - 2160000, SLIDE_H - 430000, 1600000, 320000, [
      { text: `${slideIdx} / ${totalSlides}`, size: 9.5, bold: true, color: '64748B', align: 'r', spaceAfter: 0 }
    ], { pad: 20000 });

    return wrapSlideXML(shapes);
  }

  function generatePPTXBytes(deck, chartPngMap) {
    // chartPngMap: { [chartKey]: { dataUrl, width, height } }
    chartPngMap = chartPngMap || {};
    const slides = deck.slides || [];
    const mediaEntries = [];
    let mediaCounter = 0;

    const slideXmlEntries = [];
    const slideRelsEntries = [];
    const slideOverrides = [];
    const presSlideIds = [];
    const presRels = [];

    slides.forEach((slide, idx) => {
      const sNum = idx + 1;
      const chartRels = [];
      let relIdx = 2; // rId1 = slideLayout1
      (slide.chartKeys || []).forEach(ck => {
        const pngObj = chartPngMap[ck];
        if (!pngObj || !pngObj.dataUrl) return;
        const bytes = dataUrlToBytes(pngObj.dataUrl);
        if (!bytes) return;
        mediaCounter++;
        const mName = `chart${mediaCounter}.png`;
        mediaEntries.push({ name: `ppt/media/${mName}`, data: bytes });
        const rId = `rId${relIdx++}`;
        chartRels.push({ rId, target: `../media/${mName}`, width: pngObj.width, height: pngObj.height });
      });

      const pal = getPal(deck);
      const sXml = buildSlideContent(slide, sNum, slides.length, chartRels, pal);
      slideXmlEntries.push({ name: `ppt/slides/slide${sNum}.xml`, data: sXml });

      let relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`;
      chartRels.forEach(cr => {
        relsXml += `\n  <Relationship Id="${cr.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${cr.target}"/>`;
      });
      relsXml += `\n</Relationships>`;
      slideRelsEntries.push({ name: `ppt/slides/_rels/slide${sNum}.xml.rels`, data: relsXml });

      slideOverrides.push(`<Override PartName="/ppt/slides/slide${sNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`);
      const pRId = `rId${sNum + 2}`; // rId1=slideMaster1, rId2=theme1
      presSlideIds.push(`<p:sldId id="${255 + sNum}" r:id="${pRId}"/>`);
      presRels.push(`<Relationship Id="${pRId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${sNum}.xml"/>`);
    });

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides.join('\n  ')}
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;

    const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${presSlideIds.join('')}</p:sldIdLst>
  <p:sldSz cx="${SLIDE_W}" cy="${SLIDE_H}" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

    const presentationRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
  ${presRels.join('\n  ')}
</Relationships>`;

    const slideMasterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`;

    const slideMasterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

    const slideLayoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;

    const slideLayoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

    const palT = getPal(deck);
    const tP = hexNo(palT.primary), tS = hexNo(palT.secondary), tA = hexNo(palT.accent), tD = hexNo(palT.dark), tSB = hexNo(palT.softBg);
    const tSer = (palT.series || []).map(hexNo);
    const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="IstatistikAnaliz">
  <a:themeElements>
    <a:clrScheme name="IstatistikAnaliz">
      <a:dk1><a:srgbClr val="${tD}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="${tP}"/></a:dk2><a:lt2><a:srgbClr val="${tSB}"/></a:lt2>
      <a:accent1><a:srgbClr val="${tSer[0] || tP}"/></a:accent1><a:accent2><a:srgbClr val="${tSer[1] || tS}"/></a:accent2>
      <a:accent3><a:srgbClr val="${tSer[2] || tA}"/></a:accent3><a:accent4><a:srgbClr val="${tSer[3] || tD}"/></a:accent4>
      <a:accent5><a:srgbClr val="${tSer[4] || tS}"/></a:accent5><a:accent6><a:srgbClr val="${tSer[5] || tP}"/></a:accent6>
      <a:hlink><a:srgbClr val="${tS}"/></a:hlink><a:folHlink><a:srgbClr val="${tA}"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="IAYB">
      <a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="IAYB">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

    const entries = [
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'ppt/presentation.xml', data: presentationXml },
      { name: 'ppt/_rels/presentation.xml.rels', data: presentationRels },
      { name: 'ppt/slideMasters/slideMaster1.xml', data: slideMasterXml },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: slideMasterRels },
      { name: 'ppt/slideLayouts/slideLayout1.xml', data: slideLayoutXml },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: slideLayoutRels },
      { name: 'ppt/theme/theme1.xml', data: themeXml },
      ...slideXmlEntries,
      ...slideRelsEntries,
      ...mediaEntries
    ];

    return buildZip(entries);
  }

  return {
    svgToPngDataUrl,
    buildZip,
    generatePPTXBytes
  };
});
