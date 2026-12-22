// Formulários: preenche, envia e confere; testa vazio e entrada maliciosa.  Uso: node formularios.js <url>
const { alvo, abrir, rodar, exigirPermissao } = require('./_lib');
const XSS = `'"><script>window.__xss=1</script>`;
rodar('formularios', async r => {
  const url = alvo(); exigirPermissao(url);
  const { browser, page } = await abrir();
  let dialogo = false; page.on('dialog', d => { dialogo = true; d.dismiss(); });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const n = await page.locator('form').count();
  if (!n) { r.ok('nenhum formulário na página'); return browser.close(); }

  const dado = { email: 'teste@exemplo.com', tel: '11999999999', number: '5', url: 'https://exemplo.com', date: '2030-01-15', password: 'Senha#12345' };
  async function preencher(f, modo) {
    for (const el of await f.locator('input, textarea, select').all()) {
      const t = (await el.getAttribute('type')) || 'text', tag = await el.evaluate(e => e.tagName.toLowerCase());
      if (['hidden', 'submit', 'button', 'file', 'checkbox', 'radio', 'image', 'reset'].includes(t)) {
        if (modo === 'valido' && (t === 'checkbox' || t === 'radio')) await el.check().catch(() => {});
        continue;
      }
      if (tag === 'select') { if (modo === 'valido') await el.selectOption({ index: 1 }).catch(() => el.selectOption({ index: 0 })); continue; }
      const v = modo === 'vazio' ? '' : modo === 'malicioso' ? (t === 'text' || tag === 'textarea' ? XSS : dado[t] || XSS) : (dado[t] || 'Texto de teste');
      await el.fill(v).catch(() => {});
    }
  }
  async function enviar(f) {
    const esperar = page.waitForResponse(x => x.request().isNavigationRequest() || ['POST', 'PUT', 'PATCH'].includes(x.request().method()), { timeout: 4000 }).catch(() => null);
    await f.evaluate(e => e.requestSubmit());
    const resp = await esperar;
    await page.waitForTimeout(300); await page.waitForLoadState('load').catch(() => {});
    return { resp, bloqueado: !resp };
  }
  for (let i = 0; i < n; i++) {
    const nome = `form ${i + 1}`;
    for (const modo of ['valido', 'vazio', 'malicioso']) {
      dialogo = false;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const f = page.locator('form').nth(i);
      if (await f.locator('input[type=password]').count()) { if (modo === 'valido') r.ok(`${nome}: tem senha, coberto por login.js`); continue; }
      await preencher(f, modo);
      const { resp, bloqueado } = await enviar(f);
      const st = resp ? resp.status() : null;
      if (modo === 'valido') {
        if (st && st < 400) r.ok(`${nome} válido: resposta ${st}`);
        else r.falha(`${nome} válido: ${st ? 'resposta ' + st : 'sem resposta (validação bloqueou?)'}`);
      } else if (modo === 'vazio') {
        if (bloqueado) r.ok(`${nome} vazio: bloqueado pela validação do navegador`);
        else if (st >= 500) r.falha(`${nome} vazio: erro do servidor ${st}`);
        else r.ok(`${nome} vazio: resposta ${st}`);
      } else {
        const html = resp && (resp.headers()['content-type'] || '').includes('html') ? await resp.text().catch(() => '') : '';
        const xss = await page.evaluate(() => window.__xss === 1).catch(() => false);
        if (dialogo || xss) r.falha(`${nome} malicioso: script executou (XSS)`);
        else if (html.includes('<script>window.__xss=1</script>')) r.falha(`${nome} malicioso: <script> refletido sem escapar`);
        else if (st >= 500) r.falha(`${nome} malicioso: erro do servidor ${st}`);
        else r.ok(`${nome} malicioso: sem execução nem reflexo (${bloqueado ? 'bloqueado' : st})`);
      }
    }
  }
  await browser.close();
});
