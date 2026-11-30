// Utilidades para audio en Google Drive
import { driveApiKey } from "./config.js";
export function idDeDrive(texto) {
  if (!texto) return "";
  const t = texto.trim();
  let m = t.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || t.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(t) ? t : "";
}
export function urlAudio(id) {
  return driveApiKey
    ? "https://www.googleapis.com/drive/v3/files/" + id + "?alt=media&key=" + driveApiKey
    : "https://drive.google.com/uc?export=download&id=" + id;
}
export function mmss(seg) {
  if (seg == null || isNaN(seg)) return "–";
  const s = Math.max(0, Math.round(seg));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
