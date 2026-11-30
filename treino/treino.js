'use strict';
/* =========================================================
   Meu Treino — app de academia (HTML/CSS/JS puro)
   Dados ficam só no navegador (localStorage).
   ========================================================= */

const CHAVE = 'meutreino:dados';
const CHAVE_MEUANO = 'meuano2027:dados';
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_C = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const REFEICOES = ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia'];
const TIPOS_ATIV = [
  ['Caminhada', '🚶‍♀️'], ['Esteira inclinada', '⛰️'], ['Corrida', '🏃‍♀️'], ['Bicicleta', '🚴‍♀️'],
  ['Aula coletiva', '🤸‍♀️'], ['Yoga / Pilates', '🧘‍♀️'], ['Dança', '💃'], ['Natação', '🏊‍♀️'], ['Outra', '✨'],
];
const SONO_NOTAS = [
  { v: 1, e: '😫', t: 'Péssimo' }, { v: 2, e: '😕', t: 'Ruim' }, { v: 3, e: '😐', t: 'Ok' },
  { v: 4, e: '🙂', t: 'Bom' }, { v: 5, e: '😴', t: 'Ótimo' },
];

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function dataISO(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hojeISO() { return dataISO(new Date()); }
function lerISO(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function somaDias(iso, n) { const d = lerISO(iso); d.setDate(d.getDate() + n); return dataISO(d); }
function fmtData(s, opts) {
  return lerISO(s).toLocaleDateString('pt-BR', opts || { day: '2-digit', month: 'short' }).replace(/\./g, '');
}
function fmtDataLonga(s) { return lerISO(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); }
function maiuscula(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function fmtNum(v, casas = 1) { return Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: casas }); }
function num(v) { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; }
function pct(a, b) { return b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0; }
function fmtSeg(s) { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function fmtDuracao(min) { min = Math.round(min); const h = Math.floor(min / 60); return h ? `${h}h${String(min % 60).padStart(2, '0')}` : `${min} min`; }
function fmtHoras(h) { const hh = Math.floor(h); const mm = Math.round((h - hh) * 60); return `${hh}h${String(mm).padStart(2, '0')}`; }

/** "8–10" → {min:8,max:10}; "10/perna" → {10,10}; "30–45 s" → tempo */
function faixa(reps) {
  const n = String(reps || '').match(/\d+/g) || [];
  const min = Number(n[0]) || 0;
  const max = Number(n[1] || n[0]) || 0;
  return { min, max, tempo: /\d\s*s\b|seg/i.test(String(reps)) };
}

/* ---------- Ficha padrão (montada a partir dos dois PDFs) ---------- */
const PESADO = 150; const MEDIO = 90; const ISOLADO = 60;
function ex(nome, series, reps, descanso, nota = '') { return { id: uid(), nome, series, reps, descanso, nota }; }
function fichaPadrao() {
  return [
    {
      id: uid(), nome: 'Inferiores 1', foco: 'Quadríceps e glúteo', dia: 1, icone: '🦵',
      exercicios: [
        ex('Hip thrust', 3, '8–10', PESADO),
        ex('Agachamento livre ou smith', 3, '8–10', PESADO),
        ex('Leg press 45°', 3, '10–12', PESADO),
        ex('Afundo búlgaro', 2, '10/perna', MEDIO),
        ex('Cadeira extensora', 2, '12–15', ISOLADO),
        ex('Cadeira abdutora', 2, '15–20', ISOLADO),
      ],
    },
    {
      id: uid(), nome: 'Superiores 1', foco: 'Costas, ombros, bíceps e abdômen', dia: 2, icone: '💪',
      extra: 'Opcional: 15–20 min de esteira inclinada no final.',
      exercicios: [
        ex('Puxada frontal', 3, '8–12', MEDIO),
        ex('Remada baixa', 3, '10–12', MEDIO),
        ex('Remada unilateral com halter', 2, '10–12', ISOLADO),
        ex('Elevação lateral', 3, '12–15', ISOLADO),
        ex('Face pull na polia', 2, '12–15', ISOLADO),
        ex('Rosca direta', 2, '10–12', ISOLADO),
        ex('Abdominal na polia', 3, '10–15', ISOLADO),
        ex('Elevação de pernas', 2, '10–15', ISOLADO),
      ],
    },
    {
      id: uid(), nome: 'Inferiores 2', foco: 'Posteriores e glúteo', dia: 3, icone: '🍑',
      exercicios: [
        ex('Levantamento terra romeno', 3, '8–10', PESADO),
        ex('Mesa flexora', 3, '10–12', MEDIO),
        ex('Extensão de quadril no banco 45°', 3, '12–15', ISOLADO, 'Costas levemente arredondadas para focar no glúteo.'),
        ex('Coice no cabo', 2, '12–15', ISOLADO),
        ex('Panturrilha em pé', 3, '12–15', ISOLADO),
      ],
    },
    {
      id: uid(), nome: 'Superiores 2', foco: 'Peito, ombros, tríceps e abdômen', dia: 4, icone: '✨',
      extra: 'Opcional: 15–20 min de esteira inclinada no final.',
      exercicios: [
        ex('Supino com halteres ou chest press', 3, '10–12', MEDIO),
        ex('Crucifixo na máquina', 2, '12–15', ISOLADO),
        ex('Desenvolvimento com halteres', 3, '10–12', MEDIO),
        ex('Puxada pegada neutra', 2, '10–12', ISOLADO),
        ex('Elevação lateral', 2, '12–15', ISOLADO),
        ex('Tríceps na polia', 2, '10–12', ISOLADO),
        ex('Prancha', 3, '30–45 s', 45),
      ],
    },
    {
      id: uid(), nome: 'Inferiores 3', foco: 'Glúteos isolados', dia: 5, icone: '🍑',
      exercicios: [
        ex('Hip thrust', 4, '6–10', PESADO),
        ex('Afundo reverso no smith', 3, '8–10/perna', MEDIO),
        ex('Step-up com halteres', 2, '10/perna', MEDIO),
        ex('Coice no cabo', 2, '12–15', ISOLADO),
        ex('Cadeira abdutora', 3, '15–20', ISOLADO),
        ex('Panturrilha sentada', 3, '12–15', ISOLADO),
        ex('Prancha lateral', 2, '30 s/lado', 45),
      ],
    },
  ];
}

/* ---------- Dados ---------- */
function dadosVazios() {
  return {
    versao: 1,
    config: {
      paleta: 'meuano', modo: 'meuano',
      metas: { kcal: 1900, prot: 110, carb: 220, gord: 60, agua: 8, sono: 8 },
    },
    ficha: fichaPadrao(),
    sessoes: [],
    sessaoAtiva: null,
    atividades: [],
    comida: {},
    alimentos: {},
    sono: [],
    corpo: [],
  };
}

let D;
function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const base = dadosVazios();
      const lido = JSON.parse(bruto);
      D = { ...base, ...lido, config: { ...base.config, ...(lido.config || {}), metas: { ...base.config.metas, ...((lido.config || {}).metas || {}) } } };
      return;
    }
  } catch { /* dados corrompidos ou sem acesso */ }
  D = dadosVazios();
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { toast('Não consegui salvar neste navegador 😕'); }
}

/* ---------- Tema (segue o Meu Ano 2027 quando existir) ---------- */
function configMeuAno() {
  try { return (JSON.parse(localStorage.getItem(CHAVE_MEUANO) || '{}').config) || {}; } catch { return {}; }
}
function aplicarTema() {
  const html = document.documentElement;
  const ma = configMeuAno();
  const paleta = D.config.paleta === 'meuano' ? (ma.paleta || 'lilas') : D.config.paleta;
  const modo = D.config.modo === 'meuano' ? (ma.modo || 'auto') : D.config.modo;
  html.dataset.paleta = paleta === 'rosa' ? 'rosa' : 'lilas';
  const temaHost = html.dataset.theme;
  const autoEscuro = temaHost ? temaHost === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const escuro = modo === 'escuro' || (modo === 'auto' && autoEscuro);
  html.dataset.escuro = escuro ? '1' : '0';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(html).getPropertyValue('--bg').trim() || '#f7f3fd';
}

