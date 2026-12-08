# Publicación de Novika

El dominio principal es https://novika.com.ar/. En Vercel, el directorio raíz del repositorio es `novika-site`. El proyecto instala las dependencias con `npm ci`, ejecuta `npm run build` y publica `dist`. La portada y sus metadatos están en `dist/index.html`.

## Verificación de producción

- La portada debe devolver 200. Revisá que la canónica y `og:url` apunten a https://novika.com.ar/.
- Comprobá que HTTP, www, el alias de producción de Vercel y `/index.html` redirijan al dominio principal. Una dirección inexistente debe devolver 404.
- Abrí `/robots.txt`, `/sitemap.xml` y `/assets/novika-social.png`. El sitemap contiene la portada. Las secciones son anclas de la misma página.
- En una URL de preview comprobá la cabecera `X-Robots-Tag: noindex` de Vercel. En la portada del dominio principal comprobá que esa cabecera esté ausente.
- Desde la propiedad verificada de Google Search Console, enviá `https://novika.com.ar/sitemap.xml` e inspeccioná la portada para comprobar qué URL canónica eligió Google.

Cuando cambien los servicios, actualizá el contenido visible y los datos estructurados juntos. Si sumás una página indexable, dale un título, descripción y canónica propios e incorporala al sitemap.
