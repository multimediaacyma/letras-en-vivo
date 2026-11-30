import { watch } from "../comun/firebase.js";
import { SONG_PRUEBA_ID, cache } from "../comun/modelo.js";
const $ = (id) => document.getElementById(id);
let song = cache.load("song"), live = cache.load("live"), ultimo = null;
watch("songs/" + SONG_PRUEBA_ID, (s) => { if (s) { song = s; cache.save("song", s); render(); } });
watch("live", (l) => { if (l) { live = l; cache.save("live", l); render(); } });
function render() {
  if (!song || !live) return;
  const stage = $("stage"), txt = $("txt"), s = song.sections[live.sectionIdx || 0];
  const pantalla = live.screen || "live";
  stage.style.background = pantalla === "white" ? "#fff" : "#000";
  $("titulo").textContent = pantalla === "live" ? song.title : "";
  const nuevo = pantalla === "live" ? s.text : "";
  if (nuevo === ultimo) return; ultimo = nuevo;
  txt.style.opacity = 0; setTimeout(() => { txt.textContent = nuevo; txt.style.opacity = 1; }, 220);
}
document.addEventListener("click", () => { $("hint").style.display = "none"; if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); });
setTimeout(() => ($("hint").style.display = "none"), 8000);
render();
