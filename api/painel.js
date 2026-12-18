/* Painel: a página, os dados, o CSV e o apagar. Tudo atrás da senha.
   vercel.json manda /painel e /painel/* pra cá. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { listar, resumo, apagar } from '../lib/db.js';
import * as formularios from '../lib/formularios.js';
import { autorizado, corpo } from '../lib/auth.js';
import { csv } from '../lib/campos.js';

const PAGINA = join(import.meta.dirname, '../lib/painel.html');
const PAGINA_EMPRESAS = join(import.meta.dirname, '../lib/painel-empresas.html');

export default async function handler(req, res){
  if(!autorizado(req, res)) return;

  const rota = (req.url || '').split('?')[0].replace(/\/$/, '');
  const json = obj => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
  };

  try{
    if(rota.startsWith('/painel/empresas')){
      if(rota.endsWith('/dados.json')) return json(await formularios.listar());
      if(req.method === 'POST' && rota.endsWith('/apagar')){
        const { cid } = await corpo(req);
        return json({ ok: true, apagadas: await formularios.apagar(cid) });
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(await readFile(PAGINA_EMPRESAS));
    }

    if(rota.endsWith('/dados.json')){
      return json({ resumo: await resumo(), aplicacoes: await listar() });
    }

    if(rota.endsWith('/export.csv')){
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition',
        `attachment; filename="aplicacoes-${new Date().toISOString().slice(0,10)}.csv"`);
      return res.end(csv(await listar()));
    }

    if(req.method === 'POST' && rota.endsWith('/apagar')){
      const { cid } = await corpo(req);
      return json({ ok: true, apagadas: await apagar(cid) });
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(await readFile(PAGINA));
  }catch(e){
    console.error('[painel]', e);
    res.statusCode = 500;
    res.end('erro ao carregar o painel');
  }
}
