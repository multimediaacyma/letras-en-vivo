import { watch, watchConnection } from "../comun/firebase.js?v=10";
import { cache } from "../comun/modelo.js?v=10";
const $ = (id) => document.getElementById(id);
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) { if (a === "on") for (const [ev, f] of Object.entries(v)) e.addEventListener(ev, f); else if (a === "text") e.textContent = v; else e.setAttribute(a, v); } k.forEach((x) => e.append(x)); return e; };
let songs = cache.load("songs") || {}, setlist = (cache.load("setlist") || {}).songIds || [], live = cache.load("live");
let size = Number(localStorage.getItem("lev:size")) || 32, modo = "vivo", lista = "hoy", abierta = null;

// Tema claro / oscuro
const aplicarTema = () => { const c = localStorage.getItem("lev:tema") === "claro"; document.body.classList.toggle("claro", c); $("tema").textContent = c ? "☾" : "☀"; };
$("tema").onclick = () => { localStorage.setItem("lev:tema", localStorage.getItem("lev:tema") === "claro" ? "oscuro" : "claro"); aplicarTema(); };
aplicarTema();

watchConnection((ok) => { $("dot").className = "dot" + (ok ? " ok" : ""); $("conn").textContent = ok ? "Conectado" : "Sin conexión · mostrando lo último"; });
watch("songs", (s) => { songs = s || {}; cache.save("songs", songs); render(); });
watch("setlists/hoy", (s) => { setlist = s && s.songIds ? Object.values(s.songIds) : []; cache.save("setlist", { songIds: setlist }); renderLista(); });
watch("live", (l) => { if (!l) return; live = l; cache.save("live", l); render(); });

// Modos
function setModo(m) {
  modo = m; $("mVivo").className = m === "vivo" ? "on" : ""; $("mExp").className = m === "exp" ? "on" : "";
  $("vVivo").classList.toggle("hide", m !== "vivo"); $("vExp").classList.toggle("hide", m !== "exp"); render();
}
$("mVivo").onclick = () => setModo("vivo"); $("mExp").onclick = () => setModo("exp");
$("bandaIr").onclick = () => setModo("vivo");
$("mas").onclick = () => { size = Math.min(72, size + 4); localStorage.setItem("lev:size", size); render(); };
$("menos").onclick = () => { size = Math.max(16, size - 4); localStorage.setItem("lev:size", size); render(); };

const cancionEnVivo = () => (live && live.songId && songs[live.songId]) || null;

function renderVivo() {
  $("actual").style.fontSize = size + "px"; $("sig").style.fontSize = Math.round(size * 0.7) + "px";
  $("proxLabel").textContent = ""; $("sig").textContent = "";
  if (live && live.mode === "verse" && live.verse) {
    $("titulo").textContent = live.verse.ref; $("meta").textContent = "Reina-Valera 1909";
    $("actual").textContent = live.screen === "live" ? live.verse.text : ""; return;
  }
  const song = cancionEnVivo();
  if (!song || !song.sections || !song.sections[live.sectionIdx || 0]) { $("titulo").textContent = "Esperando al operador…"; $("meta").textContent = ""; $("actual").textContent = ""; return; }
  const i = live.sectionIdx || 0, s = song.sections[i], n = song.sections[i + 1], oculto = live.screen !== "live";
  $("titulo").textContent = song.title; $("meta").textContent = [song.key ? "Tono " + song.key : "", song.bpm ? song.bpm + " BPM" : "", s.label].filter(Boolean).join(" · ");
  $("actual").textContent = oculto ? "" : s.text;
  $("proxLabel").textContent = !oculto && n ? "SIGUE · " + n.label.toUpperCase() : ""; $("sig").textContent = !oculto && n ? n.text : "";
}

function renderLista() {
  if (modo !== "exp") return;
  const q = $("buscar").value.trim().toLowerCase();
  $("tHoy").className = lista === "hoy" ? "on" : ""; $("tTodas").className = lista === "todas" ? "on" : "";
  let items = lista === "hoy" ? setlist.filter((id) => songs[id]).map((id) => ({ id, ...songs[id] })) : Object.entries(songs).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.title || "").localeCompare(b.title || "", "es"));
  if (q) items = items.filter((s) => (s.title || "").toLowerCase().includes(q) || (s.author || "").toLowerCase().includes(q));
  $("items").innerHTML = "";
  items.forEach((s, k) => $("items").append(el("button", { class: "item", on: { click: () => abrir(s.id) } },
    lista === "hoy" ? el("b", { text: String(k + 1), style: "min-width:22px;color:var(--accent)" }) : document.createTextNode(""),
    el("span", { class: "grow" }, el("b", { text: s.title || "Sin título" }), el("small", { text: [s.author, s.key ? "Tono " + s.key : "", s.bpm ? s.bpm + " BPM" : ""].filter(Boolean).join(" · ") })))));
  if (!items.length) $("items").append(el("div", { class: "muted", text: lista === "hoy" && !q ? "El setlist de hoy todavía está vacío. Mirá la pestaña «Todas»." : "No encontré canciones." }));
}
$("buscar").addEventListener("input", renderLista);
$("tHoy").onclick = () => { lista = "hoy"; renderLista(); }; $("tTodas").onclick = () => { lista = "todas"; renderLista(); };

function abrir(id) { abierta = id; $("lista").classList.add("hide"); $("detalle").classList.remove("hide"); renderDetalle(); window.scrollTo(0, 0); }
$("volver").onclick = () => { abierta = null; $("detalle").classList.add("hide"); $("lista").classList.remove("hide"); };
function renderDetalle() {
  const s = abierta && songs[abierta]; if (!s) return;
  $("dTit").textContent = s.title; $("dMeta").textContent = [s.author, s.key ? "Tono " + s.key : "", s.bpm ? s.bpm + " BPM" : ""].filter(Boolean).join(" · ");
  $("dPartes").style.fontSize = Math.round(size * 0.75) + "px"; $("dPartes").innerHTML = "";
  (s.sections || []).forEach((p) => $("dPartes").append(el("div", { class: "parte" }, el("div", { class: "et", text: p.label }), el("div", { class: "tx", text: p.text }))));
}
function renderBanda() {
  const s = cancionEnVivo(), verso = live && live.mode === "verse" && live.verse;
  $("enVivoBanda").classList.toggle("hide", !(s || verso)); $("bandaTit").textContent = verso ? live.verse.ref : s ? s.title : "";
}
function render() { renderVivo(); renderBanda(); renderLista(); if (abierta) renderDetalle(); }
render();
