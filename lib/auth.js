/* O painel expõe seus leads, então exige senha (Basic auth; usuário é ignorado).
   A senha vive SÓ na variável de ambiente PAINEL_SENHA — o repositório é público,
   então nada de senha em código. Sem a variável definida, o painel não abre. */
export function autorizado(req, res){
  const senha = process.env.PAINEL_SENHA || '';
  if(!senha){
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Painel indisponível: a variável de ambiente PAINEL_SENHA não está definida.');
    return false;
  }
  const [tipo, b64] = (req.headers.authorization || '').split(' ');
  const enviada = tipo === 'Basic'
    ? Buffer.from(b64 || '', 'base64').toString().split(':').slice(1).join(':')
    : '';
  if(enviada === senha) return true;

  res.statusCode = 401;
  res.setHeader('WWW-Authenticate', 'Basic realm="painel", charset="UTF-8"');
  res.end('senha incorreta');
  return false;
}

export const ipDe = req =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
  req.socket?.remoteAddress || '';

/* Na Vercel o corpo já vem parseado em req.body; rodando local, não. */
export const corpo = req => {
  if(req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if(typeof req.body === 'string'){ try{ return Promise.resolve(JSON.parse(req.body)); }catch{ return Promise.resolve({}); } }
  return new Promise((ok, falha) => {
    let bruto = '', tamanho = 0;
    req.on('data', p => {
      tamanho += p.length;
      if(tamanho > 64 * 1024){ falha(new Error('corpo grande demais')); req.destroy(); return; }
      bruto += p;
    });
    req.on('end', () => { try{ ok(JSON.parse(bruto || '{}')); }catch(e){ falha(e); } });
    req.on('error', falha);
  });
};
