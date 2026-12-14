'use strict';
/* =========================================================
   Sala de Ações (UFPB) · Setor Básico: carteira, boletins,
   rotina do líder, notícias e estudos
   ========================================================= */

const STATUS_BOLETIM = [
  { value: '—', label: '— não iniciado', cor: '#e6dcf6' },
  { value: 'rascunho', label: '✏️ rascunho', cor: '#f0d88f' },
  { value: 'revisão', label: '🔍 revisão', cor: '#f5bf9f' },
  { value: 'enviado', label: '📤 enviado', cor: '#a7c6ef' },
  { value: 'publicado', label: '✅ publicado', cor: '#9fd8b8' },
];
const ROTINA_SEMANA = [
  ['seg', 'Segunda', 'Distribuir notícias e eventos da semana; conferir agenda de resultados e AGEs'],
  ['meio', 'Durante a semana', 'Registrar as notícias relevantes no Monitor e na ficha de cada empresa'],
  ['sex', 'Sexta, depois do fechamento', 'Monitor atualizado → exportar a aba BASICO → rascunho do boletim semanal'],
  ['fds', 'Fim de semana', 'Fechar e publicar o boletim setorial semanal'],
];
const TEMPORADA = [
  ['Antes', 'Montar a agenda de divulgações das 20 empresas e dividir entre os analistas'],
  ['No dia', 'Baixar release, ITR e apresentação; anotar a reação da ação no pregão seguinte'],
  ['Até 2 semanas', 'Boletim executivo de cada empresa (1 página A4)'],
  ['Revisão do líder', 'Checklist do boletim e coerência entre empresas do mesmo subsetor'],
  ['Envio', 'Mandar ao coordenador e atualizar o painel'],
];
const REPO_SALA = 'https://github.com/laurentinoanabia/sala_de_acoes';
const LINKS_SALA = [
  ['📉', 'Análise técnica', 'https://laurentinoanabia.github.io/Sala_de_acoes/analise-tecnica/'],
  ['📁', 'Repositório da Sala de Ações', REPO_SALA],
  ['📋', 'Painel do Setor Básico', `${REPO_SALA}/blob/main/carteira/painel.md`],
  ['📰', 'Como fazer o Boletim Executivo', `${REPO_SALA}/blob/main/docs/boletim-executivo.md`],
  ['🗞️', 'Como fazer o Boletim Semanal', `${REPO_SALA}/blob/main/docs/boletim-semanal.md`],
  ['🧭', 'Rotina do líder', `${REPO_SALA}/blob/main/docs/rotina-do-lider.md`],
  ['🧮', 'Indicadores: fórmulas e armadilhas', `${REPO_SALA}/blob/main/docs/indicadores.md`],
  ['🌲', 'Klabin × Suzano: análise de relatórios e índices', 'https://claude.ai/artifact/5xxCV88inrqBgVxLb2Bojn'],
  ['🌲', 'Klabin × Suzano: plano de negócios', 'https://claude.ai/artifact/HWeozkFeNwJeMzyFCEDq6S'],
  ['🎤', 'Roteiro de falas: Suzano e Klabin', 'https://claude.ai/artifact/6QSsnSSheAFkfkJ29c9CQg'],
  ['📄', 'Plano de negócios da Klabin', 'https://claude.ai/artifact/8GJabcCxza7jXzia2oxmYE'],
  ['🏥', 'Setor de saúde na B3', 'https://claude.ai/artifact/UFPL1SdVvEp3LHqHJBCaKF'],
];
const INDICADORES_RAPIDOS = [
  ['P/L', 'Preço ÷ LPA', 'menor, melhor'],
  ['P/VPA', 'Preço ÷ VPA', 'menor, melhor'],
  ['Dividend Yield', 'DPA ÷ Preço', 'maior, melhor'],
  ['Pay Out', '(Dividendos + JCP) ÷ Lucro líquido', 'acima de 100%: investigar'],
  ['ROE', 'Lucro líquido ÷ PL', 'maior, melhor'],
  ['Margem EBITDA', 'EBITDA ÷ Receita líquida', 'maior, melhor'],
  ['Alavancagem', 'Dívida líquida ÷ EBITDA 12m', 'menor, melhor'],
  ['Liquidez corrente', 'AC ÷ PC', 'maior, melhor'],
  ['PSR', 'Preço ÷ (Receita ÷ nº de ações)', 'útil com lucro ou PL negativos'],
];
const DICAS_SALA = [
  'Índice sem comparação não é bom nem ruim: compare com os pares do subsetor (Klabin × Suzano, Sabesp × Copasa, Gerdau × Usiminas × CSN).',
  'Lucro ou PL negativos: calcule, mas não leia pela regra “maior/menor, melhor” (caso Braskem).',
  'Units (KLBN11): use o total de ações, não de units. ON + PN: some as quantidades.',
  'Mostre o ajustado e o reportado; cada número com fonte na nota da tabela.',
  'A Indicação termina com “Exercício acadêmico, sem recomendação de investimento.”',
];
const ACOES_INICIAIS = [
  ["VALE3", "Vale", "Mineração & Siderurgia", 72.38, 58.73, "2026-11-26", "Eu (provisório)", "3T26 (29/10)", "revisão", "lucro −53% a/a; minério US$ 85/t; conferir lucro 2025", "https://vale.com/pt/investidores"],
  ["BRAP4", "Bradespar", "Mineração & Siderurgia", 20.08, 16.88, "2026-11-26", "Eu (provisório)", "3T26 (12/11)", "revisão", "lucro −61% a/a; R$ 321 mi em proventos (pagos em 23/11); 2T26 de R$ 252 mi (Quartr) a conferir no ITR; fato relevante de 30/11", ""],
  ["CMIN3", "CSN Mineração", "Mineração & Siderurgia", 5.3, 5.07, "2026-11-26", "Eu (provisório)", "3T26 (12/11)", "revisão", "prejuízo de R$ 356 mi (arbitragem); C1 US$ 26/t; conferir provisão e guidance", "https://ri.csnmineracao.com.br"],
  ["CSNA3", "CSN", "Mineração & Siderurgia", 8.7, 3.74, "2026-11-26", "Eu (provisório)", "3T26 (12/11)", "revisão", "prejuízo de R$ 1,25 bi; alavancagem 4,23x; venda da CSN Cimentos e SWT; conferir EBITDA e dívida", "https://ri.csn.com.br"],
  ["GGBR4", "Gerdau", "Mineração & Siderurgia", 20.51, 26.5, "2026-11-26", "Eu (provisório)", "3T26 (26/10)", "revisão", "EBITDA +38% (EUA = 76%); DL/EBITDA 0,58x; capex 2027 R$ 4,2 bi; conferir lucro reportado", "https://ri.gerdau.com"],
  ["GOAU4", "Gerdau Metalúrgica", "Mineração & Siderurgia", 8.91, 11.94, "2026-11-26", "Eu (provisório)", "3T26 (26/10)", "revisão", "holding da Gerdau; R$ 0,16/ação (16/12); faltam lucro atribuído e dívida da holding", "https://ri.gerdau.com"],
  ["USIM5", "Usiminas", "Mineração & Siderurgia", 5.98, 5.15, "2026-11-26", "Eu (provisório)", "3T26 (30/10)", "revisão", "lucro de R$ 243 mi (−43% t/t); caixa líquido; 4T26 mais fraco; conferir capex e FCL", "https://ri.usiminas.com"],
  ["PETR3", "Petrobras ON", "Petróleo & Gás", 32.3, 49.09, "2026-11-26", "Eu (provisório)", "3T26 (10/11)", "revisão", "mesma base da PETR4; R$ 1,19/ação ON (data-com 21/12)", "https://www.investidorpetrobras.com.br"],
  ["PETR4", "Petrobras PN", "Petróleo & Gás", 30.71, 43.19, "2026-11-26", "Eu (provisório)", "3T26 (10/11)", "revisão", "lucro R$ 39,75 bi (abaixo do consenso); R$ 15,3 bi em dividendos; guidance elevado", "https://www.investidorpetrobras.com.br"],
  ["PRIO3", "PRIO", "Petróleo & Gás", 41.76, 62.45, "2026-11-26", "Eu (provisório)", "3T26 (04/11)", "revisão", "produção 191,6 mil boe/d (+117%); lifting US$ 7,9; DL/EBITDA 1,1x; conferir lucro e capex", "https://ri.prio3.com.br"],
  ["BRAV3", "Brava Energia", "Petróleo & Gás", 16.67, 13.24, "2026-11-26", "Eu (provisório)", "3T26 (09/11)", "revisão", "prejuízo de R$ 156 mi (hedge); FCL negativo; falha em Atlanta em outubro", ""],
  ["RECV3", "PetroReconcavo", "Petróleo & Gás", 11.01, 10.58, "2026-11-26", "Eu (provisório)", "3T26 (05/11)", "revisão", "lucro +94% por derivativos; produção −10% a/a; R$ 100 mi em proventos em dezembro", "https://ri.petroreconcavo.com.br"],
  ["UGPA3", "Ultrapar", "Distribuição de Combustíveis", 20.97, 32.92, "2026-11-26", "Eu (provisório)", "3T26 (11/11)", "revisão", "lucro R$ 2,7 bi com R$ 1,55 bi de créditos fiscais; R$ 1,00/ação em 03/12", "https://ri.ultra.com.br"],
  ["VBBR3", "Vibra", "Distribuição de Combustíveis", 25.76, 35.2, "2026-11-26", "Eu (provisório)", "3T26 (04/11)", "revisão", "margem R$ 381/m³ (conjuntural); lucro R$ 2,46 bi; DL/EBITDA 1,0x", "https://ri.vibraenergia.com.br"],
  ["CSAN3", "Cosan", "Holding", 5.25, 3.84, "2026-11-26", "Eu (provisório)", "3T26 (13/11/2026)", "revisão", "lucro R$ 190 mi; dívida holding R$ 9,5 bi (−48%); troca de CEO", "https://ri.cosan.com.br"],
  ["BRKM5", "Braskem", "Química", 7.75, 2.17, "2026-11-26", "Eu (provisório)", "3T26 (12/11/2026)", "revisão", "prejuízo R$ 1,07 bi; alavancagem 6,36x; acordo preliminar com credores em 23/11; falta homologação", "https://www.braskem-ri.com.br"],
  ["SUZB3", "Suzano", "Papel & Celulose", 51.87, 54.87, "2026-11-26", "Eu (provisório)", "3T26 (05/11)", "revisão", "Arbex consolidada desde 01/07; alavancagem 3,7x; conferir no release: receita 2T26, capex, lucro ajustado", "https://ri.suzano.com.br"],
  ["KLBN11", "Klabin", "Papel & Celulose", 19.09, 16.95, "2026-11-26", "Eu", "3T26 (28/10)", "revisão", "PDF regenerado em 01/12; conferir no release: nº de ações, PL, EBITDA e lucro reportado x ajustado", "https://ri.klabin.com.br"],
  ["SBSP3", "Sabesp", "Saneamento", 26.57, 30.35, "2026-11-26", "Eu + dupla", "3T26 (05/11/2026)", "revisão", "lucro ajustado R$ 1,11 bi; JCP R$ 2,64 bi; capex R$ 4,5 bi no tri", "https://ri.sabesp.com.br"],
  ["CSMG3", "Copasa", "Saneamento", 43.47, 63.41, "2026-11-26", "Eu (provisório)", "3T26 (09/11/2026)", "revisão", "2º tri pós-privatização (Equatorial 30% a R$ 49,03); alavancagem 2,8x", "https://ri.copasa.com.br"],
];

