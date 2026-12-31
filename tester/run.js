#!/usr/bin/env node
// Comtrade Analyzer tester. See README.md. `node run.js --help` lists the options.
const fs = require('fs'), os = require('os'), path = require('path');
const { serve } = require('./lib/server'), { User } = require('./lib/user'), look = require('./lib/look'), report = require('./lib/report'), idle = require('./lib/idle');
const HELP = `node run.js [options]
  --headless          no window (default: a browser window you can watch)
  --quick             skip the long tests (all example records, long random use)
  --only a,b          only tests whose name or part contains one of these words
  --list              list the tests and stop
  --url <address>     test another copy, e.g. https://saungram.github.io/ComtradeAnalyzer/
  --app <folder>      test the copy in this folder (default: the folder above the tester)
  --browser <name>    chrome, msedge, or the path of a browser (default: the first one found)
  --jobs <n>          tests side by side (default 1 with a window; half the processors without)
  --when-idle <min>   wait until nobody has used this PC for so many minutes; pause when somebody comes back (Windows)
  --slow <ms>         pause after each mouse and keyboard step, to follow it by eye
  --seed <n>          repeat the same random use (the report shows the number)
  --out <folder>      where the report goes (default: results/<date>)
  --no-open           do not open the report at the end`;
const argv = process.argv.slice(2), has = (k) => argv.includes('--' + k), val = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };

async function browser(o) {
    let pw; try { pw = require('playwright-core'); } catch (e) { try { pw = require('playwright'); } catch (e2) { console.error('Run "npm install" in the tester folder first.'); process.exit(2); } }
    const want = val('browser'), tries = want ? [/[\\/]/.test(want) ? { executablePath: want } : { channel: want }] : [{ channel: 'chrome' }, { channel: 'msedge' }, {}, { executablePath: '/opt/pw-browsers/chromium' }];
    let last; for (const t of tries) { try { return await pw.chromium.launch({ headless: o.headless, slowMo: o.slow, args: ['--disable-features=Translate'], ...t }); } catch (e) { last = e; } }
    console.error('No browser could be started. Install Google Chrome or Microsoft Edge, or give one with --browser.\n' + String(last && last.message).split('\n')[0]); process.exit(2);
}

class Test {
    constructor(def, env) { Object.assign(this, { id: def.id, area: def.area, title: def.title, checks: [], shots: [], seen: [] }); this.env = env; this.users = []; }
    async user(o = {}) { const u = await User.start(this.env.browser, { ...this.env, ...o }); this.users.push(u); return u; }
    check(name, ok, detail = '') { const k = ok ? null : this.env.known.find(k => new RegExp(k.match, 'i').test(`${this.id}: ${name}`)); this.checks.push({ name, status: ok ? 'pass' : k ? 'known' : 'fail', bug: k ? k.bug : undefined, detail: String(detail) }); return !!ok; }
    near(name, got, want, tol, unit = '') { const f = (x) => typeof x === 'number' && isFinite(x) ? +x.toPrecision(6) : x; return this.check(name, Math.abs(got - want) <= tol, `shows ${f(got)}${unit}, expected ${f(want)}${unit} (± ${f(tol)})`); }
    is(name, got, want) { return this.check(name, got === want, got === want ? String(got) : `shows "${got}", expected "${want}"`); }
    async shot(u, caption) {   // a picture, and a critical look at what is on it
        const file = `${this.id}-${this.shots.length + 1}.png`; try { await u.page.screenshot({ path: path.join(this.env.shots, file) }); } catch (e) { return; }
        this.shots.push({ file, caption }); (await u.ev(look)).forEach(f => this.seen.push({ ...f, screen: `${this.title}: ${caption}`, file }));
    }
    // one part of a test; if it stops, the parts after it still run
    async part(name, f) { try { await f(); } catch (e) { this.check(name, false, 'Stopped: ' + String(e.message).replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 3).join(' ')); const u = this.users[this.users.length - 1]; if (u) { await this.shot(u, 'When it stopped: ' + name).catch(() => {}); await u.page.keyboard.press('Escape').catch(() => {}); } } }
}

