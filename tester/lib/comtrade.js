// The tester's own COMTRADE reader, writer and reference maths. Written apart from the app and sharing none of its code,
// so that a mistake in the app cannot hide by being made on both sides.
const fs = require('fs');
const PREFIX = { M: 1e6, k: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6 };
const unitFactor = (u) => { const s = String(u || '').trim(); return s.length > 1 && PREFIX[s[0]] && /^(V|A|W|VA|var|Hz)/i.test(s.slice(1)) ? PREFIX[s[0]] : 1; };

function read(base) {
    const L = fs.readFileSync(base + '.cfg', 'latin1').split(/\r?\n/).map(s => s.trim());
    const counts = L[1].split(','), nA = parseInt(counts[1]), nD = parseInt(counts[2]);
    const analog = [], digital = [];
    for (let i = 0; i < nA; i++) { const p = L[2 + i].split(',').map(s => s.trim()); analog.push({ name: p[1], unit: p[4], a: +p[5], b: +p[6], pri: +p[10], sec: +p[11], ps: (p[12] || 'S').toUpperCase(), v: [] }); }
    for (let i = 0; i < nD; i++) digital.push({ name: L[2 + nA + i].split(',')[1].trim(), v: [] });
    let k = 2 + nA + nD; const freq = +L[k++], nr = +L[k++]; const rates = [];
    for (let i = 0; i < Math.max(1, nr); i++) { const [f, n] = L[k++].split(',').map(Number); rates.push({ f, n }); }
    const sec = (s) => { const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(s); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN; };
    const start = L[k++], trigger = L[k++], type = (L[k++] || 'ASCII').toUpperCase();
    const t0 = (sec(start) - sec(trigger)) * 1000;      // ms, first sample against the trigger
    if (type === 'ASCII') for (const line of fs.readFileSync(base + '.dat', 'latin1').split(/\r?\n/)) {
        if (!line.trim()) continue; const p = line.split(',');
        analog.forEach((c, i) => c.v.push(+p[2 + i] * c.a + c.b)); digital.forEach((c, i) => c.v.push(+p[2 + nA + i]));
    } else if (type === 'BINARY') {
        const b = fs.readFileSync(base + '.dat'), size = 8 + 2 * nA + 2 * Math.ceil(nD / 16);
        for (let o = 0; o + size <= b.length; o += size) {
            analog.forEach((c, i) => c.v.push(b.readInt16LE(o + 8 + 2 * i) * c.a + c.b));
            digital.forEach((c, i) => c.v.push((b.readUInt16LE(o + 8 + 2 * nA + 2 * (i >> 4)) >> (i & 15)) & 1));
        }
    } else throw new Error('reader: ' + type + ' not supported');
    const n = analog[0].v.length, fs1 = rates[0].f;
    return { station: L[0].split(',')[0], device: L[0].split(',')[1], nA, nD, analog, digital, freq, rate: fs1, rates: rates.length, n, t0, trigger, type, time: (i) => t0 + i * 1000 / fs1, index: (ms) => Math.max(0, Math.min(n - 1, Math.round((ms - t0) * fs1 / 1000))) };
}

// value of a channel at one instant in base units (V, A), primary. Causal window: the `cyc` cycles that end at sample k.
function metrics(rec, ch, k, { rmsCyc = 1, fftCyc = 1, view = 'P', centred = false } = {}) {
    const c = rec.analog[ch], u = unitFactor(c.unit), ratio = c.pri && c.sec ? c.pri / c.sec : 1;
    const f = u * (c.ps === view ? 1 : view === 'P' ? ratio : 1 / ratio), N1 = rec.rate / rec.freq;
    const span = (N) => centred ? [k - N / 2, k + N / 2 - 1] : [k - N + 1, k];
    let [a, b] = span(Math.round(N1 * rmsCyc)), sq = 0, n = 0;
    for (let i = Math.max(0, a); i <= Math.min(rec.n - 1, b); i++) { sq += c.v[i] ** 2; n++; }
    const h = spectrum(rec, ch, k, fftCyc, 1, centred);
    return { inst: c.v[k] * f, rms: Math.sqrt(sq / n) * f, mag: h[1].mag * f, ang: h[1].ang };
}
// harmonics 0..H at sample k; the angle is measured from the start of the record
function spectrum(rec, ch, k, cyc = 1, H = 1, centred = false) {
    const v = rec.analog[ch].v, N = Math.round(rec.rate / rec.freq * cyc), a = centred ? k - N / 2 : k - N + 1, out = [];
    for (let h = 0; h <= H; h++) {
        let re = 0, im = 0;
        for (let i = a; i < a + N; i++) { const w = 2 * Math.PI * h * rec.freq * i / rec.rate, x = v[i] || 0; re += x * Math.cos(w); im -= x * Math.sin(w); }
        out.push(h ? { mag: Math.SQRT2 / N * Math.hypot(re, im), ang: Math.atan2(im, re) * 180 / Math.PI } : { mag: re / N, ang: 0 });
    }
    return out;
}
const wrap = (d) => { d = ((d + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; };

// writes a made-up record: channels [{name, unit, pri, sec, ps, a, f(t seconds)}], digitals [{name, f(t)}], times in seconds from the trigger
function write(base, { station = 'TEST SUB', device = 'TESTER', year = 1999, freq = 50, rate = 4000, from = -0.1, to = 0.3, analog, digital = [], stamps = null, format = 'ASCII' }) {
    const T = stamps || Array.from({ length: Math.round((to - from) * rate) }, (_, i) => from + i / rate), two = (x, n = 2) => String(x).padStart(n, '0');
    const at = (s) => { const us = Math.round((36000 + s) * 1e6); return `05/03/2026,${two(Math.floor(us / 3.6e9))}:${two(Math.floor(us / 6e7) % 60)}:${two(Math.floor(us / 1e6) % 60)}.${two(us % 1e6, 6)}`; };
    const a = analog.map(c => c.a || 0.01);
    const cfg = [year === 1991 ? `${station},${device}` : `${station},${device},${year}`, `${analog.length + digital.length},${analog.length}A,${digital.length}D`,
        ...analog.map((c, i) => `${i + 1},${c.name},,,${c.unit},${a[i]},0,0,-99999,99999${year === 1991 ? '' : `,${c.pri || 1},${c.sec || 1},${c.ps || 'P'}`}`),
        ...digital.map((d, i) => year === 1991 ? `${i + 1},${d.name},0` : `${i + 1},${d.name},,,0`),
        String(freq), stamps ? '0' : '1', `${stamps ? 0 : rate},${T.length}`, year === 1991 ? at(T[0]).replace('05/03/2026', '03/05/26') : at(T[0]), year === 1991 ? at(0).replace('05/03/2026', '03/05/26') : at(0), format, ...(year === 1991 ? [] : ['1'])];
    fs.writeFileSync(base + '.cfg', cfg.join('\r\n') + '\r\n');
    fs.writeFileSync(base + '.dat', T.map((t, i) => [i + 1, Math.round((t - T[0]) * 1e6), ...analog.map((c, j) => Math.round(c.f(t) / a[j])), ...digital.map(d => +!!d.f(t))].join(',')).join('\r\n') + '\r\n');
    return base;
}
module.exports = { read, write, metrics, spectrum, unitFactor, wrap };
