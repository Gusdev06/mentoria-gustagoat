/* Servidor de desenvolvimento. Reproduz o roteamento do vercel.json na sua máquina,
   chamando exatamente os mesmos handlers de api/ — o que roda aqui é o que roda lá.
   Diferença única: sem DATABASE_URL, os dados vão pro SQLite em dados/. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import receber from './api/receber.js';
import formulario from './api/formulario.js';
import painel from './api/painel.js';
import { nomeDoDriver } from './lib/db.js';

const PORTA  = Number(process.env.PORT || 8127);
const PUBLIC = join(import.meta.dirname, 'public');

const TIPOS = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon',
  '.webp':'image/webp', '.woff2':'font/woff2' };

createServer(async (req, res) => {
  const rota = new URL(req.url, 'http://x').pathname;

  if(rota === '/api/partial' || rota === '/api/submit') return receber(req, res);
  if(rota === '/api/formulario') return formulario(req, res);
  if(rota === '/painel' || rota.startsWith('/painel/')) return painel(req, res);

  const arquivo = join(PUBLIC, normalize(rota === '/' ? '/index.html' : rota).replace(/^(\.\.[/\\])+/, ''));
  if(!arquivo.startsWith(PUBLIC)){ res.writeHead(403); return res.end('não'); }
  try{
    const conteudo = await readFile(arquivo);
    res.writeHead(200, {'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream'});
    res.end(conteudo);
  }catch{
    res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'});
    res.end('404');
  }
}).listen(PORTA, () => {
  console.log(`\n  formulário → http://127.0.0.1:${PORTA}`);
  console.log(`  painel     → http://127.0.0.1:${PORTA}/painel`);
  console.log(`  dados em   → ${nomeDoDriver}`);
  console.log(process.env.PAINEL_SENHA
    ? '  senha do painel: definida em PAINEL_SENHA\n'
    : '  ⚠ PAINEL_SENHA não definida — o painel vai responder 503\n');
});
