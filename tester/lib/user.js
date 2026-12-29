// A pretend user: opens files, uses the menus, moves the real mouse and types on the real keyboard of the browser.
const path = require('path');
const START = () => {
    // The system's own file and print windows cannot be driven from a script, so the app takes its other ways: the plain file input,
    // a download instead of a save window, and a counted print instead of the print dialog.
    window.showOpenFilePicker = undefined; window.showSaveFilePicker = undefined; window.__prints = 0; window.print = () => { window.__prints++; };
    window.addEventListener('DOMContentLoaded', () => {
        if (!window.__testerShow) return;
        const d = document.createElement('div'); d.id = 'testerPointer'; d.style.cssText = 'position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #f97316;background:rgba(249,115,22,.25);pointer-events:none;left:-50px;top:0'; document.body.appendChild(d);
        const mv = (e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }; addEventListener('pointermove', mv, true);
        addEventListener('pointerdown', () => { d.style.background = 'rgba(249,115,22,.9)'; }, true); addEventListener('pointerup', () => { d.style.background = 'rgba(249,115,22,.25)'; }, true);
    });
};
class User {
    constructor(page, opt) { this.page = page; this.opt = opt; this.errors = []; this.log = []; }
    static async start(browser, opt) {
        const ctx = await browser.newContext({ viewport: opt.size || { width: 1440, height: 900 }, deviceScaleFactor: opt.scale || 1, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block' });
        if (opt.show) await ctx.addInitScript(() => { window.__testerShow = true; });
        await ctx.addInitScript(START);
        const page = await ctx.newPage(), u = new User(page, opt); page.setDefaultTimeout(15000);
        page.on('pageerror', e => u.errors.push('Script error: ' + e.message));
        page.on('console', m => { if (m.type() === 'error') u.errors.push('Console error: ' + m.text()); });
        page.on('crash', () => u.errors.push('The browser tab crashed'));
        page.on('dialog', d => { u.errors.push('Browser message box: ' + d.message()); d.accept().catch(() => {}); });
        page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure().errorText)) u.errors.push('File not loaded: ' + r.url()); });
        await page.goto(opt.url); await page.waitForFunction(() => typeof Chart !== 'undefined');
        return u;
    }
    close() { return this.page.context().close(); }
    wait(ms) { return this.page.waitForTimeout(ms); }
    ev(f, a) { return this.page.evaluate(f, a); }

    // ---- records
    async open(rec, { summary = false } = {}) {
        const files = Array.isArray(rec) ? rec : [rec + '.cfg', rec + '.dat'];
        await this.ev(() => { window.__was = cfgData; document.getElementById('fileInput').value = ''; });
        await this.page.setInputFiles('#fileInput', files);
        await this.page.waitForFunction(() => cfgData && cfgData !== window.__was && charts.length > 0 && timeData.length > 0, null, { timeout: 60000 });
        await this.wait(350);
        if (!summary) await this.closeSummary();
    }
    async closeSummary() { const x = this.page.locator('#faultSummary .close-btn'); if (await x.count()) await x.click(); }
    async line(v = {}) {   // line parameters typed into Fault Analysis
        const p = { len: 100, R1: 0.03, X1: 0.3, R0: 0.1, X0: 1.0, ...v };
        await this.page.keyboard.press('F2'); await this.page.waitForSelector('#fa-len', { state: 'visible' });
        for (const k of Object.keys(p)) await this.page.fill('#fa-' + k, String(p[k]));
        await this.wait(200); await this.page.keyboard.press('Escape'); await this.wait(150);
    }

    // ---- menus and pop-ups
    async menu(top, item) {
        await this.page.locator('#menuBar .mb-top', { hasText: new RegExp('^\\s*' + top) }).first().click();
        const it = this.page.locator('.mb-menu.open .mb-item', { hasText: item }).first(); await it.click(); await this.wait(250);
    }
    popup() { return this.ev(() => { const o = [...document.querySelectorAll('.modal')].filter(m => getComputedStyle(m).display !== 'none'); return o.length ? o[o.length - 1].id || 'unnamed' : null; }); }
    async section(id, on = true) {   // View menu tick of one section
        const now = await this.ev(id => { const r = document.getElementById(id); return !!r && r.offsetHeight > 0; }, id);
        if (now !== on) { await this.page.locator('#menuBar .mb-top', { hasText: 'View' }).click(); await this.page.locator(`.mb-menu.open .mb-item[data-sec="${id}"]`).click(); await this.page.keyboard.press('Escape'); await this.wait(450); }
        if (on) await this.scrollTo('#' + id);
    }
    async scrollTo(sel) { await this.ev(s => { const e = document.querySelector(s); if (!e) return;
        // below the header, and below the Time Line where that one stays on top
        const go = () => { const h = document.querySelector('.control-panel').getBoundingClientRect().bottom, t = document.getElementById('row-TimeLine'), n = t && t !== e && t.offsetHeight && getComputedStyle(t).position === 'sticky' && t.parentNode.contains(e) ? t.offsetHeight + 8 : 0; scrollTo(0, e.getBoundingClientRect().top + scrollY - Math.max(0, h) - n - 12); }; go(); go(); }, sel); await this.wait(200); }

    // ---- charts: where things are on the screen, from the chart library itself
    async chart(row) {
        await this.scrollTo(row);
        const g = await this.ev(row => { const cv = document.querySelector(row + ' canvas'), c = Chart.getChart(cv), r = cv.getBoundingClientRect(), a = c.chartArea, x = c.scales.x, y = c.scales.y, f = timeUnit === 'ms' ? 1 : 1000; return { left: r.left + a.left, right: r.left + a.right, top: r.top + a.top, bottom: r.top + a.bottom, x0: x.min * f, x1: x.max * f, y0: y.min, y1: y.max }; }, row);
        g.at = (ms) => g.left + (ms - g.x0) / (g.x1 - g.x0) * (g.right - g.left); g.time = (px) => g.x0 + (px - g.left) / (g.right - g.left) * (g.x1 - g.x0);
        g.mid = (k = 0.5) => g.top + (g.bottom - g.top) * k; return g;
    }
    async clickAt(row, ms, button = 'left', k = 0.3) { const g = await this.chart(row); await this.page.mouse.move(g.at(ms) + 25, g.mid(k)); await this.page.mouse.click(g.at(ms), g.mid(k), { button }); await this.wait(120); return g; }
    async drag(x0, y0, x1, y1, { button = 'left', steps = 12 } = {}) { const m = this.page.mouse; await m.move(x0, y0); await m.down({ button }); await m.move(x1, y1, { steps }); await m.up({ button }); await this.wait(200); }
    async cursors() { return this.ev(() => { const f = timeUnit === 'ms' ? 1 : 1000; return { c1: cursor1 * f, c2: cursor2 * f, t1: parseFloat(document.getElementById('t1Input').value), t2: parseFloat(document.getElementById('t2Input').value), dt: parseFloat(document.getElementById('headerDeltaTime').textContent.replace(/[^\d.]/g, '')) }; }); }
    async type(n, ms) { const i = this.page.locator(`#t${n}Input`); await i.click(); await i.fill(String(ms)); await this.page.keyboard.press('Enter'); await this.wait(120); }

    // the value table of a signal, in base units (V, A), as shown on the page
    async table(name) {
        const raw = await this.ev(name => {
            const i = cfgData.analogs.findIndex((c, k) => c && !c.deleted && chLabel(c.name) === name || c && !c.deleted && c.name === name), e = i < 0 ? null : document.getElementById('c1-inst-' + i) || document.getElementById('c1-magC-' + i);
            if (!e || !e.closest('table').offsetHeight) return null; const o = { unit: channelMetadata[i].unit };
            e.closest('table').querySelectorAll('tr').forEach(r => { const c = [...r.children].map(x => x.textContent.trim()); if (c.length === 4) o[c[0]] = c.slice(1); }); return o;
        }, name);
        if (!raw) return null;
        const { unitFactor } = require('./comtrade'), val = (s) => { const m = /^(-?[\d.]+)(?:\s*([^\d°]\S*))?$/.exec(s); return m ? +m[1] * unitFactor(m[2] || raw.unit) : parseFloat(s); }, o = { unit: raw.unit };
        for (const k of Object.keys(raw)) if (Array.isArray(raw[k])) o[k] = /Ang/.test(k) ? raw[k].map(parseFloat) : raw[k].map(val);
        return o;
    }
    text(sel) { return this.ev(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel); }
    async download(act) { const [d] = await Promise.all([this.page.waitForEvent('download'), act()]); const f = path.join(this.opt.tmp, Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '-' + d.suggestedFilename()); await d.saveAs(f); return f; }
}
module.exports = { User };
