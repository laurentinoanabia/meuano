'use strict';
/* =========================================================
   Meu Treino — telas, ações e início
   (dados, utilidades e modal ficam em treino.js)
   ========================================================= */

/* ---------- Ajudas de treino ---------- */
function tipoTreino(t) {
  if (!t) return 'livre';
  if (t.tipo) return t.tipo;
  return /inferior|gl[uú]t|quadr|poster|perna/i.test(`${t.nome} ${t.foco}`) ? 'inf' : 'sup';
}
function musculos(t) { return String(t.foco || '').split(/,|\se\s|\+/).map((m) => m.trim()).filter(Boolean); }
function minutosEstimados(t) {
  const seg = t.exercicios.reduce((s, e) => s + e.series * (40 + (Number(e.descanso) || 60)), 0);
  return Math.max(10, Math.round(seg / 60 / 5) * 5);
}
function ultimaSessaoDoTreino(id) {
  for (let i = D.sessoes.length - 1; i >= 0; i--) if (D.sessoes[i].treinoId === id) return D.sessoes[i];
  return null;
}
function haQuantoTempo(iso) {
  const dias = Math.round((lerISO(hojeISO()) - lerISO(iso)) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  const sem = Math.round(dias / 7);
  return sem === 1 ? 'há 1 semana' : `há ${sem} semanas`;
}
function iconeAtiv(tipo) { return (TIPOS_ATIV.find(([t]) => t === tipo) || TIPOS_ATIV[TIPOS_ATIV.length - 1])[1]; }
function resumoSeries(e) {
  const feitas = e.series.filter((s) => s.feito);
  const kgs = [...new Set(feitas.map((s) => num(s.kg)).filter((k) => k))];
  const reps = feitas.map((s) => s.reps || '–').join(', ');
  return `${kgs.length ? `${kgs.map((k) => fmtNum(k)).join('/')} kg × ` : ''}${reps}`;
}
function cargaMax(e) { return Math.max(0, ...e.series.filter((s) => s.feito).map((s) => num(s.kg) || 0)); }
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function nomeMes(k) { const [a, m] = k.split('-').map(Number); return `${maiuscula(MESES[m - 1])} ${a}`; }
function somaMes(k, n) { const [a, m] = k.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }

/* ---------- Ícones ---------- */
const ICONES = {
  hoje: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  treinos: '<path d="M6.5 6v12M17.5 6v12M3 9v6M21 9v6M6.5 12h11"/>',
  diario: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h12M9 7h6"/>',
  evolucao: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
  mais: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
};

/* ---------- Navegação ---------- */
const ABAS = [['hoje', 'Hoje'], ['treinos', 'Treinar'], ['diario', 'Diário'], ['evolucao', 'Evolução'], ['mais', 'Mais']];
const ROTA_ABA = { sessao: 'treinos', ficha: 'treinos', historico: 'mais', ajustes: 'mais', orientacoes: 'mais', comida: 'diario', sono: 'diario', atividades: 'diario' };
const estado = { dataComida: hojeISO(), mesEvo: hojeISO().slice(0, 7), exEvo: null, exAberto: null };
const GRAFICOS = {};

function rota() {
  const [nome, param] = (location.hash.replace('#', '') || 'hoje').split('/');
  return { nome, param: param ? decodeURIComponent(param) : null };
}
function render() {
  const r = rota();
  const views = {
    hoje: vHoje, treinos: vTreinos, ficha: vFicha, sessao: vSessao, diario: vDiario,
    comida: () => vDiario('comida'), sono: () => vDiario('sono'), atividades: () => vDiario('atividades'),
    evolucao: vEvolucao, mais: vMais, historico: vHistorico, ajustes: vAjustes, orientacoes: vOrientacoes,
  };
  const fn = views[r.nome] || vHoje;
  Object.keys(GRAFICOS).forEach((k) => delete GRAFICOS[k]);
  $('#main').innerHTML = fn(r.param);
  const aba = ROTA_ABA[r.nome] || r.nome;
  $('#nav').innerHTML = ABAS.map(([id, rot]) => `<a href="#${id}" class="${aba === id ? 'ativo' : ''}" ${aba === id ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[id]}</svg>${rot}</a>`).join('');
  const st = $('#status');
  if (st) st.textContent = nuvem.ativa ? '☁️ Salvo na conta' : '';
  desenharGraficos();
  renderTimer();
  manterTelaLigada(r.nome === 'sessao' && !!D.sessaoAtiva);
}
function renderMantendoRolagem() { const y = window.scrollY; render(); window.scrollTo(0, y); }
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- Peças visuais ---------- */
function anel(r, valor, meta, cor) {
  const c = 2 * Math.PI * r;
  const p = meta > 0 ? Math.min(1, valor / meta) : 0;
  return `<circle r="${r}" cx="80" cy="80" stroke="var(--surface-3)"/>
    <circle r="${r}" cx="80" cy="80" stroke="${cor}" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" ${p === 0 ? 'stroke-opacity="0"' : ''}/>`;
}
function barraMeta(rotulo, valor, meta, unid) {
  return `<div><div class="meta-linha"><span>${rotulo}</span><b>${fmtNum(valor, 0)}${meta ? ` / ${fmtNum(meta, 0)}` : ''} ${unid}</b></div>
    <div class="barra ${meta && valor > meta ? 'acima' : ''}"><i style="width:${meta ? pct(valor, meta) : 0}%"></i></div></div>`;
}
function chipsMusculos(t) { const tp = tipoTreino(t); return musculos(t).map((m) => `<span class="chip ${tp}">${esc(m)}</span>`).join(''); }

/** Semana de treino: os 7 dias com o treino planejado e o que foi feito */
function semanaSplit(ini) {
  const hoje = hojeISO();
  return `<div class="split">${Array.from({ length: 7 }, (_, i) => {
    const d = somaDias(ini, i);
    const dow = lerISO(d).getDay();
    const t = D.ficha.find((x) => Number(x.dia) === dow);
    const feito = sessoesDoDia(d)[0];
    const ativ = atividadesDoDia(d).length;
    const tp = feito ? tipoTreino(treinoPorId(feito.treinoId) || { nome: feito.treinoNome }) : t ? tipoTreino(t) : 'livre';
    const rot = t ? (t.nome.match(/\d+$/) ? `${tp === 'inf' ? 'Inf' : 'Sup'} ${t.nome.match(/\d+$/)[0]}` : t.nome.slice(0, 5)) : (dow === 6 ? 'Cardio' : 'Folga');
    const tag = t ? `href="#ficha/${t.id}"` : '';
    return `<${t ? 'a' : 'div'} ${tag} class="split-dia ${tp} ${feito ? 'feito' : ''} ${d === hoje ? 'hoje' : ''}">
      ${DIAS[dow].slice(0, 3)}<b>${lerISO(d).getDate()}</b><em>${esc(rot)}</em>
      <span class="split-ok">${feito ? '✓' : ativ ? '•' : ''}</span></${t ? 'a' : 'div'}>`;
  }).join('')}</div>`;
}

/* ---------- Hoje ---------- */
function vHoje() {
  const hoje = hojeISO();
  const t = treinoDoDia(hoje);
  const feitos = sessoesDoDia(hoje);
  const ativa = D.sessaoAtiva;
  const ini = inicioSemana(hoje);
  const nSemana = Array.from({ length: 7 }, (_, i) => somaDias(ini, i)).filter((d) => sessoesDoDia(d).length).length;
  const planejados = D.ficha.filter((x) => x.dia != null).length || 5;
  const tc = totaisComida(hoje);
  const m = D.config.metas;
  const sono = sonoDaNoite(hoje);
  const hora = new Date().getHours();
  const saud = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const restam = Math.round(m.kcal - tc.kcal);

  let treinoHTML;
  if (ativa) {
    const tt = treinoPorId(ativa.treinoId);
    const feitas = ativa.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feito).length, 0);
    const total = ativa.exercicios.reduce((a, e) => a + e.series.length, 0);
    treinoHTML = `<section class="card ficha ${tipoTreino(tt)}">
      <p class="ficha-dia">Em andamento</p><h2 style="font-size:1.3rem">${esc(ativa.treinoNome)}</h2>
      <div class="barra" style="margin:12px 0"><i style="width:${pct(feitas, total)}%"></i></div>
      <p class="muted pequeno" style="margin-bottom:12px">${feitas} de ${total} séries feitas</p>
      <a class="btn primario largo" href="#sessao">Continuar treino</a></section>`;
  } else if (feitos.length) {
    const s = feitos[feitos.length - 1];
    treinoHTML = `<section class="card ficha ${tipoTreino(treinoPorId(s.treinoId))}">
      <p class="ficha-dia">Treino de hoje</p><h2 style="font-size:1.3rem">${esc(s.treinoNome)} concluído ✓</h2>
      <div class="grade-3" style="margin:14px 0 0">
        <div class="kpi"><div class="rotulo">Duração</div><div class="valor">${fmtDuracao(s.duracaoMin || 0)}</div></div>
        <div class="kpi"><div class="rotulo">Volume</div><div class="valor">${fmtNum(volumeSessao(s), 0)}<small> kg</small></div></div>
      </div></section>`;
  } else if (t) {
    treinoHTML = cartaoTreino(t, true);
  } else {
    const d = lerISO(hoje).getDay();
    const prox = proximoTreino(hoje);
    treinoHTML = `<section class="card ficha livre">
      <p class="ficha-dia">${DIAS[d]}</p><h2 style="font-size:1.3rem">${d === 6 ? 'Dia de cardio leve' : 'Dia de descanso'}</h2>
      <p class="muted" style="margin:6px 0 14px">${d === 6 ? 'Uma caminhada de 20 a 30 minutos já ajuda.' : 'Descansar também faz o músculo crescer.'}${prox ? ` Próximo: <b>${esc(prox.t.nome)}</b> ${prox.quando}.` : ''}</p>
      <div class="linha"><button class="btn suave" style="flex:1" data-acao="novaAtividade">Registrar atividade</button><a class="btn" style="flex:1" href="#treinos">Ver treinos</a></div></section>`;
  }

  return `
    <div class="cabecalho"><div><p class="sobre">${maiuscula(fmtDataLonga(hoje))}</p><h1>${saud}, ${esc(primeiroNome())}!</h1></div></div>
    <div class="duas">
      <div>
        <section class="card hero hoje-topo">
          <div class="aneis">
            <div class="aneis-fig" role="img" aria-label="Semana ${nSemana} de ${planejados} treinos, proteína ${fmtNum(tc.prot, 0)} de ${m.prot} g, água ${tc.agua} de ${m.agua} copos">
              <svg viewBox="0 0 160 160">${anel(70, nSemana, planejados, 'var(--sup)')}${anel(52, tc.prot, m.prot, 'var(--inf)')}${anel(34, tc.agua, m.agua, 'var(--agua)')}</svg>
              <div class="aneis-centro"><b>${restam >= 0 ? fmtNum(restam, 0) : `+${fmtNum(-restam, 0)}`}</b><span>${restam >= 0 ? 'kcal restantes' : 'kcal acima'}</span></div>
            </div>
            <div class="legenda">
              <div><i style="background:var(--sup)"></i><span>Treinos na semana</span><b>${nSemana}/${planejados}</b></div>
              <div><i style="background:var(--inf)"></i><span>Proteína</span><b>${fmtNum(tc.prot, 0)}/${fmtNum(m.prot, 0)} g</b></div>
              <div><i style="background:var(--agua)"></i><span>Água</span><b>${tc.agua}/${m.agua} copos</b></div>
            </div>
          </div>
        </section>
        <div class="atalhos">
          <button class="atalho" data-acao="agua" data-d="1"><span>💧</span>+ Copo</button>
          <button class="atalho" data-acao="novoAlimento" data-r="${refeicaoAgora()}"><span>🍽️</span>Refeição</button>
          <button class="atalho" data-acao="novoSono"><span>🌙</span>Sono</button>
          <button class="atalho" data-acao="novaAtividade"><span>🔥</span>Atividade</button>
        </div>
      </div>
      <div>${treinoHTML}</div>
    </div>
    <div class="secao-titulo"><h2>Sua semana</h2><a class="btn mini suave" href="#evolucao">Evolução</a></div>
    <section class="card">${semanaSplit(ini)}</section>
    <div class="grade-2">
      <section class="card kpi">
        <div class="rotulo">Sono da última noite</div>
        ${sono ? `<div class="valor">${fmtHoras(sono.horas)}</div><div class="det">${SONO_NOTAS.find((n) => n.v === Number(sono.qualidade))?.e || ''} ${esc(sono.deitou)} → ${esc(sono.acordou)}</div>`
    : '<div class="valor muted">–</div><button class="btn mini suave" style="margin-top:6px" data-acao="novoSono">Registrar</button>'}
      </section>
      <section class="card kpi">
        <div class="rotulo">Calorias de hoje</div>
        <div class="valor">${fmtNum(tc.kcal, 0)}<small> / ${fmtNum(m.kcal, 0)}</small></div>
        <div class="det">${atividadesDoDia(hoje).length ? `${atividadesDoDia(hoje).map((a) => `${iconeAtiv(a.tipo)} ${a.min || 0} min`).join(' · ')}` : `<a href="#comida">Ver diário</a>`}</div>
      </section>
    </div>`;
}
function primeiroNome() {
  try { const n = (JSON.parse(localStorage.getItem(CHAVE_MEUANO) || '{}').config || {}).nome; if (n) return n.split(' ')[0]; } catch { /* */ }
  return D.config.nome || 'Ana';
}
function refeicaoAgora() {
  const h = new Date().getHours();
  return h < 10 ? REFEICOES[0] : h < 12 ? REFEICOES[1] : h < 15 ? REFEICOES[2] : h < 18 ? REFEICOES[3] : h < 21 ? REFEICOES[4] : REFEICOES[5];
}
function proximoTreino(iso) {
  for (let i = 1; i <= 7; i++) {
    const d = somaDias(iso, i);
    const t = treinoDoDia(d);
    if (t) return { t, quando: i === 1 ? 'amanhã' : DIAS[lerISO(d).getDay()].toLowerCase() };
  }
  return null;
}

