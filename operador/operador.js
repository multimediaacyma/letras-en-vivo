import { auth, watch, write, patch, borrar, watchConnection, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "../comun/firebase.js?v=10";
import { SONG_PRUEBA, SONG_PRUEBA_ID, LIVE_INICIAL } from "../comun/modelo.js?v=10";
import { parseTexto, formatSecciones, paginar, CFG_DEFECTO } from "../comun/letras.js?v=10";
import { driveFolderUrl } from "../comun/config.js?v=10";
import { iniciarBiblia } from "./biblia.js?v=10";
import { iniciarFondo } from "./fondo.js?v=10";
import { idDeDrive, urlAudio, mmss, idDeCarpeta, normalizar, quitarExtension, listarCarpeta, leerLetra, hayClave } from "../comun/drive.js?v=10";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === "on") Object.entries(v).forEach(([ev, fn]) => e.addEventListener(ev, fn));
    else if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  });
  kids.flat().forEach((c) => c && e.append(c));
  return e;
};

let user = null, songs = {}, live = null, song = null, setlist = [];
let auto = true, rec = null, lastAuto = null, editId = null;
let songUnsub = null, songIdSuscripto = null;
const audio = $("audio");

// ---------- Conexión y sesión ----------
watchConnection((ok) => { $("dot").className = "dot" + (ok ? " ok" : ""); $("conn").textContent = ok ? "Conectado" : "Sin conexión"; });
onAuthStateChanged(auth, (u) => {
  user = u;
  $("login").classList.toggle("hide", !!u); $("app").classList.toggle("hide", !u); $("salir").classList.toggle("hide", !u);
  $("quien").textContent = u ? u.email : "";
});
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); $("err").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("email").value, $("pass").value); }
  catch (err) { $("err").textContent = "No se pudo ingresar. Revisá correo y contraseña."; }
});
$("salir").onclick = () => signOut(auth);

let msgT = null;
function msg(t) { const m = $("msg"); m.textContent = t || ""; m.classList.toggle("hide", !t); clearTimeout(msgT); if (t) msgT = setTimeout(() => m.classList.add("hide"), 6000); }
async function seguro(fn) {
  try { await fn(); msg(""); }
  catch (e) { msg(/permission/i.test(e.message || "") || e.code === "PERMISSION_DENIED" ? "Sin permiso: este usuario no está cargado como operador (ver GUIA.md)." : "Error: " + e.message); }
}

// ---------- Datos en tiempo real ----------
watch("songs", (s) => { songs = s || {}; renderBib(); renderSet(); renderVivo(); });
watch("setlists/hoy", (v) => { setlist = (v && v.songIds) || []; renderSet(); renderVivo(); });
watch("live", (l) => {
  live = l;
  if (l && l.songId && l.songId !== songIdSuscripto) {
    if (songUnsub) songUnsub();
    songIdSuscripto = l.songId; song = null; lastAuto = null;
    songUnsub = watch("songs/" + l.songId, (s) => { song = s; cargarAudio(); renderVivo(); });
  }
  renderVivo();
});

// ---------- Pestañas ----------
const PAGINAS = ["inicio", "vivo", "bib", "biblia", "set", "ajustes"];
function tab(n) {
  PAGINAS.forEach((x) => { $("t-" + x).classList.toggle("hide", x !== n); $("n-" + x).className = "nav" + (x === n ? " on" : ""); });
  window.scrollTo(0, 0);
  if (n === "vivo" && $("prevFrame").getAttribute("src") === "about:blank") $("prevFrame").src = "../proyeccion/?v=10&embed=1";
  if (n === "inicio" && $("iFrame").getAttribute("src") === "about:blank") $("iFrame").src = "../proyeccion/?v=10&embed=1";
}
PAGINAS.forEach((x) => ($("n-" + x).onclick = () => tab(x)));
$("i-bib").onclick = () => tab("bib"); $("i-biblia").onclick = () => tab("biblia"); $("i-vivo").onclick = () => tab("vivo");
$("q-ultima").onclick = () => tab("vivo"); $("q-set").onclick = () => tab("set");
// Abre la pantalla de proyección; si hay un segundo monitor/proyector conectado, la lleva ahí a pantalla completa
async function abrirProy() {
  const url = new URL("../proyeccion/", location.href).href;
  try {
    if (window.getScreenDetails) {
      const d = await window.getScreenDetails();
      const otra = d.screens.find((x) => x !== d.currentScreen);
      if (otra) {
        const w = window.open(url, "proyeccion", "left=" + otra.availLeft + ",top=" + otra.availTop + ",width=" + otra.availWidth + ",height=" + otra.availHeight);
        if (w) { msg("Pantalla abierta en el segundo monitor. Hacé clic dentro de ella para pasar a pantalla completa."); return; }
      }
    }
  } catch (e) { /* sin permiso: se abre normal */ }
  window.open(url, "proyeccion");
  msg("Arrastrá la ventana nueva al proyector y hacé clic dentro para pantalla completa.");
}
$("abrirProy").onclick = abrirProy; $("q-proy").onclick = abrirProy;
$("q-mus").onclick = async () => {
  const url = new URL("../musicos/", location.href).href;
  try { await navigator.clipboard.writeText(url); msg("Enlace de músicos copiado: " + url); } catch (e) { msg("Enlace de músicos: " + url); }
};
const enVivo = () => !$("t-vivo").classList.contains("hide") || !$("t-inicio").classList.contains("hide");

