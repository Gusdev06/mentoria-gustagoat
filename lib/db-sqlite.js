/* Driver de desenvolvimento — SQLite embutido no Node (node:sqlite, 22.5+).
   Zero dependência e zero setup: roda `node dev.js` e já grava.
   Não é usado na Vercel; lá o filesystem é efêmero. */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CAMPOS, normaliza } from './campos.js';

const ARQUIVO = process.env.DB_PATH || resolve(import.meta.dirname, '../dados/aplicacoes.db');
mkdirSync(dirname(ARQUIVO), { recursive: true });

const db = new DatabaseSync(ARQUIVO);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(`
CREATE TABLE IF NOT EXISTS aplicacoes (
  cid TEXT PRIMARY KEY,
  ${CAMPOS.map(c => `${c} TEXT`).join(',\n  ')},
  rotulos TEXT,
  completa INTEGER NOT NULL DEFAULT 0,
  caminho TEXT,
  elapsed_ms INTEGER,
  ip TEXT,
  user_agent TEXT,
  criada_em TEXT NOT NULL,
  atualizada_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_aplicacoes_criada ON aplicacoes(criada_em DESC);`);

const salvar = db.prepare(`
INSERT INTO aplicacoes (cid, ${CAMPOS.join(', ')}, rotulos, completa, caminho, elapsed_ms, ip, user_agent, criada_em, atualizada_em)
VALUES (${Array.from({length: CAMPOS.length + 9}, () => '?').join(', ')})
ON CONFLICT(cid) DO UPDATE SET
  ${CAMPOS.map(c => `${c} = COALESCE(NULLIF(excluded.${c}, ''), aplicacoes.${c})`).join(',\n  ')},
  rotulos       = COALESCE(NULLIF(excluded.rotulos, ''), aplicacoes.rotulos),
  completa      = MAX(excluded.completa, aplicacoes.completa),
  caminho       = COALESCE(excluded.caminho, aplicacoes.caminho),
  elapsed_ms    = COALESCE(excluded.elapsed_ms, aplicacoes.elapsed_ms),
  atualizada_em = excluded.atualizada_em`);

export async function gravar(dados, { completa, ip, userAgent }){
  const agora = new Date().toISOString();
  const { cid, valores, rotulos, elapsed, caminho } = normaliza(dados);
  salvar.run(cid, ...valores, rotulos, completa ? 1 : 0, completa ? caminho : null,
             elapsed, ip || '', (userAgent || '').slice(0, 300), agora, agora);
}

export async function listar(){
  return db.prepare('SELECT * FROM aplicacoes ORDER BY criada_em DESC').all();
}

export async function resumo(){
  return db.prepare(`
    SELECT COUNT(*) AS total,
           SUM(completa = 1) AS enviadas,
           SUM(completa = 0) AS abandonadas,
           SUM(caminho = 'A') AS caminho_a,
           SUM(caminho = 'B') AS caminho_b,
           SUM(date(criada_em) = date('now')) AS hoje
    FROM aplicacoes`).get();
}

export async function apagar(cid){
  return db.prepare('DELETE FROM aplicacoes WHERE cid = ?').run(cid).changes;
}
