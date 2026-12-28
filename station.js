// Station records (DFDR): finds the bays of a multi-bay COMTRADE record and hands one bay at a time to the app.
//
// How it works: a bay becomes a small record of its own (its lines of the CFG and its columns of the DAT, copied without any
// recalculation) and goes through the normal opening of the app, so every feature works on it as on a relay record. The full
// record stays here. A record with one bay never enters this file after the check that it has one bay.
//
// Part 1 (STN_CORE) reads names and samples only and knows nothing of the page, so it can be tested without a browser.
// Part 2 (STN) is the bay bar, the Channel Map and the links to the app. If this file is missing or fails, the app opens
// every record whole, as before.
const STN_CORE = (() => {
    'use strict';
    // ---- Names ----
    // the ways of writing the three phases; the first letter of each is taken as phase A, and so on
    const ALPHA = ['ABC', 'RYB', 'RST', '123', 'UVW'];
    // words that say what a channel measures or where it sits in one device: they never name a bay by themselves
    const ROLE = new Set(('CT CTS PT VT CVT CCVT TC TP I V U AMP AMPS CURRENT VOLTAGE CUR VOLT VOLTS CURR PH PHASE KV LINE OPP SYNC BUS BUSBAR BB FEEDER FDR RMS INST SEC PRI A N IN L '
        + 'HV MV LV TV W1 W2 W3 W4 WDG SIDE W X Y Z S T M MAIN LOCAL LOC PAR CH AI ANALOG AN UD FG FB VI F D G KA REM REMOTE NEUTRAL TERMINAL STAR DIFF DIF RES END').split(' '));
    const MEAS = new Set('RECORDER ROUTING VI IPH VPH IRMS URMS RMS PHS MAGNITUDE MAG TOT VALUE MEAS FUND'.split(' '));
    const SIDE = new Set(['HV', 'MV', 'LV', 'TV', 'W1', 'W2', 'W3', 'PRI', 'SEC']);
    const QTY = new Set('CT PT VT CVT CCVT I V U CURRENT VOLTAGE AMPS AMP PH PHASE VOLT CUR TC TP'.split(' '));
    const PLACE = new Set('LINE BAY FEEDER FDR BUS L F BB BUSBAR T TR ATR'.split(' '));
    // one of several CTs of the same bay
    const SUB = /\b(?:(?:BUS|TIE|MID|MIDDLE|MAIN|CENTRE|CENTER|Q0?\d|CB\s?\d?|52[- ]?\w?)\s*(?:CB|BKR|BREAKER)?\s*CT\d?|CT\s?\d|CORE\s?\d|(?:BUS|TIE|MID)\s?(?:CB|BKR))\b/g;
    const W = 'A-Z0-9\u0400-\u04FF\u00C0-\u024F';   // letters and digits of names, Cyrillic and accented ones too
    const LOOK = { 'А': 'A', 'В': 'B', 'С': 'C' };   // Cyrillic letters that look like the phase letters
    const word = (rx) => new RegExp(`(?<![${W}])(?:${rx})(?![${W}])`, 'g');
    const norm = (s) => String(s || '').toUpperCase().replace(/(^|[^\u0400-\u04FF])([АВС])(?![\u0400-\u04FF])/g, (m, a, b) => a + LOOK[b]).replace(/\([^)]*\)/g, ' ').replace(/\[\s*(\d{2,3})\s*\]/g, ' $1KV ')
        .replace(/[[\]]/g, ' ').replace(/[_./:;|\\>=+-]+/g, ' ').replace(/\s+/g, ' ').trim();
    const level = (s) => { const m = s.match(new RegExp(`(?<![${W}.])(\\d{2,3})\\s?KV(?![${W}])`)); return m ? m[1] : ''; };
    // every way a name can be read as "something with a phase letter": [order, name with # for the phase, alphabet, phase 0-2]
    function phaseKeys(name, unit) {
        const s = norm(name), q = unit === 'A' ? 'I' : '[VUE]', out = [];
        ALPHA.forEach((al, p) => {
            const c = `[${al}]`, nl = `(?<![${W}])`, nr = `(?![${W}])`;
            [[0, `${nl}(${q}\\s?L?)(${c})(?=N?${nr})`], [1, `${nl}(${q}L?)(${c})(?=[${W}]?${nr})`], [2, `(${nl}PH(?:ASE)?\\s?|${nl}L)(${c})${nr}`], [2, `()${nl}(${c})(?=\\s?PH(?:ASE)?${nr})`], [3, `(\\s)(${c})$`], [4, `(?<=[${W}])()(${c})$`]].forEach(([pr, rx]) => {
                if (al === '123' && pr >= 3) return;   // a number at the end is a bay number, not a phase
                for (const m of s.matchAll(new RegExp(rx, 'g'))) { const at = m.index + m[1].length; out.push([pr * 10 + p, s.slice(0, at) + '#' + s.slice(at + 1), al, al.indexOf(m[2])]); }
            });
        });
        return out;
    }
    // three-phase sets of the channels: [{ stem, unit, cc, ix: [a, b, c] }]
    function findSets(an, okSet) {
        const x = sets0(an, okSet), y = sets0(an.map(a => ({ name: a.name, ph: a.ph, cc: '', unit: a.unit })), okSet); return x.length > y.length ? x : y;
    }
    function sets0(an, okSet) {
        const g = new Map(), used = new Set(), out = [], good = (ix) => !okSet || okSet(ix);
        const put = (k, x, i) => { const key = k.join('\u0001'); let e = g.get(key); if (!e) g.set(key, e = { k, v: {} }); if (e.v[x] === undefined) e.v[x] = i; };
        an.forEach((a, i) => {
            if (a.unit !== 'A' && a.unit !== 'V') return; const cc = String(a.cc || '').trim().toUpperCase();
            phaseKeys(a.name, a.unit).forEach(([pr, k, al, x]) => put([pr, k, al, a.unit, cc], x, i));
            const ph = norm(a.ph);
            if (/^([ABCRYSTUVW123]|L[123])$/.test(ph)) { const p = ph.slice(-1), s = norm(a.name), at = s.lastIndexOf(p); ALPHA.forEach((al, q) => { const x = al.indexOf(p); if (x >= 0) put([q - 10, at < 0 ? s : s.slice(0, at) + '#' + s.slice(at + 1), al, a.unit, cc], x, i); }); }
        });
        // three channels in a row whose phase fields say A B C belong together whatever their names are
        for (let i = 0; i + 2 < an.length; i++) {
            const t = [an[i], an[i + 1], an[i + 2]], ph = t.map(a => norm(a.ph).slice(-1)).join('');
            if (!ALPHA.includes(ph) || new Set(t.map(a => a.unit)).size > 1 || (t[0].unit !== 'A' && t[0].unit !== 'V') || [i, i + 1, i + 2].some(k => used.has(k)) || !good([i, i + 1, i + 2])) continue;
            const n = t.map(a => norm(a.name)); let k = 0; while (k < n[0].length && n[1][k] === n[0][k] && n[2][k] === n[0][k]) k++;
            [i, i + 1, i + 2].forEach(q => used.add(q)); out.push({ stem: n[0].slice(0, k) + '#', unit: t[0].unit, cc: t[0].cc || '', ix: [i, i + 1, i + 2], how: 'phase field of the CFG' });
        }
        [...g.values()].map((e, n) => [e, n]).sort((a, b) => a[0].k[0] - b[0].k[0] || a[1] - b[1]).forEach(([e]) => {
            const ix = [e.v[0], e.v[1], e.v[2]]; if (ix.some(i => i === undefined || used.has(i)) || !good(ix)) return;
            ix.forEach(i => used.add(i)); out.push({ stem: e.k[1], unit: e.k[3], cc: e.k[4], ix, how: 'channel names' });
        });
        return out.sort((a, b) => a.ix[0] - b.ix[0]);
    }
    // the bay name inside a channel name whose phase is marked #: { name, named, sub (one of several CTs), side (HV ...) }
    function core(stem) {
        let s = stem.replace(new RegExp(`(?<![${W}])[IVUE]?\\s?L?#N?(?![${W}])|[IVUE]L?#[A-Z0-9]?(?![${W}])|#`, 'g'), ' ');
        const code = /(?<![A-Z0-9])(?![IVULW])[A-Z]\d{2,3}(?![A-Z0-9])/.test(s);   // a bay code such as E01 or =Q12
        s = s.replace(/(?<=[A-Z0-9])(CT|PT|VT|CVT)\b/g, ' $1').replace(/\b[IU]\s?L(?= |$)/g, ' ');
        const sub = s.match(SUB) || []; s = s.replace(SUB, ' ').replace(/([A-Z\u0400-\u04FF])(?=\d{1,2}(?![A-Z0-9]))/g, '$1 ');
        const t = s.split(/\s+/).filter(Boolean).filter(x => !/^\d+\s?KV$/.test(x)), side = t.filter(x => SIDE.has(x));
        const name = t.filter(x => !QTY.has(x) && !SIDE.has(x) && !MEAS.has(x)).map(x => /^\d+$/.test(x) ? x.replace(/^0+(?=\d)/, '') : x);
        const named = code || name.some(x => !ROLE.has(x) && !/^\d+$/.test(x) && x.length > 1) || (name.some(x => ['LINE', 'BUS', 'FEEDER', 'FDR', 'BAY', 'L', 'F', 'BUSBAR', 'BB'].includes(x)) && name.some(x => /^\d+$/.test(x) || /^(I{1,3}|IV)$/.test(x)));
        return { name: name.join(' '), named, sub: sub.map(x => x.trim()).join(' '), side };
    }
    const tokens = (s) => norm(s).replace(/([A-Z\u0400-\u04FF])(?=\d{1,2}(?![A-Z0-9]))/g, '$1 ').split(' ').filter(Boolean).map(x => /^\d+$/.test(x) ? x.replace(/^0+(?=\d)/, '') : x);
    const isBusName = (n) => /(^| )(BUS|BUSBAR|BB)( |$|\d)/.test(n);
    // first guess of the bay type, from whole words only (a place name that contains TR is no transformer)
    function guessType(b) {
        const t = new Set(b.key.replace(/ @.*/, '').split(' ')), has = (...w) => w.some(x => t.has(x));
        if (has('ATR', 'TR', 'TRF', 'TRAFO', 'XFMR', 'TRANSFORMER', 'AT', 'GT', 'GSUT', 'IBT', 'ICT') || b.sides) return 'Transformer';
        if (has('REACTOR', 'SR', 'SHR', 'REACT')) return 'Reactor';
        if (has('CAP', 'CAPACITOR', 'CAPBANK', 'SVC')) return 'Capacitor';
        if (has('BC', 'BUSCOUPLER', 'COUPLER', 'BCP')) return 'Bus Coupler';
        if (has('BS', 'SECTION', 'SECTIONALIZER')) return 'Bus Section';
        if (!b.hasI) return isBusName(b.key) ? 'Bus' : 'Voltage Only';
        return 'Line';
    }
    // the bay name as the record writes it, found again in the first channel name of the bay
    function prettyName(key, raw) {
        const k = key.replace(/ @.*/, ''), lv = (key.match(/ @(.*)/) || [])[1], esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const m = k && raw.toUpperCase().match(new RegExp(k.split(' ').map(x => (/^\d+$/.test(x) ? '0*' : '') + esc(x)).join('[^A-Z0-9\\u0400-\\u04FF]*'))), n = m ? raw.substr(m.index, m[0].length).trim() : k;
        return (n || 'Bay') + (lv && !n.includes(lv) ? ` ${lv} kV` : '');
    }
    // ---- The bays of a record ----
    // an: [{ name, ph, cc, unit: 'A' | 'V' | other }], dg: [{ name }], okSet(ix): false when the signals say that three channels are no set.
    // Result: { level: 'station' | 'offer' | 'single', bays: [{ key, name, type }], ch: [{ bay, ph, why, chk }], dg: [{ bay, why, chk }] }; bay is the
    // place in bays or -1 (not assigned); ph 0-2 for the phases, 'N' for a neutral current or voltage, '' for anything else
    function detect(an, dg, okSet) {
        const S = findSets(an, okSet), ccs = new Set(S.filter(s => s.unit === 'A' && core(norm(s.cc)).name).map(s => s.cc)), useCc = ccs.size >= 2;
        // words that stand in every name (the station name, say) do not tell the bays apart; numbers always stay
        const drop = new Set(); ['A', 'V'].forEach(q => { const t = S.filter(s => s.unit === q).map(s => new Set(core(s.stem).name.split(' '))); if (t.length >= 3) t[0].forEach(w => { if (t.every(x => x.has(w)) && w.length > 1 && !PLACE.has(w) && !/^(\d+|I{1,3}|IV)$/.test(w)) drop.add(w); }); });
        const lvs = new Set(S.map(s => level(s.stem)).filter(Boolean)), map = new Map();
        S.forEach(s => {
            let c = core(s.stem); const short = c.name.split(' ').filter(w => !drop.has(w)).join(' '); let key = short || c.name, named = c.named;
            if (useCc && s.cc) { const k = core(norm(s.cc)); if (k.name) { key = k.name; named = true; s.how = 'circuit field of the CFG'; } }
            const lv = level(s.stem); if (lv && lvs.size > 1) key += ' @' + lv;
            let b = map.get(key); if (!b) map.set(key, b = { key, sets: [], named }); s.sub = c.sub; b.sets.push(s); if (c.side.length) b.sides = true;
        });
        const cnt = (b, u) => b.sets.filter(s => s.unit === u).length;
        // a bus coupler with one CT and the PT of each bus ("BC-1", "BC-1 BB1", "BC-1 BB2") is one bay
        const base = (k) => k.replace(/ (BB|BUS|BUSBAR) ?[A-Z0-9]{1,3}(?= @|$)/, ''), fam = new Map();
        map.forEach((b, k) => { const q = base(k); if (!q || q === k && !map.has(q)) return; if (!fam.has(q)) fam.set(q, []); fam.get(q).push(b); });
        fam.forEach((l, q) => {
            if (l.length < 2 || !l.some(b => b.key !== q) || l.reduce((n, b) => n + cnt(b, 'A'), 0) !== 1 || !core(q.replace(/ @.*/, '')).named) return;
            const m = { key: q, sets: [], named: true, buses: true }; l.forEach(b => { b.sets.forEach(s => { s.sub = s.sub || b.key.replace(/ @.*/, '').slice(q.replace(/ @.*/, '').length).trim(); m.sets.push(s); }); map.delete(b.key); }); map.set(q, m);
        });
        const bays = [...map.values()].sort((a, b) => a.sets[0].ix[0] - b.sets[0].ix[0]), ct = bays.filter(b => cnt(b, 'A'));
        const loose = (b) => !b.named && !/[A-Z\u0400-\u04FF].*\d|\d.*[A-Z\u0400-\u04FF]|[A-Z\u0400-\u04FF]{3}/.test(b.key), odd = ct.filter(loose), anyNamed = ct.some(b => b.named);
        const nN = anyNamed ? ct.length - odd.length : 0, nCt = ct.reduce((n, b) => n + cnt(b, 'A'), 0);
        let lev = nN >= 2 && !odd.length ? 'station' : nN >= 2 || ct.length >= 3 || nCt >= 3 ? 'offer' : 'single';
        if (lev === 'single' && !S.length && an.filter(a => a.unit === 'A' || a.unit === 'V').length >= 9) lev = 'offer';
        // the result, channel by channel
        const ch = an.map(() => ({ bay: -1, ph: '', why: '', chk: false })), out = bays.map(b => ({ key: b.key, name: b.key ? prettyName(b.key, useCc && b.sets[0].cc && core(norm(b.sets[0].cc)).name === b.key.replace(/ @.*/, '') ? b.sets[0].cc : an[b.sets[0].ix[0]].name) : 'Unnamed', hasI: cnt(b, 'A') > 0, sides: b.sides, type: '' }));
        bays.forEach((b, n) => { out[n].type = guessType({ key: b.key, hasI: out[n].hasI, sides: b.sides }); b.sets.forEach(s => s.ix.forEach((i, p) => { ch[i] = { bay: n, ph: p, why: 'Three-phase set, from the ' + s.how, chk: loose(b), sub: s.sub }; })); });
        { const seen = new Map(); out.forEach(b => { const k = b.name.toUpperCase(), c = (seen.get(k) || 0) + 1; seen.set(k, c); if (c > 1) b.name += ` (${c})`; }); }
        const bt = out.map((b, n) => ({ n, lv: (b.key.match(/ @(.*)/) || [])[1] || '', t: b.key.replace(/ @.*/, '').split(' ').filter(Boolean) })).filter(b => b.t.length && !loose(bays[b.n]));
        // which bay a single name belongs to: the bay whose name it contains (the longest one), then one it abbreviates, then a number
        const place = (name) => {
            const t = tokens(name), lv = level(norm(name)), at = (b, eq) => { for (let i = 0; i + b.t.length <= t.length; i++) if (b.t.every((w, j) => eq(w, t[i + j]))) return true; return false; };
            const okLv = (b) => !lv || !b.lv || lv === b.lv, pick = (l) => { l.sort((a, b) => b.t.join('').length - a.t.join('').length || (lv ? (b.lv === lv) - (a.lv === lv) : 0)); return l.length && (l.length === 1 || l[0].t.join(' ') !== l[1].t.join(' ')) ? l[0] : null; };
            let b = pick(bt.filter(x => okLv(x) && at(x, (a, c) => a === c))); if (b) return { bay: b.n, why: 'The name contains the bay name', chk: false };
            const part = (a, c) => a === c || (/[^\d]/.test(a) && a.length >= 2 && /[^\d]/.test(c) && c.length >= 2 && (c.startsWith(a) || a.startsWith(c)));
            let l = bt.filter(x => okLv(x) && x.t.some(w => /^\d+$/.test(w)) && at(x, part)); if (l.length === 1) return { bay: l[0].n, why: 'The name looks like a longer or shorter form of the bay name', chk: true };
            const num = new Set((norm(name).match(/\d{3,}(?!\s?KV)/g) || [])); l = bt.filter(x => x.t.some(w => num.has((w.match(/^\d{3,}/) || [])[0]))); if (num.size && l.length === 1) return { bay: l[0].n, why: 'Only the number agrees', chk: true };
            return null;
        };
        an.forEach((a, i) => {
            if (ch[i].bay >= 0) return; const s = norm(a.name), neu = (a.unit === 'A' || a.unit === 'V') && (/(^| )(I|V|U)\s?(N|G|E|0|R|RES)( |$)|(^| )3 ?[IVU] ?0( |$)|NEUTRAL|RESID|(^| )[IVU]N/.test(s) || /^(N|G|E)$/.test(norm(a.ph))) && !/MAGNITUDE| SEQ/.test(s);
            const p = place(a.name) || (useCc && a.cc && place(a.cc)); if (p) { ch[i] = Object.assign(p, { ph: neu ? 'N' : '' }); return; }
            if (neu && i && ch[i - 1].bay >= 0 && an[i - 1].unit === a.unit && !/SPARE/.test(s)) { ch[i] = { bay: ch[i - 1].bay, ph: 'N', why: 'Stands right after the phases of this bay', chk: true }; }
        });
        return { level: lev, bays: out, ch, dg: (dg || []).map(d => place(d.name) || { bay: -1, why: 'No bay name found', chk: false }), nSets: S.length };
    }
    // the place in list of the bay that is l[b]: the same name, else the only one whose name is a shorter or longer form of it ("NORTH-2" and
    // "NORTHGATE-2", often so in the fast and the slow record of one recorder). The numbers must agree. -1 when there is none.
    function bayLike(l, b, list) {
        const me = l[b]; if (!me) return -1; const same = (p, q) => norm(p.name) === norm(q.name) || p.key === q.key;
        let i = list.findIndex(z => norm(z.name) === norm(me.name)); if (i < 0) i = list.findIndex(z => z.key === me.key); if (i >= 0) return i;
        const parts = (z) => ({ t: z.key.replace(/ @.*/, '').split(' ').filter(Boolean), lv: (z.key.match(/ @(.*)/) || [])[1] || '' });
        const word = (p, q) => p === q || (/^\D{2,}$/.test(p) && /^\D{2,}$/.test(q) && (p.startsWith(q) || q.startsWith(p)));
        const near = (p, q) => { const x = parts(p), y = parts(q); return x.t.some(w => /^\d+$/.test(w)) && x.t.length === y.t.length && (!x.lv || !y.lv || x.lv === y.lv) && x.t.every((w, k) => word(w, y.t[k])); };
        const only = (p, from, to) => { const c = to.map((z, k) => k).filter(k => near(p, to[k]) && !from.some(o => o !== p && same(o, to[k]))); return c.length === 1 ? c[0] : -1; };
        i = only(me, l, list); return i >= 0 && only(list[i], list, l) === b ? i : -1;
    }
    // the three-phase sets of one bay from its channel list (also after a change by hand): the first A, B and C of a unit form set 1, and so on
    function baySets(map, an, bay) {
        const out = []; ['A', 'V'].forEach(u => { const p = [[], [], []], N = []; an.forEach((a, i) => { const c = map.ch[i]; if (c.bay !== bay || a.unit !== u) return; if (c.ph === 'N') N.push(i); else if (c.ph !== '' && p[c.ph]) p[c.ph].push(i); }); for (let k = 0; k < Math.min(p[0].length, p[1].length, p[2].length); k++) out.push({ unit: u, ix: [p[0][k], p[1][k], p[2][k]], n: N[k] === undefined ? -1 : N[k], sub: map.ch[p[0][k]].sub || '' }); });
        return out;
    }
    // ---- Files ----
    const lines = (cfg) => cfg.split('\n').map(l => l.trim());
    const unitOf = (u) => { u = String(u || '').replace(/\s|[[\]()]/g, ''); return /^[kKmMµu]?A$/i.test(u) || /^amp/i.test(u) || /^[кмМ]?А$/.test(u) ? 'A' : /^[kKmM]?V$/i.test(u) || /^volts?$/i.test(u) || /^[кмМ]?В$/.test(u) ? 'V' : u; };
    const unitMult = (u) => { u = String(u || '').replace(/\s|[[\]()]/g, ''); return /^m[AaVv]$/.test(u) ? 1e-3 : /^[kк]/i.test(u) && u.length > 1 ? 1e3 : /^[MМ]/.test(u) && u.length > 1 ? 1e6 : 1; };
    // what is needed of the CFG; null when it is not a plain COMTRADE CFG (the app then opens the record itself and says what is wrong)
    function readCfg(cfg) {
        const L = lines(cfg), c = (L[1] || '').split(','), nA = parseInt((c[1] || '').replace(/\D/g, '')), nD = parseInt((c[2] || '').replace(/\D/g, '')); if (!(nA > 0) || !(nD >= 0) || L.length < nA + nD + 5) return null;
        const an = [], dg = []; for (let i = 0; i < nA; i++) { const p = L[2 + i].split(','); if (p.length < 5) return null; const pri = parseFloat(p[10]) || 1, sec = parseFloat(p[11]) || 1; an.push({ name: (p[1] || '').trim(), ph: (p[2] || '').trim(), cc: (p[3] || '').trim(), unit: unitOf(p[4]), a: (parseFloat(p[5]) || 0) * unitMult(p[4]), b: (parseFloat(p[6]) || 0) * unitMult(p[4]), pri, sec, ps: (p[12] || 'S').trim().toUpperCase() }); }
        for (let i = 0; i < nD; i++) dg.push({ name: ((L[2 + nA + i] || '').split(',')[1] || '').trim() });
        const at = 2 + nA + nD, lf = parseFloat(L[at]), nr = Math.max(parseInt(L[at + 1]) || 0, 1), rate = parseFloat((L[at + 2] || '').split(',')[0]) || 0, ft = (L[at + 2 + nr + 2] || '').trim().toUpperCase();
        const h = L[0].split(','), dev = h.length > 2 ? h[h.length - 2] : h[1] || '';
        const rates = []; for (let k = 0; k < nr; k++) { const p = (L[at + 2 + k] || '').split(','); rates.push([parseFloat(p[0]) || 0, parseInt(p[1]) || 0]); }
        return { L, nA, nD, an, dg, rates, mult: parseFloat(L[at + 2 + nr + 3]) || 1, lf: lf > 0 && lf < 1000 ? lf : 50, rate: (parseInt(L[at + 1]) || 0) <= 1 ? rate : 0, ft: ['ASCII', 'BINARY', 'BINARY32', 'FLOAT32'].includes(ft) ? ft : L.some(l => l.toUpperCase() === 'BINARY') ? 'BINARY' : 'ASCII', station: h[0].trim(), device: dev.trim() };
    }
    const rowBytes = (c) => 8 + c.nA * (c.ft === 'BINARY' ? 2 : 4) + 2 * Math.ceil(c.nD / 16);
    const textRows = (dat) => new TextDecoder('utf-8').decode(dat).split('\n').filter(l => l.trim().length > 0);
    // the samples of an ASCII DAT as numbers: { n, no, st, an, dg (one bit for each state) }, the same values as parseInt / parseFloat give for the text, in about
    // half of its size or less. A bay is made of it without a copy. null when the text holds something that would not come out the same (it is then used as it is)
    function pack(c, dat) {
        const B = new Uint8Array(dat), nA = c.nA, nD = c.nD, end = B.length, P10 = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15], utf = new TextDecoder('utf-8'); let text = null;   // the file as one string, made only when a number has to be read by parseFloat (1.2E+3)
        const word = (a, b) => { for (let i = a; i < b; i++) if (B[i] > 127) return utf.decode(B.subarray(a, b)); if (text === null) text = new TextDecoder('latin1').decode(B); return text.slice(a, b); };
        let rows = 1; for (let i = 0; i < end; i++) if (B[i] === 10) rows++;
        const no = new Float64Array(rows), st = new Float64Array(rows), an = c.an.map(() => new Float64Array(rows)), dg = c.dg.map(() => new Uint8Array((rows + 7) >> 3)), V = new Float64Array(nA + 2); let i = end > 2 && B[0] === 0xEF && B[1] === 0xBB && B[2] === 0xBF ? 3 : 0, n = 0, cutShort = false;
        while (i < end) {
            let f = 0, blank = true, more = true;
            while (more) {   // one field: spaces, sign, digits with one point, spaces; anything else is read by parseFloat
                const from = i; let ch = i < end ? B[i] : 10; while (ch === 32 || ch === 9 || ch === 13) ch = ++i < end ? B[i] : 10;
                let neg = false, m = 0, d = 0, pt = -1; if (ch === 45 || ch === 43) { neg = ch === 45; ch = ++i < end ? B[i] : 10; }
                for (; ; ch = ++i < end ? B[i] : 10) { if (ch >= 48 && ch <= 57) { m = m * 10 + ch - 48; d++; } else if (ch === 46 && pt < 0) pt = d; else break; }
                while (ch === 32 || ch === 9 || ch === 13) ch = ++i < end ? B[i] : 10;
                let v; if ((ch === 44 || ch === 10) && d > 0 && d < 16) { v = pt < 0 ? m : m / P10[d - pt]; if (neg) v = -v; if (pt >= 0 && (f === 0 || f >= nA + 2)) v = Math.trunc(v); blank = false; }
                else { while (ch !== 44 && ch !== 10) ch = ++i < end ? B[i] : 10; const w = word(from, i); if (w.trim()) blank = false; v = f === 0 || f >= nA + 2 ? parseInt(w) : parseFloat(w); }
                if (ch === 44) blank = false;
                if (f < nA + 2) V[f] = v; else if (f < nA + 2 + nD && v) { if (v !== 1) return null; dg[f - nA - 2][n >> 3] |= 1 << (n & 7); }
                f++; more = ch === 44; i++;
            }
            if (blank) continue; if (f < nA + 2) { cutShort = true; continue; } if (cutShort) return null;   // a short line at the end is left out, one in between is not usual
            no[n] = V[0]; st[n] = V[1]; for (let k = 0; k < nA; k++) an[k][n] = V[k + 2]; n++;
        }
        const small = (x) => { for (let k = 0; k < n; k++) if (Math.fround(x[k]) !== x[k] && x[k] === x[k]) return x.slice(0, n); return Float32Array.from(x.subarray(0, n)); };   // 4 bytes for a value where that is exact, else 8
        return { n, no: no.slice(0, n), st: st.slice(0, n), an: an.map(small), dg: dg.map(x => x.slice(0, (n + 7) >> 3)) };
    }
    const compact = (c, dat) => c && c.ft === 'ASCII' && dat && !dat.an && pack(c, dat) || dat;
    // all analog samples as typed columns (values in A, V ... as recorded, primary or secondary); digital change points on demand
    function readColumns(c, dat) {
        const nA = c.nA; let n, col, bit, span, stamp;
        dat = compact(c, dat);
        if (dat.an) {
            n = dat.n; col = c.an.map((a, i) => { const x = dat.an[i], o = new Float32Array(n); for (let k = 0; k < n; k++) o[k] = x[k] * a.a + a.b; return o; }); bit = (d, k) => (dat.dg[d][k >> 3] >> (k & 7)) & 1; stamp = (k) => dat.st[k]; span = n > 1 ? stamp(n - 1) - stamp(0) : 0;
        } else if (c.ft === 'ASCII') {
            const R = textRows(dat).map(l => l.split(',')).filter(p => p.length >= nA + 2); n = R.length;
            col = c.an.map((a, i) => { const o = new Float32Array(n); for (let k = 0; k < n; k++) o[k] = parseFloat(R[k][2 + i]) * a.a + a.b; return o; }); bit = (d, k) => parseInt(R[k][2 + nA + d]) || 0; stamp = (k) => parseFloat(R[k][1]); span = n > 1 ? stamp(n - 1) - stamp(0) : 0;
        } else {
            const dv = new DataView(dat), rb = rowBytes(c), w = c.ft === 'BINARY' ? 2 : 4; n = Math.floor(dv.byteLength / rb);
            col = c.an.map((a, i) => { const o = new Float32Array(n); for (let k = 0, p = 8 + i * w; k < n; k++, p += rb) { const v = c.ft === 'BINARY' ? dv.getInt16(p, true) : c.ft === 'BINARY32' ? dv.getInt32(p, true) : dv.getFloat32(p, true); o[k] = (c.ft === 'BINARY' && v === -32768) || (c.ft === 'BINARY32' && v === -2147483648) ? NaN : v * a.a + a.b; } return o; });
            const dp = 8 + nA * w; bit = (d, k) => (dv.getUint16(k * rb + dp + 2 * (d >> 4), true) >> (d & 15)) & 1; stamp = (k) => dv.getUint32(k * rb + 4, true); span = n > 1 ? stamp(n - 1) - stamp(0) : 0;
        }
        // the digital channels that change in the record: the sample of the first change, or -1 (the last samples are left out, recorders fill them)
        const changed = () => c.dg.map((x, d) => { const v = bit(d, 0); for (let k = 1; k < n - 3; k++) if (bit(d, k) !== v) return k; return -1; });
        // seconds from the first sample
        const time = (k) => { if (c.rates.some(x => !(x[0] > 0))) return (stamp(k) - stamp(0)) * c.mult / 1e6; let t = 0, from = 0; for (let i = 0; i < c.rates.length; i++) { const [f, e] = c.rates[i]; if (k < e || i === c.rates.length - 1) return t + (k - from) / f; t += (e - from) / f; from = e; } return t; };
        return { n, col, bit, time, changed, rate: c.rate || (span > 0 ? (n - 1) / span * 1e6 : 0) };
    }
    // a record of its own with the analog channels ai and the digital channels di of the full record, in that order: lines and samples are copied as they are
    function cut(c, dat, ai, di, title) {
        const nA = c.nA, L = c.L, renum = (l, k) => l.replace(/^[^,]*/, String(k + 1)), out = [L[0], `${ai.length + di.length},${ai.length}A,${di.length}D`].concat(ai.map((i, k) => renum(L[2 + i], k)), di.map((i, k) => renum(L[2 + nA + i], k)), L.slice(2 + nA + c.nD));
        let buf;
        if (dat.an) buf = { n: dat.n, no: dat.no, st: dat.st, an: ai.map(i => dat.an[i]), dg: di.map(i => dat.dg[i]) };
        else if (c.ft === 'ASCII') buf = new TextEncoder().encode(textRows(dat).map(l => l.split(',').map(x => x.trim())).filter(p => p.length >= nA + 2).map(p => [p[0], p[1]].concat(ai.map(i => p[2 + i]), di.map(i => p[2 + nA + i] || '0')).join(',')).join('\r\n') + '\r\n').buffer;
        else {
            const w = c.ft === 'BINARY' ? 2 : 4, rb = rowBytes(c), src = new Uint8Array(dat), sv = new DataView(dat), n = Math.floor(src.length / rb), nw = Math.ceil(di.length / 16), ro = 8 + ai.length * w + 2 * nw, dst = new Uint8Array(n * ro), dv = new DataView(dst.buffer), dp = 8 + nA * w;
            for (let k = 0; k < n; k++) {
                const p = k * rb, q = k * ro; for (let j = 0; j < 8; j++) dst[q + j] = src[p + j];
                for (let x = 0; x < ai.length; x++) { const from = p + 8 + ai[x] * w, to = q + 8 + x * w; for (let j = 0; j < w; j++) dst[to + j] = src[from + j]; }
                for (let y = 0; y < nw; y++) { let v = 0; for (let z = 0; z < 16 && y * 16 + z < di.length; z++) { const d = di[y * 16 + z]; if ((sv.getUint16(p + dp + 2 * (d >> 4), true) >> (d & 15)) & 1) v |= 1 << z; } dv.setUint16(q + 8 + ai.length * w + 2 * y, v, true); }
            }
            buf = dst.buffer;
        }
        return { cfg: out.join('\r\n'), dat: buf };
    }
    // ---- Signals ----
    // a waveform changes its sign twice in every cycle; a calculated value (RMS, magnitude) stays on one side of zero. true: calculated value,
    // false: waveform, null: nothing to go by (no signal). The last samples are left out, recorders fill them.
    function isMeasured(x, spc) {
        const n = Math.max(0, x.length - Math.max(3, Math.round(x.length * 0.02))); if (n < 20) return null;
        let mx = 0, neg = 0; for (let k = 0; k < n; k++) { const v = Math.abs(x[k]); if (v > mx && v < 1e30) mx = v; } if (!(mx > 0)) return null;
        let s = 0, turns = 0; for (let k = 0; k < n; k++) { const v = x[k]; if (v < -0.05 * mx) neg++; const t = v > 0.1 * mx ? 1 : v < -0.1 * mx ? -1 : 0; if (t && t !== s) { if (s) turns++; s = t; } }
        return neg < 0.01 * n && turns <= 2;
    }
    // a record that holds calculated values instead of waveforms: nearly all of its current and voltage channels are of that kind
    function isSlow(units, cols, names) {
        let m = 0, w = 0, dead = 0; units.forEach((u, i) => { if (u !== 'A' && u !== 'V') return; const r = isMeasured(cols[i]); if (r === null) dead++; else if (r) m++; else w++; });
        return m >= 3 && m >= 9 * w;
    }
    // one-cycle phasor (rms) at the start of the record, before the disturbance
    function phasor0(x, N, f) { let re = 0, im = 0; for (let k = 0; k < N; k++) { const t = 2 * Math.PI * k / N; re += x[k] * Math.cos(t); im -= x[k] * Math.sin(t); } return [re * Math.SQRT2 / N, im * Math.SQRT2 / N]; }
    // false when three channels carry real signals that are clearly no three-phase set (three bays with one current each, named 1, 2, 3)
    function setCheck(c, cols, slow) {
        const N = c.rate > 0 ? Math.round(c.rate / c.lf) : 0;
        return (ix) => {
            if (slow || N < 8 || cols[ix[0]].length < 2 * N) return true; const p = ix.map(i => phasor0(cols[i], N)), m = p.map(q => Math.hypot(q[0], q[1])), mx = Math.max(...m), a = c.an[ix[0]], rated = a.ps === 'P' ? a.pri : a.sec;
            if (!(mx > 0) || (rated > 1 && mx < 0.03 * rated) || Math.min(...m) < 0.5 * mx) return true;   // hardly any signal, or not balanced before the fault: the names decide
            const d = (i, j) => { let x = (Math.atan2(p[j][1], p[j][0]) - Math.atan2(p[i][1], p[i][0])) * 180 / Math.PI; while (x > 180) x -= 360; while (x < -180) x += 360; return Math.abs(x); };
            return !(d(0, 1) < 30 && d(1, 2) < 30 && d(0, 2) < 30);
        };
    }
    // rms of a set over time, largest phase, one value every quarter cycle: { t0: index step, v: [] }
    function setTrend(cols, ix, N, slow) {
        const n = cols[ix[0]].length, st = slow ? 1 : Math.max(1, Math.round(N / 4)), mx = [], mn = [], end = n - (slow ? 3 : Math.max(2, Math.round(N / 8)));
        for (let e = slow ? 0 : N - 1; e < end; e += st) { let a = 0, b = Infinity; for (const i of ix) { const x = cols[i]; let v; if (slow) v = Math.abs(x[e]); else { let s = 0; for (let k = e - N + 1; k <= e; k++) s += x[k] * x[k]; v = Math.sqrt(s / N); } if (!(v < 1e30)) v = 0; if (v > a) a = v; if (v < b) b = v; } mx.push(a); mn.push(b); }
        return { st, first: slow ? 0 : N - 1, mx, mn };
    }
    // ---- What happened in each bay ----
    const TRIP = /trip|trp/i, NOTRIP = /block|blk|recv|rx\b|fail|coil|superv|health|\btcs\b|circuit/i, CB = /(cb|52|brk|breaker|bkr).*(open|opn|off|clos|cls)|(open|clos).*(cb|breaker|bkr)/i, NOCB = /cmd|command|spring|ready|fail|mcb|not/i;
    // one entry per bay: currents and voltages in primary values, the bay's own trip and breaker signals; and the voltage sets of the record
    function survey(c, k, map, slow) {
        const N = slow ? 1 : Math.max(4, Math.round((k.rate || 1000) / c.lf)), chg = k.changed(), kStart = slow ? -1 : findStart(c, k, map, N), tStart = kStart > 0 ? k.time(kStart) : 0, vsets = [], ang = {};
        const bays = map.bays.map((b, n) => {
            const o = { inMax: 0, dir: '', tTrip: null, tCb: null, load: 0, max: 0, rated: 0, vPre: 0, vMin: 0, iLive: false, trip: [], cb: [], nTrip: 0, nCb: 0, nChg: 0, cores: false, score: 0, change: 0 }, iPh = []; let ratio = 1, dip = 0;
            baySets(map, c.an, n).forEach((s, q) => {
                const a = c.an[s.ix[0]], f = a.ps === 'P' ? 1 : a.pri / a.sec; if (k.n < 2 * N) return; const t = setTrend(k.col, s.ix, N, slow); if (!t.mx.length) return;
                const m = Math.min(t.mx.length, slow ? 10 : 1), pre = t.mx.slice(0, m).sort((x, y) => x - y)[m >> 1] * f, preMin = t.mn.slice(0, m).sort((x, y) => x - y)[m >> 1] * f, hi = t.mx.reduce((x, y) => y > x ? y : x, 0) * f, lo = t.mn.reduce((x, y) => y < x ? y : x, Infinity) * f;
                if (s.unit === 'A') {
                    const rated = a.pri > 1 ? a.pri : 0; o.rated = Math.max(o.rated, rated); if (hi > o.max) { o.max = hi; o.load = pre; } if (hi > (rated ? 0.01 * rated : 1)) o.iLive = true;
                    ratio = Math.max(ratio, hi / Math.max(pre, 0.05 * rated, 1e-6)); if (hi > (rated ? 0.02 * rated : 1)) o.change = Math.max(o.change, Math.abs(hi - pre) / Math.max(pre, 0.05 * rated, 1e-6), pre > 0.05 * rated ? (pre - lo) / pre - (pre - preMin) / pre : 0);
                    if (!slow) { let q2 = 0; const st = Math.max(1, N >> 2); for (let e = N - 1; e < k.n - 4; e += st) { let a2 = 0; for (let j = e - N + 1; j <= e; j++) { const v = k.col[s.ix[0]][j] + k.col[s.ix[1]][j] + k.col[s.ix[2]][j]; a2 += v * v; } if (a2 > q2) q2 = a2; } o.inMax = Math.max(o.inMax, Math.sqrt(q2 / N) * f); }
                    if (!slow) iPh.push(s.ix.map(i => phasor0(k.col[i], N).map(x => x * f)));
                } else {
                    // the voltage level: from the name, else the nearest usual level to the measured voltage (within 20 %), phase to earth
                    const name = level(norm(c.an[s.ix[0]].name)), kv = pre * Math.sqrt(3) / 1000, std = [11, 20, 33, 66, 110, 132, 220, 230, 330, 345, 400, 500, 765].reduce((x, y) => Math.abs(y - kv) < Math.abs(x - kv) ? y : x), known = name ? parseInt(name) : Math.abs(std - kv) < 0.2 * std ? std : 0;
                    const live = pre > 0.1 * (known * 1000 / Math.sqrt(3) || Infinity) || (!known && pre > 1000), v = { bay: n, q, ix: s.ix, n: s.n, sub: s.sub, lv: known, live, pre: +pre.toPrecision(6), ang: slow ? null : Math.atan2(...phasor0(k.col[s.ix[0]], N).reverse()) * 180 / Math.PI };
                    vsets.push(v); if (live) { if (pre > o.vPre) o.vPre = pre; const d = 1 - lo / pre; if (d > dip) { dip = d; o.vMin = lo; } o.change = Math.max(o.change, d - (1 - preMin / pre), hi / pre - 1); }
                }
            });
            if (iPh.length > 1) { const [x, y] = iPh, mg = Math.hypot(...x[0]); o.cores = mg > 0.03 * (o.rated || 1) && x.every((p, j) => Math.hypot(p[0] - y[j][0], p[1] - y[j][1]) < 0.03 * Math.hypot(...p)); o.nCt = iPh.length; }
            c.dg.forEach((d, i) => { if (map.dg[i].bay !== n) return; const t = TRIP.test(d.name) && !NOTRIP.test(d.name), b = CB.test(d.name) && !NOCB.test(d.name); if (t) o.nTrip++; if (b) o.nCb++; if (chg[i] < 0) return; o.nChg++; const at = (k.time(chg[i]) - tStart) * 1000; if (t) { o.trip.push(d.name); o.tTrip = o.tTrip === null ? at : Math.min(o.tTrip, at); } else if (b) { o.cb.push(d.name); o.tCb = o.tCb === null ? at : Math.min(o.tCb, at); } });
            o.ratio = +ratio.toPrecision(4); o.dip = +Math.max(0, dip).toPrecision(4);
            // a fault of this bay: its own trip or breaker signal worked, or its current rose far above the load (more is asked when the trip signals of the bay are recorded and none worked, and in a slow record, which has no direction)
            o.fault = o.trip.length > 0 || (o.cb.length > 0 && o.iLive) || ratio >= (o.nTrip || slow ? 5 : 2); o.disturbed = o.change > 0.1 || o.trip.length + o.cb.length > 0; o.score = (o.trip.length ? 20 : 0) + (o.cb.length && o.iLive ? 5 : 0) + Math.min(ratio - 1, 15) + dip; return o;
        });
        const sv = { bays, vsets, start: kStart }; if (kStart > 0) map.bays.forEach((b, n) => { bays[n].dir = direction(c, k, map, sv, n, N); });
        // current alone does not make the bay the faulted one when it came out of the bay (it fed the fault) or when the bay only joins two buses
        bays.forEach((o, n) => { if (o.fault && !o.trip.length && !(o.cb.length && o.iLive) && (o.dir === 'reverse' || /Coupler|Section/.test(map.bays[n].type))) o.fault = false; });
        return sv;
    }
    // the sample where the disturbance starts: the first change against the cycle before, in the voltages (else in the currents); -1: none found
    function findStart(c, k, map, N) {
        const first = (u) => {
            let best = -1; map.bays.forEach((b, n) => baySets(map, c.an, n).forEach(s => { if (s.unit !== u) return; s.ix.forEach(i => {
                const x = k.col[i], a = c.an[i]; let pk = 0; for (let j = 0; j < N && j < k.n; j++) pk = Math.max(pk, Math.abs(x[j]));
                const df = []; for (let j = N; j < 2 * N && j < k.n; j++) df.push(Math.abs(x[j] - x[j - N])); const noise = df.sort((p, q) => p - q)[Math.floor(df.length * 0.9)] || 0;   // not the largest: the first samples of a record can be wrong
                const rated = (a.ps === 'P' ? a.pri : a.sec) * (u === 'V' ? 1 / Math.sqrt(3) : 1); if (u === 'V' ? pk < (rated > 1 ? 0.2 * rated : 1) : !(pk > 0)) return; const thr = u === 'V' ? Math.max(4 * noise, 0.04 * pk) : Math.max(4 * noise, 0.3 * pk, 0.05 * rated);
                for (let j = 2 * N, run = 0; j < k.n - 3 && (best < 0 || j < best + 3); j++) { run = Math.abs(x[j] - x[j - N]) > thr ? run + 1 : 0; if (run === 3) { best = best < 0 ? j - 2 : Math.min(best, j - 2); break; } }
            }); })); return best;
        };
        const v = first('V'); return v >= 0 ? v : first('A');
    }
    // the direction of the fault seen from a bay: the change of the positive-sequence voltage against that of the current. A fault ahead (into
    // the bay) gives minus the source impedance, a fault behind gives plus the impedance of the bay. CTs count as pointing into the bay.
    function direction(c, k, map, sv, bay, N) {
        const I = baySets(map, c.an, bay).filter(s => s.unit === 'A'), v = pickVoltage(sv, map, bay, 'auto').sets[0]; if (!I.length || !v || !v.live || !sv.bays[bay].iLive || /Coupler|Section/.test(map.bays[bay].type) || (I.length > 1 && !sv.bays[bay].cores)) return '';
        const ka = sv.start - N - 2, kb = ka + 2 * N; if (ka < 0 || kb + N > k.n) return ''; const w = Math.sqrt(3) / 2, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], arg = (a) => Math.atan2(a[1], a[0]);
        const seq = (ix, at, q) => { const p = ix.map(i => phasor0(k.col[i].subarray(at, at + N), N)), b = mul(p[1], [-0.5, q * w]), d = mul(p[2], [-0.5, -q * w]); return [(p[0][0] + b[0] + d[0]) / 3, (p[0][1] + b[1] + d[1]) / 3]; };
        const q = Math.hypot(...seq(v.ix, ka, 1)) >= Math.hypot(...seq(v.ix, ka, -1)) ? 1 : -1, V0 = seq(v.ix, ka, q), I0 = seq(I[0].ix, ka, q), turn = ka >= N ? arg(mul(V0, seq(v.ix, ka - N, q).map((x, i) => i ? -x : x))) : 0, back = [Math.cos(2 * turn), -Math.sin(2 * turn)];
        const dV = mul(seq(v.ix, kb, q), back).map((x, i) => x - V0[i]), dI = mul(seq(I[0].ix, kb, q), back).map((x, i) => x - I0[i]), a = c.an[I[0].ix[0]], rated = a.ps === 'P' ? a.pri : a.sec;
        if (Math.hypot(...dV) < 0.01 * Math.hypot(...V0) || Math.hypot(...dI) < Math.max(rated > 1 ? 0.02 * rated : 0, 0.03 * Math.hypot(...I0))) return '';
        let g = (arg(dV) - arg(dI)) * 180 / Math.PI; while (g > 180) g -= 360; while (g <= -180) g += 360; return g > 10 && g < 150 ? 'reverse' : g > -170 && g < -30 ? 'forward' : '';
    }
    // for the overview: the highest phase current and the lowest phase voltage of each bay over time, and every change of the digital signals
    function overview(c, k, map, sv, slow) {
        const N = slow ? 1 : Math.max(4, Math.round((k.rate || 1000) / c.lf)), curves = map.bays.map((b, n) => {
            const o = { I: null, V: null }, l = baySets(map, c.an, n); ['A', 'V'].forEach(u => { const s = l.find(x => x.unit === u); if (!s || k.n < 2 * N) return; const a = c.an[s.ix[0]], f = a.ps === 'P' ? 1 : a.pri / a.sec, t = setTrend(k.col, s.ix, N, slow), m = u === 'A' ? t.mx : t.mn; o[u === 'A' ? 'I' : 'V'] = m.map((v, i) => [k.time(t.first + i * t.st), v * f]); }); return o; });
        const ev = []; for (let d = 0; d < c.nD; d++) { let v = k.bit(d, 0), m = 0; for (let j = 1; j < k.n - 3 && m < 200; j++) { const w = k.bit(d, j); if (w !== v) { v = w; m++; const nm = c.dg[d].name; ev.push({ t: k.time(j), d, to: v, key: TRIP.test(nm) && !NOTRIP.test(nm) ? 'trip' : CB.test(nm) && !NOCB.test(nm) ? 'cb' : '' }); } } }
        // the frequency of a slow record: the first channel in Hz with a usual value
        const fi = slow ? c.an.findIndex((a, i) => /^hz$/i.test(a.unit) && k.n > 6 && Math.abs(k.col[i][k.n >> 1] / c.lf - 1) < 0.2) : -1, hz = fi < 0 ? null : Array.from({ length: k.n - 3 }, (x, j) => [k.time(j), k.col[fi][j]]).filter(q => Math.abs(q[1] / c.lf - 1) < 0.2);
        ev.sort((a, b) => a.t - b.t || a.d - b.d); return { hz, curves, ev, start: sv.start > 0 ? k.time(sv.start) : null };
    }
    // the voltage of a bay: its own PT, else a bus PT of the same level, else another bay's. want: 'auto', 'own', 'none' or the place in vsets.
    // Result: { sets: [vsets], how, chk: true when the user should check it }
    function pickVoltage(sv, map, bay, want) {
        const all = sv.vsets.map((v, i) => Object.assign({ i }, v)), own = all.filter(v => v.bay === bay), nm = (v) => map.bays[v.bay].name + (v.sub ? ' ' + v.sub : ''); all.forEach(v => { v.name = nm(v); });
        if (want === 'none') return { sets: [], how: 'none', chk: false };
        if (typeof want === 'number' && all[want]) return { sets: [all[want]], how: 'chosen', chk: false };
        if (own.length && (want === 'own' || own.some(v => v.live))) return { sets: own, how: 'own', chk: false };
        const live = all.filter(v => v.live && v.bay !== bay); if (!live.length) return { sets: own, how: own.length ? 'own' : 'none', chk: false };
        const lvN = parseInt((map.bays[bay].key.match(/ @(\d+)/) || [])[1]) || (own[0] && own[0].lv) || 0, lvs = new Set(live.map(v => v.lv)), one = lvs.size === 1 && !lvs.has(0);
        const pool = lvN ? live.filter(v => v.lv === lvN) : live; if (!pool.length) return { sets: own, how: own.length ? 'own' : 'none', chk: false };
        const top = Math.max(...pool.map(v => v.lv)), isBus = (v) => map.bays[v.bay].type === 'Bus' ? 3 : /bus|\bbb/i.test(v.name) || /Coupler|Section/.test(map.bays[v.bay].type) ? 2 : 1;
        pool.sort((a, b) => (b.lv === top) - (a.lv === top) || isBus(b) - isBus(a) || a.i - b.i); const v = pool[0], turn = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
        const same = pool.filter(x => x.lv === v.lv).every(x => Math.abs(x.pre - v.pre) < 0.02 * v.pre && (v.ang === null || turn(x.ang, v.ang) < 2));   // coupled buses: the choice makes no difference
        return { sets: [v], how: 'auto', chk: !((lvN || one) && same) };
    }
    // ---- Several recorders on one clock ----
    // the voltages around the start of the disturbance, kept to compare the clock of this recorder with that of another one (primary V, phases A B C)
    function snippet(c, k, map, sv) {
        if (!(sv.start > 0) || !(k.rate > 0)) return null; const T = 1 / c.lf, N = Math.round(k.rate * T), a = Math.max(0, sv.start - Math.round(2.5 * N)), b = Math.min(k.n - 3, sv.start + 4 * N); if (N < 8 || b - a < 4 * N) return null;
        const isBus = (v) => /Bus/.test(map.bays[v.bay].type) || /bus|\bbb/i.test(v.sub || '') ? 1 : 0, sets = sv.vsets.filter(v => v.live).sort((x, y) => isBus(y) - isBus(x) || y.lv - x.lv).slice(0, 8);
        return { T, start: k.time(sv.start), sets: sets.map(v => { const q = c.an[v.ix[0]], f = q.ps === 'P' ? 1 : q.pri / q.sec; return { name: map.bays[v.bay].name + (v.sub ? ' ' + v.sub : ''), lv: v.lv, bus: isBus(v), t0: k.time(a), dt: 1 / k.rate, x: v.ix.map(i => Float32Array.from(k.col[i].subarray(a, b), y => y * f)) }; }) };
    }
    // how much later the same instant stands in record b than in record a (both in seconds from their own first sample). Compared is the change of
    // the voltages against the cycle before: it is sharp at the start of the disturbance and leaves no doubt of a whole cycle, as a sine wave does.
    // q: likeness (1: same shape), inv: the PT of one recorder is connected the other way round. null: nothing to compare.
    function matchClock(a, b) {
        if (!a || !b || Math.abs(a.T - b.T) > 0.05 * a.T) return null; const T = a.T, h = T / 80, from = a.start - 0.5 * T, n = 161;
        const at = (s, p, t) => { const y = (t - s.t0) / s.dt, i = Math.floor(y), x = s.x[p]; return i < 0 || i + 1 >= x.length ? 0 : x[i] + (x[i + 1] - x[i]) * (y - i); }, dl = (s, p, t) => at(s, p, t) - at(s, p, t - T);
        const line = (s, t0, m) => [0, 1, 2].map(p => { const o = new Float64Array(m); for (let i = 0; i < m; i++) o[i] = dl(s, p, t0 + i * h); return o; });
        const corr = (A, B, o) => { let ab = 0, aa = 0, bb = 0; for (let p = 0; p < 3; p++) for (let i = 0; i < n; i++) { const u = A[p][i], w = B[p][i + o]; ab += u * w; aa += u * u; bb += w * w; } return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0; };
        const g = b.start - a.start, R = 120; let best = null;
        a.sets.forEach(u => b.sets.forEach(w => {
            if (u.lv !== w.lv && u.lv && w.lv) return; const A = line(u, from, n), B = line(w, from + g - R * h, n + 2 * R); let m = null;
            for (let o = 0; o <= 2 * R; o++) { const q = corr(A, B, o); if (!m || Math.abs(q) > Math.abs(m.q)) m = { q, o }; }
            if (m && (!best || Math.abs(m.q) + 0.002 * (u.bus + w.bus) > Math.abs(best.q) + 0.002 * best.bus)) best = { q: m.q, o: m.o, u, w, bus: u.bus + w.bus, A };
        })); if (!best) return null;
        let d = g + (best.o - R) * h, st = h / 2; const sg = best.q < 0 ? -1 : 1, q = Math.abs(best.q), i0 = 56, i1 = 112;   // the fine part: inside the first cycle of the change, away from its two edges, where the sampling of the recorders differs most
        const val = (x) => { let ab = 0, aa = 0, bb = 0; for (let p = 0; p < 3; p++) for (let i = i0; i < i1; i++) { const u = best.A[p][i], w = dl(best.w, p, from + x + i * h); ab += u * w; aa += u * u; bb += w * w; } return aa > 0 && bb > 0 ? sg * ab / Math.sqrt(aa * bb) : 0; }; let v0 = val(d);
        while (st > 2e-6) { const l = val(d - st), r = val(d + st); if (l > v0 && l >= r) { d -= st; v0 = l; } else if (r > v0) { d += st; v0 = r; } else st /= 2; }
        return { d, q: +q.toFixed(4), inv: best.q < 0, pair: [best.u.name, best.w.name] };
    }
    // ---- Channels of another recorder ----
    // the samples of some channels with their times, to be taken over into a bay of another recorder: { rate, tm (times, when the rate changes), ch: [{ line, x }] }
    // the residual current (sum of the three phases) of a set, as one channel; di: digital signals instead of analog ones
    function lendSum(c, k, ix, name) { const q = lend(c, k, ix), f = ix.map(i => c.an[i]), r0 = f[0].ps === 'P' ? 1 : f[0].pri / f[0].sec, x = Float32Array.from(q.ch[0].x, (v, i) => q.ch.reduce((t, h, j) => t + h.x[i] * (f[j].ps === 'P' ? 1 : f[j].pri / f[j].sec) / r0, 0)); q.ch = [{ a: Object.assign({}, f[0], { name, ph: 'N' }), x }]; return q; }
    function lendDigital(c, k, di) { const q = lend(c, k, []); q.dg = di.map(d => ({ name: c.dg[d].name, v: Uint8Array.from({ length: k.n }, (x, i) => k.bit(d, i)) })); return q; }
    function lend(c, k, ix) {
        return { rate: k.rate, n: k.n, tm: c.rates.length > 1 || !(c.rates[0][0] > 0) ? Float64Array.from({ length: k.n }, (x, i) => k.time(i)) : null, ch: ix.map(i => ({ a: c.an[i], x: k.col[i].slice() })) };
    }
    // the value at the time t (s from the first sample), as a band-limited signal: a windowed sinc over the samples around it. With a source that is
    // sampled faster than the bay (st > 1) it is made wider, which takes out what the slower rate cannot hold. NaN outside the source record.
    function sampleAt(q, x, t, st) {
        let y; if (!q.tm) y = t * q.rate; else { let a = 0, b = q.n - 1; if (!(t >= q.tm[0] && t <= q.tm[b])) return NaN; while (b - a > 1) { const m = (a + b) >> 1; if (q.tm[m] <= t) a = m; else b = m; } y = a + (t - q.tm[a]) / (q.tm[b] - q.tm[a] || 1); }
        if (!(y >= -1e-6 && y <= q.n - 1 + 1e-6)) return NaN; const near = Math.round(y); if (st === 1 && Math.abs(y - near) < 1e-6) return x[near];
        const W = 8, r = W * st, from = Math.max(0, Math.ceil(y - r)), to = Math.min(q.n - 1, Math.floor(y + r)); let s = 0, w = 0;
        for (let i = from; i <= to; i++) { const d = Math.PI * (i - y) / st, h = Math.abs(d) < 1e-9 ? 1 : Math.sin(d) / d * (0.5 + 0.5 * Math.cos(d / W)), v = x[i]; if (v !== v) continue; s += h * v; w += h; } return w ? s / w : NaN;
    }
    // the state of digital signals at the time t: that of the last sample before it (the first or last state outside the source record)
    function placeAt(q, t) { let i; if (!q.tm) i = Math.floor(t * q.rate + 1e-6); else { let a = 0, b = q.n - 1; if (t < q.tm[0]) return 0; while (b - a > 1) { const m = (a + b) >> 1; if (q.tm[m] <= t + 1e-9) a = m; else b = m; } i = q.tm[b] <= t + 1e-9 ? b : a; } return Math.max(0, Math.min(q.n - 1, i)); }
    // adds channels of other recorders to the record of a bay: each set brings its shift (s): time in the source = time in the bay + shift
    function join(piece, sets, title) {
        const c = readCfg(piece.cfg), k = readColumns(c, piece.dat), n = k.n, dgs = sets.flatMap(s => (s.q.dg || []).map(d => ({ s, d }))), T = Float64Array.from({ length: n }, (x, i) => k.time(i)), add = [], fix = (t) => String(t || '').replace(/[,\r\n]/g, ' ').trim(), num = (v) => +v.toPrecision(9);
        sets.forEach(s => { const st = Math.max(1, s.q.rate / (k.rate || s.q.rate)); s.q.ch.forEach(ch => { const y = new Float32Array(n); let mx = 0; for (let i = 0; i < n; i++) { const v = sampleAt(s.q, ch.x, T[i] + s.shift, st); y[i] = v; if (Math.abs(v) > mx) mx = Math.abs(v); } add.push({ a: ch.a, y, mx, name: s.name }); }); });
        const int = c.ft === 'BINARY' || c.ft === 'BINARY32', top = c.ft === 'BINARY' ? 32000 : 2e9, sc = add.map(d => int ? num((d.mx || 1) / top) : 1), m = add.length;
        const an = add.map((d, j) => [c.nA + j + 1, fix((d.name ? d.name + ' ' : '') + d.a.name), fix(d.a.ph), fix(d.a.cc), d.a.unit, sc[j], 0, 0, int ? -top - 1 : -99999, int ? top + 1 : 99999, d.a.pri, d.a.sec, d.a.ps].join(','));
        const at = new Map(); dgs.forEach(({ s }) => { if (!at.has(s)) at.set(s, Int32Array.from(T, t => placeAt(s.q, t + s.shift))); }); const D = dgs.map(({ s, d }) => { const p = at.get(s); return (i) => d.v[p[i]]; }), nD = c.nD + D.length;
        const cfg = [c.L[0], `${c.nA + m + nD},${c.nA + m}A,${nD}D`].concat(c.L.slice(2, 2 + c.nA), an, c.L.slice(2 + c.nA, 2 + c.nA + c.nD), dgs.map(({ s, d }, j) => `${c.nD + j + 1},${fix((s.name ? s.name + ' ' : '') + d.name)},,,0`), c.L.slice(2 + c.nA + c.nD)).join('\r\n'); let dat;
        if (piece.dat.an) { const P = piece.dat; dat = { n, no: P.no, st: P.st, an: P.an.concat(add.map(d => Float64Array.from(d.y, v => v === v ? num(v) : NaN))), dg: P.dg.concat(D.map(f => { const o = new Uint8Array((n + 7) >> 3); for (let i = 0; i < n; i++) if (f(i)) o[i >> 3] |= 1 << (i & 7); return o; })) }; }
        else if (c.ft === 'ASCII') dat = new TextEncoder().encode(textRows(piece.dat).map(l => l.split(',').map(x => x.trim())).filter(p => p.length >= c.nA + 2).map((p, i) => p.slice(0, 2 + c.nA).concat(add.map(d => d.y[i] === d.y[i] ? num(d.y[i]) : ''), p.slice(2 + c.nA, 2 + c.nA + c.nD), D.map(f => f(i))).join(',')).join('\r\n') + '\r\n').buffer;
        else {
            const w = c.ft === 'BINARY' ? 2 : 4, rb = rowBytes(c), ro = 8 + (c.nA + m) * w + 2 * Math.ceil(nD / 16), cutAt = 8 + c.nA * w, src = new Uint8Array(piece.dat), out = new Uint8Array(n * ro), dv = new DataView(out.buffer);
            for (let i = 0; i < n; i++) { const p = i * rb, q = i * ro; out.set(src.subarray(p, p + cutAt), q); out.set(src.subarray(p + cutAt, p + rb), q + cutAt + m * w); for (let j = 0; j < m; j++) { const v = add[j].y[i], o = q + cutAt + j * w; if (c.ft === 'BINARY') dv.setInt16(o, v === v ? Math.round(v / sc[j]) : -32768, true); else if (c.ft === 'BINARY32') dv.setInt32(o, v === v ? Math.round(v / sc[j]) : -2147483648, true); else dv.setFloat32(o, v, true); }
                D.forEach((f, j) => { if (!f(i)) return; const z = c.nD + j, o = q + cutAt + m * w + 2 * (z >> 4); dv.setUint16(o, dv.getUint16(o, true) | 1 << (z & 15), true); }); }
            dat = out.buffer;
        }
        return { cfg, dat };
    }
    return { lend, lendSum, lendDigital, sampleAt, join, snippet, matchClock, survey, overview, pickVoltage, norm, level, core, detect, baySets, readCfg, readColumns, compact, cut, isMeasured, isSlow, setCheck, setTrend, phasor0, guessType, isBusName, tokens, bayLike };
})();

