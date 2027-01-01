const path = require('path'), fs = require('fs'), C = require('../lib/comtrade');
const A = 'Opening records', demo = (t, n = 'demo_local') => path.join(t.env.examples, 'getting-started', n), S = Math.SQRT2;
const sine = (amp, ph = 0, f = 50) => (t) => amp * S * Math.sin(2 * Math.PI * f * t + ph * Math.PI / 180);
const three = (v, i, more = {}) => [0, -120, 120].map((p, k) => ({ name: 'V' + 'ABC'[k], unit: 'kV', pri: 132000, sec: 110, f: sine(v, p), ...more })).concat([0, -120, 120].map((p, k) => ({ name: 'I' + 'ABC'[k], unit: 'A', pri: 1200, sec: 1, f: sine(i, p - 30), ...more })));
module.exports = [
{ id: 'open-start', area: A, title: 'Start page', async run(t) {
    const u = await t.user(); await t.shot(u, 'Start page');
    t.check('the start page asks for a record', /drop|browse/i.test(await u.ev(() => document.body.innerText)));
    await t.part('File, Open shows the file window', async () => { const [fc] = await Promise.all([u.page.waitForEvent('filechooser'), u.menu('File', 'Open Record')]); t.check('File, Open shows the file window', fc.isMultiple()); });
    await t.part('a click on the drop area', async () => { const z = u.page.locator('#dropOverlay'); const [fc] = await Promise.all([u.page.waitForEvent('filechooser'), z.click()]); await fc.setFiles([demo(t) + '.cfg', demo(t) + '.dat']); await u.page.waitForFunction(() => cfgData && charts.length); t.check('files chosen in the file window open', true); });
} },
{ id: 'open-drop', area: A, title: 'Drag files onto the page, refresh, recent records, Home', async run(t) {
    const u = await t.user(), b = demo(t);
    const drop = (files) => u.ev(async files => { const dt = new DataTransfer(); files.forEach(([n, s]) => dt.items.add(new File([s], n))); for (const k of ['dragenter', 'dragover', 'drop']) document.body.dispatchEvent(new DragEvent(k, { dataTransfer: dt, bubbles: true, cancelable: true })); }, files.map(f => [path.basename(f), fs.readFileSync(f, 'latin1')]));
    await drop([b + '.cfg', b + '.dat']); await u.page.waitForFunction(() => cfgData && charts.length); await u.wait(500);
    t.check('dropped files open', true); t.check('the fault headsup comes up by itself', /AG/.test(await u.text('#faultSummary'))); await t.shot(u, 'Record just opened');
    await u.closeSummary(); await u.type(1, -30); await u.type(2, 50); await u.section('row-PhasorView'); await u.wait(500);
    await u.page.reload(); await u.page.waitForFunction(() => cfgData && charts.length); await u.wait(700); const c = await u.cursors();
    t.near('refresh keeps C1', c.t1, -30, 0.2, ' ms'); t.near('refresh keeps C2', c.t2, 50, 0.2, ' ms'); t.check('refresh keeps the open sections', await u.ev(() => document.getElementById('row-PhasorView').offsetHeight > 0));
    await u.page.locator('#homeBtn').click(); await u.wait(250); t.is('Home asks before it closes the record', await u.popup(), 'homeConfirmModal'); await t.shot(u, 'Home question');
    await u.page.locator('#homeConfirmModal button', { hasText: 'Cancel' }).click(); t.check('Cancel keeps the record', await u.ev(() => !!cfgData));
    await u.page.locator('#homeBtn').click(); await u.page.locator('#confirmHomeBtn').click(); await u.wait(600); t.check('Home closes the record', await u.ev(() => !document.querySelector('.chart-row')));
    await t.part('recent records', async () => { await u.page.locator('#menuBar .mb-top', { hasText: 'File' }).click(); await u.wait(500); const it = u.page.locator('#mbRecent').getByText('demo_local').first(); await it.click(); await u.page.waitForFunction(() => cfgData && charts.length); t.check('File, Recent records opens it again', true); });
} },
{ id: 'open-two-tabs', area: A, title: 'Two browser tabs with different records, refresh', async run(t) {
    const u = await t.user(), b = demo(t), other = b.replace(/demo_local$/, 'demo_remote'), ready = (p) => p.waitForFunction(() => typeof cfgData !== 'undefined' && cfgData && charts.length);
    const state = (p) => p.evaluate(() => `${filesLoaded.baseName}, ${faState.len} km, Phasor View ${viewRemoved.has('row-PhasorView') ? 'off' : 'on'}`);
    await u.open(b); await u.ev(() => { faState.len = '77'; setViewSection('row-PhasorView', true); }); const was = await state(u.page);
    // window.open copies the session storage, as Duplicate in the tab menu of the browser does
    const [p2] = await Promise.all([u.page.context().waitForEvent('page'), u.ev(() => { window.open(location.href); })]); await ready(p2); t.is('a duplicated tab shows the same record and settings', await state(p2), was);
    await p2.setInputFiles('#fileInput', [other + '.cfg', other + '.dat']); await p2.waitForFunction(() => filesLoaded.baseName === 'demo_remote' && filesLoaded.savedAt); await p2.waitForTimeout(300);
    await u.page.bringToFront(); await u.page.reload(); await ready(u.page); await u.wait(400); t.is('refresh keeps the record and settings of the first tab (C83)', await state(u.page), was);
    await p2.reload(); await ready(p2); t.check('refresh keeps the record of the second tab', /^demo_remote/.test(await state(p2)), await state(p2)); await p2.close();
} },
{ id: 'open-again', area: A, title: 'The same record opened again after Home', async run(t) {
    const u = await t.user(), f = [demo(t) + '.cfg', demo(t) + '.dat'], pick = async () => { const [fc] = await Promise.all([u.page.waitForEvent('filechooser'), u.page.locator('#dropOverlay').click()]); await fc.setFiles(f); };
    await pick(); await u.page.waitForFunction(() => cfgData && charts.length); await u.wait(400); await u.closeSummary(); await u.page.locator('#homeBtn').click(); await u.page.locator('#confirmHomeBtn').click(); await u.wait(600);
    await pick(); const ok = await u.page.waitForFunction(() => cfgData && charts.length, null, { timeout: 5000 }).then(() => true, () => false);
    t.check('the same files can be picked again after Home (plain file window: Firefox, Safari, phones)', ok, ok ? '' : 'nothing happens when the same two files are chosen a second time'); if (!ok) await t.shot(u, 'The same files were chosen again: nothing opens');
} },
{ id: 'open-info', area: A, title: 'Record information is what the file says', async run(t) {
    const u = await t.user(); await u.open(demo(t)); const r = C.read(demo(t)); await u.page.keyboard.press('Control+i'); await u.wait(250); const s = await u.text('#recInfoBody'); await t.shot(u, 'Record Information');
    t.check('station', s.includes(r.station), r.station); t.check('device', s.includes(r.device), r.device); t.check('channels', s.includes(`${r.nA} analog, ${r.nD} digital`), `${r.nA} analog, ${r.nD} digital`); t.check('sampling', s.includes(r.rate + ' Hz'), r.rate + ' Hz'); t.check('CT ratio', /1200 ?\/ ?1\b/.test(s)); t.check('VT ratio', /132k ?\/ ?110/.test(s));
    t.near('duration', parseFloat((/Duration ([\d.]+) ms/i.exec(s) || [])[1]), (r.n - 1) * 1000 / r.rate, 0.1, ' ms');
} },
{ id: 'open-kinds', area: A, title: 'File kinds and units', async run(t) {
    const mk = (n, o) => C.write(path.join(t.env.tmp, t.id + n), o);
    const V = async (u, n, ms = 100) => { await u.type(1, ms); await u.type(2, ms); return (await u.table(n)) || {}; };
    const is = async (name, u, ch, want) => { const x = await V(u, ch); t.near(name, x.RMS ? x.RMS[0] : NaN, want, want * 0.002); };
    await t.part('1991 file', async () => { const u = await t.user(); await u.open(mk('a', { year: 1991, analog: three(76, 300) })); await is('COMTRADE 1991: voltage', u, 'VA', 76000); await is('COMTRADE 1991: current', u, 'IA', 300); await u.page.keyboard.press('Control+i'); await u.wait(200); t.check('COMTRADE 1991: date read month first', /05\/03\/2026|5 Mar/.test(await u.text('#recInfoBody')), /Trigger time (\S+)/i.exec(await u.text('#recInfoBody'))?.[1]); });
    await t.part('60 Hz', async () => { const u = await t.user(); await u.open(mk('b', { freq: 60, rate: 4800, analog: three(76, 300).map((c, k) => ({ ...c, f: sine(k < 3 ? 76 : 300, [0, -120, 120][k % 3], 60) })) })); await is('60 Hz record', u, 'VA', 76000); });
    await t.part('milliamperes', async () => { const u = await t.user(); await u.open(mk('c', { analog: [{ name: 'IS', unit: 'mA', f: sine(400) }, ...three(76, 300)] })); await is('mA is milliampere, not mega', u, 'IS', 0.4); });
    await t.part('recorded in secondary', async () => { const u = await t.user(); await u.open(mk('d', { analog: three(0.0633, 0.25, { ps: 'S', a: 1e-5 }) })); await is('secondary record shown in primary: current', u, 'IA', 300); await is('secondary record shown in primary: voltage', u, 'VA', 63.3 * 1200); });
    await t.part('two channels of one name', async () => { const u = await t.user(); await u.open(mk('e', { analog: [{ name: 'X', unit: 'A', f: sine(100) }, { name: 'X', unit: 'A', f: sine(200) }, ...three(76, 300)] })); await is('two channels of one name: the first', u, 'X', 100); await is('two channels of one name: the second', u, 'X (2)', 200); });
    await t.part('pause in the time stamps', async () => {   // 300 ms without samples
        const stamps = []; for (let i = 0; i < 800; i++) stamps.push(-0.1 + i / 4000 + (i > 400 ? 0.3 : 0)); const u = await t.user(); await u.open(mk('f', { stamps, analog: three(76, 300) }));
        const top = await u.ev(() => { const k = cfgData.analogs.findIndex(a => a.name === 'IA'), m = channelScales[k] || 1; let x = 0; for (const v of signalData[k]) x = Math.max(x, Math.abs(v)); return x / m * (channelMetadata[k].unit === 'kA' ? 1000 : 1); });
        t.near('a pause in the time stamps adds no false peak', top, 300 * S, 300 * S * 0.05, ' A'); await t.shot(u, 'Record with a 300 ms pause in its time stamps');
    });
} },
{ id: 'open-bad', area: A, title: 'Files that are wrong give a message and never a crash', async run(t) {
    const u = await t.user(), b = demo(t), w = (n, s) => { const f = path.join(t.env.tmp, n); fs.writeFileSync(f, s); return f; }, cfg = fs.readFileSync(b + '.cfg'), dat = fs.readFileSync(b + '.dat');
    const cases = { 'only the CFG': [b + '.cfg'], 'only the DAT': [b + '.dat'], 'an empty DAT': [w('e.cfg', cfg), w('e.dat', '')], 'a CFG of plain text': [w('g.cfg', 'hello\nthis is no record\n'), w('g.dat', dat)], 'a CFG cut in the middle': [w('h.cfg', cfg.subarray(0, 200)), w('h.dat', dat)], 'a configuration that is not JSON': [w('j.json', '{ broken')], 'an unknown file kind': [w('x.png', 'abc')] };
    for (const [n, f] of Object.entries(cases)) await t.part(n, async () => {
        const e0 = u.errors.length; await u.page.setInputFiles('#fileInput', f); await u.wait(900); const m = await u.popup(), toast = await u.ev(() => { const e = document.getElementById('appToast'); return e && e.offsetHeight ? e.innerText : ''; }), page = await u.ev(() => document.body.innerText);
        t.check(`${n}: the user is told`, !!m || !!toast || /missing|select|also|waiting/i.test(page), m || toast); const bugs = u.errors.slice(e0).filter(x => !/^Console error/.test(x)); u.errors.length = e0;   /* the app logs the reason on purpose */ t.check(`${n}: no script error`, !bugs.length, bugs.join(' | ')); if (m) { await t.shot(u, n); await u.page.keyboard.press('Escape'); }
    });
    await u.open(demo(t)); t.check('a good record still opens afterwards', true);
    await u.page.setInputFiles('#fileInput', cases['an empty DAT']); await u.wait(900); t.check('a bad file keeps the open record', await u.ev(() => timeData.length > 3000)); u.errors = u.errors.filter(x => !/Could not open the record/.test(x));
} },
{ id: 'open-all', area: A, long: true, title: 'Every example record opens with the right number of samples and values', async run(t) {
    const dirs = ['getting-started', 'fault-checks/records', 'transformer/records', 'travelling-wave', 'synchronisation/records']; const recs = dirs.flatMap(d => { const p = path.join(t.env.examples, d); return fs.existsSync(p) ? fs.readdirSync(p).filter(f => f.endsWith('.cfg')).map(f => path.join(p, f.slice(0, -4))) : []; });
    const list = t.env.quick ? recs.filter((r, i) => i % 12 === 0) : recs, bad = []; let u = null, n = 0;
    for (const f of list) {
        if (n++ % 25 === 0) { if (u) { await u.close(); } u = await t.user(); }   // a fresh tab now and then, so that one long session does not decide the result
        const e0 = u.errors.length; try { await u.open(f); } catch (e) { bad.push(`${path.basename(f)} does not open (${u.errors[e0] || await u.popup().catch(() => '') || String(e.message).split('\n')[0]})`); continue; }
        const r = C.read(f), k = Math.floor(r.n * 0.6), got = await u.ev(k => ({ n: timeData.length, a: cfgData.originalNumA || cfgData.numA, d: cfgData.numD, t: timeData[k] * (timeUnit === 'ms' ? 1 : 1000), v: signalData.slice(0, 3).map(s => s[k]) }), k);
        if (r.rates > 1) { if (got.a !== r.nA) bad.push(path.basename(f) + ': channels'); }   /* several rates: the app resamples */
        else if (got.n !== r.n || got.a !== r.nA || got.d !== r.nD) bad.push(`${path.basename(f)}: ${got.n} samples, ${got.a} + ${got.d} channels; the file has ${r.n}, ${r.nA} + ${r.nD}`);
        else if (Math.abs(got.t - r.time(k)) > 0.02) bad.push(`${path.basename(f)}: time ${got.t}, expected ${r.time(k)}`);
        else got.v.forEach((v, i) => { const x = r.analog[i].v[k], u1 = C.unitFactor(r.analog[i].unit); if (![1, u1].some(m => Math.abs(v - x * m) <= Math.abs(x * m) * 1e-6 + 1e-6)) bad.push(`${path.basename(f)} ${r.analog[i].name}: ${v}, expected ${x}`); });
        if (u.errors.length > e0) bad.push(path.basename(f) + ': ' + u.errors[e0]);
    }
    t.check(`${list.length} example records open right`, !bad.length, bad.slice(0, 8).join(' | '));
} },
{ id: 'open-memory', area: A, title: 'Opening records again and again leaves nothing behind', async run(t) {
    const u = await t.user(), n = () => u.ev(() => Object.keys(Chart.instances).length); await u.open(demo(t)); await u.open(demo(t)); const a = await n(); for (let i = 0; i < 5; i++) await u.open(demo(t)); const z = await n();
    t.check('old charts are thrown away', z <= a, `${a} charts in memory after 2 openings, ${z} after 7`);
} }
];
