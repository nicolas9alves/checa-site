#!/usr/bin/env node
// Roda as checagens aplicáveis ao site e grava resultados/relatorio.md.  Uso: node checar.js <url>
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { alvo, podeEnviar, PASTA } = require('./checagens/_lib');

const url = alvo();
const temLogin = process.env.LOGIN_USUARIO && process.env.LOGIN_SENHA;
const casosApi = process.env.CASOS_API;

function checar(nome, args = [url]) {
  return new Promise(resolve => {
    const inicio = Date.now(), processo = spawn(process.execPath, [path.join(__dirname, 'checagens', nome + '.js'), ...args], { timeout: 180000 });
    let saida = '';
    processo.stdout.on('data', d => saida += d);
    processo.stderr.on('data', d => saida += d);
    processo.on('close', codigo => resolve({ nome, passou: codigo === 0, saida: saida.trim(), segundos: (Date.now() - inicio) / 1000 }));
  });
}

(async () => {
  // O desempenho roda sozinho, para as outras checagens não distorcerem os tempos.
  const resultados = [await checar('desempenho')];
  resultados.push(...await Promise.all([
    checar('fumaca'), checar('links'), checar('responsivo'), checar('acessibilidade'),
    ...(podeEnviar(url) ? [checar('formularios')] : []),
    ...(podeEnviar(url) && temLogin ? [checar('login')] : []),
    ...(casosApi ? [checar('api', [casosApi, url])] : []),
  ]));

  const falhas = r => r.saida.split('\n').filter(l => l.startsWith('FALHA')).length;
  for (const r of resultados) {
    console.log(`\n${r.passou ? 'OK   ' : 'FALHA'}  ${r.nome} (${r.segundos.toFixed(1)} s)`);
    console.log(r.saida.split('\n').map(l => '  ' + l).join('\n'));
  }
  if (!podeEnviar(url)) console.log('\nFormulários e login não foram testados: o site não é local (veja PERMITIR_ENVIO no README).');

  const relatorio = path.join(PASTA, 'relatorio.md');
  fs.writeFileSync(relatorio, [
    `# Relatório de ${url}`, '', `Gerado em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} (UTC).`, '',
    '| Checagem | Resultado | Falhas |', '|---|---|---|',
    ...resultados.map(r => `| ${r.nome} | ${r.passou ? 'passou' : 'falhou'} | ${falhas(r)} |`), '',
    ...resultados.flatMap(r => [`## ${r.nome}`, '', '```', r.saida, '```', '']),
  ].join('\n'));
  console.log(`\nRelatório: ${relatorio}`);
  process.exitCode = resultados.every(r => r.passou) ? 0 : 1;
})();
