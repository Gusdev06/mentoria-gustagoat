/* Respostas do formulário pré-call (gustagoat.com/formulario).
   Guarda a lista [pergunta, resposta] inteira em JSON: mudar pergunta no
   formulário não exige mexer no banco nem no painel. */
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
let q;   // q(sql, valores) → linhas; os dois bancos aceitam $1, $2...

if(url){
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  q = (texto, valores = []) => sql(texto, valores);
}else{
  const { DatabaseSync } = await import('node:sqlite');
  const { mkdirSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const arquivo = process.env.DB_PATH || resolve(import.meta.dirname, '../dados/aplicacoes.db');
  mkdirSync(dirname(arquivo), { recursive: true });
  const db = new DatabaseSync(arquivo);
  q = async (texto, valores = []) =>
    db.prepare(texto).all(Object.fromEntries(valores.map((v, i) => ['$' + (i + 1), v])));
}

let pronto = null;
const garanteTabela = () => (pronto ??= q(`
  CREATE TABLE IF NOT EXISTS formularios (
    cid           TEXT PRIMARY KEY,
    nome          TEXT NOT NULL,
    empresa       TEXT NOT NULL,
    respostas     TEXT NOT NULL,
    criada_em     TEXT NOT NULL,
    atualizada_em TEXT NOT NULL
  )`).catch(e => { pronto = null; throw e; }));

const texto = (v, max) => String(v ?? '').trim().slice(0, max);

/* Devolve null se o envio não tiver o mínimo. */
export function normaliza(d){
  const respostas = (Array.isArray(d.respostas) ? d.respostas : []).slice(0, 40)
    .filter(Array.isArray).map(([p, r]) => [texto(p, 200), texto(r, 2000)]).filter(([p]) => p);
  const n = { cid: texto(d.cid, 64), nome: texto(d.nome, 200), empresa: texto(d.empresa, 200), respostas };
  return n.cid && n.nome && n.empresa && respostas.length ? n : null;
}

// mesmo cid = a pessoa corrigiu e reenviou: atualiza a mesma linha
export async function gravar({ cid, nome, empresa, respostas }){
  await garanteTabela();
  await q(`INSERT INTO formularios (cid, nome, empresa, respostas, criada_em, atualizada_em)
    VALUES ($1, $2, $3, $4, $5, $5)
    ON CONFLICT (cid) DO UPDATE SET nome = EXCLUDED.nome, empresa = EXCLUDED.empresa,
      respostas = EXCLUDED.respostas, atualizada_em = EXCLUDED.atualizada_em`,
    [cid, nome, empresa, JSON.stringify(respostas), new Date().toISOString()]);
}

export async function listar(){
  await garanteTabela();
  const linhas = await q('SELECT * FROM formularios ORDER BY criada_em DESC');
  return linhas.map(l => ({ ...l, respostas: JSON.parse(l.respostas) }));
}

export async function apagar(cid){
  await garanteTabela();
  return (await q('DELETE FROM formularios WHERE cid = $1 RETURNING cid', [texto(cid, 64)])).length;
}