// ---------- Biblia y música de fondo ----------
const biblia = iniciarBiblia({ $, el, patch, write, watch, seguro, msg, getLive: () => live, tab });
const fondo = iniciarFondo({ $, el, msg, getLive: () => live, audioCancion: () => audio });

// ---------- En vivo ----------
const idx = () => (live && live.sectionIdx) || 0;
function renderVivo() {
  const screen = (live && live.screen) || "live";
  // Chips del setlist
  $("chips").innerHTML = "";
  setlist.forEach((id, i) => { if (songs[id]) $("chips").append(el("button", { class: id === (live && live.songId) ? "on" : "", text: (i + 1) + " · " + songs[id].title, on: { click: () => elegir(id) } })); });
  if (live && live.mode === "verse" && live.verse) {
    $("titulo").textContent = live.verse.ref; $("meta").textContent = "Versículo · " + (live.screen === "live" ? "EN VIVO" : live.screen === "black" ? "PANTALLA NEGRA" : "PANTALLA BLANCA"); $("partes").innerHTML = ""; $("pbadge").textContent = $("meta").textContent.split(" · ")[1];
    $("negra").className = live.screen === "black" ? "on" : ""; $("blanca").className = live.screen === "white" ? "on" : ""; renderInicio(); return;
  }
  if (!song || !song.sections) {
    $("titulo").textContent = "Elegí una canción"; $("meta").textContent = "Desde Listas o Música."; $("partes").innerHTML = ""; $("barra").classList.add("hide");  renderInicio(); return;
  }
  const i = idx();
  $("titulo").textContent = song.title;
  $("meta").textContent = [song.key ? "Tono " + song.key : "", song.bpm ? song.bpm + " BPM" : "", "Parte " + (i + 1) + " de " + song.sections.length, screen === "live" ? "EN VIVO" : screen === "black" ? "PANTALLA NEGRA" : "PANTALLA BLANCA"].filter(Boolean).join(" · ");
  $("partes").innerHTML = "";
  song.sections.forEach((s, k) => {
    const b = el("button", { class: "sec" + (k === i ? " on" : ""), on: { click: () => ir(k) } }, el("b", { text: (k + 1) + " · " + s.label }), el("span", { class: "t", text: typeof s.t === "number" ? mmss(s.t) : "" }), document.createTextNode("\n" + s.text));
    $("partes").append(b);
  });
  $("negra").className = screen === "black" ? "on" : ""; $("blanca").className = screen === "white" ? "on" : "";
  $("barra").classList.toggle("hide", !song.audioFileId); $("barraTit").textContent = song.title;
  const sec = song.sections[i], sig = song.sections[i + 1];
  $("pbadge").textContent = screen === "live" ? "EN VIVO" : screen === "black" ? "PANTALLA NEGRA" : "PANTALLA BLANCA";
  renderInicio();
  const tieneTiempos = song.sections.some((s) => typeof s.t === "number");
  $("auto").className = "small" + (auto ? " on" : ""); $("auto").textContent = "Auto: " + (auto ? "SÍ" : "NO") + (tieneTiempos ? "" : " (sin tiempos)");
  $("grabar").textContent = rec ? "Terminar y guardar" : "Grabar tiempos"; $("grabar").className = "small" + (rec ? " primary" : "");
  $("barra").classList.toggle("rec", !!rec);
  $("recmsg").textContent = rec ? "Grabando: tocá «Siguiente» (o Espacio) justo cuando empiece cada parte." : "";
}
function renderInicio() {
  renderListaInicio();
  $("qUltima").textContent = song && song.title ? song.title : "ninguna todavía";
  $("qSet").textContent = setlist.length ? setlist.length + (setlist.length === 1 ? " canción" : " canciones") : "vacío";
  const screen = (live && live.screen) || "live";
  $("iBadge").textContent = screen === "live" ? "EN VIVO" : screen === "black" ? "PANTALLA NEGRA" : "PANTALLA BLANCA";
  $("iNegra").className = screen === "black" ? "on" : ""; $("iBlanca").className = screen === "white" ? "on" : "";
  if (live && live.mode === "verse" && live.verse) { $("iTitulo").textContent = live.verse.ref; $("iMeta").textContent = "Versículo · Reina-Valera 1909"; $("iPartes").innerHTML = ""; return; }
  if (!song || !song.sections) { $("iTitulo").textContent = "Elegí una canción"; $("iMeta").textContent = "Tocá una canción de la lista para proyectarla."; $("iPartes").innerHTML = ""; return; }
  const i = idx(), pags = paginasDe(i);
  $("iTitulo").textContent = song.title;
  $("iMeta").textContent = ["Parte " + (i + 1) + " de " + song.sections.length, pags > 1 ? "pantalla " + (subActual() + 1) + " de " + pags : ""].filter(Boolean).join(" · ");
  $("iPartes").innerHTML = "";
  song.sections.forEach((s, k) => $("iPartes").append(el("button", { class: "sec" + (k === i ? " on" : ""), on: { click: () => ir(k) } }, el("b", { text: (k + 1) + " · " + s.label }), document.createTextNode("\n" + s.text))));
}
function renderListaInicio() {
  const q = $("iBuscar").value.trim().toLowerCase(), cur = live && live.songId;
  $("iLista").innerHTML = "";
  const todas = Object.entries(songs).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.title || "").localeCompare(b.title || "", "es")).filter((s) => !q || (s.title || "").toLowerCase().includes(q));
  todas.forEach((s) => $("iLista").append(el("button", { class: "item" + (s.id === cur ? " on" : ""), style: "justify-content:flex-start;text-align:left", on: { click: () => elegir(s.id, false) } }, el("span", { class: "grow", text: s.title }), el("span", { class: "muted", style: s.id === cur ? "color:inherit" : "", text: s.audioFileId ? "♪" : "" }))));
  if (!todas.length) $("iLista").append(el("div", { class: "muted", text: "Todavía no hay canciones." }));
}
$("iBuscar").addEventListener("input", renderListaInicio);
$("iAnt").onclick = () => avanzar(-1); $("iSig").onclick = () => avanzar(1);
$("iNegra").onclick = () => pantalla("black"); $("iBlanca").onclick = () => pantalla("white");
$("iAmas").onclick = () => $("aMas").click(); $("iAmenos").onclick = () => $("aMenos").click();
function elegir(id, ir = true) { seguro(() => patch("live", { mode: "song", songId: id, sectionIdx: 0, sub: 0, screen: "live", ts: Date.now() })); if (ir) tab("vivo"); }
function siguienteDelSetlist() { const i = setlist.indexOf(live && live.songId); return i >= 0 && i < setlist.length - 1 ? setlist[i + 1] : null; }
const cfg = () => ({ ...CFG_DEFECTO, ...((live && live.cfg) || {}) });
const subActual = () => (live && live.sub) || 0;
const paginasDe = (k) => (song && song.sections && song.sections[k] ? paginar(song.sections[k].text, cfg().lines).length : 1);
// Avanza o retrocede: primero las pantallas de una misma parte (si hay límite de líneas), después las partes
function avanzar(d) {
  if (live && live.mode === "verse") return biblia.pasar(d);
  if (!song || !song.sections) return;
  const i = idx(), sub = subActual();
  if (!rec && d > 0 && sub + 1 < paginasDe(i)) return void seguro(() => patch("live", { sub: sub + 1, ts: Date.now() }));
  if (!rec && d < 0 && sub > 0) return void seguro(() => patch("live", { sub: sub - 1, ts: Date.now() }));
  if (d < 0 && i > 0) { ir(i - 1, !rec ? paginasDe(i - 1) - 1 : 0); return; }
  ir(i + d);
}
function ir(i, sub = 0) {
  if (!song || !song.sections) return;
  const n = song.sections.length;
  if (i >= n) { if (rec) { terminarGrabacion(); return; } const sig = siguienteDelSetlist(); if (sig) elegir(sig); return; }
  const k = Math.max(0, i);
  if (rec && k > idx()) rec.times[k] = audio.currentTime;
  seguro(() => patch("live", { mode: "song", songId: live.songId, sectionIdx: k, sub, screen: "live", ts: Date.now() }));
}
function pantalla(m) { const cur = (live && live.screen) || "live"; seguro(() => patch("live", { screen: cur === m ? "live" : m, ts: Date.now() })); }
$("sig").onclick = () => avanzar(1); $("ant").onclick = () => avanzar(-1);
$("negra").onclick = () => pantalla("black"); $("blanca").onclick = () => pantalla("white");
document.addEventListener("keydown", (e) => {
  if (!user || !enVivo() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); avanzar(1); }
  else if (e.key === "ArrowLeft") avanzar(-1);
  else if (e.key === "b" || e.key === "B") pantalla("black");
  else if (e.key === "w" || e.key === "W") pantalla("white");
});

