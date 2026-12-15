# links — NeTenebrae-Sec

Página de enlaces de **NeTenebrae-Sec**: informática, servidores Linux y
ciberseguridad. El punto de entrada a la organización, sus repositorios, YouTube
y **neCyberWiki** como proyecto destacado.

## Diseño

Ficha vertical centrada de 780 px, con la misma estructura que el `links`
personal, pero con una identidad propia:

- **Negro casi absoluto** (`#020304` / `#000000`) y acento **cyan**
  (`#22d9f2` / `#5de4e6`).
- Banner compuesto a partir del banner de neCyberWiki y el avatar de la
  organización, con rejilla, scanlines y orbe cyan de fondo.
- **Avatar superpuesto** con anillo cyan; en móvil pasa a la parte superior de la
  ficha.
- Identidad, estado “Construyendo neCyberWiki” y chips de YouTube y GitHub.
- **Tarjeta destacada de neCyberWiki** con vista previa, descripción, etiquetas y
  botones al repositorio y al sitio web.
- **Repositorios**: los 6 repos públicos más destacados de la organización.
- **Últimos commits**: los 4 pushes públicos más recientes.
- Fondo animado sutil; se detiene con `prefers-reduced-motion`.

La tipografía sigue siendo la del `links` personal: Bungee, Fredoka y Kanit
self-hosted.

## Contenido

- **Nombre:** NeTenebrae
- **Handle:** `@NeTenebrae-Sec`
- **YouTube:** <https://www.youtube.com/@NeTenebrae>
- **GitHub:** <https://github.com/NeTenebrae-Sec>
- **neCyberWiki (repo):** <https://github.com/NeTenebrae-Sec/neCyberWiki>
- **neCyberWiki (web):** <https://netenebrae-sec.github.io/neCyberWiki/>

La página está íntegramente en español, sin selector de idioma.

## Stack

HTML + CSS + JavaScript vanilla, sin build. Todo el contenido vive en
`index.html`, `styles.css` y `app.js`.

### GitHub

- **Repositorios:** `GET /orgs/NeTenebrae-Sec/repos`, ordenados por estrellas y
  actualización. Se excluyen `.github`, `links` (esta misma página) y
  `neCyberWiki` (que ya está destacado).
- **Commits:** `GET /orgs/NeTenebrae-Sec/events`, filtrando `PushEvent`. Si el
  evento no trae el mensaje del commit, se resuelve con
  `GET /repos/{repo}/commits/{sha}`.
- Caché en `sessionStorage` (1 h para repos, 10 min para commits), timeout,
  skeletons, estado de error y reintento manual.
- La API pública de GitHub limita a 60 peticiones por hora e IP; la caché y el
  manejo de errores están pensados para ese límite.

### Accesibilidad

Landmarks, skip link, foco visible, textos alternativos, `aria-live` en los
estados de carga y `prefers-reduced-motion`.

## Assets

Los archivos servidos están en `assets/`:

- `banner-1500.{avif,webp,jpg}` y `banner-750.{avif,webp}` — banner responsive.
- `banner-ambient.webp` — banner reducido, difuminado y oscurecido para el fondo.
- `avatar-480.{avif,webp}` y `avatar-320.{avif,webp}` — avatar de la organización.
- `wiki-preview-1200.{avif,webp}` — vista previa de neCyberWiki.
- `favicon.svg` — favicon cyan.
- `banner-source.png`, `org-avatar.png`, `wiki-banner.webp` y
  `wiki-home-source.png` — fuentes originales, no se sirven en la página.

Ejemplo de regeneración:

```sh
magick org-avatar.png -resize 480x480^ -gravity center -extent 480x480 -strip -quality 82 avatar-480.webp
magick org-avatar.png -resize 480x480^ -gravity center -extent 480x480 -strip -quality 55 avatar-480.avif
magick wiki-home-source.png -crop 1440x900+0+0 +repage -resize 1200x750^ -gravity center -extent 1200x750 -strip -quality 82 wiki-preview-1200.webp
```

El banner se compone con ImageMagick a partir de `wiki-banner.webp` (textura de
código) y `org-avatar.png` (personaje), sobre una base negra con un brillo cyan.
El resultado se guarda como `banner-source.png` y se exporta a AVIF, WebP y JPEG.

## Local

```sh
cd /home/netenebrae/git/neTenebrae-links
python3 -m http.server 8100
# → http://localhost:8100
```

Las referencias a `styles.css` y `app.js` llevan un parámetro `?v=` para
invalidar la caché al desplegar. Súbelo al cambiar esos archivos.

## Deploy

- Repo: <https://github.com/NeTenebrae-Sec/NeTenebrae-Sec.github.io>
- Live: <https://netenebrae-sec.github.io/>

GitHub Pages sirve la rama `main` desde la raíz del repo. No hay build: se publica
tal cual.

> El botón web de neCyberWiki apunta a su URL oficial de GitHub Pages. Si el sitio
> aún no está desplegado, el repositorio sigue siendo el enlace fiable.
