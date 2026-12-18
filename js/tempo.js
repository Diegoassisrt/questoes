/* Tempo de estudo: cronômetro por matéria, resumo por período (gráfico), relógio flutuante e atalho Espaço.
   Usa a ponte window.AF criada em app.js (cfgGet/cfgSet guardam na nuvem, como as outras abas). */
const A = () => window.AF;
const NOME_ABA = "Tempo de estudo"; // título da aba (o rótulo curto do menu está no index.html)
const KEYB = "tempo_estudo";
const $ = (id) => document.getElementById(id);
const esc = (s) => (A() ? A().esc(s) : String(s));

/* Matérias já cadastradas, com cor própria. Tempos: [h, m, s] do TOTAL, do MÊS (nov/2026) e da SEMANA (22 a 28/11/2026).
   Cada parte entra com uma data real (semana → 22/11, resto do mês → 10/11, resto do ano → 15/10), então Semana, Mês e Ano
   zeram sozinhos quando o período vira, e o Total continua acumulando. */
const SEED_V = 2;
const SEED = [
  ["Direito Tributário", "#ef0000", [77, 17, 29], [15, 0, 23], [2, 30, 28]],
  ["Contabilidade", "#7a4a3a", [65, 22, 37], [9, 39, 4], [1, 59, 20]],
  ["Direito Administrativo", "#ff6b35", [39, 16, 46], [3, 15, 13], [0, 50, 14]],
  ["Língua Portuguesa", "#1d3bff", [27, 24, 7], [0, 53, 52], [0, 0, 0]],
  ["Direito Constitucional", "#ffa447", [22, 32, 14], [2, 53, 45], [0, 54, 9]],
  ["Auditoria", "#ffd600", [17, 9, 59], [7, 10, 24], [1, 17, 19]],
  ["Raciocínio Lógico - Matemático", "#8fdcff", [14, 35, 49], [0, 0, 0], [0, 0, 0]],
  ["Tecnologia da informação", "#b4b4c2", [12, 46, 4], [5, 13, 8], [1, 35, 24]],
  ["Matemática Financeira", "#4a4f57", [11, 12, 51], [0, 0, 0], [0, 0, 0]],
  ["Contabilidade pública", "#ff9fb5", [7, 42, 28], [0, 0, 0], [0, 0, 0]],
  ["Estatística", "#14b8a6", [4, 40, 49], [0, 0, 0], [0, 0, 0]],
  ["Economia", "#a3e635", [3, 33, 34], [0, 43, 56], [0, 0, 0]],
  ["Direito penal", "#7c3aed", [2, 38, 26], [0, 0, 0], [0, 0, 0]],
  ["Direito Empresarial", "#c026d3", [1, 55, 12], [0, 0, 0], [0, 0, 0]],
  ["Legislação tributária - MG", "#b8860b", [0, 40, 38], [0, 40, 38], [0, 40, 38]],
  ["Monitoria - Sefaz MG", "#3b82f6", [0, 23, 39], [0, 0, 0], [0, 0, 0]],
  ["Simulado", "#22c55e", [0, 22, 29], [0, 22, 29], [0, 22, 29]],
];
const CORES = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#d946ef", "#ec4899", "#78716c", "#334155"];

const I = {
  rel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};

let S = null, uid = null, nuvemT = null, tk = 0;
let sel = localStorage.getItem("tempo_sel") || "";
let per = localStorage.getItem("tempo_per") || "total";
let cust = (() => { try { return JSON.parse(localStorage.getItem("tempo_cust") || "null") || {}; } catch (e) { return {}; } })();

/* ---------- formatação ---------- */
const fmtHMS = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + "h " : "") + ((h || m) ? m + "m " : "") + x + "s"; };
const fmtClock = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return [h, m, x].map((n) => String(n).padStart(2, "0")).join(":"); };
const pct1 = (p) => p.toFixed(1).replace(".", ",") + "%";
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const brData = (d) => String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
const parseIso = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

/* ---------- dados ---------- */
const idNovo = () => "m" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const sec3 = (x) => x[0] * 3600 + x[1] * 60 + x[2];
const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/* (re)lança os tempos importados, separados por período e com data; mantém o que você mesmo registrou */
function aplicaSeed(novas) {
  const T = (y, m, d) => new Date(y, m, d, 12, 0, 0).getTime();
  S.sess = S.sess.filter((x) => !x.imp && !x.seed); // tira a importação antiga
  const porNome = new Map(S.mats.map((m) => [norm(m.nome), m]));
  SEED.forEach(([nome, cor, tot, mes, sem]) => {
    let m = porNome.get(norm(nome));
    if (!m && novas) { m = { id: idNovo(), nome, cor }; S.mats.push(m); }
    if (!m) return;
    const T0 = sec3(tot), M0 = sec3(mes), W0 = sec3(sem);
    const partes = [[W0, T(2026, 10, 22)], [Math.max(0, M0 - W0), T(2026, 10, 10)], [Math.max(0, T0 - Math.max(M0, W0)), T(2026, 9, 15)]];
    partes.forEach(([s, t]) => { if (s > 0) S.sess.push({ m: m.id, t, s, seed: 1 }); });
  });
  S.seedV = SEED_V;
}
function semente() {
  S = { v: Date.now(), mats: [], sess: [], ativo: null, espaco: true };
  aplicaSeed(true);
  return S;
}
const mat = (id) => S && S.mats.find((m) => m.id === id);
const decorrido = (a = S && S.ativo, t = Date.now()) => a ? a.base + (a.seg ? Math.max(0, (t - a.seg) / 1000) : 0) : 0;
const chaveLocal = () => KEYB + ":" + uid;