// ---------- Audio de Drive, avance automático y grabación de tiempos ----------
function cargarAudio() {
  const id = song && song.audioFileId;
  if (!id) { if (audio.dataset.id) { audio.pause(); audio.removeAttribute("src"); audio.dataset.id = ""; } return; }
  if (audio.dataset.id !== id) { audio.pause(); audio.src = urlAudio(id); audio.dataset.id = id; audio.load(); lastAuto = null; rec = null; }
}
$("play").onclick = () => { if (audio.paused) audio.play().catch(() => msg("No se pudo reproducir el audio de Drive.")); else audio.pause(); };
audio.addEventListener("play", () => ($("play").textContent = "❚❚ Pausar"));
audio.addEventListener("pause", () => ($("play").textContent = "▶ Reproducir"));
audio.addEventListener("error", () => msg("No se pudo cargar el audio. ¿El archivo está compartido como «cualquiera con el enlace»?"));
audio.addEventListener("seeked", () => (lastAuto = null));
audio.addEventListener("timeupdate", () => {
  const d = audio.duration || 0;
  $("tiempo").textContent = mmss(audio.currentTime) + " / " + mmss(d);
  if (d) $("seek").value = Math.round((audio.currentTime / d) * 1000);
  if (!auto || rec || !song || !song.sections || audio.paused) return;
  let k = -1; song.sections.forEach((s, i) => { if (typeof s.t === "number" && s.t <= audio.currentTime) k = i; });
  if (k >= 0 && k !== lastAuto) { lastAuto = k; seguro(() => patch("live", { sectionIdx: k, sub: 0, ts: Date.now() })); }
});
audio.addEventListener("ended", () => { if (rec) terminarGrabacion(); });
$("seek").addEventListener("input", () => { if (audio.duration) audio.currentTime = ($("seek").value / 1000) * audio.duration; });
$("auto").onclick = () => { auto = !auto; lastAuto = null; renderVivo(); };
$("grabar").onclick = () => {
  if (rec) { terminarGrabacion(); return; }
  if (!song || !song.audioFileId) return;
  rec = { times: [0] }; lastAuto = null; audio.currentTime = 0;
  audio.play().catch(() => msg("No se pudo reproducir el audio de Drive."));
  seguro(() => patch("live", { sectionIdx: 0, sub: 0, screen: "live", ts: Date.now() })); renderVivo();
};
async function terminarGrabacion() {
  const r = rec; rec = null; audio.pause();
  const secs = song.sections.map((s, i) => { const o = { ...s }; if (r.times[i] != null) o.t = Math.round(r.times[i] * 10) / 10; else delete o.t; return o; });
  await seguro(() => patch("songs/" + live.songId, { sections: secs, updatedAt: Date.now() }));
  msg("Tiempos guardados. Ya podés usar el avance automático."); renderVivo();
}

