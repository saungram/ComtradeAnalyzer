// "When the PC is free": how long nobody has touched the mouse or keyboard (Windows). The tester's own clicks happen inside the
// browser and do not count.
const { execFile } = require('child_process');
const PS = `Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Idle { [StructLayout(LayoutKind.Sequential)] struct L { public uint s; public uint t; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref L l);
public static uint Ms() { L l = new L(); l.s = 8; GetLastInputInfo(ref l); return unchecked((uint)Environment.TickCount - l.t); } }
'@
[Idle]::Ms()`;
const idle = () => new Promise(r => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 30000 }, (e, out) => { const n = parseInt(out); r(e || !isFinite(n) ? null : n / 1000); }));
const sleep = (s) => new Promise(r => setTimeout(r, s * 1000)), at = () => new Date().toTimeString().slice(0, 5);
// waits until the PC has been idle for `min` minutes
exports.wait = async (min) => {
    if (process.platform !== 'win32') { console.log('--when-idle works on Windows only: starting now.'); return; }
    for (let told = false; ;) { const s = await idle(); if (s === null) { console.log('The idle time cannot be read: starting now.'); return; } if (s >= min * 60) return; if (!told) { console.log(`${at()}  Waiting until nobody has used this PC for ${min} minutes.`); told = true; } await sleep(Math.min(60, Math.max(5, min * 60 - s))); }
};
// between two tests: has somebody come back?
exports.pause = async (min) => { if (process.platform !== 'win32') return; const s = await idle(); if (s !== null && s < 15) { console.log(`${at()}  Somebody is using the PC: the test pauses.`); await exports.wait(min); console.log(`${at()}  The test goes on.`); } };