/* ---------- Consultas ---------- */
function treinoPorId(id) { return D.ficha.find((t) => t.id === id); }
function treinoDoDia(iso) { const d = lerISO(iso).getDay(); return D.ficha.find((t) => Number(t.dia) === d); }
function sessoesDoDia(iso) { return D.sessoes.filter((s) => s.data === iso); }
function atividadesDoDia(iso) { return D.atividades.filter((a) => a.data === iso); }
function diaComida(iso) {
  if (!D.comida[iso]) D.comida[iso] = { agua: 0, itens: [] };
  return D.comida[iso];
}
function totaisComida(iso) {
  const dia = D.comida[iso] || { agua: 0, itens: [] };
  const t = { kcal: 0, prot: 0, carb: 0, gord: 0, agua: dia.agua || 0 };
  dia.itens.forEach((i) => { t.kcal += +i.kcal || 0; t.prot += +i.prot || 0; t.carb += +i.carb || 0; t.gord += +i.gord || 0; });
  return t;
}
function sonoDaNoite(iso) { return D.sono.find((s) => s.data === iso); }
function horasSono(deitou, acordou) {
  if (!deitou || !acordou) return 0;
  const [h1, m1] = deitou.split(':').map(Number);
  const [h2, m2] = acordou.split(':').map(Number);
  let min = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (min <= 0) min += 24 * 60;
  return Math.round((min / 60) * 100) / 100;
}
/** Última vez que este exercício (pelo nome) foi feito, fora da sessão atual */
function ultimaVez(nome) {
  const chave = nome.trim().toLowerCase();
  for (let i = D.sessoes.length - 1; i >= 0; i--) {
    const e = D.sessoes[i].exercicios.find((x) => x.nome.trim().toLowerCase() === chave && x.series.some((s) => s.feito));
    if (e) return { data: D.sessoes[i].data, ex: e };
  }
  return null;
}
/** Bateu o topo da faixa em todas as séries da última vez? */
function deveSubirCarga(exFicha, ult) {
  if (!ult) return false;
  const f = faixa(exFicha.reps);
  const feitas = ult.ex.series.filter((s) => s.feito);
  if (!f.max || feitas.length < exFicha.series) return false;
  return feitas.every((s) => (num(s.reps) || 0) >= f.max);
}
function volumeSessao(s) {
  return s.exercicios.reduce((t, e) => t + e.series.filter((x) => x.feito).reduce((a, x) => a + (num(x.kg) || 0) * (num(x.reps) || 0), 0), 0);
}
function inicioSemana(iso) { const d = lerISO(iso); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return dataISO(d); }

/* ---------- Interface: toast e modal ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('visivel');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visivel'), 2600);
}

function campoHTML(c, valores) {
  const v = valores[c.name] ?? c.value ?? '';
  const id = `f-${c.name}`;
  if (c.type === 'select') {
    return `<label class="campo"><span>${esc(c.label)}</span><select id="${id}" name="${c.name}">${c.options.map((o) => {
      const [val, rot] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(rot)}</option>`;
    }).join('')}</select></label>`;
  }
  if (c.type === 'textarea') return `<label class="campo"><span>${esc(c.label)}</span><textarea id="${id}" name="${c.name}" placeholder="${esc(c.placeholder || '')}">${esc(v)}</textarea></label>`;
  if (c.type === 'notas') {
    return `<div class="campo"><span>${esc(c.label)}</span><div class="notas">${c.options.map((o) => `<label title="${esc(o.t)}"><input type="radio" name="${c.name}" value="${o.v}" ${Number(v) === o.v ? 'checked' : ''}><span>${o.e}</span></label>`).join('')}</div></div>`;
  }
  if (c.type === 'linha') return `<div class="campos-linha">${c.campos.map((x) => campoHTML(x, valores)).join('')}</div>`;
  const extra = c.type === 'number' ? `inputmode="decimal" step="${c.step || 'any'}" min="0"` : '';
  return `<label class="campo"><span>${esc(c.label)}</span><input id="${id}" name="${c.name}" type="${c.type || 'text'}" value="${esc(v)}" ${extra} ${c.required ? 'required' : ''} ${c.list ? `list="${c.list}"` : ''} placeholder="${esc(c.placeholder || '')}" autocomplete="off"></label>`;
}

/**
 * Abre um formulário em modal.
 * opts: { titulo, campos, valores, salvarTexto, aoSalvar(dados), aoExcluir, extraHTML, aoAbrir(form) }
 */
function abrirModal(opts) {
  fecharModal();
  const valores = opts.valores || {};
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  fundo.innerHTML = `
    <form class="modal" role="dialog" aria-modal="true" aria-label="${esc(opts.titulo)}" novalidate>
      <div class="modal-topo"><h2>${esc(opts.titulo)}</h2><button type="button" class="icon-btn" data-fechar aria-label="Fechar">✕</button></div>
      ${opts.extraHTML || ''}
      ${(opts.campos || []).map((c) => campoHTML(c, valores)).join('')}
      <div class="modal-acoes">
        ${opts.aoExcluir ? '<button type="button" class="btn perigo" data-excluir>Excluir</button>' : ''}
        <button type="submit" class="btn primario">${esc(opts.salvarTexto || 'Salvar')}</button>
      </div>
    </form>`;
  document.body.appendChild(fundo);
  document.body.classList.add('com-modal');
  const form = $('form', fundo);
  fundo.addEventListener('click', (e) => {
    if (e.target === fundo || e.target.closest('[data-fechar]')) fecharModal();
    if (e.target.closest('[data-excluir]')) { opts.aoExcluir(); fecharModal(); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form).entries());
    if (opts.aoSalvar(dados, form) !== false) fecharModal();
  });
  if (opts.aoAbrir) opts.aoAbrir(form);
  const primeiro = form.querySelector('input:not([type=radio]), select, textarea');
  if (primeiro && matchMedia('(pointer: fine)').matches) primeiro.focus();
}
function fecharModal() {
  $$('.modal-fundo').forEach((m) => m.remove());
  document.body.classList.remove('com-modal');
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });

/* ---------- Navegação ---------- */
const ABAS = [
  ['hoje', '🏠', 'Hoje'], ['treinos', '🏋️‍♀️', 'Treinar'], ['comida', '🍽️', 'Comida'], ['sono', '🌙', 'Sono'], ['mais', '☰', 'Mais'],
];
const ROTA_ABA = { sessao: 'treinos', ficha: 'treinos', historico: 'mais', atividades: 'mais', ajustes: 'mais', orientacoes: 'mais' };
let estado = { dataComida: hojeISO() };

