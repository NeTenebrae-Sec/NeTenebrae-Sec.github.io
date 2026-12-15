# NETENEBRAE

![Portada NETENEBRAE](public/assets/og-netenebrae-1200x630.jpg)

Hub central de NETENEBRAE. Enlaces principales del ecosistema.

- **Web:** https://netenebrae.me/
- **neCyberWiki:** https://wiki.netenebrae.me/
- **YouTube:** https://www.youtube.com/@NeTenebrae
- **GitHub:** https://github.com/NeTenebrae-Sec
- **Ko-fi:** https://ko-fi.com/netenebrae

## Mantenimiento

Servidor local:

```bash
npm install
npm run dev
```

Build de producción:

```bash
npm run build
npm run preview
```

Al modificar assets servidos, mantener nombres/rutas coherentes con `src/pages/index.astro` y `public/assets/`.

Regeneración de imágenes (ImageMagick):

```bash
magick origen.png -resize 1200x630^ -gravity center -extent 1200x630 -strip -quality 82 public/assets/og-netenebrae-1200x630.jpg
magick origen.png -resize 1200x750^ -gravity center -extent 1200x750 -strip -quality 82 public/assets/wiki-preview-1200.webp
```

## Despliegue

Publicado vía GitHub Pages desde la rama `main`.
