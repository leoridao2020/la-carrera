// La Plantilla · service worker: deja instalar el juego en el celular, lo abre aunque no haya señal
// (con lo último que se guardó) y muestra los avisos.
const CACHE = 'la-plantilla-v18';
const ARCHIVOS = ['./', 'index.html', 'motor.js', 'juego.js', 'manifest.webmanifest', 'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/apple-touch-icon.png', 'iconos/favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARCHIVOS.map(a => c.add(a).catch(() => null)))).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
// Primero la red (para tener siempre lo último); si no hay señal, lo guardado. La API nunca se guarda.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)) } return r }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
// Avisos (los manda el servidor).
// El servidor manda un "toque" sin texto: acá se pregunta cuál es el aviso (con la sesión de la cuenta).
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let d = {}; try { d = e.data ? e.data.json() : {} } catch { }
    if (!d.body) { try { const r = await fetch('/api/avisos/ultimo', { credentials: 'include' }); const j = await r.json(); d = { body: j.txt, url: j.url } } catch { d = { body: 'Hay novedades en La Plantilla.' } } }
    return self.registration.showNotification(d.title || 'La Plantilla', { body: d.body || '', icon: 'iconos/icono-192.png', badge: 'iconos/icono-192.png', tag: 'lp-' + Date.now(), data: { url: d.url || './' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) { if ('focus' in w) { w.navigate && w.navigate(url); return w.focus() } } return self.clients.openWindow(url) }));
});