/** Cartão de ficha (usado no Hoje e no Treinar) */
function cartaoTreino(t, destaque) {
  const tp = tipoTreino(t);
  const ult = ultimaSessaoDoTreino(t.id);
  const lista = destaque ? t.exercicios : t.exercicios.slice(0, 4);
  return `<section class="card ficha ${tp}">
    <div class="ficha-topo"><div class="espaco"><p class="ficha-dia">${destaque ? 'Treino de hoje · ' : ''}${t.dia != null ? DIAS[t.dia] : 'Sem dia fixo'}</p><h2>${esc(t.nome)}</h2></div>
      <a class="icon-btn" href="#ficha/${t.id}" aria-label="Abrir ficha de ${esc(t.nome)}">›</a></div>
    <div class="musculos">${chipsMusculos(t)}</div>
    <ul class="ex-previa">${lista.map((e) => `<li><span>${esc(e.nome)}</span><span>${e.series} × ${esc(e.reps)}</span></li>`).join('')}
      ${t.exercicios.length > lista.length ? `<li class="muted pequeno">+ ${t.exercicios.length - lista.length} exercícios</li>` : ''}</ul>
    <div class="ficha-meta"><span>${t.exercicios.length} exercícios</span><span>~${minutosEstimados(t)} min</span><span>${ult ? `Último: ${haQuantoTempo(ult.data)}` : 'Ainda não feito'}</span></div>
    <button class="btn primario largo" data-acao="iniciar" data-id="${t.id}">Começar ${esc(t.nome)}</button>
  </section>`;
}

/* ---------- Treinar ---------- */
function vTreinos() {
  const ativa = D.sessaoAtiva;
  const ordenados = [...D.ficha].sort((a, b) => ((a.dia ?? 9) + 6) % 7 - ((b.dia ?? 9) + 6) % 7);
  const inf = ordenados.filter((t) => tipoTreino(t) === 'inf');
  const sup = ordenados.filter((t) => tipoTreino(t) !== 'inf');
  return `
    <div class="cabecalho"><div class="espaco"><p class="sobre">Sua ficha</p><h1>Treinar</h1></div>
      <button class="btn mini" data-acao="novoTreino">+ Treino</button></div>
    ${ativa ? `<a class="card hero" href="#sessao" style="display:block;text-decoration:none;color:inherit"><p class="ficha-dia">Em andamento</p><h2>Continuar ${esc(ativa.treinoNome)} ›</h2></a>` : ''}
    <section class="card">${semanaSplit(inicioSemana(hojeISO()))}
      <div class="cal-legenda"><span><i style="background:var(--inf)"></i>Inferiores</span><span><i style="background:var(--sup)"></i>Superiores</span><span>✓ feito · • atividade</span></div></section>
    ${inf.length ? `<div class="secao-titulo"><h2>Inferiores</h2><span class="chip inf">${inf.length} treinos</span></div><div class="grade-fichas">${inf.map((t) => cartaoTreino(t)).join('')}</div>` : ''}
    ${sup.length ? `<div class="secao-titulo"><h2>Superiores</h2><span class="chip sup">${sup.length} treinos</span></div><div class="grade-fichas">${sup.map((t) => cartaoTreino(t)).join('')}</div>` : ''}
    <section class="card linha" style="margin-top:10px">
      <div class="icone-redondo">🔥</div><div class="espaco"><strong>Fora da ficha?</strong><p class="muted pequeno">Caminhada, corrida, aula, yoga…</p></div>
      <button class="btn mini suave" data-acao="novaAtividade">Registrar</button>
    </section>`;
}

