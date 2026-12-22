// Site mínimo só para validar os testes. Uso: node exemplo/servidor.js [porta]  (padrão 4173)
// /  bom   |  /defeitos  quebrado de propósito   |  /login  /privado  /sair  (usuario "ana" / senha "segredo123")
const http = require('http'), { parse } = require('querystring');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pg = (titulo, corpo, extra = '') => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title>${extra}</head><body><main><h1>${titulo}</h1>${corpo}</main></body></html>`;
const NAV = '<nav><a href="/">Início</a> <a href="/contato">Contato</a> <a href="/login">Entrar</a></nav>';
const sessoes = new Set();
const corpo = req => new Promise(ok => { let d = ''; req.on('data', c => d += c); req.on('end', () => ok(parse(d))); });
const cookie = req => (req.headers.cookie || '').match(/sid=(\w+)/)?.[1];
http.createServer(async (req, res) => {
  const { pathname: p } = new URL(req.url, 'http://x'), html = (c, s = 200, h = {}) => { res.writeHead(s, { 'content-type': 'text/html; charset=utf-8', ...h }); res.end(c); };
  const json = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (p === '/') return html(pg('Site de exemplo', NAV + '<p>Página inicial correta.</p>'));
  if (p === '/contato' && req.method === 'GET') return html(pg('Contato', NAV + '<form method="post" action="/contato"><label>Nome <input name="nome" required></label> <label>E-mail <input type="email" name="email" required></label> <label>Mensagem <textarea name="msg"></textarea></label> <button>Enviar</button></form>'));
  if (p === '/contato') { const b = await corpo(req); return html(pg('Recebido', NAV + `<p>Obrigado, ${esc(b.nome)}!</p>`)); }
  if (p === '/login' && req.method === 'GET') return html(pg('Entrar', NAV + '<form method="post" action="/login"><label>Usuário <input name="usuario"></label> <label>Senha <input type="password" name="senha"></label> <button>Entrar</button></form>'));
  if (p === '/login') { const b = await corpo(req); if (b.usuario === 'ana' && b.senha === 'segredo123') { const id = Math.random().toString(36).slice(2); sessoes.add(id); return html('', 302, { location: '/privado', 'set-cookie': `sid=${id}; HttpOnly; Path=/` }); } return html(pg('Entrar', NAV + '<p role="alert">Usuário ou senha inválidos.</p>'), 401); }
  if (p === '/privado') return sessoes.has(cookie(req)) ? html(pg('Área privada', NAV + '<a href="/sair">Sair</a>')) : html('', 302, { location: '/login' });
  if (p === '/sair') { sessoes.delete(cookie(req)); return html('', 302, { location: '/login', 'set-cookie': 'sid=; Max-Age=0; Path=/' }); }
  if (p === '/vulneravel' && req.method === 'GET') return html(pg('Vulnerável', '<form method="post"><input name="q"><button>Buscar</button></form>'));
  if (p === '/vulneravel') { const b = await corpo(req); return html(pg('Resultado', `<p>Você buscou: ${b.q}</p>`)); } // sem escapar, de propósito
  if (p === '/api/ping') return json({ ok: true, versao: 1 });
  if (p === '/api/usuarios') return json({ usuarios: [{ id: 1, nome: 'Ana' }, { id: 2, nome: 'Beto' }] });
  if (p === '/defeitos') return html(pg('Defeitos', NAV + '<a href="/nao-existe">Link quebrado</a><img src="/x.png"><button></button><div class="caixa">Texto muito longo que será cortado pelo contêiner sem reticências nenhuma</div><div style="width:900px;background:#eee">largo demais</div><script>console.error("erro de propósito")</script>', '<style>.caixa{width:80px;overflow:hidden;white-space:nowrap}</style>'));
  html(pg('Não encontrado', NAV), 404);
}).listen(+process.argv[2] || 4173, () => console.log('exemplo em http://localhost:' + (+process.argv[2] || 4173)));
