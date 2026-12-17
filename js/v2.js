/* v2.js — camada aditiva: Cronograma editável, foto de perfil, painel lateral, barra inferior mobile,
   ícones monocromáticos. NÃO toca em Drive/Firebase: só lê window.AF e grava em chaves próprias do localStorage
   (cronograma_v2:<uid> e perfil_foto_v2:<uid>). */
const AFx = () => window.AF || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => (AFx().user && AFx().user.uid) || "anon";
const KC = () => "cronograma_v2:" + uid();
const KF = () => "perfil_foto_v2:" + uid();
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } };

const IC = {
  cal: '<path d="M7 3v3M17 3v3M4 9h16"/><rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 13h3M8 17h6"/>',
  q: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  cam: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  cfg: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>',
};
const svg = (p, c = "") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

/* =============================================================
   1. CRONOGRAMA (dados do PDF; edição inline; chave separada)
   ============================================================= */
const DEFAULT_ROWS = [
  ["Segunda", "Contabilidade Geral / Avançada", "Direito Tributário", "Direito Constitucional", "Flashcards (Noji/Anki)"],
  ["Terça", "Legislação Tributária (ICMS/ISS)", "Tecnologia da Informação (TI)", "Direito Administrativo", "Revisão 24h (Segunda)"],
  ["Quarta", "Contabilidade Geral / Avançada", "Auditoria Fiscal / Contábil", "Português FGV", "Revisão 24h (Terça)"],
  ["Quinta", "Direito Tributário", "Legislação Tributária (ICMS/ISS)", "Matemática Financeira / Estatística", "Revisão 24h (Quarta)"],
  ["Sexta", "Contabilidade Geral / Avançada", "Tecnologia da Informação (TI)", "Auditoria Fiscal / Contábil", "Revisão 24h (Quinta)"],
  ["Sábado", "Direito Administrativo / Constitucional (Reforço)", "Simulado Curto FGV", "Raciocínio Lógico", "Revisão Acumulada / Caderno de Erros"],
  ["Domingo", "Flashcards e Lei Seca Tributária", "Descanso", "Descanso", "—"],
];
const COLS = [
  ["Bloco 1", "Peso Alto 1", "b1"], ["Bloco 2", "Peso Alto 2", "b2"],
  ["Bloco 3", "Complementar", "b3"], ["Revisão", "Manutenção Diária", "rv"],
];
const SUBJ = [
  ["Contabilidade Geral / Avançada", "contabilidade", "Peso Alto"],
  ["Direito Tributário", "direito tributario", "Peso Alto"],
  ["Legislação Tributária (ICMS/ISS)", "legislacao tributaria", "Peso Alto"],
  ["Tecnologia da Informação (TI)", "tecnologia da informacao", "Peso Alto"],
  ["Auditoria Fiscal / Contábil", "auditoria", "Peso Alto"],
  ["Direito Administrativo", "direito administrativo", ""],
  ["Direito Constitucional", "constitucional", ""],
  ["Português FGV", "portugues", "Complementar"],
  ["Matemática Financeira / Estatística", "matematica", "Complementar"],
  ["Raciocínio Lógico", "raciocinio", "Complementar"],
];
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cloneDefault = () => DEFAULT_ROWS.map((r) => r.slice());
function loadCron() {
  try {
    const j = JSON.parse(lsGet(KC()) || "null");
    if (Array.isArray(j) && j.length === 7 && j.every((r) => Array.isArray(r) && r.length === 5)) return j.map((r) => r.map(String));
  } catch (e) { /* usa o padrão */ }
  return cloneDefault();
}
const saveCron = (rows) => lsSet(KC(), JSON.stringify(rows));

