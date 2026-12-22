// Acessibilidade: axe-core, só violações serious/critical.  Uso: node acessibilidade.js <url>
const { alvo, abrir, rodar } = require('./_lib');
rodar('acessibilidade', async r => {
  const url = alvo(), { browser, page } = await abrir();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const res = await page.evaluate(locale => { axe.configure({ locale }); return axe.run(); }, require('axe-core/locales/pt_BR.json'));
  const graves = res.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  graves.forEach(v => r.falha(`[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} elemento(s))`,
    v.nodes.map(n => '  ' + n.target.join(' ')).join('\n')));
  if (!graves.length) r.ok(`sem violações sérias (${res.passes.length} regras passaram)`);
  await browser.close();
});
