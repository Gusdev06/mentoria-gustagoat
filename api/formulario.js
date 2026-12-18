/* Recebe o formulário pré-call. gustagoat.com/api/formulario é um rewrite pra cá. */
import { normaliza, gravar } from '../lib/formularios.js';
import { corpo } from '../lib/auth.js';

export default async function handler(req, res){
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const fim = (status, obj) => { res.statusCode = status; res.end(JSON.stringify(obj)); };
  if(req.method !== 'POST') return fim(405, { ok: false });

  try{
    const dados = await corpo(req);
    if(dados.website) return fim(200, { ok: true });   // campo-armadilha: só bot preenche
    const envio = normaliza(dados);
    if(!envio) return fim(400, { ok: false, erro: 'faltam dados' });
    await gravar(envio);
    fim(200, { ok: true });
  }catch(e){
    console.error('[formulario]', e);
    fim(500, { ok: false, erro: 'falha ao gravar' });
  }
}