function salvar(nuvem) {
  if (!S) return;
  S.v = Date.now();
  try { localStorage.setItem(chaveLocal(), JSON.stringify(S)); } catch (e) { /* ignora */ }
  if (nuvem) { clearTimeout(nuvemT); nuvemT = setTimeout(() => { if (A() && A().user) A().cfgSet(KEYB, S); }, 700); }
}

function restaura() { // se o site foi fechado com o cronômetro rodando, conta só até o último "sinal de vida"
  const a = S.ativo; if (!a || !a.seg) return;
  const ult = a.ult || a.seg;
  if (Date.now() - ult > 5 * 60e3) { a.base += Math.max(0, (ult - a.seg) / 1000); a.seg = null; }
}

async function carrega() {
  let local = null; try { local = JSON.parse(localStorage.getItem(chaveLocal()) || "null"); } catch (e) { /* ignora */ }
  let nuvem = null; try { nuvem = await A().cfgGet(KEYB); } catch (e) { /* ignora */ }
  const melhor = [local, nuvem].filter((x) => x && Array.isArray(x.mats)).sort((a, b) => (b.v || 0) - (a.v || 0))[0];
  S = melhor || semente();
  if (!Array.isArray(S.sess)) S.sess = [];
  const migrou = melhor && (S.seedV || 0) < SEED_V;
  if (migrou) aplicaSeed(false); // versão antiga: refaz os tempos importados com datas (semana/mês/ano)
  if (S.espaco === undefined) S.espaco = true;
  restaura();
  if (!sel || !mat(sel)) sel = (S.ativo && S.ativo.m) || (S.mats[0] && S.mats[0].id) || "";
  salvar(!melhor || migrou || (nuvem && local && (local.v || 0) > (nuvem.v || 0)));
  atualiza();
}

/* ---------- controles do cronômetro ---------- */
function iniciar() {
  if (!S || S.ativo || !mat(sel)) return;
  const t = Date.now(); S.ativo = { m: sel, t0: t, base: 0, seg: t, ult: t };
  salvar(true); atualiza(); A().aviso("Cronômetro iniciado");
}
function pausar() { const a = S && S.ativo; if (!a || !a.seg) return; a.base = decorrido(); a.seg = null; salvar(true); atualiza(); A().aviso("Pausado"); }
function retomar() { const a = S && S.ativo; if (!a || a.seg) return; a.seg = Date.now(); a.ult = a.seg; salvar(true); atualiza(); A().aviso("Retomado"); }
function alternar() { const a = S && S.ativo; if (!a) return; if (a.seg) pausar(); else retomar(); }
function finalizar() {
  const a = S && S.ativo; if (!a) return;
  const s = Math.round(decorrido()); S.ativo = null;
  if (s >= 1) S.sess.push({ m: a.m, t: a.t0, s });
  salvar(true); atualiza(); A().aviso(s >= 1 ? `Registrado: ${fmtHMS(s)}` : "Nada para registrar");
}

/* ---------- resumo por período ---------- */
function intervalo(p) {
  const d = new Date(), d0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (p === "dia") return [d0, new Date(+d0 + 864e5)];
  if (p === "semana") { const s = new Date(d0); s.setDate(d0.getDate() - d0.getDay()); const e = new Date(s); e.setDate(s.getDate() + 7); return [s, e]; }
  if (p === "mes") return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 1)];
  if (p === "ano") return [new Date(d.getFullYear(), 0, 1), new Date(d.getFullYear() + 1, 0, 1)];
  if (p === "custom") {
    const de = parseIso(cust.de) || d0, ate = parseIso(cust.ate) || d0, a = de <= ate ? de : ate, b = de <= ate ? ate : de;
    return [a, new Date(+b + 864e5)];
  }
  return null; // total
}
function somas(p) {
  const m = new Map(), iv = intervalo(p);
  const add = (id, s, t, imp) => { if (iv && (imp || t < +iv[0] || t >= +iv[1])) return; m.set(id, (m.get(id) || 0) + s); };
  S.sess.forEach((x) => add(x.m, x.s, x.t, x.imp));
  if (S.ativo) add(S.ativo.m, decorrido(), S.ativo.t0, false);
  return m;
}
function donut(arr, total) {
  const R = 15.9155; let cum = 0;
  const segs = arr.map((x) => {
    const p = x.s / total * 100, v = Math.max(0, p - (arr.length > 1 ? 0.35 : 0)), o = `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${x.cor}" stroke-width="6.5" stroke-dasharray="${v.toFixed(3)} ${(100 - v).toFixed(3)}" stroke-dashoffset="${(-cum).toFixed(3)}"><title>${esc(x.nome)} · ${fmtHMS(x.s)} (${pct1(p)})</title></circle>`;
    cum += p; return o;
  }).join("");
  return `<svg viewBox="0 0 42 42" class="tm-donut" role="img" aria-label="Distribuição do tempo por matéria"><circle cx="21" cy="21" r="${R}" fill="none" stroke="var(--g-bg,#eee)" stroke-width="6.5"/><g transform="rotate(-90 21 21)">${segs}</g></svg>`;
}