function contar(rows) {
  return SUBJ.map(([nome, chave, peso]) => {
    let n = 0, ref = [];
    rows.forEach((r) => {
      for (let c = 1; c <= 3; c++) {
        const t = norm(r[c]);
        if (!t.includes(chave)) continue;
        if (t.includes("reforco")) ref.push(norm(r[0]).replace(/[^a-z]/g, "")); else n++;
      }
    });
    return { nome, peso, n, ref };
  });
}
function textoFreq(x) {
  let t = x.n + "x";
  if (x.peso) t += ` (${x.peso})`;
  if (x.ref.length) {
    const d = [...new Set(x.ref)];
    t += " + reforço" + (d.length === 1 ? ` ${/^(sabado|domingo)$/.test(d[0]) ? "no" : "na"} ${d[0] === "sabado" ? "sábado" : d[0]}` : "");
  }
  return t;
}
function distHTML(rows) {
  return contar(rows).map((x) => `<div class="cr-d"><span>${esc(x.nome)}</span><b>${esc(textoFreq(x))}</b></div>`).join("");
}
const hojeIdx = () => (new Date().getDay() + 6) % 7;

function secCron() {
  let s = $("#secCronogramaV2");
  if (!s) {
    s = document.createElement("section");
    s.id = "secCronogramaV2"; s.hidden = true;
    ($(".conteudo") || document.body).appendChild(s);
  }
  return s;
}
let selDia = null, modoCron = "dia";
const ABV = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
function renderCron() {
  const el = secCron(), rows = loadCron(), h = hojeIdx();
  if (selDia === null) selDia = h;
  const cab = COLS.map(([a, b], i) => `<th class="w${i}" scope="col"><b>${a}</b><small>${b}</small></th>`).join("");
  const linhas = rows.map((r, i) => `<tr class="${i === h ? "cr-hoje" : ""}${i === selDia ? " sel" : ""}" data-d="${i}" style="--i:${i}">
      <th scope="row" class="cr-dia"><div class="cr-di"><span>${r[0]}</span>${i === h ? "<i>hoje</i>" : ""}</div></th>
      ${COLS.map(([a, b], c) => `<td class="w${c}"><div class="cr-c" contenteditable="true" spellcheck="false" tabindex="0" data-r="${i}" data-c="${c + 1}" data-l="${a} · ${b}">${esc(r[c + 1])}</div></td>`).join("")}
    </tr>`).join("");
  const hoje = rows[h];
  el.innerHTML = `<div class="cr-top">
      <div><span class="cap">Planejamento semanal</span><h2>Cronograma</h2></div>
      <div class="cr-acts"><button type="button" class="cr-reset" data-cr="reset" title="Restaurar o cronograma padrão">${svg(IC.reset)}Restaurar padrão</button>
      <button type="button" class="v2-avbtn" data-v2="eu" aria-label="Configurações">${svg(IC.cfg)}</button></div></div>
    <section class="cr-hero"><div><span class="cap">Hoje · ${hoje[0]}</span><b>${esc(hoje[1])}</b></div>
      <ul>${[2, 3].map((c) => `<li>${esc(hoje[c])}</li>`).join("")}<li class="rv">${esc(hoje[4])}</li></ul></section>
    <div class="cr-days" role="tablist" aria-label="Dia da semana">${ABV.map((a, i) => `<button type="button" role="tab" data-day="${i}" class="${i === selDia ? "on" : ""}${i === h ? " hj" : ""}"><span>${a}</span><i></i></button>`).join("")}</div>
    <div class="cr-mode"><span id="crDiaNome">${rows[selDia][0]}${selDia === h ? " · hoje" : ""}</span><button type="button" data-mode="1">${modoCron === "dia" ? "Ver semana toda" : "Ver um dia"}</button></div>
    <p class="cr-sub">Distribuição por matérias e pesos (Banca FGV) · Ciclo base: 3 matérias/dia + revisão. Toque numa célula para editar.</p>
    <div class="cr-wrap" data-mode="${modoCron}"><table class="cr-table"><caption class="sr">Cronograma semanal de estudos</caption>
      <thead><tr><th scope="col" class="cr-dh">Dia</th>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>
    <details class="cr-dist" open><summary><h3>Distribuição semanal por matéria</h3></summary><p class="cr-note">Sem contar revisões e simulado. Atualiza sozinho quando você edita a tabela.</p>
      <div class="cr-dgrid" id="crDist">${distHTML(rows)}</div></details>`;
  if (mobile()) { const d = $(".cr-dist", el); if (d) d.open = false; }
}
function escolheDia(i) {
  selDia = i;
  $$(".cr-days button").forEach((b) => b.classList.toggle("on", +b.dataset.day === i));
  $$(".cr-table tbody tr").forEach((t) => t.classList.toggle("sel", +t.dataset.d === i));
  const n = $("#crDiaNome"); if (n) n.textContent = loadCron()[i][0] + (i === hojeIdx() ? " · hoje" : "");
}
document.addEventListener("click", (e) => {
  const d = e.target.closest && e.target.closest("[data-day]");
  if (d) { modoCron = "dia"; const w = $(".cr-wrap"); if (w) w.dataset.mode = "dia"; const m = $(".cr-mode button"); if (m) m.textContent = "Ver semana toda"; escolheDia(+d.dataset.day); return; }
  const m = e.target.closest && e.target.closest("[data-mode]");
  if (m) { modoCron = modoCron === "dia" ? "semana" : "dia"; const w = $(".cr-wrap"); if (w) w.dataset.mode = modoCron; m.textContent = modoCron === "dia" ? "Ver semana toda" : "Ver um dia"; }
});
let tx0 = null;
document.addEventListener("touchstart", (e) => { tx0 = e.target.closest && e.target.closest(".cr-wrap") && !e.target.closest(".cr-c:focus") ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener("touchend", (e) => {
  if (tx0 === null || modoCron !== "dia") return;
  const dx = e.changedTouches[0].clientX - tx0; tx0 = null;
  if (Math.abs(dx) > 60) escolheDia(Math.min(6, Math.max(0, selDia + (dx < 0 ? 1 : -1))));
}, { passive: true });
function aoEditar(e) {
  const c = e.target.closest && e.target.closest(".cr-c"); if (!c) return;
  const rows = loadCron();
  rows[+c.dataset.r][+c.dataset.c] = c.textContent.replace(/\s+/g, " ").trim();
  saveCron(rows);
  const d = $("#crDist"); if (d) d.innerHTML = distHTML(rows);
  const hero = $(".cr-hero"); if (hero && +c.dataset.r === hojeIdx()) { const h = rows[hojeIdx()]; hero.querySelector("b").textContent = h[1]; hero.querySelectorAll("li").forEach((li, k) => (li.textContent = h[k === 2 ? 4 : k + 2])); }
  refreshPanel();
}
document.addEventListener("focusout", aoEditar);
document.addEventListener("focusin", (e) => { const c = e.target.closest && e.target.closest(".cr-c"); if (c) c.dataset.orig = c.textContent; });
document.addEventListener("keydown", (e) => {
  const c = e.target.closest && e.target.closest(".cr-c"); if (!c) return;
  if (e.key === "Enter") { e.preventDefault(); c.blur(); }
  else if (e.key === "Escape") { c.textContent = c.dataset.orig ?? c.textContent; c.blur(); }
});
document.addEventListener("paste", (e) => {
  const c = e.target.closest && e.target.closest(".cr-c"); if (!c) return;
  e.preventDefault();
  const t = (e.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " ");
  document.execCommand("insertText", false, t);
});

/* =============================================================
   2. NAVEGAÇÃO: mostrar/ocultar a aba nova sem tocar em mostrarSecao
   ============================================================= */
const SECS = ["Inicio", "Questoes", "Diagnostico", "Caderno", "Conteudo", "Revisao", "Simulado", "Tempo", "Cronograma"];
const secEls = () => SECS.map((k) => $("#sec" + k)).filter(Boolean);
const mobile = () => matchMedia("(max-width:767px)").matches;

function abrirCron() {
  secEls().forEach((e) => (e.hidden = true));
  renderCron();
  secCron().hidden = false;
  $$(".mi").forEach((b) => b.classList.toggle("on", b.dataset.v2 === "cronograma"));
  const g = $("#dlgQuestoes"); if (g && g.open) g.close();
  window.scrollTo({ top: 0 });
  syncUI();
}
function syncUI() {
  const on = !secCron().hidden;
  const app = $("#app");
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  if (app) app.classList.toggle("v2-rp-on", on || vis("#secInicio"));
  document.body.classList.toggle("v2-cron", on);
  $$("#navV2 button").forEach((b) => {
    const k = b.dataset.go;
    b.classList.toggle("on", (k === "cron" && on) || (k === "questoes" && vis("#secQuestoes")) || (k === "tempo" && vis("#secTempo")));
  });
}
new MutationObserver(() => {
  // alguma seção antiga foi aberta → esconde a nova
  const c = secCron();
  if (!c.hidden && secEls().some((e) => !e.hidden)) { c.hidden = true; $$('.mi[data-v2="cronograma"]').forEach((b) => b.classList.remove("on")); }
  syncUI();
}).observe($(".conteudo") || document.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });

document.addEventListener("click", (e) => {
  const t = e.target;
  const go = t.closest && t.closest("[data-v2],[data-go],[data-cr]");
  if (!go) return;
  if (go.dataset.v2 === "cronograma" || go.dataset.go === "cron") { e.preventDefault(); e.stopImmediatePropagation(); abrirCron(); return; }
  if (go.dataset.go === "questoes" || go.dataset.go === "tempo") { e.preventDefault(); e.stopImmediatePropagation(); const b = $(`.mi[data-sec="${go.dataset.go}"]`); if (b) b.click(); return; }
  if (go.dataset.v2 === "eu") { e.preventDefault(); e.stopImmediatePropagation(); const b = $('.mi[data-sec="eu"]'); if (b) b.click(); return; }
  if (go.dataset.v2 === "foto") { e.preventDefault(); e.stopImmediatePropagation(); $("#v2File").click(); return; }
  if (go.dataset.v2 === "fotodel") { e.preventDefault(); e.stopImmediatePropagation(); lsDel(KF()); aplicarFoto(); refreshPanel(); return; }
  if (go.dataset.cr === "reset") {
    e.preventDefault(); e.stopImmediatePropagation();
    const ok = AFx().uiConfirm ? AFx().uiConfirm("Restaurar o cronograma para o padrão do PDF? Suas edições serão perdidas.") : Promise.resolve(confirm("Restaurar o cronograma padrão?"));
    Promise.resolve(ok).then((v) => { if (v) { lsDel(KC()); renderCron(); refreshPanel(); AFx().aviso && AFx().aviso("Cronograma restaurado."); } });
  }
}, true);

/* barra inferior (mobile): só Cronograma, Questões e Timer */
function montarNav() {
  if ($("#navV2")) return;
  const n = document.createElement("nav");
  n.id = "navV2"; n.setAttribute("aria-label", "Principal");
  n.innerHTML = [["cron", "Cronograma", IC.cal], ["questoes", "Questões", IC.q], ["tempo", "Timer", IC.timer]]
    .map(([k, t, p]) => `<button type="button" data-go="${k}">${svg(p)}<span>${t}</span></button>`).join("");
  ($("#app") || document.body).appendChild(n);
}
function montarCfg() {
  const f = $(".sfoot"); if (!f || $(".v2-cfg")) return;
  const b = document.createElement("button");
  b.type = "button"; b.className = "v2-cfg"; b.dataset.v2 = "eu"; b.title = "Configurações";
  b.innerHTML = svg(IC.cfg) + '<span class="lb">Configurações</span>';
  f.prepend(b);
}
function soRoxo() {
  const h = document.documentElement, p = h.getAttribute("data-paleta");
  if (p !== "roxo" && p !== "roxobranco") { h.removeAttribute("data-tema"); h.setAttribute("data-paleta", "roxobranco"); lsSet("paleta_v2", "roxobranco"); }
  $$("[data-paleta-op]").forEach((b) => { if (!/^(roxo|roxobranco)$/.test(b.dataset.paletaOp)) b.remove(); });
}
function montarMenuDesktop() {
  const menu = $("#menu"); if (!menu || $('.mi[data-v2="cronograma"]')) return;
  const b = document.createElement("button");
  b.className = "mi"; b.dataset.v2 = "cronograma"; b.title = "Cronograma";
  b.innerHTML = svg(IC.cal) + '<span class="lb">Cronograma</span>';
  const ini = $('.mi[data-sec="inicio"]', menu);
  if (ini) ini.after(b); else menu.prepend(b);
}

/* =============================================================
   3. FOTO DE PERFIL (Canvas 256×256, chave separada)
   ============================================================= */
function montarFile() {
  if ($("#v2File")) return;
  const f = document.createElement("input");
  f.type = "file"; f.id = "v2File"; f.accept = "image/jpeg,image/png,image/webp"; f.hidden = true;
  document.body.appendChild(f);
  f.addEventListener("change", () => {
    const file = f.files && f.files[0]; f.value = "";
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) { AFx().aviso && AFx().aviso("Escolha uma imagem .jpg, .png ou .webp."); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
      const m = Math.min(img.width, img.height), sx = (img.width - m) / 2, sy = (img.height - m) / 2;
      const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, sx, sy, m, m, 0, 0, S, S);
      URL.revokeObjectURL(url);
      if (!lsSet(KF(), c.toDataURL("image/jpeg", 0.86))) AFx().aviso && AFx().aviso("Não foi possível salvar a foto (armazenamento cheio).");
      aplicarFoto(); refreshPanel();
    };
    img.onerror = () => { URL.revokeObjectURL(url); AFx().aviso && AFx().aviso("Não consegui ler essa imagem."); };
    img.src = url;
  });
}
const nomeUsuario = () => (lsGet("nome_exibicao") || (((AFx().user && (AFx().user.displayName || AFx().user.email)) || "").split("@")[0].split(/[._\s-]/)[0]) || "").replace(/^./, (c) => c.toUpperCase());
function aplicarFoto() {
  const f = lsGet(KF());
  $$(".ei-user i,.eu-av,.rp-av,#avatar").forEach((el) => {
    if (f) { el.style.backgroundImage = `url(${f})`; el.classList.add("v2-photo"); }
    else { el.style.backgroundImage = ""; el.classList.remove("v2-photo"); }
  });
}

