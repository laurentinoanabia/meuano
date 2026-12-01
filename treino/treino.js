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
      id: uid(), nome: 'Inferiores 1', foco: 'Quadríceps e glúteo', dia: 1, tipo: 'inf', icone: '🦵',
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
      id: uid(), nome: 'Superiores 1', foco: 'Costas, ombros, bíceps e abdômen', dia: 2, tipo: 'sup', icone: '💪',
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
      id: uid(), nome: 'Inferiores 2', foco: 'Posteriores e glúteo', dia: 3, tipo: 'inf', icone: '🍑',
      exercicios: [
        ex('Levantamento terra romeno', 3, '8–10', PESADO),
        ex('Mesa flexora', 3, '10–12', MEDIO),
        ex('Extensão de quadril no banco 45°', 3, '12–15', ISOLADO, 'Costas levemente arredondadas para focar no glúteo.'),
        ex('Coice no cabo', 2, '12–15', ISOLADO),
        ex('Panturrilha em pé', 3, '12–15', ISOLADO),
      ],
    },
    {
      id: uid(), nome: 'Superiores 2', foco: 'Peito, ombros, tríceps e abdômen', dia: 4, tipo: 'sup', icone: '✨',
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
      id: uid(), nome: 'Inferiores 3', foco: 'Glúteos isolados', dia: 5, tipo: 'inf', icone: '🍑',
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
function carregar(obj) {
  try {
    const bruto = obj ? null : localStorage.getItem(CHAVE);
    if (obj || bruto) {
      const base = dadosVazios();
      const lido = obj || JSON.parse(bruto);
      D = { ...base, ...lido, config: { ...base.config, ...(lido.config || {}), metas: { ...base.config.metas, ...((lido.config || {}).metas || {}) } } };
      return;
    }
  } catch { /* dados corrompidos ou sem acesso */ }
  D = dadosVazios();
}
function salvar() {
  D.atualizado = Date.now();
  try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { if (!nuvem.ativa) toast('Não consegui salvar neste navegador 😕'); }
  agendarNuvem();
}

/* ---------- Nuvem: quando aberto como artefato do Claude, guarda os dados na sua conta ---------- */
const NO_ARTEFATO = !!(window.claude && window.claude.use);
const nuvem = { ativa: false, db: null, uid: null, enviado: {}, timer: null, fila: Promise.resolve() };
/** Divide os dados em documentos: um base e um por mês (cada documento tem limite de tamanho). */
function partesNuvem() {
  const partes = {
    base: { atualizado: D.atualizado || 0, versao: D.versao, config: D.config, ficha: D.ficha, sessaoAtiva: D.sessaoAtiva, alimentos: D.alimentos, corpo: D.corpo },
  };
  const mes = (k) => {
    const id = `m-${k}`;
    if (!partes[id]) partes[id] = { sessoes: [], atividades: [], comida: {}, sono: [] };
    return partes[id];
  };
  D.sessoes.forEach((s) => mes(s.data.slice(0, 7)).sessoes.push(s));
  D.atividades.forEach((a) => mes(a.data.slice(0, 7)).atividades.push(a));
  D.sono.forEach((s) => mes(s.data.slice(0, 7)).sono.push(s));
  Object.entries(D.comida).forEach(([d, v]) => { mes(d.slice(0, 7)).comida[d] = v; });
  return partes;
}
function agendarNuvem() {
  if (!nuvem.ativa) return;
  clearTimeout(nuvem.timer);
  nuvem.timer = setTimeout(enviarNuvem, 1500);
}
function enviarNuvem() {
  const partes = partesNuvem();
  const col = nuvem.db.collection(`data/users/${nuvem.uid}`);
  nuvem.fila = nuvem.fila.then(async () => {
    for (const [id, corpo] of Object.entries(partes)) {
      const json = JSON.stringify(corpo);
      if (nuvem.enviado[id] === json) continue;
      try { await col.doc(id).set(JSON.parse(json)); nuvem.enviado[id] = json; } catch (e) {
        if (e && e.code === 'quota_exceeded') toast('Espaço da nuvem cheio. Exporte um backup em Ajustes.');
      }
    }
    // meses que ficaram vazios (tudo apagado) viram documentos vazios
    for (const id of Object.keys(nuvem.enviado)) {
      if (!partes[id] && id !== 'base' && nuvem.enviado[id] !== '{}') {
        try { await col.doc(id).set({ sessoes: [], atividades: [], comida: {}, sono: [] }); nuvem.enviado[id] = '{}'; } catch { /* tenta na próxima */ }
      }
    }
  });
}
async function iniciarNuvem() {
  if (!NO_ARTEFATO) return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const uid = db && user ? await user.id() : null;
    if (!uid) return;
    const snap = await db.collection(`data/users/${uid}`).get();
    Object.assign(nuvem, { db, uid });
    const docs = Object.fromEntries(snap.docs.filter((d) => d.exists).map((d) => [d.id, d.data()]));
    docs && Object.entries(docs).forEach(([id, v]) => { nuvem.enviado[id] = JSON.stringify(v); });
    const base = docs.base;
    nuvem.ativa = true;
    if (base && (base.atualizado || 0) > (D.atualizado || 0)) {
      const junto = { ...base, sessoes: [], atividades: [], comida: {}, sono: [] };
      Object.entries(docs).forEach(([id, v]) => {
        if (!id.startsWith('m-')) return;
        junto.sessoes.push(...(v.sessoes || []));
        junto.atividades.push(...(v.atividades || []));
        junto.sono.push(...(v.sono || []));
        Object.assign(junto.comida, v.comida || {});
      });
      junto.sessoes.sort((a, b) => (a.inicio || 0) - (b.inicio || 0));
      junto.atividades.sort((a, b) => a.data.localeCompare(b.data));
      junto.sono.sort((a, b) => a.data.localeCompare(b.data));
      carregar(junto);
      D.atualizado = base.atualizado;
      try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { /* */ }
      aplicarTema();
      const ativo = document.activeElement;
      if (!(ativo && ativo.matches('input, textarea, select'))) render();
    } else if ((D.atualizado || 0) > ((base && base.atualizado) || 0)) {
      enviarNuvem();
    } else if (rota().nome === 'ajustes') render();
  } catch { nuvem.ativa = false; }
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
    if (e.target.closest('[data-excluir]')) { fecharModal(); opts.aoExcluir(); }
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

/** Confirmação dentro da página (o navegador do Claude não mostra confirm()). */
function confirmar(msg, sim = 'Sim') {
  return new Promise((resolve) => {
    let respondeu = false;
    abrirModal({
      titulo: 'Tem certeza?',
      extraHTML: `<p style="margin-bottom:14px">${esc(msg)}</p>`,
      salvarTexto: sim,
      aoSalvar: () => { respondeu = true; resolve(true); return true; },
    });
    const fundo = $('.modal-fundo');
    new MutationObserver((_, obs) => {
      if (!fundo.isConnected) { obs.disconnect(); if (!respondeu) resolve(false); }
    }).observe(document.body, { childList: true });
  });
}

