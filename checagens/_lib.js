// Ajudante comum: navegador, argumentos e relatório curto. Sem dependência além do playwright-core.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright-core');

const PASTA = path.join(process.cwd(), 'resultados');
fs.mkdirSync(PASTA, { recursive: true });

// URL: 1º argumento ou variável URL. Aceita "localhost:3000" sem http://
function alvo(padrao) {
  let u = process.argv[2] || process.env.URL || padrao;
  if (!u) { console.log('FALHA  informe a URL: node <script> <url>  (ou variável URL)'); process.exit(1); }
  return /^https?:\/\//.test(u) ? u : 'http://' + u;
}

// Formulário e login alteram dados: em site que não é local, só com autorização explícita.
function podeEnviar(url) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname) || process.env.PERMITIR_ENVIO === '1';
}
function exigirPermissao(url) {
  if (!podeEnviar(url)) throw new Error('esta checagem envia dados: só roda em localhost. Se o site é seu, use PERMITIR_ENVIO=1');
}

async function abrir(opcoes = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const context = await browser.newContext(opcoes);
  return { browser, context, page: await context.newPage() };
}

// Relatório: uma linha por verificação, resumo no fim, detalhes em resultados/<nome>.log
function relatorio(nome) {
  let ok = 0, falha = 0; const det = [];
  return {
    ok(m) { ok++; console.log('OK     ' + m); },
    falha(m, d) { falha++; console.log('FALHA  ' + m); if (d) det.push(m + '\n' + d); },
    detalhe(t) { det.push(t); },
    fim() {
      if (det.length) fs.writeFileSync(path.join(PASTA, nome + '.log'), det.join('\n\n'));
      console.log(`${nome}: ${ok} ok, ${falha} falha(s)` + (det.length ? ` (detalhes: resultados/${nome}.log)` : ''));
      process.exitCode = falha ? 1 : 0;
      setTimeout(() => process.exit(), 150); // dá tempo de fechar conexões (evita erro do Node no Windows)
    },
  };
}

// Executa o main; erro inesperado vira uma linha de FALHA e código 1
function rodar(nome, main) {
  const r = relatorio(nome);
  main(r).then(() => r.fim()).catch(e => { r.falha('erro inesperado: ' + String(e.message).split('\n')[0], e.stack); r.fim(); });
}
module.exports = { alvo, abrir, rodar, podeEnviar, exigirPermissao, PASTA };