function vFicha(id) {
  const t = treinoPorId(id);
  if (!t) return '<p class="vazio">Treino não encontrado. <a href="#treinos">Voltar</a></p>';
  const tp = tipoTreino(t);
  return `<div class="estreito">
    <a class="voltar" href="#treinos">‹ Treinar</a>
    <div class="cabecalho"><div class="espaco"><p class="sobre">${t.dia != null ? DIAS[t.dia] : 'Sem dia fixo'} · ~${minutosEstimados(t)} min</p><h1>${esc(t.nome)}</h1></div>
      <button class="btn mini" data-acao="editarTreino" data-id="${t.id}">Editar</button></div>
    <div class="musculos" style="margin-top:-6px">${chipsMusculos(t)}</div>
    ${t.extra ? `<p class="ex-dica">${esc(t.extra)}</p>` : ''}
    <section class="card ficha ${tp}">
      <ul class="lista">${t.exercicios.map((e, i) => {
        const ult = ultimaVez(e.nome);
        const subir = deveSubirCarga(e, ult);
        return `<li>
          <div class="ex-num">${i + 1}</div>
          <div class="lista-texto"><strong>${esc(e.nome)}</strong>
            <span class="muted pequeno">${e.series} × ${esc(e.reps)} · descanso ${fmtSeg(e.descanso)}</span>
            ${ult ? `<span class="pequeno" style="display:block">Última: <b>${esc(resumoSeries(ult.ex))}</b>${subir ? ' <span class="sobe">⬆ subir carga</span>' : ''}</span>` : ''}
            ${e.nota ? `<span class="pequeno muted" style="display:block">${esc(e.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="moverEx" data-id="${t.id}" data-i="${i}" data-d="-1" aria-label="Subir ${esc(e.nome)}" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="icon-btn" data-acao="editarEx" data-id="${t.id}" data-i="${i}" aria-label="Editar ${esc(e.nome)}">✎</button>
        </li>`;
      }).join('') || '<li class="vazio">Nenhum exercício ainda.</li>'}</ul>
      <button class="btn suave largo" style="margin-top:12px" data-acao="novoEx" data-id="${t.id}">+ Adicionar exercício</button>
    </section>
    <button class="btn primario largo" data-acao="iniciar" data-id="${t.id}">Começar este treino</button></div>`;
}

/* ---------- Sessão ativa ---------- */
async function iniciarTreino(id) {
  const t = treinoPorId(id);
  if (!t) return;
  if (D.sessaoAtiva) {
    if (D.sessaoAtiva.treinoId === id) { location.hash = '#sessao'; return; }
    if (!(await confirmar(`O treino "${D.sessaoAtiva.treinoNome}" está em andamento. Descartar e começar ${t.nome}?`, 'Começar novo'))) { location.hash = '#sessao'; return; }
  }
  D.sessaoAtiva = {
    id: uid(), data: hojeISO(), treinoId: t.id, treinoNome: t.nome, inicio: Date.now(), nota: '',
    exercicios: t.exercicios.map((e) => {
      const ult = ultimaVez(e.nome);
      const subir = deveSubirCarga(e, ult);
      const feitasAnt = ult ? ult.ex.series.filter((x) => x.feito) : [];
      return {
        exId: e.id, nome: e.nome, reps: e.reps, descanso: e.descanso, nota: e.nota, alvoSeries: e.series,
        sugestao: ult ? { data: ult.data, resumo: resumoSeries(ult.ex), subir } : null,
        series: Array.from({ length: e.series }, (_, i) => ({ kg: '', reps: '', feito: false, kgAnt: feitasAnt[i]?.kg || '', repsAnt: feitasAnt[i]?.reps || '' })),
      };
    }),
  };
  estado.exAberto = 0;
  salvar();
  if (location.hash === '#sessao') render(); else location.hash = '#sessao';
}
function exAtual(s) {
  if (estado.exAberto === -1) return null;
  if (estado.exAberto != null && s.exercicios[estado.exAberto]) return estado.exAberto;
  const i = s.exercicios.findIndex((e) => !e.series.every((x) => x.feito));
  return i < 0 ? null : i;
}
function vSessao() {
  const s = D.sessaoAtiva;
  if (!s) return '<div class="vazio"><p>Nenhum treino em andamento.</p><p style="margin-top:12px"><a class="btn primario" href="#treinos">Escolher treino</a></p></div>';
  const atual = exAtual(s);
  const total = s.exercicios.reduce((a, e) => a + e.series.length, 0);
  const feitas = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feito).length, 0);
  const t = treinoPorId(s.treinoId);
  return `<div class="estreito">
    <div class="sessao-topo">
      <div class="sessao-linha"><h1>${esc(s.treinoNome)}</h1><span class="relogio" id="decorrido">${fmtSeg((Date.now() - s.inicio) / 1000)}</span></div>
      <div class="passos" aria-label="${feitas} de ${total} séries">${s.exercicios.map((e, i) => `<i class="${i === atual ? 'atual' : ''}"><b style="width:${pct(e.series.filter((x) => x.feito).length, e.series.length)}%"></b></i>`).join('')}</div>
    </div>
    ${t?.extra ? `<p class="ex-dica">${esc(t.extra)}</p>` : ''}
    ${s.exercicios.map((e, ei) => exercicioSessao(e, ei, ei === atual)).join('')}
    <section class="card">
      <label class="campo" style="margin:0"><span>Como foi o treino?</span>
      <textarea id="nota-sessao" data-campo-sessao="nota" placeholder="Energia, dores, ajustes de carga…">${esc(s.nota)}</textarea></label>
    </section>
    <button class="btn primario largo" data-acao="finalizar">Finalizar treino · ${feitas}/${total} séries</button>
    <button class="btn perigo largo" style="margin-top:10px" data-acao="descartar">Descartar treino</button></div>`;
}
function exercicioSessao(e, ei, aberto) {
  const f = faixa(e.reps);
  const nFeitas = e.series.filter((x) => x.feito).length;
  const completo = e.series.length && nFeitas === e.series.length;
  const cab = `<button class="ex-cab" data-acao="abrirEx" data-ei="${ei}" aria-expanded="${aberto}">
      <span class="ex-num">${completo ? '✓' : ei + 1}</span>
      <span class="espaco"><h3>${esc(e.nome)}</h3><span class="pequeno">${e.alvoSeries} × ${esc(e.reps)} · ${nFeitas}/${e.series.length} séries${e.sugestao?.subir ? ' · <span class="sobe">⬆ subir carga</span>' : ''}</span></span>
      <span class="muted">${aberto ? '▾' : '▸'}</span></button>`;
  if (!aberto) return `<section class="card ex-card ${completo ? 'completo' : ''}" id="ex-${ei}">${cab}</section>`;
  return `<section class="card ex-card aberto ${completo ? 'completo' : ''}" id="ex-${ei}">${cab}
    <div class="ex-corpo">
      ${e.sugestao ? `<p class="ex-dica ${e.sugestao.subir ? 'subir' : ''}">Última vez (${fmtData(e.sugestao.data)}): <b>${esc(e.sugestao.resumo)}</b>${e.sugestao.subir ? '<br>Você bateu o topo da faixa em todas as séries. Suba um pouco a carga e volte ao início da faixa.' : ''}</p>` : ''}
      ${e.nota ? `<p class="ex-dica">${esc(e.nota)}</p>` : ''}
      <div class="series">
        <div class="serie"><span></span><span class="serie-cab">kg</span><span class="serie-cab">${f.tempo ? 'segundos' : 'reps'}</span><span class="serie-cab">descanso ${fmtSeg(e.descanso)}</span></div>
        ${e.series.map((x, si) => `
          <div class="serie ${x.feito ? 'feita' : ''}">
            <span class="serie-n">${si + 1}</span>
            <input id="s-${ei}-${si}-kg" type="text" inputmode="decimal" aria-label="Carga da série ${si + 1}" data-serie="${ei}:${si}:kg" value="${esc(x.kg)}" placeholder="${esc(x.kgAnt || e.series[si - 1]?.kg || '–')}">
            <input id="s-${ei}-${si}-reps" type="text" inputmode="numeric" aria-label="Repetições da série ${si + 1}" data-serie="${ei}:${si}:reps" value="${esc(x.reps)}" placeholder="${esc(x.repsAnt || (f.max ? f.max : '–'))}">
            <button class="check" data-acao="checkSerie" data-ei="${ei}" data-si="${si}" aria-label="${x.feito ? 'Desmarcar' : 'Concluir'} série ${si + 1}">✓</button>
          </div>`).join('')}
      </div>
      <div class="linha" style="margin-top:10px">
        <button class="btn mini" data-acao="addSerie" data-ei="${ei}">+ Série</button>
        ${e.series.length > 1 ? `<button class="btn mini" data-acao="remSerie" data-ei="${ei}">− Série</button>` : ''}
        <span class="espaco"></span>
        ${ei < D.sessaoAtiva.exercicios.length - 1 ? `<button class="btn mini suave" data-acao="abrirEx" data-ei="${ei + 1}">Próximo ›</button>` : ''}
      </div>
    </div></section>`;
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
let timer = null;
let timerLoop = null;
let audioCtx = null;
function iniciarTimer(seg) {
  timer = { fim: Date.now() + seg * 1000, total: seg };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch { /* sem áudio */ }
  renderTimer();
}
function renderTimer() {
  let el = $('#timer');
  if (!timer) { if (el && !el.classList.contains('fim')) el.remove(); $('#main').classList.toggle('com-timer', !!$('#timer')); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'timer';
    el.className = 'timer';
    el.setAttribute('role', 'timer');
    el.innerHTML = `<span class="timer-fundo" id="timer-fundo"></span><span class="timer-tempo" id="timer-tempo"></span><span class="espaco pequeno">Descanso</span>
      <button class="btn" data-acao="timerMais">+15s</button><button class="btn" data-acao="timerPular">Pular</button>`;
    document.body.appendChild(el);
  }
  el.classList.remove('fim');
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
  const fundo = $('#timer-fundo');
  if (fundo) fundo.style.transform = `scaleX(${Math.max(0, Math.min(1, resta / timer.total))})`;
  if (resta <= 0) {
    alertaFimDescanso();
    const el = $('#timer');
    if (el) { el.classList.add('fim'); tempo.textContent = 'Bora!'; }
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

async function finalizarTreino() {
  const s = D.sessaoAtiva;
  if (!s) return;
  const feitas = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feito).length, 0);
  if (!feitas && !(await confirmar('Nenhuma série foi marcada como feita. Finalizar mesmo assim?', 'Finalizar'))) return;
  const fim = Date.now();
  const sessao = {
    id: s.id, data: s.data, treinoId: s.treinoId, treinoNome: s.treinoNome, nota: (s.nota || '').trim(),
    inicio: s.inicio, fim, duracaoMin: Math.round((fim - s.inicio) / 60000),
    exercicios: s.exercicios.map((e) => ({ nome: e.nome, repsAlvo: e.reps, series: e.series.map((x) => ({ kg: x.kg, reps: x.reps, feito: x.feito })) })),
  };
  const recordes = sessao.exercicios.filter((e) => {
    const atual = cargaMax(e);
    if (!atual) return false;
    const antes = Math.max(0, ...D.sessoes.flatMap((x) => x.exercicios.filter((y) => y.nome === e.nome).map(cargaMax)));
    return antes > 0 && atual > antes;
  }).length;
  D.sessoes.push(sessao);
  D.sessaoAtiva = null;
  timer = null;
  estado.exAberto = null;
  salvar();
  toast(`Treino salvo! ${feitas} séries · ${fmtNum(volumeSessao(sessao), 0)} kg${recordes ? ` · ${recordes} recorde${recordes > 1 ? 's' : ''} 🏆` : ''}`);
  location.hash = '#hoje';
}

/* ----- Edição da ficha ----- */
const OPCOES_DIA = [['', 'Sem dia fixo'], ...DIAS.map((d, i) => [String(i), d])];
function editarTreino(id) {
  const t = id ? treinoPorId(id) : null;
  abrirModal({
    titulo: t ? 'Editar treino' : 'Novo treino',
    valores: t ? { nome: t.nome, foco: t.foco, dia: t.dia ?? '', tipo: tipoTreino(t), extra: t.extra || '' } : { tipo: 'inf' },
    campos: [
      { name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: Inferiores 4' },
      { name: 'foco', label: 'Músculos (separe por vírgula)', placeholder: 'Ex.: Quadríceps, glúteo' },
      { type: 'linha', campos: [
        { name: 'dia', label: 'Dia da semana', type: 'select', options: OPCOES_DIA },
        { name: 'tipo', label: 'Tipo', type: 'select', options: [['inf', 'Inferiores'], ['sup', 'Superiores']] },
      ] },
      { name: 'extra', label: 'Observação', type: 'textarea', placeholder: 'Ex.: cardio no final' },
    ],
    aoExcluir: t ? async () => {
      if (!(await confirmar(`Excluir o treino "${t.nome}"? O histórico continua salvo.`, 'Excluir'))) return;
      D.ficha = D.ficha.filter((x) => x.id !== t.id); salvar(); location.hash = '#treinos';
    } : null,
    aoSalvar: (d) => {
      if (!d.nome.trim()) { toast('Dê um nome ao treino'); return false; }
      const dados = { nome: d.nome.trim(), foco: d.foco.trim(), dia: d.dia === '' ? null : Number(d.dia), tipo: d.tipo, extra: d.extra.trim() };
      if (t) Object.assign(t, dados);
      else { const novo = { id: uid(), ...dados, exercicios: [] }; D.ficha.push(novo); salvar(); location.hash = `#ficha/${novo.id}`; return true; }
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