function rota() {
  const [nome, param] = (location.hash.replace('#', '') || 'hoje').split('/');
  return { nome, param: param ? decodeURIComponent(param) : null };
}
function render() {
  const r = rota();
  const views = { hoje: vHoje, treinos: vTreinos, ficha: vFicha, sessao: vSessao, comida: vComida, sono: vSono, mais: vMais, atividades: vAtividades, historico: vHistorico, ajustes: vAjustes, orientacoes: vOrientacoes };
  const fn = views[r.nome] || vHoje;
  const main = $('#main');
  main.innerHTML = fn(r.param);
  const aba = ROTA_ABA[r.nome] || r.nome;
  $('#nav').innerHTML = `<div class="nav-inner">${ABAS.map(([id, ic, rot]) => `<a href="#${id}" class="${aba === id ? 'ativo' : ''}" ${aba === id ? 'aria-current="page"' : ''}><span>${ic}</span>${rot}</a>`).join('')}</div>`;
  renderTimer();
  manterTelaLigada(r.nome === 'sessao' && !!D.sessaoAtiva);
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- Views ---------- */
function barraMeta(rotulo, valor, meta, unid) {
  const p = pct(valor, meta);
  return `<div><div class="meta-linha"><span>${rotulo}</span><b>${fmtNum(valor, 0)}${meta ? ` / ${fmtNum(meta, 0)}` : ''} ${unid}</b></div>
    <div class="barra ${meta && valor > meta ? 'acima' : ''}"><i style="width:${meta ? p : 0}%"></i></div></div>`;
}

function vHoje() {
  const hoje = hojeISO();
  const t = treinoDoDia(hoje);
  const feitos = sessoesDoDia(hoje);
  const ativa = D.sessaoAtiva;
  const ini = inicioSemana(hoje);
  const semana = Array.from({ length: 7 }, (_, i) => somaDias(ini, i));
  const nSemana = semana.filter((d) => sessoesDoDia(d).length).length;
  const tc = totaisComida(hoje);
  const m = D.config.metas;
  const sono = sonoDaNoite(hoje);
  const hora = new Date().getHours();
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';

  let treinoHTML;
  if (ativa) {
    treinoHTML = `<p class="muted pequeno">Treino em andamento</p><h2>${esc(ativa.treinoNome)}</h2>
      <a class="btn primario largo" style="margin-top:12px" href="#sessao">▶️ Continuar treino</a>`;
  } else if (feitos.length) {
    const s = feitos[feitos.length - 1];
    treinoHTML = `<p class="muted pequeno">Treino de hoje</p><h2>✅ ${esc(s.treinoNome)} concluído</h2>
      <p class="muted pequeno" style="margin-top:4px">${fmtDuracao(s.duracaoMin || 0)} · ${fmtNum(volumeSessao(s), 0)} kg levantados</p>`;
  } else if (t) {
    treinoHTML = `<p class="muted pequeno">Treino de hoje · ${DIAS[lerISO(hoje).getDay()]}</p>
      <div class="treino-card" style="margin-top:6px"><div class="icone-redondo">${t.icone || '🏋️‍♀️'}</div>
      <div><h2>${esc(t.nome)}</h2><p class="muted pequeno">${esc(t.foco)} · ${t.exercicios.length} exercícios</p></div></div>
      <button class="btn primario largo" style="margin-top:12px" data-acao="iniciar" data-id="${t.id}">▶️ Começar treino</button>`;
  } else {
    const d = lerISO(hoje).getDay();
    treinoHTML = `<p class="muted pequeno">Hoje é ${DIAS[d].toLowerCase()}</p><h2>${d === 6 ? '🚶‍♀️ Dia de cardio leve (opcional)' : '🌿 Dia de descanso'}</h2>
      <p class="muted pequeno" style="margin-top:4px">${d === 6 ? 'Uma caminhada de 20–30 min já ajuda.' : 'Descansar também faz o glúteo crescer.'}</p>
      <a class="btn suave largo" style="margin-top:12px" href="#treinos">Ver todos os treinos</a>`;
  }

  return `
    <div class="cabecalho"><div><p>${maiuscula(fmtDataLonga(hoje))}</p><h1>${saud}! 💜</h1></div></div>
    <section class="card hero">${treinoHTML}</section>
    <section class="card">
      <div class="card-titulo"><h2>Esta semana</h2><span class="chip ${nSemana >= 5 ? 'ok' : ''}">${nSemana} de 5 treinos</span></div>
      <div class="semana">${semana.map((d, i) => {
        const feito = sessoesDoDia(d).length || atividadesDoDia(d).length;
        return `<div class="semana-dia ${feito ? 'feito' : ''} ${d === hoje ? 'hoje' : ''}">${DIAS_C[(i + 1) % 7]}<b>${lerISO(d).getDate()}</b></div>`;
      }).join('')}</div>
    </section>
    <section class="card">
      <div class="card-titulo"><h2>🍽️ Alimentação</h2><a class="btn mini suave" href="#comida">Registrar</a></div>
      <div class="pilha">
        ${barraMeta('Calorias', tc.kcal, m.kcal, 'kcal')}
        ${barraMeta('Proteína', tc.prot, m.prot, 'g')}
      </div>
      <div class="linha" style="margin-top:12px">
        <span>💧 Água: <b class="num">${tc.agua}</b>${m.agua ? ` / ${m.agua}` : ''} copos</span><span class="espaco"></span>
        <button class="btn mini" data-acao="agua" data-d="-1" aria-label="Tirar um copo">−</button>
        <button class="btn mini primario" data-acao="agua" data-d="1" aria-label="Adicionar um copo">+ copo</button>
      </div>
    </section>
    <div class="grade-2">
      <section class="card">
        <h2>🌙 Sono</h2>
        ${sono
    ? `<p class="grande num" style="margin-top:8px">${fmtHoras(sono.horas)}</p><p class="muted pequeno">${SONO_NOTAS.find((n) => n.v === Number(sono.qualidade))?.e || ''} ${esc(sono.deitou)} → ${esc(sono.acordou)}</p>`
    : '<p class="muted pequeno" style="margin:8px 0">Como foi a noite?</p><button class="btn mini suave" data-acao="novoSono">Registrar</button>'}
      </section>
      <section class="card">
        <h2>🔥 Atividades</h2>
        ${atividadesDoDia(hoje).length
    ? `<ul class="lista">${atividadesDoDia(hoje).map((a) => `<li><span>${iconeAtiv(a.tipo)}</span><span class="lista-texto pequeno">${esc(a.tipo)} · ${a.min || 0} min</span></li>`).join('')}</ul>`
    : '<p class="muted pequeno" style="margin:8px 0">Nada extra hoje.</p>'}
        <button class="btn mini suave" data-acao="novaAtividade">+ Atividade</button>
      </section>
    </div>`;
}
function iconeAtiv(tipo) { return (TIPOS_ATIV.find(([t]) => t === tipo) || TIPOS_ATIV[TIPOS_ATIV.length - 1])[1]; }

function vTreinos() {
  const ativa = D.sessaoAtiva;
  const ordenados = [...D.ficha].sort((a, b) => ((a.dia + 6) % 7) - ((b.dia + 6) % 7));
  const recentes = D.sessoes.slice(-5).reverse();
  return `
    <div class="cabecalho"><div><h1>Treinar</h1><p>Sua ficha: 2 superiores e 3 inferiores</p></div></div>
    ${ativa ? `<a class="card hero lista-link" href="#sessao" style="display:block"><strong>▶️ Continuar ${esc(ativa.treinoNome)}</strong><p class="muted pequeno">Treino em andamento</p></a>` : ''}
    ${ordenados.map((t) => `
      <section class="card">
        <div class="treino-card">
          <div class="icone-redondo">${t.icone || '🏋️‍♀️'}</div>
          <div class="lista-texto"><p class="muted pequeno">${DIAS[t.dia] || 'Sem dia'}</p><h2>${esc(t.nome)}</h2><p class="muted pequeno">${esc(t.foco)} · ${t.exercicios.length} exercícios</p></div>
        </div>
        <div class="linha" style="margin-top:12px">
          <a class="btn suave" style="flex:1" href="#ficha/${t.id}">Ver ficha</a>
          <button class="btn primario" style="flex:1" data-acao="iniciar" data-id="${t.id}">▶️ Começar</button>
        </div>
      </section>`).join('')}
    <div class="linha" style="margin-bottom:14px">
      <button class="btn largo" data-acao="novoTreino">+ Novo treino</button>
      <button class="btn largo" data-acao="novaAtividade">🔥 Outra atividade</button>
    </div>
    <section class="card">
      <div class="card-titulo"><h2>Últimos treinos</h2><a class="btn mini suave" href="#historico">Histórico</a></div>
      ${recentes.length ? `<ul class="lista">${recentes.map(itemSessao).join('')}</ul>` : '<p class="vazio">Seu primeiro treino vai aparecer aqui. 💪</p>'}
    </section>`;
}
function itemSessao(s) {
  return `<li><div class="lista-texto"><strong>${esc(s.treinoNome)}</strong><span class="muted pequeno">${maiuscula(fmtData(s.data, { weekday: 'short', day: '2-digit', month: 'short' }))} · ${fmtDuracao(s.duracaoMin || 0)} · ${fmtNum(volumeSessao(s), 0)} kg</span></div></li>`;
}

function vFicha(id) {
  const t = treinoPorId(id);
  if (!t) return '<p class="vazio">Treino não encontrado. <a href="#treinos">Voltar</a></p>';
  return `
    <a class="voltar" href="#treinos">‹ Treinos</a>
    <div class="cabecalho"><div class="espaco"><p>${DIAS[t.dia] || 'Sem dia fixo'} · ${esc(t.foco)}</p><h1>${t.icone || ''} ${esc(t.nome)}</h1></div>
      <button class="btn mini" data-acao="editarTreino" data-id="${t.id}">✏️ Editar</button></div>
    ${t.extra ? `<p class="ex-dica">${esc(t.extra)}</p>` : ''}
    <section class="card">
      <ul class="lista">${t.exercicios.map((e, i) => {
        const ult = ultimaVez(e.nome);
        return `<li>
          <div class="lista-texto"><strong>${esc(e.nome)}</strong>
            <span class="muted pequeno">${e.series} × ${esc(e.reps)} · descanso ${fmtSeg(e.descanso)}${ult ? ` · última: ${resumoSeries(ult.ex)}` : ''}</span>
            ${e.nota ? `<span class="pequeno">💡 ${esc(e.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="moverEx" data-id="${t.id}" data-i="${i}" data-d="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="icon-btn" data-acao="editarEx" data-id="${t.id}" data-i="${i}" aria-label="Editar">✏️</button>
        </li>`;
      }).join('') || '<li class="vazio">Nenhum exercício ainda.</li>'}</ul>
      <button class="btn suave largo" style="margin-top:10px" data-acao="novoEx" data-id="${t.id}">+ Adicionar exercício</button>
    </section>
    <button class="btn primario largo" data-acao="iniciar" data-id="${t.id}">▶️ Começar este treino</button>`;
}
function resumoSeries(e) {
  const feitas = e.series.filter((s) => s.feito);
  const kgs = [...new Set(feitas.map((s) => num(s.kg)).filter((k) => k))];
  const reps = feitas.map((s) => s.reps || '–').join(', ');
  return `${kgs.length ? `${kgs.map((k) => fmtNum(k)).join('/')} kg × ` : ''}${reps}`;
}

/* ----- Sessão ativa ----- */
function iniciarTreino(id) {
  const t = treinoPorId(id);
  if (!t) return;
  if (D.sessaoAtiva && !confirm(`Você tem o treino "${D.sessaoAtiva.treinoNome}" em andamento. Descartar e começar outro?`)) {
    location.hash = '#sessao';
    return;
  }
  D.sessaoAtiva = {
    id: uid(), data: hojeISO(), treinoId: t.id, treinoNome: t.nome, inicio: Date.now(), nota: '',
    exercicios: t.exercicios.map((e) => {
      const ult = ultimaVez(e.nome);
      const subir = deveSubirCarga(e, ult);
      return {
        exId: e.id, nome: e.nome, reps: e.reps, descanso: e.descanso, nota: e.nota, alvoSeries: e.series,
        sugestao: ult ? { data: ult.data, resumo: resumoSeries(ult.ex), subir } : null,
        series: Array.from({ length: e.series }, (_, i) => {
          const s = ult?.ex.series.filter((x) => x.feito)[i];
          return { kg: '', reps: '', feito: false, kgAnt: s?.kg || '', repsAnt: s?.reps || '' };
        }),
      };
    }),
  };
  salvar();
  location.hash = '#sessao';
  if (rota().nome === 'sessao') render();
}

function vSessao() {
  const s = D.sessaoAtiva;
  if (!s) return '<div class="vazio"><p>Nenhum treino em andamento.</p><p style="margin-top:12px"><a class="btn primario" href="#treinos">Escolher treino</a></p></div>';
  const totalSeries = s.exercicios.reduce((a, e) => a + e.series.length, 0);
  const feitas = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feito).length, 0);
  const t = treinoPorId(s.treinoId);
  return `
    <div class="cabecalho"><div class="espaco"><p>Treino em andamento · <span id="decorrido" class="num">${fmtSeg((Date.now() - s.inicio) / 1000)}</span></p><h1>${esc(s.treinoNome)}</h1></div>
      <span class="chip ${feitas === totalSeries ? 'ok' : ''}">${feitas}/${totalSeries} séries</span></div>
    <div class="barra" style="margin-bottom:14px"><i style="width:${pct(feitas, totalSeries)}%"></i></div>
    ${t?.extra ? `<p class="ex-dica">${esc(t.extra)}</p>` : ''}
    ${s.exercicios.map((e, ei) => exercicioSessao(e, ei)).join('')}
    <section class="card">
      <label class="campo" style="margin:0"><span>Como foi o treino? (opcional)</span>
      <textarea data-campo-sessao="nota" placeholder="Energia, dores, ajustes de carga…">${esc(s.nota)}</textarea></label>
    </section>
    <button class="btn primario largo" data-acao="finalizar">🏁 Finalizar treino</button>
    <button class="btn perigo largo" style="margin-top:10px" data-acao="descartar">Descartar treino</button>`;
}
function exercicioSessao(e, ei) {
  const f = faixa(e.reps);
  const completo = e.series.length && e.series.every((x) => x.feito);
  return `
    <section class="card ex-card ${completo ? 'completo' : ''}" id="ex-${ei}">
      <div class="ex-topo"><h3>${completo ? '✅ ' : ''}${esc(e.nome)}</h3>
        ${e.sugestao?.subir ? '<span class="chip destaque">⬆️ Suba a carga</span>' : ''}</div>
      <p class="ex-info">${e.alvoSeries} × ${esc(e.reps)} · descanso ${fmtSeg(e.descanso)}</p>
      ${e.sugestao ? `<p class="ex-dica">Última vez (${fmtData(e.sugestao.data)}): <b>${esc(e.sugestao.resumo)}</b>${e.sugestao.subir ? '<br>Você bateu o topo da faixa em todas as séries. Aumente um pouco a carga e volte ao início da faixa.' : ''}</p>` : ''}
      ${e.nota ? `<p class="ex-dica">💡 ${esc(e.nota)}</p>` : ''}
      <div class="series">
        <div class="serie"><span></span><span class="serie-cab">kg</span><span class="serie-cab">${f.tempo ? 'segundos' : 'reps'}</span><span></span></div>
        ${e.series.map((x, si) => `
          <div class="serie ${x.feito ? 'feita' : ''}">
            <span class="serie-n">${si + 1}</span>
            <input type="text" inputmode="decimal" aria-label="Carga da série ${si + 1}" data-serie="${ei}:${si}:kg" value="${esc(x.kg)}" placeholder="${esc(x.kgAnt || '–')}">
            <input type="text" inputmode="numeric" aria-label="Repetições da série ${si + 1}" data-serie="${ei}:${si}:reps" value="${esc(x.reps)}" placeholder="${esc(x.repsAnt || (f.max ? f.max : '–'))}">
            <button class="check" data-acao="checkSerie" data-ei="${ei}" data-si="${si}" aria-label="${x.feito ? 'Desmarcar' : 'Concluir'} série ${si + 1}">✓</button>
          </div>`).join('')}
      </div>
      <div class="linha" style="margin-top:8px">
        <button class="btn mini" data-acao="addSerie" data-ei="${ei}">+ Série</button>
        ${e.series.length > 1 ? `<button class="btn mini" data-acao="remSerie" data-ei="${ei}">− Série</button>` : ''}
      </div>
    </section>`;
}

document.addEventListener('input', (e) => {
  const s = D.sessaoAtiva;
  const alvo = e.target;
  if (s && alvo.dataset.serie) {
    const [ei, si, campo] = alvo.dataset.serie.split(':');
    s.exercicios[ei].series[si][campo] = alvo.value.trim();
    salvar();
  } else if (s && alvo.dataset.campoSessao) {
    s[alvo.dataset.campoSessao] = alvo.value;
    salvar();
  }
});

/* ----- Timer de descanso ----- */
let timer = null; // { fim: ms, total: s }
let timerLoop = null;
let audioCtx = null;
function iniciarTimer(seg) {
  timer = { fim: Date.now() + seg * 1000, total: seg };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch { /* sem áudio */ }
  renderTimer();
}
function renderTimer() {
  let el = $('#timer');
  if (!timer) { if (el) el.remove(); $('#main').classList.remove('com-timer'); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'timer';
    el.className = 'timer';
    el.setAttribute('role', 'timer');
    el.innerHTML = `<span>⏱️</span><span class="timer-tempo" id="timer-tempo"></span><span class="espaco pequeno">Descanso</span>
      <button class="btn" data-acao="timerMais">+15s</button><button class="btn" data-acao="timerPular">Pular</button>`;
    document.body.appendChild(el);
  }
  $('#main').classList.add('com-timer');
  tickTimer();
  clearInterval(timerLoop);
  timerLoop = setInterval(tickTimer, 250);
}
function tickTimer() {
  const dec = $('#decorrido');
  if (dec && D.sessaoAtiva) dec.textContent = fmtSeg((Date.now() - D.sessaoAtiva.inicio) / 1000);
  if (!timer) return;
  const resta = (timer.fim - Date.now()) / 1000;
  const tempo = $('#timer-tempo');
  if (tempo) tempo.textContent = fmtSeg(Math.ceil(resta));
  if (resta <= 0) {
    alertaFimDescanso();
    const el = $('#timer');
    if (el) { el.classList.add('fim'); $('#timer-tempo').textContent = 'Bora!'; }
    timer = null;
    setTimeout(() => { if (!timer) { $('#timer')?.remove(); $('#main').classList.remove('com-timer'); } }, 2500);
  }
}
setInterval(() => { if (!timer) tickTimer(); }, 1000);
function alertaFimDescanso() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* */ }
  try {
    if (!audioCtx) return;
    [0, 0.25].forEach((t) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.2, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + t + 0.2);
      o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.2);
    });
  } catch { /* */ }
}

/* Mantém a tela acesa durante o treino, quando o navegador permite */
let wakeLock = null;
async function manterTelaLigada(sim) {
  try {
    if (sim && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!sim && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* sem suporte */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') manterTelaLigada(rota().nome === 'sessao' && !!D.sessaoAtiva); });

function finalizarTreino() {
  const s = D.sessaoAtiva;
  if (!s) return;
  const feitas = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feito).length, 0);
  if (!feitas && !confirm('Nenhuma série marcada como feita. Finalizar mesmo assim?')) return;
  const fim = Date.now();
  const sessao = {
    id: s.id, data: s.data, treinoId: s.treinoId, treinoNome: s.treinoNome, nota: s.nota.trim(),
    inicio: s.inicio, fim, duracaoMin: Math.round((fim - s.inicio) / 60000),
    exercicios: s.exercicios.map((e) => ({
      nome: e.nome, repsAlvo: e.reps,
      series: e.series.map((x) => ({ kg: x.kg, reps: x.reps, feito: x.feito })),
    })),
  };
  D.sessoes.push(sessao);
  D.sessaoAtiva = null;
  timer = null;
  salvar();
  toast(`Treino salvo! 🎉 ${feitas} séries · ${fmtNum(volumeSessao(sessao), 0)} kg`);
  location.hash = '#hoje';
}

/* ----- Treinos e exercícios (edição da ficha) ----- */
const OPCOES_DIA = [['', 'Sem dia fixo'], ...DIAS.map((d, i) => [String(i), d])];
function editarTreino(id) {
  const t = id ? treinoPorId(id) : null;
  abrirModal({
    titulo: t ? 'Editar treino' : 'Novo treino',
    valores: t ? { nome: t.nome, foco: t.foco, dia: t.dia ?? '', icone: t.icone, extra: t.extra || '' } : { icone: '🏋️‍♀️' },
    campos: [
      { name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: Inferiores 1' },
      { name: 'foco', label: 'Foco', placeholder: 'Ex.: Quadríceps e glúteo' },
      { type: 'linha', campos: [
        { name: 'dia', label: 'Dia da semana', type: 'select', options: OPCOES_DIA },
        { name: 'icone', label: 'Ícone', placeholder: '🍑' },
      ] },
      { name: 'extra', label: 'Observação', type: 'textarea', placeholder: 'Ex.: cardio no final' },
    ],
    aoExcluir: t ? () => {
      if (!confirm(`Excluir o treino "${t.nome}"? O histórico continua salvo.`)) return;
      D.ficha = D.ficha.filter((x) => x.id !== t.id); salvar(); location.hash = '#treinos';
    } : null,
    aoSalvar: (d) => {
      if (!d.nome.trim()) { toast('Dê um nome ao treino'); return false; }
      const dados = { nome: d.nome.trim(), foco: d.foco.trim(), dia: d.dia === '' ? null : Number(d.dia), icone: d.icone.trim() || '🏋️‍♀️', extra: d.extra.trim() };
      if (t) Object.assign(t, dados);
      else { const novo = { id: uid(), ...dados, exercicios: [] }; D.ficha.push(novo); location.hash = `#ficha/${novo.id}`; }
      salvar(); render(); return true;
    },
  });
}
function editarExercicio(tid, i) {
  const t = treinoPorId(tid);
  const e = i != null ? t.exercicios[i] : null;
  const nomes = [...new Set(D.ficha.flatMap((x) => x.exercicios.map((y) => y.nome)))];
  abrirModal({
    titulo: e ? 'Editar exercício' : 'Novo exercício',
    extraHTML: `<datalist id="lista-ex">${nomes.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`,
    valores: e ? { ...e } : { series: 3, reps: '10–12', descanso: 75 },
    campos: [
      { name: 'nome', label: 'Exercício', required: true, list: 'lista-ex' },
      { type: 'linha', campos: [
        { name: 'series', label: 'Séries', type: 'number', step: 1 },
        { name: 'reps', label: 'Repetições', placeholder: '8–10' },
        { name: 'descanso', label: 'Descanso (s)', type: 'number', step: 5 },
      ] },
      { name: 'nota', label: 'Dica de execução', placeholder: 'Opcional' },
    ],
    aoExcluir: e ? () => { t.exercicios.splice(i, 1); salvar(); render(); } : null,
    aoSalvar: (d) => {
      if (!d.nome.trim()) { toast('Escreva o nome do exercício'); return false; }
      const dados = { nome: d.nome.trim(), series: Math.max(1, Math.round(num(d.series) || 3)), reps: d.reps.trim() || '10', descanso: Math.round(num(d.descanso) ?? 60), nota: d.nota.trim() };
      if (e) Object.assign(e, dados); else t.exercicios.push({ id: uid(), ...dados });
      salvar(); render(); return true;
    },
  });
}