/* ---------- tela da aba ---------- */
let secEl = null;
function render(el) {
  try { montar(el); } catch (err) { console.error(err); const e2 = el || secEl || $("secTempo"); if (e2) e2.innerHTML = `<div class="ctop"><div><h2>${NOME_ABA}</h2></div></div><p class="muted">Não consegui montar a aba: ${String(err.message).replace(/</g, "&lt;")}</p>`; }
}
function montar(el) {
  if (el) secEl = el;
  if (!secEl) secEl = $("secTempo");
  if (!secEl) return;
  if (!S) { secEl.innerHTML = `<div class="ctop"><div><h2>${esc(NOME_ABA)}</h2></div></div><p class="muted">Carregando…</p>`; return; }
  const a = S.ativo, rod = !!(a && a.seg), mAtiva = mat(a ? a.m : sel);
  const itens = S.mats.slice().sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR")).map((m) => `<button type="button" class="tms-it ${m.id === (mAtiva && mAtiva.id) ? "on" : ""}" role="option" data-tm="sel" data-id="${m.id}"><i class="tms-dot" style="background:${m.cor}"></i><span class="tms-nm">${esc(m.nome)}</span></button>`).join("");
  const timer = `<section class="card tm-timer ${a ? (rod ? "rodando" : "pausado") : ""}">
    <div class="tms"><button type="button" class="tms-btn" data-tm="menu" aria-haspopup="listbox" aria-expanded="false" ${a || !S.mats.length ? "disabled" : ""}>
      <i class="tms-dot" style="background:${mAtiva ? mAtiva.cor : "var(--line-2)"}"></i><span class="tms-txt"><small>Matéria</small><b>${esc(mAtiva ? mAtiva.nome : "Cadastre uma matéria")}</b></span>${I.chev}</button>
      <div class="tms-menu" role="listbox" hidden>${itens}</div></div>
    <div class="tm-clock"><b data-tm-clock>${fmtClock(decorrido())}</b><span class="tm-est">${a ? (rod ? "Estudando agora" : "Pausado") : "Pronto para começar"}</span></div>
    <div class="tm-acts">
      ${!a ? `<button type="button" class="pri tm-go" data-tm="start" ${mAtiva ? "" : "disabled"}>${I.play}Iniciar</button>` : `<button type="button" class="pri tm-go" data-tm="${rod ? "pause" : "resume"}">${rod ? I.pause + "Pausar" : I.play + "Retomar"}</button><button type="button" class="tm-stop" data-tm="stop">${I.stop}Finalizar</button>`}
    </div>
    <p class="tm-dica"><kbd>Espaço</kbd> pausa e retoma em qualquer aba ${TEM_MINI ? `<button type="button" class="tm-mini" data-tm="mini" title="Abre um mini relógio que fica por cima de outras abas e programas, com botão de pausar">Janela flutuante</button>` : ""} <button type="button" class="tm-manual" data-tm="man" title="Lançar um tempo de estudo sem usar o cronômetro">Tempo manual</button> <label class="tm-sw"><input type="checkbox" data-tm="espaco" ${S.espaco ? "checked" : ""}><span>atalho ligado</span></label></p>
  </section>`;

  const mapa = somas(per), arr = [...mapa.entries()].map(([id, s]) => { const m = mat(id); return m && s > 0 ? { id, nome: m.nome, cor: m.cor, s } : null; }).filter(Boolean).sort((x, y) => y.s - x.s);
  const total = arr.reduce((t, x) => t + x.s, 0), iv = intervalo(per);
  const rotulo = iv ? `Tempo total em ${brData(iv[0])} a ${brData(new Date(+iv[1] - 864e5))}` : "Tempo total acumulado";
  const tabs = [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"], ["total", "Total"], ["custom", "Customizar"]].map(([k, t]) => `<button type="button" class="${per === k ? "on" : ""}" data-tm="per" data-p="${k}">${t}</button>`).join("");
  const dt = (iv0) => iso(iv0);
  const ivc = intervalo("custom");
  const custom = per === "custom" ? `<div class="tm-cust"><label>De <input type="date" data-tm="de" value="${dt(ivc[0])}"></label><label>Até <input type="date" data-tm="ate" value="${dt(new Date(+ivc[1] - 864e5))}"></label></div>` : "";
  const leg = arr.map((x) => `<li><i class="tms-dot" style="background:${x.cor}"></i><span class="tm-ln">${esc(x.nome)}</span><span class="tm-lt">${fmtHMS(x.s)}</span><b class="tm-lp">${pct1(x.s / total * 100)}</b></li>`).join("");
  const resumo = `<section class="card tm-res"><div class="tm-per" role="tablist">${tabs}</div>${custom}
    ${total ? `<div class="tm-body"><div class="tm-chart">${donut(arr, total)}<div class="tm-centro"><b>${fmtHMS(total)}</b><span>${esc(rotulo)}</span></div></div><ul class="tm-leg">${leg}</ul></div>`
      : `<div class="tm-vazio"><b>Nenhum estudo neste período.</b><p>Escolha uma matéria e toque em Iniciar.</p></div>`}</section>`;

  const gerenc = [...S.mats].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR")).map((m) => {
    const t = S.sess.filter((x) => x.m === m.id).reduce((s, x) => s + x.s, 0);
    return `<li><input type="color" class="tm-cor" data-id="${m.id}" value="${m.cor}" aria-label="Cor de ${esc(m.nome)}"><input class="tm-nome" data-id="${m.id}" value="${esc(m.nome)}" aria-label="Nome da matéria"><span class="tm-tt">${fmtHMS(t)}</span><button type="button" class="ico tm-del" data-tm="del" data-id="${m.id}" aria-label="Excluir ${esc(m.nome)}" title="Excluir matéria">${I.del}</button></li>`;
  }).join("");
  const cor0 = CORES[S.mats.length % CORES.length];
  const mats = `<details class="card tm-mats"><summary><h3>Matérias</h3><span class="cnt">${S.mats.length}</span><span class="chv2" aria-hidden="true"></span></summary>
    <ul class="tm-glist">${gerenc}</ul>
    <div class="tm-add"><input type="color" id="tmNovaCor" value="${cor0}" aria-label="Cor da nova matéria"><input id="tmNovaNome" placeholder="Nome da nova matéria" maxlength="60" autocomplete="off"><button type="button" class="pri" data-tm="add">${I.plus}Adicionar</button></div></details>`;

  const abertoMats = secEl.querySelector(".tm-mats") && secEl.querySelector(".tm-mats").open;
  secEl.innerHTML = `<div class="ctop"><div><h2>${esc(NOME_ABA)}</h2></div></div><div class="tm-wrap">${timer}${resumo}${mats}</div>`;
  if (abertoMats) secEl.querySelector(".tm-mats").open = true;
}

