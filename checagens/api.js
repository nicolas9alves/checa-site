// API: chama cada rota do JSON e compara status e campos.  Uso: node api.js <casos.json> [urlBase]
// Formato: { "base": "http://localhost:3000", "rotas": [ { "metodo": "GET", "caminho": "/api/x", "corpo": {..},
//   "status": 200, "campos": { "ok": true, "lista[0].nome": "Ana", "id": "*" } } ] }   ("*" = existe)
// Token opcional: variável API_TOKEN (vai em Authorization: Bearer).
const fs = require('fs');
const { rodar } = require('./_lib');
const pegar = (o, caminho) => caminho.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((a, k) => a == null ? undefined : a[k], o);
rodar('api', async r => {
  const arq = process.argv[2] || process.env.CASOS_API || 'casos_api.json';
  const cfg = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const base = (process.argv[3] || process.env.URL || cfg.base || '').replace(/\/$/, '');
  if (!base) throw new Error('informe a base (argumento 2, variável URL ou "base" no JSON)');
  for (const t of cfg.rotas) {
    const nome = `${t.metodo || 'GET'} ${t.caminho}`;
    const headers = { 'content-type': 'application/json', ...(process.env.API_TOKEN && { authorization: 'Bearer ' + process.env.API_TOKEN }), ...t.headers };
    const resp = await fetch(base + t.caminho, { method: t.metodo || 'GET', headers, body: t.corpo ? JSON.stringify(t.corpo) : undefined }).catch(e => ({ erro: e.message }));
    if (resp.erro) { r.falha(`${nome}: sem resposta (${resp.erro})`); continue; }
    const problemas = [];
    if (resp.status !== (t.status || 200)) problemas.push(`status ${resp.status} (esperado ${t.status || 200})`);
    if (t.campos) {
      const json = await resp.json().catch(() => undefined);
      if (json === undefined) problemas.push('corpo não é JSON');
      else for (const [k, esperado] of Object.entries(t.campos)) {
        const v = pegar(json, k);
        if (esperado === '*' ? v === undefined : JSON.stringify(v) !== JSON.stringify(esperado))
          problemas.push(`campo ${k}: veio ${JSON.stringify(v)}, esperado ${JSON.stringify(esperado)}`);
      }
    }
    problemas.length ? r.falha(`${nome}: ${problemas.join('; ')}`) : r.ok(`${nome}: ${resp.status}`);
  }
});