// ---------- Biblioteca ----------
$("buscar").addEventListener("input", renderBib);
function renderBib() {
  renderListaInicio();
  const q = $("buscar").value.trim().toLowerCase();
  $("lista").innerHTML = "";
  Object.entries(songs).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.title || "").localeCompare(b.title || "", "es")).filter((s) => !q || (s.title || "").toLowerCase().includes(q)).forEach((s) => {
    $("lista").append(el("div", { class: "card item" },
      el("div", { class: "grow" }, el("b", { text: s.title }), el("div", { class: "muted", text: [s.key ? "Tono " + s.key : "", s.bpm ? s.bpm + " BPM" : "", s.audioFileId ? "con audio" : "", (s.sections || []).some((x) => typeof x.t === "number") ? "con tiempos" : ""].filter(Boolean).join(" · ") })),
      el("button", { class: "small primary", text: "Proyectar", on: { click: () => elegir(s.id) } }),
      el("button", { class: "small", text: "+ Setlist", on: { click: () => agregarSet(s.id) } }),
      el("button", { class: "small", text: "Editar", on: { click: () => abrirEditor(s.id) } })));
  });
}
function agregarSet(id) { if (!setlist.includes(id)) seguro(() => write("setlists/hoy", { name: "Hoy", songIds: [...setlist, id] })); }
$("ejemplo").onclick = () => seguro(() => write("songs/" + SONG_PRUEBA_ID, { ...SONG_PRUEBA, updatedAt: Date.now() }));