/* ---------- estado na aba do navegador: título, ícone e bolinha no menu ---------- */
let ORIG_TITULO = document.title;
let tituloNosso = false, iconEstado = null, iconOrig = null;
const fmtCurto = (s) => { s = Math.floor(Math.max(0, s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; const p2 = (n) => String(n).padStart(2, "0"); return h ? `${h}:${p2(m)}:${p2(x)}` : `${p2(m)}:${p2(x)}`; };
const corTema = () => getComputedStyle(document.documentElement).getPropertyValue("--g").trim() || "#7c3aed";
function iconeSvg(est, cor) { // cronômetro branco num quadrado arredondado; rodando = cor do tema + ponto verde; pausado = cinza + marca de pausa
  const base = est === "rod" ? cor : "#9aa1b5";
  const selo = est === "rod"
    ? '<circle cx="50" cy="14" r="12" fill="#22c55e" stroke="#fff" stroke-width="4"/>'
    : '<circle cx="50" cy="14" r="12" fill="#fff"/><rect x="44" y="8" width="4.5" height="12" rx="1.5" fill="#475569"/><rect x="51.5" y="8" width="4.5" height="12" rx="1.5" fill="#475569"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${base}"/><circle cx="30" cy="36" r="15" fill="none" stroke="#fff" stroke-width="5"/><path d="M30 27v9.5l6.5 4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="9" width="8" height="5.5" rx="2" fill="#fff"/>${selo}</svg>`;
}
function setFavicon(est) {
  const cor = corTema(), chave = est ? est + cor : null;
  if (iconEstado === chave) return; iconEstado = chave;
  let l = document.querySelector('link[rel~="icon"]');
  if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); }
  if (iconOrig === null) iconOrig = { href: l.getAttribute("href") || "", type: l.getAttribute("type") || "" };
  if (!est) { iconOrig.href ? l.setAttribute("href", iconOrig.href) : l.removeAttribute("href"); iconOrig.type ? l.setAttribute("type", iconOrig.type) : l.removeAttribute("type"); return; }
  l.setAttribute("type", "image/svg+xml");
  l.setAttribute("href", "data:image/svg+xml," + encodeURIComponent(iconeSvg(est, cor)));
}
function atualizaTitulo() {
  const a = S && S.ativo;
  document.querySelectorAll('.mi[data-sec="tempo"],[data-ps="tempo"]').forEach((b) => { b.classList.toggle("tm-rod", !!(a && a.seg)); b.classList.toggle("tm-pausa", !!(a && !a.seg)); });
  if (!a) { if (tituloNosso) { document.title = ORIG_TITULO; tituloNosso = false; } setFavicon(null); return; }
  const rod = !!a.seg, m = mat(a.m);
  if (!tituloNosso) ORIG_TITULO = document.title; // guarda o título normal (com o contador de revisões) para voltar depois
  document.title = `${rod ? "●" : "Pausado ·"} ${fmtCurto(decorrido())} · ${m ? m.nome : "Tempo de estudo"}`; tituloNosso = true; // só texto simples (⏸ vira emoji colorido no Windows)
  setFavicon(rod ? "rod" : "pausa");
}