/* ----- Atividades ----- */
function editarAtividade(id) {
  const a = id ? D.atividades.find((x) => x.id === id) : null;
  abrirModal({
    titulo: a ? 'Editar atividade' : 'Nova atividade',
    valores: a || { data: hojeISO(), tipo: 'Caminhada' },
    campos: [
      { name: 'tipo', label: 'Atividade', type: 'select', options: TIPOS_ATIV.map(([t, i]) => [t, `${i} ${t}`]) },
      { name: 'data', label: 'Data', type: 'date' },
      { type: 'linha', campos: [
        { name: 'min', label: 'Minutos', type: 'number', step: 1 },
        { name: 'km', label: 'Distância (km)', type: 'number' },
        { name: 'kcal', label: 'Calorias gastas', type: 'number', step: 1 },
      ] },
      { name: 'nota', label: 'Observação', placeholder: 'Opcional' },
    ],
    aoExcluir: a ? () => { D.atividades = D.atividades.filter((x) => x.id !== a.id); salvar(); render(); } : null,
    aoSalvar: (d) => {
      const dados = { tipo: d.tipo, data: d.data || hojeISO(), min: num(d.min) || 0, km: num(d.km), kcal: num(d.kcal), nota: d.nota.trim() };
      if (a) Object.assign(a, dados); else D.atividades.push({ id: uid(), ...dados });
      D.atividades.sort((x, y) => x.data.localeCompare(y.data));
      salvar(); render(); toast('Atividade registrada 🔥'); return true;
    },
  });
}
function vAtividades() {
  const lista = [...D.atividades].reverse();
  const mesAtual = hojeISO().slice(0, 7);
  const doMes = D.atividades.filter((a) => a.data.startsWith(mesAtual));
  return `
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div class="espaco"><h1>Atividades</h1><p>Cardio, aulas e tudo além da musculação</p></div>
      <button class="btn primario" data-acao="novaAtividade">+ Nova</button></div>
    <div class="grade-2" style="margin-bottom:14px">
      <section class="card"><p class="muted pequeno">Neste mês</p><p class="grande num">${doMes.length}</p><p class="muted pequeno">atividades</p></section>
      <section class="card"><p class="muted pequeno">Tempo ativo</p><p class="grande num">${fmtDuracao(doMes.reduce((s, a) => s + (a.min || 0), 0))}</p><p class="muted pequeno">no mês</p></section>
    </div>
    <section class="card">
      ${lista.length ? `<ul class="lista">${lista.map((a) => `
        <li><div class="icone-redondo">${iconeAtiv(a.tipo)}</div>
          <div class="lista-texto"><strong>${esc(a.tipo)}</strong>
            <span class="muted pequeno">${maiuscula(fmtData(a.data, { weekday: 'short', day: '2-digit', month: 'short' }))} · ${a.min || 0} min${a.km ? ` · ${fmtNum(a.km)} km` : ''}${a.kcal ? ` · ${fmtNum(a.kcal, 0)} kcal` : ''}</span>
            ${a.nota ? `<span class="pequeno">${esc(a.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="editarAtividade" data-id="${a.id}" aria-label="Editar">✏️</button></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhuma atividade ainda. Que tal uma caminhada? 🚶‍♀️</p>'}
    </section>`;
}

/* ----- Alimentação ----- */
function vComida() {
  const iso = estado.dataComida;
  const dia = D.comida[iso] || { agua: 0, itens: [] };
  const t = totaisComida(iso);
  const m = D.config.metas;
  const ehHoje = iso === hojeISO();
  return `
    <div class="cabecalho"><div><h1>Alimentação</h1><p>Calorias, macros e água</p></div></div>
    <div class="data-nav">
      <button class="icon-btn" data-acao="diaComida" data-d="-1" aria-label="Dia anterior">‹</button>
      <strong>${ehHoje ? 'Hoje' : maiuscula(fmtData(iso, { weekday: 'long', day: 'numeric', month: 'short' }))}</strong>
      <button class="icon-btn" data-acao="diaComida" data-d="1" aria-label="Próximo dia" ${ehHoje ? 'disabled' : ''}>›</button>
    </div>
    <section class="card">
      <div class="linha" style="margin-bottom:12px">
        <div class="espaco"><p class="muted pequeno">Calorias</p><p class="grande num">${fmtNum(t.kcal, 0)}<span class="muted pequeno"> / ${fmtNum(m.kcal, 0)} kcal</span></p></div>
        <span class="chip ${t.kcal > m.kcal ? 'destaque' : 'ok'}">${t.kcal > m.kcal ? `+${fmtNum(t.kcal - m.kcal, 0)}` : `faltam ${fmtNum(m.kcal - t.kcal, 0)}`}</span>
      </div>
      <div class="barra ${t.kcal > m.kcal ? 'acima' : ''}" style="margin-bottom:14px"><i style="width:${pct(t.kcal, m.kcal)}%"></i></div>
      <div class="pilha">
        ${barraMeta('Proteína', t.prot, m.prot, 'g')}
        ${barraMeta('Carboidrato', t.carb, m.carb, 'g')}
        ${barraMeta('Gordura', t.gord, m.gord, 'g')}
      </div>
    </section>
    <section class="card">
      <div class="linha"><h2 class="espaco">💧 Água</h2>
        <button class="btn mini" data-acao="agua" data-d="-1" aria-label="Tirar um copo">−</button>
        <button class="btn mini primario" data-acao="agua" data-d="1">+ copo</button></div>
      <div class="copos" aria-label="${dia.agua} de ${m.agua} copos">${Array.from({ length: Math.max(m.agua, dia.agua) }, (_, i) => `<span class="copo ${i < dia.agua ? 'cheio' : ''}">💧</span>`).join('')}</div>
      <p class="muted pequeno">${dia.agua} de ${m.agua} copos (250 ml cada)</p>
    </section>
    ${REFEICOES.map((r) => {
      const itens = dia.itens.filter((i) => i.refeicao === r);
      const kcal = itens.reduce((s, i) => s + (+i.kcal || 0), 0);
      return `<section class="card">
        <div class="card-titulo"><h2>${esc(r)}</h2>${kcal ? `<span class="chip">${fmtNum(kcal, 0)} kcal</span>` : ''}
          <button class="btn mini suave" data-acao="novoAlimento" data-r="${esc(r)}">+ Adicionar</button></div>
        ${itens.length ? `<ul class="lista">${itens.map((i) => `
          <li><div class="lista-texto"><strong>${esc(i.nome)}</strong>
            <span class="muted pequeno">${i.porcao ? `${esc(i.porcao)} · ` : ''}${fmtNum(i.kcal, 0)} kcal · P ${fmtNum(i.prot)} · C ${fmtNum(i.carb)} · G ${fmtNum(i.gord)}</span></div>
            <button class="icon-btn" data-acao="editarAlimento" data-id="${i.id}" aria-label="Editar">✏️</button></li>`).join('')}</ul>` : ''}
      </section>`;
    }).join('')}
    ${!dia.itens.length && D.comida[somaDias(iso, -1)]?.itens?.length ? `<button class="btn largo" data-acao="copiarOntem">Copiar refeições do dia anterior</button>` : ''}`;
}
function editarAlimento(id, refeicao) {
  const dia = diaComida(estado.dataComida);
  const item = id ? dia.itens.find((x) => x.id === id) : null;
  const salvos = Object.values(D.alimentos).sort((a, b) => a.nome.localeCompare(b.nome));
  abrirModal({
    titulo: item ? 'Editar alimento' : `Adicionar · ${refeicao}`,
    extraHTML: `<datalist id="lista-alim">${salvos.map((a) => `<option value="${esc(a.nome)}">`).join('')}</datalist>
      ${salvos.length && !item ? '<p class="muted pequeno" style="margin-bottom:10px">Comece a digitar: alimentos que você já registrou preenchem os valores sozinhos.</p>' : ''}`,
    valores: item || { refeicao },
    campos: [
      { name: 'nome', label: 'Alimento', required: true, list: 'lista-alim', placeholder: 'Ex.: Frango grelhado' },
      { type: 'linha', campos: [
        { name: 'porcao', label: 'Porção', placeholder: '150 g' },
        { name: 'refeicao', label: 'Refeição', type: 'select', options: REFEICOES },
      ] },
      { type: 'linha', campos: [
        { name: 'kcal', label: 'Calorias', type: 'number', step: 1 },
        { name: 'prot', label: 'Proteína (g)', type: 'number' },
        { name: 'carb', label: 'Carbo (g)', type: 'number' },
        { name: 'gord', label: 'Gordura (g)', type: 'number' },
      ] },
    ],
    aoAbrir: (form) => {
      form.nome.addEventListener('input', () => {
        const a = D.alimentos[form.nome.value.trim().toLowerCase()];
        if (!a) return;
        ['porcao', 'kcal', 'prot', 'carb', 'gord'].forEach((k) => { form[k].value = a[k] ?? ''; });
      });
    },
    aoExcluir: item ? () => { dia.itens = dia.itens.filter((x) => x.id !== item.id); salvar(); render(); } : null,
    aoSalvar: (d) => {
      if (!d.nome.trim()) { toast('Escreva o nome do alimento'); return false; }
      const dados = { nome: d.nome.trim(), porcao: d.porcao.trim(), refeicao: d.refeicao, kcal: num(d.kcal) || 0, prot: num(d.prot) || 0, carb: num(d.carb) || 0, gord: num(d.gord) || 0 };
      if (item) Object.assign(item, dados); else dia.itens.push({ id: uid(), ...dados });
      const { refeicao: _r, ...base } = dados;
      D.alimentos[dados.nome.toLowerCase()] = base;
      salvar(); render(); return true;
    },
  });
}

/* ----- Sono ----- */
function editarSono(id) {
  const s = id ? D.sono.find((x) => x.id === id) : null;
  const ult = D.sono[D.sono.length - 1];
  abrirModal({
    titulo: s ? 'Editar noite' : 'Como você dormiu?',
    valores: s || { data: hojeISO(), deitou: ult?.deitou || '23:00', acordou: ult?.acordou || '07:00', qualidade: 4 },
    campos: [
      { name: 'data', label: 'Dia em que acordou', type: 'date' },
      { type: 'linha', campos: [
        { name: 'deitou', label: 'Dormiu às', type: 'time' },
        { name: 'acordou', label: 'Acordou às', type: 'time' },
      ] },
      { name: 'qualidade', label: 'Qualidade', type: 'notas', options: SONO_NOTAS },
      { name: 'nota', label: 'Observação', placeholder: 'Acordou à noite, sonhos, cansaço…' },
    ],
    aoExcluir: s ? () => { D.sono = D.sono.filter((x) => x.id !== s.id); salvar(); render(); } : null,
    aoSalvar: (d) => {
      if (!d.deitou || !d.acordou) { toast('Preencha os horários'); return false; }
      const dados = { data: d.data || hojeISO(), deitou: d.deitou, acordou: d.acordou, horas: horasSono(d.deitou, d.acordou), qualidade: Number(d.qualidade) || 3, nota: (d.nota || '').trim() };
      const existente = s || D.sono.find((x) => x.data === dados.data);
      if (existente) Object.assign(existente, dados); else D.sono.push({ id: uid(), ...dados });
      D.sono.sort((a, b) => a.data.localeCompare(b.data));
      salvar(); render(); toast(`${fmtHoras(dados.horas)} de sono registradas 🌙`); return true;
    },
  });
}
function vSono() {
  const hoje = hojeISO();
  const meta = D.config.metas.sono || 8;
  const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje, i - 13));
  const ult7 = dias.slice(7).map(sonoDaNoite).filter(Boolean);
  const media = ult7.length ? ult7.reduce((s, x) => s + x.horas, 0) / ult7.length : 0;
  const mediaQ = ult7.length ? ult7.reduce((s, x) => s + (x.qualidade || 0), 0) / ult7.length : 0;
  const maxH = Math.max(meta + 1, ...dias.map((d) => sonoDaNoite(d)?.horas || 0));
  const lista = [...D.sono].reverse().slice(0, 30);
  return `
    <div class="cabecalho"><div class="espaco"><h1>Sono</h1><p>Recuperação também é treino</p></div>
      <button class="btn primario" data-acao="novoSono">+ Registrar</button></div>
    <div class="grade-2" style="margin-bottom:14px">
      <section class="card"><p class="muted pequeno">Média 7 dias</p><p class="grande num">${media ? fmtHoras(media) : '–'}</p><p class="muted pequeno">meta ${meta}h</p></section>
      <section class="card"><p class="muted pequeno">Qualidade média</p><p class="grande">${mediaQ ? SONO_NOTAS[Math.round(mediaQ) - 1].e : '–'}</p><p class="muted pequeno">${mediaQ ? `${fmtNum(mediaQ)} de 5` : 'sem registros'}</p></section>
    </div>
    <section class="card">
      <h2>Últimas 2 semanas</h2>
      <div class="barras" role="img" aria-label="Horas de sono por noite">${dias.map((d) => {
        const s = sonoDaNoite(d);
        const h = s?.horas || 0;
        return `<div title="${fmtData(d)}: ${h ? fmtHoras(h) : 'sem registro'}"><i class="${h && h < meta - 1 ? 'baixo' : ''}" style="height:${(h / maxH) * 100}%"></i><small>${lerISO(d).getDate()}</small></div>`;
      }).join('')}</div>
    </section>
    <section class="card">
      ${lista.length ? `<ul class="lista">${lista.map((s) => `
        <li><span style="font-size:1.4rem">${SONO_NOTAS.find((n) => n.v === Number(s.qualidade))?.e || '😴'}</span>
          <div class="lista-texto"><strong class="num">${fmtHoras(s.horas)}</strong>
            <span class="muted pequeno">${maiuscula(fmtData(s.data, { weekday: 'short', day: '2-digit', month: 'short' }))} · ${esc(s.deitou)} → ${esc(s.acordou)}</span>
            ${s.nota ? `<span class="pequeno">${esc(s.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="editarSono" data-id="${s.id}" aria-label="Editar">✏️</button></li>`).join('')}</ul>`
    : '<p class="vazio">Registre sua primeira noite de sono. 🌙</p>'}
    </section>`;
}

/* ----- Mais, histórico, orientações e ajustes ----- */
function vMais() {
  const itens = [
    ['#atividades', '🔥', 'Atividades', 'Cardio, aulas e caminhadas'],
    ['#historico', '📋', 'Histórico de treinos', 'Todos os treinos feitos, série por série'],
    ['#orientacoes', '📌', 'Orientações', 'Aquecimento, descanso, progressão'],
    ['#ajustes', '⚙️', 'Ajustes e backup', 'Metas, tema e cópia de segurança'],
    ['../index.html', '🌸', 'Meu Ano 2027', 'Voltar para o site de organização'],
  ];
  return `
    <div class="cabecalho"><div><h1>Mais</h1></div></div>
    <section class="card"><ul class="lista">${itens.map(([h, i, t, d]) => `
      <li><a class="lista-link linha espaco" href="${h}"><div class="icone-redondo">${i}</div><div class="lista-texto"><strong>${t}</strong><span class="muted pequeno">${d}</span></div><span class="muted">›</span></a></li>`).join('')}
    </ul></section>`;
}
function vHistorico() {
  const lista = [...D.sessoes].reverse();
  return `
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div><h1>Histórico</h1><p>${D.sessoes.length} treinos registrados</p></div></div>
    ${lista.length ? lista.map((s) => `
      <details class="card">
        <summary><span>${esc(s.treinoNome)}</span> <span class="muted pequeno">· ${maiuscula(fmtData(s.data, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }))} · ${fmtDuracao(s.duracaoMin || 0)} · ${fmtNum(volumeSessao(s), 0)} kg</span></summary>
        <ul class="lista" style="margin-top:10px">${s.exercicios.filter((e) => e.series.some((x) => x.feito)).map((e) => `
          <li><div class="lista-texto"><strong>${esc(e.nome)}</strong><span class="muted pequeno">${esc(resumoSeries(e))}</span></div></li>`).join('')}</ul>
        ${s.nota ? `<p class="ex-dica" style="margin-top:8px">${esc(s.nota)}</p>` : ''}
        <button class="btn mini perigo" style="margin-top:8px" data-acao="excluirSessao" data-id="${s.id}">Excluir este treino</button>
      </details>`).join('') : '<p class="vazio">Nenhum treino ainda.</p>'}`;
}
function vOrientacoes() {
  return `
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div><h1>Orientações</h1><p>Das suas fichas de treino</p></div></div>
    <section class="card"><ul class="orientacoes">
      <li><b>Aquecimento:</b> 5–8 min de atividade leve e 1–2 séries leves do primeiro exercício (não contam como séries de trabalho).</li>
      <li><b>Esforço:</b> na maioria das séries, termine sentindo que faria mais 1–3 repetições com boa técnica.</li>
      <li><b>Descanso:</b> 2–3 min nos exercícios pesados (hip thrust, agachamento, romeno, leg press); 60–90 s nos isolados. O timer já usa esses tempos.</li>
      <li><b>Progressão:</b> quando atingir o topo da faixa de repetições em todas as séries, aumente um pouco a carga e volte ao início da faixa. O app avisa com ⬆️.</li>
      <li><b>Cardio:</b> 15–20 min de esteira inclinada depois dos treinos de superiores e uma caminhada leve no sábado, se quiser.</li>
      <li><b>Proteína:</b> a faixa geralmente recomendada para ganho muscular é 1,6–2,2 g por kg por dia.</li>
      <li><b>Recuperação:</b> durma 7–9 h e mantenha boa hidratação. Domingo é descanso.</li>
    </ul>
    <p class="muted pequeno" style="margin-top:10px">Interrompa qualquer movimento que cause dor aguda ou persistente e procure um profissional de educação física ou de saúde quando necessário.</p></section>`;
}
function vAjustes() {
  const c = D.config;
  const m = c.metas;
  const temMeuAno = !!localStorage.getItem(CHAVE_MEUANO);
  return `
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div><h1>Ajustes</h1></div></div>
    <form class="card" data-form="metas">
      <h2 style="margin-bottom:12px">Metas diárias</h2>
      <div class="campos-linha">
        ${campoHTML({ name: 'kcal', label: 'Calorias (kcal)', type: 'number', step: 10 }, m)}
        ${campoHTML({ name: 'prot', label: 'Proteína (g)', type: 'number', step: 1 }, m)}
        ${campoHTML({ name: 'carb', label: 'Carboidrato (g)', type: 'number', step: 1 }, m)}
        ${campoHTML({ name: 'gord', label: 'Gordura (g)', type: 'number', step: 1 }, m)}
        ${campoHTML({ name: 'agua', label: 'Água (copos)', type: 'number', step: 1 }, m)}
        ${campoHTML({ name: 'sono', label: 'Sono (horas)', type: 'number', step: 0.5 }, m)}
      </div>
      <p class="muted pequeno" style="margin-bottom:10px">As metas de calorias e macros vêm com valores de exemplo. Ajuste aos números que fizerem sentido para você, de preferência com orientação de nutricionista.</p>
      <button class="btn primario largo">Salvar metas</button>
    </form>
    <form class="card" data-form="tema">
      <h2 style="margin-bottom:12px">Aparência</h2>
      ${campoHTML({ name: 'paleta', label: 'Cor', type: 'select', options: [['meuano', `Igual ao Meu Ano 2027${temMeuAno ? '' : ' (lilás)'}`], ['lilas', '💜 Lilás'], ['rosa', '🩷 Rosa bebê']] }, c)}
      ${campoHTML({ name: 'modo', label: 'Modo', type: 'select', options: [['meuano', 'Igual ao Meu Ano 2027'], ['auto', '🌓 Automático'], ['claro', '☀️ Claro'], ['escuro', '🌙 Escuro']] }, c)}
      <button class="btn primario largo">Salvar aparência</button>
    </form>
    <section class="card">
      <h2 style="margin-bottom:6px">Backup</h2>
      <p class="muted pequeno" style="margin-bottom:12px">Seus dados ficam só neste navegador. Exporte um backup de vez em quando para não perder nada.</p>
      <div class="linha-wrap">
        <button class="btn suave" data-acao="exportar">⬇️ Exportar backup</button>
        <label class="btn">⬆️ Importar arquivo<input type="file" accept="application/json,.json" data-acao-arquivo="importar" hidden></label>
        <button class="btn" data-acao="importarTexto">📋 Colar backup</button>
      </div>
    </section>
    <section class="card">
      <h2 style="margin-bottom:6px">Ficha de treinos</h2>
      <p class="muted pequeno" style="margin-bottom:12px">Volta para a ficha original de 5 treinos. Seu histórico não é apagado.</p>
      <button class="btn perigo" data-acao="restaurarFicha">Restaurar ficha original</button>
    </section>`;
}

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f).entries());
  if (f.dataset.form === 'metas') {
    Object.keys(D.config.metas).forEach((k) => { const v = num(d[k]); if (v != null) D.config.metas[k] = v; });
    toast('Metas salvas ✨');
  } else if (f.dataset.form === 'tema') {
    D.config.paleta = d.paleta; D.config.modo = d.modo; aplicarTema(); toast('Aparência salva 🎨');
  }
  salvar();
});

