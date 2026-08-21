/* Recebe as aplicações. /api/partial e /api/submit apontam os dois pra cá
   (ver os rewrites em vercel.json) — a diferença é só o caminho. */
import { gravar } from '../lib/db.js';
import { corpo, ipDe } from '../lib/auth.js';

export default async function handler(req, res){
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if(req.method !== 'POST'){ res.statusCode = 405; return res.end('{"ok":false}'); }

  try{
    const dados = await corpo(req);
    const url = req.url || '';

    // campo-armadilha: só bot preenche. Responde 200 pra não avisar que foi barrado.
    if(dados.website) return res.end('{"ok":true}');
    if(!dados.cid){ res.statusCode = 400; return res.end('{"ok":false,"erro":"sem cid"}'); }

    await gravar(dados, {
      completa: url.includes('submit'),
      ip: ipDe(req),
      userAgent: req.headers['user-agent'],
    });
    res.end('{"ok":true}');
  }catch(e){
    console.error('[receber]', e);
    res.statusCode = 500;
    res.end('{"ok":false,"erro":"falha ao gravar"}');
  }
}
