// Numbers on the page against the tester's own calculation from the same file.
const path = require('path'), C = require('../lib/comtrade');
const A = 'Values', demo = (t) => path.join(t.env.examples, 'getting-started', 'demo_local'), CH = ['VA', 'VB', 'VC', 'IA', 'IB', 'IC'], TIMES = [-50, 12.25, 33, 50, 300, 700];
const pick = (u, id, v) => u.page.locator('#' + id).selectOption(v);
// all six signals at C1 and C2 against the reference
async function compare(t, u, r, name, o, times = TIMES) {
    const bad = []; let n = 0; const base = {};
    for (let i = 0; i < times.length; i += 2) {
        await u.type(1, times[i]); await u.type(2, times[i + 1]); const k = [r.index(times[i]), r.index(times[i + 1])], ref = [0, 1].map(j => C.metrics(r, 0, k[j], o).ang);
        for (const c of CH) {
            const x = await u.table(c); if (!x) { bad.push(c + ': no table'); continue; } if (!base[c]) base[c] = x;
            [0, 1].forEach(j => { const w = C.metrics(r, CH.indexOf(c), k[j], o), full = c[0] === 'V' ? 76e3 : 300, half = 0.0005 * C.unitFactor(x.unit);   // half of the last digit shown
               
                for (const [row, v] of [['Inst', w.inst], ['RMS', w.rms], ['Fund Mag', w.mag]]) { n++; if (Math.abs(x[row][j] - v) > Math.abs(v) * 0.002 + full * 5e-6 + half) bad.push(`${c} ${row} at ${times[i + j]} ms: ${x[row][j].toPrecision(6)}, expected ${v.toPrecision(6)}`); }
                x.ang = x.ang || []; x.ang[j] = x['Phase Ang'][j]; x.want = x.want || []; x.want[j] = w.ang - ref[j]; x.big = x.big || []; x.big[j] = w.mag > full * 0.02; }); base[c] = x;
        }
        for (const c of CH.slice(1)) [0, 1].forEach(j => { if (!base[c].big || !base[c].big[j] || !base.VA.big[j]) return; n++; const d = C.wrap(base[c].ang[j] - base.VA.ang[j] - base[c].want[j]); if (Math.abs(d) > 0.1) bad.push(`angle of ${c} against VA at ${times[i + j]} ms is ${d.toFixed(2)}° off`); });
    }
    t.check(`${name}: ${n} values`, !bad.length, bad.slice(0, 6).join(' | ') || 'all within 0.2 % and 0.1°');
}
module.exports = [
{ id: 'values-table', area: A, title: 'Value tables against an own calculation', async run(t) {
    const r = C.read(demo(t)), u = await t.user(); await u.open(demo(t));
    await compare(t, u, r, 'primary, 1 cycle', {}); await t.shot(u, 'Value tables');
    await u.page.locator('.ps-toggle button', { hasText: 'S' }).click(); await u.wait(300); await compare(t, u, r, 'secondary', { view: 'S' }); await t.shot(u, 'Secondary values');
    await u.page.locator('.ps-toggle button', { hasText: 'P' }).click(); await u.wait(300);
    await pick(u, 'rmsWindowSelect', '2'); await pick(u, 'fftWindowSelect', '5'); await u.wait(400); await compare(t, u, r, 'RMS 2 cycles, FFT 5 cycles', { rmsCyc: 2, fftCyc: 5 }, [50, 300, 480, 750]);
    await pick(u, 'rmsWindowSelect', '1'); await pick(u, 'fftWindowSelect', '1'); await pick(u, 'calcMethodSelect', { index: 1 }); await u.wait(400); await compare(t, u, r, 'centred window', { centred: true });
} },
{ id: 'values-diff', area: A, title: 'C1 − C2, reference angle, phase angles', async run(t) {
    const r = C.read(demo(t)), u = await t.user(); await u.open(demo(t)); await u.type(1, -30); await u.type(2, 50);
    for (const c of ['VA', 'IA']) { const x = await u.table(c), a = Math.PI / 180, p = (j) => [x['Fund Mag'][j] * Math.cos(x['Phase Ang'][j] * a), x['Fund Mag'][j] * Math.sin(x['Phase Ang'][j] * a)], d = [p(0)[0] - p(1)[0], p(0)[1] - p(1)[1]], full = c === 'VA' ? 76e3 : 2000;
        t.near(`${c}: C1 − C2 of the phasors is a vector difference`, x['Fund Mag'][2], Math.hypot(...d), full * 0.001); t.near(`${c}: C1 − C2 of the RMS is a plain difference`, x.RMS[2], x.RMS[0] - x.RMS[1], full * 0.001); }
    await u.page.locator('#refAngleSelect').selectOption({ label: 'VA' }); await u.wait(300); const v = await u.table('VA'), b = await u.table('VB'), k = r.index(-30);
    t.near('Ref Angle VA puts VA at 0° at C1', v['Phase Ang'][0], 0, 0.02, '°'); t.near('and VB at its angle from VA', b['Phase Ang'][0], C.wrap(C.metrics(r, 1, k).ang - C.metrics(r, 0, k).ang), 0.1, '°');
} },
{ id: 'values-harmonic', area: A, title: 'Harmonics against an own calculation', async run(t) {
    const S = Math.SQRT2, w = 2 * Math.PI * 50, f = (p) => (s) => 100 * S * (Math.sin(w * s + p) + 0.2 * Math.sin(2 * (w * s + p)) + 0.1 * Math.sin(5 * (w * s + p))) + 14.142;
    const b = C.write(path.join(t.env.tmp, 'harm'), { analog: [...[0, -2.0944, 2.0944].map((p, i) => ({ name: 'V' + 'ABC'[i], unit: 'kV', pri: 132000, sec: 110, f: (s) => 76 * S * Math.sin(w * s + p) })), ...[0, -2.0944, 2.0944].map((p, i) => ({ name: 'I' + 'ABC'[i], unit: 'A', pri: 1200, sec: 1, f: f(p) }))] });
    const u = await t.user(); await u.open(b); await u.type(1, 100); await u.section('row-HarmonicView'); for (const x of await u.page.locator('#row-HarmonicView .hv-tbtn').all()) if (!/ on/.test(await x.getAttribute('class'))) await x.click(); await u.wait(400);
    const rows = await u.ev(() => [...document.querySelectorAll('#row-HarmonicView table')].filter(t => t.offsetHeight).flatMap(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim()); return [...t.querySelectorAll('tbody tr')].map(r => Object.fromEntries([...r.children].map((c, i) => [h[i], c.textContent.trim()]))); }));
    await t.shot(u, 'Harmonic View with its tables'); const ia = rows.filter(r => Object.values(r).some(v => /^IA/.test(v))), get = (re) => { for (const r of ia) for (const k of Object.keys(r)) if (re.test(k)) return parseFloat(r[k]); return NaN; };
    if (!t.check('the table has a row for IA', ia.length, JSON.stringify(rows[3] || rows[0]).slice(0, 200))) return;
    t.near('2nd harmonic', get(/^(H?2|2nd)\b/), 20, 0.15, ' %'); t.near('5th harmonic', get(/^(H?5|5th)\b/), 10, 0.15, ' %'); t.near('3rd harmonic', get(/^(H?3|3rd)\b/), 0, 0.1, ' %'); t.near('THD', get(/THD/), Math.hypot(20, 10), 0.2, ' %');
} },
{ id: 'values-seq', area: A, title: 'Sequence components, math, scaled and transformed traces', async run(t) {
    const r = C.read(demo(t)), u = await t.user(), q = { 0: [0, 0, 0], 1: [0, 120, -120], 2: [0, -120, 120] }; await u.open(demo(t)); await u.type(1, 50); await u.type(2, 50); const k = r.index(50);
    const names = () => u.ev(() => cfgData.analogs.filter(a => a && !a.deleted).map(a => a.name)), made = async (act) => { const a = await names(); await act(); await u.wait(500); return (await names()).filter(n => !a.includes(n)); };
    const mag = async (n) => { const x = await u.table(n); return x ? (x['Fund Mag'] || x.Mag)[0] : NaN; };
    await t.part('sequence components', async () => {
        await u.menu('Tools', 'Sequence Components'); await t.shot(u, 'Sequence Components'); await u.page.locator('#seqGroupSelect').selectOption({ label: 'Current' }); const n = await made(() => u.page.locator('#saveSeqBtn').click()); t.is('three new traces', n.length, 3);
        for (const s of [0, 1, 2]) { let x = 0, y = 0; q[s].forEach((a, i) => { const m = C.metrics(r, 3 + i, k), g = (m.ang + a) * Math.PI / 180; x += m.mag * Math.cos(g) / 3; y += m.mag * Math.sin(g) / 3; }); const name = n.find(z => z.includes(['Zero', 'Pos', 'Neg'][s])); t.near(`I${s} of the fault`, await mag(name), Math.hypot(x, y), 2, ' A'); }
    });
    await t.part('scaled trace', async () => { await u.menu('Tools', 'Scaled Trace'); await t.shot(u, 'Scaled Trace'); await u.page.locator('#scaleTargetSelect').selectOption({ label: await u.ev(() => [...document.getElementById('scaleTargetSelect').options].find(o => /\bIA\b/.test(o.text)).text) }); await u.page.fill('#scaleMultiplier', '-2'); await u.page.fill('#scaleNameInput', 'IA TWICE'); const n = await made(() => u.page.locator('#saveScaleBtn').click()); t.check('the scaled trace is made', n.includes('IA TWICE'), n.join()); const x = await u.table('IA TWICE'), y = await u.table('IA'); t.near('IA × −2', x.Inst[0], -2 * y.Inst[0], Math.abs(y.Inst[0]) * 0.002 + 1, ' A'); });
    await t.part('math trace', async () => { await u.menu('Tools', 'Math Trace'); await t.shot(u, 'Math Trace'); const opt = (id, n) => u.page.locator(id).selectOption({ label: n }); const list = await u.ev(() => [...document.getElementById('mSig1').options].map(o => o.text)); const L = (n) => list.find(x => x === n) || list.find(x => new RegExp('\\b' + n + '\\b').test(x)); await opt('#mSig1', L('IA')); await opt('#mSig2', L('IB')); await u.page.fill('#mNameInput', 'IA PLUS IB'); const n = await made(() => u.page.locator('#saveMathBtn').click()); t.check('IA + IB is made', n.includes('IA PLUS IB'), n.join()); const s = await u.table('IA PLUS IB'); t.near('IA + IB', (s.Inst || s.Real)[0], C.metrics(r, 3, k).inst + C.metrics(r, 4, k).inst, 3, ' A'); });
    await t.part('three-phase power', async () => { await u.menu('Tools', 'Math Trace'); await u.ev(() => { const e = document.getElementById('mOp3P'); (e.closest('label') || e).click(); }); await u.wait(200); await t.shot(u, 'Three-phase power'); const o = await u.ev(() => [1, 2].map(i => [...document.getElementById('mSig' + i).options].map(o => o.text))); await u.page.locator('#mSig1').selectOption({ label: o[0].find(x => /Voltage/.test(x)) }); await u.page.locator('#mSig2').selectOption({ label: o[1].find(x => /Current/.test(x)) }); await u.page.fill('#mNameInput', 'S3P'); const n = await made(() => u.page.locator('#saveMathBtn').click()); let P = 0, Q = 0; for (const i of [0, 1, 2]) { const v = C.metrics(r, i, k), c = C.metrics(r, 3 + i, k), a = (v.ang - c.ang) * Math.PI / 180; P += v.mag * c.mag * Math.cos(a); Q += v.mag * c.mag * Math.sin(a); } const x = await u.table(n[0]); t.near('three-phase apparent power', x.Mag[0], Math.hypot(P, Q), Math.hypot(P, Q) * 0.005, ' VA'); t.near('three-phase active power', x.Real[0], P, Math.hypot(P, Q) * 0.005, ' W'); });
    await t.part('transformed trace', async () => { await u.menu('Tools', 'Transformed Trace'); await t.shot(u, 'Transformed Trace'); const l = await u.ev(() => [...document.getElementById('tSig1').options].map(o => o.text)); await u.page.locator('#tSig1').selectOption({ label: l.find(x => /\bIA\b/.test(x)) }); await u.ev(() => { const e = document.getElementById('tTypeC'); (e.closest('label') || e).click(); }); await u.page.fill('#tNameInput', 'IA PH'); const n = await made(() => u.page.locator('#saveTransformBtn').click()); t.near('IA as a phasor trace', await mag(n[0]), C.metrics(r, 3, k).mag, 4, ' A'); });
    await t.shot(u, 'Page with the new traces');
} }
];
