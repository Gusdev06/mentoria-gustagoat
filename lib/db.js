/* Escolhe o driver pela presença da URL do Postgres.
   Na Vercel, a integração Neon injeta DATABASE_URL sozinha → Postgres.
   Na sua máquina, sem essa variável → SQLite em dados/aplicacoes.db. */
const temPostgres = !!(process.env.DATABASE_URL || process.env.POSTGRES_URL);

const driver = temPostgres
  ? await import('./db-postgres.js')
  : await import('./db-sqlite.js');

export const { gravar, listar, resumo, apagar } = driver;
export const nomeDoDriver = temPostgres ? 'postgres' : 'sqlite';