/* ---------- Dados ---------- */
function acoesPadrao() {
  return { papel: 'Líder do Setor Básico', coordenacao: 'Prof. Dr. Sinézio Fernandes Maia', empresas: [], noticias: [], rotina: {} };
}
const SEMENTE_ACOES = 'acoes-basico-3t26';
function semearAcoes() {
  if (!D.acoes || typeof D.acoes !== 'object') D.acoes = acoesPadrao();
  const a = D.acoes;
  ['empresas', 'noticias'].forEach((k) => { if (!Array.isArray(a[k])) a[k] = []; });
  if (!a.rotina || typeof a.rotina !== 'object') a.rotina = {};
  if (D.config.acoesSemeada === SEMENTE_ACOES) return;
  D.config.acoesSemeada = SEMENTE_ACOES;
  ACOES_INICIAIS.forEach(([ticker, empresa, subsetor, entrada, preco, dataPreco, responsavel, ultimoResultado, status, obs, ri]) => {
    if (a.empresas.some((e) => e.ticker === ticker)) return;
    a.empresas.push({ id: uid(), ticker, empresa, subsetor, entrada, preco, dataPreco, responsavel, ultimoResultado, proximoResultado: '', status, obs, ri });
  });
  salvar();
}
function retornoAno(e) {
  return e.entrada > 0 && e.preco > 0 ? (e.preco / e.entrada - 1) * 100 : null;
}
function fmtPct(v) {
  if (v === null || v === undefined) return '—';
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}
function chaveSemana(d = new Date()) {
  const s = semanaISO(d);
  return `${s.ano}-S${String(s.semana).padStart(2, '0')}`;
}
function statusBoletim(v) { return STATUS_BOLETIM.find((s) => s.value === v) || STATUS_BOLETIM[0]; }

