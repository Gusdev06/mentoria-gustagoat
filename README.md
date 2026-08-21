# mentoria-gustagoat

Funil de aplicação da mentoria (infoapps · micro-SaaS · vibecoding) + painel de leads.

Não é uma landing page de vendas: é um **formulário de aplicação em 12 etapas**, uma
pergunta por tela, navegado por teclado. A estrutura e a estética vieram de um layout
de referência; conteúdo e perguntas são nossos. Não há tela de abertura — o visitante
cai direto na etapa 01.

## Rodar local

```bash
npm install
PAINEL_SENHA='a-senha-que-quiser' npm run dev
```

- formulário → http://127.0.0.1:8127
- painel → http://127.0.0.1:8127/painel

Requer Node 22.5+ (usa `node:sqlite` nativo no modo local).

## Pastas

| Pasta | O que é |
|---|---|
| `public/` | o formulário. HTML + CSS + JS puro, sem build |
| `api/` | funções serverless: `receber.js` (aplicações) e `painel.js` (painel, dados, CSV, apagar) |
| `lib/` | banco, autenticação, campos e o HTML do painel |
| `dev.js` | servidor local que reproduz o roteamento do `vercel.json` chamando os mesmos handlers |
| `_qa/` | testes Playwright ponta a ponta |

## Onde os leads ficam

O `lib/db.js` escolhe o driver pela presença de `DATABASE_URL`:

- **Na Vercel** → Postgres (Neon). O filesystem da Vercel é efêmero, então SQLite não
  serve lá: os dados sumiriam a cada invocação.
- **Na sua máquina**, sem essa variável → SQLite em `dados/aplicacoes.db`, zero setup.

Os dois drivers expõem a mesma interface, então painel e formulário não sabem a diferença.

## Como as aplicações chegam

- `POST /api/partial` — assim que a pessoa preenche nome + WhatsApp, e a cada etapa
  daí em diante. É o que recupera quem abandona: se fechar a aba na etapa 05, você
  fica com as 4 respostas que ela já deu.
- `POST /api/submit` — no fim, com tudo.

Os dois gravam na **mesma linha** (chave: `cid`, o id da sessão), então o parcial vira
a aplicação completa quando ela termina. Campo já preenchido nunca é sobrescrito por vazio.

O payload traz as 12 respostas + `rotulos` (o texto legível de cada escolha, pra base
não guardar só `5_20k`), `elapsedMs` e os 4 parâmetros de UTM lidos da URL.

Duas proteções: o campo-armadilha `website` (invisível, só bot preenche) faz a aplicação
ser descartada em silêncio, e se o servidor cair o formulário guarda uma cópia no
`localStorage` do visitante pra não perder o lead.

## Painel

Lista as aplicações, mais recentes primeiro. Cada linha abre e mostra as respostas
completas, com link direto pro WhatsApp e pro Instagram da pessoa.

- Contadores: total, enviadas, abandonadas, caminho A/B, hoje.
- Filtros por status e caminho, mais busca livre (entra nas respostas dissertativas).
- `Baixar CSV` exporta tudo. Recarrega sozinho a cada 30s.

### Senha

Basic auth — usuário é ignorado, a senha vem da variável **`PAINEL_SENHA`**.
Este repositório é público, então **a senha não existe em lugar nenhum do código**.
Sem a variável definida, o painel responde 503 em vez de abrir.

Na Vercel: Project Settings → Environment Variables → `PAINEL_SENHA`.

O formulário em si é público — a trava é só no painel.

## Fluxo

Etapa 01 → 12 perguntas → uma de duas telas finais:

- **A** — quem responde "sim" na pergunta de investimento.
- **B** — quem responde "não". Recusa gentil, sem porta batida.

## Editar

Todo o texto está no bloco `CONFIG` no topo de `public/app.js`; o motor abaixo dele
não precisa ser tocado. Duas constantes no topo:

| Constante | O que faz | Estado |
|---|---|---|
| `PRECO` | valor que aparece na etapa 12 | `R$10.000` — **provisório, confirmar** |
| `AGENDA_URL` | link de agendamento na tela final A | vazio (o botão não aparece) |

Se um dia quiser mandar os leads pra fora em vez de gravar no banco, preencha
`WEBHOOK_URL` — aí o destino passa a ser ele.

## Indicação

`?ind=quem-indicou` fica salvo no `localStorage` e volta preenchido na etapa 05.

## QA

Com o servidor rodando:

```bash
PAINEL_SENHA='...' node _qa/integracao.mjs   # funil → banco → painel, ponta a ponta
node _qa/walk.mjs                            # só o funil: 12 etapas, atalhos, validação
node _qa/mobile.mjs                          # checa 390px
```

Última execução (driver SQLite): abre na etapa 01, 12 etapas ok, atalhos ok, resposta
curta passa nos campos de texto, sem estouro no mobile, zero erro de JS. Aplicação completa caminho A,
recusa caminho B, abandono no meio e bot no honeypot — todos tratados como esperado.
Painel: contadores certos, rótulos legíveis, CSV exportando, senha barrando 401/503.

O driver Postgres roda o mesmo teste contra o Neon real e dá resultado idêntico ao
SQLite, incluindo o apagar. Pra exercitar o caminho de produção localmente:

```bash
PAINEL_SENHA='...' node --env-file=.env.local dev.js   # DATABASE_URL presente → postgres
```