// ---- Part 2: the links to the app ----
const STN = typeof document === 'undefined' ? null : (() => {
    'use strict';
    const C = STN_CORE, KEY = 'comtradeAnalyzer.station', MAPS = 'comtradeAnalyzer.channelMaps', OFF = 'comtradeAnalyzer.bayDetection';
    const TYPES = ['Line', 'Transformer', 'Bus Coupler', 'Bus Section', 'Bus', 'Reactor', 'Capacitor', 'Generator', 'Voltage Only', 'Other'], PH = [['0', 'A'], ['1', 'B'], ['2', 'C'], ['N', 'N'], ['', 'Other']];
    let S = null;        // the station record that is open: { full: { cfg, dat, baseName }, c, map, sv, slow, cur (bay, -1 = whole record), want: { bay name: voltage }, piece }
    let R = null, pend = null, busy = false, preset = false;   // R: the recorders of one station that are open together (S is the one on the page), each like S and { id, name, file, at, trg, off, how, ov, snip }
    let over = false, ovCharts = [], ovSet = { rel: false, key: false, all: false };   // over: the station overview is shown in place of the bay
    let prev = null, offer = null, once = false, switching = false, defaults = null, seen = new Set();
    const $ = (id) => document.getElementById(id), esc = (v) => escapeHtml(v), lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
    const enabled = () => lsGet(OFF, true) !== false, viewKey = (b) => (S.id ? S.id + '|' : '') + (b < 0 ? '*' : S.map.bays[b].name);
    const recs = () => R || [S], use = (r, f) => { const k = S; S = r; try { return f(); } finally { S = k; } };

    // a slow record (RMS values) of a recorder whose fast record is open too stands behind that one: of = the ids of the fast records
    const isMate = (x) => !!(x.of && x.of.length), mains = () => R ? R.filter(x => !isMate(x)) : [S], many = () => !!R && mains().length > 1;
    const slowOf = (x) => R && !isMate(x) ? R.find(y => isMate(y) && y.of.includes(x.id)) : null, fastsOf = (y) => R ? R.filter(x => isMate(y) && y.of.includes(x.id)) : [];
    const bayIn = (y, b, x) => C.bayLike(x.map.bays, b, y.map.bays);   // the place in y of a bay of x

    // ---- Reading a record ----
    function analyse(full, map) {
        const c = C.readCfg(full.cfg); if (!c) return null; { const d = C.compact(c, full.dat); if (d !== full.dat) full = Object.assign({}, full, { dat: d, raw: full.dat }); }
        const k = C.readColumns(c, full.dat); if (k.n < 4) return null;
        const slow = C.isSlow(c.an.map(a => a.unit), k.col), auto = C.detect(c.an, c.dg, C.setCheck(c, k.col, slow)), saved = map ? null : lsGet(MAPS, []).find(m => mapFits(m, c)), m = map || (saved ? mapFrom(saved, c, auto) : auto);
        return { full, c, auto, map: m, saved: !!saved, slow, sv: C.survey(c, k, m, slow), cur: -1, want: {}, level: saved ? 'station' : auto.level };
    }
    // the text of an ASCII DAT is needed again only to hand a bay on as a file: once the record is open it is kept outside the memory of the page
    const settle = (x) => { if (x && x.full.raw) { if (!x.file) x.file = new Blob([x.full.raw]); x.full.raw = null; } };
    // a map kept by channel names: a name that comes twice has its count added
    const nameKeys = (list) => { const n = new Map(); return list.map(x => { const k = C.norm(x.name), i = (n.get(k) || 0) + 1; n.set(k, i); return i > 1 ? k + ' #' + i : k; }); };
    const mapOut = (c, map) => ({ kind: 'comtrade-analyzer channel map', station: c.station, device: c.device, at: Date.now(), bays: map.bays.map(b => ({ name: b.name, type: b.type })), analog: nameKeys(c.an).map((k, i) => [k, map.ch[i].bay, map.ch[i].ph]), digital: nameKeys(c.dg).map((k, i) => [k, map.dg[i].bay]) });
    const mapOk = (m) => m && Array.isArray(m.bays) && m.bays.length && Array.isArray(m.analog) && Array.isArray(m.digital) && m.bays.every(b => b && typeof b.name === 'string' && b.name);
    const share = (m, c) => { const h = new Set(m.analog.map(x => x[0])), k = nameKeys(c.an); return k.filter(x => h.has(x)).length / k.length; };
    const mapFits = (m, c) => mapOk(m) && m.station === c.station && m.device === c.device && share(m, c) >= 0.8;
    // a kept map on a record: channels that it does not know stay as found automatically (when their bay is in the map too)
    function mapFrom(m, c, auto) {
        const main = (i) => { const n = new Map(); nameKeys(c.an).forEach((k, j) => { const x = m.analog.find(y => y[0] === k), a = auto.ch[j].bay; if (x && x[1] === i && a >= 0) n.set(a, (n.get(a) || 0) + 1); }); const t = [...n].sort((x, y) => y[1] - x[1])[0]; return t && auto.bays[t[0]]; }, bays = m.bays.map((b, i) => { const a = auto.bays.find(x => x.name === b.name) || main(i); return { key: a ? a.key : C.norm(b.name), name: b.name, type: TYPES.includes(b.type) ? b.type : 'Other', hasI: false }; });
        const A = new Map(m.analog.map(x => [x[0], x])), D = new Map(m.digital.map(x => [x[0], x])), okB = (b) => Number.isInteger(b) && b >= -1 && b < bays.length ? b : -1, near = (x) => { const b = x.bay < 0 ? -1 : bays.findIndex(y => y.name === auto.bays[x.bay].name); return Object.assign({}, x, { bay: b, chk: b < 0 || x.chk, why: 'Not in the kept Channel Map' }); };
        const ch = nameKeys(c.an).map((k, i) => { const x = A.get(k); return x ? { bay: okB(x[1]), ph: [0, 1, 2, 'N'].includes(x[2]) ? x[2] : '', why: 'From the kept Channel Map', chk: false, sub: auto.ch[i].sub } : near(auto.ch[i]); });
        const dg = nameKeys(c.dg).map((k, i) => { const x = D.get(k); return x ? { bay: okB(x[1]), why: 'From the kept Channel Map', chk: false } : near(auto.dg[i]); });
        ch.forEach((x, i) => { if (x.bay >= 0 && c.an[i].unit === 'A') bays[x.bay].hasI = true; }); return { level: 'station', bays, ch, dg };
    }
    // the bays in the order of the bar: those with a disturbance or a current first, out of service last; the one to open first
    const idle = (b) => S.map.bays[b].hasI ? !S.sv.bays[b].iLive && !S.sv.bays[b].trip.length : !S.sv.bays[b].vPre;
    const order = () => S.map.bays.map((b, i) => i).filter(i => S.map.ch.some(x => x.bay === i)).sort((a, b) => idle(a) - idle(b) || a - b);
    const worst = () => order().slice().sort((a, b) => idle(a) - idle(b) || (S.map.bays[b].hasI - S.map.bays[a].hasI) || S.sv.bays[b].score - S.sv.bays[a].score)[0];
    const BOR = /^x\|/, lent = new Map();   // channels of another recorder, read once: 'x|recorder id|unit|place among the sets of the bay|bay name'
    const grp = (x) => x.grp || (x.how === 'stamp' ? 'own ' + x.id : 'ref'), known = (a, b) => a === b || grp(a) === grp(b);   // known: the clocks of the two were compared (or set by hand)
    const borKey = (x, unit, q, b) => ['x', x.id || '', unit, q, x.map.bays[b].name].join('|');
    // the set behind such a key: { rec, bay, ix, n, name, key }; null when that recorder or bay is not there any more
    function borrowed(key) {
        const m = R && /^x\|([^|]*)\|([AV])\|(\d+)\|([\s\S]*)$/.exec(key || ''); if (!m) return null; const x = R.find(y => y.id === m[1]), b = x ? x.map.bays.findIndex(y => y.name === m[4]) : -1; if (b < 0 || x === S) return null;
        const l = C.baySets(x.map, x.c.an, b).filter(s => s.unit === m[2]), s = l[+m[3]]; return s ? { rec: x, bay: b, ix: s.ix, n: s.n, sub: l.length > 1 ? s.sub : '', name: `${x.name} ${x.map.bays[b].name}${l.length > 1 && s.sub ? ' ' + s.sub : ''}`, key } : null;
    }
    // the voltage of a bay: from its own recorder, the chosen one of another recorder, or (without any in its own) one of the same level of a recorder whose clock was compared
    function volt(b) {
        const w = S.want[S.map.bays[b].name] ?? 'auto'; if (BOR.test(w)) { const f = borrowed(w); if (f) return { sets: [f], how: 'other', chk: !known(S, f.rec) }; }
        const p = C.pickVoltage(S.sv, S.map, b, BOR.test(w) ? 'auto' : w); if (!R || w === 'none' || typeof w === 'number' || w === 'own' || p.sets.some(v => v.live) || !S.map.bays[b].hasI) return p;
        const lv = parseInt((S.map.bays[b].key.match(/ @(\d+)/) || [])[1]) || parseInt(C.level(C.norm(S.map.bays[b].name))) || 0; let best = null;
        R.forEach(x => { if (x === S || x.slow !== S.slow || !known(S, x)) return; x.sv.vsets.forEach(v => { if (!v.live || (lv ? v.lv !== lv : new Set(R.flatMap(y => y.sv.vsets.filter(z => z.live).map(z => z.lv))).size > 1)) return; const g = /Bus/.test(x.map.bays[v.bay].type) ? 1 : 0; if (!best || g > best.g) best = { g, key: borKey(x, 'V', v.q - C.baySets(x.map, x.c.an, v.bay).filter(s => s.unit === 'A').length, v.bay) }; }); });
        const f = best && borrowed(best.key); return f ? { sets: [f], how: 'other', chk: true, auto: true } : p;
    }
    // a second bay on the page of a bay: the other side of a transformer, or the parallel line. S.add: { bay name: 'b|recorder id|bay name' }. Its sets come from the
    // same record (copied) or from another recorder (read with the clock correction); of a line beside a line only the current is taken, with its IN for the mutual compensation
    const addKey = (x, b) => ['b', x.id || '', x.map.bays[b].name].join('|');
    function addOf(b) { const m = /^b\|([^|]*)\|([\s\S]*)$/.exec((S.add || {})[S.map.bays[b].name] || ''); if (!m) return null; const x = recs().find(y => (y.id || '') === m[1]), i = x ? x.map.bays.findIndex(y => y.name === m[2]) : -1; return i < 0 || (x === S && i === b) ? null : { rec: x, bay: i, name: (x === S ? '' : x.name + ' ') + x.map.bays[i].name, line: x.map.bays[i].type === 'Line' && S.map.bays[b].type === 'Line' }; }
    function added(b) {
        const a = addOf(b); if (!a) return []; const x = a.rec, far = x !== S, out = []; let nA = 0, nV = 0;
        C.baySets(x.map, x.c.an, a.bay).forEach(s => { const q = s.unit === 'A' ? nA++ : nV++; if (s.unit === 'V' && (a.line || !x.sv.vsets.some(v => v.bay === a.bay && v.live && v.ix[0] === s.ix[0]))) return; const f = { bay: a.bay, ix: s.ix, n: s.n, unit: s.unit, name: a.name + (s.sub ? ' ' + s.sub : '') }; if (far) { f.rec = x; f.key = borKey(x, s.unit, q, a.bay); } out.push(f);
            if (a.line && s.unit === 'A' && s.n < 0) out.push({ rec: x, bay: a.bay, ix: s.ix, n: -1, sum: `IN ${x.map.bays[a.bay].name}${s.sub ? ' ' + s.sub : ''}`, key: borKey(x, 'S', q, a.bay) }); });
        if (far && !a.line) { const di = x.map.dg.map((d, i) => d.bay === a.bay ? i : -1).filter(i => i >= 0); if (di.length) out.push({ rec: x, bay: a.bay, di, key: borKey(x, 'D', 0, a.bay) }); }
        return out;
    }
    const lendOne = (y, k, f) => f.di ? C.lendDigital(y.c, k, f.di) : f.sum ? C.lendSum(y.c, k, f.ix, f.sum) : C.lend(y.c, k, f.ix.concat(f.n >= 0 ? [f.n] : []));
    const ct2 = (b) => borrowed((S.ct || {})[S.map.bays[b].name]);
    // what a bay takes from other recorders, and the reading of it (the list and the recorder are given, they need not be on the page yet)
    const needs = (b) => b < 0 ? [] : [ct2(b), ...volt(b).sets, ...added(b)].filter((f, i, a) => f && f.rec && a.findIndex(g => g && g.key === f.key) === i), within = (list, x, f) => { const a = R, k = S; R = list; S = x; try { return f(); } finally { R = a; S = k; } };
    async function prep(list, x, b) {
        for (const f of within(list, x, () => needs(b))) { if (lent.has(f.key)) continue; const y = f.rec, k = C.readColumns(y.c, y.full.dat || await y.file.arrayBuffer()); lent.set(f.key, lendOne(y, k, f)); }
    }
    // times of two recorders: a time in the record of this bay + shift = the same instant in the record of x
    const shiftTo = (x) => x === S ? 0 : S.at - x.at;

    // the record of one bay: its currents, its voltage (or the chosen one), its other signals; whole record: everything
    function cutBay(b) {
        const F = S.full, sets = [];
        if (b < 0) {
            S.map.bays.forEach((x, n) => { const l = C.baySets(S.map, S.c.an, n); l.forEach(s => sets.push({ name: `${x.name} ${s.unit === 'A' ? 'Current' : 'Voltage'}${l.filter(y => y.unit === s.unit).length > 1 && s.sub ? ' ' + s.sub : ''}`, at: s.ix })); });
            S.piece = { sets }; return { cfg: F.cfg, dat: F.dat, baseName: F.baseName, savedAt: F.savedAt };
        }
        const own = C.baySets(S.map, S.c.an, b), I = own.filter(s => s.unit === 'A'), v = volt(b), ai = [], put = (s, name) => { const at = s.ix.map(i => { let k = ai.indexOf(i); if (k < 0) k = ai.push(i) - 1; return k; }); if (s.n >= 0 && !ai.includes(s.n)) ai.push(s.n); sets.push({ name, at }); };
        I.forEach((s, k) => put(s, I.length > 1 ? `Current ${s.sub || k + 1}` : 'Current'));
        v.sets.filter(s => !s.rec).forEach(s => put(s, s.bay !== b ? `Voltage (${s.name})` : v.sets.length > 1 && s.sub ? `Voltage ${s.sub}` : 'Voltage'));
        const more = added(b); more.filter(f => !f.rec).forEach(f => put(f, `${f.unit === 'A' ? 'Current' : 'Voltage'} (${f.name})`)); const bAdd = more.length && addOf(b).rec === S && !addOf(b).line ? addOf(b).bay : -1;
        const vOwn = new Set(own.filter(s => s.unit === 'V').flatMap(s => s.ix.concat(s.n)));
        S.map.ch.forEach((x, i) => { if (x.bay === b && !ai.includes(i) && !vOwn.has(i)) ai.push(i); });
        const di = S.map.dg.map((x, i) => x.bay === b || x.bay === bAdd ? i : -1).filter(i => i >= 0), p = C.cut(S.c, F.dat, ai, di);
        { const own = needs(b).filter(f => f.rec === S && !lent.has(f.key)); if (own.length) { const k = C.readColumns(S.c, F.dat); own.forEach(f => lent.set(f.key, lendOne(S, k, f))); } }
        const far = needs(b).filter(f => lent.has(f.key)), q = far.length ? C.join(p, far.map(f => ({ q: lent.get(f.key), shift: shiftTo(f.rec), name: f.rec === S ? '' : f.rec.name }))) : p; let at = ai.length; S.stale = false;
        far.forEach(f => { if (!f.sum && !f.di) sets.push({ name: `${f.key.split('|')[2] === 'A' ? 'Current' : 'Voltage'} (${f.name})`, at: [at, at + 1, at + 2] }); at += lent.get(f.key).ch.length; });
        S.piece = { sets, far: far.flatMap(f => lent.get(f.key).ch.map(c => ' on ' + f.rec.name + ' ' + c.a.name)) }; return { cfg: q.cfg, dat: q.dat, baseName: `${F.baseName} - ${S.map.bays[b].name}`.replace(/[\\/:*?"<>|]+/g, '_'), savedAt: F.savedAt };
    }

    // ---- Opening, refresh, closing ----
    const clearViews = (id) => { try { Object.keys(sessionStorage).filter(k => k.startsWith(STATE_KEY + '.bay.' + (id ? id + '|' : ''))).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} };
    const save = () => { if (!S) return; const one = (x) => ({ map: x.map, sv: x.sv, slow: x.slow, cur: x.cur, want: x.want, ct: x.ct, add: x.add, lines: x.lines, of: x.of }); sessSet(KEY, Object.assign({ savedAt: S.full.savedAt, over, seen: [...seen] }, one(S), R ? { act: R.indexOf(S), recs: R.map(x => Object.assign(one(x), { id: x.id, name: x.name, at: x.at, trg: x.trg, off: x.off, how: x.how, pair: x.pair, grp: x.grp, trigTxt: x.trigTxt })) } : {})); };
    // several recorders: their files are kept in this browser beside the record of the page, so that a refresh finds them
    const setKey = () => recKey('L') + '_set';
    function putSet() { if (R) persistDbRequest('readwrite', s => s.put({ savedAt: S.full.savedAt || Date.now(), recs: R.map(x => ({ cfg: x.full.cfg, dat: x.file, baseName: x.full.baseName, ov: x.ov, snip: x.snip, pv: x.pv })) }, setKey())).catch(e => console.warn('Could not keep the recorders for refresh:', e)); else dropSet(); }
    function dropSet() { persistDbRequest('readwrite', s => s.delete(setKey())).catch(() => {}); }
    // after a refresh: the recorder that was on the page, read from the kept set (else the record as it was kept)
    let kept = null;
    async function pick(record) {
        kept = null; const o = sessGet(KEY, null); if (!record || !o || !o.recs || o.savedAt !== record.savedAt) return record;
        try { const k = await persistDbRequest('readonly', s => s.get(setKey())); if (!k || !k.recs || k.recs.length !== o.recs.length || !k.recs[o.act]) throw new Error('the kept recorders do not fit'); const a = k.recs[o.act], dat = await a.dat.arrayBuffer();
            const l = o.recs.map((x, i) => Object.assign({}, x, { want: x.want || {}, full: { cfg: k.recs[i].cfg, dat: null, baseName: k.recs[i].baseName, savedAt: o.savedAt }, file: k.recs[i].dat, ov: k.recs[i].ov, snip: k.recs[i].snip, pv: k.recs[i].pv, c: C.readCfg(k.recs[i].cfg) })); l[o.act].full.dat = C.compact(l[o.act].c, dat); await prep(l, l[o.act], o.cur); kept = l; return Object.assign({}, record, { cfg: a.cfg, dat, baseName: a.baseName }); }
        catch (e) { console.warn('Could not read the recorders of the station:', e); try { sessionStorage.removeItem(KEY); } catch (x) {} return record; }
    }
    // a record is about to be opened by the user: a station record is replaced by its first bay here, any other is left as it is
    function opening() {
        prev = { S, R, seen, over, views: {} }; over = false; const P = pend; pend = null; try { Object.keys(sessionStorage).filter(k => k.startsWith(STATE_KEY + '.bay.')).forEach(k => { prev.views[k] = sessionStorage.getItem(k); }); } catch (e) {}
        if (!defaults) defaults = JSON.stringify(faState);
        S = null; R = null; offer = null; seen = new Set(); clearViews(); if (!P) lent.clear(); try { sessionStorage.removeItem(KEY); } catch (e) {}
        if (P) { once = false; R = P.recs; start(R[P.act]); return; }
        const whole = once; once = false; if (whole || !enabled() || recTab === 'R' || recHomeTab || (pendingRecTab && Date.now() - pendingRecTab.at < 6e5) || cfgProblem(filesLoaded.cfg.split('\n').map(l => l.trim()))) return;
        const T = analyse({ cfg: filesLoaded.cfg, dat: filesLoaded.dat, baseName: filesLoaded.baseName }); if (!T || T.level === 'single') return;
        if (T.level === 'offer') { offer = T; return; }
        start(T);
    }
    function start(T, bay) { S = T; over = true; S.cur = bay ?? worst(); recs().forEach(x => { if (x !== S) use(x, () => { S.cur = worst(); }); }); seen.add(viewKey(S.cur)); filesLoaded = cutBay(S.cur); presetType(); preset = true; }
    function rollback() { made = ready = null; if (!prev) return; S = prev.S; R = prev.R; seen = prev.seen; over = prev.over; offer = null; clearViews(); try { Object.entries(prev.views).forEach(([k, v]) => sessionStorage.setItem(k, v)); } catch (e) {} save(); prev = null; }
    // a bay opened for the first time starts with the settings of a new record, and with the record type of its kind
    function presetType() { const t = S.cur < 0 ? '' : S.map.bays[S.cur].type; faState.recType = t === 'Transformer' ? 'xfmr' : t === 'Line' ? 'line' : 'auto'; }
    function restore(record) {
        const o = sessGet(KEY, null); if (!o || !o.map || o.savedAt !== record.savedAt) return null; const c = C.readCfg(record.cfg); if (!c || c.nA !== o.map.ch.length) return null;
        if (!defaults) defaults = JSON.stringify(faState);
        const full = (x) => ({ cfg: x.cfg, dat: x.dat, baseName: x.baseName || 'analyzer_export', savedAt: record.savedAt });
        const F = full(record), d = o.recs && kept ? F.dat : C.compact(c, F.dat), file = d === F.dat ? undefined : new Blob([F.dat]); F.dat = d;
        S = { full: F, file, c, map: o.map, sv: o.sv, slow: o.slow, cur: o.cur, want: o.want || {}, ct: o.ct, add: o.add, lines: o.lines }; seen = new Set(o.seen || []); over = !!o.over; R = null;
        if (o.recs && kept) { R = kept; S = R[o.act]; kept = null; }
        if (S.sv.start === undefined) S.sv = C.survey(c, C.readColumns(c, record.dat), S.map, S.slow);   // kept by an earlier build
        return cutBay(S.cur);
    }
    // show another bay (or the whole record, -1): the cursors, the zoom, the settings of the toolbar and the canvases that are on stay as they are
    function show(b, fresh, rec, quick) {
        if (!S) return; const old = S, other = rec && rec !== S; if (!fresh && over) { over = false; document.body.classList.remove('stn-over'); if (b === S.cur && !other && !S.stale) { if (quick) firstLook.begin(); save(); paint(); charts.forEach(c => c.resize()); window.scrollTo(0, 0); if (quick) firstLook.show(); return; } } if (b === S.cur && !fresh && !other && !S.stale) return; const from = S.cur, was = filesLoaded, back = getWorkspaceState(), carry = recCarry(), on = [...document.querySelectorAll('#analysisZone > *')].map(r => r.id).filter(id => id && SECTION_NAMES[id] && !viewRemoved.has(id)), card = !!$('faultSummary');
        const line = {}; FA_PARAMS.concat(FA_SRC, ['units', 'lpNote', 'vn']).forEach(k => { line[k] = faState[k]; });
        if (!fresh) saveViewState(); else try { sessionStorage.removeItem(recStateKey('L')); } catch (e) {}
        const trig = cfgData.triggerTimeStr !== cfgData.trigCfgStr ? { triggerTimeStr: cfgData.triggerTimeStr, startTimeSec: cfgData.startTimeSec } : null;
        S.trig = trig; if (other) { S = rec; const d = (old.at + old.trg) - (rec.at + rec.trg); carry.c1 = carry.c1 === null ? null : carry.c1 + d; carry.c2 = carry.c2 === null ? null : carry.c2 + d; if (carry.zoom) carry.zoom = rec.slow && !old.slow && carry.zoom[1] - carry.zoom[0] > 0.98 * (timeData[timeData.length - 1] - timeData[0]) / (timeUnit === 'ms' ? 1000 : 1) ? [-1e9, 1e9] : carry.zoom.map(x => x + d); } const here = S.cur; S.cur = b; const first = !seen.has(viewKey(b)) || fresh; let state = first ? null : sessGet(recStateKey('L'), null);
        try {
            if (quick) firstLook.begin(); switching = true; filesLoaded = cutBay(b);
            if (state) {
                const c = back.controls, own = state.controls || {}; state.controls = Object.assign({}, c, { afcSource: own.afcSource, refAngle: own.refAngle }); state.lightTheme = back.lightTheme; state.scrollY = back.scrollY; delete state.triggerTimeStr; delete state.startTimeSec;
                parseFiles(state);
            } else {
                Object.assign(faState, JSON.parse(defaults)); if (fresh) Object.assign(faState, line); presetType(); const keep = Object.assign({}, faState);
                ['afcSourceSelect', 'refAngleSelect'].forEach(id => { $(id).value = '-1'; }); preset = true; parseFiles(null);
                if (fresh) Object.assign(faState, line); faState.recType = keep.recType;
                if (!seen.has(viewKey(b)) && (S.lines || {})[S.map.bays[b]?.name]) Object.assign(faState, S.lines[S.map.bays[b].name]);   // line data of a loaded station setup
                if (b >= 0) setIp(true); on.forEach(id => { if (document.getElementById(id) && viewRemoved.has(id)) setViewSection(id, true); });
            }
            seen.add(viewKey(b)); recApplyCarry(carry, 0); if (state && card) setTimeout(showFaultSummary, 200); if (other) old.full.dat = null;   // one recorder in memory, the others are read from their files when needed
        } catch (e) {
            console.error('Could not show the bay:', e); if (other) { S.cur = here; S.full.dat = null; S = old; } S.cur = from; try { filesLoaded = was; cutBay(from); filesLoaded = was; parseFiles(back); } catch (x) { console.error(x); } appAlert('This bay could not be shown: ' + (e && e.message ? e.message : e));
        } finally { switching = false; }
        save(); saveViewState(); paint(); if (quick) firstLook.show();
    }
    // a bay of any of the recorders; the file of another recorder is read first
    async function goTo(n, b) {
        const t = R ? R[n] : S; if (!t || (t === S && use(t, () => needs(b)).every(f => lent.has(f.key) || f.rec === S))) { ready = null; show(b, false, null, true); return; } if (busy) return; busy = true;
        try { if (!t.full.dat) t.full.dat = await samples(t); await prep(R, t, b); show(b, false, t, true); } catch (e) { console.error(e); paint(); appAlert(`The file of ${t.name} could not be read again. Open the records of the station once more.`); } finally { busy = false; }
    }
    // a changed Channel Map, or a record split for the first time: everything is worked out again
    function applyMap(T, map, name) {
        const N = analyse(T.full, map); if (!N) return; N.file = T.file; made = ready = null; N.want = T.want || {}; const names = new Set(map.bays.map(b => b.name)); Object.keys(N.want).forEach(k => { if (!names.has(k)) delete N.want[k]; });
        offer = null; const was = !!S, n = R ? R.indexOf(T) : -1;
        if (n >= 0) { ['id', 'name', 'file', 'at', 'trg', 'off', 'how', 'pair', 'grp', 't', 'trigTxt', 'of', 'lines'].forEach(k => { N[k] = T[k]; }); extras(N); R[n] = N; lent.forEach((v, k) => { if (k.startsWith(`x|${N.id}|`)) lent.delete(k); }); N.ct = T.ct || {}; N.add = T.add || {}; clearViews(N.id); if (N.id) seen.forEach(k => { if (k.startsWith(N.id + '|')) seen.delete(k); }); else seen = new Set(); } else { N.add = T.add || {}; lent.clear(); clearViews(); seen = new Set(); }
        S = N; if (!was) over = true; let b = map.bays.findIndex(x => x.name === name); if (b < 0) b = worst();
        if (!was) { try { sessionStorage.removeItem(recStateKey('L')); } catch (e) {} } S.cur = -2; show(b, true); if (!was) { persistRecord(); settle(S); } else if (R) putSet();
    }

    // ---- What the app asks ----
    // the three-phase groups of the bay on the page, in place of the search in the channel names
    const groups = () => S && S.piece ? S.piece.sets.map(s => ({ name: s.name, at: s.at })) : null;
    const amp = (x) => x >= 1000 ? (x / 1000).toFixed(2) + ' kA' : x.toFixed(1) + ' A', kv = (x) => (x / 1000).toFixed(1) + ' kV';
    const isSlow = () => S ? S.slow : C.isSlow(cfgData.analogs.map(a => /^A$/i.test(a.units) ? 'A' : /^V$/i.test(a.units) ? 'V' : ''), slowCols());
    const slowCols = () => { const d = getDecodedDat(); return cfgData.analogs.map((a, i) => { const r = d.raw[i] || []; return a.b ? Float32Array.from(r, x => x * a.a + a.b) : a.a < 0 ? Float32Array.from(r, x => -x) : r; }); };
    // the pop-up after opening: for a slow record what its values show, for a bay without a fault of its own what it saw; null: the app's own fault summary
    function summary() {
        if (cfgData.slow) return slowSummary(); if (!S) return null; if (S.cur < 0) return wholeSummary();
        const o = S.sv.bays[S.cur], b = S.map.bays[S.cur]; if (o.fault) return null; const rows = [], add = (k, v) => rows.push([k, v]);
        if (b.hasI) add('Current', o.iLive ? `highest <b>${amp(o.max)}</b> (load ${amp(o.load)}, pri)` : 'none in the whole record'); if (o.vPre) add('Lowest voltage', `<b>${kv(o.vMin || o.vPre)}</b> (${(100 * (1 - o.dip)).toFixed(0)} % of pre-fault, phase to earth)`);
        add('Bay signals', o.nTrip + o.nCb ? `no trip or breaker signal worked (${o.nTrip + o.nCb} of this bay in the record)` : 'no trip or breaker signal of this bay in the record');
        const note = o.disturbed ? 'The fault is most likely not on this bay. No fault type or distance is given for it; Fault Analysis shows the full calculation.' : 'The currents and voltages of this bay hardly change.';
        return { none: true, title: o.disturbed ? 'Disturbance Seen at This Bay' : 'No Disturbance at This Bay', note, rows, text: rows.map(([k, v]) => fcTc(k) + ': ' + v.replace(/<[^>]+>/g, '')).concat(note) };
    }
    // the whole record: the bays that saw something, the likely faulted one first
    function wholeSummary() {
        const l = order().filter(b => S.sv.bays[b].disturbed || S.sv.bays[b].fault).sort((a, b) => S.sv.bays[b].fault - S.sv.bays[a].fault || S.sv.bays[b].score - S.sv.bays[a].score), line = (b) => { const o = S.sv.bays[b], t = [], sig = o.trip.concat(o.cb); if (o.iLive) t.push(`${amp(o.max)} (load ${amp(o.load)})`); if (o.vPre && o.dip > 0.05) t.push(`voltage ${(100 * (1 - o.dip)).toFixed(0)} %`); if (sig.length) t.push(`<span title="${esc(sig.join(', '))}">${sig.length} trip / breaker signal${sig.length > 1 ? 's' : ''}</span>`); return t.join(', ') || 'signals changed'; };
        const rows = l.slice(0, 10).map(b => [S.map.bays[b].name, (S.sv.bays[b].fault ? '<b style="color:var(--hi-txt)">Fault</b>: ' : '') + line(b)]), note = !l.length ? 'No bay of this record shows a disturbance.' : `${l.length > 10 ? `${l.length - 10} more bays saw the disturbance. ` : ''}Highest currents in primary values. Choose a bay in the bar for its fault analysis.`;
        return { none: true, bays: true, title: 'What Each Bay Saw', note, rows, text: rows.map(([k, v]) => k + ': ' + v.replace(/<[^>]+>/g, '')).concat(note) };
    }
    function slowSummary() {
        const n = timeData.length, end = n - 3, f = timeUnit === 'ms' ? 1 : 1000, rows = [], add = (k, v) => rows.push([k, v]), mid = (a) => { const x = Array.from(a.slice(0, Math.max(3, Math.min(10, end >> 3)))).sort((p, q) => p - q); return x[x.length >> 1]; }, T = (k) => (timeData[k] * f).toFixed(0) + ' ms', ps = document.querySelector('input[name="scalingMode"]:checked').value === 'S' ? 'sec' : 'pri';
        const sets = customGroups.filter(g => g.indices.length === 3 && !g.hidden && signalData[g.indices[0]]), many = sets.length > 6; let left = 6;
        if (!many) sets.forEach(g => {
            const u = (cfgData.analogs[g.indices[0]].units || '').toUpperCase(), nm = escapeHtml(g.name);
            const P = g.indices.map(i => { const a = signalData[i], pre = mid(a); let lo = 0, hi = 0; for (let k = 0; k < end; k++) { if (a[k] < a[lo]) lo = k; if (a[k] > a[hi]) hi = k; } return { a, pre, lo, hi }; });
            if (u === 'V') { const p = P.reduce((x, y) => y.a[y.lo] / y.pre < x.a[x.lo] / x.pre ? y : x), r = p.a[p.lo] / p.pre; if (!(p.pre > 0)) return; let a = p.lo, b = p.lo; while (a > 0 && p.a[a - 1] < 0.9 * p.pre) a--; while (b < end - 1 && p.a[b + 1] < 0.9 * p.pre) b++; add(nm, r < 0.9 ? `dip to <b>${(100 * r).toFixed(0)} %</b> (${kv(p.a[p.lo])}, ${ps}) at ${T(p.lo)}, below 90 % for ${((timeData[b + 1] - timeData[a]) * f).toFixed(0)} ms` : `${kv(p.pre)} (${ps}), lowest ${(100 * r).toFixed(0)} % at ${T(p.lo)}`); }
            else if (u === 'A') { const p = P.reduce((x, y) => y.a[y.hi] > x.a[x.hi] ? y : x); add(nm, `highest <b>${amp(p.a[p.hi])}</b> at ${T(p.hi)} (before ${amp(p.pre)}, ${ps})`); }
        });
        cfgData.analogs.forEach((a, i) => { if (!/^hz$/i.test(a.units || '') || !signalData[i] || left-- <= 0) return; let lo = Infinity, hi = -Infinity; for (let k = 0; k < end; k++) { const v = signalData[i][k]; if (v > 0) { if (v < lo) lo = v; if (v > hi) hi = v; } } if (hi > 0) add(escapeHtml(a.name), `${lo.toFixed(3)} to ${hi.toFixed(3)} Hz`); });
        const note = 'This record holds calculated values (RMS), not waveforms. ' + (S && isMate(S) ? 'For phasors, fault type, impedance and distance choose Fast in the bay bar.' : 'Phasors, fault type, impedance and distance need the fast record of the same event.');
        return { none: true, slow: true, title: 'Slow Record (RMS Values)', note, rows, text: rows.map(([k, v]) => k + ': ' + v.replace(/<[^>]+>/g, '')).concat(note) };
    }
    // a remark for Fault Analysis when the bay on the page shows no fault of its own
    const remark = () => [ownRemark(), S && S.cur >= 0 ? borRemark() : ''].filter(Boolean).join(' '), deg = () => 360 * S.c.lf / 1000;
    function borRemark() {
        const v = volt(S.cur).sets.find(f => f.rec), i = ct2(S.cur), t = []; { const a = addOf(S.cur); if (a && a.rec !== S) t.push(`${a.name} comes from another recorder. ` + (known(S, a.rec) ? 'The clocks were compared, which is good to about 0.1 ms.' : 'The clocks of the two recorders were not compared, so angles between the two bays are not reliable.')); } if (v) t.push(`The voltage comes from recorder ${v.rec.name} (${v.rec.map.bays[v.bay].name}). ` + (known(S, v.rec) ? `The clocks were compared, which is good to about 0.1 ms or ${(deg() / 10).toFixed(0)}°.` : `The clocks of the two recorders were not compared: 1 ms of difference turns every angle between voltage and current by ${deg().toFixed(0)}°. Do not rely on direction, impedance and fault location.`) + ' It is right for this bay until the breaker opens.');
        if (i) t.push(`The second CT comes from recorder ${i.rec.name}. ` + (known(S, i.rec) ? 'The merged current is least sure in the first cycle of the fault, because two recorders filter and sample differently.' : 'The clocks of the two recorders were not compared, so the merged current is not reliable.')); return t.join(' ');
    }
    const ownRemark = () => S && S.cur >= 0 && !S.sv.bays[S.cur].fault ? 'No trip or breaker signal of this bay worked and its current stayed near the load: the fault is most likely on another bay, and the type and distance below are then not those of this bay.' : '';

    // ---- The bay bar ----
    const BTN = (id, text, tip) => `<button type="button" class="btn-default btn-small" data-s="${id}" title="${esc(tip)}">${text}</button>`;
    function paint() {
        let bar = $('stnBar'); overview(); if (!S && !offer) { if (bar) { bar.remove(); size(); } return; }
        if (!bar) { bar = document.createElement('div'); bar.id = 'stnBar'; document.querySelector('.control-panel').after(bar); bar.addEventListener('click', click); bar.addEventListener('change', change); ['pointerover', 'pointerleave'].forEach(k => bar.addEventListener(k, hover)); if (window.ResizeObserver) new ResizeObserver(size).observe(bar); }
        if (!S) { const n = offer.map.bays.filter(b => b.hasI).length; bar.innerHTML = `<span class="stn-note">${n > 1 ? `This record may hold ${n} bays.` : 'This record may hold several bays.'} It is shown whole.</span><div class="stn-tools">${BTN('split', 'Open Bay by Bay…', 'Check the bays in the Channel Map, then see one bay at a time')}${BTN('no', 'Keep Whole', 'Leave the record as it is')}</div>`; size(); return; }
        const cur = over ? -2 : S.cur, home = isMate(S) ? fastsOf(S).find(x => x.id === S.from) || fastsOf(S)[0] : S, homeBay = home === S || cur < 0 ? cur : bayIn(home, cur, S), chip = (b, n, on, act, note) => { const x = S.map.bays[b], o = S.sv.bays[b], off = idle(b), t = [x.type, o.fault ? 'fault current, trip or breaker signal of this bay' : o.disturbed ? 'saw the disturbance' : 'no disturbance', off ? (x.hasI ? 'no current in the whole record' : 'no voltage in the whole record') : ''].filter(Boolean).join(' · ');
            return `<button type="button" class="stn-bay${on && b === act ? ' active' : ''}${off ? ' off' : ''}" data-r="${n}" data-b="${b}" aria-pressed="${on && b === act}" title="${esc(x.name + ': ' + t + (note || ''))}">${o.fault ? '<i class="stn-dot red"></i>' : o.disturbed ? '<i class="stn-dot"></i>' : ''}${esc(x.name)}</button>`; };
        let v = ''; if (cur >= 0) {
            const p = volt(cur), far = p.sets.some(f => f.rec), clock = far && !known(S, p.sets[0].rec), w = S.want[S.map.bays[cur].name] ?? 'auto', name = (s) => S.map.bays[s.bay].name + (s.sub ? ' ' + s.sub : ''), own = S.sv.vsets.some(s => s.bay === cur), opt = (val, t) => `<option value="${val}"${String(w) === String(val) ? ' selected' : ''}>${esc(t)}</option>`;
            v = `<label class="stn-volt${p.chk ? ' chk' : ''}" title="${far ? esc(borRemark()) : p.chk ? 'Taken from another bay or bus. Please check that this bay was on that bus.' : 'The voltage used with the currents of this bay'}">Voltage <select data-s="volt" aria-label="Voltage of this bay">${opt('auto', 'Automatic: ' + ((() => { const q = w === 'auto' ? p : C.pickVoltage(S.sv, S.map, cur, 'auto'); return q.how === 'own' ? 'Own PT' : q.sets.length ? q.sets[0].rec ? q.sets[0].name : name(q.sets[0]) : 'None'; })()))}${own ? opt('own', 'Own PT') : ''}${S.sv.vsets.map((s, i) => s.bay !== cur ? opt(i, name(s) + (s.live ? '' : ' (dead)')) : '').join('')}${opt('none', 'No Voltage')}${others('V', w)}</select>${clock ? '<b>Clock Not Compared</b>' : p.chk ? '<b>Please Check</b>' : ''}</label>`;
            if (R && S.map.bays[cur].hasI && !S.slow) { const i = ct2(cur), l = others('A', i ? i.key : ''); if (l) v += `<label class="stn-volt${i && !known(S, i.rec) ? ' chk' : ''}" title="For a bay between two breakers whose second CT is in another recorder. Choose it here, then press Merge Two CTs…">Second CT <select data-s="ct2" aria-label="Second CT of this bay"><option value="">None</option>${l}</select>${i && !known(S, i.rec) ? '<b>Clock Not Compared</b>' : ''}</label>`; }
        }
        if (cur >= 0) {
            const a = addOf(cur), w = a ? addKey(a.rec, a.bay) : '', me = S.map.bays[cur], base = (x) => C.core(C.norm(x)).name || C.norm(x), g = recs().filter(x => x === S || (!S.slow && !x.slow)).map(x => { const l = x.map.bays.map((y, b) => ({ y, b })).filter(({ b }) => !(x === S && b === cur) && (x.sv.bays[b].iLive || x.sv.bays[b].vPre)).map(({ y, b }) => { const k = addKey(x, b), same = y.type === 'Transformer' && me.type === 'Transformer' && base(y.name) === base(me.name); return `<option value="${esc(k)}"${k === w ? ' selected' : ''}>${esc((x === S ? '' : x.name + ': ') + y.name + (same ? ' (same transformer)' : ''))}</option>`; }); return l.length ? R ? `<optgroup label="${esc(x === S ? 'This Recorder' : x.name + (known(S, x) ? '' : ' (clock not compared)'))}">${l.join('')}</optgroup>` : l.join('') : ''; }).join('');
            if (g) v += `<label class="stn-volt${a && !known(S, a.rec) ? ' chk' : ''}" title="Show the signals of a second bay on this page: the other side of a transformer, or the parallel line (its IN can then be used for the mutual compensation in Fault Analysis)">Add Bay <select data-s="add" aria-label="Second bay on this page"><option value="">None</option>${g}</select>${a && !known(S, a.rec) ? '<b>Clock Not Compared</b>' : ''}</label>`;
        }
        const o = cur >= 0 && S.sv.bays[cur], two = o && ((o.nCt > 1 && !o.cores) || ct2(cur)) && !(virtualSignals || []).some(x => x.type === 'math' && /^[+-]$/.test(x.op)), at = bar.querySelector('.stn-bays'), sx = at ? at.scrollLeft : null;
        // Fast | Slow: the same bay in the waveforms and in the RMS record of the recorder
        let sw = ''; if (R && !over) { const fs = isMate(S) ? fastsOf(S) : [S, ...R.filter(x => x !== S && !isMate(x) && slowOf(x) && slowOf(x) === slowOf(S))].sort((a, b) => a.at - b.at), sl = isMate(S) ? S : slowOf(S); if (sl) {
            const len = (x) => { const c = x.ov.curves.map(y => y.I || y.V).filter(Boolean)[0]; return c ? (c[c.length - 1][0] - 0).toFixed(1) + ' s' : ''; }, btn = (x, t, tip) => { const b = x === S ? cur : cur < 0 ? -1 : bayIn(x, cur, S); return `<button type="button" class="stn-bay${x === S ? ' active' : ''}" data-r="${R.indexOf(x)}" data-b="${b}" data-kind="1" aria-pressed="${x === S}"${b === -1 && cur >= 0 ? ' disabled' : ''} title="${esc(b === -1 && cur >= 0 ? 'This bay is not in that record' : `${tip}, ${x.full.baseName}, ${len(x)}`)}">${esc(t)}</button>`; };
            sw = `<div class="stn-kind" role="group" aria-label="Fast or slow record">${fs.map((x, i) => btn(x, fs.length > 1 ? `Fast ${i + 1}` : 'Fast', 'Waveforms')).join('')}${btn(sl, 'Slow', 'RMS values over a longer time')}</div>`; } }
        const more = many(); bar.innerHTML = `<div class="stn-bays" role="group" aria-label="Bays of this record"><button type="button" class="stn-bay whole${over ? ' active' : ''}" data-s="over" aria-pressed="${over}" title="All bays side by side: what each one saw, its trips and its breaker times">Station Overview</button>${mains().map((x) => { const n = R ? R.indexOf(x) : 0, on = x === home, me = S; const y = slowOf(x); return (more ? `<span class="stn-rn" title="${esc(x.full.baseName)}">${esc(x.name)}</span>` : '') + use(x, () => order().map(b => chip(b, n, on, homeBay)).join('')) + (y ? use(y, () => order().filter(b => bayIn(x, b, y) < 0 && S.map.bays[b].hasI).map(b => chip(b, R.indexOf(y), y === me, cur, ' (slow record only)')).join('')) : ''); }).join('')}<button type="button" class="stn-bay whole${cur === -1 ? ' active' : ''}" data-b="-1" aria-pressed="${cur === -1}" title="All channels of the record on one page${more ? esc(' (recorder ' + S.name + ')') : ''}">Whole Record</button></div><div class="stn-tools">${sw}${v}${two ? BTN('ctsum', 'Merge Two CTs…', 'This bay has two sets of CTs (two breakers). Join them into the line current, added or subtracted') : ''}${BTN('recs', R ? 'Recorders…' : 'Add Record…', R ? 'The recorders that are open together: their names, their clocks, add or take out a record' : 'Open the record of another recorder of this station together with this one')}${BTN('map', 'Channel Map…', 'See and change which channel belongs to which bay' + (more ? ' (recorder ' + S.name + ')' : ''))}${cur >= 0 ? BTN('normal', 'Open as Normal Record', 'Open this bay in a new browser tab as a record of its own, with the L / R tabs for the other end of the line') : ''}</div>`;
        const box = bar.querySelector('.stn-bays'), a = box.querySelector('.active'); if (sx !== null) box.scrollLeft = sx; if (a && (a.offsetLeft < box.scrollLeft || a.offsetLeft + a.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = a.offsetLeft - 20; size();
    }
    // the sets of the other recorders for a list: voltages with a signal, or currents
    const others = (unit, w) => (R || []).filter(x => x !== S && x.slow === S.slow).map(x => { const l = []; x.map.bays.forEach((y, b) => C.baySets(x.map, x.c.an, b).filter(s => s.unit === unit).forEach((s, q, a) => { if (unit === 'V' ? !x.sv.vsets.some(v => v.bay === b && v.live && v.ix[0] === s.ix[0]) : !x.sv.bays[b].iLive) return; const k = borKey(x, unit, q, b); l.push(`<option value="${esc(k)}"${k === w ? ' selected' : ''}>${esc(x.name + ': ' + y.name + (a.length > 1 && s.sub ? ' ' + s.sub : ''))}</option>`); })); return l.length ? `<optgroup label="${esc(x.name + (known(S, x) ? '' : ' (clock not compared)'))}">${l.join('')}</optgroup>` : ''; }).join('');
    // ---- The station overview ----
    // a transformer whose two sides are in two recorders: the current goes in on one side and out on the other, so the fault is not in it
    const through = (b) => { if (!R) return ''; const me = S, x = S.map.bays[b], o = S.sv.bays[b]; if (x.type !== 'Transformer' || !o.dir || o.fault) return ''; const t = R.find(y => y !== me && y.map.bays.some((z, i) => z.type === 'Transformer' && C.norm(z.name) === C.norm(x.name) && y.sv.bays[i].dir && y.sv.bays[i].dir !== o.dir && !y.sv.bays[i].fault)); return t ? t.name : ''; };
    // what a bay did, in words: [text, colour class, explanation]
    function verdict(b) {
        const o = S.sv.bays[b], x = S.map.bays[b], off = idle(b);
        if (o.trip.length) return ['Fault on This Bay', 'red', 'A trip signal of this bay worked'];
        if (o.fault) return o.cb.length ? ['Breaker Operated', 'red', 'A breaker signal of this bay changed'] : ['Likely Fault', 'red', 'The current rose far above the load; no trip signal of this bay worked or is recorded'];
        if (off) return [x.hasI ? 'No Current' : 'No Voltage', 'off', x.hasI ? 'No current in the whole record' : 'No voltage in the whole record'];
        { const t = o.disturbed && through(b); if (t) return ['Carried It Through', 'amber', `The fault current went through this transformer: in on one side, out on the other (its other side is in recorder ${t})`]; }
        if (o.dir === 'reverse' && o.disturbed) return ['Fed the Fault', 'amber', 'The fault current came out of this bay: the fault is not on it'];
        if (o.dir === 'forward' && o.disturbed) return ['Fault Ahead', 'amber', 'The fault current went into this bay, but nothing of this bay tripped: the fault is probably beyond its far end'];
        return o.disturbed ? ['Saw the Disturbance', 'amber', 'The current or voltage changed by more than 10 %'] : ['No Change', '', 'The current and the voltage changed by less than 10 %'];
    }
    // the bays of all recorders: { r: place of the recorder, x: recorder, b: bay, o: what it saw, name }; a name found in two recorders gets the recorder added
    function allBays() {
        const l = []; mains().forEach((x) => use(x, () => order().forEach(b => l.push({ r: R ? R.indexOf(x) : 0, x, b, o: x.sv.bays[b], name: x.map.bays[b].name })))); const n = new Map(); l.forEach(i => n.set(i.name, (n.get(i.name) || 0) + 1)); l.forEach(i => { if (many() && n.get(i.name) > 1) i.name += ` (${i.x.name})`; }); return l;
    }
    function headline(l) {
        const nm = (a) => a.map(i => i.name).join(', '), it = many() ? 'these records' : 'this record', tr = l.filter(i => i.o.trip.length), fl = l.filter(i => i.o.fault && !i.o.trip.length), fw = l.filter(i => i.o.dir === 'forward' && i.o.disturbed && !use(i.x, () => through(i.b)));
        if (tr.length) return ['red', `Fault on ${nm(tr)}`]; if (fl.length) return ['red', `Look at ${nm(fl)} first`]; if (!l.some(i => i.o.disturbed)) return ['', `No disturbance found in ${it}`];
        return ['amber', fw.length ? `No bay of ${it} tripped. The fault current went towards ${nm(fw)}: the fault is probably beyond ${fw.length > 1 ? 'these bays' : 'this bay'}` : `No bay of ${it} shows a fault of its own: the fault was elsewhere`];
    }
    const msTxt = (t) => (t * 1000).toFixed(1).replace(/^-0\.0$/, '0.0');
    // the time of the first sample of a recorder on the axis of the overview (s): zero is the trigger of the record, of the first recorder when there are several
    const zero = (x) => R ? x.at - R[0].trg : (cfgData && cfgData.startTimeSec) || 0;
    const clockText = (x) => x === R[0] ? 'its trigger is time 0' : x.how === 'voltage' ? (x.off ? `clock corrected by ${sec(x.off)}` : 'clocks agree') + (x.pair ? `, compared by the voltages ${x.pair.join(' and ')}` : '') + (known(R[0], x) ? '' : `; that recorder stands by its time stamps, so times against ${R[0].name} are approximate`) : x.how === 'hand' ? `clock shifted by hand, ${sec(x.off)}` : 'by its time stamps only: times from other recorders are approximate';
    const sec = (v) => Math.abs(v) >= 1800 && Math.abs(v / 1800 - Math.round(v / 1800)) < 0.003 ? `${v > 0 ? '+' : '-'}${Math.abs(Math.round(v / 1800) / 2)} h` : Math.abs(v) >= 1 ? `${v > 0 ? '+' : ''}${v.toFixed(3)} s` : `${v > 0 ? '+' : ''}${(v * 1000).toFixed(2)} ms`;
    function overview() {
        let v = $('stnView'); document.body.classList.toggle('stn-over', !!(S && over)); ovCharts.forEach(c => c.destroy()); ovCharts = []; if (!S || !over) { if (v) v.remove(); return; }
        if (!v) { v = document.createElement('div'); v.id = 'stnView'; document.querySelector('.main-container').before(v); v.addEventListener('click', ovClick); v.addEventListener('change', ovChange); }
        try { if (!S.ov) S.ov = C.overview(S.c, C.readColumns(S.c, S.full.dat), S.map, S.sv, S.slow); } catch (e) { console.error(e); over = false; document.body.classList.remove('stn-over'); v.remove(); return; }
        const L = mains(), multi = many(), all = allBays(), [hc, ht] = headline(all), first = L.filter(x => x.ov.start !== null).map(x => x.ov.start + zero(x)), st = first.length ? Math.min(...first) : null, dirs = { forward: 'Into the Bay', reverse: 'Out of the Bay', '': '--' }, slow = L[0].slow, nD = L.some(x => x.c.nD);
        const about = (x) => R && !known(R[0], x) ? 'about ' : '', cols = 6 + (slow ? 0 : 2) + (nD ? 1 : 0);
        const row = ({ r, x: rec, b, o }) => { const x = S.map.bays[b], [vt, vc, why] = verdict(b), p = volt(b), sig = [], ms = (t) => t === null || rec.ov.start === null ? '' : about(rec) + (t + (rec.ov.start + zero(rec) - st) * 1000).toFixed(1) + ' ms'; if (o.trip.length) sig.push(`<span title="${esc(o.trip.join(', '))}">Trip ${ms(o.tTrip)}</span>`); if (o.cb.length) sig.push(`<span title="${esc(o.cb.join(', '))}">Breaker ${ms(o.tCb)}</span>`);
            return `<tr class="${vc === 'off' ? 'off' : ''}"><td><button type="button" class="stn-bay" data-r="${r}" data-b="${b}" title="Open this bay">${esc(x.name)}</button></td><td>${x.type}</td><td title="${esc(why)}"><b class="stn-v ${vc}">${vt}</b></td><td>${x.hasI && o.iLive ? `${amp(o.load)} to <b>${amp(o.max)}</b>${o.load > 0.02 * (o.rated || 1) ? ` (${(o.max / o.load).toFixed(1)} times)` : ''}` : '--'}</td>${slow ? '' : `<td>${o.iLive ? amp(o.inMax) : '--'}</td><td>${dirs[o.dir]}</td>`}<td>${o.vPre ? `${kv(o.vMin || o.vPre)} (${(100 * (1 - o.dip)).toFixed(0)} %)` : '--'}</td>${nD ? `<td>${sig.join(', ') || (o.nTrip + o.nCb ? 'None worked' : '<span title="No trip or breaker signal is assigned to this bay in the Channel Map">None assigned</span>')}</td>` : ''}<td>${p.sets.length ? (p.how === 'own' ? 'Own PT' : esc(p.sets[0].rec ? p.sets[0].name : S.map.bays[p.sets[0].bay].name + (p.sets[0].sub ? ' ' + p.sets[0].sub : ''))) + (p.chk ? ` <b class="stn-q" title="${p.sets[0].rec && !known(S, p.sets[0].rec) ? 'The clocks of the two recorders were not compared' : 'Please check that this bay was on that bus'}">?</b>` : '') : 'None'}</td></tr>`; };
        const table = L.map((x) => (multi ? `<tr class="stn-rec"><td colspan="${cols}"><b>${esc(x.name)}</b> <span>${esc((x.full.baseName !== x.name ? x.full.baseName + ', ' : '') + clockText(x))}</span></td></tr>` : '') + use(x, () => all.filter(i => i.x === x).map(row).join(''))).join('');
        const none = L.reduce((n, x) => n + x.map.dg.filter(y => y.bay < 0).length, 0), names = new Map(all.map(i => [i.r + ':' + i.b, i.x.map.bays[i.b].name])), evs = L.flatMap((x) => x.ov.ev.map(e => ({ e, x, r: R ? R.indexOf(x) : 0, t: e.t + zero(x) }))).filter(i => !ovSet.key || i.e.key).sort((a, b) => a.t - b.t), evRow = ({ e, x, r, t }) => { const b = x.map.dg[e.d].bay, ab = about(x) ? '~ ' : ''; return `<tr class="${e.key}"><td>${ab}${msTxt(t)}</td>${st === null ? '' : `<td>${ab}${msTxt(t - st)}</td>`}${multi ? `<td>${esc(x.name)}</td>` : ''}<td>${b < 0 ? 'Recorder' : esc(names.get(r + ':' + b) || x.map.bays[b].name)}</td><td class="nm">${esc(x.c.dg[e.d].name)}</td><td>${e.to ? 'High' : 'Low'}</td></tr>`; };
        const live = all.filter(i => i.o.iLive && i.x.ov.curves[i.b].I).length, big = multi && live > PAL.length, mates = R ? R.filter(x => isMate(x)) : [];
        v.innerHTML = `<div class="stn-card"><div class="stn-ch"><h2 class="${hc}">${esc(ht)}</h2><span class="stn-act">${BTN('report', 'Station Report', 'Save this page as a report (HTML file): the table, the charts and the events of all bays')}${BTN('setsave', 'Save Station Setup', 'Save the Channel Maps, the recorder names, the chosen voltages and CTs and the line data of the bays as one file, for the next records of this station')}${BTN('setload', 'Load Station Setup…', 'Use a saved station setup with these records')}</span></div><p class="stn-hint">${esc([L[0].c.station, multi ? L.length + ' recorders' : L[0].c.device, R ? (R[0].trigTxt ? 'trigger ' + R[0].trigTxt : '') : cfgData && cfgData.triggerTimeStr !== '--' ? 'trigger ' + cfgData.triggerTimeStr : '', st !== null ? `disturbance starts at ${msTxt(st)} ms` : '', slow ? 'slow record (RMS values)' : ''].filter(Boolean).join(' · '))}</p>
<div class="stn-scroll"><table class="stn-t stn-sum"><thead><tr><th>Bay</th><th>Type</th><th>What Happened</th><th>Current, Before and Highest</th>${slow ? '' : '<th>Highest 3I0</th><th>Fault Current</th>'}<th>Lowest Voltage</th>${nD ? '<th>Trip and Breaker</th>' : ''}<th>Voltage Used</th></tr></thead><tbody>${table}</tbody></table></div>
<p class="stn-hint">RMS values, primary, voltage phase to earth.${slow ? ' A slow record gives no direction.' : ` Trip and breaker times count from the start of the disturbance. The direction takes the CTs as pointing into the bay; a CT wired the other way turns it round.`}${none && nD ? ` ${none} digital signals are not assigned to a bay (Channel Map).` : ''}</p></div>
<div class="stn-card"><div class="stn-ch"><h3>Highest Phase Current of Each Bay</h3><span>${big ? `<label><input type="checkbox" data-o="all"${ovSet.all ? ' checked' : ''}> All ${live} Bays</label> &nbsp; ` : ''}<label>Show <select data-o="rel"><option value="0">Amperes</option><option value="1"${ovSet.rel ? ' selected' : ''}>Times the Load</option></select></label></span></div>${big && !ovSet.all ? `<p class="stn-hint">The ${PAL.length} most affected bays.</p>` : ''}<div class="stn-cv${big && ovSet.all ? ' tall' : ''}"><canvas id="stnI"></canvas></div><h3>Lowest Phase Voltage, % of the Value Before</h3><div class="stn-cv v"><canvas id="stnV"></canvas></div></div>
${mates.length ? '<div class="stn-card"><h3>Before and After: the Slow Record</h3><p class="stn-hint">RMS values over the whole length of the slow record. The shaded part is where the fast record has the waveforms.</p><h4>Highest Phase Current of Each Bay</h4><div class="stn-cv"><canvas id="stnSI"></canvas></div><h4>Lowest Phase Voltage, % of the Value Before</h4><div class="stn-cv v"><canvas id="stnSV"></canvas></div><h4>Frequency</h4><div class="stn-cv v"><canvas id="stnSF"></canvas></div></div>' : ''}
${nD ? `<div class="stn-card"><div class="stn-ch"><h3>Events of All Bays (${evs.length})</h3><label><input type="checkbox" data-o="key"${ovSet.key ? ' checked' : ''}> Only Trip and Breaker</label></div>${evs.length ? `<div class="stn-evs"><table class="stn-t"><thead><tr><th>Time (ms)</th>${st === null ? '' : '<th>After the Start (ms)</th>'}${multi ? '<th>Recorder</th>' : ''}<th>Bay</th><th>Signal</th><th>State</th></tr></thead><tbody>${evs.slice(0, 1000).map(evRow).join('')}</tbody></table></div>${evs.length > 1000 ? '<p class="stn-hint">The first 1000 are shown.</p>' : ''}` : '<p class="stn-hint">No digital signal changed in this record.</p>'}</div>` : ''}`;
        ovDraw(all, st);
    }
    // the parts of the time axis (s) that the fast records cover, joined where they overlap
    const fastsOf0 = () => { const l = mains().filter(x => slowOf(x)).map(x => { const c = x.ov.curves.map(y => y.I || y.V).filter(Boolean)[0], a = zero(x); return c ? [a, a + c[c.length - 1][0]] : null; }).filter(Boolean).sort((p, q) => p[0] - q[0]), o = []; l.forEach(p => { const z = o[o.length - 1]; if (z && p[0] <= z[1]) z[1] = Math.max(z[1], p[1]); else o.push(p.slice()); }); return o; };
    const PAL = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1', '#14b8a6', '#d946ef'];
    function ovDraw(all, start, ink) {
        const css = getComputedStyle(document.body), txt = ink ? '#475569' : css.getPropertyValue('--text-muted').trim(), grid = ink ? '#e2e8f0' : css.getPropertyValue('--grid-color').trim(), f = 1000, st = start === null ? null : start * f;
        // more bays than colours: the most affected ones, unless all are asked for
        let l = all; if (many() && !ovSet.all && all.filter(i => i.o.iLive).length > PAL.length) { const top = new Set(all.filter(i => i.o.iLive).sort((a, b) => b.o.fault - a.o.fault || b.o.score - a.o.score).slice(0, PAL.length)); l = all.filter(i => top.has(i)); }
        const col = (i) => PAL[l.indexOf(i) % PAL.length], cv = (i) => i.x.ov.curves[i.b];
        const line = { id: 'stnStart', afterDatasetsDraw: (c) => { if (st === null) return; const x = c.scales.x.getPixelForValue(st), a = c.chartArea; if (x < a.left || x > a.right) return; c.ctx.save(); c.ctx.strokeStyle = txt; c.ctx.setLineDash([5, 4]); c.ctx.beginPath(); c.ctx.moveTo(x, a.top); c.ctx.lineTo(x, a.bottom); c.ctx.stroke(); c.ctx.restore(); } };
        const spans = R ? fastsOf0() : [], shade = { id: 'stnShade', beforeDatasetsDraw: (c) => { const a = c.chartArea, X = c.scales.x; c.ctx.save(); c.ctx.fillStyle = 'rgba(148,163,184,.22)'; spans.forEach(([p, q]) => { const u = Math.max(a.left, X.getPixelForValue(p)), w = Math.min(a.right, X.getPixelForValue(q)); if (w > u) c.ctx.fillRect(u, a.top, w - u, a.bottom - a.top); }); c.ctx.restore(); } };
        const mk = (id, sets, y, dec, long) => { const cv = $(id); if (!cv || !sets.length) { if (cv) cv.parentNode.outerHTML = '<p class="stn-hint">No signal for this chart.</p>'; return; }
            ovCharts.push(new Chart(cv.getContext('2d'), { type: 'line', data: { datasets: sets }, plugins: long ? [shade] : [line], options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true, interaction: { mode: 'nearest', axis: 'x', intersect: false }, elements: { point: { radius: 0, hitRadius: 4 }, line: { borderWidth: 1.6, tension: 0 } },
                scales: { x: { type: 'linear', min: Math.min(...sets.map(d => d.data[0].x)), max: Math.max(...sets.map(d => d.data[d.data.length - 1].x)), title: { display: true, text: long ? 'Time (s)' : 'Time (ms)', color: txt }, ticks: { color: txt, maxRotation: 0 }, grid: { color: grid } }, y: { beginAtZero: y !== 'Frequency (Hz)', title: { display: true, text: y, color: txt }, ticks: { color: txt }, grid: { color: grid }, afterFit: (a) => { a.width = 70; } } },
                plugins: { zoom: { pan: { enabled: false }, zoom: { wheel: { enabled: false }, pinch: { enabled: false }, drag: { enabled: false } } }, legend: { labels: { color: ink ? '#111827' : css.getPropertyValue('--text-main').trim(), boxWidth: 14, boxHeight: 3 } }, tooltip: { callbacks: { title: (i) => i.length ? long ? i[0].parsed.x.toFixed(2) + ' s' : i[0].parsed.x.toFixed(1) + ' ms' : '', label: (i) => `${i.dataset.label}: ${i.parsed.y.toFixed(dec)}${y === 'Current (A)' ? ' A' : y === 'Voltage (%)' ? ' %' : y === 'Frequency (Hz)' ? ' Hz' : ' times'}` } } } } })); };
        const pts = (i, a, k) => { const t0 = zero(i.x); return a.map(p => ({ x: (p[0] + t0) * f, y: p[1] * k })); };
        mk('stnI', l.filter(i => i.o.iLive && cv(i).I).map(i => ({ label: i.name, data: pts(i, cv(i).I, ovSet.rel ? 1 / Math.max(i.o.load, 0.02 * i.o.rated, 1e-6) : 1), borderColor: col(i) })), ovSet.rel ? 'Times the Load' : 'Current (A)', ovSet.rel ? 2 : 0);
        mk('stnV', l.filter(i => i.o.vPre && cv(i).V && cv(i).V[0][1] > 0).map(i => ({ label: i.name, data: pts(i, cv(i).V, 100 / cv(i).V[0][1]), borderColor: col(i) })), 'Voltage (%)', 1);
        if (!$('stnSI')) return; const sl = l.map(i => { const y = slowOf(i.x), b = y ? bayIn(y, i.b, i.x) : -1; return b < 0 ? null : { i, y, b, c: y.ov.curves[b], o: y.sv.bays[b], t0: zero(y) }; }).filter(Boolean), sp = (q, a, k) => a.map(p => ({ x: p[0] + q.t0, y: p[1] * k }));
        mk('stnSI', sl.filter(q => q.o.iLive && q.c.I).map(q => ({ label: q.i.name, data: sp(q, q.c.I, ovSet.rel ? 1 / Math.max(q.o.load, 0.02 * q.o.rated, 1e-6) : 1), borderColor: col(q.i) })), ovSet.rel ? 'Times the Load' : 'Current (A)', ovSet.rel ? 2 : 0, true);
        mk('stnSV', sl.filter(q => q.o.vPre && q.c.V).map(q => ({ label: q.i.name, data: sp(q, q.c.V, 100 / q.o.vPre), borderColor: col(q.i) })), 'Voltage (%)', 1, true);
        mk('stnSF', R.filter(x => isMate(x) && x.ov.hz && x.ov.hz.length).slice(0, PAL.length).map((x, n) => ({ label: fastsOf(x)[0].name, data: x.ov.hz.map(p => ({ x: p[0] + zero(x), y: p[1] })), borderColor: PAL[n] })), 'Frequency (Hz)', 3, true);
    }
    function ovClick(e) { const t = e.target.closest('button[data-s]'); if (t) { if (t.dataset.s === 'report') report(); else if (t.dataset.s === 'setsave') setupSave(); else setupPick(); return; } const b = e.target.closest('button[data-b]'); if (b) { b.classList.add('busy'); setTimeout(() => goTo(+b.dataset.r, +b.dataset.b), 20); } }
    function ovChange(e) { const o = e.target.dataset.o; if (o === 'rel') ovSet.rel = e.target.value === '1'; else if (o === 'key') ovSet.key = e.target.checked; else if (o === 'all') ovSet.all = e.target.checked; else return; const y = window.scrollY; overview(); window.scrollTo(0, y); }
    // ---- Station report: the overview as an HTML file, with the charts on white ----
    function report() {
        if (!S || !over) return false; const all = allBays(), L = mains(), first = L.filter(x => x.ov.start !== null).map(x => x.ov.start + zero(x)), st = first.length ? Math.min(...first) : null;
        ovCharts.forEach(c => c.destroy()); ovCharts = []; ovDraw(all, st, true); const pic = {}; ovCharts.forEach(c => { pic[c.canvas.id] = c.toBase64Image('image/png', 1); });
        const v = $('stnView').cloneNode(true); v.querySelectorAll('.stn-act, .stn-ch label, .stn-ch > span').forEach(e => e.remove()); v.querySelectorAll('canvas').forEach(c => { const i = document.createElement('img'); if (pic[c.id]) { i.src = pic[c.id]; c.parentNode.replaceWith(i); } else c.remove(); }); v.querySelectorAll('button').forEach(b => b.replaceWith(b.textContent)); v.querySelectorAll('[title]').forEach(e => e.removeAttribute('title'));
        if (ovSet.rel) v.querySelectorAll('h3, h4').forEach(h => { if (/^Highest Phase Current/.test(h.textContent)) h.textContent += ', Times the Load'; });
        const files = recs().map(x => `<tr><td>${esc(R ? x.name : S.c.device || '--')}</td><td>${esc(x.full.baseName)}</td><td>${x.slow ? 'Slow (RMS values)' : 'Waveforms'}</td><td>${esc(R ? x.trigTxt || '--' : cfgData.triggerTimeStr)}</td><td>${esc(R ? isMate(x) ? 'clock of the fast record' : clockText(x) : '--')}</td></tr>`).join(''), name = `${L[0].c.station || 'station'} station report`.replace(/[^\w\u00C0-\u024F\u0400-\u04FF .-]+/g, '_').trim();
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(name)}</title><style>
body{font-family:Segoe UI,Arial,sans-serif;margin:24px auto;max-width:1100px;padding:0 12px;color:#111;font-size:13px}h1{font-size:20px;margin:0 0 4px}h2{font-size:17px;margin:18px 0 4px}h2.red,.stn-v.red,tr.trip td{color:#b91c1c}h2.amber,.stn-v.amber,tr.cb td{color:#b45309}h3{font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:3px;margin:22px 0 6px}h4{margin:12px 0 4px}
table{border-collapse:collapse;width:100%;margin:6px 0}td,th{border:1px solid #ccc;padding:3px 6px;text-align:left;vertical-align:top}th,.stn-rec td{background:#f1f5f9}tr.off td{color:#666}.stn-hint,.muted{color:#555;font-size:12px}img{width:100%}tr,img{page-break-inside:avoid}@media print{h3,h4{page-break-after:avoid}}</style></head><body>
<h1>Station Report: ${esc(L[0].c.station || '')}</h1><div class="muted">Comtrade Analyzer v${APP_VERSION}, report made ${new Date().toLocaleString()}</div>${v.innerHTML}
<h3>Records Used</h3><table><thead><tr><th>Recorder</th><th>File</th><th>Kind</th><th>Trigger</th><th>Clock</th></tr></thead><tbody>${files}</tbody></table></body></html>`;
        put(new Blob([html], { type: 'text/html' }), name + '.html'); overview(); return true;
    }
    const put = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); };

    // ---- Station setup: one file with what was set for a station, for its next records ----
    // Channel Maps, recorder names, chosen voltages, second CTs, added bays, line data. Clock corrections belong to one event and are not in it.
    const LINE_KEYS = () => FA_PARAMS.concat(FA_SRC, ['units', 'lpNote', 'vn']);
    function setupOut() {
        saveViewState(); const l = recs(), ref = (k) => (k || '').replace(/^(x|b)\|([^|]*)\|/, (m, t, id) => `${t}|#${l.findIndex(x => (x.id || '') === id)}|`), refs = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, ref(v)]));
        return { kind: 'comtrade-analyzer station setup', version: 1, station: mains()[0].c.station, at: Date.now(), recorders: l.map(x => use(x, () => {
            const lines = Object.assign({}, x.lines), keys = LINE_KEYS(); x.map.bays.forEach((b, i) => { let f = null; try { const v = JSON.parse(sessionStorage.getItem(STATE_KEY + '.bay.' + viewKey(i)) || 'null'); f = v && v.sections && v.sections.fa; } catch (e) {} if (!f) return; const d = JSON.parse(defaults || '{}'), o = {}; keys.forEach(k => { if (f[k] !== undefined) o[k] = f[k]; }); if (keys.some(k => k in o && JSON.stringify(o[k]) !== JSON.stringify(d[k]))) lines[b.name] = o; });
            const want = {}; Object.entries(x.want || {}).forEach(([k, v]) => { if (v === 'auto') return; if (typeof v !== 'number') { want[k] = ref(v); return; } const s = x.sv.vsets[v]; if (s) want[k] = { bay: x.map.bays[s.bay].name, q: s.q }; });
            return { name: x.name || '', slow: !!x.slow, map: mapOut(x.c, x.map), want, ct: refs(x.ct), add: refs(x.add), lines };
        })) };
    }
    function setupSave() { const o = setupOut(); put(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }), `${o.station || 'station'} setup.json`.replace(/[\\/:*?"<>|]+/g, '_')); }
    function setupPick() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.JSON'; i.id = 'stnSetupFile'; i.hidden = true; document.body.appendChild(i); i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (f) f.text().then(t => setupLoad(t, f.name)); }); i.addEventListener('cancel', () => i.remove()); i.click(); }
    const plain = (o) => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    async function setupLoad(text, file) {
        let o; try { o = JSON.parse(text); } catch (e) { o = null; } if (!o || o.kind !== 'comtrade-analyzer station setup' || !Array.isArray(o.recorders) || !o.recorders.length || !o.recorders.every(q => q && mapOk(q.map))) { appAlert(`"${file}" is not a Station Setup of this app.`); return; }
        const l = recs(), free = new Set(o.recorders.map((q, i) => i)), to = new Map();   // which recorder of the file is which open one: the most channel names in common
        l.map((x, n) => o.recorders.map((q, i) => ({ n, i, s: mapOk(q.map) && !!q.slow === !!x.slow && C.norm(q.map.station) === C.norm(x.c.station) ? share(q.map, x.c) + (q.map.device === x.c.device ? 0.001 : 0) : 0 }))).flat().filter(m => m.s >= 0.8).sort((a, b) => b.s - a.s).forEach(m => { if (free.has(m.i) && !to.has(m.n)) { to.set(m.n, m.i); free.delete(m.i); } });
        if (!to.size) { appAlert(`"${file}" does not fit these records: no recorder in it has the same station and channel names.`); return; } if (busy) return; busy = true;
        try {
            const out = []; for (let n = 0; n < l.length; n++) {
                const x = l[n]; if (!to.has(n)) { out.push(x); continue; } const q = o.recorders[to.get(n)], dat = x.full.dat || await x.file.arrayBuffer(), c = x.c, k = C.readColumns(c, dat), auto = C.detect(c.an, c.dg, C.setCheck(c, k.col, x.slow)), full = Object.assign({}, x.full, { dat }), N = analyse(full, mapFrom(q.map, c, auto)); if (!N) throw new Error('no samples'); N.auto = auto;
                ['id', 'name', 'file', 'at', 'trg', 'off', 'how', 'pair', 'grp', 't', 'trigTxt', 'of'].forEach(f => { if (x[f] !== undefined) N[f] = x[f]; }); extras(N); N.full.raw = null; if (x !== S) { N.full.dat = null; delete N.auto; } N.q = q; out.push(N);
            }
            if (R) out.forEach(x => { const nm = x.q && typeof x.q.name === 'string' && x.q.name.trim(); if (nm && !out.some(y => y !== x && y.name === nm)) x.name = nm; });
            // the recorders are numbered in the file: a choice that points to one that is not open is left out
            const back = (k) => { const m = /^(x|b)\|#(-?\d+)\|([\s\S]*)$/.exec(k); if (!m) return k; const n = [...to].find(([, i]) => i === +m[2]); return n ? `${m[1]}|${out[n[0]].id || ''}|${m[3]}` : null; }, backs = (p) => Object.fromEntries(Object.entries(plain(p)).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, back(v)]).filter(([, v]) => v)), keys = LINE_KEYS();
            out.forEach(x => {
                const q = x.q; if (!q) return; delete x.q; x.ct = backs(q.ct); x.add = backs(q.add); x.want = {}; Object.entries(plain(q.want)).forEach(([k, v]) => { if (typeof v === 'string') { const b = back(v); if (b) x.want[k] = b; } else if (v && typeof v === 'object') { const i = x.sv.vsets.findIndex(s => s.q === v.q && x.map.bays[s.bay].name === v.bay); if (i >= 0) x.want[k] = i; } });
                x.lines = {}; Object.entries(plain(q.lines)).forEach(([k, v]) => { const p = {}; keys.forEach(f => { const y = plain(v)[f]; if (['string', 'number', 'boolean'].includes(typeof y)) p[f] = y; }); if (Object.keys(p).length) x.lines[k] = p; });
            });
            const n0 = l.indexOf(S), name = S.cur >= 0 ? S.map.bays[S.cur].name : '', N = out[n0], w = N.map.bays.findIndex(b => b.name === name); lent.clear(); clearViews(); seen = new Set(); const b = w >= 0 ? w : use(N, () => worst());
            out.forEach(x => { if (x !== N && !(x.cur >= 0)) use(x, () => { S.cur = worst(); }); }); if (R) await prep(out, N, b); if (R) R = out; S = N; S.cur = -2; over = true; show(b, true); if (R) putSet(); let kept = 0; [...to.keys()].forEach(n => use(out[n], () => { if (keepMap()) kept++; }));
            showToast(`<b>Station setup used for ${to.size === l.length ? l.length > 1 ? `all ${l.length} records` : 'this record' : `${to.size} of ${l.length} records`}.</b>${kept < to.size ? ' The Channel Maps could not be kept in this browser.' : ''}`, 'toast-auto');
        } catch (e) { console.error(e); paint(); appAlert('The station setup could not be used: ' + (e && e.message ? e.message : e)); } finally { busy = false; }
    }
    // a tool or an analysis works on a bay: from the overview it first goes to the bay that was open last (at the start the most affected one)
    const FREE = new Set(['homeBtn', 'themeToggleBtn', 'loadConfigBtn', 'settingsToggle']), FREE_ACT = new Set(['open', 'recent', 'recinfo', 'help', 'helpcalc', 'about', 'install', 'chanmap', 'baydetect', 'report']);
    document.addEventListener('click', (e) => {
        if (!S || !over || !e.target.closest) return; const t = e.target.closest('.tool-btn'), m = e.target.closest('.mb-item'); if (e.target.closest('#themeToggleBtn')) { setTimeout(() => { if (over) overview(); }, 60); return; }
        if (t ? !FREE.has(t.id) : m && !m.disabled && !(m.dataset.click ? FREE.has(m.dataset.click) : FREE_ACT.has(m.dataset.act))) show(S.cur);
    }, true);
    document.addEventListener('keydown', (e) => { if (S && over && (e.key === 'F4' || (e.key === 'F2' && e.shiftKey))) show(S.cur); }, true);
    window.addEventListener('beforeprint', () => { if (S && over) show(S.cur); });   // the printed report is that of a bay
    // the parts of the page that stick under the toolbar leave room for the bar (on phones the bar scrolls with the page)
    function size() { const bar = $('stnBar'); document.documentElement.style.setProperty('--stn-h', bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight + 'px' : '0px'); }
    function click(e) {
        const b = e.target.closest('button'); if (!b) return; if (b.dataset.b !== undefined) { const n = +b.dataset.b; const rn = R && b.dataset.r !== undefined ? +b.dataset.r : R ? R.indexOf(S) : 0; if (n === S.cur && !over && (!R || R[rn] === S)) return; b.classList.add('busy');
            const to = target(b); if (to[1] === S.cur && !over && (!R || R[to[0]] === S)) { paint(); return; } if (R && isMate(R[to[0]]) && !isMate(R[rn])) R[to[0]].from = R[rn].id; else if (R && isMate(R[to[0]]) && !isMate(S)) R[to[0]].from = S.id;
            if (busy) return; const seen = preview(R ? R[to[0]] : S, to[1]), t0 = performance.now(); let gone = false; const go = async () => { if (gone) return; gone = true; clicked = t0; await goTo(...to); if (!firstLook.on) pvOff(); };
            if (seen) { requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 150); } else setTimeout(go, 20); return; }
        const s = b.dataset.s; if (s === 'over') { if (!over) { over = true; save(); paint(); window.scrollTo(0, 0); } } else if (s === 'recs') openSet(); else if (s === 'map' || s === 'split') openMap(); else if (s === 'no') { offer = null; paint(); } else if (s === 'normal') openNormal(b); else if (s === 'ctsum') { openCtSum(); const n = $('ctSumName'); if (n) n.value = 'Line Current'; }
    }
    async function change(e) {
        const k = e.target.dataset.s, v = e.target.value; if (k !== 'volt' && k !== 'ct2' && k !== 'add') return; const name = S.map.bays[S.cur].name, me = S, was = [S.want[name], (S.ct || {})[name], (S.add || {})[name]]; if (busy) { paint(); return; } busy = true; e.target.disabled = true;
        if (k === 'volt') S.want[name] = /^\d+$/.test(v) ? +v : v; else if (k === 'add') { S.add = S.add || {}; if (v) S.add[name] = v; else delete S.add[name]; } else { S.ct = S.ct || {}; if (v) S.ct[name] = v; else delete S.ct[name]; }
        try { if (R) await prep(R, S, S.cur); if (S === me) { show(S.cur, true); if (k === 'add') setIp(); } } catch (x) { console.error(x); S.want[name] = was[0]; if (was[0] === undefined) delete S.want[name]; if (S.ct) { S.ct[name] = was[1]; if (!was[1]) delete S.ct[name]; } if (S.add) { S.add[name] = was[2]; if (!was[2]) delete S.add[name]; } paint(); appAlert('The file of the other recorder could not be read again. Open the records of the station once more.'); } finally { busy = false; }
    }
    // the parallel line beside a line: its IN is chosen as the IN of the parallel line in Fault Analysis (the compensation itself stays as it is set)
    function setIp(quiet) {
        const a = addOf(S.cur); if (!a || !a.line) return; const l = added(S.cur), f = l.find(x => x.sum), t = f ? f.sum : l[0] && l[0].n >= 0 ? a.rec.c.an[l[0].n].name : '', x = t && cfgData.analogs.find(c => c.name.endsWith(t)); if (!x) return;
        faState.ip = x.name; saveViewState(); if (!quiet) showToast(`<b>IN of the parallel line: ${esc(x.name)}.</b> Switch the compensation on in Fault Analysis, Parallel Line Effect, and enter R0M and X0M there.`, 'toast-auto');
    }
    // the bay as a record of its own in a new browser tab: it goes through the list of recent records, the files stay on this computer
    // of an ASCII record the samples are the text of the file, not the numbers of the page
    async function bayFile() { if (!S || !filesLoaded.dat.an) return filesLoaded.dat; const at = S, raw = S.full.raw || await S.file.arrayBuffer(); if (S !== at) throw new Error('another record is open'); const F = S.full, was = S.piece; try { S.full = Object.assign({}, F, { dat: raw }); return cutBay(S.cur).dat; } finally { S.full = F; S.piece = was; } }
    async function openNormal(btn) {
        btn.disabled = true; let dat; try { dat = await bayFile(); } catch (e) { console.error(e); btn.disabled = false; appAlert('The file of this record could not be read again. Open the record once more.'); return; }
        const id = `${filesLoaded.baseName}|${cfgData.triggerTimeStr || ''}`, r = { id, name: filesLoaded.baseName, station: cfgData.stationName || '', trig: cfgData.triggerTimeStr || '', at: Date.now(), cfg: filesLoaded.cfg, dat, single: true }, a = document.createElement('a');
        recentReq('readwrite', s => s.put(r, id)).then(() => { a.href = location.href.split('#')[0] + '#openrec=' + encodeURIComponent(id); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }).catch(() => appAlert('This browser does not let the app keep records, so the bay cannot be handed to a new tab. Use File, Export COMTRADE, and open the exported file.')).finally(() => { btn.disabled = false; });
    }
    function fromLink() { const m = /^#openrec=(.+)$/.exec(location.hash); if (!m) return false; try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch (e) {} openRecent(decodeURIComponent(m[1])); return true; }
    // the map is kept in this browser for the next records of the same recorder, once the user has changed something
    function keepMap() { const list = lsGet(MAPS, []).filter(m => !(m.station === S.c.station && m.device === S.c.device && share(m, S.c) >= 0.8)); list.unshift(mapOut(S.c, S.map)); return lsSet(MAPS, list.slice(0, 40)); }
    function keep() { const ok = keepMap(); showToast(ok ? '<b>Channel Map kept.</b> The next records of this recorder open with it.' : '<b>The Channel Map could not be kept in this browser.</b> Save it as a file instead.', ok ? 'toast-auto' : 'toast-manual'); }

    // ---- The preview of a bay: its currents and voltages as an outline, on the screen until the charts are there ----
    // the lowest and highest value of every current and voltage in 1200 steps, for a recorder whose samples are not in memory
    function outline(x, k) {
        const m = Math.min(1200, k.n), at = Int32Array.from({ length: m + 1 }, (v, i) => Math.round(i * k.n / m)), T = Float32Array.from(at, j => k.time(Math.min(j, k.n - 1))), lo = [], hi = [];
        x.c.an.forEach((a, i) => { if (a.unit !== 'A' && a.unit !== 'V') return; const c = k.col[i], l = lo[i] = new Float32Array(m), h = hi[i] = new Float32Array(m); for (let q = 0; q < m; q++) { let u = Infinity, w = -Infinity; for (let j = at[q]; j < at[q + 1]; j++) { const v = c[j]; if (v < u) u = v; if (v > w) w = v; } l[q] = u; h[q] = w; } });
        return { n: m, T, lo, hi };
    }
    // the samples to draw it from: those in memory, else the outline kept
    function pvFrom(x) {
        if (!x.full.dat) return x.pv ? { rough: true, n: x.pv.n, time: (j) => x.pv.T[j], ch: (i) => x.pv.lo[i] && { lo: x.pv.lo[i], hi: x.pv.hi[i], a: 1, b: 0 } } : null;
        const D = x.full.dat, f = x.c.rates.length === 1 && x.c.rates[0][0]; if (D.an && f > 0) return { n: D.n, time: (j) => j / f, ch: (i) => ({ lo: D.an[i], hi: D.an[i], a: x.c.an[i].a, b: x.c.an[i].b }) };
        const k = C.readColumns(x.c, D); return { n: k.n, time: k.time, ch: (i) => ({ lo: k.col[i], hi: k.col[i], a: 1, b: 0 }) };
    }
    let clicked = 0, swap = null, made = null;   // swap: how long the last change of bay took on this computer (ms); made: { key, el } a preview that is ready but not shown
    const pvKey = (x, b) => [x.id || '', b, innerWidth, innerHeight, scrollY, over, document.body.className].join('|');
    function makePreview(x, b) {
        const other = x !== S, f = timeUnit === 'ms' ? 1000 : 1, bar = $('stnBar'); if (!bar || !timeData.length || (b >= 0 && !x.map.bays[b])) return null;
        const sets = b < 0 ? x.map.bays.flatMap((y, n) => C.baySets(x.map, x.c.an, n).map(q => ({ name: `${y.name} ${q.unit === 'A' ? 'Current' : 'Voltage'}`, ix: q.ix }))) : C.baySets(x.map, x.c.an, b).filter(q => q.unit === 'A').map((q, i, l) => ({ name: l.length > 1 ? `Current ${q.sub || i + 1}` : 'Current', ix: q.ix })).concat(use(x, () => volt(b)).sets.map(v => ({ name: v.bay !== b || v.rec ? `Voltage (${v.name})` : 'Voltage', ix: v.ix, rec: v.rec }))); if (!sets.length) return null;
        // the time on the axis: that of the charts now, in the time of the other recorder
        const t0 = other ? -(x.trg || 0) : timeData[0] / f, d = other ? (S.at + S.trg) - (x.at + x.trg) : 0, z = recCarry().zoom, src = new Map(), from = (y) => { if (!src.has(y)) src.set(y, pvFrom(y)); return src.get(y); }, own = from(x); if (!own) return null; const end = t0 + own.time(own.n - 1);
        let a = z && !(other && x.slow && !S.slow && z[1] - z[0] > 0.98 * (timeData[timeData.length - 1] - timeData[0]) / f) ? Math.max(t0, z[0] + d) : t0, e = z && a !== t0 || z && z[1] + d < end ? Math.min(end, z[1] + d) : end; if (!(e > a)) { a = t0; e = end; }
        // the places of the charts: as on the page now
        const row = $('row-G-0') || document.querySelector('#workspaceContainer .chart-row'), rr = !over && row ? row.getBoundingClientRect() : null, cv = rr && rr.height && row.querySelector('canvas'), cr = cv && cv.getBoundingClientRect(), menu = $('menuBar'), top0 = Math.max(bar.getBoundingClientRect().bottom, menu ? menu.getBoundingClientRect().bottom : 0), foot = [...document.querySelectorAll('.control-panel, .control-panel *')].filter(n => getComputedStyle(n).position === 'fixed').map(n => n.getBoundingClientRect()).filter(q => q.height && q.top > innerHeight / 2 && q.bottom > innerHeight - 2).reduce((m, q) => Math.min(m, q.top), innerHeight), W = document.documentElement.clientWidth, narrow = W < 900;
        const g = cr && cr.width ? { x: rr.left, w: rr.width, h: rr.height, y: rr.top - top0, cx: cr.left - rr.left, cy: cr.top - rr.top, cw: cr.width, ch: cr.height } : { x: 15, w: W - 30, h: narrow ? 640 : 468, y: 15, cx: 16, cy: 53, cw: W - (narrow ? 62 : 422), ch: narrow ? 300 : 394 }, H = Math.max(0, foot - top0), gap = 15; if (g.y + sets.length * (g.h + gap) < 60) return null;   // scrolled past the waveforms
        const css = getComputedStyle(document.body), C1 = (n) => css.getPropertyValue(n).trim(), dpr = Math.min(2, devicePixelRatio || 1), el = document.createElement('div'); el.id = 'stnPreview'; el.setAttribute('aria-hidden', 'true'); el.style.top = top0 + 'px'; el.style.bottom = innerHeight - foot + 'px'; const canvas = document.createElement('canvas'); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; el.append(canvas);
        const q = canvas.getContext('2d', { willReadFrequently: true }); q.scale(dpr, dpr); const font = (w, n) => { q.font = `${w} ${n}px "Segoe UI", Tahoma, sans-serif`; }, nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }, cols = ['#ef4444', '#eab308', '#3b82f6'];
        sets.forEach((set, n) => {
            const y0 = g.y + n * (g.h + gap); if (y0 > H || y0 + g.h < 0) return; q.fillStyle = C1('--surface-color'); q.strokeStyle = C1('--border-color'); q.lineWidth = 1; q.beginPath(); q.roundRect(g.x + 0.5, y0 + 0.5, g.w - 1, g.h - 1, 8); q.fill(); q.stroke();
            const x0 = g.x + g.cx + 75, w = g.cw - 75, y1 = y0 + g.cy + 10, h = g.ch - 61, pv = from(set.rec || x), sh = set.rec ? x.at - set.rec.at : 0, tx = (t) => x0 + (t - a) / (e - a) * w; if (w < 50 || h < 30) return;
            q.textBaseline = 'middle'; font(700, 14); q.fillStyle = C1('--text-main'); q.fillText(set.name, g.x + 50, y0 + 32); let lx = g.x + 50 + Math.max(150, q.measureText(set.name).width + 24); set.ix.forEach((i, p) => { const nm = (set.rec || x).c.an[i].name; if (narrow) return; q.fillStyle = cols[p]; q.fillRect(lx, y0 + 25, 18, 13); q.fillText(nm, lx + 24, y0 + 32); lx += 36 + q.measureText(nm).width; });
            font(600, 13); q.textAlign = 'right'; q.fillStyle = C1('--text-muted'); q.fillText(n || narrow ? 'Preview' : 'Preview, cursors and values follow', g.x + g.w - 18, y0 + 32); q.textAlign = 'left';
            q.strokeStyle = C1('--grid-color'); q.beginPath(); for (let k = 0; k <= 10; k++) { const y = Math.round(y1 + h * k / 10) + 0.5; q.moveTo(x0, y); q.lineTo(x0 + w, y); } const st = nice((e - a) / 8), ms = timeUnit === 'ms' ? 1000 : 1; q.textAlign = 'center'; font(400, 12); for (let t = Math.ceil(a / st) * st; t <= e; t += st) { const X = Math.round(tx(t)) + 0.5; q.moveTo(X, y1); q.lineTo(X, y1 + h); q.fillText(String(+(t * ms).toPrecision(6)), X, y1 + h + 18); } q.stroke(); q.textAlign = 'left'; if (a < 0 && e > 0) { q.save(); q.strokeStyle = C1('--text-main'); q.setLineDash([5, 4]); q.beginPath(); q.moveTo(tx(0), y1); q.lineTo(tx(0), y1 + h); q.stroke(); q.restore(); }
            if (!pv) return; const ch = set.ix.map(i => pv.ch(i)); if (ch.some(c => !c)) return;
            // the samples behind each pixel column: from the lowest to the highest value
            const N = Math.ceil(w), at = new Int32Array(N + 1); { const t00 = set.rec ? t0 - sh : t0, find = (t) => { let u = 0, v = pv.n; while (u < v) { const m = (u + v) >> 1; if (t00 + pv.time(m) < t) u = m + 1; else v = m; } return u; }; for (let k = 0; k <= N; k++) at[k] = find(a + (e - a) * k / w); }
            if (pv.rough && at[N] - at[0] < N / 3) { q.textAlign = 'center'; font(400, 13); q.fillStyle = C1('--text-muted'); q.fillText('Reading the record…', x0 + w / 2, y1 + h / 2); q.textAlign = 'left'; return; }   // zoomed in: the outline would show a wrong shape
            // each column holds its samples and the line to the samples beside it; drawn point by point, which takes a fraction of the time of a drawn line
            const t00 = set.rec ? t0 - sh : t0, env = ch.map(c => { const lo = new Float32Array(N).fill(NaN), hi = new Float32Array(N).fill(NaN), one = (j) => ((c.lo[j] + c.hi[j]) / 2) * c.a + c.b, edge = (k) => { const j = at[k]; if (j <= 0 || j >= pv.n) return NaN; const u = pv.time(j - 1), v = pv.time(j), t = a + (e - a) * k / w - t00; return one(j - 1) + (one(j) - one(j - 1)) * (v > u ? (t - u) / (v - u) : 0); }; let left = edge(0);
                for (let k = 0; k < N; k++) { let l = Infinity, m = -Infinity; for (let j = at[k]; j < at[k + 1]; j++) { const A = c.lo[j], B = c.hi[j]; if (A < l) l = A; if (B > m) m = B; } if (m >= l) { l = l * c.a + c.b; m = m * c.a + c.b; if (l > m) { const t = l; l = m; m = t; } } const right = edge(k + 1); if (left < l) l = left; if (left > m) m = left; if (right < l) l = right; if (right > m) m = right; left = right; if (m >= l) { lo[k] = l; hi[k] = m; } } return { lo, hi }; });
            let mx = 0; env.forEach(o => { for (let k = 0; k < N; k++) { if (o.hi[k] > mx) mx = o.hi[k]; if (-o.lo[k] > mx) mx = -o.lo[k]; } }); const s1 = nice(mx / 5 || 1), top = Math.ceil(mx / s1 || 1) * s1;
            const X0 = Math.round(x0 * dpr), PW = Math.round(w * dpr), from0 = Math.max(0, Math.round(y1 * dpr)), to0 = Math.min(canvas.height, Math.round((y1 + h) * dpr)), PH = to0 - from0; if (PH < 1 || PW < 1) return; const img = q.getImageData(X0, from0, PW, PH), px = new Uint32Array(img.data.buffer), mid = (y1 + h / 2) * dpr - from0, sc = h / 2 * dpr / top, half = 0.75 * dpr, ink = [0xff4444ef, 0xff08b3ea, 0xfff6823b];
            [2, 1, 0].forEach(p => { const o = env[p], col = ink[p]; for (let i = 0; i < PW; i++) { const k = Math.min(N - 1, Math.floor(i / dpr)); if (o.lo[k] !== o.lo[k]) continue; const u = Math.max(0, Math.round(mid - o.hi[k] * sc - half)), v = Math.min(PH, Math.round(mid - o.lo[k] * sc + half)); for (let y = u, at = u * PW + i; y < v; y++, at += PW) px[at] = col; } }); q.putImageData(img, X0, from0);
        });
        return el;
    }
    const pvOff = () => { const e = $('stnPreview'); if (e) e.remove(); };
    const pvNeed = (x) => swap === null ? !x.full.dat || !x.full.dat.an || x.full.dat.n > 8000 : swap > 250 || (x !== S && !x.full.dat);
    function preview(x, b) { try { if (!pvNeed(x)) return false; const key = pvKey(x, b), el = made && made.key === key && made.x === x ? made.el : makePreview(x, b); made = null; pvOff(); if (!el) return false; document.body.append(el); return true; } catch (e) { console.warn('No preview:', e); pvOff(); return false; } }

    // the mouse rests on the button of a bay: its preview is made, and the file of another recorder is read, before the click. One at a time is kept
    let ready = null, dwell = 0;   // ready: { x, dat (a promise of the samples) } of a recorder that is not on the page
    const target = (b) => { const n = +b.dataset.b, rn = R && b.dataset.r !== undefined ? +b.dataset.r : R ? R.indexOf(S) : 0; let to = [rn, n]; if (R && !over && isMate(S) && !b.dataset.kind && n >= 0 && slowOf(R[rn])) { const y = slowOf(R[rn]), k = bayIn(y, n, R[rn]); if (k >= 0) to = [R.indexOf(y), k]; } return to; };
    function hover(e) {
        const b = e.target.closest && e.target.closest('.stn-bay'); clearTimeout(dwell); if (e.type === 'pointerleave' || !b || e.pointerType !== 'mouse' || b.dataset.b === undefined || b.disabled) return;
        dwell = setTimeout(() => {
            if (!S || busy || switching || firstLook.wait || !b.isConnected) return; const [n, k] = target(b), x = R ? R[n] : S; if (!x || (x === S && k === S.cur && !over)) return;
            if (x === S) ready = null; else if (!x.full.dat && !(ready && ready.x === x)) { const dat = x.file.arrayBuffer().then(d => C.compact(x.c, d)); dat.catch(() => { if (ready && ready.x === x) ready = null; }); ready = { x, dat }; }
            try { if (pvNeed(x)) { const key = pvKey(x, k); if (!made || made.key !== key || made.x !== x) made = { key, x, el: makePreview(x, k) }; } } catch (q) { made = null; }
        }, 120);
    }
    async function samples(x) { const r = ready; ready = null; if (r && r.x === x) try { return await r.dat; } catch (e) {} return C.compact(x.c, await x.file.arrayBuffer()); }

    // ---- Several recorders of one station ----
    const extras = (x) => { const k = C.readColumns(x.c, x.full.dat); x.pv = outline(x, k); x.ov = C.overview(x.c, k, x.map, x.sv, x.slow); x.snip = x.slow ? null : C.snippet(x.c, k, x.map, x.sv); x.dur = k.time(k.n - 1); };
    const clockOf = (x) => { const L = x.c.L, at = 2 + x.c.nA + x.c.nD, nr = Math.max(parseInt(L[at + 1]) || 0, 1), a = L[at + 2 + nr] || '', b = L[at + 3 + nr] || ''; x.t = comtradeSec(a); const o = startOffset(a, b); x.trg = o === null ? 0 : -o; x.trigTxt = comtradeSec(b) ? b : ''; };
    // the wheel stays in the window: it never scrolls the page behind it
    const keepWheel = (m) => m.addEventListener('wheel', (e) => { if (e.ctrlKey) return; for (let n = e.target; n && n !== m; n = n.parentElement) { const o = getComputedStyle(n); if ((e.deltaY && /auto|scroll/.test(o.overflowY) && n.scrollHeight > n.clientHeight) || (e.deltaX && /auto|scroll/.test(o.overflowX) && n.scrollWidth > n.clientWidth)) return; } e.preventDefault(); }, { passive: false });
    let B = null, bNo = 0;   // the window: { recs: [{ x: recorder, file, on, note, bad }], left: [text] }
    // the files of several records were dropped or chosen: true when this window takes them
    function several(files) {
        if (!enabled() || recTab === 'R' || recHomeTab || (pendingRecTab && Date.now() - pendingRecTab.at < 6e5)) return false; const p = pairs(files); if (p.recs.length < 2) return false; readSet(p, []); return true;
    }
    function pairs(files) {
        const by = new Map(), out = { recs: [], left: [] }; Array.from(files).forEach(f => { const m = /^(.*)\.(cfg|dat|cff)$/i.exec(f.name); if (!m) return; const k = m[1].toLowerCase(), e = m[2].toLowerCase(); if (e === 'cff') { out.recs.push({ base: m[1], cff: f }); return; } if (!by.has(k)) by.set(k, { base: m[1] }); const o = by.get(k); if (o[e]) out.left.push(`${f.name}: another file with this name is there already`); else o[e] = f; });
        by.forEach(o => { if (o.cfg && o.dat) out.recs.push(o); else out.left.push(`${(o.cfg || o.dat).name}: the ${o.cfg ? 'DAT' : 'CFG'} file with the same name is missing`); }); out.recs.sort((a, b) => a.base.localeCompare(b.base, undefined, { numeric: true })); return out;
    }
    // reads the records one after the other (only one is in memory at a time), then compares their times and clocks
    async function readSet(p, have) {
        const my = ++bNo; B = { recs: have.slice(), left: p.left, wait: 'Reading the records…' }; setPaint(); const tick = () => new Promise(ok => setTimeout(ok, 20));
        for (let i = 0; i < p.recs.length; i++) {
            const o = p.recs[i], e = { base: o.base, on: false, note: '', bad: '' }; B.wait = `Reading ${o.base} (${i + 1} of ${p.recs.length})…`; setPaint(); await tick(); if (my !== bNo) return;
            try {
                let cfg, dat, file; if (o.cff) { const q = splitCff(await o.cff.arrayBuffer()); if (!q) throw new RecordFileError('This CFF file cannot be read.'); cfg = q.cfg; dat = q.dat; file = new Blob([dat]); } else { cfg = decodeCfgBytes(new Uint8Array(await o.cfg.arrayBuffer())); file = o.dat; dat = await file.arrayBuffer(); }
                const why = cfgProblem(cfg.split('\n').map(l => l.trim())); if (why) throw new RecordFileError(typeof why === 'string' ? why : 'The CFG file cannot be read.');
                const same = B.recs.find(y => y.x && y.x.full.cfg === cfg && y.x.file.size === file.size); if (same) throw new RecordFileError(`The same record as ${same.base}. It is used once.`);
                const x = analyse({ cfg, dat, baseName: o.base }); if (!x) throw new RecordFileError('The record cannot be read, or it has no samples.');
                x.file = file; clockOf(x); extras(x); delete x.auto; x.full.dat = x.full.raw = null; x.fresh = true; e.x = x;
            } catch (err) { if (!(err instanceof RecordFileError)) console.error(err); e.bad = err instanceof RecordFileError ? err.message : 'The file is damaged or cannot be read.'; }
            if (my !== bNo) return; B.recs.push(e);
        }
        B.wait = ''; const ok = B.recs.filter(e => e.x);
        if (!have.length && !ok.some(e => e.x.level !== 'single')) { closeSet(); showFileWarning('More Than One Record', 'Open one record at a time: one CFG with its DAT, or one CFF. For the other end of the line use the R tab.'); return; }
        pairSlow(); names(); compare(); setPaint();
    }
    // the name of a recorder: the one in the CFG when it tells the recorders apart, else the file name
    function names() {
        const all = B.recs.filter(e => e.x), l = all.filter(e => !e.fast), dev = l.map(e => e.x.c.device), good = (d, i) => d && !/^[\d.\s-]*$/.test(d) && dev.indexOf(d) === i && dev.lastIndexOf(d) === i;
        l.forEach((e, i) => { if (!e.x.name) e.x.name = good(dev[i], i) ? dev[i] : e.base; const n = e.x.name; let k = 2; while (l.some(y => y !== e && y.x.name === e.x.name)) e.x.name = `${n} (${k++})`; }); all.filter(e => e.fast).forEach(e => { e.x.name = e.fast[0].x.name + ' slow'; });
    }
    const dT = (a, b) => (b.t.s - a.t.s) + (b.t.f - a.t.f), chans = (x) => new Set(x.c.an.concat(x.c.dg).map(y => C.norm(y.name)));
    // the slow records of the list that belong to a fast record of the same recorder: same station, the same bays, times that overlap
    function pairSlow() {
        const l = B.recs.filter(e => e.x), id = (x) => x.map.bays.filter((b, i) => x.map.ch.some(c => c.bay === i));
        l.forEach(e => { delete e.fast; }); l.filter(e => e.x.slow && e.x.t).forEach(e => {
            const x = e.x, a = id(x), c = l.filter(f => !f.x.slow && f.x.t && C.norm(f.x.c.station) === C.norm(x.c.station) && Math.abs(f.x.c.lf - x.c.lf) <= 1 && dT(f.x, x) < f.x.dur && dT(x, f.x) < x.dur).map(f => { const b = id(f.x); return { f, s: a.filter((n, i) => C.bayLike(a, i, b) >= 0).length / Math.max(1, Math.min(a.length, b.length)), d: Math.abs(dT(f.x, x) + x.trg - f.x.trg) }; }).filter(q => q.s >= 0.6).sort((p, q) => Math.abs(q.s - p.s) > 0.1 ? q.s - p.s : p.d - q.d);
            if (!c.length) return; const same = chans(c[0].f.x); e.fast = [c[0].f, ...c.slice(1).map(q => q.f).filter(f => { const z = chans(f.x); return z.size === same.size && [...same].every(n => z.has(n)); })];
        });
        const taken = new Set(); l.filter(e => e.fast).forEach(e => { e.fast = e.fast.filter(f => !taken.has(f)); if (!e.fast.length) delete e.fast; else e.fast.forEach(f => taken.add(f)); });
    }
    // which records belong together, and how far their clocks are apart. A difference of more than 0.1 s is never taken over without the user.
    function compare() {
        const l = B.recs.filter(e => e.x), fresh = l.filter(e => e.x.fresh); if (!l.length) return;
        const fit = (a, b) => { if (a === b || !a.x.t || !b.x.t) return 0; const m = C.matchClock(a.x.snip, b.x.snip); return m && m.q >= 0.97 && Math.abs(dT(a.x, b.x) + m.d) < 0.1 ? 1 : 0; }, fits = new Map(fresh.length === l.length ? l.map(a => [a, l.reduce((n, b) => n + fit(a, b), 0)]) : []), meet = (a, b) => a.x.t && b.x.t && a.x.slow === b.x.slow && dT(a.x, b.x) < a.x.dur && dT(b.x, a.x) < b.x.dur, open1 = l.find(e => !e.x.fresh && !e.fast), ref = open1 || (l.find(e => !e.x.fresh) || {}).fast?.[0] || l.filter(e => !e.fast).slice().sort((a, b) => a.x.slow - b.x.slow || fits.get(b) - fits.get(a) || l.filter(y => meet(b, y)).length - l.filter(y => meet(a, y)).length)[0], R0 = ref.x;
        B.recs.sort((a, b) => (b === ref) - (a === ref)); if (R0.fresh) { R0.at = 0; R0.off = 0; R0.how = 'ref'; R0.grp = 'ref'; ref.on = true; }
        const done = l.filter(e => !e.fast && (e === ref || !e.x.fresh)), todo = fresh.filter(e => e !== ref && !e.fast);
        // the voltages first, over any recorder that has its place already
        for (let more = true; more;) { more = false; for (const e of todo) { if (done.includes(e) || !e.x.t) continue; let best = null; for (const p of done) { if (!p.x.t) continue; const m = C.matchClock(p.x.snip, e.x.snip); if (m && m.q >= 0.97 && (!best || m.q > best.m.q)) best = { m, p }; } if (!best) continue;
            const off = best.p.x.off - dT(best.p.x, e.x) - best.m.d; e.x.how = 'voltage'; e.x.off = Math.abs(off) <= 1e-4 ? 0 : off; e.x.pair = best.m.pair; e.inv = best.m.inv; e.x.grp = grp(best.p.x); done.push(e); more = true; }
            // none fits those placed so far (another voltage level): the next one stands by its time stamps, and the others may fit that one
            if (!more) { const e = todo.find(y => !done.includes(y) && y.x.t && y.x.snip && meet(ref, y)); if (e) { e.x.how = 'stamp'; e.x.off = 0; e.x.grp = 'by ' + e.base; delete e.x.pair; done.push(e); more = true; } } }
        todo.forEach(e => {
            const x = e.x; e.on = true; e.note = ''; if (!done.includes(e)) { x.how = 'stamp'; x.off = 0; x.grp = 'by ' + e.base; }
            if (!x.t || !R0.t) { e.on = false; e.bad = 'The start time in the CFG cannot be read, so the record has no place on the common time axis.'; return; }
            if (x.slow !== R0.slow) { e.on = false; e.lock = true; e.note = x.slow ? 'A slow record (RMS values). It opens by itself, not together with waveforms.' : 'Waveforms. They do not open together with slow records.'; return; }
            if (Math.abs(x.c.lf - R0.c.lf) > 1) { e.on = false; e.lock = true; e.note = `${x.c.lf} Hz against ${R0.c.lf} Hz.`; return; }
            const d = dT(R0, x), a = chans(x), twin = l.find(y => y !== e && y.x.slow === x.slow && (y.on || !y.x.fresh) && y.x.t && Math.abs(dT(y.x, x)) > 0.1 && (() => { const z = chans(y.x); return z.size === a.size && [...a].filter(n => z.has(n)).length >= 0.95 * a.size; })());
            if (twin) { e.on = false; x.how = 'stamp'; x.off = 0; x.grp = 'by ' + e.base; e.note = `Another record of the same recorder as ${twin.x.name}, ${far(dT(twin.x, x))}.`; return; }
            if (x.how === 'voltage' && Math.abs(x.off) > 0.1) { e.on = false; e.note = Math.abs(x.off) >= 1790 && Math.abs(x.off / 1800 - Math.round(x.off / 1800)) < 0.003 ? `The same voltage dip, but the clock is ${sec(-x.off)} off: probably another time zone. Tick it if it is the same event.` : `The same voltage dip, but the clock is ${sec(-x.off)} off. Tick it if it is the same event.`; return; }
            if (!(d + x.off < R0.dur && -d - x.off < x.dur)) { e.on = false; e.note = `Another event: it starts ${far(d)}.`; return; }
            if (C.norm(x.c.station) !== C.norm(R0.c.station)) { if (x.how !== 'voltage') e.on = false; e.note = `Another station name in the file: ${x.c.station || 'none'}.${x.how === 'voltage' ? '' : ' If it is the other end of a line, open it in the R tab.'}`; }
            if (e.inv) e.note += ' One of the two PTs is connected the other way round.';
        });
        l.filter(e => e.fast).forEach(e => { withFast(e); e.on = e.fast.some(f => f.on); e.note = 'The slow record of the same recorder. Choose Fast or Slow in the bay bar.'; }); B.recs = B.recs.filter(e => !e.fast).flatMap(e => [e, ...B.recs.filter(y => y.fast && y.fast[0] === e)]);
        const lone = l.filter(e => e.lock && e.x.slow); lone.forEach(e => { e.note = 'A slow record (RMS values) without the fast record of the same recorder. It opens by itself, not together with waveforms.'; });
    }
    // a slow record comes from the same recorder, so it has the clock of the fast one
    const withFast = (e) => { const f = e.fast[0].x; Object.assign(e.x, { off: f.off, how: 'same', grp: grp(f) }); };
    const far = (d) => `${Math.abs(d) < 120 ? Math.abs(d).toFixed(1) + ' s' : Math.abs(d) < 7200 ? (Math.abs(d) / 60).toFixed(0) + ' min' : Math.abs(d) < 172800 ? (Math.abs(d) / 3600).toFixed(1) + ' h' : (Math.abs(d) / 86400).toFixed(0) + ' days'} ${d < 0 ? 'earlier' : 'later'}`;
    // from the bay bar: the recorders that are open, to add others, to change names and clocks or to take one out
    function openSet() {
        if (!R) { settle(S); if (!S.file) S.file = new Blob([S.full.dat]); clockOf(S); extras(S); Object.assign(S, { id: '', at: 0, off: 0, how: 'ref', grp: 'ref' }); }
        ++bNo; B = { recs: recs().map(x => ({ x, base: x.full.baseName, on: true, note: '', bad: '', name0: x.name })), left: [], wait: '' }; if (R) R.forEach(x => { if (!x.t) clockOf(x); if (x.dur === undefined) { const r = x.ov.curves.map(c => c.I || c.V).filter(Boolean)[0]; x.dur = r ? r[r.length - 1][0] : 0; } }); B.recs.forEach(e => { if (isMate(e.x)) e.fast = e.x.of.map(i => B.recs.find(f => f.x.id === i)).filter(Boolean); if (e.fast && !e.fast.length) delete e.fast; }); names(); setPaint(); if (!R) $('stnSetFile').click();
    }
    function closeSet() { ++bNo; B = null; const m = $('stnSetModal'); if (m) m.style.display = 'none'; }
    function setPaint() {
        let m = $('stnSetModal'); if (!m) {
            m = document.createElement('div'); m.className = 'modal'; m.id = 'stnSetModal'; m.style.zIndex = 1100; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
            m.innerHTML = `<div class="modal-content stn-map stn-set"><div class="modal-header"><h3 style="margin:0">Records of One Station</h3><button type="button" class="close-btn" data-m="close" aria-label="Close">&times;</button></div><div id="stnSetBody"></div><div class="stn-foot"><button type="button" class="btn-default btn-small" data-m="more">Add Record…</button><input type="file" id="stnSetFile" multiple hidden><span style="flex:1"></span><button type="button" class="btn-default" data-m="close">Cancel</button><button type="button" class="btn-action" data-m="ok"></button></div></div>`;
            document.body.appendChild(m); addHelpIcons(); keepWheel(m); m.addEventListener('click', setClick); m.addEventListener('change', setChange);
        }
        const l = B.recs, on = l.filter(e => e.on), ref = l.find(e => e.x);
        const row = (e, i) => { if (!e.x) return `<tr class="none"><td></td><td class="nm">${esc(e.base)}</td><td colspan="4" class="stn-note2">${esc(e.bad)}</td></tr>`; const x = e.x, off = e.fast && !e.fast.some(f => f.on), how = e.fast ? 'Clock of ' + e.fast[0].x.name : e === ref ? 'Time 0 of the others' : x.how === 'voltage' ? (x.off ? 'Corrected by the voltages' : 'Clocks agree') + (known(ref.x, x) ? '' : ', but only with ' + l.filter(y => y.x && y !== e && grp(y.x) === grp(x)).map(y => y.x.name).join(', ')) : x.how === 'hand' ? 'Set by hand' : 'Time stamps only';
            return `<tr class="${e.on ? '' : 'none'}"><td><input type="checkbox" data-on="${i}"${e.on ? ' checked' : ''}${e.lock || e.bad || e === ref || off ? ' disabled' : ''} aria-label="Open ${esc(x.name)}"></td><td><input type="text" data-nm="${i}" value="${esc(x.name)}" aria-label="Name of the recorder"><small>${esc(e.base)}</small></td><td>${esc(x.trigTxt || '--')}</td><td>${x.map.bays.length}${x.slow ? ', slow' : ''}</td><td>${e === ref || e.bad || e.fast ? '--' : `<input type="number" step="0.01" data-off="${i}" value="${+(x.off * 1000).toFixed(3)}" aria-label="Clock correction in ms">`}</td><td class="stn-note2"${x.pair ? ` title="Compared: ${esc(x.pair.join(' and '))}"` : ''}>${esc(how)}${e.note || e.bad ? `<br><span>${esc(e.bad || e.note)}</span>` : ''}</td></tr>`; };
        const at = m.querySelector('.stn-list')?.scrollTop || 0; $('stnSetBody').innerHTML = `<p class="stn-hint">${B.wait ? esc(B.wait) : 'The ticked records open together on one time axis. The clocks are compared by the voltages around the start of the disturbance. The correction is added to the time stamps of the record.'}</p>${l.length ? `<div class="stn-list"><table class="stn-t"><thead><tr><th></th><th>Recorder</th><th>Trigger</th><th>Bays</th><th>Correction (ms)</th><th>Clock</th></tr></thead><tbody>${l.map(row).join('')}</tbody></table></div>` : ''}${B.left.length ? `<p class="stn-hint">Not used: ${esc(B.left.join('; '))}.</p>` : ''}`;
        const ok = m.querySelector('[data-m="ok"]'); ok.textContent = on.length > 1 ? `Open ${on.length} Together` : 'Open'; ok.disabled = !!B.wait || !on.length; m.querySelector('[data-m="more"]').disabled = !!B.wait; m.style.display = 'flex'; const box = m.querySelector('.stn-list'); if (box) box.scrollTop = at;   // the list stays where it was after a tick or a change
    }
    function setChange(e) {
        const t = e.target, d = t.dataset; if (t.id === 'stnSetFile') { const p = pairs(t.files), have = B.recs; t.value = ''; if (p.recs.length) readSet(p, have); else if (p.left.length) appAlert('Not used: ' + p.left.join('; ') + '.'); return; }
        if (d.on !== undefined) { const e = B.recs[+d.on]; e.on = t.checked; B.recs.forEach(y => { if (y.fast && y.fast.includes(e)) y.on = y.fast.some(f => f.on); }); setPaint(); }
        if (d.nm !== undefined) { const x = B.recs[+d.nm].x, n = t.value.trim(); if (!n || B.recs.some(y => y.x && y.x !== x && y.x.name === n)) { t.value = x.name; appAlert(n ? 'Another recorder has this name.' : 'A recorder needs a name.'); return; } x.name = n; }
        if (d.off !== undefined) { const x = B.recs[+d.off].x, v = parseFloat(t.value); if (!isFinite(v)) { t.value = +(x.off * 1000).toFixed(3); return; } const g = grp(x), by = v / 1000 - x.off, g0 = grp(B.recs.find(y => y.x).x); x.off = v / 1000; x.how = 'hand'; delete x.pair; if (g !== g0) B.recs.forEach(y => { if (y.x && y.x !== x && grp(y.x) === g) { y.x.off += by; y.x.grp = g0; } }); x.grp = g0; B.recs.forEach(y => { if (y.fast) withFast(y); }); setPaint(); }   // the recorders that were compared with this one move with it
    }
    function setClick(e) {
        const b = e.target.closest('button'), a = b && b.dataset.m; if (!a) return; if (a === 'close') closeSet(); else if (a === 'more') $('stnSetFile').click(); else if (a === 'ok') { b.disabled = true; setTimeout(takeSet, 20); }
    }
    async function takeSet() {
        const on = B.recs.filter(e => e.on), L = on.map(e => e.x), was = S; on.forEach(e => { if (e.fast) e.fast = e.fast.filter(f => f.on); }); closeSet(); if (!L.length) return; const zeroRec = L[0], sig = (list) => { const m = new Map(); if (list) list.forEach(x => within(list, x, () => x.map.bays.forEach((y, b) => m.set((x.id ? x.id + '|' : '') + y.name, needs(b).map(f => f.key).join())))); return m; }, before = R && was && L.includes(was) ? sig(R) : new Map();
        L.forEach(x => { x.at = x === zeroRec || !x.t || !zeroRec.t ? 0 : dT(zeroRec, x) + x.off - zeroRec.off; }); const o0 = zeroRec.off; L.forEach(x => { x.off -= o0; }); if (zeroRec.how !== 'ref') { const g = grp(zeroRec); L.forEach(x => { if (grp(x) === g) x.grp = 'ref'; else if (grp(x) === 'ref') x.grp = 'by the first'; }); zeroRec.how = 'ref'; delete zeroRec.pair; }
        const ids = new Set(L.map(x => x.id).filter(x => x !== undefined)); let k = 1; L.forEach(x => { if (x.id === undefined) { while (ids.has('r' + k)) k++; x.id = 'r' + k; ids.add(x.id); } delete x.fresh; }); on.forEach(e => { if (e.fast && e.fast.length) e.x.of = e.fast.map(f => f.x.id); else delete e.x.of; });
        if (was && L.includes(was)) { R = L.length > 1 ? L : null; L.forEach(x => { x.full.savedAt = was.full.savedAt; if (x !== was) { x.full.dat = null; if (!(x.cur >= 0)) use(x, () => { S.cur = worst(); }); } }); over = true;
            // bays that now take a voltage or CT from other places than before start afresh; the one on the page is cut again when the clocks have moved
            const after = sig(R), here = viewKey(S.cur); new Set([...before.keys(), ...after.keys()]).forEach(k => { if ((before.get(k) || '') !== (after.get(k) || '') && k !== here) { seen.delete(k); try { sessionStorage.removeItem(STATE_KEY + '.bay.' + k); } catch (e) {} } });
            save(); putSet(); paint(); window.scrollTo(0, 0);
            try { await prep(recs(), S, S.cur); if ((before.get(here) || '') !== (after.get(here) || '')) show(S.cur, true); else if (after.get(here)) S.stale = true; } catch (e) { console.error(e); appAlert('The file of another recorder could not be read again. Open the records of the station once more.'); } return; }
        const act = L.map((x, i) => [i, isMate(x) ? -1 : Math.max(...x.sv.bays.map(b => b.score))]).sort((a, b) => b[1] - a[1])[0][0], x = L[act];
        try { x.full.raw = await x.file.arrayBuffer(); x.full.dat = C.compact(x.c, x.full.raw); lent.clear(); L.forEach(y => { y.want = y.want || {}; }); if (L.length > 1) await prep(L, x, within(L, x, worst)); } catch (e) { appAlert(`The file of ${x.name} could not be read again.`); return; }
        if (L.length > 1) pend = { recs: L, act }; filesLoaded = { cfg: x.full.cfg, dat: x.full.raw, baseName: x.full.baseName }; lastFileHandle = null; openRecordFiles(); pend = null;
    }

    // ---- The Channel Map window ----
    let W = null;   // { T: the record, map: a copy that is being changed, tab: 'a' | 'd', q: search text, only: true to show the marked ones }
    function openMap() {
        if (!cfgData) return; const T = S || offer || analyse({ cfg: filesLoaded.cfg, dat: filesLoaded.dat, baseName: filesLoaded.baseName, savedAt: filesLoaded.savedAt }); if (!T) { appAlert('The channels of this record cannot be read for the Channel Map.'); return; }
        if (recTab === 'R') { appAlert('The Channel Map is for the record of the L tab.'); return; }
        if (!T.auto) { const k = C.readColumns(T.c, T.full.dat); T.auto = C.detect(T.c.an, T.c.dg, C.setCheck(T.c, k.col, T.slow)); }
        W = { T, map: JSON.parse(JSON.stringify(T.map)), tab: 'a', q: '', only: false };
        let m = $('stnMapModal'); if (!m) {
            m = document.createElement('div'); m.className = 'modal'; m.id = 'stnMapModal'; m.style.zIndex = 1100; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
            m.innerHTML = `<div class="modal-content stn-map"><div class="modal-header"><h3 style="margin:0">Channel Map</h3><button type="button" class="close-btn" data-m="close" aria-label="Close">&times;</button></div>
<p class="stn-hint">Which bay each channel belongs to, found from the channel names. Channels marked <b class="stn-q">?</b> are a guess: please check them. A changed map is kept for the next records of the same recorder.</p>
<div class="stn-cols"><div class="stn-side"><h4>Bays</h4><div id="stnBays"></div><button type="button" class="btn-default btn-small" data-m="add">Add Bay</button></div>
<div class="stn-main"><div class="stn-filter"><div class="stn-tabs" role="tablist"><button type="button" role="tab" data-m="a"></button><button type="button" role="tab" data-m="d"></button></div><input type="search" id="stnFind" placeholder="Search a Channel or Bay" aria-label="Search a channel or bay"><label><input type="checkbox" id="stnOnly"> <span></span></label></div><div class="stn-list" id="stnList"></div></div></div>
<div class="stn-foot"><button type="button" class="btn-default btn-small" data-m="auto">Automatic Again</button><button type="button" class="btn-default btn-small" data-m="load">Load Map File…</button><button type="button" class="btn-default btn-small" data-m="file">Save Map File</button><input type="file" id="stnFile" accept=".json,.JSON" hidden><span style="flex:1"></span><button type="button" class="btn-default" data-m="close">Cancel</button><button type="button" class="btn-action" data-m="ok">Use This Map</button></div></div>`;
            document.body.appendChild(m); addHelpIcons(); keepWheel(m); m.addEventListener('click', mapClick); m.addEventListener('change', mapChange); $('stnFind').addEventListener('input', (e) => { W.q = e.target.value; rows(); });
        }
        $('stnFind').value = ''; $('stnOnly').checked = false; mapPaint(); m.style.display = 'flex';
    }
    const list = () => W.tab === 'a' ? [W.T.c.an, W.map.ch] : [W.T.c.dg, W.map.dg], nChk = (l) => l.filter(x => x.chk).length;
    function mapPaint() {
        const m = $('stnMapModal'); m.querySelector('[data-m="a"]').textContent = `Analog (${W.T.c.nA})`; m.querySelector('[data-m="d"]').textContent = `Digital (${W.T.c.nD})`; m.querySelectorAll('.stn-tabs button').forEach(b => { const on = b.dataset.m === W.tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
        m.querySelector('#stnOnly + span').textContent = `Only the Ones to Check (${nChk(W.map.ch)} analog, ${nChk(W.map.dg)} digital)`;
        const cnt = (l, i) => l.filter(x => x.bay === i).length;
        $('stnBays').innerHTML = W.map.bays.map((b, i) => `<div class="stn-b"><input type="text" data-bn="${i}" value="${esc(b.name)}" aria-label="Bay name"><select data-bt="${i}" aria-label="Type of ${esc(b.name)}">${TYPES.map(t => `<option${t === b.type ? ' selected' : ''}>${t}</option>`).join('')}</select><small title="Analog and digital channels">${cnt(W.map.ch, i)} + ${cnt(W.map.dg, i)}</small><button type="button" class="stn-x" data-del="${i}" title="Remove this bay; its channels become not assigned" aria-label="Remove ${esc(b.name)}">&times;</button></div>`).join('') || '<p class="stn-hint">No bay yet.</p>';
        rows();
    }
    function rows() {
        const [src, l] = list(), q = W.q.trim().toUpperCase(), an = W.tab === 'a', bays = W.map.bays.map((b, i) => [i, b.name]), sel = (v) => `<option value="-1"${v < 0 ? ' selected' : ''}>Not Assigned</option>` + bays.map(([i, n]) => `<option value="${i}"${i === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
        const hit = src.map((x, i) => i).filter(i => (!W.only || l[i].chk) && (!q || src[i].name.toUpperCase().includes(q) || (l[i].bay >= 0 ? W.map.bays[l[i].bay].name : 'not assigned').toUpperCase().includes(q)));
        $('stnList').innerHTML = hit.length ? `<table class="stn-t"><thead><tr><th>#</th><th>Channel</th>${an ? '<th>Unit</th><th>Phase</th>' : ''}<th>Bay</th><th></th></tr></thead><tbody>${hit.map(i => `<tr class="${l[i].chk ? 'chk' : ''}${l[i].bay < 0 ? ' none' : ''}"><td>${i + 1}</td><td class="nm" title="${esc(src[i].name)}">${esc(src[i].name)}</td>${an ? `<td>${esc(src[i].unit)}</td><td><select data-p="${i}" aria-label="Phase of ${esc(src[i].name)}">${PH.map(([v, t]) => `<option value="${v}"${String(l[i].ph) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td>` : ''}<td><select data-c="${i}" aria-label="Bay of ${esc(src[i].name)}">${sel(l[i].bay)}</select></td><td>${l[i].chk ? `<b class="stn-q" title="${esc(l[i].why)}. Click when it is right" data-ok="${i}">?</b>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="stn-hint">No channel fits the search.</p>';
    }
    function mapChange(e) {
        const t = e.target, d = t.dataset, l = list()[1];
        if (t.id === 'stnOnly') { W.only = t.checked; rows(); return; }
        if (t.id === 'stnFile') { const f = t.files[0]; t.value = ''; if (f) f.text().then(x => { let o; try { o = JSON.parse(x); } catch (err) { o = null; } if (!mapOk(o)) { appAlert(`"${f.name}" is not a Channel Map of this app.`); return; } const s = share(o, W.T.c); if (s < 0.3) { appAlert(`"${f.name}" belongs to another recorder: only ${(100 * s).toFixed(0)} % of the channel names are the same.`); return; } W.map = mapFrom(o, W.T.c, W.T.auto); mapPaint(); }); return; }
        if (d.bn !== undefined) { const b = W.map.bays[+d.bn], n = t.value.trim(); if (!n || W.map.bays.some(x => x !== b && x.name.toUpperCase() === n.toUpperCase())) { t.value = b.name; appAlert(n ? 'Another bay has this name.' : 'A bay needs a name.'); return; } b.name = n; mapPaint(); return; }
        if (d.bt !== undefined) { W.map.bays[+d.bt].type = t.value; return; }
        if (d.c !== undefined) { l[+d.c].bay = +t.value; l[+d.c].chk = false; l[+d.c].why = 'Set by hand'; mapPaint(); }
        if (d.p !== undefined) { l[+d.p].ph = t.value === '' || t.value === 'N' ? t.value : +t.value; l[+d.p].chk = false; mapPaint(); }
    }
    function mapClick(e) {
        const m = $('stnMapModal'); if (e.target === m) { m.style.display = 'none'; return; } const ok = e.target.closest('[data-ok]'); if (ok) { list()[1][+ok.dataset.ok].chk = false; mapPaint(); return; }
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.del !== undefined) { const i = +b.dataset.del; W.map.bays.splice(i, 1); [W.map.ch, W.map.dg].forEach(l => l.forEach(x => { if (x.bay === i) { x.bay = -1; x.chk = false; } else if (x.bay > i) x.bay--; })); mapPaint(); return; }
        const a = b.dataset.m; if (a === 'close') m.style.display = 'none'; else if (a === 'a' || a === 'd') { W.tab = a; mapPaint(); $('stnList').scrollTop = 0; }
        else if (a === 'add') { let n = W.map.bays.length + 1; while (W.map.bays.some(x => x.name === 'Bay ' + n)) n++; W.map.bays.push({ key: 'BAY ' + n, name: 'Bay ' + n, type: 'Line', hasI: false }); mapPaint(); const x = $('stnBays').lastElementChild.querySelector('input'); x.focus(); x.select(); }
        else if (a === 'auto') { W.map = JSON.parse(JSON.stringify(W.T.auto)); mapPaint(); } else if (a === 'load') $('stnFile').click();
        else if (a === 'file') { const o = mapOut(W.T.c, W.map), l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); l.download = `${W.T.c.station || 'station'} ${W.T.c.device || ''} channel map.json`.replace(/[\\/:*?"<>|]+/g, '_'); l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); }
        else if (a === 'ok') {
            W.map.bays.forEach((x, i) => { x.hasI = W.map.ch.some((c, j) => c.bay === i && W.T.c.an[j].unit === 'A'); }); const map = W.map, used = map.bays.filter((x, i) => C.baySets(map, W.T.c.an, i).length).length;
            if (!used) { appAlert('No bay has a complete set of phases A, B and C yet. Set the bay and the phase of its channels first.'); return; }
            m.style.display = 'none'; const name = S && S.cur >= 0 ? S.map.bays[S.cur].name : ''; b.disabled = true; setTimeout(() => { try { applyMap(W.T, map, map.bays.some(x => x.name === name) ? name : undefined); keep(); } finally { b.disabled = false; } }, 20);
        }
    }
    function toggle() { lsSet(OFF, !enabled()); showToast(enabled() ? '<b>Records with several bays open bay by bay.</b> It counts from the next record on.' : '<b>Every record opens whole.</b> It counts from the next record on.', 'toast-auto'); }

    return {
        report, opening, rollback, restore, paint, groups, summary, remark, isSlow, openMap, toggle, enabled, fromLink, show, over: () => over,
        shown: () => { pvOff(); made = null; if (clicked) { swap = performance.now() - clicked; clicked = 0; } }, opened: () => { pvOff(); made = ready = null; prev = null; save(); settle(S); }, whole: () => { once = true; }, on: () => !!S, switching: () => switching, full: () => S ? Object.assign({}, S.full, { dat: S.full.raw || S.full.dat }) : null, preset: () => { if (S && preset) presetType(); preset = false; },   // a bay that opens for the first time, after the app has cleared the settings of the record before
        persisted: (at) => { if (S) { recs().forEach(x => { x.full.savedAt = at; }); save(); } if (recTab === 'L') putSet(); }, several, pick, ownGaps: (l) => S && S.piece && S.piece.far && S.piece.far.length ? l.filter(t => !S.piece.far.some(n => t.endsWith(n))) : l, recorder: () => R && S ? S.name : '',
        key: () => S ? '.bay.' + viewKey(S.cur) : '', trig: () => S && S.trig || null, bay: () => S && S.cur >= 0 ? S.map.bays[S.cur].name : '', forget: () => { clearViews(); try { sessionStorage.removeItem(KEY); } catch (e) {} dropSet(); S = null; R = null; }
    };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = STN_CORE;
