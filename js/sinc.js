'use strict';
/* =========================================================
   Sincronização pela conta do Claude
   Quando o site é aberto pelo link do Claude, os dados também ficam
   guardados na conta (parte privada de cada pessoa) e aparecem iguais
   em todos os aparelhos. Fora do Claude, tudo continua só no navegador.

   Cada parte dos dados vira um documento ("k_metas", "k_agenda"…) e
   cada foto do mural vira outro ("foto_<id>"). A junção é em três vias:
   compara o que está no aparelho, o que está na nuvem e a última versão
   que os dois tinham em comum; o lado que mudou vence.
   ========================================================= */

const SINC = {
  estado: 'local', // local | conectando | ok | sincronizando | offline | erro
  db: null,
  col: null,
  uid: null,
  remoto: null, // id -> texto guardado na nuvem (null até a primeira leitura)
  base: {}, // id -> hash da última versão em comum
  timer: null,
  rodando: false,
  deNovo: false,
  renderPendente: false,
  avisos: new Set(),
};
const CHAVE_SINC = 'meuano2027:sinc';
const LIMITE_DOC = 250000; // a nuvem aceita até 256 KiB por documento

function hashTexto(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + ':' + s.length;
}

function chavesSinc() { return Object.keys(dadosPadrao()); }

// O estado atual do aparelho, dividido em documentos.
function partesLocais() {
  const p = {};
  for (const k of chavesSinc()) {
    const v = k === 'feitos' ? (D.feitos || []).map((f) => (f.foto ? { ...f, foto: '@foto' } : f)) : D[k];
    p['k_' + k] = JSON.stringify(v === undefined ? null : v);
  }
  for (const f of D.feitos || []) {
    if (f.foto && f.foto !== '@foto') p['foto_' + f.id] = f.foto;
  }
  return p;
}

function lerBase() {
  try {
    const b = JSON.parse(localStorage.getItem(CHAVE_SINC) || 'null');
    return b && b.uid === SINC.uid && b.base ? b.base : {};
  } catch { return {}; }
}
function gravarBase() {
  try { localStorage.setItem(CHAVE_SINC, JSON.stringify({ uid: SINC.uid, base: SINC.base })); } catch { /* sem acesso */ }
}

function mudarEstado(e) {
  if (SINC.estado === e) return;
  SINC.estado = e;
  atualizarSeloSinc();
}

const TEXTO_SINC = {
  local: ['💾', 'Só neste aparelho'],
  conectando: ['⏳', 'Conectando à nuvem…'],
  ok: ['☁️', 'Sincronizado'],
  sincronizando: ['🔄', 'Sincronizando…'],
  offline: ['📴', 'Sem conexão: salvando aqui'],
  erro: ['⚠️', 'Erro ao sincronizar'],
};
function seloSinc() {
  const [i, t] = TEXTO_SINC[SINC.estado] || TEXTO_SINC.local;
  return `<span class="selo-sinc" data-estado="${SINC.estado}">${i} ${t}</span>`;
}
function atualizarSeloSinc() {
  $$('[data-selo-sinc]').forEach((el) => { el.innerHTML = seloSinc(); });
}

function avisarUmaVez(chave, msg) {
  if (SINC.avisos.has(chave)) return;
  SINC.avisos.add(chave);
  toast(msg);
}

// Chamado por salvar(): junta as mudanças e envia depois de uma pausa.
function agendarSinc() {
  if (!SINC.col || SINC.remoto === null) return;
  clearTimeout(SINC.timer);
  SINC.timer = setTimeout(sincronizar, 1200);
}

function aplicarRemoto(adotar) {
  // adotar: id -> texto da nuvem (ou null quando a nuvem apagou)
  const fotosAntes = {};
  (D.feitos || []).forEach((f) => { if (f.foto && f.foto !== '@foto') fotosAntes[f.id] = f.foto; });
  let mudouTema = false;
  for (const [id, txt] of Object.entries(adotar)) {
    if (!id.startsWith('k_') || txt === null) continue;
    const k = id.slice(2);
    try {
      D[k] = JSON.parse(txt);
      if (k === 'config') mudouTema = true;
    } catch (e) { console.warn('Parte inválida vinda da nuvem', id, e); }
  }
  D = mesclarPadrao(dadosPadrao(), D);
  // Dados vindos de outro aparelho: a tela de boas-vindas deste não é mais necessária.
  if (adotar.k_config && typeof modalBoasVindas !== 'undefined' && modalBoasVindas && modalBoasVindas.isConnected) {
    fecharModal(modalBoasVindas);
    modalBoasVindas = null;
  }
  (D.feitos || []).forEach((f) => {
    const id = 'foto_' + f.id;
    if (id in adotar) f.foto = adotar[id] === null ? '' : adotar[id];
    else if (f.foto === '@foto') f.foto = fotosAntes[f.id] || SINC.remoto[id] || '@foto';
  });
  try { localStorage.setItem(CHAVE, JSON.stringify(D)); } catch { /* cheio */ }
  if (mudouTema) aplicarTema();
  renderizarQuandoPuder();
}

