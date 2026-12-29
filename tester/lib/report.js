// The report: one HTML page beside a folder of screenshots, the same as JSON, and a short text of the issues.
const fs = require('fs'), path = require('path');
const h = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAME = { fail: 'Problem', known: 'Known problem', pass: 'Works', skip: 'Not run' };

exports.write = (dir, run) => {
    const { tests, look, info } = run, checks = tests.flatMap(t => t.checks), n = (s) => checks.filter(c => c.status === s).length;
    const areas = [...new Set(tests.map(t => t.area))], bad = look.filter(f => f.level === 'bad'), note = look.filter(f => f.level !== 'bad');
    const state = (t) => t.checks.some(c => c.status === 'fail') ? 'fail' : t.checks.some(c => c.status === 'known') ? 'known' : t.checks.length ? 'pass' : 'skip';
    const issues = tests.flatMap(t => t.checks.filter(c => c.status === 'fail' || c.status === 'known').map(c => ({ ...c, test: t.title, area: t.area, id: t.id })));
    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(run, null, 1));
    const md = [`# Comtrade Analyzer ${info.version}: test of ${info.when}`, '', `${n('pass')} checks work, ${n('fail')} new problems, ${n('known')} known problems, ${bad.length} broken and ${note.length} doubtful things seen on the screens.`, ''];
    for (const [s, title] of [['fail', 'New problems'], ['known', 'Known problems, still there']]) { const l = issues.filter(i => i.status === s); if (l.length) md.push('## ' + title, '', ...l.map(i => `- **${i.area}: ${i.test}** ${i.name}${i.bug ? ` (${i.bug})` : ''}. ${i.detail || ''}`), ''); }
    if (look.length) md.push('## Seen on the screens', '', ...look.map(f => `- ${f.level === 'bad' ? '**Broken** ' : ''}${f.rule}: ${f.text} (${f.where}; ${f.screens.length} screens, first: ${f.screens[0]})`), '');
    fs.writeFileSync(path.join(dir, 'issues.md'), md.join('\n'));

    const pill = (s) => `<span class="pill ${s}">${NAME[s]}</span>`;
    const shot = (s) => `<figure><a href="shots/${h(s.file)}" target="_blank"><img loading="lazy" src="shots/${h(s.file)}" alt="${h(s.caption)}"></a><figcaption>${h(s.caption)}</figcaption></figure>`;
    const issue = (i) => `<li>${pill(i.status)} <a href="#${h(i.id)}">${h(i.area)}: ${h(i.test)}</a><br>${h(i.name)}${i.bug ? ` <b>(${h(i.bug)})</b>` : ''}${i.detail ? `<br><span class="d">${h(i.detail)}</span>` : ''}</li>`;
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Comtrade Analyzer test report</title><style>
:root{--bg:#f4f5f5;--card:#fff;--ink:#1d2424;--dim:#5a6666;--line:#d5dada;--pass:#1f6f4a;--fail:#a3271f;--known:#8a5a00;--skip:#5a6666;--link:#1d5f70}
@media(prefers-color-scheme:dark){:root{--bg:#161a1a;--card:#1f2525;--ink:#e4e9e9;--dim:#a3aeae;--line:#394242;--pass:#7fd0a5;--fail:#f29a90;--known:#e7bd6a;--skip:#a3aeae;--link:#8fcbdb}}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,Segoe UI,Arial,sans-serif}main{max-width:1180px;margin:auto;padding:28px 20px 80px}h1{margin:0 0 4px;font-size:26px}h2{margin:38px 0 10px;font-size:20px}a{color:var(--link)}.d,.sub{color:var(--dim)}.d{overflow-wrap:anywhere}
table{border-collapse:collapse;width:100%;background:var(--card)}td,th{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}td.n{text-align:right;font-variant-numeric:tabular-nums}
.pill{font-size:12.5px;font-weight:600;border:1px solid currentColor;border-radius:4px;padding:0 6px;white-space:nowrap}.pass{color:var(--pass)}.fail{color:var(--fail)}.known{color:var(--known)}.skip{color:var(--skip)}
ul.is{list-style:none;padding:0}ul.is li{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:9px 12px;margin:8px 0}
details{background:var(--card);border:1px solid var(--line);border-radius:6px;margin:8px 0;padding:8px 12px}summary{cursor:pointer}details table{margin:10px 0}.shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin:10px 0}figure{margin:0}img{width:100%;border:1px solid var(--line);border-radius:4px}figcaption{font-size:13px;color:var(--dim)}</style><main>
<h1>Comtrade Analyzer test report</h1><div class="sub">Version ${h(info.version)}, tested ${h(info.when)} on ${h(info.browser)}, ${h(info.where)}. It took ${h(info.took)}.</div>
<p>${n('fail') ? `<b class="fail">${n('fail')} new problem${n('fail') > 1 ? 's' : ''}</b>` : '<b class="pass">No new problems</b>'}, <b class="known">${n('known')} known problem${n('known') === 1 ? '' : 's'}</b> still there, <b class="pass">${n('pass')} checks</b> that work. The screens show ${bad.length} broken and ${note.length} doubtful thing${note.length === 1 ? '' : 's'}.</p>
${info.compare ? `<p class="sub">${h(info.compare)}</p>` : ''}
<table><tr><th>Part of the app</th><th>Tests</th><th>Checks</th><th>Work</th><th>New problems</th><th>Known</th></tr>${areas.map(a => { const c = tests.filter(t => t.area === a), k = c.flatMap(t => t.checks), m = (s) => k.filter(x => x.status === s).length; return `<tr><td>${h(a)}</td><td class="n">${c.length}</td><td class="n">${k.length}</td><td class="n pass">${m('pass')}</td><td class="n ${m('fail') ? 'fail' : ''}">${m('fail')}</td><td class="n ${m('known') ? 'known' : ''}">${m('known')}</td></tr>`; }).join('')}</table>
${issues.length ? `<h2>Problems</h2><ul class="is">${issues.sort((a, b) => (a.status > b.status) - (a.status < b.status)).map(issue).join('')}</ul>` : ''}
${look.length ? `<h2>Seen on the screens</h2><p class="sub">Found by looking at each screen for broken values, empty charts, cut or overlapping text, covered buttons and weak contrast. "Doubtful" ones need a person's eye.</p><table><tr><th>What</th><th>Where</th><th>Example</th><th>Screens</th></tr>${[...bad, ...note].map(f => `<tr><td>${f.level === 'bad' ? '<span class="pill fail">Broken</span> ' : ''}${h(f.rule)}</td><td class="d">${h(f.where)}</td><td>${h(f.text)}</td><td>${f.screens.length}: <a href="shots/${h(f.files[0])}" target="_blank">${h(f.screens[0])}</a></td></tr>`).join('')}</table>` : ''}
<h2>All tests</h2>${tests.map(t => `<details id="${h(t.id)}"${state(t) === 'fail' ? ' open' : ''}><summary>${pill(state(t))} <b>${h(t.area)}</b>: ${h(t.title)} <span class="sub">(${t.checks.length} checks, ${(t.ms / 1000).toFixed(1)} s)</span></summary><table>${t.checks.map(c => `<tr><td>${pill(c.status)}</td><td>${h(c.name)}${c.bug ? ` <b>(${h(c.bug)})</b>` : ''}</td><td class="d">${h(c.detail)}</td></tr>`).join('')}</table>${t.shots.length ? `<div class="shots">${t.shots.map(shot).join('')}</div>` : ''}</details>`).join('')}
</main></html>`;
    fs.writeFileSync(path.join(dir, 'report.html'), html);
    return { pass: n('pass'), fail: n('fail'), known: n('known'), bad: bad.length, note: note.length, issues };
};
