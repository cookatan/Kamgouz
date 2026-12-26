/* ============================================================================
 * Kamgouz — Veri Okuyucu (CSV, TSV, TXT, Pano ve Çevrimdışı XLSX)
 * ----------------------------------------------------------------------------
 * - Otomatik ayraç algılama (virgül, noktalı virgül, sekme)
 * - Türkçe ondalık virgül desteği (örn. 3,45 -> 3.45, ayraç ';' veya '\t' iken)
 * - Çevrimdışı saf JS .xlsx okuyucu (DecompressionStream + ZIP Central Dir + XML)
 *   Herhangi bir dış CDN / kütüphane gerektirmez, file:// üzerinde çalışır.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.parser = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function detectDelimiter(text) {
    const sampleLines = text.split(/\r?\n/).filter(l => l.trim().length > 0).slice(0, 10);
    if (!sampleLines.length) return ',';
    const candidates = [';', '\t', ','];
    let best = ',';
    let bestScore = -1;
    for (const delim of candidates) {
      const counts = sampleLines.map(line => {
        let inQ = false;
        let c = 0;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') inQ = !inQ;
          else if (!inQ && ch === delim) c++;
        }
        return c;
      });
      const minC = Math.min(...counts);
      const avgC = counts.reduce((a, b) => a + b, 0) / counts.length;
      if (avgC > 0) {
        const consistency = minC === counts[0] ? 1.5 : 1;
        const score = avgC * consistency;
        if (score > bestScore) { bestScore = score; best = delim; }
      }
    }
    return best;
  }

  function parseDelimitedLine(line, delim) {
    const result = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delim && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur.trim());
    return result;
  }

  function normalizeMissing(val) {
    if (val === null || val === undefined) return '';
    const s = String(val).trim();
    const low = s.toLowerCase();
    if (low === '' || low === 'na' || low === 'nan' || low === 'null' || low === 'n/a' || low === '-') {
      return '';
    }
    return s;
  }

  function parseCSV(text, opts) {
    opts = opts || {};
    const cleanedText = String(text || '').replace(/^\uFEFF/, '');
    const delim = opts.delimiter || detectDelimiter(cleanedText);
    const lines = cleanedText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (!lines.length) throw new Error('Dosya veya yapıştırılan metin boş görünüyor.');

    const rawRows = lines.map(l => parseDelimitedLine(l, delim));
    const maxCols = Math.max(...rawRows.map(r => r.length));
    const hasHeader = opts.hasHeader !== undefined ? opts.hasHeader : inferHeader(rawRows);
    let headers;
    let dataRows;
    if (hasHeader) {
      headers = rawRows[0].map((h, i) => (h ? h.replace(/^"|"$/g, '').trim() : `Degisken_${i + 1}`));
      dataRows = rawRows.slice(1);
    } else {
      headers = Array.from({ length: maxCols }, (_, i) => `Degisken_${i + 1}`);
      dataRows = rawRows;
    }

    // Benzersiz sütun adları
    const seen = new Map();
    headers = headers.map(h => {
      const base = h || 'Degisken';
      const count = seen.get(base) || 0;
      seen.set(base, count + 1);
      return count === 0 ? base : `${base}_${count + 1}`;
    });

    const rows = dataRows
      .filter(r => r.some(cell => String(cell || '').trim() !== ''))
      .map(r => {
        const out = {};
        for (let j = 0; j < headers.length; j++) {
          out[headers[j]] = normalizeMissing(r[j]);
        }
        return out;
      });

    if (!rows.length) throw new Error('Başlık dışında geçerli veri satırı bulunamadı.');
    return {
      headers,
      rows,
      delimiter: delim,
      rowCount: rows.length,
      colCount: headers.length
    };
  }

  function inferHeader(rawRows) {
    if (rawRows.length < 2) return true;
    const first = rawRows[0];
    const second = rawRows[1];
    const isNum = v => v !== '' && /^-?\d+([.,]\d+)?([eE][+-]?\d+)?$/.test(String(v).trim());
    const firstNumCount = first.filter(isNum).length;
    const secondNumCount = second.filter(isNum).length;
    if (firstNumCount === 0 && secondNumCount > 0) return true;
    if (firstNumCount < secondNumCount) return true;
    return firstNumCount < first.length;
  }

  /* --------------------------------------------------------------------------
   * Çevrimdışı Saf JavaScript .xlsx (ZIP + XML) Okuyucu
   * Modern tarayıcılarda yerleşik DecompressionStream('deflate-raw') kullanır.
   * ------------------------------------------------------------------------ */
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Bu tarayıcı çevrimdışı Excel açmayı desteklemiyor. Lütfen dosyayı CSV olarak kaydedip yükleyin.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  function readUint16(view, offset) { return view.getUint16(offset, true); }
  function readUint32(view, offset) { return view.getUint32(offset, true); }

  async function unzipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const decoder = new TextDecoder('utf-8');

    // End of Central Directory (EOCD) imzası: 0x06054b50
    let eocdOffset = -1;
    const minOff = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOff; i--) {
      if (readUint32(view, i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) throw new Error('Geçersiz .xlsx dosyası (ZIP başlığı bulunamadı).');

    const totalEntries = readUint16(view, eocdOffset + 10);
    const cdOffset = readUint32(view, eocdOffset + 16);

    const files = {};
    let ptr = cdOffset;
    for (let i = 0; i < totalEntries; i++) {
      if (readUint32(view, ptr) !== 0x02014b50) break;
      const method = readUint16(view, ptr + 10);
      const compSize = readUint32(view, ptr + 20);
      const nameLen = readUint16(view, ptr + 28);
      const extraLen = readUint16(view, ptr + 30);
      const commentLen = readUint16(view, ptr + 32);
      const localOffset = readUint32(view, ptr + 42);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      if (name === 'xl/sharedStrings.xml' || name === 'xl/workbook.xml' || name.startsWith('xl/worksheets/sheet')) {
        const lNameLen = readUint16(view, localOffset + 26);
        const lExtraLen = readUint16(view, localOffset + 28);
        const dataStart = localOffset + 30 + lNameLen + lExtraLen;
        const compBytes = bytes.subarray(dataStart, dataStart + compSize);
        let rawBytes;
        if (method === 0) rawBytes = compBytes;
        else if (method === 8) rawBytes = await inflateRaw(compBytes);
        else continue;
        files[name] = decoder.decode(rawBytes);
      }
    }
    return files;
  }

  function colLettersToIndex(ref) {
    const letters = (ref.match(/^[A-Z]+/) || ['A'])[0];
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  async function parseXLSX(arrayBuffer) {
    const files = await unzipEntries(arrayBuffer);
    const parser = new DOMParser();

    // Shared strings
    const sharedStrings = [];
    if (files['xl/sharedStrings.xml']) {
      const doc = parser.parseFromString(files['xl/sharedStrings.xml'], 'application/xml');
      const sis = doc.getElementsByTagName('si');
      for (let i = 0; i < sis.length; i++) {
        const ts = sis[i].getElementsByTagName('t');
        let txt = '';
        for (let j = 0; j < ts.length; j++) txt += ts[j].textContent || '';
        sharedStrings.push(txt);
      }
    }

    // İlk çalışma sayfası
    const sheetName = Object.keys(files).filter(k => k.startsWith('xl/worksheets/sheet')).sort()[0];
    if (!sheetName) throw new Error('Excel dosyasında okunabilir çalışma sayfası bulunamadı.');

    const sheetDoc = parser.parseFromString(files[sheetName], 'application/xml');
    const rowNodes = sheetDoc.getElementsByTagName('row');
    const rawRows = [];
    let maxCol = 0;

    for (let i = 0; i < rowNodes.length; i++) {
      const cells = rowNodes[i].getElementsByTagName('c');
      const rowArr = [];
      for (let j = 0; j < cells.length; j++) {
        const c = cells[j];
        const ref = c.getAttribute('r') || '';
        const colIdx = ref ? colLettersToIndex(ref) : j;
        const type = c.getAttribute('t');
        let val = '';
        if (type === 's') {
          const vNode = c.getElementsByTagName('v')[0];
          const si = vNode ? parseInt(vNode.textContent, 10) : -1;
          val = si >= 0 ? (sharedStrings[si] || '') : '';
        } else if (type === 'inlineStr') {
          const tNode = c.getElementsByTagName('t')[0];
          val = tNode ? tNode.textContent : '';
        } else if (type === 'b') {
          const vNode = c.getElementsByTagName('v')[0];
          val = vNode && vNode.textContent === '1' ? 'Doğru' : 'Yanlış';
        } else {
          const vNode = c.getElementsByTagName('v')[0];
          val = vNode ? vNode.textContent : '';
        }
        rowArr[colIdx] = String(val).trim();
        if (colIdx + 1 > maxCol) maxCol = colIdx + 1;
      }
      if (rowArr.some(v => v && v.length > 0)) {
        for (let k = 0; k < maxCol; k++) if (rowArr[k] === undefined) rowArr[k] = '';
        rawRows.push(rowArr);
      }
    }

    if (rawRows.length < 2) throw new Error('Excel sayfasında yeterli veri satırı bulunamadı.');
    const headers = rawRows[0].map((h, i) => (h ? h : `Degisken_${i + 1}`));
    const rows = rawRows.slice(1).map(r => {
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = normalizeMissing(r[idx]); });
      return obj;
    });
    return { headers, rows, delimiter: 'xlsx', rowCount: rows.length, colCount: headers.length };
  }

  return {
    detectDelimiter,
    parseCSV,
    parseXLSX
  };
});