/* ================= Página ================= */
estado.acoesAba = 'carteira';
estado.acoesSub = 'todos';

function abaCarteira() {
  const a = D.acoes;
  const subs = [...new Set(a.empresas.map((e) => e.subsetor))];
  const lista = a.empresas.filter((e) => estado.acoesSub === 'todos' || e.subsetor === estado.acoesSub);
  const porSub = subs.map((s) => {
    const rs = a.empresas.filter((e) => e.subsetor === s).map(retornoAno).filter((v) => v !== null);
    return { s, v: rs.length ? rs.reduce((x, y) => x + y, 0) / rs.length : 0, n: rs.length };
  }).sort((x, y) => y.v - x.v);
  const maxAbs = Math.max(1, ...porSub.map((x) => Math.abs(x.v)));
  return `
    <div class="filtros">
      <button type="button" class="filtro ${estado.acoesSub === 'todos' ? 'ativo' : ''}" data-acao="estado" data-chave="acoesSub" data-valor="todos">Todos (${a.empresas.length})</button>
      ${subs.map((s) => `<button type="button" class="filtro ${estado.acoesSub === s ? 'ativo' : ''}" data-acao="estado" data-chave="acoesSub" data-valor="${esc(s)}">${esc(s)}</button>`).join('')}
    </div>
    <section class="card">
      <div class="rolagem-x"><table class="fac-tabela ac-tabela">
        <thead><tr><th>Ação</th><th>Subsetor</th><th>Entrada</th><th>Atual</th><th>No ano</th><th>Último resultado</th><th>Boletim</th></tr></thead>
        <tbody>${lista.map((e) => {
          const r = retornoAno(e);
          return `<tr>
            <td><button type="button" class="link-btn" data-acao="editarEmpresa" data-id="${e.id}"><strong>${esc(e.ticker)}</strong></button><small class="ag-info">${esc(e.empresa)}${e.responsavel ? ` · ${esc(e.responsavel)}` : ''}</small></td>
            <td class="pequeno">${esc(e.subsetor)}</td>
            <td>${fmtDinheiro(e.entrada)}</td>
            <td>${fmtDinheiro(e.preco)}<small class="ag-info">${e.dataPreco ? fmtData(e.dataPreco, { day: '2-digit', month: '2-digit' }) : ''}</small></td>
            <td><span class="ac-ret ${r > 0 ? 'pos' : r < 0 ? 'neg' : ''}">${fmtPct(r)}</span></td>
            <td class="pequeno">${esc(e.ultimoResultado || '—')}${e.proximoResultado ? `<small class="ag-info">próximo: ${fmtData(e.proximoResultado, { day: '2-digit', month: '2-digit' })}</small>` : ''}</td>
            <td><select class="ac-status" data-mudar="statusBoletim" data-id="${e.id}" style="--cor:${statusBoletim(e.status).cor}" aria-label="Status do boletim de ${esc(e.ticker)}">
              ${STATUS_BOLETIM.map((s) => `<option value="${s.value}" ${s.value === e.status ? 'selected' : ''}>${s.label}</option>`).join('')}</select></td>
          </tr>${e.obs ? `<tr class="ac-obs"><td colspan="7">${esc(e.obs)}</td></tr>` : ''}`;
        }).join('')}</tbody>
      </table></div>
      <p class="muted pequeno" style="margin:12px 0 0">Retorno desde a entrada em 31/12/2025. Toque no ticker para atualizar preço, resultado e observações.</p>
    </section>
    <section class="card secao">
      <div class="card-topo"><h2>📊 Retorno médio no ano por subsetor</h2></div>
      <div class="ac-barras">${porSub.map((x) => `<div class="ac-barra">
        <span class="ac-barra-nome">${esc(x.s)} <small class="muted">(${x.n})</small></span>
        <span class="ac-barra-trilho"><span class="${x.v >= 0 ? 'pos' : 'neg'}" style="width:${(Math.abs(x.v) / maxAbs) * 100}%"></span></span>
        <span class="ac-ret ${x.v > 0 ? 'pos' : x.v < 0 ? 'neg' : ''}">${fmtPct(x.v)}</span></div>`).join('')}</div>
    </section>`;
}

