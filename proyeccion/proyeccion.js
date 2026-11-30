import { watch } from "../comun/firebase.js";
import { cache } from "../comun/modelo.js";
const $ = (id) => document.getElementById(id);
let song = (cache.load("song") || {}).data || null, songId = (cache.load("song") || {}).id || null, live = cache.load("live"), unsub = null, sid = null, ultimo = null;
watch("live", (l) => { if (!l) return; live = l; cache.save("live", l);
  if (l.songId && l.songId !== sid) { if (unsub) unsub(); sid = l.songId; unsub = watch("songs/" + sid, (s) => { if (s) { song = s; songId = sid; cache.save("song", { id: sid, data: s }); render(); } }); }
  render(); });
function render() {
  if (!song || !live || songId !== live.songId || !song.sections || !song.sections[live.sectionIdx || 0]) return;
  const stage = $("stage"), txt = $("txt"), s = song.sections[live.sectionIdx || 0];
  const pantalla = live.screen || "live";
  stage.style.background = pantalla === "white" ? "#fff" : "#000";
  $("titulo").textContent = pantalla === "live" ? song.title : "";
  const nuevo = pantalla === "live" ? s.text : "";
  if (nuevo === ultimo) return; ultimo = nuevo;
  txt.style.opacity = 0; setTimeout(() => { txt.textContent = nuevo; txt.style.opacity = 1; }, 220);
}
const EMBED = new URLSearchParams(location.search).has("embed");
if (EMBED) $("hint").style.display = "none";
document.addEventListener("click", () => { if (EMBED) return; $("hint").style.display = "none"; if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); });
setTimeout(() => ($("hint").style.display = "none"), 8000);
render();
