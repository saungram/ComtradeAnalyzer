// Results against records whose true answer is known (see the examples folder).
const path = require('path'), fs = require('fs');
const A = 'Fault analysis', T = ['AG', 'BG', 'CG', 'AB', 'BC', 'CA', 'ABG', 'BCG', 'CAG', 'ABC'], fc = (t, n) => path.join(t.env.examples, 'fault-checks', 'records', n), num = (re, s) => { const m = re.exec(s); return m ? parseFloat(m[1]) : NaN; };
const loc = async (u) => { await u.section('row-FaultLocation'); await u.wait(300); return u.text('#row-FaultLocation'); }, type = (s) => (/Fault Type\s*([A-C]+G?)\s*(?:detected|selected)/i.exec(s) || [])[1], dist = (s) => num(/Distance \([A-Z]+\)\s*(-?[\d.]+) km/i, s);
const expected = (f) => { const o = {}; let r; fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach(l => { const h = /^## (\S+)/.exec(l); if (h) r = o[h[1]] = {}; else { const m = /^ {3}(\w+)\s+(\w+) \| (.*)$/.exec(l); if (m && r) r[m[1]] = [m[2], m[3].trim()]; } }); return o; };
const checks = (part, of) => ({ id: 'fault-checks-' + part, area: A, long: true, title: `Fault Checks against the expected results, part ${part} of ${of}`, async run(t) {
    const E = expected(path.join(t.env.examples, 'fault-checks', 'expected-results.txt')), names = Object.keys(E).filter((n, i) => i % of === part - 1 && (!t.env.quick || i % 5 === 0)); let u = null, n = 0;
    for (const r of names) await t.part(r, async () => {
        if (n++ % 12 === 0) { if (u) await u.close(); u = await t.user(); } await u.open(fc(t, r)); await u.line(); await u.section('row-FaultChecks'); await u.wait(400);
        const got = await u.ev(() => Object.fromEntries([...document.querySelectorAll('#row-FaultChecks .fc-item')].map(i => [i.dataset.c, [(/fc-(ok|info|warn|bad|na)\b/.exec(i.querySelector('.fc-pill').className) || [])[1], i.querySelector('.fc-line').textContent.replace(/\s+/g, ' ').trim()]]))), bad = Object.keys(E[r]).filter(k => !got[k] || got[k][0] !== E[r][k][0] || got[k][1].toLowerCase() !== E[r][k][1].replace(/\s+/g, ' ').toLowerCase());
        t.check(`${r}: ${Object.keys(E[r]).length} verdicts`, !bad.length, bad.map(k => `${k}: "${(got[k] || []).join(' | ')}", expected "${E[r][k].join(' | ')}"`).join('; ')); if (bad.length) await t.shot(u, 'Fault Checks of ' + r);
    });
} });
module.exports = [
{ id: 'fault-types', area: A, title: 'Type, distance and duration of the ten fault types', async run(t) {
    let u = await t.user(); for (const [p, km, tol, what] of [['f_', 40, 0.4, 'forward, 40 km'], ['r_', 60, 6, '60 km through 10 Ω']]) { await u.close(); u = await t.user(); for (const f of T) await t.part(p + f, async () => { await u.open(fc(t, p + f)); await u.line(); const s = await loc(u); t.is(`${f} ${what}: type`, type(s), f); t.near(`${f} ${what}: distance`, dist(s), km, tol, ' km'); if (p === 'f_') t.near(`${f} ${what}: lasts`, num(/Duration ([\d.]+) ms/, s), 150, 8, ' ms'); }); }
    await t.shot(u, 'Fault Location'); await u.close(); u = await t.user(); for (const f of T) await t.part('v_' + f, async () => { await u.open(fc(t, 'v_' + f)); await u.line(); const s = await loc(u); t.is(`${f} behind the relay: type`, type(s), f); t.check(`${f} behind the relay: not on the line`, dist(s) < 0 && /outside the line/.test(s), dist(s) + ' km'); });
} },
{ id: 'fault-demo', area: A, title: 'The practice of the manual, step by step', async run(t) {
    const u = await t.user(), d = path.join(t.env.examples, 'getting-started', 'demo_'); await u.open(d + 'local', { summary: true }); const h = await u.text('#faultSummary'); t.check('the headsup says AG', /^AG/.test(h), h.slice(0, 60)); t.near('relay trip', num(/Relay Trip ([\d.]+) ms/i, h), 20.7, 0.3, ' ms'); t.check('autoreclose successful', /successful/.test(h)); await u.closeSummary(); await u.line(); await u.page.keyboard.press('F2'); await u.wait(500); await t.shot(u, 'Fault Analysis'); const p = await u.text('#faultModal'); t.near('single-ended distance', dist(p), 38.75, 0.02, ' km');
    await t.part('location methods', async () => { const o = await u.ev(() => [...document.getElementById('fa-locPG').options].map(o => [o.value, o.text])); for (const [v, n] of o) { await u.page.locator('#fa-locPG').selectOption(v); await u.wait(150); const s = await u.text('#faultModal'); t.near(`method ${n}`, dist(s), 40, /eriksson/i.test(n) ? 40 : 2.5, ' km'); } await u.page.locator('#fa-locPG').selectOption('react'); });
    await u.page.keyboard.press('Escape'); await u.menu('View', 'Fault Study'); await u.wait(700); for (const id of ['row-PhasorView', 'row-ImpedanceView', 'row-FaultLocation', 'row-FaultChecks']) { await u.scrollTo('#' + id); t.check(`Fault Study shows ${id.slice(4)}`, await u.ev(id => document.getElementById(id).offsetHeight > 0, id)); await t.shot(u, id.slice(4)); }
    await u.page.locator('#recTabs button[data-tab="R"]').click(); await u.wait(400); await t.shot(u, 'Remote tab, empty'); await u.open(d + 'remote'); await u.page.locator('#recTabs button[data-tab="L"]').click(); await u.wait(900); const s = await loc(u); t.near('two-ended distance', num(/★\s*([\d.]+)/, s), 40, 0.1, ' km'); await t.shot(u, 'Two-ended result');
} },
checks(1, 3), checks(2, 3), checks(3, 3),
{ id: 'fault-zones', area: A, title: 'Zone builder and RIO file', async run(t) {
    const u = await t.user(); await u.open(path.join(t.env.examples, 'getting-started', 'demo_local')); await u.line(); await u.section('row-ImpedanceView'); await u.page.locator('.zb-open').click(); await u.wait(300); await t.shot(u, 'Zone builder'); const z = u.page.locator('#zbModal input[data-k="pct"]').first(); await z.fill('85'); await z.press('Tab'); await u.wait(200);
    let f; await t.part('export', async () => { f = await u.download(() => u.page.locator('#zb-export').click()); t.check('the zones are exported as RIO', /BEGIN ZONE/i.test(fs.readFileSync(f, 'latin1'))); });
    const pct = () => u.ev(() => { const e = document.querySelector('#zbModal input[data-k="pct"]'); return e && e.value; }); await u.page.keyboard.press('Escape'); await u.wait(300); await u.page.reload(); await u.page.waitForFunction(() => cfgData && charts.length); await u.wait(700); await u.scrollTo('#row-ImpedanceView'); await u.page.locator('.zb-open').click(); await u.wait(300); t.is('the zones are still there after a refresh', await pct(), '85'); await u.page.keyboard.press('Escape');
    if (f) await t.part('import', async () => { const [fc] = await Promise.all([u.page.waitForEvent('filechooser'), (async () => { await u.page.locator('#row-ImpedanceView .zv-rio-btn').first().click(); await u.wait(300); const y = u.page.locator('.modal:visible [data-a="yes"]'); if (await y.count()) await y.click(); })()]); await fc.setFiles(f); await u.wait(600); const n = await u.ev(() => Chart.getChart(document.querySelector('#row-ImpedanceView canvas')).data.datasets.map(d => d.label).filter(Boolean)); t.check('the exported RIO comes back as zones', n.some(x => /Z1/.test(x)), n.join(', ')); await t.shot(u, 'Zones from the RIO file'); });
} },
{ id: 'transformer', area: 'Transformer analysis', title: 'Transformer records against the expected verdicts', async run(t) {
    const txt = fs.readFileSync(path.join(t.env.examples, 'transformer', 'expected-results.txt'), 'utf8').split(/^## /m).slice(1), u = await t.user();
    // the section shows one current group at a time, the expected results have them all: each group is chosen and read
    const same = (x) => x.replace(/ :/g, ':').toLowerCase(), sel = '#row-TransformerAnalysis .tx-group';
    for (const b of txt) {
        const name = /^\S+/.exec(b)[0], line = /^[^\r\n]*guessed: line/.test(b), groups = b.split(/^ {3}group /m).slice(1).map(g => ({ name: g.split(/\s*\[|\r?\n/)[0].trim(), want: g.split(/\r?\n/).filter(l => /^ {6}\S/.test(l)).map(l => l.trim()) }));
        await t.part(name, async () => {
            await u.open(path.join(t.env.examples, 'transformer', 'records', name)); const offered = await u.ev(() => !!document.getElementById('row-TransformerAnalysis'));
            if (line) { t.check(`${name}: taken as a line record, without Transformer Analysis`, !offered); await t.shot(u, name); return; }
            await u.section('row-TransformerAnalysis'); const list = await u.page.locator(sel).count() ? await u.page.locator(sel + ' option').evaluateAll(o => o.map(x => x.value)) : [];
            for (const g of list.filter(x => !groups.some(q => q.name === x))) { await u.page.locator(sel).selectOption(g); await u.wait(200); t.check(`${name} (${g}): no result expected, no current in this group`, /No current in this group/.test(await u.text('#row-TransformerAnalysis'))); }
            for (const g of groups) {
                if (list.length) { await u.page.locator(sel).selectOption(g.name); await u.wait(200); }
                const s = await u.text('#row-TransformerAnalysis'), of = groups.length > 1 ? ` (${g.name})` : ''; for (const w of g.want) { const ok = same(s).includes(same(w)); t.check(`${name}${of}: ${w}`, ok, ok ? '' : s.slice(0, 260)); }
            }
            await t.shot(u, name);
        });
    }
} }
];