function abaRotina() {
  const a = D.acoes;
  const k = chaveSemana();
  const feitos = a.rotina[k] || {};
  const hoje = hojeISO();
  const eventos = D.agenda.filter((e) => e.tipo === 'acoes' && e.data >= hoje).sort(ordemAgenda);
  const contagem = STATUS_BOLETIM.map((s) => ({ ...s, n: a.empresas.filter((e) => e.status === s.value).length }));
  return `<section class="grid-2 ag-grade">
    <div class="card">
      <div class="card-topo"><h2>🗓️ Rotina desta semana</h2><span class="muted pequeno">${k.replace('-S', ' · semana ')}</span></div>
      <ul class="lista">${ROTINA_SEMANA.map(([id, quando, texto]) => `<li class="${feitos[id] ? 'feito' : ''}">
        <label class="check"><input type="checkbox" data-mudar="rotinaAcoes" data-id="${id}" ${feitos[id] ? 'checked' : ''}><span><strong>${quando}:</strong> ${texto}</span></label></li>`).join('')}</ul>
    </div>
    <div class="card">
      <div class="card-topo"><h2>📅 Eventos da Sala</h2><button class="btn mini suave" data-acao="novoEventoAcoes">+ Evento</button></div>
      ${eventos.length ? `<ul class="lista">${eventos.map((e) => itemAgenda(e, true)).join('')}</ul>` : '<p class="muted">Reuniões, divulgações de resultado, AGEs e entregas. Eles também aparecem na Agenda.</p>'}
    </div>
  </section>
  <section class="card secao">
    <div class="card-topo"><h2>📰 Boletins executivos</h2><span class="muted pequeno">${a.empresas.length} empresas</span></div>
    <div class="ac-funil">${contagem.map((s) => `<div class="ac-etapa" style="--cor:${s.cor}"><strong>${s.n}</strong><span>${s.label}</span></div>`).join('')}</div>
  </section>
  <section class="card secao">
    <div class="card-topo"><h2>📈 Temporada de resultados</h2><span class="chip" style="--cor:#9fd8b8">próxima: 4T26 e DFP 2026, fev–mar/2027</span></div>
    <ol class="ac-passos">${TEMPORADA.map(([q, t]) => `<li><strong>${q}:</strong> ${t}</li>`).join('')}</ol>
    <p class="muted pequeno" style="margin:10px 0 0">Prazos dos ITRs: 1T até 15/05, 2T até 14/08, 3T até 14/11. A DFP do ano sai até 31/03.</p>
  </section>`;
}

