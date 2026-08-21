'use strict';

/* ============================================================
   CONFIG — edite TUDO aqui (marca, textos, perguntas, telas).
   Não precisa mexer no motor lá embaixo.
   ============================================================ */

// ⚠️ TODO GUSTA: valor do investimento. Trocar aqui muda a etapa 12 inteira.
const PRECO = 'R$10.000';

// Pra onde as aplicações vão. Por padrão, pro próprio servidor (server/server.mjs),
// que grava num SQLite e alimenta o painel em /painel.
// Se um dia quiser mandar pra fora (n8n / Make / Zapier), cole a URL em WEBHOOK_URL
// e ela passa a ser o destino no lugar do servidor local.
const API = '/api';
const WEBHOOK_URL = '';

// Opcional: link de agendamento mostrado na tela final de quem topa o investimento.
const AGENDA_URL = '';

const CONFIG = {
  marca: {
    wm: 'MENTORIA <em>GUSTAGOAT.</em>',
    seal: 'INFOAPPS · MICRO-SAAS · VIBECODING',
    rodape: 'Não é um curso. <b>É uma sala de máquinas.</b>',
  },


  questions: [
    { id:'nome', type:'text', required:true,
      title:'Qual o seu nome completo?', placeholder:'Seu nome...' },

    { id:'whatsapp', type:'tel', required:true,
      title:'Seu melhor WhatsApp.',
      help:'Com DDD. É por aqui que eu te chamo, se fizer sentido.',
      placeholder:'(00) 00000-0000' },

    { id:'email', type:'email', required:true,
      title:'Seu melhor e-mail.', placeholder:'voce@email.com' },

    { id:'instagram', type:'text', required:true,
      title:'Qual o seu @ no Instagram?', placeholder:'@seu.perfil' },

    { id:'indicacao', type:'text', required:false,
      title:'Quem te indicou? (opcional)', placeholder:'nome ou código de quem indicou' },

    { id:'nivel', type:'choice', required:true,
      title:'Qual sua relação com <em>código</em> hoje?',
      options:[
        {value:'dev', label:'Sou dev — programo bem'},
        {value:'basico', label:'Sei o básico / me viro com IA'},
        {value:'zero', label:'Nunca programei na vida'},
      ] },

    { id:'hoje', type:'choice', required:true,
      title:'Você já vende algo online hoje?',
      options:[
        {value:'produto_no_ar', label:'Sim, tenho produto no ar'},
        {value:'construindo', label:'Tô construindo, ainda não lancei'},
        {value:'nada', label:'Ainda não vendo nada'},
      ] },

    { id:'faturamento', type:'choice', required:true,
      title:'Qual seu faturamento médio mensal?',
      options:[
        {value:'nao_faturo', label:'Ainda não faturo'},
        {value:'ate_5k', label:'Até R$5 mil / mês'},
        {value:'5_20k', label:'R$5 mil a R$20 mil / mês'},
        {value:'20_50k', label:'R$20 mil a R$50 mil / mês'},
        {value:'acima_50k', label:'Acima de R$50 mil / mês'},
      ] },

    { id:'projeto', type:'longtext', required:true,
      title:'O que você quer <em>construir?</em>',
      help:'Se já tem a ideia, seja específico: pra quem é e que problema resolve. Se ainda não tem ideia nenhuma, tudo bem — escreve com o que você trabalha hoje, o que sabe fazer, ou onde você já viu gente sofrendo com algum problema. A ideia a gente acha junto.',
      placeholder:'Escreva aqui...' },

    { id:'destravar', type:'longtext', required:true,
      title:'O que você mais quer <em>destravar</em> nos próximos 90 dias?',
      help:'Seja específico — o que mudaria de verdade na sua operação?',
      placeholder:'Escreva aqui...' },

    { id:'decisor', type:'choice', required:true,
      title:'A decisão de entrar depende só de você?',
      options:[
        {value:'sozinho', label:'Sim, decido sozinho'},
        {value:'terceiro', label:'Decido com sócio / cônjuge'},
      ] },

    { id:'investimento', type:'choice', required:true,
      title:'A mentoria tem investimento de <b>' + PRECO + '.</b>',
      help:'Dizer sim não garante a vaga — a entrada é por seleção. É só pra eu saber que, se houver encaixe, o investimento não é obstáculo.',
      options:[
        {value:'sim', label:'Sim, estou pronto para investir'},
        {value:'nao', label:'Não, não é o meu momento'},
      ] },
  ],

  finalA: {
    mark:'✦',
    title:'Aplicação <em>recebida.</em>',
    body:'Eu leio cada aplicação pessoalmente — não é automático, nem por ordem de chegada. <b>O investimento não compra a vaga:</b> a entrada é por encaixe. Se fizer sentido, eu te chamo para uma <em>conversa direta</em>. Fica de olho no WhatsApp que você cadastrou.',
    agendaLabel:'Adiantar minha conversa →',
  },

  finalB: {
    mark:'—',
    title:'Obrigado por <em>aplicar.</em>',
    body:'Pelo que você respondeu, talvez esse não seja o momento ideal pra gente trabalhar junto — e tudo bem. Continua de olho no conteúdo. Quando for a hora, a porta tá aberta.',
  },
};

