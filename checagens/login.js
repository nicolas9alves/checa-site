// Login: rota protegida sem sessão (nega), senha errada (nega), login, acesso, logout.  Uso: node login.js <urlBase>
// Variáveis: LOGIN_USUARIO, LOGIN_SENHA (obrigatórias); LOGIN_CAMINHO=/login  ROTA_PROTEGIDA=/privado  LOGOUT_CAMINHO (opcional; senão clica em "Sair")
const { alvo, abrir, rodar, exigirPermissao } = require('./_lib');
rodar('login', async r => {
  const base = alvo().replace(/\/$/, ''), { LOGIN_USUARIO: usuario, LOGIN_SENHA: senha } = process.env;
  exigirPermissao(base);
  if (!usuario || !senha) throw new Error('defina LOGIN_USUARIO e LOGIN_SENHA no ambiente');
  const loginUrl = base + (process.env.LOGIN_CAMINHO || '/login'), privada = base + (process.env.ROTA_PROTEGIDA || '/privado');
  const { browser, page } = await abrir();

  // Acesso à rota protegida: negado se for 401/403 ou se acabar na tela de login
  const negada = async () => {
    const resp = await page.goto(privada, { waitUntil: 'domcontentloaded' });
    return resp.status() === 401 || resp.status() === 403 || new URL(page.url()).pathname === new URL(loginUrl).pathname;
  };
  async function entrar(u, s) {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
    await page.locator('input:not([type=hidden]):not([type=password]):not([type=submit]):not([type=checkbox])').first().fill(u);
    await page.locator('input[type=password]').first().fill(s);
    await Promise.all([page.waitForLoadState('domcontentloaded').catch(() => {}), page.locator('form').first().evaluate(f => f.requestSubmit())]);
    await page.waitForTimeout(300);
  }

  (await negada()) ? r.ok('rota protegida sem sessão: negada') : r.falha('rota protegida ABERTA sem sessão');
  await entrar(usuario, senha + '_errada');
  (await negada()) ? r.ok('senha errada: não entra') : r.falha('senha errada deu acesso');
  await entrar(usuario, senha);
  (await negada()) ? r.falha('login válido não liberou a rota protegida') : r.ok('login válido: rota protegida liberada');
  if (process.env.LOGOUT_CAMINHO) await page.goto(base + process.env.LOGOUT_CAMINHO);
  else {
    const sair = page.getByRole('link', { name: /sair|logout|encerrar/i }).or(page.getByRole('button', { name: /sair|logout|encerrar/i })).first();
    if (await sair.count()) { await page.goto(privada); await Promise.all([page.waitForLoadState('domcontentloaded'), sair.click()]); }
    else r.falha('não achei botão "Sair" (use LOGOUT_CAMINHO)');
  }
  (await negada()) ? r.ok('logout: sessão encerrada, rota negada') : r.falha('após logout a rota continua aberta');
  await browser.close();
});
