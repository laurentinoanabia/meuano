'use strict';
/* =========================================================
   Faculdade: períodos, disciplinas, horários, avaliações,
   notas, faltas, metas do período e CRA
   ========================================================= */

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const CORES_DISC = [
  { value: '#c4b0f0', label: '💜 Lilás' },
  { value: '#f4adc8', label: '🩷 Rosa' },
  { value: '#a7c6ef', label: '💙 Azul' },
  { value: '#9fd8b8', label: '💚 Verde' },
  { value: '#f5bf9f', label: '🧡 Pêssego' },
  { value: '#f0d88f', label: '💛 Amarelo' },
  { value: '#98dada', label: '🩵 Água' },
  { value: '#dab0ee', label: '🔮 Orquídea' },
];
const TIPOS_AVALIACAO = {
  prova: { e: '📝', t: 'Prova', agenda: 'prova' },
  trabalho: { e: '📚', t: 'Trabalho', agenda: 'trabalho' },
  seminario: { e: '🎤', t: 'Seminário / apresentação', agenda: 'apresentacao' },
  lista: { e: '🧮', t: 'Lista de exercícios', agenda: 'trabalho' },
  outro: { e: '📌', t: 'Outra', agenda: 'compromisso' },
};
// Regras padrão da UFPB (podem ser mudadas em "Regras de aprovação")
const REGRAS_PADRAO = { mediaAprovacao: 7, mediaMinFinal: 4, mediaFinal: 5, pesoMedia: 6, pesoFinal: 4, freqMin: 75 };

function faculdadePadrao() {
  return { curso: '', instituicao: '', periodoAtual: '', regras: { ...REGRAS_PADRAO }, periodos: [], disciplinas: [] };
}

