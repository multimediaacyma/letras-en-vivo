import { watch, watchConnection } from "../comun/firebase.js?v=8";
import { cache } from "../comun/modelo.js?v=8";
const $ = (id) => document.getElementById(id);
let song = (cache.load("song") || {}).data || null, songId = (cache.load("song") || {}).id || null, live = cache.load("live"), unsub = null, sid = null, size = Number(localStorage.getItem("lev:size")) || 32;
watchConnection((ok) => { $("dot").className = "dot" + (ok ? " ok" : ""); $("conn").textContent = ok ? "En vivo" : "Sin conexión · mostrando lo último"; });
watch("live", (l) => { if (!l) return; live = l; cache.save("live", l);
  if (l.songId && l.songId !== sid) { if (unsub) unsub(); sid = l.songId; unsub = watch("songs/" + sid, (s) => { if (s) { song = s; songId = sid; cache.save("song", { id: sid, data: s }); render(); } }); }
  render(); });
function render() {
  $("actual").style.fontSize = size + "px"; $("sig").style.fontSize = Math.round(size * 0.7) + "px";
  if (!song || !live || songId !== live.songId || !song.sections || !song.sections[live.sectionIdx || 0]) { $("titulo").textContent = "Esperando al operador…"; return; }
  const i = live.sectionIdx || 0, s = song.sections[i], n = song.sections[i + 1];
  $("titulo").textContent = song.title; $("meta").textContent = "Tono " + song.key + " · " + s.label;
  const oculto = live.screen !== "live";
  $("actual").textContent = oculto ? "" : s.text; $("proxLabel").textContent = !oculto && n ? "SIGUE · " + n.label.toUpperCase() : ""; $("sig").textContent = !oculto && n ? n.text : "";
}
$("mas").onclick = () => { size = Math.min(72, size + 4); localStorage.setItem("lev:size", size); render(); };
$("menos").onclick = () => { size = Math.max(16, size - 4); localStorage.setItem("lev:size", size); render(); };
render();