function renderizarQuandoPuder() {
  const ativo = document.activeElement;
  const digitando = ativo && ativo.closest && ativo.closest('#main, #modais') && ativo.matches('input, textarea, select');
  if (digitando || $('#modais').children.length) {
    if (!SINC.renderPendente) {
      SINC.renderPendente = true;
      const tentar = () => {
        const a = document.activeElement;
        if ($('#modais').children.length || (a && a.closest && a.closest('#main') && a.matches('input, textarea, select'))) {
          setTimeout(tentar, 800);
          return;
        }
        SINC.renderPendente = false;
        renderizar();
      };
      setTimeout(tentar, 800);
    }
    return;
  }
  renderizar();
}

async function sincronizar() {
  if (!SINC.col || SINC.remoto === null) return;
  if (SINC.rodando) { SINC.deNovo = true; return; }
  SINC.rodando = true;
  try {
    const local = partesLocais();
    const remoto = SINC.remoto;
    const ids = new Set([...Object.keys(local), ...Object.keys(remoto)]);
    const adotar = {};
    const enviar = [];
    const apagar = [];
    const primeiraVez = !Object.keys(SINC.base).length;
    let guardouCopia = false;

    for (const id of ids) {
      const L = id in local ? hashTexto(local[id]) : null;
      const R = id in remoto ? hashTexto(remoto[id]) : null;
      const B = SINC.base[id] ?? null;
      if (L === R) { if (L !== null) SINC.base[id] = L; else delete SINC.base[id]; continue; }
      if (R === B) {
        // só o aparelho mudou
        if (L === null) apagar.push(id); else enviar.push(id);
      } else if (L === B) {
        // só a nuvem mudou
        adotar[id] = R === null ? null : remoto[id];
      } else if (R === null) {
        // novo no aparelho (ou apagado nos dois lados de formas diferentes)
        enviar.push(id);
      } else {
        // os dois mudaram: a nuvem vence, mas guardamos uma cópia do aparelho
        if (!guardouCopia && L !== null) {
          try { localStorage.setItem('meuano2027:copia-antes-da-sinc', JSON.stringify(D)); } catch { /* cheio */ }
          guardouCopia = true;
        }
        adotar[id] = remoto[id];
      }
    }

    if (Object.keys(adotar).length) {
      aplicarRemoto(adotar);
      for (const [id, txt] of Object.entries(adotar)) {
        if (txt === null) delete SINC.base[id]; else SINC.base[id] = hashTexto(txt);
      }
      if (primeiraVez) toast('☁️ Dados trazidos da sua conta do Claude');
    }

    if (enviar.length || apagar.length) {
      mudarEstado('sincronizando');
      for (const id of enviar) {
        const txt = local[id];
        if (txt.length > LIMITE_DOC) {
          avisarUmaVez('grande-' + id, id.startsWith('foto_')
            ? '📸 Uma foto é grande demais para sincronizar: ela fica só neste aparelho.'
            : '⚠️ Uma parte dos dados ficou grande demais para sincronizar. Exporte um backup.');
          continue;
        }
        await SINC.col.doc(id).set({ j: txt, em: Date.now() });
        SINC.remoto[id] = txt;
        SINC.base[id] = hashTexto(txt);
      }
      for (const id of apagar) {
        await SINC.col.doc(id).delete();
        delete SINC.remoto[id];
        delete SINC.base[id];
      }
    }
    gravarBase();
    mudarEstado('ok');
  } catch (e) {
    console.error('Sincronização', e);
    if (e && e.code === 'quota_exceeded') avisarUmaVez('cota', '⚠️ O espaço na nuvem acabou. Apague fotos antigas ou exporte um backup.');
    mudarEstado(e && (e.code === 'unavailable') ? 'offline' : 'erro');
  } finally {
    SINC.rodando = false;
    if (SINC.deNovo) { SINC.deNovo = false; agendarSinc(); }
  }
}

async function iniciarSinc() {
  if (!window.claude || typeof window.claude.use !== 'function') return; // fora do Claude
  mudarEstado('conectando');
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const uid = user ? await user.id() : null;
  if (!db || !uid) { mudarEstado('local'); return; }
  SINC.db = db;
  SINC.uid = uid;
  SINC.base = lerBase();
  try {
    SINC.col = db.collection('data/users/' + uid);
  } catch (e) {
    console.error(e);
    mudarEstado('local');
    return;
  }

  const espera = setTimeout(() => { if (SINC.remoto === null) mudarEstado('offline'); }, 10000);
  SINC.col.onSnapshot((snap) => {
    const m = {};
    snap.docs.forEach((d) => {
      const x = d.data();
      if (x && typeof x.j === 'string') m[d.id] = x.j;
    });
    if (snap.metadata.fromCache && SINC.remoto === null) return; // espera a resposta da nuvem
    clearTimeout(espera);
    SINC.remoto = m;
    if (snap.metadata.hasPendingWrites) return; // eco das nossas próprias gravações
    sincronizar();
  }, (e) => {
    clearTimeout(espera);
    console.error('Nuvem', e);
    SINC.col = null;
    mudarEstado(e && e.code === 'revoked' ? 'local' : 'erro');
  });
}

iniciarSinc();
