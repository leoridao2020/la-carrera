// Junta en publico/ los archivos de la página que sirve Cloudflare (el servidor está en worker/).
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), P = path.join(R, 'publico');
fs.rmSync(P, { recursive: true, force: true }); fs.mkdirSync(path.join(P, 'iconos'), { recursive: true });
['index.html', 'motor.js', 'juego.js', 'sw.js', 'manifest.webmanifest'].forEach(f => { if (fs.existsSync(path.join(R, f))) fs.copyFileSync(path.join(R, f), path.join(P, f)) });
fs.readdirSync(path.join(R, 'iconos')).forEach(f => fs.copyFileSync(path.join(R, 'iconos', f), path.join(P, 'iconos', f)));
console.log('publico/ listo:', fs.readdirSync(P).join(', '));
