import { auth, watch, write, patch, watchConnection, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "../comun/firebase.js";
import { SONG_PRUEBA, SONG_PRUEBA_ID, LIVE_INICIAL } from "../comun/modelo.js";
const $ = (id) => document.getElementById(id);
let song = null, live = null, user = null;

watchConnection((ok) => { $("dot").className = "dot" + (ok ? " ok" : ""); $("conn").textContent = ok ? "Conectado" : "Sin conexión"; });
onAuthStateChanged(auth, (u) => {
  user = u;
  $("login").style.display = u ? "none" : "block";
  $("panel").style.display = u ? "grid" : "none";
  $("quien").textContent = u ? "Sesión: " + u.email : "";
});
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); $("err").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("email").value, $("pass").value); }
  catch (err) { $("err").textContent = "No se pudo ingresar. Revisá correo y contraseña."; }
});
$("salir").onclick = () => signOut(auth);

watch("songs/" + SONG_PRUEBA_ID, (s) => { song = s; render(); });
watch("live", (l) => { live = l; render(); });

function msg(t) { $("msg").textContent = t; }
async function seguro(fn) {
  try { await fn(); msg(""); }
  catch (e) { msg(e.code === "PERMISSION_DENIED" || /permission/i.test(e.message) ? "Sin permiso: este usuario no está cargado como operador (ver GUIA.md, paso 5)." : "Error: " + e.message); }
}
function render() {
  if (!song) { $("titulo").textContent = "No hay canción cargada"; $("meta").textContent = "Tocá «Cargar canción de prueba»."; $("partes").innerHTML = ""; return; }
  const idx = (live && live.sectionIdx) || 0, screen = (live && live.screen) || "live";
  $("titulo").textContent = song.title; $("meta").textContent = "Tono " + song.key + " · " + song.bpm + " BPM · Parte " + (idx + 1) + " de " + song.sections.length + " · " + (screen === "live" ? "EN VIVO" : screen === "black" ? "PANTALLA NEGRA" : "PANTALLA BLANCA");
  $("partes").innerHTML = "";
  song.sections.forEach((s, i) => {
    const b = document.createElement("button"); b.style.cssText = "text-align:left;padding:12px 14px;white-space:pre-line"; if (i === idx) b.className = "on";
    b.textContent = (i + 1) + " · " + s.label + "\n" + s.text; b.onclick = () => ir(i); $("partes").appendChild(b);
  });
  $("negra").className = screen === "black" ? "on" : ""; $("blanca").className = screen === "white" ? "on" : "";
}
function ir(i) { if (!song) return; const n = song.sections.length; const k = Math.max(0, Math.min(n - 1, i)); seguro(() => patch("live", { mode: "song", songId: SONG_PRUEBA_ID, sectionIdx: k, screen: "live", ts: Date.now() })); }
const idxActual = () => (live && live.sectionIdx) || 0;
$("sig").onclick = () => ir(idxActual() + 1);
$("ant").onclick = () => ir(idxActual() - 1);
function pantalla(m) { const cur = (live && live.screen) || "live"; seguro(() => patch("live", { screen: cur === m ? "live" : m, ts: Date.now() })); }
$("negra").onclick = () => pantalla("black"); $("blanca").onclick = () => pantalla("white");
$("cargar").onclick = () => seguro(async () => { await write("songs/" + SONG_PRUEBA_ID, { ...SONG_PRUEBA, updatedAt: Date.now() }); await write("live", { ...LIVE_INICIAL, ts: Date.now() }); });
document.addEventListener("keydown", (e) => {
  if (!user || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); ir(idxActual() + 1); }
  else if (e.key === "ArrowLeft") ir(idxActual() - 1);
  else if (e.key === "b" || e.key === "B") pantalla("black");
  else if (e.key === "w" || e.key === "W") pantalla("white");
});