function abaNoticias() {
  const ns = [...D.acoes.noticias].sort((x, y) => y.data.localeCompare(x.data));
  if (!ns.length) return vazio('📰', 'Registre aqui as notícias que mexem com as empresas do setor.', '<button class="btn primario" data-acao="novaNoticia">+ Notícia</button>');
  return `<section class="card"><ul class="lista">${ns.map((n) => `<li>
      <span class="chip">${esc(n.ticker || 'Setor')}</span>
      <span style="flex:1;min-width:0">${esc(n.texto)}<small class="ag-info">${fmtData(n.data)}${n.link ? ` · <a href="${esc(n.link)}" target="_blank" rel="noopener">fonte</a>` : ''}</small></span>
      <button type="button" class="icon-btn mini" data-acao="editarNoticia" data-id="${n.id}" aria-label="Editar notícia">✎</button></li>`).join('')}</ul></section>`;
}

function abaEstudos() {
  return `<section class="grid-2 ag-grade">
    <div class="card">
      <div class="card-topo"><h2>🧮 Indicadores de bolso</h2></div>
      <div class="rolagem-x"><table class="fac-tabela"><thead><tr><th>Índice</th><th>Fórmula</th><th>Leitura</th></tr></thead>
        <tbody>${INDICADORES_RAPIDOS.map(([i, f, l]) => `<tr><td><strong>${i}</strong></td><td>${f}</td><td class="pequeno">${l}</td></tr>`).join('')}</tbody></table></div>
    </div>
    <div class="card">
      <div class="card-topo"><h2>💡 Lembretes</h2></div>
      <ul class="lista">${DICAS_SALA.map((d) => `<li class="pequeno">${d}</li>`).join('')}</ul>
    </div>
  </section>
  <section class="card secao">
    <div class="card-topo"><h2>🔗 Materiais e trabalhos</h2></div>
    <div class="ac-links">${LINKS_SALA.map(([i, t, u]) => `<a class="ac-link" href="${u}" target="_blank" rel="noopener"><span>${i}</span>${t}</a>`).join('')}</div>
  </section>`;
}

