/* ============================================================================
 * Kamgouz — Birleşik Sunucusuz Hesap, Üyelik, Blog ve Kayıt Motoru (v7.1)
 * ----------------------------------------------------------------------------
 * - LocalIndexedDBDriver (`kamgouz_v6_db`, sürüm 2, 6 object store:
 *   profile, favorites, reports, media, users, posts) + hafifletilmiş
 *   localStorage özet yedeği (`v6.2.2`).
 * - Çoklu üyelik: Ad, Soyad, Telefon, Kullanıcı Adı, PBKDF2-SHA256 / saf JS
 *   SHA-256 şifre karması, hatalı giriş kilidi, gizlilik tercihi
 *   (yalnızca @kullanici_adi göster), 2 yöntemli Şifremi Unuttum
 *   (Kurtarma Kodu VEYA Telefon + Güvenlik Sorusu).
 * - Kullanıcı bazlı favori/rapor/görsel izolasyonu (guest -> kullanıcı aktarımı).
 * - Topluluk / Blog paylaşım deposu (`posts`): 3 örnek vaka, CRUD, beğeni,
 *   yorum, SVG XSS temizliği ve `.kamgouz-post.json` dışa / içe aktarma.
 * - Opsiyonel SupabaseRestCloudAdapter (`CloudAuthAdapter` alt sınıfı).
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.storage = api;
  root.Kamgouz = root.IAYB;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DB_NAME = 'kamgouz_v6_db';
  const DB_VERSION = 2;
  const STORES = ['profile', 'favorites', 'reports', 'media', 'users', 'posts'];
  const LS_BACKUP_KEY = 'kamgouz-v7-archive-cache';
  const LS_BACKUP_KEY_LEGACY = 'kamgouz-v6-archive-cache';
  const LS_SESSION_KEY = 'kamgouz-v7-session';
  const LS_CLOUD_CFG_KEY = 'kamgouz-v7-cloud-config';

  const MAX_FAILED_ATTEMPTS = 5;
  const LOCK_DURATION_MS = 30000;
  const USERNAME_RE = /^[a-z0-9](?:[a-z0-9._]{1,22}[a-z0-9])$/;
  const NAME_RE = /^[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû\s'.-]+$/;
  const RESERVED_USERNAMES = new Set([
    'admin', 'administrator', 'root', 'system', 'sistem', 'kamgouz',
    'moderator', 'mod', 'destek', 'support', 'help', 'guest', 'misafir',
    'anonim', 'anonymous', 'user', 'test', 'api', 'blog', 'topluluk'
  ]);
  const COMMON_PASSWORDS = new Set([
    '12345678', '123456789', '1234567890', '12341234', '11111111', '00000000',
    'password', 'password1', 'password123', 'qwerty123', 'qwertyui', 'asdfghjk',
    'admin123', 'kamgouz1', 'kamgouz123', 'sifre123', 'sifre1234', 'deneme123',
    'welcome1', 'abc12345', 'letmein1', '1q2w3e4r', 'parola123', 'istanbul1'
  ]);
  const SECURITY_QUESTIONS = [
    { id: 'q1', text: 'İlk araştırma veya ders projenizin anahtar kelimesi nedir?' },
    { id: 'q2', text: 'Mezun olduğunuz ilk okulun veya lisenin adı nedir?' },
    { id: 'q3', text: 'Çocukluk lakabınız veya unutamadığınız özel kelime nedir?' },
    { id: 'q4', text: 'En sevdiğiniz kitap veya film karakteri kimdir?' }
  ];
  const BLOG_CATEGORIES = [
    'Biyoistatistik & Sağlık',
    'Regresyon & Ekonometri',
    'Deney Tasarımı & ANOVA',
    'Çok Değişkenli & PCA',
    'D3 & Veri Görselleştirme',
    'Sosyal & Davranış Bilimleri'
  ];

  const DEFAULT_PROFILE = {
    name: 'Araştırmacı / Öğrenci',
    institution: 'Hacettepe Üniversitesi · İstatistik Bölümü',
    updatedAt: null
  };

  /* --------------------------------------------------------------------------
   * Metin, Türkçe Katlama ve XSS SVG Temizleme Yardımcıları
   * ------------------------------------------------------------------------ */
  function foldTR(str) {
    return String(str ?? '')
      .toLocaleLowerCase('tr')
      .replace(/ı/g, 'i')
      .replace(/i\u0307/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/â/g, 'a')
      .replace(/î/g, 'i')
      .replace(/û/g, 'u')
      .trim();
  }

  function foldAnswer(str) {
    return foldTR(str).replace(/\s+/g, ' ');
  }

  function makeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function sanitizeSvg(rawSvg) {
    const s = String(rawSvg || '').trim();
    if (!s || !/<svg\b/i.test(s)) return '';
    let out = s
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<script\b[^>]*\/?>/gi, '')
      .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/<(iframe|object|embed|link|meta)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<(iframe|object|embed|link|meta)\b[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, '')
      .replace(/\s+src\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, '')
      .replace(/url\(\s*(?:"|')?\s*(?:javascript|vbscript):[^)]*\)/gi, 'none');
    const start = out.search(/<svg\b/i);
    const end = out.toLowerCase().lastIndexOf('</svg>');
    if (start < 0 || end < start) return '';
    return out.slice(start, end + 6);
  }

  /* --------------------------------------------------------------------------
   * Kriptografi (Web Crypto PBKDF2-SHA256 + Saf JS SHA-256 Yedeği)
   * ------------------------------------------------------------------------ */
  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function hexToBytes(hex) {
    const clean = String(hex || '').replace(/[^0-9a-f]/gi, '');
    const arr = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < arr.length; i++) {
      arr[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return arr;
  }

  function randomBytes(len) {
    const arr = new Uint8Array(len);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  }

  function timingSafeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    const s = unescape(encodeURIComponent(String(str)));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256Hex(str) {
    const msg = utf8Bytes(str);
    const bitLen = msg.length * 8;
    const paddedLen = Math.ceil((msg.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(msg);
    buf[msg.length] = 0x80;
    const view = new DataView(buf.buffer);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    view.setUint32(paddedLen - 8, hi, false);
    view.setUint32(paddedLen - 4, lo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
        const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(v => v.toString(16).padStart(8, '0')).join('');
  }

  function sha256Iter(secret, saltHex, iterations) {
    let acc = `${saltHex}:${secret}`;
    for (let i = 0; i < iterations; i++) {
      acc = sha256Hex(`${acc}:${saltHex}:${i}`);
    }
    return acc;
  }

  async function hashSecret(plain) {
    const saltBytes = randomBytes(16);
    const saltHex = bytesToHex(saltBytes);
    const sub = typeof crypto !== 'undefined' && crypto.subtle;
    if (sub && typeof sub.importKey === 'function' && typeof sub.deriveBits === 'function') {
      try {
        const keyMat = await sub.importKey('raw', utf8Bytes(plain), { name: 'PBKDF2' }, false, ['deriveBits']);
        const bits = await sub.deriveBits({ name: 'PBKDF2', salt: saltBytes, iterations: 60000, hash: 'SHA-256' }, keyMat, 256);
        return `pbkdf2$60000$${saltHex}$${bytesToHex(new Uint8Array(bits))}`;
      } catch {}
    }
    return `sha256js$4000$${saltHex}$${sha256Iter(plain, saltHex, 4000)}`;
  }

  async function verifySecret(plain, storedHash) {
    const raw = String(storedHash || '');
    const parts = raw.split('$');
    if (parts.length !== 4) return false;
    const [scheme, iterStr, saltHex, expectedHex] = parts;
    const iterations = parseInt(iterStr, 10);
    if (!Number.isFinite(iterations) || iterations <= 0 || !saltHex || !expectedHex) return false;
    if (scheme === 'pbkdf2') {
      const sub = typeof crypto !== 'undefined' && crypto.subtle;
      if (!sub || typeof sub.importKey !== 'function') return false;
      try {
        const keyMat = await sub.importKey('raw', utf8Bytes(plain), { name: 'PBKDF2' }, false, ['deriveBits']);
        const bits = await sub.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex), iterations, hash: 'SHA-256' }, keyMat, 256);
        return timingSafeEqual(bytesToHex(new Uint8Array(bits)), expectedHex);
      } catch {
        return false;
      }
    }
    if (scheme === 'sha256js') {
      return timingSafeEqual(sha256Iter(plain, saltHex, iterations), expectedHex);
    }
    return false;
  }

  function generateRecoveryCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const r = randomBytes(8);
    let out = '';
    for (let i = 0; i < 8; i++) out += alphabet[r[i] % alphabet.length];
    return `KMGZ-${out.slice(0, 4)}-${out.slice(4, 8)}`;
  }

  function normalizeRecoveryCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  /* --------------------------------------------------------------------------
   * Doğrulama Kuralları (Ad, Soyad, Kullanıcı Adı, Telefon, Şifre Gücü)
   * ------------------------------------------------------------------------ */
  function validateName(val, label) {
    const cleaned = String(val || '').trim().replace(/\s+/g, ' ');
    if (cleaned.length < 2) return { ok: false, value: cleaned, error: `${label} en az 2 karakter olmalıdır.` };
    if (cleaned.length > 40) return { ok: false, value: cleaned, error: `${label} en fazla 40 karakter olabilir.` };
    if (!NAME_RE.test(cleaned)) return { ok: false, value: cleaned, error: `${label} yalnızca harf, boşluk ve tire içerebilir (rakam/sembol kullanılamaz).` };
    return { ok: true, value: cleaned, error: '' };
  }

  function normalizeUsernameCandidate(raw) {
    return foldTR(String(raw || '').replace(/^@+/, ''))
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9._]/g, '')
      .replace(/\.{2,}/g, '.')
      .replace(/_{2,}/g, '_')
      .replace(/^[._]+|[._]+$/g, '')
      .slice(0, 24);
  }

  function suggestUsernameFromName(firstName, lastName) {
    const base = normalizeUsernameCandidate(`${firstName || ''}_${lastName || ''}`) || 'arastirmaci';
    return base.length >= 3 ? base : `${base}_ist`;
  }

  function pickAvailableSuggestions(base) {
    const taken = new Set(cache.users.map(u => u.username));
    const rootBase = (normalizeUsernameCandidate(base) || 'uye').slice(0, 18);
    const out = [];
    const cands = [
      `${rootBase}.ist`,
      `${rootBase}_${String(Math.floor(10 + Math.random() * 89))}`,
      `${rootBase}_${String(Math.floor(100 + Math.random() * 899))}`,
      `${rootBase}.veri`
    ];
    for (const c of cands) {
      if (USERNAME_RE.test(c) && !RESERVED_USERNAMES.has(c) && !taken.has(c) && !out.includes(c)) {
        out.push(c);
      }
      if (out.length >= 2) break;
    }
    return out;
  }

  function validateUsername(raw, excludeUserId) {
    const stripped = String(raw || '').trim().replace(/^@+/, '');
    if (!stripped) return { ok: false, value: '', error: 'Kullanıcı adı zorunludur.', suggestions: [] };
    const lower = stripped.toLocaleLowerCase('tr');
    if (/[çğıöşüâîû\s]/.test(lower)) {
      const sug = normalizeUsernameCandidate(stripped);
      return {
        ok: false,
        value: lower,
        error: `Kullanıcı adı yalnızca küçük İngilizce harf, rakam, nokta ve alt çizgi içerebilir.${sug ? ` Öneri: @${sug}` : ''}`,
        suggestions: sug ? pickAvailableSuggestions(sug) : []
      };
    }
    const norm = lower;
    if (norm.length < 3 || norm.length > 24) {
      return { ok: false, value: norm, error: 'Kullanıcı adı 3 ile 24 karakter arasında olmalıdır.', suggestions: [] };
    }
    if (norm.includes('..') || norm.includes('__')) {
      return { ok: false, value: norm, error: 'Kullanıcı adında ardışık nokta (..) veya alt çizgi (__) kullanılamaz.', suggestions: pickAvailableSuggestions(norm) };
    }
    if (!USERNAME_RE.test(norm)) {
      return { ok: false, value: norm, error: 'Kullanıcı adı harf veya rakamla başlayıp bitmeli; yalnızca a-z, 0-9, nokta ve alt çizgi içermelidir.', suggestions: pickAvailableSuggestions(norm) };
    }
    if (RESERVED_USERNAMES.has(norm)) {
      return { ok: false, value: norm, error: `"@${norm}" ayrılmış/yasaklı bir kullanıcı adıdır.`, suggestions: pickAvailableSuggestions(`${norm}_ist`) };
    }
    const clash = cache.users.find(u => u.username === norm && u.id !== excludeUserId);
    if (clash) {
      const suggestions = pickAvailableSuggestions(norm);
      return {
        ok: false,
        value: norm,
        error: `"@${norm}" kullanıcı adı zaten kullanılıyor.${suggestions.length ? ` Öneri: @${suggestions[0]}, @${suggestions[1] || suggestions[0]}` : ''}`,
        suggestions
      };
    }
    return { ok: true, value: norm, error: '', suggestions: [] };
  }

  function normalizePhone(raw) {
    let cleaned = String(raw || '').trim().replace(/[\s().\-]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('00')) cleaned = '+' + cleaned.slice(2);
    if (/^05\d{9}$/.test(cleaned)) return '+90' + cleaned.slice(1);
    if (/^5\d{9}$/.test(cleaned)) return '+90' + cleaned;
    if (/^905\d{9}$/.test(cleaned)) return '+' + cleaned;
    if (/^\+905\d{9}$/.test(cleaned)) return cleaned;
    if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
    return cleaned;
  }

  function validatePhone(raw, excludeUserId) {
    const norm = normalizePhone(raw);
    if (!norm) return { ok: false, value: '', error: 'Telefon numarası zorunludur.' };
    if (!/^\+[1-9]\d{7,14}$/.test(norm)) {
      return { ok: false, value: norm, error: 'Geçerli bir telefon numarası girin (ör. 05XX XXX XX XX).' };
    }
    if (norm.startsWith('+90') && !/^\+905\d{9}$/.test(norm)) {
      return { ok: false, value: norm, error: 'Türkiye cep telefonları +90 5XX XXX XX XX biçiminde olmalıdır.' };
    }
    const digits = norm.replace(/\D/g, '');
    if (/(\d)\1{6,}$/.test(digits)) {
      return { ok: false, value: norm, error: 'Lütfen geçerli bir telefon numarası girin (tekrarlı rakam dizisi kabul edilmiyor).' };
    }
    const clash = cache.users.find(u => u.phone === norm && u.id !== excludeUserId);
    if (clash) {
      return { ok: false, value: norm, error: 'Bu telefon numarası başka bir hesaba kayıtlı.' };
    }
    return { ok: true, value: norm, error: '' };
  }

  function maskPhone(phone) {
    const norm = normalizePhone(phone);
    if (!norm) return '—';
    const d = norm.replace(/\D/g, '');
    if (norm.startsWith('+905') && d.length === 12) {
      return `+90 5** *** ** ${d.slice(-2)}`;
    }
    if (d.length >= 6) {
      return `+${d.slice(0, 2)} ${'*'.repeat(Math.max(3, d.length - 4))}${d.slice(-2)}`;
    }
    return '***';
  }

  function hasSimpleSequence(str) {
    const s = str.toLowerCase();
    const seqs = ['01234567', '12345678', '23456789', '98765432', '87654321', '76543210', 'abcdefgh', 'qwertyui', 'asdfghjk', 'zxcvbnm'];
    return seqs.some(q => s.includes(q));
  }

  function evaluatePasswordStrength(password, ctx) {
    ctx = ctx || {};
    const pw = String(password || '');
    const lower = foldTR(pw);
    const errors = [];

    const lenOk = pw.length >= 8 && pw.length <= 128;
    const hasLetter = /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(pw);
    const hasDigit = /\d/.test(pw);
    const hasMixedCase = /[a-zçğıöşü]/.test(pw) && /[A-ZÇĞİÖŞÜ]/.test(pw);
    const hasSymbol = /[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/.test(pw);
    const isLong = pw.length >= 12;

    const notCommon = !COMMON_PASSWORDS.has(lower) && !/^(.)\1{5,}$/.test(pw) && !hasSimpleSequence(pw);

    let noPersonal = true;
    const checkTokens = [];
    if (ctx.username) checkTokens.push(foldTR(String(ctx.username).replace(/^@+/, '')));
    if (ctx.firstName) String(ctx.firstName).split(/\s+/).forEach(t => checkTokens.push(foldTR(t)));
    if (ctx.lastName) String(ctx.lastName).split(/\s+/).forEach(t => checkTokens.push(foldTR(t)));
    if (ctx.phone) {
      const pd = normalizePhone(ctx.phone).replace(/\D/g, '');
      if (pd.length >= 4) checkTokens.push(pd.slice(-4));
    }
    for (const tok of checkTokens) {
      if (tok && tok.length >= 3 && lower.includes(tok)) {
        noPersonal = false;
        break;
      }
    }

    if (!lenOk) errors.push(pw.length < 8 ? 'Şifre en az 8 karakter olmalıdır.' : 'Şifre en fazla 128 karakter olabilir.');
    if (!hasLetter || !hasDigit) errors.push('Şifre en az 1 harf ve 1 rakam içermelidir.');
    if (!notCommon) errors.push('Bu şifre çok yaygın veya tahmin edilmesi kolay.');
    if (!noPersonal) errors.push('Şifre adınızı, soyadınızı, kullanıcı adınızı veya telefonunuzun son 4 hanesini içeremez.');

    let score = 0;
    if (lenOk && hasLetter && hasDigit) score += 1;
    if (notCommon && noPersonal && lenOk) score += 1;
    if (hasMixedCase) score += 1;
    if (hasSymbol || isLong) score += 1;
    if (errors.length > 0 && score > 1) score = 1;
    if (!pw.length) score = 0;

    const labels = ['Çok Zayıf', 'Zayıf', 'Orta', 'Güçlü', 'Güçlü'];
    return {
      valid: errors.length === 0,
      score,
      label: labels[score] || 'Çok Zayıf',
      errors,
      checks: { lenOk, hasLetter, hasDigit, notCommon, noPersonal, hasMixedCase, hasSymbol, isLong }
    };
  }

  /* --------------------------------------------------------------------------
   * CloudAuthAdapter Soketi & Opsiyonel SupabaseRestCloudAdapter (v6.2.3)
   * ------------------------------------------------------------------------ */
  class CloudAuthAdapter {
    constructor(opts) {
      opts = opts || {};
      this.provider = opts.provider || 'ready-socket';
      this.endpoint = opts.endpoint || '';
      this.anonKey = opts.anonKey || '';
      this.user = null;
      this.configured = Boolean(opts.configured && this.endpoint);
    }
    configure(opts) {
      opts = opts || {};
      if (opts.provider) this.provider = opts.provider;
      if (opts.endpoint !== undefined) this.endpoint = String(opts.endpoint || '').replace(/\/+$/, '');
      if (opts.anonKey !== undefined) this.anonKey = String(opts.anonKey || '');
      this.configured = Boolean(this.endpoint);
      return this.getStatus();
    }
    isConfigured() {
      return this.configured;
    }
    getStatus() {
      return {
        provider: this.provider,
        configured: this.configured,
        signedIn: Boolean(this.user),
        user: this.user,
        label: this.configured
          ? `${this.provider} bağlı${this.user ? ` (${this.user.email || 'oturum açık'})` : ''}`
          : 'Bulut Eşitleme Hazır'
      };
    }
    async signIn() {
      if (!this.configured) {
        throw new Error('Bulut sağlayıcısı henüz yapılandırılmadı. Verileriniz tarayıcı içi IndexedDB üzerinde güvenle saklanıyor.');
      }
      return { ok: false, message: 'Sağlayıcı signIn() metodu uygulanmadı.' };
    }
    async signOut() {
      this.user = null;
      return { ok: true };
    }
    async syncUp() {
      if (!this.configured) return { ok: false, skipped: true };
      return { ok: false, skipped: true };
    }
    async syncDown() {
      if (!this.configured) return null;
      return null;
    }
  }

  class SupabaseRestCloudAdapter extends CloudAuthAdapter {
    constructor(opts) {
      super(Object.assign({ provider: 'Supabase REST' }, opts));
      this.table = (opts && opts.table) || 'kamgouz_archives';
      this.syncKey = (opts && opts.syncKey) || 'default';
    }
    _headers(extra) {
      return Object.assign({
        'Content-Type': 'application/json',
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`
      }, extra || {});
    }
    async syncUp(archiveObj) {
      if (!this.configured || !this.anonKey) {
        return { ok: false, skipped: true, message: 'Supabase URL ve Anon Key gerekli.' };
      }
      if (typeof fetch !== 'function') throw new Error('Tarayıcı fetch desteği bulunamadı.');
      const key = encodeURIComponent((archiveObj && archiveObj.profile && archiveObj.profile.username) || this.syncKey);
      const res = await fetch(`${this.endpoint}/rest/v1/${this.table}?on_conflict=owner_key`, {
        method: 'POST',
        headers: this._headers({ Prefer: 'resolution=merge-duplicates,return=representation' }),
        body: JSON.stringify([{
          owner_key: decodeURIComponent(key),
          updated_at: new Date().toISOString(),
          payload: archiveObj
        }])
      });
      if (!res.ok) throw new Error(`Bulut eşitleme başarısız (HTTP ${res.status}).`);
      return { ok: true, status: res.status };
    }
    async syncDown(ownerKey) {
      if (!this.configured || !this.anonKey) return null;
      if (typeof fetch !== 'function') throw new Error('Tarayıcı fetch desteği bulunamadı.');
      const key = encodeURIComponent(ownerKey || this.syncKey);
      const res = await fetch(`${this.endpoint}/rest/v1/${this.table}?owner_key=eq.${key}&select=payload,updated_at&limit=1`, {
        method: 'GET',
        headers: this._headers()
      });
      if (!res.ok) throw new Error(`Bulut verisi alınamadı (HTTP ${res.status}).`);
      const rows = await res.json();
      return (Array.isArray(rows) && rows[0] && rows[0].payload) ? rows[0].payload : null;
    }
  }

  /* --------------------------------------------------------------------------
   * Örnek Topluluk / Blog Paylaşımları (İlk Açılışta Dolu Akış)
   * ------------------------------------------------------------------------ */
  function buildSampleBlogSvg(kind) {
    if (kind === 'birthwt') {
      return `<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Doğum ağırlığı kutu grafiği">
        <rect width="640" height="300" fill="#FFFFFF"/>
        <text x="28" y="28" font-family="-apple-system,Arial,sans-serif" font-size="13" font-weight="700" fill="#2B1B17">Doğum Ağırlığı (g) — Anne Sigara Kullanımı ve Irk Kırılımı</text>
        <line x1="68" y1="250" x2="604" y2="250" stroke="rgba(43,27,23,0.22)" stroke-width="1.2"/>
        <line x1="68" y1="54" x2="68" y2="250" stroke="rgba(43,27,23,0.22)" stroke-width="1.2"/>
        <line x1="68" y1="100" x2="604" y2="100" stroke="#F7F5F2"/>
        <line x1="68" y1="150" x2="604" y2="150" stroke="#F7F5F2"/>
        <line x1="68" y1="200" x2="604" y2="200" stroke="#F7F5F2"/>
        <text x="58" y="60" text-anchor="end" font-size="10" fill="#5C4D49">4500</text>
        <text x="58" y="104" text-anchor="end" font-size="10" fill="#5C4D49">3750</text>
        <text x="58" y="154" text-anchor="end" font-size="10" fill="#5C4D49">3000</text>
        <text x="58" y="204" text-anchor="end" font-size="10" fill="#5C4D49">2250</text>
        <text x="58" y="254" text-anchor="end" font-size="10" fill="#5C4D49">1500</text>
        <line x1="165" y1="68" x2="165" y2="215" stroke="#8B1E1E" stroke-width="2"/>
        <rect x="130" y="108" width="70" height="72" rx="4" fill="#8B1E1E" fill-opacity="0.16" stroke="#8B1E1E" stroke-width="2"/>
        <line x1="130" y1="142" x2="200" y2="142" stroke="#2B1B17" stroke-width="2.5"/>
        <text x="165" y="270" text-anchor="middle" font-size="11" font-weight="600" fill="#2B1B17">Beyaz (n=96)</text>
        <line x1="336" y1="86" x2="336" y2="232" stroke="#2B1B17" stroke-width="2"/>
        <rect x="301" y="132" width="70" height="68" rx="4" fill="#2B1B17" fill-opacity="0.12" stroke="#2B1B17" stroke-width="2"/>
        <line x1="301" y1="168" x2="371" y2="168" stroke="#8B1E1E" stroke-width="2.5"/>
        <text x="336" y="270" text-anchor="middle" font-size="11" font-weight="600" fill="#2B1B17">Siyah (n=26)</text>
        <line x1="507" y1="78" x2="507" y2="228" stroke="#5C4D49" stroke-width="2"/>
        <rect x="472" y="124" width="70" height="70" rx="4" fill="#5C4D49" fill-opacity="0.14" stroke="#5C4D49" stroke-width="2"/>
        <line x1="472" y1="158" x2="542" y2="158" stroke="#2B1B17" stroke-width="2.5"/>
        <text x="507" y="270" text-anchor="middle" font-size="11" font-weight="600" fill="#2B1B17">Diğer (n=67)</text>
      </svg>`;
    }
    if (kind === 'mtcars') {
      return `<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Regresyon saçılım grafiği">
        <rect width="640" height="300" fill="#FFFFFF"/>
        <text x="28" y="28" font-family="-apple-system,Arial,sans-serif" font-size="13" font-weight="700" fill="#2B1B17">Yakıt Verimliliği (mpg) vs Ağırlık (wt) — OLS Doğrusu (R² = 0,753)</text>
        <line x1="68" y1="250" x2="604" y2="250" stroke="rgba(43,27,23,0.22)" stroke-width="1.2"/>
        <line x1="68" y1="54" x2="68" y2="250" stroke="rgba(43,27,23,0.22)" stroke-width="1.2"/>
        <polygon points="102,84 568,208 568,236 102,118" fill="#8B1E1E" fill-opacity="0.10"/>
        <line x1="102" y1="101" x2="568" y2="222" stroke="#8B1E1E" stroke-width="2.6"/>
        <circle cx="115" cy="96" r="5" fill="#2B1B17"/><circle cx="138" cy="112" r="5" fill="#2B1B17"/>
        <circle cx="164" cy="122" r="5" fill="#8B1E1E"/><circle cx="195" cy="134" r="5" fill="#8B1E1E"/>
        <circle cx="232" cy="148" r="5" fill="#8B1E1E"/><circle cx="268" cy="150" r="5" fill="#2B1B17"/>
        <circle cx="295" cy="164" r="5" fill="#8B1E1E"/><circle cx="332" cy="176" r="5" fill="#8B1E1E"/>
        <circle cx="364" cy="182" r="5" fill="#8B1E1E"/><circle cx="408" cy="196" r="5" fill="#2B1B17"/>
        <circle cx="452" cy="194" r="5" fill="#8B1E1E"/><circle cx="496" cy="216" r="5" fill="#8B1E1E"/>
        <circle cx="534" cy="226" r="5" fill="#2B1B17"/><circle cx="556" cy="218" r="5" fill="#2B1B17"/>
        <text x="336" y="276" text-anchor="middle" font-size="11" fill="#5C4D49">Araç Ağırlığı (1000 lb)</text>
        <text x="24" y="152" text-anchor="middle" font-size="11" fill="#5C4D49" transform="rotate(-90 24 152)">mpg</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Penguen PCA biplot grafiği">
      <rect width="640" height="300" fill="#FFFFFF"/>
      <text x="28" y="28" font-family="-apple-system,Arial,sans-serif" font-size="13" font-weight="700" fill="#2B1B17">Palmer Penguenleri — PCA Biplot (PC1: %68,8 · PC2: %19,3)</text>
      <line x1="68" y1="154" x2="604" y2="154" stroke="rgba(43,27,23,0.2)" stroke-dasharray="4,4"/>
      <line x1="336" y1="54" x2="336" y2="254" stroke="rgba(43,27,23,0.2)" stroke-dasharray="4,4"/>
      <circle cx="218" cy="118" r="5" fill="#8B1E1E"/><circle cx="236" cy="132" r="5" fill="#8B1E1E"/>
      <circle cx="198" cy="144" r="5" fill="#8B1E1E"/><circle cx="252" cy="114" r="5" fill="#8B1E1E"/>
      <circle cx="224" cy="162" r="5" fill="#8B1E1E"/><circle cx="240" cy="176" r="5" fill="#8B1E1E"/>
      <circle cx="318" cy="192" r="5" fill="#5C4D49"/><circle cx="334" cy="212" r="5" fill="#5C4D49"/>
      <circle cx="304" cy="208" r="5" fill="#5C4D49"/><circle cx="352" cy="198" r="5" fill="#5C4D49"/>
      <circle cx="446" cy="108" r="5" fill="#2B1B17"/><circle cx="468" cy="126" r="5" fill="#2B1B17"/>
      <circle cx="484" cy="96" r="5" fill="#2B1B17"/><circle cx="452" cy="138" r="5" fill="#2B1B17"/>
      <circle cx="496" cy="118" r="5" fill="#2B1B17"/><circle cx="432" cy="116" r="5" fill="#2B1B17"/>
      <line x1="336" y1="154" x2="438" y2="112" stroke="#8B1E1E" stroke-width="1.8"/>
      <line x1="336" y1="154" x2="254" y2="196" stroke="#8B1E1E" stroke-width="1.8"/>
      <text x="444" y="108" font-size="10" font-weight="700" fill="#8B1E1E">Yüzgeç Uzunluğu</text>
      <text x="172" y="208" font-size="10" font-weight="700" fill="#8B1E1E">Gaga Derinliği</text>
      <text x="336" y="276" text-anchor="middle" font-size="11" fill="#5C4D49">PC1 (%68,8 Açıklanan Varyans)</text>
    </svg>`;
  }

  function createSeedPosts() {
    return [
      {
        id: 'post_seed_birthwt',
        postType: 'report',
        category: 'Biyoistatistik & Sağlık',
        title: 'Düşük Doğum Ağırlığı Risk Faktörlerinde Anne Sigara Kullanımı ve Irk Etkisi',
        studyTopic: 'Gebelik sürecinde anne sigara kullanımı ve ırk gruplarına göre yenidoğan doğum ağırlığı dağılımının parametrik olmayan karşılaştırması.',
        datasetInfo: 'birthwt (MASS) · N = 189 gözlem, 10 klinik değişken (sayısal + kategorik)',
        summary: 'Shapiro–Wilk ve Levene kontrolleri sonrasında üç bağımsız ırk grubu Kruskal–Wallis testiyle karşılaştırıldı (H = 10,82, sd = 2, p = 0,004). Dunn (Bonferroni) ikili karşılaştırmasında beyaz ve siyah gruplar arasında anlamlı medyan farkı saptandı; sigara kullanan annelerin medyan doğum ağırlığı belirgin biçimde daha düşüktü.',
        tags: ['kruskal-wallis', 'dunn', 'birthwt', 'biyoistatistik'],
        chartSvg: buildSampleBlogSvg('birthwt'),
        chartImageDataUrl: '',
        rCode: `# birthwt — Irk gruplarına göre Kruskal–Wallis ve kutu grafiği\ndata(birthwt, package = "MASS")\nbirthwt$race <- factor(birthwt$race, labels = c("Beyaz", "Siyah", "Diğer"))\nkruskal.test(bwt ~ race, data = birthwt)\nboxplot(bwt ~ race, data = birthwt, col = c("#3A7374", "#A37632", "#475569"),\n        ylab = "Doğum Ağırlığı (g)", main = "Irk Gruplarına Göre Doğum Ağırlığı")`,
        pyCode: `import statsmodels.api as sm\nfrom scipy.stats import kruskal\nimport seaborn as sns, matplotlib.pyplot as plt\n\ndf = sm.datasets.get_rdataset("birthwt", "MASS").data\ndf["race_lbl"] = df["race"].map({1: "Beyaz", 2: "Siyah", 3: "Diğer"})\ngroups = [g["bwt"].values for _, g in df.groupby("race_lbl")]\nprint(kruskal(*groups))\nsns.boxplot(data=df, x="race_lbl", y="bwt", palette=["#3A7374", "#A37632", "#475569"])\nplt.ylabel("Doğum Ağırlığı (g)")\nplt.show()`,
        authorId: 'seed_biyo',
        authorUsername: 'biyoistatistik_ist',
        authorDisplay: '@biyoistatistik_ist',
        hideRealName: true,
        isSeed: true,
        createdAt: '2026-12-24T10:15:00.000Z',
        updatedAt: '2026-12-24T10:15:00.000Z',
        likedBy: ['seed_eko', 'seed_viz'],
        comments: [
          {
            id: 'cmt_seed_1',
            authorId: 'seed_eko',
            authorUsername: 'ekonometri_ankara',
            authorDisplay: 'Selin Kaya (@ekonometri_ankara)',
            text: 'Sigara ve ırk etkileşimini iki yönlü permütasyon veya çoklu regresyonla da doğrulamak güzel bir takip çalışması olur.',
            createdAt: '2026-12-25T14:20:00.000Z'
          }
        ]
      },
      {
        id: 'post_seed_mtcars',
        postType: 'chart',
        category: 'Regresyon & Ekonometri',
        title: 'Yakıt Verimliliği ve Araç Ağırlığı İlişkisinde OLS Regresyon Tanılaması',
        studyTopic: 'Araç ağırlığının (wt) yakıt verimliliği (mpg) üzerindeki doğrusal etkisini güven bandı ve artık varsayımlarıyla görselleştirme.',
        datasetInfo: 'mtcars · N = 32 araç modeli, wt (1000 lb) ve mpg değişkenleri',
        summary: 'Basit doğrusal regresyon modeli açıklanan varyansın %75,3’ünü yakaladı (R² = 0,753, F(1,30) = 91,38, p < 0,001). Her 1000 lb ek ağırlık, ortalama yakıt verimliliğinde 5,34 mpg düşüşle ilişkilendirildi. Q-Q grafiği artıkların normalliğe yakın seyrettiğini gösterdi.',
        tags: ['regresyon', 'ols', 'mtcars', 'r2'],
        chartSvg: buildSampleBlogSvg('mtcars'),
        chartImageDataUrl: '',
        rCode: `# mtcars — OLS regresyon doğrusu ve güven aralığı\nmod <- lm(mpg ~ wt, data = mtcars)\nsummary(mod)\nplot(mtcars$wt, mtcars$mpg, pch = 19, col = "#3A7374",\n     xlab = "Ağırlık (1000 lb)", ylab = "mpg")\nabline(mod, col = "#A37632", lwd = 2.5)`,
        pyCode: `import statsmodels.formula.api as smf\nimport seaborn as sns, matplotlib.pyplot as plt\nimport statsmodels.api as sm\n\ndf = sm.datasets.get_rdataset("mtcars").data\nmod = smf.ols("mpg ~ wt", data=df).fit()\nprint(mod.summary())\nsns.regplot(data=df, x="wt", y="mpg", color="#3A7374")\nplt.xlabel("Ağırlık (1000 lb)")\nplt.show()`,
        authorId: 'seed_eko',
        authorUsername: 'ekonometri_ankara',
        authorDisplay: 'Selin Kaya (@ekonometri_ankara)',
        hideRealName: false,
        isSeed: true,
        createdAt: '2026-12-26T09:00:00.000Z',
        updatedAt: '2026-12-26T09:00:00.000Z',
        likedBy: ['seed_biyo', 'seed_viz', 'seed_guest_demo'],
        comments: []
      },
      {
        id: 'post_seed_pca',
        postType: 'case',
        category: 'Çok Değişkenli & PCA',
        title: 'Palmer Penguenleri Morfolojik Ölçümlerinde Temel Bileşenler Analizi (PCA)',
        studyTopic: 'Dört sürekli vücut ölçümünü standartlaştırarak tür ayrışmasını iki boyutlu PCA biplot düzleminde özetleme.',
        datasetInfo: 'penguins · N = 333 tam gözlem, 4 sayısal morfolojik değişken',
        summary: 'İlk iki temel bileşen toplam varyansın %88,1’ini açıkladı (PC1: %68,8, PC2: %19,3). Yüzgeç uzunluğu ve vücut kütlesi Gentoo türünü PC1 ekseninde net biçimde ayırırken, gaga uzunluğu Adelie ve Chinstrap gruplarını PC2 yönünde ayrıştırdı.',
        tags: ['pca', 'biplot', 'penguins', 'cok-degiskenli'],
        chartSvg: buildSampleBlogSvg('pca'),
        chartImageDataUrl: '',
        rCode: `# Penguins PCA (standartlaştırılmış değişkenlerle)\nnum_cols <- c("bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g")\npca <- prcomp(na.omit(penguins[num_cols]), scale. = TRUE)\nsummary(pca)\nbiplot(pca, scale = 0, cex = 0.7)`,
        pyCode: `from sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\nimport pandas as pd\n\n# cols = ["bill_length_mm", "bill_depth_mm", "flipper_length_mm", "body_mass_g"]\nX = StandardScaler().fit_transform(df[cols].dropna())\npca = PCA(n_components=2).fit(X)\nprint("Açıklanan varyans:", pca.explained_variance_ratio_.round(3))`,
        authorId: 'seed_viz',
        authorUsername: 'veri_gorsellestirme',
        authorDisplay: '@veri_gorsellestirme',
        hideRealName: true,
        isSeed: true,
        createdAt: '2026-12-27T18:30:00.000Z',
        updatedAt: '2026-12-27T18:30:00.000Z',
        likedBy: ['seed_biyo'],
        comments: []
      }
    ];
  }

  /* --------------------------------------------------------------------------
   * Bellek Önbelleği ve Sürücü Durumu
   * ------------------------------------------------------------------------ */
  function createDefaultCache() {
    return {
      profile: Object.assign({}, DEFAULT_PROFILE),
      favorites: {}, // key: `${ownerId}:${type}:${id}`
      reports: [],   // [{ id, ownerId, title, ... }]
      media: [],     // [{ id, ownerId, title, ... }]
      users: [],     // [{ id, firstName, lastName, username, phone, ...hashes }]
      posts: []      // Blog paylaşımları
    };
  }

  let cache = createDefaultCache();
  let currentUserId = null;
  let driverName = 'InMemoryFallbackDriver';
  let dbInstance = null;
  let initPromise = null;
  let cloudAdapter = new CloudAuthAdapter();

  function activeOwnerId() {
    return currentUserId || 'guest';
  }

  function favKey(type, itemId, ownerId) {
    return `${ownerId || activeOwnerId()}:${type}:${itemId}`;
  }

  function emitChanged(reason) {
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('kamgouz:storage-changed', { detail: { reason: reason || 'update' } }));
      } catch {}
    }
  }

  function loadSession() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.userId) return parsed.userId;
        }
      }
      if (typeof sessionStorage !== 'undefined') {
        const rawS = sessionStorage.getItem(LS_SESSION_KEY);
        if (rawS) {
          const parsed = JSON.parse(rawS);
          if (parsed && parsed.userId) return parsed.userId;
        }
      }
    } catch {}
    return null;
  }

  function persistSession(userId, rememberMe) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_SESSION_KEY);
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(LS_SESSION_KEY);
      if (!userId) return;
      const payload = JSON.stringify({ userId, since: new Date().toISOString() });
      if (rememberMe === false && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(LS_SESSION_KEY, payload);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_SESSION_KEY, payload);
      }
    } catch {}
  }

  /* --------------------------------------------------------------------------
   * Hafifletilmiş localStorage Yedekleme (v6.2.2)
   * ------------------------------------------------------------------------ */
  function saveBackupToLS() {
    try {
      if (typeof localStorage === 'undefined') return;
      const isIdb = driverName === 'LocalIndexedDBDriver' && Boolean(dbInstance);
      const liteReports = cache.reports.map((r, idx) => {
        const summary = {
          id: r.id,
          ownerId: r.ownerId || 'guest',
          title: r.title,
          datasetName: r.datasetName,
          savedAt: r.savedAt,
          problemCount: Number(r.problemCount || 0),
          figureCount: Number(r.figureCount || 0),
          tableCount: Number(r.tableCount || 0),
          hasFullPayload: Boolean(r.payload)
        };
        if (!isIdb && idx < 3 && r.payload) {
          summary.payload = r.payload;
        }
        return summary;
      });
      const litePosts = cache.posts.map(p => Object.assign({}, p, {
        chartImageDataUrl: (p.chartImageDataUrl && p.chartImageDataUrl.length > 20000 && isIdb) ? '' : (p.chartImageDataUrl || '')
      }));
      const lite = {
        version: '7.1',
        profile: cache.profile,
        favorites: cache.favorites,
        reports: liteReports,
        users: cache.users,
        posts: litePosts,
        mediaCount: cache.media.length
      };
      localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(lite));
    } catch {}
  }

  function migrateLegacyFavorite(f) {
    if (!f || !f.type || !f.id) return null;
    const ownerId = f.ownerId || 'guest';
    const key = f.key && f.key.split(':').length >= 3 ? f.key : favKey(f.type, f.id, ownerId);
    return {
      key,
      ownerId,
      type: f.type,
      id: f.id,
      title: f.title || String(f.id),
      subtitle: f.subtitle || '',
      addedAt: f.addedAt || new Date().toISOString()
    };
  }

  function hydrateFromLS() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(LS_BACKUP_KEY) || localStorage.getItem(LS_BACKUP_KEY_LEGACY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.profile) cache.profile = Object.assign({}, DEFAULT_PROFILE, parsed.profile);
      if (parsed && parsed.favorites && typeof parsed.favorites === 'object') {
        const map = {};
        Object.values(parsed.favorites).forEach(f => {
          const m = migrateLegacyFavorite(f);
          if (m) map[m.key] = m;
        });
        cache.favorites = map;
      }
      if (parsed && Array.isArray(parsed.reports)) {
        cache.reports = parsed.reports.map(r => Object.assign({ ownerId: 'guest' }, r));
      }
      if (parsed && Array.isArray(parsed.users)) cache.users = parsed.users;
      if (parsed && Array.isArray(parsed.posts)) cache.posts = parsed.posts;
    } catch {}
  }

  /* --------------------------------------------------------------------------
   * IndexedDB Yardımcıları
   * ------------------------------------------------------------------------ */
  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined' || !indexedDB) {
        reject(new Error('indexedDB desteklenmiyor'));
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('favorites')) db.createObjectStore('favorites', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('reports')) db.createObjectStore('reports', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('posts')) db.createObjectStore('posts', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('indexedDB açılamadı'));
    });
  }

  function idbGetAll(db, storeName) {
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  function idbPut(db, storeName, record) {
    if (!db) return Promise.resolve(false);
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function idbDelete(db, storeName, key) {
    if (!db) return Promise.resolve(false);
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function idbClear(db, storeName) {
    if (!db) return Promise.resolve(false);
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function ensureSeedPosts() {
    if (!cache.posts.length) {
      cache.posts = createSeedPosts();
      if (dbInstance) cache.posts.forEach(p => idbPut(dbInstance, 'posts', p));
    }
  }

  async function hydrateFromIDB(db) {
    const [profArr, favArr, repArr, mediaArr, userArr, postArr] = await Promise.all([
      idbGetAll(db, 'profile'),
      idbGetAll(db, 'favorites'),
      idbGetAll(db, 'reports'),
      idbGetAll(db, 'media'),
      idbGetAll(db, 'users'),
      idbGetAll(db, 'posts')
    ]);
    const mainProf = profArr.find(p => p.id === 'default');
    if (mainProf) cache.profile = Object.assign({}, DEFAULT_PROFILE, mainProf);

    if (favArr.length) {
      const map = {};
      favArr.forEach(f => {
        const m = migrateLegacyFavorite(f);
        if (m) map[m.key] = m;
      });
      cache.favorites = map;
    }
    if (repArr.length) {
      cache.reports = repArr
        .map(r => Object.assign({ ownerId: 'guest' }, r))
        .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
    }
    if (mediaArr.length) {
      cache.media = mediaArr
        .map(m => Object.assign({ ownerId: 'guest' }, m))
        .sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
    }
    if (userArr.length) {
      cache.users = userArr;
    }
    if (postArr.length) {
      cache.posts = postArr.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    } else {
      ensureSeedPosts();
    }

    // Aktif oturum kullanıcısı hala mevcut mu?
    const savedUid = loadSession();
    if (savedUid && cache.users.some(u => u.id === savedUid)) {
      currentUserId = savedUid;
    } else {
      currentUserId = null;
      if (savedUid) persistSession(null);
    }

    saveBackupToLS();
    emitChanged('hydrate');
  }

  function loadCloudConfigFromLS() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(LS_CLOUD_CFG_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw);
      if (cfg && cfg.endpoint && cfg.anonKey) {
        cloudAdapter = new SupabaseRestCloudAdapter(cfg);
      }
    } catch {}
  }

  function configureCloudAdapter(cfg) {
    cfg = cfg || {};
    const endpoint = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
    const anonKey = String(cfg.anonKey || '').trim();
    const table = String(cfg.table || 'kamgouz_archives').trim() || 'kamgouz_archives';
    if (!endpoint || !anonKey) {
      cloudAdapter = new CloudAuthAdapter();
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_CLOUD_CFG_KEY); } catch {}
      emitChanged('cloud');
      return cloudAdapter.getStatus();
    }
    cloudAdapter = new SupabaseRestCloudAdapter({ endpoint, anonKey, table });
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_CLOUD_CFG_KEY, JSON.stringify({ endpoint, anonKey, table }));
      }
    } catch {}
    emitChanged('cloud');
    return cloudAdapter.getStatus();
  }

  function init() {
    if (initPromise) return initPromise;
    hydrateFromLS();
    ensureSeedPosts();
    loadCloudConfigFromLS();
    const savedUid = loadSession();
    if (savedUid && cache.users.some(u => u.id === savedUid)) {
      currentUserId = savedUid;
    }
    if (typeof localStorage !== 'undefined') driverName = 'LocalStorageFallbackDriver';
    initPromise = idbOpen()
      .then(async db => {
        dbInstance = db;
        driverName = 'LocalIndexedDBDriver';
        await hydrateFromIDB(db);
        return getStatus();
      })
      .catch(() => {
        dbInstance = null;
        saveBackupToLS();
        return getStatus();
      });
    return initPromise;
  }

  function getStatus() {
    const user = getCurrentUser();
    return {
      driver: driverName,
      indexedDbActive: Boolean(dbInstance),
      cloud: cloudAdapter.getStatus(),
      signedIn: Boolean(user),
      user,
      counts: {
        favorites: listFavorites().length,
        reports: listReports().length,
        media: listMedia().length,
        posts: cache.posts.length,
        users: cache.users.length
      }
    };
  }

  /* --------------------------------------------------------------------------
   * Üyelik, Kimlik Doğrulama & Şifre Kurtarma
   * ------------------------------------------------------------------------ */
  function getPublicAuthorDisplay(u) {
    if (!u) return '@anonim';
    const uname = u.username ? `@${u.username}` : '@uye';
    if (u.showRealName) {
      const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
      return full ? `${full} (${uname})` : uname;
    }
    return uname;
  }

  function sanitizeUser(u) {
    if (!u) return null;
    return {
      id: u.id,
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      fullName: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      username: u.username,
      maskedPhone: maskPhone(u.phone),
      showRealName: Boolean(u.showRealName),
      publicAuthorLabel: getPublicAuthorDisplay(u),
      institution: u.institution || '',
      bio: u.bio || '',
      securityQuestionId: u.securityQuestionId || 'q1',
      createdAt: u.createdAt || null,
      updatedAt: u.updatedAt || null
    };
  }

  function findUserRaw(id) {
    return cache.users.find(u => u.id === id) || null;
  }

  function getCurrentUser() {
    if (!currentUserId) return null;
    const raw = findUserRaw(currentUserId);
    return raw ? sanitizeUser(raw) : null;
  }

  function findUserByIdentifier(identifier) {
    const raw = String(identifier || '').trim();
    if (!raw) return null;
    const uname = raw.replace(/^@+/, '').toLocaleLowerCase('tr');
    const byName = cache.users.find(u => u.username === uname);
    if (byName) return byName;
    const normPhone = normalizePhone(raw);
    if (normPhone && normPhone.startsWith('+')) {
      return cache.users.find(u => u.phone === normPhone) || null;
    }
    return null;
  }

  function checkAndFormatLock(user) {
    if (!user || !user.lockedUntil) return null;
    const remMs = user.lockedUntil - Date.now();
    if (remMs <= 0) return null;
    const sec = Math.max(1, Math.ceil(remMs / 1000));
    return `Çok fazla hatalı deneme. Güvenlik için hesabınız ${sec} saniye kilitlendi.`;
  }

  function migrateGuestRecordsToUser(newUserId) {
    let moved = 0;
    const newFavs = {};
    Object.values(cache.favorites).forEach(f => {
      if ((f.ownerId || 'guest') === 'guest') {
        const oldKey = f.key;
        const newKey = favKey(f.type, f.id, newUserId);
        const rec = Object.assign({}, f, { key: newKey, ownerId: newUserId });
        newFavs[newKey] = rec;
        idbDelete(dbInstance, 'favorites', oldKey);
        idbPut(dbInstance, 'favorites', rec);
        moved++;
      } else {
        newFavs[f.key] = f;
      }
    });
    cache.favorites = newFavs;

    cache.reports = cache.reports.map(r => {
      if ((r.ownerId || 'guest') === 'guest') {
        const updated = Object.assign({}, r, { ownerId: newUserId });
        idbPut(dbInstance, 'reports', updated);
        moved++;
        return updated;
      }
      return r;
    });

    cache.media = cache.media.map(m => {
      if ((m.ownerId || 'guest') === 'guest') {
        const updated = Object.assign({}, m, { ownerId: newUserId });
        idbPut(dbInstance, 'media', updated);
        moved++;
        return updated;
      }
      return m;
    });
    return moved;
  }

  async function registerUser(input) {
    input = input || {};
    const fn = validateName(input.firstName, 'Ad');
    if (!fn.ok) throw new Error(fn.error);
    const ln = validateName(input.lastName, 'Soyad');
    if (!ln.ok) throw new Error(ln.error);
    const un = validateUsername(input.username);
    if (!un.ok) throw new Error(un.error);
    const ph = validatePhone(input.phone);
    if (!ph.ok) throw new Error(ph.error);

    const pw = String(input.password || '');
    const pw2 = String(input.passwordConfirm !== undefined ? input.passwordConfirm : pw);
    if (pw !== pw2) throw new Error('Girilen şifreler birbiriyle eşleşmiyor.');
    const pwEval = evaluatePasswordStrength(pw, {
      username: un.value,
      firstName: fn.value,
      lastName: ln.value,
      phone: ph.value
    });
    if (!pwEval.valid) throw new Error(pwEval.errors[0]);

    const qId = SECURITY_QUESTIONS.some(q => q.id === input.securityQuestionId) ? input.securityQuestionId : 'q1';
    const ans = foldAnswer(input.securityAnswer || '');
    if (ans.length < 2) throw new Error('Güvenlik sorusu yanıtı en az 2 karakter olmalıdır.');

    const recoveryCode = generateRecoveryCode();
    const [passwordHash, recoveryHash, securityAnswerHash] = await Promise.all([
      hashSecret(pw),
      hashSecret(normalizeRecoveryCode(recoveryCode)),
      hashSecret(ans)
    ]);

    const now = new Date().toISOString();
    const userRec = {
      id: makeId('usr'),
      firstName: fn.value,
      lastName: ln.value,
      username: un.value,
      phone: ph.value,
      showRealName: Boolean(input.showRealName),
      institution: String(input.institution || DEFAULT_PROFILE.institution).trim().slice(0, 100),
      bio: String(input.bio || '').trim().slice(0, 280),
      securityQuestionId: qId,
      passwordHash,
      recoveryHash,
      securityAnswerHash,
      failedAttempts: 0,
      lockedUntil: 0,
      createdAt: now,
      updatedAt: now
    };

    cache.users.push(userRec);
    await idbPut(dbInstance, 'users', userRec);

    if (input.migrateGuestData !== false) {
      migrateGuestRecordsToUser(userRec.id);
    }

    currentUserId = userRec.id;
    persistSession(userRec.id, input.rememberMe !== false);
    saveBackupToLS();
    emitChanged('auth');
    return {
      ok: true,
      user: sanitizeUser(userRec),
      recoveryCode
    };
  }

  async function signInUser(input) {
    input = input || {};
    const identifier = String(input.identifier || '').trim();
    const password = String(input.password || '');
    if (!identifier || !password) {
      throw new Error('Kullanıcı adı/telefon ve şifre alanları zorunludur.');
    }
    const user = findUserByIdentifier(identifier);
    if (!user) {
      throw new Error('Kullanıcı adı, telefon veya şifre hatalı.');
    }
    const lockMsg = checkAndFormatLock(user);
    if (lockMsg) throw new Error(lockMsg);

    const ok = await verifySecret(password, user.passwordHash);
    if (!ok) {
      user.failedAttempts = (user.failedAttempts || 0) + 1;
      if (user.failedAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = Date.now() + LOCK_DURATION_MS;
        user.failedAttempts = 0;
        await idbPut(dbInstance, 'users', user);
        saveBackupToLS();
        throw new Error(`Üst üste ${MAX_FAILED_ATTEMPTS} hatalı giriş yapıldı. Hesap 30 saniye kilitlendi.`);
      }
      await idbPut(dbInstance, 'users', user);
      saveBackupToLS();
      const left = MAX_FAILED_ATTEMPTS - user.failedAttempts;
      throw new Error(`Kullanıcı adı, telefon veya şifre hatalı. (${left} deneme hakkınız kaldı.)`);
    }

    user.failedAttempts = 0;
    user.lockedUntil = 0;
    user.updatedAt = new Date().toISOString();
    await idbPut(dbInstance, 'users', user);

    currentUserId = user.id;
    persistSession(user.id, input.rememberMe !== false);
    saveBackupToLS();
    emitChanged('auth');
    return { ok: true, user: sanitizeUser(user) };
  }

  function signOutUser() {
    currentUserId = null;
    persistSession(null);
    emitChanged('auth');
    return { ok: true };
  }

  async function updateUserProfile(patch) {
    if (!currentUserId) throw new Error('Profili güncellemek için giriş yapmalısınız.');
    const user = findUserRaw(currentUserId);
    if (!user) throw new Error('Kullanıcı bulunamadı.');
    patch = patch || {};

    if (patch.firstName !== undefined) {
      const fn = validateName(patch.firstName, 'Ad');
      if (!fn.ok) throw new Error(fn.error);
      user.firstName = fn.value;
    }
    if (patch.lastName !== undefined) {
      const ln = validateName(patch.lastName, 'Soyad');
      if (!ln.ok) throw new Error(ln.error);
      user.lastName = ln.value;
    }
    if (patch.username !== undefined) {
      const un = validateUsername(patch.username, user.id);
      if (!un.ok) throw new Error(un.error);
      user.username = un.value;
    }
    if (patch.phone !== undefined && String(patch.phone).trim() !== '') {
      const ph = validatePhone(patch.phone, user.id);
      if (!ph.ok) throw new Error(ph.error);
      user.phone = ph.value;
    }
    if (patch.showRealName !== undefined) user.showRealName = Boolean(patch.showRealName);
    if (patch.institution !== undefined) user.institution = String(patch.institution || '').trim().slice(0, 100);
    if (patch.bio !== undefined) user.bio = String(patch.bio || '').trim().slice(0, 280);
    user.updatedAt = new Date().toISOString();

    await idbPut(dbInstance, 'users', user);

    // Kullanıcının mevcut blog yazıları ve yorumlarındaki görünen adını senkronla
    const newDisplay = getPublicAuthorDisplay(user);
    cache.posts.forEach(p => {
      let dirty = false;
      if (p.authorId === user.id) {
        p.authorUsername = user.username;
        p.authorDisplay = p.hideRealName ? `@${user.username}` : newDisplay;
        dirty = true;
      }
      if (Array.isArray(p.comments)) {
        p.comments.forEach(c => {
          if (c.authorId === user.id) {
            c.authorUsername = user.username;
            c.authorDisplay = newDisplay;
            dirty = true;
          }
        });
      }
      if (dirty) idbPut(dbInstance, 'posts', p);
    });

    saveBackupToLS();
    emitChanged('profile');
    return sanitizeUser(user);
  }

  async function changePassword(input) {
    if (!currentUserId) throw new Error('Şifre değiştirmek için giriş yapmalısınız.');
    const user = findUserRaw(currentUserId);
    if (!user) throw new Error('Kullanıcı bulunamadı.');
    input = input || {};
    const ok = await verifySecret(String(input.currentPassword || ''), user.passwordHash);
    if (!ok) throw new Error('Mevcut şifreniz hatalı.');

    const newPw = String(input.newPassword || '');
    const newPw2 = String(input.newPasswordConfirm !== undefined ? input.newPasswordConfirm : newPw);
    if (newPw !== newPw2) throw new Error('Yeni şifreler birbiriyle eşleşmiyor.');
    if (newPw === String(input.currentPassword || '')) {
      throw new Error('Yeni şifreniz mevcut şifrenizden farklı olmalıdır.');
    }
    const pwEval = evaluatePasswordStrength(newPw, {
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone
    });
    if (!pwEval.valid) throw new Error(pwEval.errors[0]);

    user.passwordHash = await hashSecret(newPw);
    user.updatedAt = new Date().toISOString();
    await idbPut(dbInstance, 'users', user);
    saveBackupToLS();
    return { ok: true };
  }

  async function regenerateRecoveryCode(currentPassword) {
    if (!currentUserId) throw new Error('Giriş yapmalısınız.');
    const user = findUserRaw(currentUserId);
    if (!user) throw new Error('Kullanıcı bulunamadı.');
    const ok = await verifySecret(String(currentPassword || ''), user.passwordHash);
    if (!ok) throw new Error('Mevcut şifre doğrulanamadı.');
    const recoveryCode = generateRecoveryCode();
    user.recoveryHash = await hashSecret(normalizeRecoveryCode(recoveryCode));
    user.updatedAt = new Date().toISOString();
    await idbPut(dbInstance, 'users', user);
    saveBackupToLS();
    return { ok: true, recoveryCode };
  }

  function getRecoveryChallenge(usernameInput) {
    const uname = String(usernameInput || '').trim().replace(/^@+/, '').toLocaleLowerCase('tr');
    const user = cache.users.find(u => u.username === uname);
    if (!user) return { ok: false, error: 'Bu kullanıcı adına ait kayıtlı bir hesap bulunamadı.' };
    const q = SECURITY_QUESTIONS.find(x => x.id === user.securityQuestionId) || SECURITY_QUESTIONS[0];
    return {
      ok: true,
      username: user.username,
      questionId: q.id,
      questionText: q.text,
      maskedPhone: maskPhone(user.phone)
    };
  }

  async function resetPasswordWithRecovery(input) {
    input = input || {};
    const uname = String(input.username || '').trim().replace(/^@+/, '').toLocaleLowerCase('tr');
    const user = cache.users.find(u => u.username === uname);
    if (!user) throw new Error('Bu kullanıcı adına ait kayıtlı hesap bulunamadı.');
    const lockMsg = checkAndFormatLock(user);
    if (lockMsg) throw new Error(lockMsg);

    const method = input.method === 'phone_question' ? 'phone_question' : 'code';
    let verified = false;

    if (method === 'code') {
      const code = normalizeRecoveryCode(input.recoveryCode || '');
      if (code.length < 8) throw new Error('Geçerli bir kurtarma kodu girin (ör. KMGZ-XXXX-XXXX).');
      verified = await verifySecret(code, user.recoveryHash);
    } else {
      const phNorm = normalizePhone(input.phone || '');
      const ans = foldAnswer(input.securityAnswer || '');
      if (!phNorm || !ans) throw new Error('Kayıtlı telefon numarası ve güvenlik sorusu yanıtı zorunludur.');
      const phoneMatch = timingSafeEqual(phNorm, user.phone);
      const ansMatch = await verifySecret(ans, user.securityAnswerHash);
      verified = phoneMatch && ansMatch;
    }

    if (!verified) {
      user.failedAttempts = (user.failedAttempts || 0) + 1;
      if (user.failedAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = Date.now() + LOCK_DURATION_MS;
        user.failedAttempts = 0;
        await idbPut(dbInstance, 'users', user);
        saveBackupToLS();
        throw new Error(`Üst üste ${MAX_FAILED_ATTEMPTS} hatalı kurtarma denemesi. Hesap 30 saniye kilitlendi.`);
      }
      await idbPut(dbInstance, 'users', user);
      saveBackupToLS();
      throw new Error(method === 'code'
        ? 'Kurtarma kodu hatalı.'
        : 'Telefon numarası veya güvenlik sorusu yanıtı eşleşmedi.');
    }

    const newPw = String(input.newPassword || '');
    const newPw2 = String(input.newPasswordConfirm !== undefined ? input.newPasswordConfirm : newPw);
    if (newPw !== newPw2) throw new Error('Yeni şifreler birbiriyle eşleşmiyor.');
    const pwEval = evaluatePasswordStrength(newPw, {
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone
    });
    if (!pwEval.valid) throw new Error(pwEval.errors[0]);

    const newRecoveryCode = generateRecoveryCode();
    user.passwordHash = await hashSecret(newPw);
    user.recoveryHash = await hashSecret(normalizeRecoveryCode(newRecoveryCode));
    user.failedAttempts = 0;
    user.lockedUntil = 0;
    user.updatedAt = new Date().toISOString();
    await idbPut(dbInstance, 'users', user);
    saveBackupToLS();
    return { ok: true, username: user.username, recoveryCode: newRecoveryCode };
  }

  /* --------------------------------------------------------------------------
   * Geriye Dönük Uyumlu Profil, Favori, Rapor ve Medya İşlemleri
   * ------------------------------------------------------------------------ */
  function getProfile() {
    const u = getCurrentUser();
    if (u) {
      return {
        id: u.id,
        name: u.fullName || u.username,
        firstName: u.firstName,
        lastName: u.lastName,
        username: u.username,
        maskedPhone: u.maskedPhone,
        showRealName: u.showRealName,
        publicAuthorLabel: u.publicAuthorLabel,
        institution: u.institution || DEFAULT_PROFILE.institution,
        bio: u.bio || '',
        updatedAt: u.updatedAt
      };
    }
    return Object.assign({}, cache.profile);
  }

  function saveProfile(prof) {
    prof = prof || {};
    if (currentUserId) {
      const user = findUserRaw(currentUserId);
      if (user) {
        if (prof.institution !== undefined) user.institution = String(prof.institution || '').trim().slice(0, 100);
        if (prof.bio !== undefined) user.bio = String(prof.bio || '').trim().slice(0, 280);
        user.updatedAt = new Date().toISOString();
        idbPut(dbInstance, 'users', user);
        saveBackupToLS();
        emitChanged('profile');
        return getProfile();
      }
    }
    cache.profile = {
      id: 'default',
      name: String(prof.name || DEFAULT_PROFILE.name).trim() || DEFAULT_PROFILE.name,
      institution: String(prof.institution || DEFAULT_PROFILE.institution).trim() || DEFAULT_PROFILE.institution,
      updatedAt: new Date().toISOString()
    };
    saveBackupToLS();
    idbPut(dbInstance, 'profile', Object.assign({ id: 'default' }, cache.profile));
    emitChanged('profile');
    return getProfile();
  }

  function isFavorite(type, itemId) {
    return Boolean(cache.favorites[favKey(type, itemId)]);
  }

  function toggleFavorite(type, itemId, meta) {
    const ownerId = activeOwnerId();
    const key = favKey(type, itemId, ownerId);
    if (cache.favorites[key]) {
      delete cache.favorites[key];
      saveBackupToLS();
      idbDelete(dbInstance, 'favorites', key);
      emitChanged('favorites');
      return false;
    }
    const rec = {
      key,
      ownerId,
      type,
      id: itemId,
      title: (meta && meta.title) || String(itemId),
      subtitle: (meta && meta.subtitle) || '',
      addedAt: new Date().toISOString()
    };
    cache.favorites[key] = rec;
    saveBackupToLS();
    idbPut(dbInstance, 'favorites', rec);
    emitChanged('favorites');
    return true;
  }

  function listFavorites(type) {
    const ownerId = activeOwnerId();
    const filtered = Object.values(cache.favorites).filter(f =>
      (f.ownerId || 'guest') === ownerId && (!type || f.type === type)
    );
    return filtered.sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  }

  function saveReport(entry) {
    entry = entry || {};
    const ownerId = entry.ownerId || activeOwnerId();
    const id = entry.id || makeId('rpt');
    const rec = {
      id,
      ownerId,
      title: String(entry.title || 'Adsız Rapor'),
      datasetName: String(entry.datasetName || 'Veri Seti'),
      savedAt: entry.savedAt || new Date().toISOString(),
      problemCount: Number(entry.problemCount || 0),
      figureCount: Number(entry.figureCount || 0),
      tableCount: Number(entry.tableCount || 0),
      payload: entry.payload || null
    };
    const idx = cache.reports.findIndex(r => r.id === id);
    if (idx >= 0) cache.reports[idx] = rec;
    else cache.reports.unshift(rec);
    saveBackupToLS();
    idbPut(dbInstance, 'reports', rec);
    emitChanged('reports');
    return rec;
  }

  function listReports() {
    const ownerId = activeOwnerId();
    return cache.reports.filter(r => (r.ownerId || 'guest') === ownerId);
  }

  function getReport(id) {
    const ownerId = activeOwnerId();
    return cache.reports.find(r => r.id === id && (r.ownerId || 'guest') === ownerId) || null;
  }

  function deleteReport(id) {
    const ownerId = activeOwnerId();
    cache.reports = cache.reports.filter(r => !(r.id === id && (r.ownerId || 'guest') === ownerId));
    saveBackupToLS();
    idbDelete(dbInstance, 'reports', id);
    emitChanged('reports');
    return true;
  }

  function saveMedia(entry) {
    entry = entry || {};
    if (!entry.dataUrl) throw new Error('Görsel verisi boş.');
    const ownerId = entry.ownerId || activeOwnerId();
    const id = entry.id || makeId('med');
    const rec = {
      id,
      ownerId,
      title: String(entry.title || 'Görsel Çıktısı').trim(),
      code: String(entry.code || '').trim(),
      format: String(entry.format || '4:3').trim(),
      dataUrl: entry.dataUrl,
      addedAt: entry.addedAt || new Date().toISOString()
    };
    cache.media.unshift(rec);
    idbPut(dbInstance, 'media', rec);
    emitChanged('media');
    return rec;
  }

  function listMedia() {
    const ownerId = activeOwnerId();
    return cache.media.filter(m => (m.ownerId || 'guest') === ownerId);
  }

  function deleteMedia(id) {
    const ownerId = activeOwnerId();
    cache.media = cache.media.filter(m => !(m.id === id && (m.ownerId || 'guest') === ownerId));
    idbDelete(dbInstance, 'media', id);
    emitChanged('media');
    return true;
  }

  /* --------------------------------------------------------------------------
   * Topluluk / Blog Paylaşımları (posts)
   * ------------------------------------------------------------------------ */
  function listPosts(opts) {
    opts = opts || {};
    let list = cache.posts.slice();
    if (opts.postType && opts.postType !== 'ALL') {
      if (opts.postType === 'mine') {
        const uid = currentUserId;
        list = uid ? list.filter(p => p.authorId === uid) : [];
      } else if (opts.postType === 'fav') {
        list = list.filter(p => isFavorite('post', p.id));
      } else {
        list = list.filter(p => p.postType === opts.postType);
      }
    }
    if (opts.category && opts.category !== 'ALL') {
      list = list.filter(p => p.category === opts.category);
    }
    if (opts.query) {
      const fq = foldTR(opts.query);
      if (fq) {
        list = list.filter(p => {
          const hay = foldTR([
            p.title, p.studyTopic, p.datasetInfo, p.summary,
            p.authorDisplay, p.authorUsername, p.category,
            (p.tags || []).join(' '), p.rCode, p.pyCode
          ].join(' '));
          return hay.includes(fq);
        });
      }
    }
    if (opts.sort === 'popular') {
      list.sort((a, b) => ((b.likedBy || []).length - (a.likedBy || []).length) || String(b.createdAt).localeCompare(String(a.createdAt)));
    } else {
      list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    }
    return list;
  }

  function getPost(id) {
    return cache.posts.find(p => p.id === id) || null;
  }

  function normalizeTags(tagsInput) {
    const arr = Array.isArray(tagsInput) ? tagsInput : String(tagsInput || '').split(',');
    return Array.from(new Set(
      arr.map(t => String(t || '').trim().replace(/^#+/, '').toLocaleLowerCase('tr').slice(0, 28)).filter(Boolean)
    )).slice(0, 8);
  }

  function createPost(data) {
    if (!currentUserId) throw new Error('Paylaşım yapmak için lütfen giriş yapın veya üye olun.');
    const user = findUserRaw(currentUserId);
    if (!user) throw new Error('Aktif kullanıcı bulunamadı.');
    data = data || {};
    const title = String(data.title || '').trim();
    const studyTopic = String(data.studyTopic || '').trim();
    const summary = String(data.summary || '').trim();
    if (title.length < 5) throw new Error('Paylaşım başlığı en az 5 karakter olmalıdır.');
    if (studyTopic.length < 10) throw new Error('Rapor / çalışma konusunu kısaca açıklayın (en az 10 karakter).');
    if (summary.length < 15) throw new Error('Yöntem ve bulgu özetini girin (en az 15 karakter).');

    const hideRealName = data.hideRealNameOverride !== undefined ? Boolean(data.hideRealNameOverride) : !user.showRealName;
    const authorDisplay = hideRealName ? `@${user.username}` : `${user.firstName} ${user.lastName} (@${user.username})`;
    const now = new Date().toISOString();

    const post = {
      id: makeId('post'),
      postType: ['report', 'chart', 'case'].includes(data.postType) ? data.postType : 'report',
      category: String(data.category || BLOG_CATEGORIES[0]),
      title: title.slice(0, 140),
      studyTopic: studyTopic.slice(0, 600),
      datasetInfo: String(data.datasetInfo || '').trim().slice(0, 220),
      summary: summary.slice(0, 4000),
      tags: normalizeTags(data.tags),
      chartSvg: sanitizeSvg(data.chartSvg || ''),
      chartImageDataUrl: String(data.chartImageDataUrl || '').startsWith('data:image/') ? String(data.chartImageDataUrl) : '',
      rCode: String(data.rCode || '').slice(0, 16000),
      pyCode: String(data.pyCode || '').slice(0, 16000),
      authorId: user.id,
      authorUsername: user.username,
      authorDisplay,
      hideRealName,
      isSeed: false,
      createdAt: now,
      updatedAt: now,
      likedBy: [],
      comments: []
    };
    cache.posts.unshift(post);
    saveBackupToLS();
    idbPut(dbInstance, 'posts', post);
    emitChanged('posts');
    return post;
  }

  function updatePost(postId, patch) {
    if (!currentUserId) throw new Error('Düzenlemek için giriş yapmalısınız.');
    const post = getPost(postId);
    if (!post) throw new Error('Paylaşım bulunamadı.');
    if (post.authorId !== currentUserId) throw new Error('Yalnızca kendi paylaşımlarınızı düzenleyebilirsiniz.');
    const user = findUserRaw(currentUserId);
    patch = patch || {};
    if (patch.title !== undefined) {
      const t = String(patch.title).trim();
      if (t.length < 5) throw new Error('Başlık en az 5 karakter olmalıdır.');
      post.title = t.slice(0, 140);
    }
    if (patch.studyTopic !== undefined) {
      const st = String(patch.studyTopic).trim();
      if (st.length < 10) throw new Error('Çalışma konusu en az 10 karakter olmalıdır.');
      post.studyTopic = st.slice(0, 600);
    }
    if (patch.summary !== undefined) {
      const sm = String(patch.summary).trim();
      if (sm.length < 15) throw new Error('Yöntem ve bulgu özeti en az 15 karakter olmalıdır.');
      post.summary = sm.slice(0, 4000);
    }
    if (patch.datasetInfo !== undefined) post.datasetInfo = String(patch.datasetInfo).trim().slice(0, 220);
    if (patch.postType && ['report', 'chart', 'case'].includes(patch.postType)) post.postType = patch.postType;
    if (patch.category) post.category = String(patch.category);
    if (patch.tags !== undefined) post.tags = normalizeTags(patch.tags);
    if (patch.chartSvg !== undefined) post.chartSvg = sanitizeSvg(patch.chartSvg);
    if (patch.chartImageDataUrl !== undefined) {
      post.chartImageDataUrl = String(patch.chartImageDataUrl || '').startsWith('data:image/') ? String(patch.chartImageDataUrl) : '';
    }
    if (patch.rCode !== undefined) post.rCode = String(patch.rCode).slice(0, 16000);
    if (patch.pyCode !== undefined) post.pyCode = String(patch.pyCode).slice(0, 16000);
    if (patch.hideRealNameOverride !== undefined && user) {
      post.hideRealName = Boolean(patch.hideRealNameOverride);
      post.authorDisplay = post.hideRealName ? `@${user.username}` : `${user.firstName} ${user.lastName} (@${user.username})`;
    }
    post.updatedAt = new Date().toISOString();
    saveBackupToLS();
    idbPut(dbInstance, 'posts', post);
    emitChanged('posts');
    return post;
  }

  function deletePost(postId) {
    if (!currentUserId) throw new Error('Silmek için giriş yapmalısınız.');
    const post = getPost(postId);
    if (!post) throw new Error('Paylaşım bulunamadı.');
    if (post.authorId !== currentUserId) throw new Error('Yalnızca kendi paylaşımlarınızı silebilirsiniz.');
    cache.posts = cache.posts.filter(p => p.id !== postId);
    saveBackupToLS();
    idbDelete(dbInstance, 'posts', postId);
    emitChanged('posts');
    return true;
  }

  function toggleLikePost(postId) {
    if (!currentUserId) throw new Error('Beğenmek için giriş yapmalısınız.');
    const post = getPost(postId);
    if (!post) throw new Error('Paylaşım bulunamadı.');
    if (!Array.isArray(post.likedBy)) post.likedBy = [];
    const idx = post.likedBy.indexOf(currentUserId);
    let liked = false;
    if (idx >= 0) {
      post.likedBy.splice(idx, 1);
    } else {
      post.likedBy.push(currentUserId);
      liked = true;
    }
    saveBackupToLS();
    idbPut(dbInstance, 'posts', post);
    emitChanged('posts');
    return { liked, count: post.likedBy.length };
  }

  function addPostComment(postId, text) {
    if (!currentUserId) throw new Error('Yorum yazmak için giriş yapmalısınız.');
    const user = findUserRaw(currentUserId);
    const post = getPost(postId);
    if (!post || !user) throw new Error('Paylaşım bulunamadı.');
    const clean = String(text || '').trim();
    if (!clean) throw new Error('Yorum metni boş olamaz.');
    if (clean.length > 600) throw new Error('Yorum en fazla 600 karakter olabilir.');
    const comment = {
      id: makeId('cmt'),
      authorId: user.id,
      authorUsername: user.username,
      authorDisplay: getPublicAuthorDisplay(user),
      text: clean,
      createdAt: new Date().toISOString()
    };
    if (!Array.isArray(post.comments)) post.comments = [];
    post.comments.push(comment);
    saveBackupToLS();
    idbPut(dbInstance, 'posts', post);
    emitChanged('posts');
    return comment;
  }

  function deletePostComment(postId, commentId) {
    if (!currentUserId) throw new Error('İşlem için giriş yapmalısınız.');
    const post = getPost(postId);
    if (!post || !Array.isArray(post.comments)) return false;
    const c = post.comments.find(x => x.id === commentId);
    if (!c) return false;
    if (c.authorId !== currentUserId && post.authorId !== currentUserId) {
      throw new Error('Bu yorumu silme yetkiniz yok.');
    }
    post.comments = post.comments.filter(x => x.id !== commentId);
    saveBackupToLS();
    idbPut(dbInstance, 'posts', post);
    emitChanged('posts');
    return true;
  }

  function exportPostJSON(postId) {
    const post = getPost(postId);
    if (!post) throw new Error('Dışa aktarılacak paylaşım bulunamadı.');
    const safePost = {
      id: post.id,
      postType: post.postType,
      category: post.category,
      title: post.title,
      studyTopic: post.studyTopic,
      datasetInfo: post.datasetInfo,
      summary: post.summary,
      tags: post.tags,
      chartSvg: sanitizeSvg(post.chartSvg),
      chartImageDataUrl: post.chartImageDataUrl || '',
      rCode: post.rCode || '',
      pyCode: post.pyCode || '',
      authorUsername: post.authorUsername,
      authorDisplay: post.authorDisplay,
      hideRealName: Boolean(post.hideRealName),
      createdAt: post.createdAt
    };
    return JSON.stringify({ format: 'kamgouz.post', version: '7.1', posts: [safePost] }, null, 2);
  }

  function importPostJSON(rawJson) {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || typeof parsed !== 'object') throw new Error('Geçersiz JSON paylaşım dosyası.');
    const arr = Array.isArray(parsed.posts) ? parsed.posts : (parsed.title ? [parsed] : []);
    if (!arr.length) throw new Error('İçe aktarılacak paylaşım bulunamadı (.kamgouz-post.json).');
    let added = 0;
    arr.forEach(p => {
      if (!p || !p.title) return;
      const id = (p.id && !cache.posts.some(x => x.id === p.id)) ? p.id : makeId('post');
      const rec = {
        id,
        postType: ['report', 'chart', 'case'].includes(p.postType) ? p.postType : 'report',
        category: String(p.category || BLOG_CATEGORIES[0]),
        title: String(p.title).slice(0, 140),
        studyTopic: String(p.studyTopic || '').slice(0, 600),
        datasetInfo: String(p.datasetInfo || '').slice(0, 220),
        summary: String(p.summary || '').slice(0, 4000),
        tags: normalizeTags(p.tags),
        chartSvg: sanitizeSvg(p.chartSvg || ''),
        chartImageDataUrl: String(p.chartImageDataUrl || '').startsWith('data:image/') ? String(p.chartImageDataUrl) : '',
        rCode: String(p.rCode || '').slice(0, 16000),
        pyCode: String(p.pyCode || '').slice(0, 16000),
        authorId: `ext_${p.authorUsername || 'misafir'}`,
        authorUsername: String(p.authorUsername || 'topluluk_uyesi'),
        authorDisplay: String(p.authorDisplay || `@${p.authorUsername || 'topluluk_uyesi'}`),
        hideRealName: Boolean(p.hideRealName),
        isSeed: false,
        createdAt: p.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        likedBy: [],
        comments: []
      };
      cache.posts.unshift(rec);
      idbPut(dbInstance, 'posts', rec);
      added++;
    });
    saveBackupToLS();
    emitChanged('posts');
    return { ok: true, added };
  }

  /* --------------------------------------------------------------------------
   * .kamgouz.json Arşiv Dışa / İçe Aktarma (Kullanıcı Kapsamı)
   * ------------------------------------------------------------------------ */
  function exportArchiveObject() {
    return {
      format: 'kamgouz.archive',
      version: '7.1',
      exportedAt: new Date().toISOString(),
      profile: getProfile(),
      favorites: listFavorites(),
      reports: listReports(),
      media: listMedia(),
      myPosts: currentUserId ? cache.posts.filter(p => p.authorId === currentUserId) : []
    };
  }

  function exportArchiveJSON() {
    return JSON.stringify(exportArchiveObject(), null, 2);
  }

  async function importArchiveJSON(rawJson, opts) {
    opts = opts || {};
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || typeof parsed !== 'object' || parsed.format !== 'kamgouz.archive') {
      throw new Error('Geçersiz arşiv dosyası (.kamgouz.json formatı bekleniyor).');
    }
    const ownerId = activeOwnerId();
    const replace = Boolean(opts.replace);
    if (replace) {
      cache.favorites = {};
      cache.reports = [];
      cache.media = [];
      if (dbInstance) {
        await Promise.all(['favorites', 'reports', 'media'].map(s => idbClear(dbInstance, s)));
      }
    }
    if (parsed.profile) saveProfile(parsed.profile);

    let favAdded = 0;
    if (Array.isArray(parsed.favorites)) {
      parsed.favorites.forEach(f => {
        if (!f || !f.type || !f.id) return;
        const key = favKey(f.type, f.id, ownerId);
        const rec = {
          key,
          ownerId,
          type: f.type,
          id: f.id,
          title: f.title || String(f.id),
          subtitle: f.subtitle || '',
          addedAt: f.addedAt || new Date().toISOString()
        };
        cache.favorites[key] = rec;
        idbPut(dbInstance, 'favorites', rec);
        favAdded++;
      });
    }
    let repAdded = 0;
    if (Array.isArray(parsed.reports)) {
      parsed.reports.forEach(r => {
        if (!r || !r.id) return;
        saveReport(Object.assign({}, r, { ownerId }));
        repAdded++;
      });
    }
    let medAdded = 0;
    if (Array.isArray(parsed.media)) {
      parsed.media.forEach(m => {
        if (!m || !m.dataUrl) return;
        const id = m.id || makeId('med');
        if (!cache.media.some(x => x.id === id)) {
          const rec = Object.assign({}, m, { id, ownerId });
          cache.media.unshift(rec);
          idbPut(dbInstance, 'media', rec);
          medAdded++;
        }
      });
    }
    if (Array.isArray(parsed.myPosts) && parsed.myPosts.length) {
      importPostJSON({ format: 'kamgouz.post', posts: parsed.myPosts });
    }
    saveBackupToLS();
    emitChanged('import');
    return { ok: true, favorites: favAdded, reports: repAdded, media: medAdded };
  }

  function registerCloudAdapter(adapter) {
    if (!adapter || typeof adapter.getStatus !== 'function') {
      throw new Error('Geçersiz CloudAuthAdapter nesnesi.');
    }
    cloudAdapter = adapter;
    emitChanged('cloud');
    return cloudAdapter;
  }

  function getCloudAdapter() { return cloudAdapter; }
  function getCloudStatus() { return cloudAdapter.getStatus(); }

  function _resetForTest() {
    cache = createDefaultCache();
    currentUserId = null;
    ensureSeedPosts();
    emitChanged('reset');
  }

  return {
    DB_NAME,
    DB_VERSION,
    LS_BACKUP_KEY,
    SECURITY_QUESTIONS,
    BLOG_CATEGORIES,
    CloudAuthAdapter,
    SupabaseRestCloudAdapter,
    init,
    getStatus,
    // Doğrulama & Güvenlik Yardımcıları
    foldTR,
    sanitizeSvg,
    suggestUsernameFromName,
    validateName,
    validateUsername,
    normalizePhone,
    validatePhone,
    maskPhone,
    evaluatePasswordStrength,
    // Üyelik & Kurtarma
    registerUser,
    signInUser,
    signOutUser,
    getCurrentUser,
    getPublicAuthorDisplay,
    updateUserProfile,
    changePassword,
    regenerateRecoveryCode,
    getRecoveryChallenge,
    resetPasswordWithRecovery,
    // Profil, Favori, Rapor, Medya
    getProfile,
    saveProfile,
    isFavorite,
    toggleFavorite,
    listFavorites,
    saveReport,
    listReports,
    getReport,
    deleteReport,
    saveMedia,
    listMedia,
    deleteMedia,
    // Topluluk / Blog
    listPosts,
    getPost,
    createPost,
    updatePost,
    deletePost,
    toggleLikePost,
    addPostComment,
    deletePostComment,
    exportPostJSON,
    importPostJSON,
    // Arşiv & Bulut
    exportArchiveObject,
    exportArchiveJSON,
    importArchiveJSON,
    configureCloudAdapter,
    registerCloudAdapter,
    getCloudAdapter,
    getCloudStatus,
    _resetForTest
  };
});
