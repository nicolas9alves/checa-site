// Links: varre links internos (até MAX_PAGINAS) e reporta quebrados.  Uso: node links.js <url>
const { alvo, abrir, rodar } = require('./_lib');
rodar('links', async r => {
  const url = alvo(), max = +process.env.MAX_PAGINAS || 30, origem = new URL(url).origin;
  const { browser, context, page } = await abrir();
  const fila = [url], vistas = new Set(), checados = new Map();
  while (fila.length && vistas.size < max) {
    const atual = fila.shift(); if (vistas.has(atual)) continue; vistas.add(atual);
    const resp = await page.goto(atual, { waitUntil: 'domcontentloaded' }).catch(() => null);
    if (!resp || resp.status() >= 400) { checados.set(atual, resp ? resp.status() : 'sem resposta'); continue; }
    checados.set(atual, resp.status());
    if (!(resp.headers()['content-type'] || '').includes('html')) continue;
    const hrefs = await page.$$eval('a[href]', as => as.map(a => a.href));
    for (const h of hrefs) {
      const u = h.split('#')[0];
      if (!u.startsWith(origem + '/') || checados.has(u) || fila.includes(u)) continue;
      fila.push(u);
    }
  }
  // links ainda na fila (além do limite) são só checados por status
  for (const u of fila) if (!checados.has(u)) {
    const s = await context.request.get(u).then(x => x.status()).catch(() => 'sem resposta'); checados.set(u, s);
  }
  const quebrados = [...checados].filter(([, s]) => s === 'sem resposta' || s >= 400);
  quebrados.forEach(([u, s]) => r.falha(`link quebrado ${s}: ${u}`));
  if (!quebrados.length) r.ok(`${checados.size} links internos sem quebra`);
  await browser.close();
});