// Editor
function renderTiempos(secs, prev) {
  $("tiempos").innerHTML = "";
  if (!secs.length) return;
  $("tiempos").append(el("div", { class: "muted", text: "Inicio de cada parte en segundos (opcional; también se pueden grabar ensayando):" }));
  secs.forEach((s, i) => $("tiempos").append(el("div", { class: "row" }, el("span", { text: s.label, style: "flex:1" }), el("input", { type: "number", step: "0.1", min: "0", class: "ti", style: "max-width:120px", "aria-label": "Inicio de " + s.label, value: prev && prev[i] != null ? prev[i] : "" }))));
}
const leerTiempos = () => [...document.querySelectorAll(".ti")].map((i) => (i.value === "" ? null : Number(i.value)));
function abrirEditor(id) {
  editId = id || null; const s = id ? songs[id] : null;
  $("eh").textContent = s ? "Editar canción" : "Nueva canción";
  $("eTitulo").value = s ? s.title || "" : ""; $("eAutor").value = s ? s.author || "" : ""; $("eTono").value = s ? s.key || "" : ""; $("eBpm").value = s && s.bpm ? s.bpm : "";
  $("eAudio").value = s && s.audioFileId ? "https://drive.google.com/file/d/" + s.audioFileId + "/view" : "";
  $("eLetra").value = s && s.sections ? formatSecciones(s.sections) : "";
  renderTiempos(s && s.sections ? s.sections : [], s && s.sections ? s.sections.map((x) => (typeof x.t === "number" ? x.t : null)) : []);
  $("borrar").classList.toggle("hide", !s); $("editor").classList.remove("hide"); $("eTitulo").focus(); $("editor").scrollIntoView({ behavior: "smooth" });
}
$("nueva").onclick = () => abrirEditor(null);
$("cancelar").onclick = () => $("editor").classList.add("hide");
$("detectar").onclick = () => { const prev = leerTiempos(); const secs = parseTexto($("eLetra").value); $("eLetra").value = formatSecciones(secs); renderTiempos(secs, prev); };
$("guardar").onclick = () => {
  const titulo = $("eTitulo").value.trim(); const secs = parseTexto($("eLetra").value);
  if (!titulo) return msg("Falta el título."); if (!secs.length) return msg("Falta la letra.");
  const tiempos = leerTiempos();
  const sections = secs.map((s, i) => { const o = { ...s }; if (tiempos[i] != null && !isNaN(tiempos[i])) o.t = tiempos[i]; return o; });
  const driveTxt = $("eAudio").value.trim(); const fid = idDeDrive(driveTxt);
  if (driveTxt && !fid) return msg("No pude leer el enlace de Drive. Copiá el enlace del archivo («Compartir» → «Copiar enlace»).");
  const data = { title: titulo, author: $("eAutor").value.trim(), key: $("eTono").value.trim(), bpm: Number($("eBpm").value) || null, audioFileId: fid || null, sections, updatedAt: Date.now() };
  const id = editId || "s" + Date.now().toString(36);
  seguro(async () => { await write("songs/" + id, data); $("editor").classList.add("hide"); msg("Canción guardada."); });
};
$("borrar").onclick = () => { if (editId && confirm("¿Borrar esta canción? No se puede deshacer.")) seguro(async () => { await borrar("songs/" + editId); if (setlist.includes(editId)) await write("setlists/hoy", { name: "Hoy", songIds: setlist.filter((x) => x !== editId) }); $("editor").classList.add("hide"); }); };

