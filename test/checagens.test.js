// Prova que cada checagem aprova o site correto e acusa o defeito plantado no site de exemplo.
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');

const RAIZ = path.join(__dirname, '..'), PORTA = 4199, BASE = `http://localhost:${PORTA}`;
let servidor;

describe('checa-site', { concurrency: 4 }, () => {
before(async () => {
  servidor = spawn(process.execPath, [path.join(RAIZ, 'exemplo/servidor.js'), PORTA]);
  await new Promise(pronto => servidor.stdout.once('data', pronto));
});
after(() => servidor.kill());

function rodar(script, args, env = {}) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'checa-site-'));
  return new Promise(resolve => {
    const p = spawn(process.execPath, [path.join(RAIZ, script), ...args], { cwd, env: { ...process.env, PERMITIR_ENVIO: '', ...env } });
    let saida = '';
    p.stdout.on('data', d => saida += d);
    p.stderr.on('data', d => saida += d);
    p.on('close', codigo => resolve({ codigo, saida, cwd }));
  });
}

const LOGIN = { LOGIN_USUARIO: 'ana', LOGIN_SENHA: 'segredo123' };
const casos = [
  // checagem, página, código esperado, trecho esperado na saída
  ['fumaca', '/', 0, /console sem erros/],
  ['fumaca', '/defeitos', 1, /erro\(s\) no console/],
  ['links', '/', 0, /links internos sem quebra/],
  ['links', '/defeitos', 1, /link quebrado 404: .*\/nao-existe/],
  ['responsivo', '/', 0, /1280px: sem rolagem/],
  ['responsivo', '/defeitos', 1, /390px: rolagem horizontal .*texto cortado em div\.caixa/],
  ['acessibilidade', '/', 0, /sem violações sérias/],
  ['acessibilidade', '/defeitos', 1, /button-name/],
  ['desempenho', '/', 0, /LCP \d+ ms/],
  ['desempenho', '/defeitos', 1, /requisições > 1/, { REQ_MAX: '1' }],
  ['formularios', '/contato', 0, /malicioso: sem execução/],
  ['formularios', '/vulneravel', 1, /XSS/],
  ['login', '', 0, /logout: sessão encerrada/, LOGIN],
  ['login', '', 1, /login válido não liberou/, { ...LOGIN, LOGIN_SENHA: 'outra' }],
];

for (const [nome, pagina, codigo, trecho, env] of casos) {
  test(`${nome} em ${pagina || 'login'} ${codigo ? 'acusa o defeito' : 'aprova'}`, async () => {
    const r = await rodar(`checagens/${nome}.js`, [BASE + pagina], env);
    assert.match(r.saida, trecho);
    assert.equal(r.codigo, codigo, r.saida);
  });
}

test('api confere status e campos', async () => {
  const ok = await rodar('checagens/api.js', [path.join(RAIZ, 'exemplo/casos_api.json'), BASE]);
  assert.equal(ok.codigo, 0, ok.saida);

  const errado = path.join(ok.cwd, 'errado.json');
  fs.writeFileSync(errado, JSON.stringify({ rotas: [{ caminho: '/api/ping', campos: { ok: false } }] }));
  const falha = await rodar('checagens/api.js', [errado, BASE]);
  assert.equal(falha.codigo, 1);
  assert.match(falha.saida, /campo ok: veio true, esperado false/);
});

for (const nome of ['formularios', 'login']) {
  test(`${nome} se recusa a enviar dados a site que não é local`, async () => {
    const r = await rodar(`checagens/${nome}.js`, ['http://site.invalid'], LOGIN);
    assert.equal(r.codigo, 1);
    assert.match(r.saida, /só roda em localhost/);
  });
}

test('checar.js junta tudo e grava o relatório', async () => {
  const r = await rodar('checar.js', [BASE + '/defeitos']);
  assert.equal(r.codigo, 1);
  const relatorio = fs.readFileSync(path.join(r.cwd, 'resultados/relatorio.md'), 'utf8');
  assert.match(relatorio, /\| links \| falhou \| 1 \|/);
  assert.match(relatorio, /button-name/);
});
});
