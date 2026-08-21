// Definição única dos campos, usada pelos dois drivers e pelo export CSV.
export const CAMPOS = [
  'nome','whatsapp','email','instagram','indicacao','nivel','hoje','faturamento',
  'projeto','destravar','decisor','investimento',
  'utm_source','utm_medium','utm_campaign','utm_content',
];

export const COLUNAS_CSV = ['criada_em','completa','caminho', ...CAMPOS];

export function normaliza(dados){
  return {
    cid: String(dados.cid || '').slice(0, 64),
    valores: CAMPOS.map(c => (dados[c] ?? '').toString().slice(0, 4000)),
    rotulos: dados.rotulos ? JSON.stringify(dados.rotulos) : '',
    elapsed: Number.isFinite(dados.elapsedMs) ? Math.round(dados.elapsedMs) : null,
    caminho: dados.investimento === 'sim' ? 'A' : 'B',
  };
}

export function csv(linhas){
  // o Postgres devolve Date; o SQLite, string ISO. Normaliza pros dois caírem igual.
  const valor = v => (v instanceof Date ? v.toISOString() : v);
  const escapa = v => `"${String(valor(v) ?? '').replace(/"/g,'""')}"`;
  return '﻿' + [
    COLUNAS_CSV.join(','),
    ...linhas.map(l => COLUNAS_CSV.map(c => escapa(l[c])).join(',')),
  ].join('\n');
}