// ---------- Setlist ----------
function renderSet() {
  $("setlist").innerHTML = "";
  setlist.forEach((id, i) => {
    const s = songs[id]; if (!s) return;
    const mover = (d) => { const a = [...setlist]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; seguro(() => write("setlists/hoy", { name: "Hoy", songIds: a })); };
    $("setlist").append(el("div", { class: "card item" }, el("b", { text: (i + 1) + "." }), el("div", { class: "grow" }, el("b", { text: s.title })),
      el("button", { class: "small primary", text: "Proyectar", on: { click: () => elegir(id) } }),
      el("button", { class: "small", text: "↑", "aria-label": "Subir " + s.title, on: { click: () => mover(-1) } }),
      el("button", { class: "small", text: "↓", "aria-label": "Bajar " + s.title, on: { click: () => mover(1) } }),
      el("button", { class: "small", text: "✕", "aria-label": "Quitar " + s.title, on: { click: () => seguro(() => write("setlists/hoy", { name: "Hoy", songIds: setlist.filter((x) => x !== id) })) } })));
  });
  if (!setlist.length) $("setlist").append(el("div", { class: "card muted", text: "El setlist está vacío." }));
}

// ---------- Sincronización automática con Drive ----------
let ultimaSync = 0, sincronizando = false;
const logDrive = (t) => ($("dLog").textContent = t);
async function sincronizarDrive() {
  if (sincronizando) return;
  if (!hayClave()) return logDrive("Drive: falta la clave de API en comun/config.js.");
  const fid = idDeCarpeta(driveFolderUrl);
  if (!fid) return logDrive("Drive: no pude leer el enlace de la carpeta de config.js.");
  sincronizando = true; logDrive("Drive: sincronizando…");
  try {
    const sub = (await listarCarpeta(fid)).filter((f) => f.mimeType === "application/vnd.google-apps.folder");
    const carpFondo = sub.find((f) => /fondo|ambient|instrumental|background/.test(normalizar(f.name)));
    const carpMusica = sub.filter((f) => f !== carpFondo).find((f) => /music|audio|cancion/.test(normalizar(f.name)));
    const carpLetras = sub.find((f) => /letra|lyric/.test(normalizar(f.name)));
    if (!carpMusica || !carpLetras) return logDrive("Drive: no encontré las subcarpetas «Música» y «Letras». Encontré: " + (sub.map((f) => f.name).join(", ") || "ninguna") + ".");
    const [audios, letras] = await Promise.all([listarCarpeta(carpMusica.id), listarCarpeta(carpLetras.id)]);
    if (carpFondo) { const pf = (await listarCarpeta(carpFondo.id)).filter((a) => /^audio\//.test(a.mimeType) || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(a.name)).map((a) => ({ id: a.id, name: quitarExtension(a.name) })).sort((x, y) => x.name.localeCompare(y.name, "es")); fondo.setDrive(pf); }
    const audioPorNombre = {}; audios.filter((a) => /^audio\//.test(a.mimeType) || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(a.name)).forEach((a) => (audioPorNombre[normalizar(a.name)] = a));
    let nuevas = 0, actualizadas = 0; const sinAudio = [], formato = [], errores = [];
    for (const l of letras) {
      try {
        const texto = await leerLetra(l);
        if (texto == null) { formato.push(l.name); continue; }
        const secs = parseTexto(texto); if (!secs.length) { errores.push(l.name + " (vacía)"); continue; }
        const clave = normalizar(l.name); const id = "d_" + clave.replace(/ /g, "-").slice(0, 40);
        const audio = audioPorNombre[clave]; if (!audio) sinAudio.push(l.name);
        const previa = songs[id];
        const sections = secs.map((s, k) => { const o = { ...s }; if (previa && previa.sections && previa.sections.length === secs.length && typeof previa.sections[k].t === "number") o.t = previa.sections[k].t; return o; });
        const audioId = audio ? audio.id : null;
        const igual = previa && previa.audioFileId === audioId && previa.sections && previa.sections.length === sections.length && sections.every((s, k) => s.text === previa.sections[k].text && s.type === previa.sections[k].type);
        if (igual) continue;
        await patch("songs/" + id, { title: quitarExtension(l.name), sections, audioFileId: audioId, updatedAt: Date.now() });
        previa ? actualizadas++ : nuevas++;
      } catch (e) { errores.push(l.name + ": " + e.message); }
    }
    ultimaSync = Date.now();
    const hora = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
    const sinLetra = Object.keys(audioPorNombre).filter((k) => !letras.some((l) => normalizar(l.name) === k)).map((k) => audioPorNombre[k].name);
    const avisos = (sinAudio.length ? "\nSin audio: " + sinAudio.join(", ") : "") + (sinLetra.length ? "\nAudio sin letra: " + sinLetra.join(", ") : "") + (formato.length ? "\nFormato no soportado: " + formato.join(", ") : "") + (errores.length ? "\nErrores: " + errores.join(" | ") : "");
    logDrive("Drive sincronizado " + hora + (nuevas || actualizadas ? " · " + nuevas + " nuevas, " + actualizadas + " actualizadas" : "") + avisos);
  } catch (e) { logDrive("Drive: error — " + e.message + (/403|API key|referer/i.test(e.message) ? "\n(Revisá que la API de Drive esté habilitada y que la clave permita tu sitio.)" : "")); }
  finally { sincronizando = false; }
}
// Al entrar el operador, al volver a la pestaña (si pasaron 5 min) y cada 10 minutos
onAuthStateChanged(auth, (u) => { if (u) setTimeout(sincronizarDrive, 2000); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && user && Date.now() - ultimaSync > 300000) sincronizarDrive(); });
setInterval(() => { if (user && !document.hidden) sincronizarDrive(); }, 600000);

$("dNow").onclick = sincronizarDrive;

// ---------- Apariencia de la pantalla ----------
function guardarCfg(cambios) { seguro(() => patch("live", { cfg: { ...cfg(), ...cambios }, ts: Date.now() })); }
function pintarCfg() {
  const c = cfg(), enfoque = document.activeElement && document.activeElement.id;
  const set = (id, v) => { if (enfoque !== id) $(id).value = v; };
  set("cBg", c.bg); set("cTrans", c.trans); set("cC1", c.c1); set("cC2", c.c2); set("cImg", c.img); set("cFont", c.font); set("cLines", String(c.lines)); set("cBrand", c.brand);
  $("cTitle").checked = !!c.title;
  $("cColores").classList.toggle("hide", c.bg !== "color" && c.bg !== "grad");
  $("cImgBox").classList.toggle("hide", c.bg !== "image");
}
$("cBg").onchange = () => guardarCfg({ bg: $("cBg").value });
$("cTrans").onchange = () => guardarCfg({ trans: $("cTrans").value });
$("cFont").onchange = () => guardarCfg({ font: $("cFont").value });
$("cLines").onchange = () => guardarCfg({ lines: Number($("cLines").value) });
$("cC1").onchange = () => guardarCfg({ c1: $("cC1").value }); $("cC2").onchange = () => guardarCfg({ c2: $("cC2").value });
$("cImg").onchange = () => guardarCfg({ img: $("cImg").value.trim() });
$("cBrand").onchange = () => guardarCfg({ brand: $("cBrand").value.trim() });
$("cTitle").onchange = () => guardarCfg({ title: $("cTitle").checked });
$("aMas").onclick = () => guardarCfg({ size: Math.min(200, (Number(cfg().size) || 100) + 10) });
$("aMenos").onclick = () => guardarCfg({ size: Math.max(50, (Number(cfg().size) || 100) - 10) });
watch("live", pintarCfg);

$("iFrame").src = "../proyeccion/?v=10&embed=1";

// Enlace y QR para músicos
{
  const url = new URL("../musicos/", location.href).href;
  $("mLink").value = url;
  $("qr").src = "https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=0&data=" + encodeURIComponent(url);
  $("mCopiar").onclick = async () => { try { await navigator.clipboard.writeText(url); msg("Enlace copiado."); } catch (e) { $("mLink").select(); msg("Copialo con Ctrl+C."); } };
}
