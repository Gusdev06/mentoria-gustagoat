/* Driver de produção (Vercel + Neon).
   O filesystem da Vercel é efêmero, então SQLite não serve lá — os dados
   precisam viver fora da função. */
import { neon } from '@neondatabase/serverless';
import { CAMPOS, normaliza } from './campos.js';

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

let pronto = null;
const garanteTabela = () => (pronto ??= sql`
  CREATE TABLE IF NOT EXISTS aplicacoes (
    cid           TEXT PRIMARY KEY,
    nome TEXT, whatsapp TEXT, email TEXT, instagram TEXT, indicacao TEXT,
    nivel TEXT, hoje TEXT, faturamento TEXT, projeto TEXT, destravar TEXT,
    decisor TEXT, investimento TEXT,
    rotulos       TEXT,
    utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT,
    completa      INTEGER NOT NULL DEFAULT 0,
    caminho       TEXT,
    elapsed_ms    INTEGER,
    ip            TEXT,
    user_agent    TEXT,
    criada_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizada_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

// 1 (cid) + CAMPOS + 6 (rotulos, completa, caminho, elapsed_ms, ip, user_agent)
const COLUNAS = ['cid', ...CAMPOS, 'rotulos', 'completa', 'caminho', 'elapsed_ms', 'ip', 'user_agent'];
const INSERT = `
INSERT INTO aplicacoes (${COLUNAS.join(', ')})
VALUES (${COLUNAS.map((_, i) => '$' + (i + 1)).join(', ')})
ON CONFLICT (cid) DO UPDATE SET
  ${CAMPOS.map(c => `${c} = COALESCE(NULLIF(EXCLUDED.${c}, ''), aplicacoes.${c})`).join(',\n  ')},
  rotulos       = COALESCE(NULLIF(EXCLUDED.rotulos, ''), aplicacoes.rotulos),
  completa      = GREATEST(EXCLUDED.completa, aplicacoes.completa),
  caminho       = COALESCE(EXCLUDED.caminho, aplicacoes.caminho),
  elapsed_ms    = COALESCE(EXCLUDED.elapsed_ms, aplicacoes.elapsed_ms),
  atualizada_em = now()`;

export async function gravar(dados, { completa, ip, userAgent }){
  await garanteTabela();
  const { cid, valores, rotulos, elapsed, caminho } = normaliza(dados);
  await sql(INSERT, [
    cid, ...valores, rotulos, completa ? 1 : 0, completa ? caminho : null,
    elapsed, ip || '', (userAgent || '').slice(0, 300),
  ]);
}

export async function listar(){
  await garanteTabela();
  return sql`SELECT * FROM aplicacoes ORDER BY criada_em DESC`;
}

export async function resumo(){
  await garanteTabela();
  const [r] = await sql`
    SELECT COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE completa = 1)::int AS enviadas,
           COUNT(*) FILTER (WHERE completa = 0)::int AS abandonadas,
           COUNT(*) FILTER (WHERE caminho = 'A')::int AS caminho_a,
           COUNT(*) FILTER (WHERE caminho = 'B')::int AS caminho_b,
           COUNT(*) FILTER (WHERE criada_em >= date_trunc('day', now()))::int AS hoje
    FROM aplicacoes`;
  return r;
}

export async function apagar(cid){
  await garanteTabela();
  const r = await sql`DELETE FROM aplicacoes WHERE cid = ${cid} RETURNING cid`;
  return r.length;
}