/* ============================================================
   ENGINE — daqui pra baixo você não precisa mexer.
   ============================================================ */
(function(){
  const stage = document.getElementById('stage');
  const back  = document.getElementById('back');
  const pfill = document.getElementById('pfill');
  const barR  = document.getElementById('barR');
  const foot  = document.getElementById('foot');
  const pg    = document.getElementById('pg');

  // aplica a marca
  document.getElementById('wm').innerHTML   = CONFIG.marca.wm;
  document.getElementById('seal').textContent = CONFIG.marca.seal;
  document.getElementById('footq').innerHTML = CONFIG.marca.rodape;

  const Q = CONFIG.questions;
  const total = Q.length;
  const KEYS = ['A','B','C','D','E','F','G'];
  const answers = {};
  const cid = Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  const t0 = Date.now();

  let index = 0;           // 0..total-1 = perguntas · 'final'
  let submitting = false;
  let lastPartial = 0;
  let timerPartial = null;

  const pad = n => String(n).padStart(2,'0');
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const hp  = () => (document.getElementById('website') || {}).value || '';

  function utmParams(){
    const p = new URLSearchParams(location.search);
    return {
      utm_source:   p.get('utm_source')   || '',
      utm_medium:   p.get('utm_medium')   || '',
      utm_campaign: p.get('utm_campaign') || '',
      utm_content:  p.get('utm_content')  || '',
    };
  }

  function setBar(state, i){
    if(state === 'question'){
      barR.innerHTML = '<span class="etapa">ETAPA <b>'+pad(i+1)+'</b> / '+pad(total)+'</span>';
      pfill.style.width = Math.round((i+1)/total*100) + '%';
      pg.textContent = pad(i+1) + ' / ' + pad(total);
      foot.style.display = '';
    } else {
      barR.innerHTML = '<span class="etapa"><b>CONCLUÍDO</b></span>';
      pfill.style.width = '100%';
      foot.style.display = 'none';
    }
  }

  function mount(html){
    stage.innerHTML = '';
    const s = document.createElement('div');
    s.className = 'screen';
    s.innerHTML = html;
    stage.appendChild(s);
    return s;
  }

  /* ---- PERGUNTA ---- */
  function renderQuestion(i){
    index = i; back.hidden = (i === 0); setBar('question', i);
    const q = Q[i], last = i === total - 1;

    let body = `
      <div class="idx">
        <div class="n">${pad(i+1)}</div>
        <div class="meta">Etapa<br>—<br>${pad(total)} no total</div>
      </div>
      <h2 class="q-title">${q.title}</h2>
      ${q.help ? `<p class="q-help">${q.help}</p>` : ''}`;

    if(q.type === 'choice'){
      body += `
        <div class="choices" id="choices">
          ${q.options.map((o,k)=>`
            <button class="choice${answers[q.id]===o.value?' sel':''}" data-v="${esc(o.value)}" data-i="${k}">
              <span class="choice__k">${KEYS[k]}</span><span>${o.label}</span>
            </button>`).join('')}
        </div>
        <div class="actions">
          <button class="btn" id="next"${answers[q.id]?'':' disabled'}>${last?'Enviar aplicação':'Continuar'} <span class="arw">→</span></button>
          <span class="hint">use <kbd>A–${KEYS[q.options.length-1]}</kbd> ou clique</span>
        </div>`;
    } else {
      // valor já respondido volta preenchido quando o usuário navega pra trás
      const prev = answers[q.id] !== undefined ? answers[q.id]
                 : (q.id === 'indicacao' && window.__IND ? window.__IND : '');
      const campo = q.type === 'longtext'
        ? `<textarea class="textarea" id="f" rows="2" placeholder="${esc(q.placeholder||'')}">${esc(prev)}</textarea>`
        : `<input class="input" id="f" type="${q.type}" value="${esc(prev)}"
             placeholder="${esc(q.placeholder||'')}"
             inputmode="${q.type==='tel'?'tel':(q.type==='email'?'email':'text')}" />`;
      body += `
        <div class="field" id="fw">${campo}<div class="error" id="err"></div></div>
        <div class="actions">
          <button class="btn" id="next">${last?'Enviar aplicação':'Continuar'} <span class="arw">→</span></button>
          <span class="hint">pressione <kbd>Enter ↵</kbd></span>
        </div>`;
    }

    mount(body);
    wire(q, i);
  }

  function wire(q, i){
    const next = document.getElementById('next');

    if(q.type === 'choice'){
      const cs = [...document.querySelectorAll('.choice')];
      cs.forEach(c => c.addEventListener('click', ()=>{
        cs.forEach(x => x.classList.remove('sel'));
        c.classList.add('sel');
        answers[q.id] = c.dataset.v;
        next.disabled = false;
        setTimeout(()=>advance(i), 240);
      }));
      next.addEventListener('click', ()=>{ if(answers[q.id]) advance(i); });
      return;
    }

    const f = document.getElementById('f');
    setTimeout(()=>{ f.focus(); const v = f.value; f.value=''; f.value=v; }, 60); // cursor no fim
    if(q.type === 'longtext'){
      const grow = ()=>{ f.style.height='auto'; f.style.height = f.scrollHeight+'px'; };
      f.addEventListener('input', grow); grow();
    }
    next.addEventListener('click', ()=>trySubmit(q, i, f));
    f.addEventListener('keydown', e=>{
      if(e.key === 'Enter' && !(q.type === 'longtext' && e.shiftKey)){ e.preventDefault(); trySubmit(q, i, f); }
    });
  }

  // rejeita "asdasd" nas perguntas dissertativas
  function looksReal(val){
    const t = (val||'').trim();
    if(t.replace(/\s+/g,'').length < 8) return false;
    const vowel = /[aeiouáéíóúâêôãõàü]/i, cons = /[bcdfghjklmnpqrstvwxyzç]/i;
    return t.split(/\s+/).filter(w=>w.length>=2).some(w=>{
      const lw = w.toLowerCase();
      if(!vowel.test(lw) || !cons.test(lw)) return false;
      if(/^(.)\1+$/.test(lw)) return false;
      return (lw.match(/[a-záéíóúâêôãõàüç]/g)||[]).length >= 3;
    });
  }

  function trySubmit(q, i, f){
    const val = (f.value||'').trim();
    const fw = document.getElementById('fw'), err = document.getElementById('err');
    const fail = m => { fw.classList.add('err'); err.textContent = m; f.focus(); };

    if(q.required && !val) return fail('Esse campo é obrigatório.');
    if(q.type === 'email' && val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) return fail('E-mail inválido.');
    if(q.type === 'tel' && val.replace(/\D/g,'').length < 10) return fail('Informe um WhatsApp válido com DDD.');
    if(q.type === 'longtext' && val && !looksReal(val)) return fail('Conta um pouco mais, com suas palavras 🙂');

    fw.classList.remove('err'); err.textContent = '';
    answers[q.id] = val;
    advance(i);
  }

  function advance(i){ savePartial(); if(i < total-1) go(i+1); else submit(); }
  function go(i){ renderQuestion(Math.max(0, i)); }

  /* ---- ENVIO ---- */
  // texto legível de cada escolha, pra base e painel não dependerem de decodificar
  // "5_20k" — se as opções mudarem aqui, o painel acompanha sozinho
  function rotulos(){
    const r = {};
    Q.forEach(q => {
      if(q.type !== 'choice' || !answers[q.id]) return;
      const o = q.options.find(o => o.value === answers[q.id]);
      if(o) r[q.id] = o.label;
    });
    return r;
  }

  function payload(extra){
    return Object.assign({ cid, website: hp(), elapsedMs: Date.now()-t0, rotulos: rotulos() },
                         answers, utmParams(), extra||{});
  }

  function post(path, data){
    const destino = WEBHOOK_URL || (API + '/' + path);
    return fetch(destino, {
      method:'POST', headers:{'Content-Type':'application/json'},
      keepalive: path === 'partial',
      body: JSON.stringify(WEBHOOK_URL ? Object.assign({ tipo: path }, data) : data),
    });
  }

  // Salva parcial assim que tem nome + whatsapp — é o que recupera quem abandona.
  // No máximo 1 envio a cada 800ms, mas ADIANDO em vez de descartar: quem passa
  // rápido pelas etapas não pode perder as últimas respostas.
  function envia(){
    lastPartial = Date.now();
    timerPartial = null;
    try{ post('partial', payload()).catch(()=>{}); }catch(e){}
  }

  function savePartial(){
    if(!answers.nome || !answers.whatsapp) return;
    if(!answers.indicacao && window.__IND) answers.indicacao = window.__IND;
    clearTimeout(timerPartial);
    timerPartial = setTimeout(envia, Math.max(0, 800 - (Date.now() - lastPartial)));
  }

  // fechou a aba / trocou de app no meio: manda o que já tem, agora
  function flushPartial(){
    if(index === 'final' || !answers.nome || !answers.whatsapp) return;
    clearTimeout(timerPartial);
    envia();
  }
  addEventListener('pagehide', flushPartial);
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState === 'hidden') flushPartial();
  });

  function guardarLocal(data){
    try{
      const k = 'mg_aplicacoes';
      const arr = JSON.parse(localStorage.getItem(k) || '[]');
      arr.push(data);
      localStorage.setItem(k, JSON.stringify(arr));
    }catch(e){}
    console.info('[mentoria] cópia local da aplicação:', data);
  }

  function renderSubmitting(){
    back.hidden = true; setBar('final');
    mount(`
      <p class="eyebrow">Enviando</p>
      <h2 class="final-title">Registrando sua <em>aplicação…</em></h2>
      <p class="final-body"><span class="spinner"></span></p>`);
  }

  function renderFinal(caminho){
    index = 'final'; back.hidden = true; setBar('final');
    const f = caminho === 'A' ? CONFIG.finalA : CONFIG.finalB;
    const agenda = (caminho === 'A' && AGENDA_URL)
      ? `<div class="actions"><a class="btn sheen" href="${AGENDA_URL}" target="_blank" rel="noopener">${CONFIG.finalA.agendaLabel} </a></div>`
      : '';
    mount(`
      <div class="final-mark">${f.mark}</div>
      <h2 class="final-title">${f.title}</h2>
      <p class="final-body">${f.body}</p>${agenda}`);
  }

  async function submit(){
    if(submitting) return;
    submitting = true;
    renderSubmitting();
    const data = payload({ enviadoEm: new Date().toISOString() });
    const caminho = answers.investimento === 'sim' ? 'A' : 'B';
    try{
      const r = await post('submit', data);
      if(!r || !r.ok) throw new Error('resposta ' + (r && r.status));
    }catch(e){
      // servidor fora do ar: guarda no navegador pra não perder o lead
      console.error('[mentoria] falha ao enviar, guardando local:', e);
      guardarLocal(data);
    }finally{
      submitting = false;
      renderFinal(caminho);
    }
  }

  /* ---- NAVEGAÇÃO ---- */
  back.addEventListener('click', ()=>{ if(index > 0) go(index-1); });

  document.addEventListener('keydown', e=>{
    const q = Q[index];
    if(q && q.type === 'choice'){
      const pos = KEYS.indexOf(e.key.toUpperCase());
      if(pos > -1 && pos < q.options.length){
        const c = document.querySelector('.choice[data-i="'+pos+'"]'); if(c) c.click();
      }
      if(e.key === 'Enter' && answers[q.id]) advance(index);
    }
  });

  go(0);
})();

/* ---- indicação: lê ?ind= e guarda pra preencher a etapa 05 ---- */
(function(){
  try{
    const u = new URLSearchParams(location.search);
    let ind = (u.get('ind') || '').trim().toLowerCase();
    if(ind) localStorage.setItem('mg_ind', ind);
    else ind = (localStorage.getItem('mg_ind') || '').trim();
    if(ind) window.__IND = ind;
  }catch(e){}
})();
