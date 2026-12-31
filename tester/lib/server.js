// Serves the app's folder on this computer only, so that the copy beside the tester is what gets tested.
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.txt': 'text/plain' };
exports.serve = (root) => new Promise((resolve, reject) => {
    root = path.resolve(root);
    const s = http.createServer((req, res) => {
        let p; try { p = path.join(root, decodeURIComponent(req.url.split('?')[0])); } catch (e) { res.writeHead(400).end(); return; }
        if (p !== root && !p.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
        if (p === root || p.endsWith(path.sep)) p = path.join(p, 'index.html');
        fs.readFile(p, (err, buf) => {
            if (err) { res.writeHead(404).end('not found'); return; }
            res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf);
        });
    });
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${s.address().port}/index.html`, close: () => { s.closeAllConnections && s.closeAllConnections(); s.close(); } }));
});
