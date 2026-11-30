// Configuración del proyecto de Firebase "letras-en-vivo".
// Estos datos NO son secretos: la seguridad la dan las reglas de la base de datos.
export const firebaseConfig = {
  apiKey: "AIzaSyCQGuj51cSf3zVjwPS5zsTE_yE1gLYQQxQ",
  authDomain: "letras-en-vivo.firebaseapp.com",
  databaseURL: "https://letras-en-vivo-default-rtdb.firebaseio.com",
  projectId: "letras-en-vivo",
  storageBucket: "letras-en-vivo.firebasestorage.app",
  messagingSenderId: "312620535980",
  appId: "1:312620535980:web:274ac557e732681a3f8f09"
};

// Opcional: clave de API de Google para reproducir audio de Drive de forma estable (ver GUIA.md, "Música desde Drive").
// Si queda vacía, la app usa el enlace de descarga directa de Drive (sirve para probar).
export const driveApiKey = "AIzaSyDW4HPwn4ptTbevyk9iXRkGPfHogDSzs78";

// Carpeta principal de Drive (con las subcarpetas Musica y Letras). Se carga sola en «Sincronizar con Drive».
export const driveFolderUrl = "https://drive.google.com/drive/folders/1HoirpVYb1MJKu44H5Dlwb_6n_JtpdH1N?usp=sharing";