/* ---------- Diário (comida, sono, atividades) ---------- */
function vDiario(aba) {
  aba = ['comida', 'sono', 'atividades'].includes(aba) ? aba : 'comida';
  const corpo = aba === 'comida' ? vComida() : aba === 'sono' ? vSono() : vAtividades();
  return `<div class="estreito">
    <div class="cabecalho"><div><p class="sobre">Comida, sono e movimento</p><h1>Diário</h1></div></div>
    <nav class="seg" aria-label="Seções do diário">${[['comida', '🍽️ Comida'], ['sono', '🌙 Sono'], ['atividades', '🔥 Atividades']].map(([id, r]) => `<a href="#diario/${id}" class="${aba === id ? 'ativo' : ''}">${r}</a>`).join('')}</nav>
    ${corpo}</div>`;
}

function vComida() {
  const iso = estado.dataComida;
  const dia = D.comida[iso] || { agua: 0, itens: [] };
  const t = totaisComida(iso);
  const m = D.config.metas;
  const ehHoje = iso === hojeISO();
  const kcalMacros = t.prot * 4 + t.carb * 4 + t.gord * 9;
  const fat = (g, k) => (kcalMacros ? (g * k / kcalMacros) * 100 : 0);
  const restam = Math.round(m.kcal - t.kcal);
  return `
    <div class="data-nav">
      <button class="icon-btn" data-acao="diaComida" data-d="-1" aria-label="Dia anterior">‹</button>
      <strong>${ehHoje ? 'Hoje' : maiuscula(fmtData(iso, { weekday: 'long', day: 'numeric', month: 'short' }))}</strong>
      <button class="icon-btn" data-acao="diaComida" data-d="1" aria-label="Próximo dia" ${ehHoje ? 'disabled' : ''}>›</button>
    </div>
    <section class="card hero">
      <div class="kcal">
        <div class="kcal-fig" role="img" aria-label="${fmtNum(t.kcal, 0)} de ${fmtNum(m.kcal, 0)} kcal">
          <svg viewBox="0 0 160 160">${anel(66, t.kcal, m.kcal, t.kcal > m.kcal ? 'var(--accent)' : 'var(--primary)')}</svg>
          <div class="aneis-centro"><b>${fmtNum(t.kcal, 0)}</b><span>de ${fmtNum(m.kcal, 0)} kcal</span></div>
        </div>
        <div style="min-width:0">
          <p class="display" style="font-size:1.3rem">${restam >= 0 ? `Faltam ${fmtNum(restam, 0)} kcal` : `${fmtNum(-restam, 0)} kcal acima`}</p>
          <p class="muted pequeno" style="margin-top:4px">${dia.itens.length} ${dia.itens.length === 1 ? 'item registrado' : 'itens registrados'}</p>
        </div>
      </div>
      <div class="macro-barra" aria-hidden="true" style="margin-top:16px"><i style="width:${fat(t.prot, 4)}%;background:var(--inf)"></i><i style="width:${fat(t.carb, 4)}%;background:var(--sup)"></i><i style="width:${fat(t.gord, 9)}%;background:var(--agua)"></i></div>
      <div class="macros">
        <div><i style="background:var(--inf)"></i>Proteína<b>${fmtNum(t.prot, 0)}/${fmtNum(m.prot, 0)} g</b></div>
        <div><i style="background:var(--sup)"></i>Carbo<b>${fmtNum(t.carb, 0)}/${fmtNum(m.carb, 0)} g</b></div>
        <div><i style="background:var(--agua)"></i>Gordura<b>${fmtNum(t.gord, 0)}/${fmtNum(m.gord, 0)} g</b></div>
      </div>
    </section>
    <section class="card">
      <div class="linha"><h2 class="espaco">Água</h2><b class="num">${dia.agua}/${m.agua}</b>
        <button class="icon-btn" data-acao="agua" data-d="-1" aria-label="Tirar um copo">−</button>
        <button class="icon-btn" data-acao="agua" data-d="1" aria-label="Adicionar um copo" style="background:var(--agua);color:#fff;border-color:transparent">+</button></div>
      <div class="copos" aria-hidden="true">${Array.from({ length: Math.max(m.agua, dia.agua) }, (_, i) => `<span class="copo ${i < dia.agua ? 'cheio' : ''}"></span>`).join('')}</div>
      <p class="muted pequeno">${fmtNum(dia.agua * 0.25)} litros · copos de 250 ml</p>
    </section>
    <div class="secao-titulo"><h2>Refeições</h2>${!dia.itens.length && D.comida[somaDias(iso, -1)]?.itens?.length ? '<button class="btn mini suave" data-acao="copiarOntem">Copiar dia anterior</button>' : ''}</div>
    ${REFEICOES.map((r) => {
      const itens = dia.itens.filter((i) => i.refeicao === r);
      const kcal = itens.reduce((s, i) => s + (+i.kcal || 0), 0);
      return `<section class="card refeicao ${itens.length ? '' : 'vazia'}"><span class="ponto"></span>
        <div class="card-titulo" style="${itens.length ? '' : 'margin:0'}"><h3 class="espaco">${esc(r)}</h3>${kcal ? `<span class="chip">${fmtNum(kcal, 0)} kcal</span>` : ''}
          <button class="btn mini suave" data-acao="novoAlimento" data-r="${esc(r)}" aria-label="Adicionar em ${esc(r)}">+</button></div>
        ${itens.length ? `<ul class="lista">${itens.map((i) => `
          <li><div class="lista-texto"><strong>${esc(i.nome)}</strong>
            <span class="muted pequeno">${i.porcao ? `${esc(i.porcao)} · ` : ''}${fmtNum(i.kcal, 0)} kcal · P ${fmtNum(i.prot)} · C ${fmtNum(i.carb)} · G ${fmtNum(i.gord)}</span></div>
            <button class="icon-btn" data-acao="editarAlimento" data-id="${i.id}" aria-label="Editar ${esc(i.nome)}">✎</button></li>`).join('')}</ul>` : ''}
      </section>`;
    }).join('')}`;
}
function editarAlimento(id, refeicao) {
  const dia = diaComida(estado.dataComida);
  const item = id ? dia.itens.find((x) => x.id === id) : null;
  const salvos = Object.values(D.alimentos).sort((a, b) => a.nome.localeCompare(b.nome));
  abrirModal({
    titulo: item ? 'Editar alimento' : `Adicionar · ${refeicao}`,
    extraHTML: `<datalist id="lista-alim">${salvos.map((a) => `<option value="${esc(a.nome)}">`).join('')}</datalist>
      ${salvos.length && !item ? '<p class="muted pequeno" style="margin-bottom:10px">Alimentos que você já registrou preenchem os valores sozinhos.</p>' : ''}`,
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
      { name: 'nota', label: 'Observação', placeholder: 'Acordou à noite, cansaço…' },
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
function colunasSono(dias, meta) {
  const maxH = Math.max(meta + 1, ...dias.map((d) => sonoDaNoite(d)?.horas || 0));
  return `<div class="colunas" role="img" aria-label="Horas de sono por noite">
    <span class="meta" style="bottom:calc(${(meta / maxH) * 100}% * (150 - 20) / 150 + 20px)"></span>
    ${dias.map((d) => {
      const h = sonoDaNoite(d)?.horas || 0;
      return `<div title="${fmtData(d)}: ${h ? fmtHoras(h) : 'sem registro'}"><i class="${!h ? 'zero' : h < meta - 1 ? 'baixo' : ''}" style="height:calc(${(h / maxH) * 100}% - 20px)"></i><small>${lerISO(d).getDate()}</small></div>`;
    }).join('')}</div>`;
}
function vSono() {
  const hoje = hojeISO();
  const meta = D.config.metas.sono || 8;
  const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje, i - 13));
  const ult7 = dias.slice(7).map(sonoDaNoite).filter(Boolean);
  const media = ult7.length ? ult7.reduce((s, x) => s + x.horas, 0) / ult7.length : 0;
  const mediaQ = ult7.length ? ult7.reduce((s, x) => s + (x.qualidade || 0), 0) / ult7.length : 0;
  const lista = [...D.sono].reverse().slice(0, 30);
  return `
    <div class="grade-2">
      <section class="card kpi"><div class="rotulo">Média dos últimos 7 dias</div><div class="valor">${media ? fmtHoras(media) : '–'}</div><div class="det">meta de ${fmtNum(meta)}h</div></section>
      <section class="card kpi"><div class="rotulo">Qualidade média</div><div class="valor">${mediaQ ? SONO_NOTAS[Math.round(mediaQ) - 1].e : '–'}</div><div class="det">${mediaQ ? `${fmtNum(mediaQ)} de 5` : 'sem registros'}</div></section>
    </div>
    <section class="card">
      <div class="card-titulo"><h2>Últimas 2 semanas</h2><button class="btn mini primario" data-acao="novoSono">+ Registrar noite</button></div>
      ${colunasSono(dias, meta)}
      <p class="muted pequeno" style="margin-top:10px">A linha tracejada é a sua meta. Noites com mais de uma hora abaixo dela ficam em rosa.</p>
    </section>
    <section class="card">
      ${lista.length ? `<ul class="lista">${lista.map((s) => `
        <li><span style="font-size:1.4rem">${SONO_NOTAS.find((n) => n.v === Number(s.qualidade))?.e || '😴'}</span>
          <div class="lista-texto"><strong class="num">${fmtHoras(s.horas)}</strong>
            <span class="muted pequeno">${maiuscula(fmtData(s.data, { weekday: 'short', day: '2-digit', month: 'short' }))} · ${esc(s.deitou)} → ${esc(s.acordou)}</span>
            ${s.nota ? `<span class="pequeno" style="display:block">${esc(s.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="editarSono" data-id="${s.id}" aria-label="Editar noite">✎</button></li>`).join('')}</ul>`
    : '<p class="vazio">Registre sua primeira noite de sono.</p>'}
    </section>`;
}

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
    <div class="grade-2">
      <section class="card kpi"><div class="rotulo">Atividades no mês</div><div class="valor">${doMes.length}</div><div class="det">${nomeMes(mesAtual)}</div></section>
      <section class="card kpi"><div class="rotulo">Tempo ativo no mês</div><div class="valor">${fmtDuracao(doMes.reduce((s, a) => s + (a.min || 0), 0))}</div><div class="det">${fmtNum(doMes.reduce((s, a) => s + (a.km || 0), 0))} km</div></section>
    </div>
    <section class="card">
      <div class="card-titulo"><h2>Todas</h2><button class="btn mini primario" data-acao="novaAtividade">+ Nova</button></div>
      ${lista.length ? `<ul class="lista">${lista.map((a) => `
        <li><div class="icone-redondo">${iconeAtiv(a.tipo)}</div>
          <div class="lista-texto"><strong>${esc(a.tipo)}</strong>
            <span class="muted pequeno">${maiuscula(fmtData(a.data, { weekday: 'short', day: '2-digit', month: 'short' }))} · ${a.min || 0} min${a.km ? ` · ${fmtNum(a.km)} km` : ''}${a.kcal ? ` · ${fmtNum(a.kcal, 0)} kcal` : ''}</span>
            ${a.nota ? `<span class="pequeno" style="display:block">${esc(a.nota)}</span>` : ''}</div>
          <button class="icon-btn" data-acao="editarAtividade" data-id="${a.id}" aria-label="Editar atividade">✎</button></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhuma atividade ainda. Que tal uma caminhada?</p>'}
    </section>`;
}

/* ---------- Evolução ---------- */
function nomesExercicios() {
  const cont = {};
  D.sessoes.forEach((s) => s.exercicios.forEach((e) => { if (cargaMax(e)) cont[e.nome] = (cont[e.nome] || 0) + 1; }));
  return Object.keys(cont).sort((a, b) => cont[b] - cont[a] || a.localeCompare(b));
}
function serieCarga(nome) {
  return D.sessoes.map((s) => {
    const e = s.exercicios.find((x) => x.nome === nome);
    const kg = e ? cargaMax(e) : 0;
    return kg ? { data: s.data, y: kg } : null;
  }).filter(Boolean);
}
function vEvolucao() {
  const k = estado.mesEvo;
  const hoje = hojeISO();
  const [ano, mes] = k.split('-').map(Number);
  const nDias = new Date(ano, mes, 0).getDate();
  const dias = Array.from({ length: nDias }, (_, i) => `${k}-${String(i + 1).padStart(2, '0')}`);
  const sess = D.sessoes.filter((s) => s.data.startsWith(k));
  const ativ = D.atividades.filter((a) => a.data.startsWith(k));
  const diasPassados = dias.filter((d) => d <= hoje);
  const planejados = diasPassados.filter((d) => treinoDoDia(d)).length;
  const freq = planejados ? Math.round((new Set(sess.map((s) => s.data)).size / planejados) * 100) : 0;
  const volume = sess.reduce((a, s) => a + volumeSessao(s), 0);
  const tempo = sess.reduce((a, s) => a + (s.duracaoMin || 0), 0) + ativ.reduce((a, x) => a + (x.min || 0), 0);
  const sonoMes = D.sono.filter((s) => s.data.startsWith(k));
  const mediaSono = sonoMes.length ? sonoMes.reduce((a, s) => a + s.horas, 0) / sonoMes.length : 0;
  const diasComida = dias.filter((d) => D.comida[d]?.itens?.length);
  const mediaKcal = diasComida.length ? diasComida.reduce((a, d) => a + totaisComida(d).kcal, 0) / diasComida.length : 0;
  const mediaProt = diasComida.length ? diasComida.reduce((a, d) => a + totaisComida(d).prot, 0) / diasComida.length : 0;
  const nomes = nomesExercicios();
  if (!estado.exEvo || !nomes.includes(estado.exEvo)) estado.exEvo = nomes.find((n) => /hip thrust/i.test(n)) || nomes[0] || null;
  const pontos = estado.exEvo ? serieCarga(estado.exEvo) : [];
  if (pontos.length) GRAFICOS.carga = { pontos, unid: 'kg' };
  const pesos = D.corpo.filter((c) => num(c.peso)).map((c) => ({ data: c.data, y: num(c.peso) }));
  if (pesos.length) GRAFICOS.peso = { pontos: pesos, unid: 'kg' };
  const ultCorpo = D.corpo[D.corpo.length - 1];

  // Recordes: maior carga por exercício, e quanto subiu desde a primeira vez
  const recordes = nomes.map((n) => {
    const s = serieCarga(n);
    const max = Math.max(...s.map((p) => p.y));
    const quando = s.find((p) => p.y === max).data;
    return { n, max, quando, ganho: max - s[0].y };
  }).sort((a, b) => b.ganho - a.ganho || b.max - a.max).slice(0, 8);

  // Volume por semana do mês
  const semanas = [];
  for (let ini = inicioSemana(dias[0]); ini <= dias[nDias - 1]; ini = somaDias(ini, 7)) {
    const fim = somaDias(ini, 6);
    semanas.push({ ini, v: D.sessoes.filter((s) => s.data >= ini && s.data <= fim).reduce((a, s) => a + volumeSessao(s), 0) });
  }
  const maxV = Math.max(1, ...semanas.map((s) => s.v));
  const offset = (lerISO(dias[0]).getDay() + 6) % 7;

  return `
    <div class="cabecalho"><div class="espaco"><p class="sobre">Relatório do mês</p><h1>Evolução</h1></div></div>
    <div class="data-nav estreito" style="max-width:420px;margin-left:0">
      <button class="icon-btn" data-acao="mesEvo" data-d="-1" aria-label="Mês anterior">‹</button>
      <strong>${nomeMes(k)}</strong>
      <button class="icon-btn" data-acao="mesEvo" data-d="1" aria-label="Próximo mês" ${k >= hoje.slice(0, 7) ? 'disabled' : ''}>›</button>
    </div>
    <div class="grade-3">
      <section class="card kpi"><div class="rotulo">Treinos</div><div class="valor">${sess.length}</div><div class="det">${planejados ? `${freq}% dos dias planejados` : 'no mês'}</div></section>
      <section class="card kpi"><div class="rotulo">Volume levantado</div><div class="valor">${volume >= 10000 ? `${fmtNum(volume / 1000)}<small> t</small>` : `${fmtNum(volume, 0)}<small> kg</small>`}</div><div class="det">séries × carga × reps</div></section>
      <section class="card kpi"><div class="rotulo">Tempo ativo</div><div class="valor">${fmtDuracao(tempo)}</div><div class="det">${ativ.length} atividades extras</div></section>
      <section class="card kpi"><div class="rotulo">Sono médio</div><div class="valor">${mediaSono ? fmtHoras(mediaSono) : '–'}</div><div class="det">${sonoMes.length} noites registradas</div></section>
      <section class="card kpi"><div class="rotulo">Calorias por dia</div><div class="valor">${mediaKcal ? fmtNum(mediaKcal, 0) : '–'}</div><div class="det">meta ${fmtNum(D.config.metas.kcal, 0)} · ${diasComida.length} dias</div></section>
      <section class="card kpi"><div class="rotulo">Proteína por dia</div><div class="valor">${mediaProt ? `${fmtNum(mediaProt, 0)}<small> g</small>` : '–'}</div><div class="det">meta ${fmtNum(D.config.metas.prot, 0)} g</div></section>
    </div>
    <div class="duas">
      <section class="card">
        <div class="card-titulo"><h2>Carga máxima</h2>
          ${nomes.length ? `<select class="campo-select-mini" id="sel-exercicio" data-acao-select="exEvo" aria-label="Exercício">${nomes.map((n) => `<option ${n === estado.exEvo ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}</div>
        ${pontos.length >= 1 ? `<div class="grafico" data-grafico="carga"></div>
          <p class="muted pequeno" style="margin-top:6px">${pontos.length > 1 ? `De ${fmtNum(pontos[0].y)} kg para ${fmtNum(pontos[pontos.length - 1].y)} kg em ${pontos.length} treinos.` : 'Faça este exercício de novo para ver a linha subir.'}</p>`
    : '<p class="vazio">Termine seu primeiro treino com cargas anotadas e a sua evolução aparece aqui.</p>'}
      </section>
      <section class="card">
        <div class="card-titulo"><h2>Calendário</h2></div>
        <div class="cal">${DIAS_C.slice(1).concat(DIAS_C[0]).map((d) => `<span class="cal-cab">${d}</span>`).join('')}
          ${'<span></span>'.repeat(offset)}
          ${dias.map((d) => {
            const s = sessoesDoDia(d)[0];
            const tp = s ? tipoTreino(treinoPorId(s.treinoId) || { nome: s.treinoNome }) : '';
            return `<span class="cal-dia ${tp} ${atividadesDoDia(d).length ? 'ativ' : ''} ${d === hoje ? 'hoje' : ''} ${d > hoje ? 'futuro' : ''}" title="${fmtData(d)}${s ? `: ${esc(s.treinoNome)}` : ''}">${lerISO(d).getDate()}</span>`;
          }).join('')}</div>
        <div class="cal-legenda"><span><i style="background:var(--inf)"></i>Inferiores</span><span><i style="background:var(--sup)"></i>Superiores</span><span><i style="background:var(--ok);border-radius:50%"></i>Atividade</span></div>
      </section>
    </div>
    <div class="duas">
      <section class="card">
        <div class="card-titulo"><h2>Recordes</h2><span class="muted pequeno">maior carga · ganho</span></div>
        ${recordes.length ? `<div class="recordes">${recordes.map((r) => `<div><span>${esc(r.n)}</span><b>${fmtNum(r.max)} kg</b><span class="${r.ganho > 0 ? 'sobe' : ''}">${r.ganho > 0 ? `+${fmtNum(r.ganho)} kg` : fmtData(r.quando)}</span></div>`).join('')}</div>` : '<p class="vazio">Seus recordes aparecem aqui.</p>'}
      </section>
      <section class="card">
        <div class="card-titulo"><h2>Volume por semana</h2></div>
        <div class="colunas" role="img" aria-label="Volume levantado por semana">${semanas.map((s) => `<div title="Semana de ${fmtData(s.ini)}: ${fmtNum(s.v, 0)} kg"><small class="num">${s.v ? `${fmtNum(s.v / 1000)}t` : ''}</small><i class="${s.v ? '' : 'zero'}" style="height:calc(${(s.v / maxV) * 100}% - 40px)"></i><small>${fmtData(s.ini)}</small></div>`).join('')}</div>
      </section>
    </div>
    <section class="card">
      <div class="card-titulo"><h2>Corpo</h2><button class="btn mini primario" data-acao="novoCorpo">+ Medidas</button></div>
      ${ultCorpo ? `<div class="grade-3" style="margin-bottom:12px">${[['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'], ['coxa', 'Coxa', 'cm'], ['braco', 'Braço', 'cm']].filter(([c]) => num(ultCorpo[c])).map(([c, r, u]) => {
        const ant = [...D.corpo].reverse().slice(1).find((x) => num(x[c]));
        const dif = ant ? num(ultCorpo[c]) - num(ant[c]) : 0;
        return `<div class="kpi"><div class="rotulo">${r}</div><div class="valor">${fmtNum(ultCorpo[c])}<small> ${u}</small></div><div class="det">${dif ? `${dif > 0 ? '+' : ''}${fmtNum(dif)} ${u}` : fmtData(ultCorpo.data)}</div></div>`;
      }).join('')}</div>` : ''}
      ${pesos.length > 1 ? '<div class="grafico" data-grafico="peso" style="height:170px"></div>' : `<p class="${ultCorpo ? 'muted pequeno' : 'vazio'}">${ultCorpo ? 'Registre de novo nas próximas semanas para ver a curva do peso.' : 'Registre peso e medidas a cada 2 a 4 semanas para acompanhar a recomposição.'}</p>`}
    </section>`;
}
function editarCorpo() {
  const ult = D.corpo[D.corpo.length - 1] || {};
  abrirModal({
    titulo: 'Peso e medidas',
    valores: { data: hojeISO(), peso: ult.peso || '', cintura: ult.cintura || '', quadril: ult.quadril || '', coxa: ult.coxa || '', braco: ult.braco || '' },
    campos: [
      { name: 'data', label: 'Data', type: 'date' },
      { type: 'linha', campos: [
        { name: 'peso', label: 'Peso (kg)', type: 'number' },
        { name: 'cintura', label: 'Cintura (cm)', type: 'number' },
        { name: 'quadril', label: 'Quadril (cm)', type: 'number' },
      ] },
      { type: 'linha', campos: [
        { name: 'coxa', label: 'Coxa (cm)', type: 'number' },
        { name: 'braco', label: 'Braço (cm)', type: 'number' },
      ] },
    ],
    aoSalvar: (d) => {
      const reg = { id: uid(), data: d.data || hojeISO() };
      ['peso', 'cintura', 'quadril', 'coxa', 'braco'].forEach((c) => { reg[c] = num(d[c]); });
      D.corpo = D.corpo.filter((c) => c.data !== reg.data);
      D.corpo.push(reg);
      D.corpo.sort((a, b) => a.data.localeCompare(b.data));
      salvar(); render(); toast('Medidas salvas 📏'); return true;
    },
  });
}

/** Gráfico de linha desenhado no tamanho real da caixa */
function desenharGraficos() {
  $$('[data-grafico]').forEach((el) => {
    const g = GRAFICOS[el.dataset.grafico];
    if (!g) return;
    const W = el.clientWidth; const H = el.clientHeight;
    if (!W || !H) return;
    const m = { l: 40, r: 18, t: 22, b: 28 };
    const ys = g.pontos.map((p) => p.y);
    let lo = Math.min(...ys); let hi = Math.max(...ys);
    const passo = (hi - lo) > 40 ? 20 : (hi - lo) > 15 ? 10 : (hi - lo) > 6 ? 5 : 2;
    lo = Math.max(0, Math.floor(lo / passo) * passo - (lo === hi ? passo : 0));
    hi = Math.ceil(hi / passo) * passo + (lo === hi || Math.ceil(hi / passo) * passo === hi ? passo : 0);
    const n = g.pontos.length;
    const x = (i) => (n === 1 ? m.l + (W - m.l - m.r) / 2 : m.l + (i / (n - 1)) * (W - m.l - m.r));
    const y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
    const ticks = []; for (let v = lo; v <= hi + 0.001; v += passo) ticks.push(v);
    const dTicks = ticks.length > 5 ? ticks.filter((_, i) => i % 2 === 0) : ticks;
    const linha = g.pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
    const area = `${linha}L${x(n - 1).toFixed(1)},${H - m.b}L${x(0).toFixed(1)},${H - m.b}Z`;
    const ult = g.pontos[n - 1];
    const idsX = n <= 1 ? [0] : W < 420 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs><linearGradient id="ga-${el.dataset.grafico}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity="0.28"/><stop offset="1" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>
      ${dTicks.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`).join('')}
      ${n > 1 ? `<path d="${area}" fill="url(#ga-${el.dataset.grafico})"/><path d="${linha}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
      ${g.pontos.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.y)}" r="${i === n - 1 ? 6 : 3.5}" fill="${i === n - 1 ? 'var(--inf)' : 'var(--primary)'}" stroke="var(--surface)" stroke-width="2"/>`).join('')}
      <text class="forte" x="${Math.min(x(n - 1), W - m.r)}" y="${y(ult.y) - 12}" text-anchor="${n === 1 ? 'middle' : 'end'}">${fmtNum(ult.y)} ${g.unid}</text>
      ${idsX.map((i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="${n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${fmtData(g.pontos[i].data)}</text>`).join('')}
    </svg>`;
  });
}
const observadorGraficos = new ResizeObserver(() => desenharGraficos());
observadorGraficos.observe(document.documentElement);

/* ---------- Mais ---------- */
function vMais() {
  const itens = [
    ['#historico', '📋', 'Histórico de treinos', `${D.sessoes.length} treinos, série por série`],
    ['#orientacoes', '📌', 'Orientações', 'Aquecimento, descanso e progressão'],
    ['#ajustes', '⚙️', 'Ajustes e backup', 'Metas, cores e cópia de segurança'],
    ['../index.html', '🌸', 'Meu Ano 2027', 'Voltar para o site de organização'],
  ].filter(([h]) => !(NO_ARTEFATO && h.endsWith('.html')));
  return `<div class="estreito">
    <div class="cabecalho"><div><h1>Mais</h1></div></div>
    <section class="card"><ul class="lista">${itens.map(([h, i, t, d]) => `
      <li><a class="lista-link" href="${h}"><div class="icone-redondo">${i}</div><div class="lista-texto"><strong>${t}</strong><span class="muted pequeno">${d}</span></div><span class="muted">›</span></a></li>`).join('')}
    </ul></section></div>`;
}
function vHistorico() {
  const lista = [...D.sessoes].reverse();
  return `<div class="estreito">
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div><h1>Histórico</h1><p>${D.sessoes.length} treinos registrados</p></div></div>
    ${lista.length ? lista.map((s) => `
      <details class="card ficha ${tipoTreino(treinoPorId(s.treinoId) || { nome: s.treinoNome })}">
        <summary><span class="espaco"><span style="display:block">${esc(s.treinoNome)}</span><span class="muted pequeno">${maiuscula(fmtData(s.data, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }))} · ${fmtDuracao(s.duracaoMin || 0)} · ${fmtNum(volumeSessao(s), 0)} kg</span></span><span class="muted">▾</span></summary>
        <ul class="lista" style="margin-top:10px">${s.exercicios.filter((e) => e.series.some((x) => x.feito)).map((e) => `
          <li><div class="lista-texto"><strong>${esc(e.nome)}</strong><span class="muted pequeno">${esc(resumoSeries(e))}</span></div></li>`).join('')}</ul>
        ${s.nota ? `<p class="ex-dica" style="margin-top:8px">${esc(s.nota)}</p>` : ''}
        <button class="btn mini perigo" style="margin-top:8px" data-acao="excluirSessao" data-id="${s.id}">Excluir este treino</button>
      </details>`).join('') : '<p class="vazio">Nenhum treino ainda.</p>'}</div>`;
}
function vOrientacoes() {
  return `<div class="estreito">
    <a class="voltar" href="#mais">‹ Mais</a>
    <div class="cabecalho"><div><h1>Orientações</h1><p>Das suas fichas de treino</p></div></div>
    <section class="card"><ul class="orientacoes">
      <li><b>Aquecimento:</b> 5 a 8 min de atividade leve e 1 ou 2 séries leves do primeiro exercício (não contam como séries de trabalho).</li>
      <li><b>Esforço:</b> na maioria das séries, termine sentindo que faria mais 1 a 3 repetições com boa técnica.</li>
      <li><b>Descanso:</b> 2 a 3 min nos exercícios pesados (hip thrust, agachamento, romeno, leg press); 60 a 90 s nos isolados. O cronômetro já usa esses tempos.</li>
      <li><b>Progressão:</b> quando atingir o topo da faixa de repetições em todas as séries, aumente um pouco a carga e volte ao início da faixa. O app avisa com ⬆.</li>
      <li><b>Cardio:</b> 15 a 20 min de esteira inclinada depois dos treinos de superiores e uma caminhada leve no sábado, se quiser.</li>
      <li><b>Proteína:</b> a faixa geralmente recomendada para ganho muscular é de 1,6 a 2,2 g por kg por dia.</li>
      <li><b>Recuperação:</b> durma de 7 a 9 h e beba água ao longo do dia. Domingo é descanso.</li>
    </ul>
    <p class="muted pequeno" style="margin-top:10px">Interrompa qualquer movimento que cause dor aguda ou persistente e procure um profissional de educação física ou de saúde quando necessário.</p></section></div>`;
}
function vAjustes() {
  const c = D.config;
  const m = c.metas;
  let temMeuAno = false;
  try { temMeuAno = !!localStorage.getItem(CHAVE_MEUANO); } catch { /* */ }
  return `<div class="estreito">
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
      <p class="muted pequeno" style="margin-bottom:12px">Calorias e macros vêm com valores de exemplo. Ajuste aos seus números, de preferência com orientação de nutricionista.</p>
      <button class="btn primario largo">Salvar metas</button>
    </form>
    <form class="card" data-form="tema">
      <h2 style="margin-bottom:12px">Aparência</h2>
      ${campoHTML({ name: 'nome', label: 'Seu nome', placeholder: 'Ana' }, { nome: c.nome || '' })}
      <div class="campos-linha">
      ${campoHTML({ name: 'paleta', label: 'Cor', type: 'select', options: [['meuano', `Igual ao Meu Ano${temMeuAno ? '' : ' (lilás)'}`], ['lilas', 'Lilás'], ['rosa', 'Rosa bebê']] }, c)}
      ${campoHTML({ name: 'modo', label: 'Modo', type: 'select', options: [['meuano', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']] }, { modo: c.modo === 'auto' ? 'meuano' : c.modo })}
      </div>
      <button class="btn primario largo">Salvar aparência</button>
    </form>
    <section class="card">
      <h2 style="margin-bottom:6px">Backup</h2>
      <p class="muted pequeno" style="margin-bottom:12px">${nuvem.ativa ? 'Seus dados ficam guardados na sua conta do Claude e aparecem em qualquer aparelho em que você abrir este app. O backup é uma cópia extra.' : 'Seus dados ficam só neste navegador. Exporte um backup de vez em quando para não perder nada.'}</p>
      <div class="linha-wrap">
        <button class="btn suave" data-acao="exportar">Exportar backup</button>
        <label class="btn">Importar arquivo<input type="file" accept="application/json,.json" data-acao-arquivo="importar" hidden></label>
        <button class="btn" data-acao="importarTexto">Colar backup</button>
      </div>
    </section>
    <section class="card">
      <h2 style="margin-bottom:6px">Ficha de treinos</h2>
      <p class="muted pequeno" style="margin-bottom:12px">Volta para a ficha original de 5 treinos. Seu histórico não é apagado.</p>
      <button class="btn perigo" data-acao="restaurarFicha">Restaurar ficha original</button>
    </section></div>`;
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
    D.config.paleta = d.paleta; D.config.modo = d.modo; D.config.nome = (d.nome || '').trim(); aplicarTema(); toast('Aparência salva 🎨');
  }
  salvar();
});

/* ----- Backup ----- */
async function exportar() {
  const texto = JSON.stringify(D, null, 1);
  const nome = `meutreino-backup-${hojeISO()}.json`;
  if (NO_ARTEFATO) {
    try {
      const dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename: nome, data: texto }); toast('Backup exportado 💾'); return; }
    } catch { /* recusado: mostra o texto */ }
    mostrarTextoBackup(texto);
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Backup exportado 💾');
  } catch { mostrarTextoBackup(texto); }
}
function mostrarTextoBackup(texto) {
  abrirModal({ titulo: 'Copie seu backup', campos: [{ name: 'txt', label: 'Guarde este texto em um lugar seguro', type: 'textarea', value: texto }], salvarTexto: 'Fechar', aoSalvar: () => true });
}
async function importarTexto(texto) {
  let d;
  try {
    d = JSON.parse(texto);
    if (!d || !Array.isArray(d.ficha) || !Array.isArray(d.sessoes)) throw new Error('formato');
  } catch { toast('Esse arquivo não parece um backup do Meu Treino'); return; }
  if (!(await confirmar('Importar este backup? Os dados atuais deste app serão substituídos.', 'Importar'))) return;
  carregar(d); aplicarTema(); salvar(); render(); toast('Backup importado ✅');
}

/* ---------- Ações ---------- */
const ACOES = {
  iniciar: (b) => iniciarTreino(b.dataset.id),
  abrirEx: (b) => {
    const i = Number(b.dataset.ei);
    estado.exAberto = estado.exAberto === i && b.classList.contains('ex-cab') ? -1 : i;
    render();
    $(`#ex-${i}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  checkSerie: (b) => {
    const ei = Number(b.dataset.ei);
    const si = Number(b.dataset.si);
    const e = D.sessaoAtiva.exercicios[ei];
    const s = e.series[si];
    let pular = false;
    if (!s.feito) {
      if (!s.kg) s.kg = s.kgAnt || e.series[si - 1]?.kg || '';
      if (!s.reps) s.reps = s.repsAnt || String(faixa(e.reps).max || '');
      s.feito = true;
      const tudo = D.sessaoAtiva.exercicios.every((x) => x.series.every((y) => y.feito));
      if (!tudo) iniciarTimer(Number(e.descanso) || 60);
      if (e.series.every((y) => y.feito)) {
        const prox = D.sessaoAtiva.exercicios.findIndex((x, i) => i > ei && !x.series.every((y) => y.feito));
        const qualquer = prox >= 0 ? prox : D.sessaoAtiva.exercicios.findIndex((x) => !x.series.every((y) => y.feito));
        estado.exAberto = qualquer >= 0 ? qualquer : -1;
        pular = qualquer >= 0;
      }
    } else s.feito = false;
    salvar();
    renderMantendoRolagem();
    if (pular) setTimeout(() => $(`#ex-${estado.exAberto}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 350);
  },
  addSerie: (b) => {
    const e = D.sessaoAtiva.exercicios[b.dataset.ei];
    const ult = e.series[e.series.length - 1];
    e.series.push({ kg: '', reps: '', feito: false, kgAnt: ult?.kg || ult?.kgAnt || '', repsAnt: ult?.reps || ult?.repsAnt || '' });
    salvar(); renderMantendoRolagem();
  },
  remSerie: (b) => {
    const e = D.sessaoAtiva.exercicios[b.dataset.ei];
    if (e.series.length > 1) e.series.pop();
    salvar(); renderMantendoRolagem();
  },
  timerMais: () => { if (timer) { timer.fim += 15000; timer.total += 15; tickTimer(); } },
  timerPular: () => { timer = null; $('#timer')?.remove(); $('#main').classList.remove('com-timer'); },
  finalizar: finalizarTreino,
  descartar: async () => {
    if (!(await confirmar('Descartar este treino? O que foi anotado nele será perdido.', 'Descartar'))) return;
    D.sessaoAtiva = null; timer = null; estado.exAberto = null; salvar(); location.hash = '#treinos';
  },
  novoTreino: () => editarTreino(null),
  editarTreino: (b) => editarTreino(b.dataset.id),
  novoEx: (b) => editarExercicio(b.dataset.id, null),
  editarEx: (b) => editarExercicio(b.dataset.id, Number(b.dataset.i)),
  moverEx: (b) => {
    const t = treinoPorId(b.dataset.id); const i = Number(b.dataset.i); const j = i + Number(b.dataset.d);
    if (j < 0 || j >= t.exercicios.length) return;
    [t.exercicios[i], t.exercicios[j]] = [t.exercicios[j], t.exercicios[i]];
    salvar(); renderMantendoRolagem();
  },
  novaAtividade: () => editarAtividade(null),
  editarAtividade: (b) => editarAtividade(b.dataset.id),
  agua: (b) => {
    const r = rota();
    const iso = (r.nome === 'diario' || r.nome === 'comida') ? estado.dataComida : hojeISO();
    const dia = diaComida(iso);
    dia.agua = Math.max(0, (dia.agua || 0) + Number(b.dataset.d));
    salvar(); renderMantendoRolagem();
    if (Number(b.dataset.d) > 0 && r.nome === 'hoje') toast(`💧 ${dia.agua} copo${dia.agua > 1 ? 's' : ''} hoje`);
  },
  diaComida: (b) => {
    const novo = somaDias(estado.dataComida, Number(b.dataset.d));
    if (novo > hojeISO()) return;
    estado.dataComida = novo; render();
  },
  novoAlimento: (b) => { if (rota().nome === 'hoje') estado.dataComida = hojeISO(); editarAlimento(null, b.dataset.r); },
  editarAlimento: (b) => editarAlimento(b.dataset.id),
  copiarOntem: () => {
    const ontem = D.comida[somaDias(estado.dataComida, -1)];
    const dia = diaComida(estado.dataComida);
    dia.itens = ontem.itens.map((i) => ({ ...i, id: uid() }));
    salvar(); render(); toast('Refeições copiadas 🍽️');
  },
  novoSono: () => editarSono(null),
  editarSono: (b) => editarSono(b.dataset.id),
  mesEvo: (b) => {
    const novo = somaMes(estado.mesEvo, Number(b.dataset.d));
    if (novo > hojeISO().slice(0, 7)) return;
    estado.mesEvo = novo; renderMantendoRolagem();
  },
  novoCorpo: editarCorpo,
  excluirSessao: async (b) => {
    if (!(await confirmar('Excluir este treino do histórico?', 'Excluir'))) return;
    D.sessoes = D.sessoes.filter((s) => s.id !== b.dataset.id); salvar(); render();
  },
  exportar,
  importarTexto: () => abrirModal({
    titulo: 'Colar backup', salvarTexto: 'Importar',
    campos: [{ name: 'txt', label: 'Cole aqui o texto do backup', type: 'textarea' }],
    aoSalvar: (d) => { fecharModal(); importarTexto(d.txt); return false; },
  }),
  restaurarFicha: async () => {
    if (!(await confirmar('Restaurar a ficha original? Suas alterações nos treinos serão perdidas (o histórico fica).', 'Restaurar'))) return;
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
  if (e.target.dataset.acaoSelect === 'exEvo') { estado.exEvo = e.target.value; renderMantendoRolagem(); }
});
window.addEventListener('storage', (e) => { if (e.key === CHAVE_MEUANO) aplicarTema(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarTema);

/* ---------- Início ---------- */
carregar();
aplicarTema();
render();
iniciarNuvem();
new MutationObserver(aplicarTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (!NO_ARTEFATO && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
