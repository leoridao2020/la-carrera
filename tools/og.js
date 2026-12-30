// Saca la imagen de la vista previa del link (iconos/og.png, 1200 x 630) desde marca/og.html. Uso: node tools/og.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await pg.goto('file://' + path.join(__dirname, '../marca/og.html')); await pg.waitForTimeout(1500);
  await (await pg.$('#og')).screenshot({ path: path.join(__dirname, '../iconos/og.png') }); await b.close(); console.log('iconos/og.png listo');
})();
