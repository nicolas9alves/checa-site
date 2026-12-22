// Responsivo: screenshots em 390/768/1280, rolagem horizontal e texto cortado.  Uso: node responsivo.js <url>
const path = require('path');
const { alvo, abrir, rodar, PASTA } = require('./_lib');
rodar('responsivo', async r => {
  const url = alvo(), { browser, page } = await abrir();
  for (const w of [390, 768, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto(url, { waitUntil: 'networkidle' });
    const arq = path.join(PASTA, `responsivo-${w}.png`);
    await page.screenshot({ path: arq, fullPage: true });
    const m = await page.evaluate(() => {
      const sel = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : '');
      const cortados = [...document.querySelectorAll('body *')].filter(e => {
        const c = getComputedStyle(e);
        // Só conta quem tem texto próprio: um fundo maior que a tela não é texto cortado.
        const temTexto = [...e.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.data.trim());
        return temTexto && ['hidden', 'clip'].includes(c.overflowX) && c.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1;
      }).map(sel);
      return { horizontal: document.documentElement.scrollWidth > window.innerWidth + 1, largura: document.documentElement.scrollWidth, cortados };
    });
    const problemas = [];
    if (m.horizontal) problemas.push(`rolagem horizontal (${m.largura}px > ${w}px)`);
    if (m.cortados.length) problemas.push(`texto cortado em ${m.cortados.slice(0, 3).join(', ')}`);
    problemas.length ? r.falha(`${w}px: ${problemas.join('; ')}`) : r.ok(`${w}px: sem rolagem horizontal nem texto cortado`);
  }
  r.detalhe('Screenshots em resultados/responsivo-<largura>.png');
  await browser.close();
});
