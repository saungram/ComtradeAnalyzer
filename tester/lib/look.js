// Looks at the page as a critical user would: runs in the browser on what is visible now and returns a list of findings.
// level: 'bad' = something is broken, 'note' = worth a look by a person.
module.exports = function look() {
    const out = [], add = (rule, level, el, text) => out.push({ rule, level, where: path(el), text: String(text).replace(/\s+/g, ' ').trim().slice(0, 140) });
    const path = (el) => { if (!el || el === document.body) return 'page'; if (el.matches('.modal .close-btn')) return 'pop-ups button.close-btn'; const id = el.closest('[id]'), own = el.tagName.toLowerCase() + (el.id ? '#' + el.id : typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); return id && id !== el ? `#${id.id.replace(/\d+/g, 'n')} ${own}` : own; };
    const W = innerWidth, H = innerHeight, open = [...document.querySelectorAll('.modal')].filter(m => getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height);
    const top = open[open.length - 1], root = top || document.body;
    const vis = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H && r.right > -W && r.left < 2 * W && el.checkVisibility({ opacityProperty: true }); };
    const all = [...root.querySelectorAll('*')].filter(el => !el.closest('#testerPointer') && vis(el));
    const own = (el) => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('').trim();
    const rgb = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const back = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = rgb(s.backgroundColor); if (c && c[3] > 0) { st.push(c); if (c[3] === 1) break; } } let b = [255, 255, 255, 1]; while (st.length) b = over(st.pop(), b); return b; };
    const reach = (el) => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= W || y >= H) return null; return document.elementFromPoint(x, y); };

    const layer = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky' || p === 'absolute') return e; } return null; };

    if (document.documentElement.scrollWidth > W + 1) add('page wider than the window', 'bad', document.body, `the page is ${document.documentElement.scrollWidth} px wide in a ${W} px window`);
    if (top) { const b = (top.querySelector('.modal-content') || top).getBoundingClientRect(); if (b.top < -1 || b.left < -1 || b.right > W + 1 || b.bottom > H + 1) add('pop-up outside the window', 'bad', top, `${Math.round(b.left)},${Math.round(b.top)} to ${Math.round(b.right)},${Math.round(b.bottom)} in ${W} x ${H}`); }

    for (const el of all) {
        const s = getComputedStyle(el), r = el.getBoundingClientRect(), t = own(el);
        if (t && /\bNaN\b|\bundefined\b|\[object |\bInfinity\b|∞/.test(t) && !el.closest('#helpModal')) add('broken value on screen', 'bad', el, t);
        if (t && s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 2 && el.clientWidth && s.overflowX === 'hidden' && !el.title && !el.closest('[title]')) add('text cut off, with no tooltip', 'note', el, t);
        if (t && /^\d+\.\d{9,}/.test(t)) add('number with too many decimals', 'note', el, t);
        if (t && !el.closest('svg') && !(el.disabled || el.closest(':disabled')) && s.opacity === '1') {
            const f = rgb(s.color), b = back(el); let dim = 1; for (let e = el; e; e = e.parentElement) dim *= +getComputedStyle(e).opacity;
            if (f && b && dim === 1 && reach(el) && el.contains(reach(el))) { const a = lum(over(f, b)), c = lum(b), k = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05), big = parseFloat(s.fontSize) >= 24 || parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700; if (k < (big ? 3 : 4.5) - 0.05) add('text hard to read (low contrast)', 'note', el, `${k.toFixed(1)} to 1: "${t}"`); }
        }
        if (el.matches('button, a[href], select, input:not([type=hidden]):not([type=file])')) {
            const label = el.getAttribute('aria-label') || el.title || el.textContent.trim() || el.placeholder || (el.labels && el.labels[0] && el.labels[0].textContent.trim()) || el.closest('label') || el.getAttribute('aria-labelledby') || (el.previousElementSibling && el.previousElementSibling.textContent.trim()) || (el.parentElement && el.parentElement.previousElementSibling && el.parentElement.previousElementSibling.textContent.trim());
            if (!label) add('control without a name', 'note', el, el.outerHTML.slice(0, 100));
            const h = reach(el); const under = h && layer(h), slides = under && getComputedStyle(under).position === 'sticky' || h && h.closest('#menuBar, .control-panel');   // under the fixed top of the page: scrolling frees it
            if (h && !slides && !el.disabled && s.pointerEvents !== 'none' && +s.opacity > 0 && r.width > 8 && !el.contains(h) && !h.contains(el) && !(el.labels && [...el.labels].some(l => l.contains(h)))) add('control covered by something else', 'note', el, `${(label.textContent || label).toString().slice(0, 50)} is under ${path(h)}`);
            if (!el.matches('input[type=radio], input[type=checkbox], input[type=color]') && (r.width < 18 || r.height < 18)) add('very small click target', 'note', el, `${Math.round(r.width)} x ${Math.round(r.height)} px: ${(label.textContent || label || '').toString().slice(0, 50)}`);
        }
        if (el.tagName === 'IMG' && el.complete && !el.naturalWidth) add('picture did not load', 'bad', el, el.src);
        if (el.tagName === 'CANVAS' && r.width > 60 && r.height > 60 && el.width && el.height) {
            const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.drawImage(el, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let same = true; for (let i = 4; i < d.length && same; i += 4) same = d[i] === d[0] && d[i + 1] === d[1] && d[i + 2] === d[2] && d[i + 3] === d[3];
            if (same) add('empty chart', 'bad', el, `${Math.round(r.width)} x ${Math.round(r.height)} px with nothing drawn`);
        }
    }
    // text drawn over other text: elements that hold text of their own, neither inside the other, on the same layer
    const texts = all.filter(el => own(el) && !el.closest('svg, select, option') && el.contains(reach(el))).slice(0, 700).map(el => { const g = document.createRange(); g.selectNodeContents(el); return { el, r: g.getBoundingClientRect(), l: layer(el) }; });
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j]; if (a.l !== b.l || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w > 4 && h > 5) add('texts on top of each other', 'note', a.el, `"${own(a.el).slice(0, 40)}" and "${own(b.el).slice(0, 40)}"`);
    }
    const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; });
    Object.keys(ids).filter(k => ids[k] > 1).forEach(k => add('same id used twice', 'note', document.getElementById(k), `${ids[k]} x "${k}"`));
    return out;
};