VIEWS.acoes = () => {
  const a = D.acoes;
  const rets = a.empresas.map(retornoAno).filter((v) => v !== null);
  const media = rets.length ? rets.reduce((x, y) => x + y, 0) / rets.length : null;
  const melhor = [...a.empresas].sort((x, y) => (retornoAno(y) ?? -1e9) - (retornoAno(x) ?? -1e9))[0];
  const prontos = a.empresas.filter((e) => ['enviado', 'publicado'].includes(e.status)).length;
  const emRevisao = a.empresas.filter((e) => e.status === 'revisão').length;
  let corpo;
  if (estado.acoesAba === 'rotina') corpo = abaRotina();
  else if (estado.acoesAba === 'noticias') corpo = abaNoticias();
  else if (estado.acoesAba === 'estudos') corpo = abaEstudos();
  else corpo = abaCarteira();
  return `
    ${cabecalho('📈 Sala de Ações', `UFPB · ${esc(a.papel)}${a.coordenacao ? ` · coordenação: ${esc(a.coordenacao)}` : ''}`,
      '<a class="btn" href="https://laurentinoanabia.github.io/Sala_de_acoes/analise-tecnica/" target="_blank" rel="noopener">📉 Análise técnica</a><button class="btn" data-acao="novaNoticia">+ Notícia</button><button class="btn primario" data-acao="novoEventoAcoes">+ Evento</button>')}
    <section class="stats">
      ${stat('🏭', a.empresas.length, 'empresas no Setor Básico')}
      ${stat('📊', fmtPct(media), 'retorno médio no ano')}
      ${stat('🏆', melhor ? esc(melhor.ticker) : '—', melhor ? `melhor do ano: ${fmtPct(retornoAno(melhor))}` : 'sem preços')}
      ${stat('📰', `${prontos}/${a.empresas.length}`, `boletins enviados · ${emRevisao} em revisão`)}
    </section>
    <div style="margin-bottom:18px">${abas('acoesAba', [['carteira', '🏭 Carteira'], ['rotina', '🗓️ Rotina e boletins'], ['noticias', '📰 Notícias'], ['estudos', '📚 Estudos']])}</div>
    ${corpo}
    <p class="muted pequeno" style="margin-top:18px">Material didático do projeto de extensão. Não é recomendação de investimento.</p>`;
};

