# SONORA · Música y videos (uso personal)

Tu propia app de música y videos, con la identidad violeta de SONORA. La podés usar de tres maneras:

- **En la web, desde cualquier teléfono o PC:** <https://teonilopereira.github.io/Music/>. Cargás la música y los videos desde ese dispositivo y quedan guardados solo ahí. Ver [Versión web](#versión-web-github-pages).
- **En tu PC con Windows**, con tu carpeta de música, y abriéndola desde el teléfono en la misma wifi (pasos 1 a 6).
- **Como app de Android** que armás vos con Android Studio. Ver [App para Android](#app-para-android).

No usa cuentas, ni nube, ni base de datos externa. Tus favoritos, playlists, historial y ajustes se guardan en el navegador de cada dispositivo (IndexedDB).

## Qué trae

- **Inicio** con accesos rápidos, recientes, lo más escuchado, álbumes, videos, artistas y géneros.
- **Explorar** con buscador: busca por título, artista, álbum, género y nombre de video mientras escribís. Ignora tildes y mayúsculas y tolera errores de tipeo ("musica" encuentra "Música", "pulso violta" encuentra "Pulso violeta"). Filtros Todo / Música / Videos y búsquedas recientes.
- **Música** (canciones, álbumes, artistas), **Videos** por categoría, **Playlists**, **Biblioteca** (favoritos, playlists, historial) y **Perfil y ajustes**.
- **Reproductor de música** que sigue sonando mientras navegás: play/pausa, anterior/siguiente, barra de progreso, volumen, aleatorio, repetir (todo / una), cola editable, controles en la pantalla bloqueada y en los auriculares (Media Session). Retoma donde lo dejaste al recargar.
- **Reproductor de video** con pantalla completa, velocidad (0.5x a 2x), subtítulos `.vtt` o `.srt` e imagen en imagen. Pausa la música al reproducir un video.
- **Personalización**: tema oscuro o claro, 6 fondos degradados o tu propia foto, visualizador de ondas, reducir animaciones y "Mi ambiente" para guardar combinaciones.
- **Exportar / importar** tus datos en un archivo JSON para pasarlos entre la PC y el teléfono.
- Teléfono: barra inferior (Inicio, Explorar, Biblioteca, Perfil) y mini reproductor que se abre a pantalla completa. PC: menú lateral, buscador fijo arriba y reproductor fijo abajo.
- Se puede instalar como app (PWA) en la PC.
- **App para Android** que funciona sola en el teléfono, sin la PC: agregás canciones y videos del celular y quedan guardados adentro de la app. Ver [App para Android](#app-para-android).
- También en el navegador podés usar **Perfil › Agregar música y videos** para guardar archivos de ese dispositivo en SONORA, sin pasar por la carpeta `media\`.

## 1. Instalar Node.js (una sola vez)

1. Entrá a <https://nodejs.org> y descargá la versión **LTS** para Windows.
2. Instalala con las opciones que vienen marcadas.
3. Abrí **PowerShell** (tecla Windows, escribí "PowerShell") y comprobá:

   ```
   node -v
   npm -v
   ```

   Si ves dos números de versión, está listo.

## 2. Preparar el proyecto (una sola vez)

1. Descomprimí `sonora.zip` donde quieras, por ejemplo en `C:\Users\TuUsuario\sonora`. O clonalo desde GitHub: `git clone https://github.com/teonilopereira/Music.git sonora`.
2. En PowerShell, entrá a la carpeta e instalá las dependencias:

   ```
   cd C:\Users\TuUsuario\sonora
   npm install
   ```

## 3. Poner tu música y tus videos

Copiá tus archivos a la carpeta `media\` del proyecto. El orden es libre, pero esto funciona bien:

```
media\
  musica\
    Artista - Álbum\
      01 Canción.mp3
      cover.jpg            (opcional, si el archivo no trae portada)
  videos\
    Viajes\                (la subcarpeta es la categoría)
      Mi video.mp4
      Mi video.vtt         (subtítulos opcionales; también "Mi video.es.vtt" o "Mi video.en.srt")
```

- Música: `.mp3`, `.m4a`, `.aac`, `.flac`, `.ogg`, `.opus`, `.wav`. Título, artista, álbum, género, número de pista y portada se leen de las etiquetas del archivo.
- Videos: `.mp4` (H.264) funciona en todos lados; `.webm` funciona en PC y Android. `.mkv` y `.mov` dependen del navegador.
- El zip trae unas canciones y dos videos de prueba hechos con tonos sintéticos (Lúa Martínez, Ondas Violetas, Los Pulsos del Sur, Aurora violeta, Carta de ajuste). Podés borrarlos. El repositorio de GitHub no los incluye: tu carpeta `media\` nunca se sube.

Después, generá el índice de tu biblioteca:

```
npm run scan
```

Cada vez que agregues o quites archivos, volvé a correr `npm run scan` (es incremental y rápido). Si algo quedó raro, `npm run scan -- --full` vuelve a leer todo.

> Miniaturas de video: si tenés [ffmpeg](https://ffmpeg.org) instalado, el escáner crea una miniatura de cada video. Si no, podés poner una imagen con el mismo nombre del video (`Mi video.jpg`).

## 4. Usarla

### Opción A: modo normal (recomendado, también para el teléfono)

```
npm run build
npm start
```

`npm run build` se hace una vez (y de nuevo solo si cambiás el código). Después, cada vez que quieras usar SONORA alcanza con `npm start`. En la consola vas a ver algo así:

```
En esta PC:      http://localhost:3000
En tu teléfono:  http://192.168.0.23:3000   (misma red wifi)
```

Si agregás música con la app abierta: corré `npm run scan` en otra ventana de PowerShell y en la app tocá **Perfil › Volver a cargar la biblioteca**. No hace falta volver a hacer `build`.

Para usar otro puerto: `npm start -- 3001`.

### Opción B: modo desarrollo (si querés tocar el código)

```
npm run dev
```

Abrí <http://localhost:3000>. Los cambios en el código se ven al instante.

## 5. Abrirla desde el teléfono

1. La PC y el teléfono tienen que estar en la **misma red wifi**.
2. Dejá corriendo `npm start` en la PC.
3. La primera vez, Windows puede preguntar si Node.js puede usar la red: elegí **Redes privadas** y permitir.
4. En el teléfono abrí la dirección que muestra la consola (la de "En tu teléfono"), por ejemplo `http://192.168.0.23:3000`.
5. Si no carga: revisá que la red de Windows esté marcada como **privada** (Configuración › Red e Internet › propiedades de tu wifi) y que el firewall permita Node.js.

Consejos:

- En iPhone, agregala a la pantalla de inicio desde Safari con **Compartir › Agregar a inicio** para usarla como app.
- En iPhone, si la música se corta con la pantalla bloqueada, apagá **Perfil › Visualizador de ondas**.
- La IP de la PC puede cambiar si reiniciás el router. La consola siempre muestra la actual.

## 6. Pasar tus datos entre dispositivos

Favoritos, playlists, historial y ajustes quedan guardados en cada navegador. Para llevarlos al teléfono:

1. En la PC: **Perfil › Exportar copia** (descarga un `.json`).
2. Pasá ese archivo al teléfono (por ejemplo, por mail a vos mismo o por la nube que uses).
3. En el teléfono: **Perfil › Importar** y elegí el archivo. Reemplaza los datos de ese dispositivo.

## Versión web (GitHub Pages)

Dirección: <https://teonilopereira.github.io/Music/>

1. Abrila en el teléfono: en Android con Chrome, en iPhone con Safari.
2. Instalala para usarla como una app:
   - **Android (Chrome):** menú de tres puntos › **Instalar app** (o **Agregar a la pantalla principal**).
   - **iPhone (Safari):** **Compartir** › **Agregar a inicio**.
3. Abrila desde el ícono y tocá **Agregar música y videos**. Elegí archivos del teléfono, varios a la vez si querés, incluidos subtítulos `.vtt` o `.srt`.

Tu música **queda solo en ese dispositivo**, guardada en el navegador. No se sube a GitHub ni a ningún otro lado. Cada teléfono o PC tiene su propia biblioteca: si la abrís en otro dispositivo, tenés que cargar la música de nuevo allá. Playlists y favoritos los pasás con **Perfil › Exportar copia** e **Importar**.

Para que el navegador no borre las canciones guardadas:

- Instalá la app en la pantalla de inicio. SONORA le pide al navegador que guarde los archivos de forma persistente, y en Perfil te avisa si el navegador todavía podría borrarlos.
- En iPhone, Safari borra los datos de sitios que no abrís en varias semanas, salvo que la app esté agregada a inicio.
- Si borrás los datos del navegador o desinstalás la app, se borran las canciones guardadas (tus archivos originales no se tocan).

Con la pantalla apagada, la música puede cortarse antes que en una app instalada como APK, sobre todo en iPhone.

La página se publica sola con GitHub Actions (`.github/workflows/pages.yml`) cada vez que hay cambios en la rama `main`. El repositorio y la página son públicos, pero tu carpeta `media\` y la música que cargás en el teléfono nunca se suben.

## App para Android

La app de Android usa la misma interfaz (buscador, reproductores, playlists, favoritos, personalización), pero no necesita la PC ni la wifi de tu casa: la música y los videos salen de tu teléfono.

### Cómo funciona en el teléfono

1. Abrí SONORA y tocá **Agregar música y videos** (en Inicio, en Música o en Perfil).
2. Elegí los archivos en el selector de Android. Podés marcar varios a la vez, incluidos subtítulos `.vtt` o `.srt` con el mismo nombre del video.
3. SONORA guarda una copia adentro de la app y lee título, artista, álbum, género y portada de cada canción. Los videos toman una miniatura automática.
4. Listo: funciona sin internet. Tus archivos originales no se tocan.

Para tener en cuenta:

- La copia ocupa espacio en el teléfono. En **Perfil** ves cuánto ocupa y podés borrar todo. Para quitar un tema, tocá los tres puntos y **Quitar de este dispositivo**.
- Si desinstalás la app, se borran las copias, tus playlists y tus favoritos. Antes, usá **Perfil › Exportar copia** para guardar playlists y favoritos.
- La música sigue sonando con la pantalla apagada y tiene controles en la notificación y en la pantalla bloqueada. Si tu teléfono la corta al rato, en Ajustes de Android buscá SONORA › Batería y elegí **Sin restricciones**.
- El visualizador de ondas viene apagado en Android porque puede cortar el sonido en segundo plano. Lo podés prender en Perfil.

### Cómo armar el APK en Windows (una sola vez)

Necesitás **Node.js 24 o más nuevo** (la versión LTS actual) y **Android Studio**.

1. Instalá Android Studio desde <https://developer.android.com/studio> con las opciones que vienen marcadas. Abrilo una vez y dejá que termine de descargar el SDK de Android.
2. En PowerShell, en la carpeta de SONORA:

   ```
   npm install
   npm run android:build
   npm run android:open
   ```

   `android:build` compila la app y la copia al proyecto de Android. `android:open` abre ese proyecto en Android Studio.
3. En Android Studio esperá a que termine "Gradle sync" (la primera vez descarga varias cosas y tarda unos minutos). Si te pide instalar una versión del SDK o aceptar licencias, aceptá.
4. Menú **Build › Generate App Bundles or APKs › Generate APKs**. Cuando termine, tocá **locate** en el aviso. El archivo es `android\app\build\outputs\apk\debug\app-debug.apk`.

### Instalarlo en el teléfono

- **Con cable:** en el teléfono activá Opciones de desarrollador › Depuración por USB, conectalo y en Android Studio tocá ▶ (Run). Se instala y se abre.
- **Sin cable:** pasá `app-debug.apk` al teléfono (por ejemplo, por Google Drive o por cable), abrilo desde Archivos y, si Android lo pide, permití instalar apps de esa fuente.

Cada vez que cambies el código, repetí `npm run android:build` y volvé a generar el APK. Es una app para vos: no hace falta publicarla en ninguna tienda.

## Atajos de teclado (PC)

| Tecla | Acción |
| --- | --- |
| Espacio | Reproducir o pausar |
| ← / → | Retroceder o adelantar 10 segundos |
| Shift + ← / → | Canción anterior o siguiente |
| `/` o Ctrl + K | Ir al buscador |
| Esc | Cerrar el reproductor completo |

## Instalarla como app

En la PC, con Chrome o Edge en `http://localhost:3000`, aparece el ícono de instalar en la barra de direcciones. Desde el teléfono por la red local (http) el navegador no permite instalar la versión completa sin conexión, pero en iPhone **Agregar a inicio** funciona igual como acceso directo.

## Estructura

```
sonora/
  media/               tu música y tus videos
  scripts/
    scan.mjs           lee media/ y genera public/library.json, portadas, miniaturas y subtítulos
    serve.mjs          servidor local de "npm start" (app + media, accesible en la red)
    link-media.mjs     conecta media/ con el modo desarrollo
    prepare-android.mjs  prepara out/ para la app de Android
  android/             proyecto de Android (Capacitor) para armar el APK
  capacitor.config.json
  public/              library.json, covers/, thumbs/, subs/, íconos, manifest y service worker
  src/
    app/               pantallas: inicio, explorar, musica, videos, video, album, artista,
                       playlists, playlist, biblioteca, perfil
    components/        reproductor, tarjetas, navegación, buscador, visualizador
    store/             estado (Zustand): reproductor, biblioteca, datos personales, interfaz
    lib/               IndexedDB, buscador (Fuse.js), tipos y utilidades
```

Tecnologías: Next.js (exportación estática), React, Tailwind CSS, Zustand, idb (IndexedDB), Fuse.js, music-metadata, Web Audio API y Capacitor (Android).

## Problemas comunes

- **"Todavía no hay biblioteca"**: falta correr `npm run scan`.
- **"No encontré la app compilada"** al hacer `npm start`: corré antes `npm run build`.
- **El puerto 3000 está ocupado**: `npm start -- 3001`.
- **Una canción no suena**: algunos formatos (por ejemplo `.flac` en iPhone) no los soporta el navegador. Convertilos a `.mp3` o `.m4a`.
- **Videos lentos en el teléfono**: convertilos a MP4 H.264 en 720p o 1080p.

## Derechos

Usá solo música y videos tuyos o que tengas permiso de usar. Esta app está pensada para tu red de casa. Si alguna vez la publicás en internet, mantenela privada.