/* =============================================================
   4. PAINEL DIREITO (desktop): perfil, progresso, resumo, gráfico
   ============================================================= */
function montarPainel() {
  const app = $("#app"); if (!app || $("#rpanel")) return;
  const p = document.createElement("aside"); p.id = "rpanel"; p.setAttribute("aria-label", "Resumo");
  app.appendChild(p); refreshPanel();
}
function hist() { try { return JSON.parse(lsGet("hist_dia") || "{}"); } catch (e) { return {}; } }
const iso = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
function refreshPanel() {
  const p = $("#rpanel"); if (!p) return;
  const H = hist(), hoje = new Date(), meta = Math.max(1, parseInt(lsGet("meta_dia") || "20", 10) || 20);
  const dias = [...Array(7)].map((_, i) => { const d = new Date(hoje); d.setDate(d.getDate() - (6 - i)); return d; });
  const v = dias.map((d) => H[iso(d)] || [0, 0]);
  const [ac, er] = v[6], feitas = ac + er, pct = Math.min(100, Math.round((feitas / meta) * 100));
  const sem = v.reduce((s, x) => s + x[0] + x[1], 0), semAc = v.reduce((s, x) => s + x[0], 0);
  const taxa = sem ? Math.round((semAc / sem) * 100) : null;
  const mx = Math.max(5, ...v.map((x) => x[0] + x[1]));
  const abv = ["D", "S", "T", "Q", "Q", "S", "S"];
  const barras = v.map(([a, e], i) => {
    const t = a + e, hh = Math.max(t ? 8 : 4, (t / mx) * 100), ha = t ? (a / t) * 100 : 0;
    const dd = dias[i], tip = `${String(dd.getDate()).padStart(2, "0")}/${String(dd.getMonth() + 1).padStart(2, "0")} · ${a} acertos · ${e} erros`;
    return `<div class="rp-col${i === 6 ? " on" : ""}"><div class="rp-bar" data-tip="${tip}" tabindex="0" style="height:${hh}%"><i style="height:${ha}%"></i></div><span>${abv[dd.getDay()]}</span></div>`;
  }).join("");
  const rows = loadCron(), h = rows[hojeIdx()];
  const nome = nomeUsuario() || "Conta";
  const f = lsGet(KF());
  p.innerHTML = `<div class="rp-prof">
      <button type="button" class="rp-avw" data-v2="foto" aria-label="Alterar foto de perfil" title="Alterar foto">
        <span class="rp-av${f ? " v2-photo" : ""}" ${f ? `style="background-image:url(${f})"` : ""}>${f ? "" : esc((nome || "?").charAt(0))}</span>
        <span class="rp-cam">${svg(IC.cam)}</span></button>
      <b>${esc(nome)}</b><small>${esc((AFx().user && AFx().user.email) || "")}</small>
      ${f ? '<button type="button" class="rp-del" data-v2="fotodel">Remover foto</button>' : ""}</div>
    <section class="rp-card"><div class="rp-r"><span>Meta do dia</span><b>${feitas}<small>/${meta}</small></b></div>
      <div class="rp-track"><i style="width:${pct}%"></i></div></section>
    <section class="rp-card"><div class="rp-stats"><div><small>Semana</small><b>${sem}</b></div><div><small>Acerto</small><b>${taxa === null ? "—" : taxa + "%"}</b></div></div></section>
    <section class="rp-card"><h4>Questões · 7 dias</h4><div class="rp-chart">${barras}</div></section>
    <section class="rp-card"><h4>Hoje · ${h[0]}</h4><ul class="rp-list">${[1, 2, 3].map((c) => `<li>${esc(h[c])}</li>`).join("")}</ul></section>`;
}
document.addEventListener("af:render", () => { refreshPanel(); aplicarFoto(); });
setInterval(() => { if (!document.hidden) refreshPanel(); }, 20000);
window.addEventListener("storage", () => { refreshPanel(); aplicarFoto(); });