(async () => {
    if (has('help')) { console.log(HELP); return; }
    const words = (val('only', '') || '').toLowerCase().split(',').filter(Boolean);
    let defs = fs.readdirSync(path.join(__dirname, 'tests')).filter(f => f.endsWith('.js')).sort().flatMap(f => require('./tests/' + f));
    if (words.length) defs = defs.filter(d => words.some(w => `${d.id} ${d.area} ${d.title}`.toLowerCase().includes(w)));
    if (has('list')) { defs.forEach(d => console.log(`${d.id.padEnd(22)} ${d.area}: ${d.title}${d.long ? '  (long)' : ''}`)); return; }
    if (!defs.length) { console.error('No test has that name. See --list.'); process.exitCode = 2; return; }
    const free = +val('when-idle', 0); if (free) await idle.wait(free);
    const headless = has('headless'), app = path.resolve(val('app', path.join(__dirname, '..'))), t0 = Date.now(), stamp = new Date(t0 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ');
    const out = path.resolve(val('out', path.join(__dirname, 'results', stamp.replace(':', '-').replace(' ', '_')))), shots = path.join(out, 'shots'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ca-tester-'));
    fs.mkdirSync(shots, { recursive: true });
    const site = val('url') ? { url: val('url'), close() {} } : await serve(app), b = await browser({ headless, slow: +val('slow', 0) });
    const env = { browser: b, url: site.url, show: !headless, quick: has('quick'), seed: +val('seed', Math.floor(Math.random() * 1e6)), tmp, shots, examples: path.join(__dirname, '..', 'examples'), known: JSON.parse(fs.readFileSync(path.join(__dirname, 'known-issues.json'), 'utf8')) };
    let version = '?'; { const u = await User.start(b, env); version = await u.ev(() => { try { return APP_VERSION; } catch (e) { return '?'; } }); await u.close(); }
    console.log(`Comtrade Analyzer ${version}, ${defs.length} tests\n`);
    const done = [], queue = defs.map((d, i) => [d, i]), jobs = Math.max(1, +val('jobs', headless ? Math.ceil(os.cpus().length / 2) : 1));
    await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
        for (let q; (q = queue.shift());) {
            if (free) await idle.pause(free); const [d, i] = q, t = new Test(d, env), s = Date.now();
            try { await d.run(t); } catch (e) { t.check('the test runs to its end', false, 'Stopped: ' + String(e.message).replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 3).join(' ')); const u = t.users[t.users.length - 1]; if (u) await t.shot(u, 'When it stopped').catch(() => {}); }
            const errs = [...new Set(t.users.flatMap(u => u.errors))]; t.check('no script errors', !errs.length, errs.slice(0, 5).join(' | '));
            for (const u of t.users) await u.close().catch(() => {});
            done[i] = { id: t.id, area: t.area, title: t.title, ms: Date.now() - s, checks: t.checks, shots: t.shots, seen: t.seen };
            const f = t.checks.filter(c => c.status === 'fail'), k = t.checks.filter(c => c.status === 'known');
            console.log(`${f.length ? 'PROBLEM' : k.length ? 'known  ' : 'ok     '} ${t.area}: ${t.title} (${t.checks.length - f.length - k.length} of ${t.checks.length})`); f.forEach(c => console.log(`          ${c.name}. ${c.detail}`)); k.forEach(c => console.log(`          ${c.bug}: ${c.name}`));
        }
    }));
    const bv = b.version(); await b.close(); site.close(); fs.rmSync(tmp, { recursive: true, force: true });
    // the same finding on many screens is one finding
    const seen = new Map(); done.forEach(t => { t.seen.forEach(f => { const k = f.rule + '|' + f.where; if (!seen.has(k)) seen.set(k, { rule: f.rule, level: f.level, where: f.where, text: f.text, screens: [], files: [] }); const e = seen.get(k); if (!e.screens.includes(f.screen)) { e.screens.push(f.screen); e.files.push(f.file); } }); delete t.seen; });
    const s = Math.round((Date.now() - t0) / 1000), info = { version, when: stamp, browser: `${b.browserType().name() === 'chromium' ? 'Chrome / Edge' : 'browser'} ${bv}`, where: val('url') || app, took: `${Math.floor(s / 60)} min ${s % 60} s`, seed: env.seed, quick: env.quick };
    // against the last full run in the same results folder
    try {
        const all = path.dirname(out), prev = fs.readdirSync(all).filter(d => path.join(all, d) !== out && fs.existsSync(path.join(all, d, 'results.json'))).sort().pop();
        if (prev) { const P = JSON.parse(fs.readFileSync(path.join(all, prev, 'results.json'), 'utf8')), key = (l) => new Map(l.flatMap(t => t.checks.map(c => [t.id + ': ' + c.name, c.status]))), a = key(P.tests), z = key(done), worse = [...z].filter(([k, v]) => v !== 'pass' && a.get(k) === 'pass').map(([k]) => k), better = [...z].filter(([k, v]) => v === 'pass' && a.has(k) && a.get(k) !== 'pass').map(([k]) => k); info.compare = `Against the run of ${P.info.when} (version ${P.info.version}): ${worse.length ? 'stopped working: ' + worse.join('; ') : 'nothing stopped working'}. ${better.length ? 'Works again: ' + better.join('; ') + '.' : ''}`; }
    } catch (e) { /* an older or damaged result: no comparison */ }
    const r = report.write(out, { info, tests: done, look: [...seen.values()].sort((a, b) => b.screens.length - a.screens.length) });
    console.log(`\n${r.pass} checks work, ${r.fail} new problems, ${r.known} known problems. On the screens: ${r.bad} broken, ${r.note} doubtful.\nReport: ${path.join(out, 'report.html')}`);
    if (!headless && !has('no-open')) { const f = path.join(out, 'report.html'), [c, a] = process.platform === 'win32' ? ['explorer.exe', [f]] : process.platform === 'darwin' ? ['open', [f]] : ['xdg-open', [f]]; require('child_process').spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); }
    process.exitCode = r.fail || r.bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
