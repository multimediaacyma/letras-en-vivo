// Modelo de datos y utilidades comunes. Letras de ejemplo INVENTADAS.
export const SONG_PRUEBA_ID = "prueba";

export const SONG_PRUEBA = {
  title: "Luz en el camino",
  author: "Ejemplo inventado",
  key: "G",
  bpm: 72,
  sections: [
    { type: "estrofa", label: "Estrofa 1", text: "Camino entre la niebla\ny ya no tengo miedo,\nuna lámpara en mi mano\nme enseña el sendero." },
    { type: "coro", label: "Coro", text: "Brilla, luz en el camino,\nbrilla, no me dejes ir,\ncada paso es un destino\ny hay un sol por venir." },
    { type: "estrofa", label: "Estrofa 2", text: "Las piedras se hacen puentes\ncuando cantamos juntos,\nel cielo se hace cercano\ny el viento nos da rumbo." },
    { type: "puente", label: "Puente", text: "Hay un sol por venir,\nhay un sol por venir." }
  ]
};

// Estado en vivo: qué canción, qué parte y si hay pantalla negra/blanca
export const LIVE_INICIAL = { mode: "song", songId: SONG_PRUEBA_ID, sectionIdx: 0, screen: "live" };

// Guardar/leer la última copia local (para seguir viendo la letra si se cae internet)
export const cache = {
  save(k, v) { try { localStorage.setItem("lev:" + k, JSON.stringify(v)); } catch (e) {} },
  load(k) { try { return JSON.parse(localStorage.getItem("lev:" + k)); } catch (e) { return null; } }
};
