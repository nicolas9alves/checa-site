# checa-site

Um comando que abre o site num navegador de verdade e aponta problemas de acessibilidade, links quebrados, layout no celular, desempenho e formulários. O relatório sai em português.

```bash
node checar.js http://localhost:3000
```

```text
FALHA  links (0.9 s)
  FALHA  link quebrado 404: http://localhost:4173/nao-existe
  links: 0 ok, 1 falha(s)

FALHA  acessibilidade (1.2 s)
  FALHA  [critical] button-name: Botões devem ter texto discernível (1 elemento(s))
  FALHA  [critical] image-alt: Imagens devem ter texto alternativo (1 elemento(s))
  acessibilidade: 0 ok, 2 falha(s) (detalhes: resultados/acessibilidade.log)
```

O comando termina com código 1 se algo falhar, então serve para barrar uma publicação com defeito. O relatório completo e as capturas de tela ficam em `resultados/`.

## O que ele verifica

| Checagem | O que procura |
|---|---|
| `fumaca` | Página que não abre, sem título, com erro no console ou com arquivo que não carrega |
| `links` | Links internos quebrados, em até 30 páginas (`MAX_PAGINAS`) |
| `responsivo` | Rolagem horizontal e texto cortado em 390, 768 e 1280 px |
| `acessibilidade` | Problemas sérios e críticos das regras do [axe-core](https://github.com/dequelabs/axe-core) |
| `desempenho` | LCP, peso e número de requisições acima do limite (`LCP_MAX_MS`, `PESO_MAX_KB`, `REQ_MAX`) |
| `formularios` | Envio válido, vazio e com `<script>`, para achar erro do servidor e XSS refletido |
| `login` | Página protegida aberta sem sessão, senha errada aceita e logout que não encerra a sessão |
| `api` | Status e campos de cada rota descrita num arquivo JSON |

Cada uma também roda sozinha: `node checagens/links.js <url>`.

## Resultado em uso

No [SmartCheckout](https://github.com/nicolas9alves/smartcheckout), apontou contraste baixo, campos de login sem rótulo e uma fonte bloqueada pela política de segurança do próprio site. Os três foram corrigidos.

## Instalar

Precisa do Node 22 ou mais novo.

```bash
npm ci
npx playwright-core install chromium
```

Para experimentar, rode `npm run exemplo` e, em outro terminal, `node checar.js http://localhost:4173/defeitos`. A página tem defeitos de propósito.

### Login e API

O login entra na lista quando há usuário e senha no ambiente, e a API quando há um arquivo de casos:

```bash
LOGIN_USUARIO=ana LOGIN_SENHA=segredo123 CASOS_API=exemplo/casos_api.json node checar.js http://localhost:4173
```

Se os caminhos forem outros, use `LOGIN_CAMINHO` (padrão `/login`), `ROTA_PROTEGIDA` (`/privado`) e `LOGOUT_CAMINHO`.

## Uso responsável

`formularios` e `login` enviam dados, e um deles tenta injetar um script. Por isso, só rodam em `localhost`. Para usar em outro endereço que **seja seu ou que você tenha autorização para testar**, defina `PERMITIR_ENVIO=1`. As demais só visitam páginas.

## Testes

```bash
npm test
```

São 18 testes. Eles sobem um site de exemplo com defeitos plantados e conferem que cada checagem aprova a página correta e acusa a defeituosa. Rodam a cada push no GitHub Actions.

## Limitações

- Ferramenta automática acha só parte dos problemas de acessibilidade. Passar aqui não significa que o site é acessível: ainda é preciso testar com teclado e leitor de tela.
- O desempenho é medido na sua máquina e na sua rede. Serve para comparar versões, não como nota oficial.
- Fora a de links, as checagens olham só a página informada.

## Uso de IA

O código foi escrito com o Claude Code, sob minha direção.

## Autor

Nícolas Alves. Licença [MIT](LICENSE).