/* ---------- Utilidades ---------- */
const fac = () => D.faculdade;
function fmtNota(v) {
  return v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
function temNota(v) { return v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v)); }
function semAcento(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

// Horários do SIGAA (UFPB): dia 2=seg ... 7=sáb; turno M/T/N; aulas de 1 h a partir das 7h, 13h e 19h.
const INICIO_TURNO = { M: 7, T: 13, N: 19 };
function lerCodigoSigaa(cod) {
  const m = String(cod).trim().toUpperCase().match(/^([2-7]+)([MTN])([1-6]+)$/);
  if (!m) return null;
  const slots = m[3].split('').map(Number).sort();
  const h = (n) => `${String(n).padStart(2, '0')}:00`;
  const ini = h(INICIO_TURNO[m[2]] + slots[0] - 1);
  const fim = h(INICIO_TURNO[m[2]] + slots[slots.length - 1]);
  return m[1].split('').map((d) => ({ dia: Number(d) - 1, ini, fim }));
}
// "35M45" (código do SIGAA), "Seg 08:00-10:00", "qua 8h às 10h", "sexta 14-16" (uma aula por linha)
function lerHorarios(texto) {
  const ok = [], erros = [];
  String(texto || '').split(/\n|;/).map((l) => l.trim()).filter(Boolean).forEach((linha) => {
    const sigaa = linha.split(/\s+/).every((t) => lerCodigoSigaa(t)) && linha.split(/\s+/).flatMap(lerCodigoSigaa);
    if (sigaa) { ok.push(...sigaa); return; }
    const n = semAcento(linha);
    const dia = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'].findIndex((d) => n.startsWith(d));
    const horas = [...n.matchAll(/(\d{1,2})\s*(?:[:h]\s*(\d{2}))?/g)].map((m) => `${m[1].padStart(2, '0')}:${m[2] || '00'}`).filter((h) => Number(h.slice(0, 2)) < 24);
    if (dia < 0 || horas.length < 2) { erros.push(linha); return; }
    ok.push({ dia, ini: horas[0], fim: horas[1] });
  });
  ok.sort((a, b) => a.dia - b.dia || a.ini.localeCompare(b.ini));
  return { ok, erros };
}
function textoHorarios(hs) {
  return (hs || []).map((h) => `${DIAS_ABREV[h.dia]} ${h.ini}-${h.fim}`).join('\n');
}
function resumoHorarios(hs) {
  return (hs || []).map((h) => `${DIAS_ABREV[h.dia]} ${h.ini}–${h.fim}`).join(' · ');
}

/* ---------- Períodos e disciplinas ---------- */
function periodoAtualFac() {
  const f = fac();
  return f.periodos.find((p) => p.id === f.periodoAtual) || f.periodos[f.periodos.length - 1] || null;
}
function periodo(id) { return fac().periodos.find((p) => p.id === id); }
function discsDoPeriodo(pid) { return fac().disciplinas.filter((d) => d.periodoId === pid); }
function disciplina(id) { return fac().disciplinas.find((d) => d.id === id); }

/* ---------- Notas ---------- */
function mediaParcial(d) {
  const com = (d.avaliacoes || []).filter((a) => temNota(a.nota));
  const pesos = soma(com.map((a) => ({ p: Number(a.peso) || 1 })), 'p');
  if (!pesos) return null;
  return com.reduce((s, a) => s + Number(a.nota) * (Number(a.peso) || 1), 0) / pesos;
}
function limiteFaltas(d) {
  return Math.floor((Number(d.cargaHoraria) || 0) * (1 - fac().regras.freqMin / 100));
}
// Nota que entra no histórico (CRA). null enquanto a disciplina não fecha.
function resultadoFinal(d) {
  if (d.trancada) return null;
  if (temNota(d.notaManual)) return Number(d.notaManual);
  const r = fac().regras;
  const avs = d.avaliacoes || [];
  const mp = mediaParcial(d);
  if (mp === null || avs.some((a) => !temNota(a.nota))) return null;
  if (mp >= r.mediaAprovacao || mp < r.mediaMinFinal) return mp;
  if (temNota(d.notaFinalProva)) return (r.pesoMedia * mp + r.pesoFinal * Number(d.notaFinalProva)) / (r.pesoMedia + r.pesoFinal);
  return null;
}
/**
 * Situação da disciplina: { t: texto, cor, dica }
 */
function situacao(d) {
  const r = fac().regras;
  const cinza = '#d9cdef', verde = '#9fd8b8', amarelo = '#f0d88f', vermelho = '#f4a3a3';
  if (d.trancada) return { t: '⏸️ Trancada', cor: cinza, dica: '' };
  const faltas = Number(d.faltas) || 0;
  const lim = limiteFaltas(d);
  if (lim && faltas > lim) return { t: '🚫 Reprovada por falta', cor: vermelho, dica: `Passou do limite de ${lim} h de falta.` };
  if (temNota(d.notaManual)) {
    const n = Number(d.notaManual);
    return n >= r.mediaFinal ? { t: '✅ Aprovada', cor: verde, dica: '' } : { t: '❌ Reprovada', cor: vermelho, dica: '' };
  }
  const avs = d.avaliacoes || [];
  const mp = mediaParcial(d);
  const pendentes = avs.filter((a) => !temNota(a.nota));
  if (!avs.length) return { t: '📖 Cursando', cor: cinza, dica: 'Cadastre as avaliações para acompanhar a média.' };
  if (pendentes.length) {
    const pesoFeito = soma(avs.filter((a) => temNota(a.nota)).map((a) => ({ p: Number(a.peso) || 1 })), 'p');
    const pesoFalta = soma(pendentes.map((a) => ({ p: Number(a.peso) || 1 })), 'p');
    const somaFeita = (mp || 0) * pesoFeito;
    const precisa = (r.mediaAprovacao * (pesoFeito + pesoFalta) - somaFeita) / pesoFalta;
    const precisaFinal = (r.mediaMinFinal * (pesoFeito + pesoFalta) - somaFeita) / pesoFalta;
    let dica;
    if (mp === null) dica = `Média ${fmtNota(r.mediaAprovacao)} em todas as avaliações garante a aprovação direta.`;
    else if (precisa <= 0) dica = '🎉 Você já garantiu a média para passar direto!';
    else if (precisa <= 10) dica = `Precisa de média <strong>${fmtNota(Math.ceil(precisa * 10) / 10)}</strong> no que falta para passar direto.`;
    else if (precisaFinal <= 10) dica = `Não dá mais para passar direto. Com média <strong>${fmtNota(Math.max(0, Math.ceil(precisaFinal * 10) / 10))}</strong> no que falta, você vai para a final.`;
    else dica = 'Converse com a professora ou o professor sobre recuperação.';
    return { t: '📖 Cursando', cor: mp !== null && mp < r.mediaAprovacao ? amarelo : '#c4b0f0', dica };
  }
  if (mp >= r.mediaAprovacao) return { t: '✅ Aprovada por média', cor: verde, dica: '' };
  if (mp < r.mediaMinFinal) return { t: '❌ Reprovada', cor: vermelho, dica: `A média ficou abaixo de ${fmtNota(r.mediaMinFinal)}.` };
  if (temNota(d.notaFinalProva)) {
    const mf = resultadoFinal(d);
    return mf >= r.mediaFinal
      ? { t: '✅ Aprovada na final', cor: verde, dica: `Média final ${fmtNota(mf)}.` }
      : { t: '❌ Reprovada na final', cor: vermelho, dica: `Média final ${fmtNota(mf)}.` };
  }
  const nf = (r.mediaFinal * (r.pesoMedia + r.pesoFinal) - r.pesoMedia * mp) / r.pesoFinal;
  return { t: '⚠️ Vai para a final', cor: amarelo, dica: `Precisa de <strong>${fmtNota(Math.ceil(nf * 10) / 10)}</strong> na prova final.` };
}
function cra(discs = fac().disciplinas) {
  const fechadas = discs.map((d) => ({ n: resultadoFinal(d), ch: Number(d.cargaHoraria) || 0 })).filter((x) => x.n !== null && x.ch > 0);
  const ch = soma(fechadas, 'ch');
  return ch ? { valor: fechadas.reduce((s, x) => s + x.n * x.ch, 0) / ch, ch, n: fechadas.length } : null;
}

/* ---------- Agenda ---------- */
function proximasAvaliacoes(pid) {
  const hoje = hojeISO();
  const out = [];
  (pid ? discsDoPeriodo(pid) : fac().disciplinas).forEach((d) => (d.avaliacoes || []).forEach((a) => {
    if (a.data && a.data >= hoje && !temNota(a.nota)) out.push({ a, d });
  }));
  return out.sort((x, y) => (x.a.data + (x.a.hora || '99')).localeCompare(y.a.data + (y.a.hora || '99')));
}
function aulasDoDia(iso, pid) {
  const dia = lerISO(iso).getDay();
  const out = [];
  (pid ? discsDoPeriodo(pid) : []).filter((d) => !d.trancada).forEach((d) => (d.horarios || []).forEach((h) => { if (h.dia === dia) out.push({ h, d }); }));
  return out.sort((x, y) => x.h.ini.localeCompare(y.h.ini));
}
function sincronizarAgenda(av, d) {
  const t = TIPOS_AVALIACAO[av.tipo] || TIPOS_AVALIACAO.outro;
  const existente = av.agendaId && D.agenda.find((e) => e.id === av.agendaId);
  if (!av.naAgenda || !av.data) {
    if (existente) D.agenda = D.agenda.filter((e) => e !== existente);
    av.agendaId = '';
    return;
  }
  const dados = { titulo: `${av.nome} · ${d.nome}`, tipo: t.agenda, data: av.data, hora: av.hora || '', local: d.sala || '' };
  if (existente) Object.assign(existente, dados);
  else {
    const e = { id: uid(), notas: '', feito: false, ...dados };
    D.agenda.push(e);
    av.agendaId = e.id;
  }
}
function removerDaAgenda(av) {
  if (av.agendaId) D.agenda = D.agenda.filter((e) => e.id !== av.agendaId);
}

/* ---------- Primeira carga: disciplinas de 2026.2 e 2026.1 (SIGAA) ---------- */
const SEMENTE_FACULDADE = 'fac-sigaa-2026-2b';
const MATERIAIS = 'https://github.com/laurentinoanabia/estudos_faculdadep2/tree/main/disciplinas/';
// [código, nome, cor, sala, horário SIGAA, professor, pasta de materiais, avaliações [nome, tipo, data, título na Agenda]]
const DISCIPLINAS_2026_2 = [
  ['PSAE00322', 'Estatística Econômica I', '#f4adc8', 'CCSA 05', '35M45', 'Prof. Dr. Adriano Paixão', 'estatistica',
    [['U1', 'prova'], ['U2', 'prova'], ['U3 · Prova', 'prova', '2026-12-10', 'Prova de Estatística']]],
  ['PSAE00323', 'História do Pensamento Econômico I', '#f5bf9f', 'CCSA 232', '6M2345', '', 'historia',
    [['U1', 'prova'], ['U2 · Prova', 'prova', '2026-12-04', 'Prova de História'], ['U3 · Apresentações', 'seminario', '2026-12-11', 'Apresentações de História']]],
  ['1501212', 'Introdução ao Estudo do Direito', '#a7c6ef', 'CCSA 231', '3T2345', '', 'direito',
    [['U1', 'prova'], ['U2', 'prova'], ['U3 · Prova', 'prova', '2026-12-04']]],
  ['PSAE00321', 'Matemática Aplicada à Economia I', '#c4b0f0', 'CCSA 232', '24M23', '', 'mape-1',
    [['U1', 'prova'], ['U2', 'prova'], ['U3 · Prova 3', 'prova', '2026-12-07', 'Prova de Cálculo 2']]],
  ['PSAE00267', 'Princípios de Macroeconomia', '#9fd8b8', 'CCSA 232', '24M45', 'Gabriela Bezerra', 'macroeconomia',
    [['U1 · Reposição', 'prova', '2026-12-09', 'Reposição de Macroeconomia'], ['U2', 'prova'], ['U3 · Prova 3', 'prova', '2026-12-07', 'Prova de Macroeconomia']]],
  ['PSAE00320', 'Técnicas de Pesquisa e Análise Econômica II', '#f0d88f', 'CCSA 232', '35M23', '', 'tpae-2',
    [['U1', 'trabalho'], ['U2', 'trabalho'], ['U3 · Apresentação final do projeto', 'seminario', '2026-12-10', '']]],
];
const DISCIPLINAS_2026_1 = [
  ['1103177', 'Cálculo Diferencial e Integral I'],
  ['1408125', 'História Econômica Geral'],
  ['PSAE00265', 'Princípios de Microeconomia'],
  ['PSAE00319', 'Técnicas de Pesquisa e Análise Econômica I'],
];
function novaDisciplinaBase(o) {
  return { id: uid(), codigo: '', professor: '', sala: '', cor: '#c4b0f0', cargaHoraria: 60, horasAula: 2, horarios: [], faltas: 0, notas: '', materiais: '',
    trancada: false, notaManual: null, notaFinalProva: null, avaliacoes: [], ...o };
}
function semearFaculdade() {
  if (!D.faculdade || typeof D.faculdade !== 'object') D.faculdade = faculdadePadrao();
  const f = D.faculdade;
  ['periodos', 'disciplinas'].forEach((k) => { if (!Array.isArray(f[k])) f[k] = []; });
  f.regras = { ...REGRAS_PADRAO, ...(f.regras || {}) };
  if (D.config.faculdadeSemeada === SEMENTE_FACULDADE) return;
  D.config.faculdadeSemeada = SEMENTE_FACULDADE;
  f.curso = f.curso || 'Ciências Econômicas';
  f.instituicao = f.instituicao || 'UFPB';
  // tira o período provisório da primeira versão (o que tem só História, Macroeconomia, Cálculo 2 e Estatística sem código)
  const PROVISORIAS = ['História', 'Macroeconomia', 'Cálculo 2', 'Estatística'];
  const metasAntigas = [];
  f.periodos.filter((p) => {
    const ds = discsDoPeriodo(p.id);
    return p.nome === '2º período' || (ds.length && ds.every((d) => !d.codigo && PROVISORIAS.includes(d.nome)));
  }).forEach((prov) => {
    metasAntigas.push(...(prov.metas || []));
    discsDoPeriodo(prov.id).forEach((d) => (d.avaliacoes || []).forEach((a) => { a.agendaId = ''; }));
    f.disciplinas = f.disciplinas.filter((d) => d.periodoId !== prov.id);
    f.periodos = f.periodos.filter((p) => p !== prov);
  });
  const acharPeriodo = (nome) => {
    let p = f.periodos.find((x) => x.nome.replace(/\D/g, '') === nome.replace(/\D/g, ''));
    if (!p) { p = { id: uid(), nome, inicio: '', fim: '', metas: [] }; f.periodos.push(p); }
    return p;
  };
  const p1 = acharPeriodo('2026.1');
  const p2 = acharPeriodo('2026.2');
  p2.metas = [...(p2.metas || []), ...metasAntigas.filter((m) => !(p2.metas || []).some((x) => x.texto === m.texto))];
  f.periodos.sort((a, b) => a.nome.localeCompare(b.nome));
  f.periodoAtual = p2.id;
  const existe = (pid, codigo, nome) => f.disciplinas.some((d) => d.periodoId === pid && (d.codigo === codigo || semAcento(d.nome) === semAcento(nome)));
  DISCIPLINAS_2026_1.forEach(([codigo, nome]) => {
    if (!existe(p1.id, codigo, nome)) f.disciplinas.push(novaDisciplinaBase({ periodoId: p1.id, codigo, nome, cor: '#d9cdef' }));
  });
  DISCIPLINAS_2026_2.forEach(([codigo, nome, cor, sala, sigaa, professor, pasta, avs]) => {
    if (existe(p2.id, codigo, nome)) return;
    const horarios = lerCodigoSigaa(sigaa) || [];
    const d = novaDisciplinaBase({ periodoId: p2.id, codigo, nome, cor, sala, professor, horarios, materiais: MATERIAIS + pasta,
      horasAula: horarios.length === 1 ? 4 : 2,
      notas: pasta === 'mape-1' ? 'Na Agenda aparece como Cálculo 2. Há materiais também em disciplinas/calculo-2.' : '' });
    d.avaliacoes = avs.map(([nome, tipo, data = '', tituloAgenda]) => {
      const e = tituloAgenda ? D.agenda.find((x) => x.titulo === tituloAgenda) : null;
      return { id: uid(), nome, tipo, data, hora: '', peso: 1, nota: null, naAgenda: !!e || tituloAgenda === '', agendaId: e ? e.id : '' };
    });
    d.avaliacoes.filter((a) => a.naAgenda && !a.agendaId && a.data).forEach((a) => sincronizarAgenda(a, d));
    f.disciplinas.push(d);
  });
  salvar();
}
// Notas do SIGAA embutidas na versão privada (artefato): aplica de novo sempre que o relatório mudar.
function hashTexto(t) {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return String(h);
}
function aplicarSigaaInicial() {
  if (typeof window === 'undefined' || !window.SIGAA_INICIAL) return;
  const h = hashTexto(window.SIGAA_INICIAL);
  if (D.config.sigaaAplicado === h) return;
  importarSigaa(window.SIGAA_INICIAL);
  D.config.sigaaAplicado = h;
  salvar();
}

/* ---------- Importar o "Relatório de notas" do SIGAA (copiar e colar) ---------- */
function numBR(t) {
  const v = Number(String(t).replace(',', '.'));
  return String(t).trim() !== '' && !Number.isNaN(v) ? v : null;
}
function lerRelatorioSigaa(texto) {
  const periodos = [];
  let atual = null;
  String(texto || '').split(/\r?\n/).forEach((linha) => {
    const per = linha.trim().match(/^(\d{4}\.\d)$/);
    if (per) { atual = { nome: per[1], disciplinas: [] }; periodos.push(atual); return; }
    const m = linha.match(/^\s*([A-Z]{0,6}\d{5,9})\s+(.+)$/);
    if (!m || !atual) return;
    const celulas = linha.split('\t').map((c) => c.trim());
    let nome, unidades, resultado, faltas, situacao;
    if (celulas.length >= 14) {
      nome = celulas[1];
      unidades = celulas.slice(2, 12).map(numBR);
      resultado = numBR(celulas[13]);
      faltas = numBR(celulas[14]) || 0;
      situacao = celulas[15] || '';
    } else {
      // Sem tabulação: o nome são as palavras até o primeiro número
      const toks = m[2].trim().split(/\s+/);
      const iNum = toks.findIndex((t) => /^(\d+([.,]\d+)?|--)$/.test(t));
      if (iNum < 0) return;
      nome = toks.slice(0, iNum).join(' ');
      const resto = toks.slice(iNum);
      situacao = /^[A-ZÇÃÕÉÍÓÚÂÊ ]+$/i.test(resto[resto.length - 1]) ? resto.pop() : '';
      faltas = numBR(resto.pop()) || 0;
      resultado = numBR(resto.pop());
      unidades = resto.map(numBR);
    }
    atual.disciplinas.push({ codigo: m[1], nome, unidades, resultado, faltas, situacao: situacao.toUpperCase() });
  });
  return periodos.filter((p) => p.disciplinas.length);
}
function tituloDisciplina(nome) {
  const menores = ['a', 'à', 'ao', 'de', 'do', 'da', 'dos', 'das', 'e'];
  return semAcento(nome) === semAcento(nome).toUpperCase() ? nome
    : String(nome).toLowerCase().split(' ').map((p, i) => (i && menores.includes(p) ? p : /^(i|ii|iii|iv)$/.test(p) ? p.toUpperCase() : maiuscula(p))).join(' ');
}
function importarSigaa(texto) {
  const f = fac();
  const lidos = lerRelatorioSigaa(texto);
  let nDisc = 0, nNotas = 0;
  lidos.forEach((lp) => {
    let p = f.periodos.find((x) => x.nome === lp.nome);
    if (!p) { p = { id: uid(), nome: lp.nome, inicio: '', fim: '', metas: [] }; f.periodos.push(p); }
    lp.disciplinas.forEach((ld) => {
      let d = f.disciplinas.find((x) => x.periodoId === p.id && (x.codigo === ld.codigo || semAcento(x.nome) === semAcento(ld.nome)));
      if (!d) { d = novaDisciplinaBase({ periodoId: p.id, codigo: ld.codigo, nome: tituloDisciplina(ld.nome) }); f.disciplinas.push(d); }
      nDisc++;
      d.codigo = d.codigo || ld.codigo;
      d.faltas = ld.faltas;
      d.trancada = /TRANC|CANCEL/.test(ld.situacao);
      if (/APROVADO|REPROVADO|DISPENSADO/.test(ld.situacao) && ld.resultado !== null) { d.notaManual = ld.resultado; nNotas++; return; }
      ld.unidades.forEach((v, i) => {
        if (v === null) return;
        const k = i + 1;
        let a = (d.avaliacoes || []).find((x) => new RegExp(`^(u|unidade)\\s*${k}\\b`, 'i').test(x.nome));
        if (!a) { a = { id: uid(), nome: `U${k}`, tipo: 'prova', data: '', hora: '', peso: 1, nota: null, naAgenda: false, agendaId: '' }; d.avaliacoes.push(a); }
        a.nota = v;
        nNotas++;
      });
    });
  });
  return { periodos: lidos.length, disciplinas: nDisc, notas: nNotas };
}
function abrirImportarSigaa() {
  const f = abrirModal('📥 Atualizar pelo SIGAA', `
    <p class="muted">No SIGAA, abra <strong>Ensino → Consultar minhas notas</strong>, selecione a página inteira (Ctrl+A), copie e cole aqui.
      As notas por unidade, as faltas e as disciplinas aprovadas são atualizadas. Nada sai do seu aparelho.</p>
    <textarea id="sigaa-texto" rows="9" placeholder="Cole aqui o Relatório de Notas do SIGAA" style="margin-top:12px"></textarea>
    <div class="form-acoes" style="margin-top:14px"><span class="espaco"></span>
      <button type="button" class="btn" data-fechar>Cancelar</button>
      <button type="button" class="btn primario" id="sigaa-ok">Atualizar</button></div>`);
  f.querySelector('#sigaa-ok').addEventListener('click', () => {
    const r = importarSigaa(f.querySelector('#sigaa-texto').value);
    if (!r.disciplinas) { toast('⚠️ Não encontrei disciplinas nesse texto. Copie a página “Relatório de notas” inteira.'); return; }
    salvar();
    fecharModal(f);
    renderizar();
    toast(`✅ ${r.disciplinas} disciplinas e ${r.notas} notas atualizadas`);
  });
}

/* ================= Página ================= */
estado.facAba = 'geral';

function chipSituacao(s) {
  return `<span class="chip" style="--cor:${s.cor}">${s.t}</span>`;
}

function itemAvaliacao(a, d, comDisc = false) {
  const t = TIPOS_AVALIACAO[a.tipo] || TIPOS_AVALIACAO.outro;
  const quando = a.data ? `${fmtData(a.data, { weekday: 'short', day: '2-digit', month: 'short' })}${a.hora ? ` · ${esc(a.hora)}` : ''}` : 'sem data';
  return `<li class="fac-av">
    <button type="button" class="fac-av-btn" data-acao="editarAvaliacao" data-disc="${d.id}" data-id="${a.id}" aria-label="Editar ${esc(a.nome)}">
      <span class="fac-av-nome">${t.e} ${esc(a.nome)}${comDisc ? ` · <span style="color:var(--primary-strong)">${esc(d.nome)}</span>` : ''}
        <small class="ag-info">${quando}${Number(a.peso) !== 1 ? ` · peso ${fmtNum(a.peso)}` : ''}${a.data && !temNota(a.nota) && a.data >= hojeISO() ? ` · ${contagemAgenda(a.data)}` : ''}</small></span>
      <span class="fac-nota ${temNota(a.nota) ? (Number(a.nota) >= fac().regras.mediaAprovacao ? 'boa' : 'baixa') : ''}">${fmtNota(a.nota)}</span>
    </button>
  </li>`;
}

function cardDisciplina(d) {
  const s = situacao(d);
  const mp = mediaParcial(d);
  const lim = limiteFaltas(d);
  const faltas = Number(d.faltas) || 0;
  const resta = Math.max(0, lim - faltas);
  const aulasResta = Math.floor(resta / (Number(d.horasAula) || 2));
  const info = [d.codigo ? esc(d.codigo) : '', d.professor ? `👩‍🏫 ${esc(d.professor)}` : '', d.sala ? `📍 ${esc(d.sala)}` : ''].filter(Boolean).join(' · ');
  return `<article class="card fac-disc" style="--cor:${d.cor || '#c4b0f0'}">
    <div class="card-topo">
      <h2>${esc(d.nome)}</h2>
      <div style="display:flex;gap:6px;align-items:center">${chipSituacao(s)}
        <button type="button" class="icon-btn mini" data-acao="editarDisciplina" data-id="${d.id}" aria-label="Editar disciplina">✎</button></div>
    </div>
    ${info ? `<p class="muted pequeno" style="margin:-6px 0 6px">${info}</p>` : ''}
    ${d.horarios?.length || d.materiais ? `<p class="muted pequeno" style="margin:0 0 10px">${d.horarios?.length ? `🕐 ${resumoHorarios(d.horarios)}` : ''}${d.materiais ? `${d.horarios?.length ? ' · ' : ''}<a href="${esc(d.materiais)}" target="_blank" rel="noopener">📂 materiais</a>` : ''}</p>` : ''}
    ${d.notas ? `<p class="muted pequeno" style="margin:-4px 0 10px">📝 ${esc(d.notas)}</p>` : ''}
    <div class="fac-linha">
      <div class="fac-media"><span class="fac-media-num">${temNota(d.notaManual) ? fmtNota(d.notaManual) : fmtNota(mp)}</span><span class="muted pequeno">${temNota(d.notaManual) ? 'nota final' : 'média parcial'}</span></div>
      <div style="flex:1;min-width:0">${barra(pct(temNota(d.notaManual) ? d.notaManual : mp || 0, 10), d.cor)}
        ${s.dica ? `<p class="pequeno" style="margin:6px 0 0">${s.dica}</p>` : ''}</div>
    </div>
    ${d.trancada || temNota(d.notaManual) ? '' : `<div class="fac-faltas">
      <div style="flex:1;min-width:0">
        <div class="pequeno"><strong>Faltas:</strong> ${fmtNum(faltas)} h de ${lim} h permitidas
          <span class="muted">· ${faltas > lim ? 'passou do limite' : `ainda pode ${aulasResta === 1 ? '1 aula' : `${aulasResta} aulas`}`}</span></div>
        <div class="barra fina ${faltas > lim * 0.8 ? 'excedeu' : 'cor'}" style="--cor:${d.cor}"><span style="width:${pct(faltas, lim || 1)}%"></span></div>
      </div>
      <button type="button" class="icon-btn mini" data-acao="falta" data-id="${d.id}" data-delta="-1" aria-label="Tirar uma falta">−</button>
      <button type="button" class="btn mini suave" data-acao="falta" data-id="${d.id}" data-delta="1" aria-label="Registrar falta de uma aula">+ falta</button>
    </div>`}
    ${(d.avaliacoes || []).length ? `<ul class="lista fac-avs">${[...d.avaliacoes].sort((a, b) => (a.data || '9').localeCompare(b.data || '9')).map((a) => itemAvaliacao(a, d)).join('')}</ul>` : ''}
    ${s.t === '⚠️ Vai para a final' || temNota(d.notaFinalProva) ? `<p class="pequeno" style="margin:10px 0 0"><strong>Prova final:</strong> ${fmtNota(d.notaFinalProva)} <button type="button" class="btn mini" data-acao="notaFinalProva" data-id="${d.id}">${temNota(d.notaFinalProva) ? 'Editar' : 'Lançar nota'}</button></p>` : ''}
    ${d.trancada || temNota(d.notaManual) ? '' : `<button type="button" class="btn mini suave" style="margin-top:12px" data-acao="novaAvaliacao" data-disc="${d.id}">+ Avaliação</button>`}
  </article>`;
}

function grade(p) {
  const discs = discsDoPeriodo(p.id).filter((d) => !d.trancada);
  const dias = [1, 2, 3, 4, 5, 6].filter((dia) => dia < 6 || discs.some((d) => (d.horarios || []).some((h) => h.dia === 6)));
  const hojeDia = new Date().getDay();
  if (!discs.some((d) => (d.horarios || []).length)) {
    return vazio('🗓️', 'Ainda não há horários. Edite uma disciplina e escreva os horários, um por linha (ex.: “Seg 08:00-10:00”).');
  }
  return `<section class="fac-grade">${dias.map((dia) => {
    const aulas = [];
    discs.forEach((d) => (d.horarios || []).forEach((h) => { if (h.dia === dia) aulas.push({ h, d }); }));
    aulas.sort((x, y) => x.h.ini.localeCompare(y.h.ini));
    return `<div class="card fac-dia ${dia === hojeDia ? 'hoje' : ''}">
      <h3>${DIAS_SEMANA[dia]}${dia === hojeDia ? ' <span class="chip">hoje</span>' : ''}</h3>
      ${aulas.length ? aulas.map(({ h, d }) => `<button type="button" class="fac-aula" style="--cor:${d.cor}" data-acao="editarDisciplina" data-id="${d.id}">
        <strong>${h.ini}–${h.fim}</strong><span>${esc(d.nome)}</span>${d.sala ? `<small>📍 ${esc(d.sala)}</small>` : ''}</button>`).join('') : '<p class="muted pequeno">Sem aulas</p>'}
    </div>`;
  }).join('')}</section>`;
}

function abaAvaliacoes(p) {
  const discs = discsDoPeriodo(p.id);
  const todas = [];
  discs.forEach((d) => (d.avaliacoes || []).forEach((a) => todas.push({ a, d })));
  const prox = proximasAvaliacoes(p.id);
  const naFrente = new Set(prox.map((x) => x.a));
  const resto = todas.filter((x) => !naFrente.has(x.a)).sort((x, y) => (y.a.data || '').localeCompare(x.a.data || ''));
  if (!todas.length) return vazio('📝', 'Nenhuma avaliação cadastrada neste período.', discs.length ? '<button class="btn primario" data-acao="novaAvaliacao">+ Avaliação</button>' : '');
  return `<section class="grid-2 ag-grade">
    <div class="card"><div class="card-topo"><h2>⏳ Pela frente</h2><button class="btn mini suave" data-acao="novaAvaliacao">+ Avaliação</button></div>
      ${prox.length ? `<ul class="lista fac-avs">${prox.map(({ a, d }) => itemAvaliacao(a, d, true)).join('')}</ul>` : '<p class="muted">Nada marcado. Respira 🌿</p>'}</div>
    <div class="card"><div class="card-topo"><h2>✅ Já feitas e notas</h2></div>
      ${resto.length ? `<ul class="lista fac-avs">${resto.map(({ a, d }) => itemAvaliacao(a, d, true)).join('')}</ul>` : '<p class="muted">As avaliações aparecem aqui depois da data ou quando você lança a nota.</p>'}</div>
  </section>`;
}

function abaHistorico() {
  const f = fac();
  const geral = cra();
  const r = f.regras;
  return `
    <div class="dica"><strong>🧮 CRA estimado:</strong> ${geral ? `<strong>${fmtNota(geral.valor)}</strong> em ${geral.n} ${geral.n === 1 ? 'disciplina' : 'disciplinas'} (${geral.ch} h)` : 'aparece quando alguma disciplina fecha a nota.'}<br>
      <span class="pequeno">É a média das notas finais ponderada pela carga horária, como o SIGAA calcula. Use para acompanhar; o oficial é o do SIGAA.</span></div>
    ${f.periodos.slice().reverse().map((p) => {
      const discs = discsDoPeriodo(p.id);
      const c = cra(discs);
      return `<section class="card secao">
        <div class="card-topo"><h2>🎓 ${esc(p.nome)}${p.id === f.periodoAtual ? ' <span class="chip">atual</span>' : ''}</h2>
          <div style="display:flex;gap:6px;align-items:center"><span class="chip" style="--cor:#c4b0f0">média ${c ? fmtNota(c.valor) : '—'}</span>
          <button type="button" class="icon-btn mini" data-acao="editarPeriodo" data-id="${p.id}" aria-label="Editar período">✎</button></div></div>
        ${discs.length ? `<div class="rolagem-x"><table class="fac-tabela">
          <thead><tr><th>Disciplina</th><th>CH</th><th>Nota</th><th>Situação</th></tr></thead>
          <tbody>${discs.map((d) => `<tr><td><button type="button" class="link-btn" data-acao="editarDisciplina" data-id="${d.id}"><i class="fac-bolinha" style="background:${d.cor}"></i>${esc(d.nome)}</button></td>
            <td>${d.cargaHoraria || '—'} h</td><td><strong>${fmtNota(resultadoFinal(d) ?? mediaParcial(d))}</strong></td><td>${chipSituacao(situacao(d))}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="muted">Sem disciplinas.</p>'}
      </section>`;
    }).join('')}
    <section class="card secao">
      <div class="card-topo"><h2>⚖️ Regras de aprovação</h2><button class="btn mini" data-acao="regrasFac">Editar</button></div>
      <p class="pequeno">Passa direto com média <strong>${fmtNota(r.mediaAprovacao)}</strong>. Com média entre ${fmtNota(r.mediaMinFinal)} e ${fmtNota(r.mediaAprovacao)}, vai para a final e passa se (${r.pesoMedia} × média + ${r.pesoFinal} × final) ÷ ${r.pesoMedia + r.pesoFinal} for pelo menos <strong>${fmtNota(r.mediaFinal)}</strong>. Precisa de <strong>${r.freqMin}%</strong> de frequência.</p>
    </section>`;
}

VIEWS.faculdade = () => {
  const f = fac();
  const p = periodoAtualFac();
  const titulo = [f.curso, f.instituicao].filter(Boolean).map(esc).join(' · ');
  const acoes = `<button class="btn" data-acao="importarSigaa">📥 SIGAA</button><button class="btn" data-acao="novoPeriodo">+ Período</button><button class="btn primario" data-acao="novaDisciplina" ${p ? '' : 'disabled'}>+ Disciplina</button>`;
  if (!p) {
    return `${cabecalho('🎓 Faculdade', titulo || 'Disciplinas, horários, provas, notas e faltas.', acoes)}
      ${vazio('🎓', 'Comece criando o período que você está cursando (ex.: 2027.1).', '<button class="btn primario" data-acao="novoPeriodo">+ Criar período</button>')}`;
  }
  const discs = discsDoPeriodo(p.id);
  const ativas = discs.filter((d) => !d.trancada);
  const medias = ativas.map((d) => (temNota(d.notaManual) ? Number(d.notaManual) : mediaParcial(d))).filter((v) => v !== null);
  const prox = proximasAvaliacoes(p.id);
  const geral = cra();
  const hoje = hojeISO();
  const aulasHoje = aulasDoDia(hoje, p.id);
  const metas = p.metas || [];
  const seletor = f.periodos.length > 1 ? `<select class="fac-seletor" data-mudar="facPeriodo" aria-label="Escolher período">${f.periodos.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>` : '';
  let corpo;
  if (estado.facAba === 'horarios') corpo = grade(p);
  else if (estado.facAba === 'avaliacoes') corpo = abaAvaliacoes(p);
  else if (estado.facAba === 'historico') corpo = abaHistorico();
  else {
    corpo = `
      ${aulasHoje.length ? `<div class="dica"><strong>📚 Aulas de hoje:</strong> ${aulasHoje.map(({ h, d }) => `${h.ini} ${esc(d.nome)}${d.sala ? ` (${esc(d.sala)})` : ''}`).join(' · ')}</div>` : ''}
      ${discs.length ? `<section class="grid-2 ag-grade">${discs.map(cardDisciplina).join('')}</section>`
        : vazio('📚', 'Nenhuma disciplina neste período ainda.', '<button class="btn primario" data-acao="novaDisciplina">+ Adicionar disciplina</button>')}
      <section class="card secao">
        <div class="card-topo"><h2>🎯 Metas do período</h2><span class="muted pequeno">${metas.filter((m) => m.feito).length} de ${metas.length}</span></div>
        ${metas.length ? `<ul class="lista">${metas.map((m) => `<li class="${m.feito ? 'feito' : ''}">
          <label class="check"><input type="checkbox" data-mudar="facMeta" data-id="${m.id}" ${m.feito ? 'checked' : ''}><span>${esc(m.texto)}</span></label>
          <button type="button" class="icon-btn mini" data-acao="removerFacMeta" data-id="${m.id}" aria-label="Remover">✕</button></li>`).join('')}</ul>`
          : '<p class="muted">Ex.: fechar o período com CRA acima de 8, não perder nenhuma prova, entrar num projeto de extensão.</p>'}
        <form class="inline-form" data-form="facMeta">
          <input name="texto" placeholder="Adicionar meta do período…" maxlength="160" required aria-label="Nova meta do período">
          <button class="btn primario" aria-label="Adicionar">+</button>
        </form>
      </section>`;
  }
  return `
    ${cabecalho(`🎓 Faculdade`, `${titulo ? `${titulo} · ` : ''}${esc(p.nome)}`, `${seletor}${acoes}`)}
    <section class="stats">
      ${stat('📚', ativas.length, ativas.length === 1 ? 'disciplina no período' : 'disciplinas no período')}
      ${stat('📊', medias.length ? fmtNota(medias.reduce((s, v) => s + v, 0) / medias.length) : '—', 'média do período até agora')}
      ${stat('⏳', prox.length ? contagemAgenda(prox[0].a.data) : '—', prox.length ? `próxima: ${esc(prox[0].a.nome)} de ${esc(prox[0].d.nome)}` : 'nenhuma avaliação marcada')}
      ${stat('🧮', geral ? fmtNota(geral.valor) : '—', 'CRA estimado')}
    </section>
    <div style="margin-bottom:18px">${abas('facAba', [['geral', '📚 Disciplinas'], ['horarios', '🗓️ Horários'], ['avaliacoes', '📝 Avaliações'], ['historico', '🧮 Histórico']])}</div>
    ${corpo}`;
};

/* Cartão para o Início */
function cardFaculdadeInicio() {
  const p = periodoAtualFac();
  if (!p) return '';
  const hoje = hojeISO();
  const aulas = aulasDoDia(hoje, p.id);
  const prox = proximasAvaliacoes(p.id).filter(({ a }) => diasAte(a.data) <= 14).slice(0, 3);
  if (!aulas.length && !prox.length) return '';
  return `<section class="card" style="margin-bottom:18px">
    <div class="card-topo"><h2>🎓 Faculdade</h2><a href="#faculdade" class="pequeno">ver faculdade</a></div>
    ${aulas.length ? `<p class="pequeno" style="margin:0 0 10px"><strong>Aulas de hoje:</strong> ${aulas.map(({ h, d }) => `${h.ini} ${esc(d.nome)}`).join(' · ')}</p>` : ''}
    ${prox.length ? `<ul class="lista fac-avs">${prox.map(({ a, d }) => itemAvaliacao(a, d, true)).join('')}</ul>` : ''}
  </section>`;
}

/* ================= Formulários ================= */
function abrirPeriodo(p) {
  formModal({
    titulo: p ? 'Editar período' : '🎓 Novo período',
    campos: [
      { name: 'nome', label: 'Nome do período', required: true, full: true, placeholder: 'Ex.: 2027.1 ou 3º período' },
      { name: 'inicio', label: 'Começa em', type: 'date' },
      { name: 'fim', label: 'Termina em', type: 'date' },
      { name: 'atual', label: 'É o período que estou cursando agora', type: 'checkbox', full: true, padrao: !p },
    ],
    valores: p ? { ...p, atual: fac().periodoAtual === p.id } : {},
    aoSalvar: (x) => {
      const { atual, ...dados } = x;
      let alvo = p;
      if (p) Object.assign(p, dados);
      else { alvo = { id: uid(), metas: [], ...dados }; fac().periodos.push(alvo); }
      if (atual) fac().periodoAtual = alvo.id;
    },
    aoExcluir: p ? () => {
      discsDoPeriodo(p.id).forEach((d) => (d.avaliacoes || []).forEach(removerDaAgenda));
      fac().disciplinas = fac().disciplinas.filter((d) => d.periodoId !== p.id);
      fac().periodos = fac().periodos.filter((x) => x !== p);
      if (fac().periodoAtual === p.id) fac().periodoAtual = fac().periodos[fac().periodos.length - 1]?.id || '';
    } : null,
  });
}

function abrirDisciplina(d) {
  const p = periodoAtualFac();
  const usadas = discsDoPeriodo(p?.id).map((x) => x.cor);
  const corLivre = (CORES_DISC.find((c) => !usadas.includes(c.value)) || CORES_DISC[0]).value;
  formModal({
    titulo: d ? 'Editar disciplina' : '📚 Nova disciplina',
    campos: [
      { name: 'nome', label: 'Disciplina', required: true, full: true, placeholder: 'Ex.: Microeconomia I' },
      { name: 'periodoId', label: 'Período', type: 'select', padrao: p?.id, options: fac().periodos.map((x) => ({ value: x.id, label: x.nome })) },
      { name: 'cor', label: 'Cor', type: 'select', padrao: corLivre, options: CORES_DISC },
      { name: 'professor', label: 'Professor(a)' },
      { name: 'sala', label: 'Sala', placeholder: 'Ex.: CCSA, sala 204' },
      { name: 'codigo', label: 'Código (SIGAA)', placeholder: 'Ex.: 1501234' },
      { name: 'cargaHoraria', label: 'Carga horária (h)', type: 'number', min: 0, step: 1, padrao: 60, dica: 'Usada para o limite de faltas e o CRA.' },
      { name: 'horasAula', label: 'Horas de cada aula', type: 'number', min: 0.5, step: 0.5, padrao: 2, dica: 'Quanto soma cada toque em “+ falta”.' },
      { name: 'horariosTexto', label: 'Horários (um por linha)', type: 'textarea', rows: 3, placeholder: '35M45 (como no SIGAA)\nou Seg 08:00-10:00', dica: 'Aceita o código do SIGAA (35M45 = ter e qui, 10h às 12h).' },
      { name: 'materiais', label: 'Link dos materiais', full: true, placeholder: 'https://…' },
      { name: 'notaManual', label: 'Nota final (se já terminou)', type: 'number', min: 0, max: 10, step: 0.1, dica: 'Para disciplinas de períodos passados. Deixe vazio enquanto estiver cursando.' },
      { name: 'trancada', label: 'Trancada (não conta no CRA)', type: 'checkbox', full: true },
      { name: 'notas', label: 'Anotações', type: 'textarea', full: true, rows: 2, placeholder: 'Bibliografia, critérios da professora, monitoria…' },
    ],
    valores: d ? { ...d, horariosTexto: textoHorarios(d.horarios) } : {},
    aoSalvar: (x) => {
      const { ok, erros } = lerHorarios(x.horariosTexto);
      if (erros.length) { toast(`Não entendi o horário “${esc(erros[0])}”. Use, por exemplo, “Seg 08:00-10:00”.`); return false; }
      const { horariosTexto, ...dados } = x;
      dados.horarios = ok;
      dados.cargaHoraria = dados.cargaHoraria || 0;
      dados.horasAula = dados.horasAula || 2;
      if (d) {
        Object.assign(d, dados);
        (d.avaliacoes || []).forEach((a) => { if (a.agendaId) sincronizarAgenda(a, d); });
      } else fac().disciplinas.push({ id: uid(), faltas: 0, avaliacoes: [], notaFinalProva: null, ...dados });
    },
    aoExcluir: d ? () => {
      (d.avaliacoes || []).forEach(removerDaAgenda);
      fac().disciplinas = fac().disciplinas.filter((y) => y !== d);
    } : null,
  });
}

function abrirAvaliacao(d, a) {
  const p = periodoAtualFac();
  const opcoesDisc = discsDoPeriodo(p?.id).filter((x) => !x.trancada).map((x) => ({ value: x.id, label: x.nome }));
  if (!d && !opcoesDisc.length) { toast('Cadastre uma disciplina primeiro'); return; }
  formModal({
    titulo: a ? 'Editar avaliação' : '📝 Nova avaliação',
    campos: [
      ...(d ? [] : [{ name: 'discId', label: 'Disciplina', type: 'select', full: true, options: opcoesDisc }]),
      { name: 'nome', label: 'Nome', required: true, placeholder: 'Ex.: 1ª prova' },
      { name: 'tipo', label: 'Tipo', type: 'select', padrao: 'prova', options: Object.entries(TIPOS_AVALIACAO).map(([v, t]) => ({ value: v, label: `${t.e} ${t.t}` })) },
      { name: 'data', label: 'Dia', type: 'date' },
      { name: 'hora', label: 'Horário', type: 'time' },
      { name: 'peso', label: 'Peso', type: 'number', min: 0, step: 'any', padrao: 1 },
      { name: 'nota', label: 'Nota (0 a 10)', type: 'number', min: 0, max: 10, step: 0.1, dica: 'Deixe vazio até sair a nota.' },
      { name: 'naAgenda', label: '📅 Mostrar na Agenda', type: 'checkbox', full: true, padrao: true },
    ],
    valores: a || {},
    aoSalvar: (x) => {
      const disc = d || disciplina(x.discId);
      if (!disc) return false;
      const { discId, ...dados } = x;
      dados.peso = dados.peso || 1;
      const tinhaNota = !!a && temNota(a.nota);
      let av = a;
      if (a) Object.assign(a, dados);
      else { av = { id: uid(), agendaId: '', ...dados }; disc.avaliacoes = disc.avaliacoes || []; disc.avaliacoes.push(av); }
      sincronizarAgenda(av, disc);
      if (temNota(av.nota) && !tinhaNota) {
        setTimeout(() => toast(Number(av.nota) >= fac().regras.mediaAprovacao ? `🎉 ${fmtNota(av.nota)} em ${esc(av.nome)}!` : `📝 Nota lançada: ${fmtNota(av.nota)}`), 50);
      }
    },
    aoExcluir: a ? () => {
      removerDaAgenda(a);
      d.avaliacoes = d.avaliacoes.filter((y) => y !== a);
    } : null,
  });
}

function abrirRegrasFac() {
  formModal({
    titulo: '⚖️ Regras de aprovação',
    intro: 'Já vem com as regras da UFPB. Mude só se o seu curso ou professor usar outras.',
    campos: [
      { name: 'mediaAprovacao', label: 'Média para passar direto', type: 'number', min: 0, max: 10, step: 0.1 },
      { name: 'mediaMinFinal', label: 'Média mínima para ir à final', type: 'number', min: 0, max: 10, step: 0.1 },
      { name: 'mediaFinal', label: 'Média final para passar', type: 'number', min: 0, max: 10, step: 0.1 },
      { name: 'freqMin', label: 'Frequência mínima (%)', type: 'number', min: 0, max: 100, step: 1 },
      { name: 'pesoMedia', label: 'Peso da média na final', type: 'number', min: 0, step: 'any' },
      { name: 'pesoFinal', label: 'Peso da prova final', type: 'number', min: 0, step: 'any' },
    ],
    valores: fac().regras,
    aoSalvar: (x) => {
      if (!(x.pesoMedia + x.pesoFinal > 0)) { toast('Os pesos precisam somar mais que zero'); return false; }
      Object.keys(REGRAS_PADRAO).forEach((k) => { fac().regras[k] = x[k] ?? REGRAS_PADRAO[k]; });
    },
  });
}

function abrirNotaFinalProva(d) {
  formModal({
    titulo: `Prova final · ${esc(d.nome)}`,
    campos: [{ name: 'notaFinalProva', label: 'Nota da prova final (0 a 10)', type: 'number', min: 0, max: 10, step: 0.1 }],
    valores: d,
    aoSalvar: (x) => { d.notaFinalProva = x.notaFinalProva; },
  });
}

/* ---------- Ações, mudanças e formulários inline (usados pelo app.js) ---------- */
const ACOES_FAC = {
  novoPeriodo: () => abrirPeriodo(null),
  editarPeriodo: (ds) => abrirPeriodo(periodo(ds.id)),
  novaDisciplina: () => abrirDisciplina(null),
  editarDisciplina: (ds) => abrirDisciplina(disciplina(ds.id)),
  novaAvaliacao: (ds) => abrirAvaliacao(ds.disc ? disciplina(ds.disc) : null, null),
  editarAvaliacao: (ds) => {
    const d = disciplina(ds.disc);
    const a = d && d.avaliacoes.find((x) => x.id === ds.id);
    if (a) abrirAvaliacao(d, a);
  },
  notaFinalProva: (ds) => abrirNotaFinalProva(disciplina(ds.id)),
  regrasFac: () => abrirRegrasFac(),
  importarSigaa: () => abrirImportarSigaa(),
  falta: (ds) => {
    const d = disciplina(ds.id);
    if (!d) return;
    const passo = Number(d.horasAula) || 2;
    const antes = Number(d.faltas) || 0;
    d.faltas = Math.max(0, antes + Number(ds.delta) * passo);
    mudou();
    const lim = limiteFaltas(d);
    if (Number(ds.delta) > 0) {
      if (d.faltas > lim) toast(`🚫 ${esc(d.nome)} passou do limite de faltas`);
      else if (lim - d.faltas < passo * 2) toast(`⚠️ Atenção: em ${esc(d.nome)} você só pode faltar mais ${Math.floor((lim - d.faltas) / passo)} aula(s)`);
      else toast(`Falta registrada em ${esc(d.nome)}`);
    }
  },
  removerFacMeta: (ds) => {
    const p = periodoAtualFac();
    if (!p) return;
    p.metas = (p.metas || []).filter((m) => m.id !== ds.id);
    mudou();
  },
};
const MUDANCAS_FAC = {
  facPeriodo: (el) => { fac().periodoAtual = el.value; mudou(); },
  facMeta: (el) => {
    const p = periodoAtualFac();
    const m = p && (p.metas || []).find((x) => x.id === el.dataset.id);
    if (!m) return;
    m.feito = el.checked;
    mudou();
    if (m.feito) toast('🎓 Meta do período concluída!');
  },
};
const FORMS_FAC = {
  facMeta: (form) => {
    const texto = form.elements.texto.value.trim();
    const p = periodoAtualFac();
    if (!texto || !p) return;
    p.metas = p.metas || [];
    p.metas.push({ id: uid(), texto, feito: false });
    mudou();
    setTimeout(() => $('[data-form="facMeta"] input')?.focus());
  },
};