/* ================= Formulários ================= */
function abrirEmpresa(e) {
  formModal({
    titulo: e ? `${esc(e.ticker)} · ${esc(e.empresa)}` : '🏭 Nova empresa',
    campos: [
      { name: 'ticker', label: 'Ticker', required: true },
      { name: 'empresa', label: 'Empresa', required: true },
      { name: 'subsetor', label: 'Subsetor', required: true },
      { name: 'responsavel', label: 'Responsável', placeholder: 'Eu, dupla, outro analista…' },
      { name: 'entrada', label: 'Preço de entrada (R$)', type: 'number', step: 'any', min: 0 },
      { name: 'preco', label: 'Último preço (R$)', type: 'number', step: 'any', min: 0 },
      { name: 'dataPreco', label: 'Data do preço', type: 'date', padrao: hojeISO() },
      { name: 'ultimoResultado', label: 'Último resultado', placeholder: 'Ex.: 3T26 (28/10)' },
      { name: 'proximoResultado', label: 'Próximo resultado', type: 'date' },
      { name: 'status', label: 'Boletim executivo', type: 'select', options: STATUS_BOLETIM },
      { name: 'obs', label: 'Observações', type: 'textarea', full: true, rows: 3 },
      { name: 'ri', label: 'Site de RI', full: true, placeholder: 'https://ri…' },
    ],
    valores: e || { status: '—' },
    aoSalvar: (x) => {
      x.ticker = x.ticker.toUpperCase();
      if (e && x.preco !== e.preco && !x.dataPreco) x.dataPreco = hojeISO();
      if (e) Object.assign(e, x); else D.acoes.empresas.push({ id: uid(), ...x });
      if (x.proximoResultado) {
        const titulo = `Resultado ${x.ticker}`;
        const ag = D.agenda.find((y) => y.tipo === 'acoes' && y.titulo === titulo && !y.feito);
        if (ag) ag.data = x.proximoResultado;
        else D.agenda.push({ id: uid(), titulo, tipo: 'acoes', data: x.proximoResultado, hora: '', local: '', notas: '', feito: false });
      }
    },
    aoExcluir: e ? () => { D.acoes.empresas = D.acoes.empresas.filter((y) => y !== e); } : null,
  });
}

function abrirNoticia(n) {
  formModal({
    titulo: n ? 'Editar notícia' : '📰 Nova notícia',
    campos: [
      { name: 'ticker', label: 'Empresa', type: 'select', padrao: '', options: [{ value: '', label: 'Setor (geral)' }, ...D.acoes.empresas.map((e) => ({ value: e.ticker, label: `${e.ticker} · ${e.empresa}` }))] },
      { name: 'data', label: 'Dia', type: 'date', required: true, padrao: hojeISO() },
      { name: 'texto', label: 'O que aconteceu', type: 'textarea', required: true, full: true, rows: 3 },
      { name: 'link', label: 'Link da fonte', full: true, placeholder: 'https://…' },
    ],
    valores: n || {},
    aoSalvar: (x) => { if (n) Object.assign(n, x); else D.acoes.noticias.push({ id: uid(), ...x }); },
    aoExcluir: n ? () => { D.acoes.noticias = D.acoes.noticias.filter((y) => y !== n); } : null,
  });
}

const ACOES_SALA = {
  editarEmpresa: (ds) => abrirEmpresa(achar(D.acoes.empresas, ds.id)),
  novaEmpresa: () => abrirEmpresa(null),
  novaNoticia: () => abrirNoticia(null),
  editarNoticia: (ds) => abrirNoticia(achar(D.acoes.noticias, ds.id)),
  novoEventoAcoes: () => { abrirAgenda(null); setTimeout(() => { const s = $('.modal [name="tipo"]'); if (s) s.value = 'acoes'; }, 0); },
};
const MUDANCAS_SALA = {
  statusBoletim: (el) => {
    const e = achar(D.acoes.empresas, el.dataset.id);
    if (!e) return;
    e.status = el.value;
    mudou();
    if (e.status === 'publicado') toast(`🎉 Boletim de ${esc(e.ticker)} publicado!`);
  },
  rotinaAcoes: (el) => {
    const k = chaveSemana();
    D.acoes.rotina[k] = D.acoes.rotina[k] || {};
    D.acoes.rotina[k][el.dataset.id] = el.checked;
    mudou();
  },
};