/* ----- Backup ----- */
function exportar() {
  const texto = JSON.stringify(D, null, 1);
  const nome = `meutreino-backup-${hojeISO()}.json`;
  try {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Backup exportado 💾');
  } catch {
    mostrarTextoBackup(texto);
  }
}
function mostrarTextoBackup(texto) {
  abrirModal({ titulo: 'Copie seu backup', campos: [{ name: 'txt', label: 'Guarde este texto em um lugar seguro', type: 'textarea', value: texto }], salvarTexto: 'Fechar', aoSalvar: () => true });
}
function importarTexto(texto) {
  try {
    const d = JSON.parse(texto);
    if (!d || !Array.isArray(d.ficha) || !Array.isArray(d.sessoes)) throw new Error('formato');
    if (!confirm('Importar este backup? Os dados atuais deste app serão substituídos.')) return;
    localStorage.setItem(CHAVE, JSON.stringify(d));
    carregar(); aplicarTema(); render(); toast('Backup importado ✅');
  } catch { toast('Esse arquivo não parece um backup do Meu Treino'); }
}

/* ---------- Ações ---------- */
const ACOES = {
  iniciar: (b) => iniciarTreino(b.dataset.id),
  checkSerie: (b) => {
    const e = D.sessaoAtiva.exercicios[b.dataset.ei];
    const s = e.series[b.dataset.si];
    if (!s.feito) {
      const anterior = e.series[Number(b.dataset.si) - 1];
      if (!s.kg) s.kg = s.kgAnt || anterior?.kg || '';
      if (!s.reps) s.reps = s.repsAnt || String(faixa(e.reps).max || '');
      s.feito = true;
      const ultima = D.sessaoAtiva.exercicios.every((x) => x.series.every((y) => y.feito));
      if (!ultima) iniciarTimer(Number(e.descanso) || 60);
    } else s.feito = false;
    salvar();
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  },
  addSerie: (b) => {
    const e = D.sessaoAtiva.exercicios[b.dataset.ei];
    const ult = e.series[e.series.length - 1];
    e.series.push({ kg: '', reps: '', feito: false, kgAnt: ult?.kg || ult?.kgAnt || '', repsAnt: ult?.reps || ult?.repsAnt || '' });
    salvar(); const y = window.scrollY; render(); window.scrollTo(0, y);
  },
  remSerie: (b) => {
    const e = D.sessaoAtiva.exercicios[b.dataset.ei];
    if (e.series.length > 1) e.series.pop();
    salvar(); const y = window.scrollY; render(); window.scrollTo(0, y);
  },
  timerMais: () => { if (timer) { timer.fim += 15000; tickTimer(); } },
  timerPular: () => { timer = null; renderTimer(); },
  finalizar: finalizarTreino,
  descartar: () => {
    if (!confirm('Descartar este treino? O que foi anotado nele será perdido.')) return;
    D.sessaoAtiva = null; timer = null; salvar(); location.hash = '#treinos';
  },
  novoTreino: () => editarTreino(null),
  editarTreino: (b) => editarTreino(b.dataset.id),
  novoEx: (b) => editarExercicio(b.dataset.id, null),
  editarEx: (b) => editarExercicio(b.dataset.id, Number(b.dataset.i)),
  moverEx: (b) => {
    const t = treinoPorId(b.dataset.id); const i = Number(b.dataset.i); const j = i + Number(b.dataset.d);
    if (j < 0 || j >= t.exercicios.length) return;
    [t.exercicios[i], t.exercicios[j]] = [t.exercicios[j], t.exercicios[i]];
    salvar(); render();
  },
  novaAtividade: () => editarAtividade(null),
  editarAtividade: (b) => editarAtividade(b.dataset.id),
  agua: (b) => {
    const iso = rota().nome === 'comida' ? estado.dataComida : hojeISO();
    const dia = diaComida(iso);
    dia.agua = Math.max(0, (dia.agua || 0) + Number(b.dataset.d));
    salvar(); render();
  },
  diaComida: (b) => {
    const novo = somaDias(estado.dataComida, Number(b.dataset.d));
    if (novo > hojeISO()) return;
    estado.dataComida = novo; render();
  },
  novoAlimento: (b) => editarAlimento(null, b.dataset.r),
  editarAlimento: (b) => editarAlimento(b.dataset.id),
  copiarOntem: () => {
    const ontem = D.comida[somaDias(estado.dataComida, -1)];
    const dia = diaComida(estado.dataComida);
    dia.itens = ontem.itens.map((i) => ({ ...i, id: uid() }));
    salvar(); render(); toast('Refeições copiadas 🍽️');
  },
  novoSono: () => editarSono(null),
  editarSono: (b) => editarSono(b.dataset.id),
  excluirSessao: (b) => {
    if (!confirm('Excluir este treino do histórico?')) return;
    D.sessoes = D.sessoes.filter((s) => s.id !== b.dataset.id); salvar(); render();
  },
  exportar,
  importarTexto: () => abrirModal({
    titulo: 'Colar backup', salvarTexto: 'Importar',
    campos: [{ name: 'txt', label: 'Cole aqui o texto do backup', type: 'textarea' }],
    aoSalvar: (d) => { importarTexto(d.txt); return true; },
  }),
  restaurarFicha: () => {
    if (!confirm('Restaurar a ficha original? Suas alterações nos treinos serão perdidas (o histórico fica).')) return;
    D.ficha = fichaPadrao(); salvar(); toast('Ficha restaurada'); location.hash = '#treinos';
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-acao]');
  if (!b || b.disabled) return;
  const fn = ACOES[b.dataset.acao];
  if (fn) { e.preventDefault(); fn(b); }
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.acaoArquivo === 'importar') {
    const arq = e.target.files[0];
    if (!arq) return;
    arq.text().then(importarTexto);
    e.target.value = '';
  }
});
window.addEventListener('storage', (e) => { if (e.key === CHAVE_MEUANO) aplicarTema(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarTema);

/* ---------- Início ---------- */
carregar();
aplicarTema();
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
