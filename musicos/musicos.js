import { watch, watchConnection } from "../comun/firebase.js";
import { SONG_PRUEBA_ID, cache } from "../comun/modelo.js";
const $ = (id) => document.getElementById(id);
let song = cache.load("song"), live = cache.load("live"), size = Number(localStorage.getItem("lev:size")) || 32;
watchConnection((ok) => { $("dot").className = "dot" + (ok ? " ok" : ""); $("conn").textContent = ok ? "En vivo" : "Sin conexión · mostrando lo último"; });
watch("songs/" + SONG_PRUEBA_ID, (s) => { if (s) { song = s; cache.save("song", s); render(); } });
watch("live", (l) => { if (l) { live = l; cache.save("live", l); render(); } });
function render() {
  $("actual").style.fontSize = size + "px"; $("sig").style.fontSize = Math.round(size * 0.7) + "px";
  if (!song || !live) { $("titulo").textContent = "Esperando al operador…"; return; }
  const i = live.sectionIdx || 0, s = song.sections[i], n = song.sections[i + 1];
  $("titulo").textContent = song.title; $("meta").textContent = "Tono " + song.key + " · " + s.label;
  const oculto = live.screen !== "live";
  $("actual").textContent = oculto ? "" : s.text; $("proxLabel").textContent = !oculto && n ? "SIGUE · " + n.label.toUpperCase() : ""; $("sig").textContent = !oculto && n ? n.text : "";
}
$("mas").onclick = () => { size = Math.min(72, size + 4); localStorage.setItem("lev:size", size); render(); };
$("menos").onclick = () => { size = Math.max(16, size - 4); localStorage.setItem("lev:size", size); render(); };
render();
