// Fumaça: status 200, título, console sem erros, sem requisições falhas.  Uso: node fumaca.js <url>
const { alvo, abrir, rodar } = require('./_lib');
rodar('fumaca', async r => {
  const url = alvo();
  const { browser, page } = await abrir();
  const erros = [], falhas = [];
  const favicon = u => /favicon\.ico/.test(u);
  page.on('console', m => m.type() === 'error' && !favicon(m.location().url || '') && erros.push(m.text()));
  page.on('pageerror', e => erros.push(e.message));
  // Vídeo e áudio: o navegador interrompe a carga por conta própria, e isso não é defeito.
  page.on('requestfailed', q => q.resourceType() !== 'media' && falhas.push(`${q.method()} ${q.url()} (${q.failure()?.errorText})`));
  page.on('response', s => s.status() >= 400 && s.url() !== url && !favicon(s.url()) && falhas.push(`${s.status()} ${s.url()}`));
  const resp = await page.goto(url, { waitUntil: 'networkidle' }).catch(e => { r.falha('abrir ' + url + ': ' + e.message.split('\n')[0]); });
  if (resp) {
    resp.status() === 200 ? r.ok('status 200') : r.falha('status ' + resp.status());
    const t = (await page.title()).trim();
    t ? r.ok(`título: "${t}"`) : r.falha('página sem título');
    erros.length ? r.falha(`${erros.length} erro(s) no console: ${erros[0].slice(0, 80)}`, erros.join('\n')) : r.ok('console sem erros');
    falhas.length ? r.falha(`${falhas.length} requisição(ões) falha(s): ${falhas[0].slice(0, 80)}`, falhas.join('\n')) : r.ok('nenhuma requisição falha');
  }
  await browser.close();
});
