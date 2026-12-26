/* ============================================================================
 * Kamgouz — Smooth Özel Seçim Penceresi (Custom Dropdown Select)
 * ----------------------------------------------------------------------------
 * Tarayıcının keskin köşeli native <select> menüleri yerine düz ve düzenli,
 * arama ve klavye destekli portal açılır menü oluşturur. Tüm native value/change olaylarıyla tam uyumludur.
 * ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.IAYB = root.IAYB || {};
  root.IAYB.customSelect = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ENHANCED = new Map(); // nativeSelect -> instance
  let openInstance = null;
  let initialized = false;
  let valueHooked = false;
  let observer = null;

  const CHEVRON_SVG = `<svg class="cs-chevron" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.75L10 12.25L14.5 7.75"/></svg>`;
  const CHECK_SVG = `<svg class="cs-check" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5L8.2 14.2L15.8 6.2"/></svg>`;
  const SEARCH_SVG = `<svg class="cs-search-icon" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5L17 17"/></svg>`;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normTR(s) {
    return String(s || '').toLocaleLowerCase('tr-TR');
  }

  function getNativeValueDescriptor() {
    return Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  }

  function hookValueSetter() {
    if (valueHooked || typeof HTMLSelectElement === 'undefined') return;
    const desc = getNativeValueDescriptor();
    if (!desc || !desc.set || !desc.get) return;
    Object.defineProperty(HTMLSelectElement.prototype, 'value', {
      configurable: true,
      enumerable: desc.enumerable,
      get() {
        return desc.get.call(this);
      },
      set(val) {
        desc.set.call(this, val);
        const inst = ENHANCED.get(this);
        if (inst) inst.updateLabel();
      }
    });
    valueHooked = true;
  }

  function getSelectedLabel(select) {
    const opt = select.options[select.selectedIndex];
    return opt ? opt.textContent : 'Seçiniz…';
  }

  function closeAll() {
    if (openInstance) {
      openInstance.close();
    }
  }

  function enhance(select) {
    if (!select || select.tagName !== 'SELECT') return null;
    if (select.multiple || select.size > 1) return null;
    if (select.dataset.csNative === 'true') return null;
    if (ENHANCED.has(select)) {
      const existing = ENHANCED.get(select);
      existing.updateLabel();
      return existing;
    }

    const isCompact = select.classList.contains('ptype-select') || select.classList.contains('cs-compact-src');
    const wrap = document.createElement('div');
    wrap.className = 'cs-wrap' + (isCompact ? ' cs-compact' : '');
    if (select.style.width) {
      wrap.style.width = select.style.width;
      wrap.style.flexShrink = '0';
    }

    // Native select DOM'da kalır (erişilebilirlik + event uyumluluğu)
    select.classList.add('cs-hidden-native');
    select.setAttribute('tabindex', '-1');
    select.setAttribute('aria-hidden', 'true');
    if (select.parentNode) {
      select.parentNode.insertBefore(wrap, select);
    }
    wrap.appendChild(select);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cs-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.id) trigger.setAttribute('data-for', select.id);

    const labelSpan = document.createElement('span');
    labelSpan.className = 'cs-label';
    trigger.appendChild(labelSpan);
    trigger.insertAdjacentHTML('beforeend', CHEVRON_SVG);
    wrap.appendChild(trigger);

    let menu = null;
    let searchInput = null;
    let listEl = null;
    let activeIdx = -1;
    let visibleOptions = [];
    let isOpen = false;

    function updateLabel() {
      const txt = getSelectedLabel(select);
      labelSpan.textContent = txt;
      trigger.title = txt;
      trigger.disabled = select.disabled;
    }

    function positionMenu() {
      if (!menu) return;
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (vw <= 640) {
        menu.classList.add('cs-mobile-sheet');
        menu.classList.remove('cs-open-up');
        menu.style.left = '10px';
        menu.style.width = `${Math.max(240, vw - 20)}px`;
        menu.style.top = 'auto';
        menu.style.bottom = '14px';
        if (listEl) listEl.style.maxHeight = `${Math.min(320, Math.round(vh * 0.48))}px`;
        return;
      }

      menu.classList.remove('cs-mobile-sheet');
      const minW = Math.max(rect.width, isCompact ? 195 : 220);
      const maxW = Math.min(Math.max(minW, 380), vw - 20);
      const width = Math.min(Math.max(rect.width, isCompact ? 200 : rect.width), maxW);

      let left = rect.left;
      if (left + width > vw - 10) left = Math.max(10, vw - width - 10);
      if (left < 10) left = 10;

      const spaceBelow = vh - rect.bottom - 14;
      const spaceAbove = rect.top - 14;
      const desiredMax = Math.min(340, Math.max(180, spaceBelow));
      const openUp = spaceBelow < 210 && spaceAbove > spaceBelow;

      menu.style.width = `${width}px`;
      menu.style.left = `${left}px`;
      menu.classList.toggle('cs-open-up', openUp);

      if (openUp) {
        menu.style.top = 'auto';
        menu.style.bottom = `${vh - rect.top + 6}px`;
        if (listEl) listEl.style.maxHeight = `${Math.min(280, Math.max(120, spaceAbove - 58))}px`;
      } else {
        menu.style.bottom = 'auto';
        menu.style.top = `${rect.bottom + 6}px`;
        if (listEl) listEl.style.maxHeight = `${Math.min(280, Math.max(120, desiredMax - 58))}px`;
      }
    }

    function setActiveOption(idx) {
      if (!visibleOptions.length) {
        activeIdx = -1;
        return;
      }
      activeIdx = Math.max(0, Math.min(visibleOptions.length - 1, idx));
      visibleOptions.forEach((btn, i) => {
        btn.classList.toggle('cs-active', i === activeIdx);
      });
      const el = visibleOptions[activeIdx];
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' });
      }
    }

    function selectValue(val) {
      const changed = select.value !== val;
      select.value = val;
      updateLabel();
      close();
      trigger.focus({ preventScroll: true });
      if (changed) {
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function renderOptions(query) {
      if (!listEl) return;
      const q = normTR((query || '').trim());
      listEl.innerHTML = '';
      visibleOptions = [];
      let renderedCount = 0;

      const children = Array.from(select.children);
      const appendOpt = (optEl) => {
        const text = optEl.textContent || '';
        if (q && !normTR(text).includes(q)) return false;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cs-option';
        btn.setAttribute('role', 'option');
        const isSel = optEl.index === select.selectedIndex;
        btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
        if (isSel) btn.classList.add('cs-selected');
        if (optEl.disabled) {
          btn.disabled = true;
          btn.classList.add('cs-disabled');
        }
        btn.innerHTML = `<span class="cs-option-text">${esc(text)}</span>${isSel ? CHECK_SVG : ''}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!optEl.disabled) selectValue(optEl.value);
        });
        btn.addEventListener('mouseenter', () => {
          const idx = visibleOptions.indexOf(btn);
          if (idx >= 0) {
            visibleOptions.forEach((b, i) => b.classList.toggle('cs-active', i === idx));
            activeIdx = idx;
          }
        });
        listEl.appendChild(btn);
        visibleOptions.push(btn);
        renderedCount++;
        return true;
      };

      children.forEach(node => {
        if (node.tagName === 'OPTGROUP') {
          const groupOpts = Array.from(node.children).filter(c => c.tagName === 'OPTION');
          const matches = q ? groupOpts.filter(o => normTR(o.textContent).includes(q)) : groupOpts;
          if (!matches.length) return;
          const lbl = document.createElement('div');
          lbl.className = 'cs-group-label';
          lbl.textContent = node.label;
          listEl.appendChild(lbl);
          matches.forEach(appendOpt);
        } else if (node.tagName === 'OPTION') {
          appendOpt(node);
        }
      });

      if (!renderedCount) {
        const empty = document.createElement('div');
        empty.className = 'cs-empty';
        empty.textContent = 'Eşleşen seçenek bulunamadı.';
        listEl.appendChild(empty);
        activeIdx = -1;
      } else {
        const selIdx = visibleOptions.findIndex(b => b.classList.contains('cs-selected'));
        setActiveOption(selIdx >= 0 ? selIdx : 0);
      }
    }

    function open() {
      if (select.disabled || isOpen) return;
      closeAll();
      isOpen = true;
      openInstance = inst;
      wrap.classList.add('cs-open');
      trigger.setAttribute('aria-expanded', 'true');

      menu = document.createElement('div');
      menu.className = 'cs-menu' + (isCompact ? ' cs-menu-compact' : '');
      menu.setAttribute('role', 'listbox');

      const totalOpts = select.options.length;
      if (totalOpts >= 8) {
        const sw = document.createElement('div');
        sw.className = 'cs-search-wrap';
        sw.innerHTML = SEARCH_SVG;
        searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'cs-search';
        searchInput.placeholder = 'Hızlı ara…';
        searchInput.setAttribute('aria-label', 'Seçeneklerde ara');
        searchInput.addEventListener('input', () => {
          renderOptions(searchInput.value);
          positionMenu();
        });
        searchInput.addEventListener('keydown', onMenuKeydown);
        sw.appendChild(searchInput);
        menu.appendChild(sw);
      } else {
        searchInput = null;
      }

      listEl = document.createElement('div');
      listEl.className = 'cs-list';
      menu.appendChild(listEl);

      renderOptions('');
      document.body.appendChild(menu);
      positionMenu();

      requestAnimationFrame(() => {
        if (menu) menu.classList.add('open');
        if (searchInput) searchInput.focus({ preventScroll: true });
      });
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      if (openInstance === inst) openInstance = null;
      wrap.classList.remove('cs-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (menu) {
        const dying = menu;
        menu = null;
        searchInput = null;
        listEl = null;
        dying.classList.remove('open');
        setTimeout(() => dying.remove(), 170);
      }
    }

    function onMenuKeydown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        trigger.focus({ preventScroll: true });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveOption(activeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveOption(activeIdx - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIdx >= 0 && visibleOptions[activeIdx]) {
          visibleOptions[activeIdx].click();
        }
      }
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isOpen) close();
      else open();
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!isOpen) open();
        else onMenuKeydown(e);
      } else if (e.key === 'Escape') {
        close();
      }
    });

    // native select change olduğunda etiketi tazele
    select.addEventListener('change', updateLabel);

    const inst = {
      select,
      wrap,
      trigger,
      open,
      close,
      updateLabel,
      isConnected: () => document.body.contains(select)
    };
    ENHANCED.set(select, inst);
    updateLabel();
    return inst;
  }

  function syncAll() {
    if (typeof document === 'undefined') return;
    // Bağlantısı kopan eski dinamik select'leri temizle
    for (const [sel, inst] of ENHANCED.entries()) {
      if (!document.body.contains(sel)) {
        if (openInstance === inst) closeAll();
        ENHANCED.delete(sel);
      } else {
        inst.updateLabel();
      }
    }
    document.querySelectorAll('select').forEach(enhance);
  }

  function init() {
    if (typeof document === 'undefined') return;
    hookValueSetter();
    syncAll();
    if (initialized) return;
    initialized = true;

    document.addEventListener('click', (e) => {
      if (!openInstance) return;
      if (openInstance.wrap.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.cs-menu')) return;
      closeAll();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openInstance) {
        const trg = openInstance.trigger;
        closeAll();
        trg.focus({ preventScroll: true });
      }
    });

    window.addEventListener('resize', () => { if (openInstance) closeAll(); });
    window.addEventListener('scroll', (e) => {
      if (!openInstance) return;
      if (e.target && e.target.closest && e.target.closest('.cs-menu')) return;
      closeAll();
    }, true);

    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        // Sadece gerekli durumlarda hafif güncelleme
        if (observer._raf) return;
        observer._raf = requestAnimationFrame(() => {
          observer._raf = null;
          syncAll();
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  return {
    init,
    enhance,
    syncAll,
    closeAll
  };
});
