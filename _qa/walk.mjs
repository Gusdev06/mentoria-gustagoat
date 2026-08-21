import { chromium } from '/Users/gustagoat/Documents/AIS-OS/projects/website-clones/node_modules/playwright/index.mjs';

const BASE = 'http://127.0.0.1:8127/';
const OUT  = new URL('./shots/', import.meta.url).pathname;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const erros = [];
page.on('pageerror', e => erros.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

await page.goto(BASE, { waitUntil: 'networkidle' });

const shot = async n => { await page.waitForTimeout(900); await page.screenshot({ path: OUT + n + '.png' }); };
const etapa = async () => (await page.locator('#pg').textContent()).trim();

await shot('01-primeira-etapa');
console.log('primeira tela →', await etapa());
console.log('seta de voltar escondida na etapa 01 →', await page.locator('#back').evaluate(el => el.hidden));

const texto = async v => {
  await page.waitForSelector('#f');
  await page.fill('#f', v);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
};

await texto('Gustavo Teste');                 // 01 nome
await texto('9999');                          // 02 whatsapp curto: sem mínimo, passa
await texto('gusta@teste.com');               // 03 email
await texto('@gustagoat.ai');                 // 04 instagram
await texto('');                              // 05 indicação (opcional)

console.log('etapa na 1a escolha →', await etapa());
await shot('02-escolha');

// 06 nível — testa o atalho de teclado
await page.keyboard.press('b');
await page.waitForTimeout(500);
console.log('depois da tecla B →', await etapa());

// 07 vende hoje — testa o clique
await page.locator('.choice[data-i="0"]').click();
await page.waitForTimeout(500);

// 08 faturamento
await page.locator('.choice[data-i="2"]').click();
await page.waitForTimeout(500);

console.log('etapa no 1o longtext →', await etapa());
await shot('03-longtext');

// 09 projeto — sem mínimo: resposta curta tem que passar direto
await texto('sei la');
console.log('resposta curta "sei la" →', await etapa(), '(passou, sem mínimo)');
await texto('Colocar o primeiro produto pago no ar e conseguir 10 clientes.'); // 10 destravar

// 11 decisor
await page.locator('.choice[data-i="0"]').click();
await page.waitForTimeout(500);

console.log('etapa na pergunta de preço →', await etapa());
await shot('05-preco');

// 12 investimento → caminho A
await page.locator('.choice[data-i="0"]').click();
await page.waitForTimeout(1200);
await shot('06-final-A');

// o localStorage aqui é só o plano B de quando o servidor cai;
// quem confere a gravação de verdade é o _qa/integracao.mjs
console.log('\nbarra final:', (await page.locator('#barR').textContent()).trim());
console.log('rodapé escondido:', await page.locator('#foot').evaluate(el => getComputedStyle(el).display === 'none'));
console.log('\nerros de JS:', erros.length ? erros : 'nenhum');

await browser.close();
