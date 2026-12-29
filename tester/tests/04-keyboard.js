const path = require('path');
const A = 'Keyboard', demo = (t) => path.join(t.env.examples, 'getting-started', 'demo_local'), POP = ['openGroupModalBtn', 'openTransformModalBtn', 'openScaleModalBtn', 'openMathModalBtn', 'openSeqModalBtn', 'openTriggerModalBtn', 'openVisModalBtn', 'canvasOrderBtn', 'printBtn', 'openExportModalBtn', 'faultAnalysisBtn', 'helpBtn'];
module.exports = [
{ id: 'key-shortcuts', area: A, title: 'Every shortcut of the manual', async run(t) {
    const u = await t.user(), k = u.page.keyboard; await u.open(demo(t)); const seen = (s) => u.ev(s => { const e = document.querySelector(s); return !!e && e.offsetHeight > 0; }, s);
    for (const [key, id] of [['Control+p', 'printModal'], ['Control+i', 'recInfoModal'], ['F1', 'helpModal'], ['F2', 'faultModal']]) { await k.press(key); await u.wait(350); t.is(`${key} opens its pop-up`, await u.popup(), id); await k.press('Escape'); await u.wait(200); t.is(`Esc closes it (${key})`, await u.popup(), null); }
    for (const [key, s] of [['Shift+F2', '#row-FaultChecks'], ['F4', '#eventsHeadsup'], ['F8', '#faultSummary']]) { const a = await seen(s); await k.press(key); await u.wait(450); t.is(`${key} switches it on`, await seen(s), !a); await k.press(key); await u.wait(350); t.is(`${key} again switches it off`, await seen(s), a); }
    await t.part('Ctrl+O', async () => { const [fc] = await Promise.all([u.page.waitForEvent('filechooser'), k.press('Control+o')]); t.check('Control+o opens the file window', !!fc); });
    await t.part('Ctrl+S', async () => { const f = await u.download(() => k.press('Control+s')); t.check('Control+s saves the configuration', /\.json$/.test(f), path.basename(f)); JSON.parse(require('fs').readFileSync(f, 'utf8')); });
    await t.part('F9', async () => { const f = await u.download(() => k.press('F9')); t.check('F9 saves the event report', /\.html$/.test(f), path.basename(f)); });
} },
{ id: 'key-cursors', area: A, title: 'Arrow keys and typed cursor times', async run(t) {
    const u = await t.user(), k = u.page.keyboard; await u.open(demo(t)); await u.clickAt('#row-G-0', 100); let a = await u.cursors(); await k.press('ArrowRight'); await u.wait(100); let b = await u.cursors(); t.near('→ moves C1 by one sample', b.c1 - a.c1, 0.25, 0.13, ' ms'); const c0 = b.c1; for (let i = 0; i < 8; i++) await k.press('ArrowLeft'); await u.wait(150); b = await u.cursors(); t.near('← eight times goes back 8 samples', b.c1 - c0, -2, 0.001, ' ms'); t.near('T1 follows the keys', b.t1, b.c1, 0.051, ' ms');
    await u.clickAt('#row-G-0', 300, 'right'); a = await u.cursors(); await k.press('ArrowRight'); await u.wait(100); b = await u.cursors(); t.check('the arrows move the cursor used last (C2 now)', b.c1 === a.c1 && b.c2 > a.c2);
    await u.type(1, 123.5); t.near('a typed time moves C1', (await u.cursors()).c1, 123.5, 0.001, ' ms'); await u.type(1, '123,25'); t.near('a decimal comma is understood', (await u.cursors()).c1, 123.25, 0.001, ' ms');
    await u.type(1, 99999); t.near('a time after the end stops at the end', (await u.cursors()).c1, 799.75, 0.01, ' ms'); await u.type(1, -99999); t.near('a time before the start stops at the start', (await u.cursors()).c1, -100, 0.01, ' ms');
    await u.type(1, 10); await u.type(1, 'abc'); let c = await u.cursors(); t.near('letters change nothing', c.c1, 10, 0.001, ' ms'); t.near('and the box shows the old time again', c.t1, 10, 0.06, ' ms');
    await u.page.locator('#t1Input').click(); await u.page.locator('#t1Input').fill('55'); await k.press('Escape'); await u.wait(100); c = await u.cursors(); t.near('Esc in the box keeps the old time', c.c1, 10, 0.001, ' ms');
    await u.page.locator('#t1Input').click(); a = await u.cursors(); await k.press('ArrowRight'); await k.press('F2'); await u.wait(200); t.check('while typing, arrows and F keys leave the page alone', (await u.cursors()).c1 === a.c1 && !(await u.popup())); await k.press('Escape');
    await u.clickAt('#row-G-0', 100); await k.down('ArrowRight'); for (let i = 0; i < 40; i++) await k.down('ArrowRight'); await k.up('ArrowRight'); await u.wait(400); c = await u.cursors(); t.near('a held arrow key keeps T1 and the cursor together', c.t1, c.c1, 0.051, ' ms');
} },
{ id: 'key-popups', area: A, title: 'Pop-ups by keyboard: focus, Tab, Esc', async run(t) {
    const u = await t.user(), k = u.page.keyboard; await u.open(demo(t));
    for (const id of POP) await t.part(id, async () => {
        await u.ev(id => { const b = document.getElementById(id); b.focus(); b.click(); }, id); await u.wait(250); const p = await u.popup(); if (!t.check(`${id} opens a pop-up`, !!p)) return; await t.shot(u, 'Pop-up ' + p);
        const inside = () => u.ev(p => document.getElementById(p).contains(document.activeElement), p); t.check(`${p}: the keyboard moves into it`, await inside()); let ok = true; for (let i = 0; i < 25 && ok; i++) { await k.press(i % 5 ? 'Tab' : 'Shift+Tab'); ok = await inside(); } t.check(`${p}: Tab stays inside`, ok);
        await k.press('Escape'); await u.wait(150); if (await u.popup()) { await k.press('Escape'); await u.wait(150); } t.is(`${p}: Esc closes it`, await u.popup(), null);
    });
    await t.part('Canvas Order', async () => { await u.page.locator('#canvasOrderBtn').click(); const list = () => u.ev(() => [...document.querySelectorAll('#canvasOrderModal li')].map(l => l.dataset.id)), a = await list(); await u.page.locator('#canvasOrderModal li').nth(2).click(); await k.press('ArrowUp'); await u.wait(150); const b = await list(); t.check('↑ moves the section chosen with a click', b[1] === a[2] && b[2] === a[1], b.slice(0, 3).join(', ')); await u.page.locator('.co-reset').click(); t.is('Default Order puts it back', (await list()).join(), a.join()); await k.press('Escape'); });
    await t.part('menus', async () => { await u.page.locator('#menuBar .mb-top', { hasText: 'File' }).click(); await k.press('Escape'); t.check('Esc closes a menu', !(await u.page.locator('.mb-menu.open').count())); await u.ev(() => document.querySelector('#menuBar .mb-top').focus()); await k.press('Enter'); await u.wait(150); t.check('Enter opens a menu', !!(await u.page.locator('.mb-menu.open').count())); await k.press('Escape'); });
} },
{ id: 'key-rx', area: A, title: 'R-X plots: Ctrl pans', async run(t) {
    const u = await t.user(), k = u.page.keyboard, m = u.page.mouse; await u.open(demo(t)); await u.line(); await u.section('row-ImpedanceView'); await u.wait(300); const R = '#row-ImpedanceView', g = await u.chart(R), sc = async () => { const s = await u.chart(R); return [s.x0, s.x1]; }, x = (g.left + g.right) / 2, y = (g.top + g.bottom) / 2;
    const f = () => u.ev(() => { const s = Chart.getChart(document.querySelector('#row-ImpedanceView canvas')).scales.x; return [s.min, s.max]; }); await u.drag(x - 80, y - 60, x + 80, y + 60); await m.click(x, y); const a = await f(); await k.down('Control'); await u.drag(x, y, x + 50, y); await k.up('Control'); const b = await f(); t.near('Ctrl and a left-drag pan the plot', b[1] - b[0], a[1] - a[0], (a[1] - a[0]) * 0.01, ' Ω'); t.check('and move it', Math.abs(b[0] - a[0]) > (a[1] - a[0]) * 0.02, `${a[0].toFixed(2)} → ${b[0].toFixed(2)} Ω`);
} }
];
