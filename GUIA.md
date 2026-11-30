# Guía: Firebase y GitHub Pages (etapa a)
Cuenta: multimediayalabanzas@gmail.com

## Firebase
1. Entrá a https://console.firebase.google.com con esa cuenta → «Crear un proyecto» → nombre `letras-en-vivo` → desactivá Google Analytics → Crear.
2. Menú izquierdo «Compilación» → «Realtime Database» → «Crear base de datos» → ubicación la que ofrezca por defecto → modo **bloqueado** → Habilitar.
3. Pestaña «Reglas» → borrá todo, pegá el contenido de `database.rules.json` → «Publicar».
4. «Compilación» → «Authentication» → «Comenzar» → «Correo electrónico/contraseña» → Habilitar → Guardar. Pestaña «Usuarios» → «Agregar usuario» (el correo y una contraseña del operador) → copiá el **UID** de ese usuario.
5. Volvé a Realtime Database → pestaña «Datos» → en la raíz «+» → nombre `operators` → dentro agregá un hijo con nombre = el UID y valor = `true`. (Sin este paso el operador puede entrar pero no puede escribir.)
6. Engranaje ⚙ «Configuración del proyecto» → «Tus apps» → ícono web `</>` → nombre `letras-en-vivo` → Registrar (sin Hosting). Copiá el bloque `firebaseConfig` y pegá los valores en `comun/config.js`.

## GitHub Pages
1. Creá la cuenta en https://github.com con el mismo correo (activá verificación en dos pasos).
2. «New repository» → nombre `letras-en-vivo` → Public → Create.
3. «uploading an existing file» → arrastrá TODO el contenido de esta carpeta (con las subcarpetas) → Commit changes.
4. «Settings» → «Pages» → Source: «Deploy from a branch» → Branch `main` / `/ (root)` → Save. En 1–2 minutos queda en `https://TU_USUARIO.github.io/letras-en-vivo/`.
5. Volvé a Firebase → Authentication → Configuración → «Dominios autorizados» → Agregar `TU_USUARIO.github.io`.

## Probar
- PC: abrí `/operador/`, ingresá, tocá «Cargar canción de prueba».
- Celular: abrí `/musicos/`. En otra pestaña o pantalla: `/proyeccion/` (clic para pantalla completa).
- Tocá «Siguiente» en el operador: los otros dos cambian al instante.
- Probá escribir desde músicos (F12 → consola): las reglas deben rechazarlo.

---
# Etapa b: biblioteca, setlist, audio de Drive y avance automático

## Cargar una canción
1. Operador → pestaña «Biblioteca» → «+ Nueva».
2. Pegá la letra. Las partes se detectan solas (podés escribir títulos como Estrofa, Coro, Puente; si una parte se repite igual, la marca como Coro). Tocá «Detectar secciones» para ver cómo quedó y corregir.
3. Audio: subí el mp3 a Google Drive → clic derecho → «Compartir» → «Cualquier persona con el enlace» (lector) → «Copiar enlace» → pegalo en «Audio en Drive».
4. Guardar. Después tocá «+ Setlist» para sumarla al orden del día.

## Grabar los tiempos (una sola vez por canción)
1. En «En vivo» elegí la canción (tiene que tener audio).
2. Tocá «Grabar tiempos»: la canción empieza a sonar desde el principio.
3. Tocá «Siguiente» (o la barra espaciadora) justo cuando empieza cada parte.
4. Al terminar tocá «Terminar y guardar». Los tiempos quedan guardados en la canción.
5. Desde ese momento, con «Avance automático: SÍ», al reproducir el audio las letras cambian solas en la proyección y en los celulares. Si querés adelantarte o corregir, tocá manualmente: el avance automático retoma en el próximo cambio de parte.

## Clave de API de Google (opcional, recomendada)
Sin clave, el audio se carga con el enlace de descarga directa de Drive. Sirve para probar, pero Google puede bloquearlo con mucho uso o con archivos grandes. Para que sea estable:
1. https://console.cloud.google.com → arriba elegí el proyecto `letras-en-vivo`.
2. «APIs y servicios» → «Biblioteca» → buscá «Google Drive API» → «Habilitar».
3. «APIs y servicios» → «Credenciales» → «Crear credenciales» → «Clave de API».
4. En «Restricciones de la aplicación» elegí «Sitios web» y agregá `https://multimediaacyma.github.io/*`. En «Restricciones de API» elegí «Google Drive API». Guardar.
5. Copiá la clave y pegala en `comun/config.js`, en `driveApiKey`. Volvé a subir ese archivo a GitHub.

---
# Sincronizar una carpeta de Drive (música + letras)
Estructura sugerida:
```
Letras en Vivo/            <- esta carpeta se comparte («Cualquier persona con el enlace»)
  Música/   Luz en el camino.mp3, Río de paz.mp3 …
  Letras/   Luz en el camino (Google Doc o .txt), Río de paz …
```
- Cada canción tiene que llamarse igual en las dos subcarpetas (da igual mayúsculas, tildes y la extensión).
- Las subcarpetas pueden llamarse «Música»/«Audio» y «Letras».
- Las letras tienen que ser Google Docs o archivos .txt (los PDF y Word no se pueden leer).
- Esta función **necesita la clave de API** de Google (sección «Clave de API de Google»).
- Operador → Biblioteca → «Sincronizar con Drive» → pegá el enlace de la carpeta principal → «Sincronizar». Se puede repetir cuando agregues o cambies canciones: no duplica, actualiza. Los tiempos grabados se conservan si no cambia la cantidad de partes.