/* ---------- mini janela flutuante (fica por cima de outras abas e programas; Chrome/Edge no computador) ---------- */
const TEM_MINI = !!(window.documentPictureInPicture && window.documentPictureInPicture.requestWindow);
let mini = null;
function montaMini(w) {
  const g = getComputedStyle(document.documentElement).getPropertyValue("--g").trim() || "#7c3aed";
  w.document.head.innerHTML = `<meta charset="utf-8"><title>Tempo de estudo</title><style>
    *{box-sizing:border-box}html,body{margin:0;height:100%}
    body{font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:14px 16px;color:#1e1536;background:#fff;transition:background-color .2s}
    body.rod{background:#ecfaf3}body.pausa{background:#fff6e6}
    .m{display:flex;align-items:center;gap:8px;min-width:0}.d{flex:none;width:12px;height:12px;border-radius:50%;background:${g}}.n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.92rem}
    .t{font-size:2.3rem;font-weight:800;line-height:1.05;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
    .e{font-size:.74rem;font-weight:700;color:#6b6490}
    .b{display:flex;gap:8px;margin-top:6px}.b button{flex:1;min-height:38px;border:1px solid #d9d0f5;border-radius:11px;background:#fff;color:#4c3d8f;font-family:inherit;font-weight:700;font-size:.82rem;cursor:pointer;outline:none}
    .b button.p{border:0;background:${g};color:#fff}.b button:active{transform:scale(.97)}.b button:focus-visible{box-shadow:0 0 0 3px rgba(124,58,237,.35)}.b button[hidden]{display:none}
  </style>`;
  w.document.body.className = "";
  w.document.body.innerHTML = `<div class="m"><i class="d"></i><b class="n"></b></div><div class="t">00:00:00</div><div class="e"></div><div class="b"><button class="p" data-tm="pause">Pausar</button><button class="f" data-tm="stop">Finalizar</button></div>`;
  w.document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tm]"); if (!b || !S) return; const k = b.dataset.tm;
    if (k === "pause") pausar(); else if (k === "resume") retomar(); else if (k === "stop") finalizar(); else if (k === "start") iniciar();
  });
  w.document.addEventListener("keydown", (e) => { if (e.code === "Space" && !e.repeat && S && S.ativo && S.espaco) { e.preventDefault(); alternar(); } });
  w.addEventListener("pagehide", () => { if (mini === w) mini = null; });
}
async function abrirMini() {
  if (!TEM_MINI || !S) return;
  if (mini) { try { mini.focus(); } catch (e) { /* ignora */ } return; }
  try {
    const w = await window.documentPictureInPicture.requestWindow({ width: 300, height: 190 });
    mini = w; montaMini(w); atualizaMini();
  } catch (e) { A().aviso("O navegador não abriu a janela flutuante"); }
}
function atualizaMini() {
  if (!mini || !S) return;
  const d = mini.document, a = S.ativo, rod = !!(a && a.seg), m = mat(a ? a.m : sel);
  if (!d.body) return;
  const q = (c) => d.querySelector(c); if (!q(".t")) return;
  d.body.className = a ? (rod ? "rod" : "pausa") : "";
  q(".n").textContent = m ? m.nome : "Cadastre uma matéria"; q(".d").style.background = m ? m.cor : "";
  const t = fmtClock(decorrido()); if (q(".t").textContent !== t) q(".t").textContent = t;
  q(".e").textContent = a ? (rod ? "Estudando agora · Espaço pausa" : "Pausado · Espaço retoma") : "Pronto para começar";
  const p = q(".p"), f = q(".f"), nome = !a ? "Iniciar" : rod ? "Pausar" : "Retomar", acao = !a ? "start" : rod ? "pause" : "resume";
  if (p.textContent !== nome) p.textContent = nome; p.dataset.tm = acao; f.hidden = !a; p.disabled = !a && !m;
}

