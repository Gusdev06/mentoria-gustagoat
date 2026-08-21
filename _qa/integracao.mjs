import { chromium } from '/Users/gustagoat/Documents/AIS-OS/projects/website-clones/node_modules/playwright/index.mjs';

const BASE = 'http://127.0.0.1:8127';
const OUT  = new URL('./shots/', import.meta.url).pathname;
const browser = await chromium.launch();
const erros = [];

const nova = async () => {
  const p = await browser.newPage({ viewport:{width:1440,height:900} });
  p.on('pageerror', e => erros.push('pageerror: ' + e.message));
  p.on('console', m => { if(m.type()==='error') erros.push('console: ' + m.text()); });
  return p;
};
const texto = async (p,v) => { await p.waitForSelector('#f'); await p.fill('#f', v);
  await p.keyboard.press('Enter'); await p.waitForTimeout(300); };
const escolha = async (p,i) => { await p.locator(`.choice[data-i="${i}"]`).click(); await p.waitForTimeout(450); };

/* ---- 1. aplicação completa, caminho A, com UTM ---- */
let p = await nova();
await p.goto(BASE + '/?utm_source=instagram&utm_campaign=stories-mentoria&ind=joao', { waitUntil:'networkidle' });
await p.waitForTimeout(600);
await texto(p,'Marina Vasques'); await texto(p,'11988887777'); await texto(p,'marina@exemplo.com');
await texto(p,'@marina.builds'); await texto(p,'');            // indicação vem preenchida por ?ind=
await escolha(p,1); await escolha(p,0); await escolha(p,2);
await texto(p,'Um micro-SaaS de agendamento para barbearias, com cobrança recorrente.');
await texto(p,'Colocar o primeiro produto pago no ar e chegar a 10 clientes pagantes.');
await escolha(p,0); await escolha(p,0);                        // decide sozinha · topa investir
await p.waitForTimeout(1200);
console.log('1 · completa caminho A → tela final:', (await p.locator('.final-title').textContent()).trim());
await p.close();

/* ---- 2. aplicação recusada, caminho B ---- */
p = await nova();
await p.goto(BASE + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
await texto(p,'Rafael Dias'); await texto(p,'21977776666'); await texto(p,'rafa@exemplo.com');
await texto(p,'@rafa.dev'); await texto(p,'');
await escolha(p,0); await escolha(p,2); await escolha(p,0);
await texto(p,'Quero lançar um app de listas de compras com IA.');
await texto(p,'Entender se dá pra viver disso antes de largar o emprego.');
await escolha(p,1); await escolha(p,1);                        // decide com sócio · não topa investir
await p.waitForTimeout(1200);
console.log('2 · recusou caminho B → tela final:', (await p.locator('.final-title').textContent()).trim());
await p.close();

/* ---- 3. abandona no meio (só o parcial deve existir) ---- */
p = await nova();
await p.goto(BASE + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(500);
await texto(p,'Bruno Some'); await texto(p,'31966665555'); await texto(p,'bruno@exemplo.com');
await texto(p,'@bruno.some');
console.log('3 · abandonou na etapa', (await p.locator('#pg').textContent()).trim(),
            '— fechando a aba sem esperar');
await p.close();   // fecha na hora: só o flush do pagehide salva o e-mail e o @

/* ---- 4. bot: honeypot preenchido, não pode entrar na base ---- */
p = await nova();
await p.goto(BASE + '/', { waitUntil:'networkidle' });
const bot = await p.evaluate(async () => {
  const r = await fetch('/api/submit', { method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ cid:'bot-teste', nome:'Bot Spam', whatsapp:'11999999999', website:'http://spam.com' }) });
  return r.status;
});
console.log('4 · honeypot respondeu', bot, '(e não deve aparecer na base)');
await p.close();

/* ---- 5. painel (agora atrás de senha) ---- */
p = await browser.newPage({ viewport:{width:1440,height:900},
  httpCredentials: { username:'gusta', password: process.env.PAINEL_SENHA || 'gustagoat688' } });
p.on('pageerror', e => erros.push('pageerror: ' + e.message));
p.on('console', m => { if(m.type()==='error') erros.push('console: ' + m.text()); });
await p.goto(BASE + '/painel', { waitUntil:'networkidle' });
await p.waitForTimeout(900);
await p.screenshot({ path: OUT + 'p1-painel.png' });
await p.locator('tr.linha').first().click();       // expande a primeira
await p.waitForTimeout(500);
await p.screenshot({ path: OUT + 'p2-painel-detalhe.png', fullPage:true });

const r = await p.evaluate(() => fetch('/painel/dados.json').then(r=>r.json()));
console.log('\nresumo:', JSON.stringify(r.resumo));
console.log('linhas na base:', r.aplicacoes.length);
for(const l of r.aplicacoes){
  console.log(`  · ${l.nome || '(sem nome)'} — ${l.completa ? 'enviada '+l.caminho : 'abandonou'}` +
              ` — ind:"${l.indicacao}" utm:"${l.utm_source}" — fatura: ${JSON.parse(l.rotulos||'{}').faturamento || '—'}`);
}
console.log('\ntem bot na base:', r.aplicacoes.some(l => l.cid === 'bot-teste'));

const csv = await p.evaluate(() => fetch('/painel/export.csv').then(r=>r.text()));
console.log('csv:', csv.split('\n').length - 1, 'linhas + cabeçalho');
console.log('\nerros de JS:', erros.length ? erros : 'nenhum');
await browser.close();