/* =============================================================
   5. ÍCONES MONOCROMÁTICOS no lugar de emojis (só texto exibido)
   ============================================================= */
const P = (d) => `<svg class="v2-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const MAPA = {
  "🗑": P('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'), "✏": P('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>'),
  "⚙": P('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'),
  "☁": P('<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 11a3.5 3.5 0 0 1-.5 7z"/>'),
  "✅": P('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'), "❌": P('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  "⚠": P('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.1"/>'), "⏳": P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  "🔍": P('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'), "📤": P('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'),
  "🔄": P('<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>'), "🔁": P('<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>'),
  "⚪": '<i class="v2-dot" style="--d:#94a3b8"></i>', "🔴": '<i class="v2-dot" style="--d:#c2410c"></i>',
  "🟡": '<i class="v2-dot" style="--d:#d19a1f"></i>', "🟢": '<i class="v2-dot" style="--d:#2bb283"></i>',
};
const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B50}\u{2B06}\u{23F0}-\u{23F3}\u{231B}\uFE0F\u200D]/u;
const EMO_G = new RegExp(EMO.source, "gu");
const KEEP = new Set(["✕", "✓", "✂", "✔"]);
function limpaNo(root) {
  if (!root || root.nodeType === 8) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (!EMO.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA|TITLE)$/.test(p.tagName) || p.isContentEditable) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const lista = []; while (w.nextNode()) lista.push(w.currentNode);
  lista.forEach((n) => {
    const tx = n.nodeValue, par = n.parentElement;
    const temIcone = [...tx].some((ch) => MAPA[ch]);
    if (par && par.tagName === "OPTION") { n.nodeValue = tx.replace(EMO_G, "").replace(/^\s+/, ""); return; }
    if (!temIcone) { n.nodeValue = tx.replace(EMO_G, "").replace(/^\s+/, " ").replace(/^ (?=\S)/, par && par.firstChild === n ? "" : " "); return; }
    const frag = document.createElement("span"); frag.style.display = "contents";
    let out = "";
    for (const ch of tx) {
      if (KEEP.has(ch)) out += esc(ch);
      else if (MAPA[ch]) out += MAPA[ch];
      else if (EMO.test(ch)) out += "";
      else out += esc(ch);
    }
    frag.innerHTML = out; n.replaceWith(frag);
  });
}
let fila = new Set(), agendado = false;
function agenda(n) {
  fila.add(n);
  if (agendado) return; agendado = true;
  requestAnimationFrame(() => { agendado = false; const l = [...fila]; fila = new Set(); l.forEach((x) => { if (x.isConnected) limpaNo(x.nodeType === 3 ? x.parentNode : x); }); aplicarFoto(); injetaEu(); soRoxo(); });
}
new MutationObserver((ms) => ms.forEach((m) => {
  if (m.type === "characterData") agenda(m.target);
  else m.addedNodes.forEach((n) => { if (n.nodeType === 1 || n.nodeType === 3) agenda(n); });
})).observe(document.body, { childList: true, characterData: true, subtree: true });

/* botão "Alterar foto" dentro da folha "Eu" (criada dinamicamente pelo app) */
function injetaEu() {
  const l = $("#dlgEu .eu-list"); if (!l || $("[data-v2=foto]", l)) return;
  const b = document.createElement("button"); b.type = "button"; b.dataset.v2 = "foto";
  b.innerHTML = svg(IC.cam) + "Alterar foto de perfil"; l.prepend(b);
}

/* =============================================================
   6. TOOLTIP nos gráficos de barras do desempenho (somente leitura)
   ============================================================= */
let tip;
document.addEventListener("mouseover", (e) => {
  const r = e.target.closest && e.target.closest(".eg svg rect[width='28']"); if (!r) return;
  const i = Math.round((+r.getAttribute("x") - 24) / 43); if (i < 0 || i > 13) return;
  const d = new Date(); d.setDate(d.getDate() - (13 - i));
  const [a, er] = hist()[iso(d)] || [0, 0];
  if (!tip) { tip = document.createElement("div"); tip.className = "v2-tip"; document.body.appendChild(tip); }
  tip.innerHTML = `<b>${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}</b><span>${a} acertos</span><span>${er} erros</span>`;
  tip.style.opacity = 1;
});
document.addEventListener("mousemove", (e) => { if (tip && tip.style.opacity === "1") { tip.style.left = Math.min(innerWidth - 150, e.clientX + 14) + "px"; tip.style.top = e.clientY - 56 + "px"; } });
document.addEventListener("mouseout", (e) => { if (tip && e.target.closest && e.target.closest(".eg svg rect")) tip.style.opacity = 0; });

function gradiente() {
  if ($("#v2grad")) return;
  document.body.insertAdjacentHTML("beforeend", '<svg id="v2grad" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="v2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--g)"/><stop offset="1" style="stop-color:var(--g-2)"/></linearGradient></defs></svg>');
}

/* =============================================================
   7. Inicialização
   ============================================================= */
function iniciar() {
  soRoxo(); montarCfg(); montarMenuDesktop(); montarNav(); montarFile(); montarPainel(); gradiente(); secCron();
  limpaNo(document.body); aplicarFoto(); syncUI();
  if (mobile() && $("#secInicio") && !$("#secInicio").hidden) abrirCron();
}
document.addEventListener("af:ready", () => setTimeout(iniciar, 60));
if ($("#app") && !$("#app").hidden) iniciar();
matchMedia("(max-width:767px)").addEventListener("change", (e) => { if (e.matches && $("#secInicio") && !$("#secInicio").hidden) abrirCron(); });