/* ---------- relógio flutuante (aparece nas outras abas) ---------- */
function flut() {
  let f = $("tmFlut");
  if (!f) {
    f = document.createElement("div"); f.id = "tmFlut"; f.className = "tmflut"; f.hidden = true;
    f.innerHTML = `<button type="button" class="tmflut-btn" data-tm="flut" aria-label="Cronômetro de estudo">${I.rel}<i class="tmflut-pulso"></i></button>
      <div class="tmflut-card" role="status"><div class="tmf-mat"><i class="tms-dot" id="tmfDot"></i><b id="tmfMat"></b></div><div class="tmf-time" data-tm-clock>00:00:00</div><small id="tmfEst"></small>
      <div class="tmf-acts"><button type="button" class="pri" id="tmfPausa" data-tm="pause">Pausar</button><button type="button" data-tm="stop">Finalizar</button><button type="button" class="tmf-abrir" data-tm="abrir">Abrir</button></div>${TEM_MINI ? `<button type="button" class="tmf-mini" data-tm="mini">Janela flutuante</button>` : ""}</div>`;
    document.body.appendChild(f);
  }
  return f;
}
const DLG_ESPACO = ["dlgLeitor", "dlgQuestoes"]; // janelas em que o atalho Espaço continua valendo
function acompanhaJanela(f) { // janelas abertas (leitor, questões…) ficam acima de tudo; o relógio entra nelas para continuar visível
  const abertas = document.querySelectorAll("dialog[open]"), alvo = abertas.length ? abertas[abertas.length - 1] : document.body;
  if (f.parentNode !== alvo) alvo.appendChild(f);
}
function atualizaFlut() {
  const f = flut(), a = S && S.ativo, aqui = A() && A().secao === "tempo" && !document.querySelector("dialog[open]");
  acompanhaJanela(f);
  const mostrar = !!(a && A() && A().user && !aqui);
  f.hidden = !mostrar;
  if (!mostrar) { f.classList.remove("aberto"); return; }
  const m = mat(a.m), rod = !!a.seg;
  f.classList.toggle("rodando", rod); f.classList.toggle("pausado", !rod);
  $("tmfDot").style.background = m ? m.cor : "var(--g)"; $("tmfMat").textContent = m ? m.nome : "—";
  $("tmfEst").textContent = rod ? "Estudando · Espaço pausa" : "Pausado · Espaço retoma";
  const b = $("tmfPausa"); b.textContent = rod ? "Pausar" : "Retomar"; b.dataset.tm = rod ? "pause" : "resume";
  f.style.setProperty("--tmc", m ? m.cor : "var(--g)");
}
function atualiza() { atualizaFlut(); atualizaTitulo(); atualizaMini(); if (A() && A().secao === "tempo") render(); }
document.addEventListener("af:ready", () => { if (A() && A().secao === "tempo") render(); });
function relogios() { // chamada a cada segundo: só mexe no texto dos relógios
  if (!S) return;
  const t = S.ativo ? fmtClock(decorrido()) : "00:00:00";
  document.querySelectorAll("[data-tm-clock]").forEach((e) => { if (e.textContent !== t) e.textContent = t; });
  atualizaTitulo(); atualizaMini();
  if (S.ativo && S.ativo.seg && ++tk % 15 === 0) { S.ativo.ult = Date.now(); salvar(false); }
  if (S.ativo && A() && A().secao === "tempo" && tk % 5 === 0 && secEl && per !== "custom") { const r = secEl.querySelector(".tm-res"); if (r && !secEl.contains(document.activeElement)) render(); }
}

