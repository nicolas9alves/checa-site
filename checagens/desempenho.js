// Desempenho: LCP, FCP, peso e nº de requisições.  Limites por variável: LCP_MAX_MS, PESO_MAX_KB, REQ_MAX
const { alvo, abrir, rodar } = require('./_lib');
rodar('desempenho', async r => {
  const url = alvo(), lim = { lcp: +process.env.LCP_MAX_MS || 2500, kb: +process.env.PESO_MAX_KB || 2048, req: +process.env.REQ_MAX || 80 };
  const { browser, page } = await abrir();
  await page.addInitScript(() => {
    window.__lcp = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource'), nav = performance.getEntriesByType('navigation')[0];
    const bytes = [nav, ...res].reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0);
    return { lcp: Math.round(window.__lcp), fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0), kb: Math.round(bytes / 1024), req: res.length + 1 };
  });
  m.lcp <= lim.lcp ? r.ok(`LCP ${m.lcp} ms (FCP ${m.fcp} ms)`) : r.falha(`LCP ${m.lcp} ms > ${lim.lcp} ms`);
  m.kb <= lim.kb ? r.ok(`peso ${m.kb} KB`) : r.falha(`peso ${m.kb} KB > ${lim.kb} KB`);
  m.req <= lim.req ? r.ok(`${m.req} requisições`) : r.falha(`${m.req} requisições > ${lim.req}`);
  await browser.close();
});