/* ---------- eventos ---------- */
document.addEventListener("click", async (e) => {
  const fl = e.target.closest("#tmFlut");
  if (!e.target.closest(".tms")) document.querySelectorAll(".tms-menu").forEach((m) => { m.hidden = true; });
  if (fl && e.target.closest(".tmflut-btn") && matchMedia("(hover:none),(pointer:coarse)").matches) fl.classList.toggle("aberto");
  else if (!fl) { const f = $("tmFlut"); if (f) f.classList.remove("aberto"); }
  const b = e.target.closest("[data-tm]"); if (!b || !S) return;
  const k = b.dataset.tm;
  if (k === "menu") { const mn = b.parentElement.querySelector(".tms-menu"), ab = mn.hidden; document.querySelectorAll(".tms-menu").forEach((m) => { m.hidden = true; }); mn.hidden = !ab; b.setAttribute("aria-expanded", String(ab)); }
  else if (k === "sel") { sel = b.dataset.id; localStorage.setItem("tempo_sel", sel); render(); }
  else if (k === "start") iniciar();
  else if (k === "pause") pausar();
  else if (k === "resume") retomar();
  else if (k === "stop") finalizar();
  else if (k === "mini") abrirMini();
  else if (k === "abrir") { const f = $("tmFlut"); if (f) f.classList.remove("aberto"); A().mostrarSecao("tempo"); }
  else if (k === "per") { per = b.dataset.p; localStorage.setItem("tempo_per", per); render(); }
  else if (k === "add") adicionar();
  else if (k === "man") abrirManual();
  else if (k === "fechaman") { const d = $("dlgTmMan"); if (d) d.close(); }
  else if (k === "addman") adicionarManual();
  else if (k === "delman") {
    const x = S.sess.find((y) => y.id === b.dataset.id && y.man); if (!x) return;
    const m = mat(x.m);
    const ok = await A().uiConfirm(`O lançamento manual de ${fmtHMS(x.s)}${m ? " em “" + m.nome + "”" : ""} (${brData(new Date(x.t))}) será apagado.`, { titulo: "Excluir lançamento?", ok: "Excluir", perigo: true });
    if (!ok) return;
    S.sess = S.sess.filter((y) => y !== x); salvar(true); atualiza(); listaManual(); A().aviso("Lançamento excluído");
  }
  else if (k === "del") {
    const m = mat(b.dataset.id); if (!m) return;
    const t = S.sess.filter((x) => x.m === m.id).reduce((s, x) => s + x.s, 0);
    const ok = await A().uiConfirm(t ? `“${m.nome}” e as ${fmtHMS(t)} de estudo registradas nela serão apagadas. Essa ação não pode ser desfeita.` : `“${m.nome}” será removida.`, { titulo: "Excluir matéria?", ok: "Excluir", perigo: true });
    if (!ok) return;
    if (S.ativo && S.ativo.m === m.id) S.ativo = null;
    S.mats = S.mats.filter((x) => x.id !== m.id); S.sess = S.sess.filter((x) => x.m !== m.id);
    if (sel === m.id) { sel = (S.mats[0] && S.mats[0].id) || ""; localStorage.setItem("tempo_sel", sel); }
    salvar(true); atualiza();
  }
});
/* ---------- tempo manual (janela própria) ---------- */
function listaManual() {
  const ul = $("tmManLista"); if (!ul) return;
  const itens = S.sess.filter((x) => x.man && mat(x.m)).sort((x, y) => y.t - x.t).slice(0, 8);
  ul.innerHTML = itens.map((x) => { const m = mat(x.m); return `<li><i class="tms-dot" style="background:${m.cor}"></i><span class="tm-ln">${esc(m.nome)}</span><span class="tm-lt">${brData(new Date(x.t))}</span><b>${fmtHMS(x.s)}</b><button type="button" class="ico tm-del" data-tm="delman" data-id="${x.id}" aria-label="Excluir lançamento" title="Excluir lançamento">${I.del}</button></li>`; }).join("");
  const t = $("tmManTit"); if (t) t.hidden = !itens.length;
}
function abrirManual() {
  if (!S || !S.mats.length) { A().aviso("Cadastre uma matéria primeiro"); return; }
  let d = $("dlgTmMan");
  if (!d) {
    d = document.createElement("dialog"); d.id = "dlgTmMan"; d.className = "tmman";
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    document.body.appendChild(d);
  }
  const hoje = iso(new Date()), a = S.ativo, atual = (a && a.m) || sel;
  const opts = S.mats.slice().sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR")).map((m) => `<option value="${m.id}" ${m.id === atual ? "selected" : ""}>${esc(m.nome)}</option>`).join("");
  d.innerHTML = `<h3>Adicionar tempo manual</h3>
    <p class="muted" style="margin:0 0 14px">Estudou sem ligar o cronômetro? O tempo entra nos mesmos totais e gráficos.</p>
    <div class="tmman-form">
      <label class="tmman-full">Matéria<select id="tmManMat">${opts}</select></label>
      <label>Data<input type="date" id="tmManData" value="${hoje}" max="${hoje}"></label>
      <label class="tmman-hm">Tempo<span><input type="number" id="tmManH" min="0" max="23" step="1" value="0" inputmode="numeric" aria-label="Horas"><i>h</i><input type="number" id="tmManM" min="0" max="59" step="1" value="30" inputmode="numeric" aria-label="Minutos"><i>min</i></span></label>
    </div>
    <h4 id="tmManTit" class="tmman-tit" hidden>Últimos lançamentos manuais</h4><ul id="tmManLista" class="tmman-lista"></ul>
    <div class="dbtns"><button type="button" data-tm="fechaman">Cancelar</button><button type="button" class="pri" data-tm="addman">Adicionar</button></div>`;
  listaManual();
  if (!d.open) d.showModal();
}
function adicionarManual() {
  const m = $("tmManMat"), d = $("tmManData"), h = $("tmManH"), mi = $("tmManM"); if (!m || !d || !h || !mi) return;
  const mt = mat(m.value), dt = parseIso(d.value);
  const hh = Math.floor(+h.value || 0), mm = Math.floor(+mi.value || 0), seg = hh * 3600 + mm * 60;
  if (!mt) { A().aviso("Escolha uma matéria"); return; }
  if (!dt) { A().aviso("Informe a data"); d.focus(); return; }
  if (hh < 0 || mm < 0 || mm > 59 || hh > 23 || seg < 60) { A().aviso("Informe um tempo entre 1 minuto e 23h59"); h.focus(); return; }
  if (+dt > Date.now()) { A().aviso("A data não pode ser no futuro"); d.focus(); return; }
  S.sess.push({ id: idNovo(), m: mt.id, t: new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 12, 0, 0).getTime(), s: seg, man: 1 });
  salvar(true);
  const dl = $("dlgTmMan"); if (dl) dl.close();
  atualiza(); A().aviso(`Adicionado: ${fmtHMS(seg)} em ${mt.nome}`);
}
function adicionar() {
  const n = $("tmNovaNome"), c = $("tmNovaCor"); if (!n) return;
  const nome = n.value.trim().replace(/\s+/g, " ");
  if (!nome) { n.focus(); return; }
  if (S.mats.some((m) => m.nome.toLowerCase() === nome.toLowerCase())) { A().aviso("Essa matéria já existe"); n.focus(); return; }
  const id = idNovo(); S.mats.push({ id, nome, cor: c.value || CORES[0] }); sel = id; localStorage.setItem("tempo_sel", sel);
  salvar(true); render(); A().aviso("Matéria adicionada");
  const d = secEl.querySelector(".tm-mats"); if (d) d.open = true;
}
document.addEventListener("keydown", (e) => {
  if (e.target && e.target.id === "tmNovaNome" && e.key === "Enter") { e.preventDefault(); adicionar(); return; }
  if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if (!S || !S.ativo || !S.espaco || !A() || !A().user) return;
  const t = e.target;
  if (t && (t.matches && t.matches("input:not([type=checkbox]):not([type=radio]):not([type=color]),textarea,select") || t.isContentEditable)) return;
  const jan = [...document.querySelectorAll("dialog[open]")].pop();
  if (jan && !DLG_ESPACO.includes(jan.id)) return; // caixas pequenas (nome, confirmar, folhas): Espaço continua normal
  e.preventDefault(); alternar();
});
document.addEventListener("keyup", (e) => { const jan = [...document.querySelectorAll("dialog[open]")].pop(); if (e.code === "Space" && S && S.ativo && S.espaco && (!jan || DLG_ESPACO.includes(jan.id))) { const t = e.target; if (t && t.matches && t.matches("button,summary,a")) e.preventDefault(); } });
document.addEventListener("change", (e) => {
  const t = e.target; if (!t || !S) return;
  if (t.dataset && t.dataset.tm === "espaco") { S.espaco = t.checked; salvar(true); return; }
  if (t.dataset && (t.dataset.tm === "de" || t.dataset.tm === "ate")) { cust[t.dataset.tm] = t.value; localStorage.setItem("tempo_cust", JSON.stringify(cust)); render(); return; }
  if (t.classList.contains("tm-cor")) { const m = mat(t.dataset.id); if (m) { m.cor = t.value; salvar(true); atualizaFlut(); render(); } return; }
  if (t.classList.contains("tm-nome")) {
    const m = mat(t.dataset.id), nome = t.value.trim().replace(/\s+/g, " ");
    if (!m) return;
    if (!nome || S.mats.some((x) => x !== m && x.nome.toLowerCase() === nome.toLowerCase())) { t.value = m.nome; if (nome) A().aviso("Essa matéria já existe"); return; }
    m.nome = nome; salvar(true); atualizaFlut(); render();
  }
});
window.addEventListener("storage", (e) => { // pausou/iniciou em outra aba do navegador? esta aba acompanha na hora
  if (!S || !uid || e.key !== chaveLocal() || !e.newValue) return;
  let n = null; try { n = JSON.parse(e.newValue); } catch (x) { return; }
  if (n && Array.isArray(n.mats) && (n.v || 0) > (S.v || 0)) { S = n; if (!mat(sel)) sel = (S.mats[0] && S.mats[0].id) || ""; atualiza(); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && S && S.ativo && S.ativo.seg) { S.ativo.ult = Date.now(); salvar(true); } });
window.addEventListener("pagehide", () => { if (S && S.ativo && S.ativo.seg) { S.ativo.ult = Date.now(); salvar(false); } });

/* ---------- início ---------- */
setInterval(() => {
  const u = A() && A().user;
  if (u && u.uid !== uid) { uid = u.uid; S = null; carrega(); }
  if (!u && S) { S = null; uid = null; atualizaFlut(); }
  atualizaFlut(); relogios();
}, 1000);
document.addEventListener("af:render", () => atualizaFlut());
new MutationObserver(() => atualizaFlut()).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["open"] });
document.addEventListener("close", () => setTimeout(atualizaFlut, 0), true);
const API = { render, nome: NOME_ABA, titulo: () => tituloNosso };
window.addEventListener("load", () => { if (window.AF) window.AF.tempo = API; });
if (window.AF) window.AF.tempo = API;
