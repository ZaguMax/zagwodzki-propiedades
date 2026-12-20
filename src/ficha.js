/* ==========================================================
   FICHA DE PROPIEDAD CON URL LINDA:  /propiedad/12-casa-en-merlo

   Toma propiedad.html y, antes de enviarla, le completa:
   - <title>, descripción, canonical y etiquetas Open Graph/Twitter
     (así Google y la vista previa de WhatsApp muestran la foto y el
     precio de ESA propiedad)
   - datos estructurados (schema.org)
   - el título, precio y descripción en el HTML, y la primera foto
   - los datos de la propiedad (window.__PROP__), para que la página
     no tenga que volver a pedirlos a Supabase
   Si la propiedad no existe o no está publicada: error 404.
   Si Supabase no responde: se envía la página tal cual y el
   JavaScript del navegador intenta cargarla por su cuenta.
   ========================================================== */
import {
    SITIO, NOMBRE, supabaseGet, rutaPropiedad, idsDeRuta, esc, precioTexto,
    imagenes, primeraFoto, imagenEncuadrada, descripcionCorta, datosEstructurados, paginaEstatica
} from "./lib/propiedades.js";

async function noEncontrada(env, url) {
    const base = await paginaEstatica(env, url.origin, "/404.html");
    return new Response(base.body, {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
    });
}

export async function onRequestGet({ request, params, env }) {
    const url = new URL(request.url);
    const crudo = Array.isArray(params.id) ? params.id[0] : params.id;
    const candidatos = idsDeRuta(crudo);
    if (candidatos.length === 0) return noEncontrada(env, url);

    // 1. Buscar la propiedad (solo si está publicada). Se prueba primero el id del final
    //    de la ruta y, si esa ficha no coincide con la dirección, el del principio (links viejos).
    let p = null;
    let consultaFallo = false;
    for (const id of candidatos) {
        let fila = null;
        try {
            const filas = await supabaseGet(env,
                `propiedades?select=*,media(*)&id=eq.${id}&publicada=eq.true&limit=1`);
            fila = filas[0] || null;
        } catch (e) {
            consultaFallo = true;
            break;
        }
        if (!fila) continue;
        if (url.pathname === rutaPropiedad(fila)) { p = fila; break; }   // coincidencia exacta
        if (!p) p = fila;                                               // si no, se redirigirá a la canónica
    }

    const pagina = await paginaEstatica(env, url.origin, "/propiedad.html");

    if (consultaFallo) {
        // No sabemos si existe: dejamos que el navegador lo resuelva
        return new Response(pagina.body, {
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
        });
    }
    if (!p) return noEncontrada(env, url);

    // 2. Si la URL no es la canónica (slug viejo, barra final...), redirigir
    const ruta = rutaPropiedad(p);
    if (url.pathname !== ruta) {
        return Response.redirect(url.origin + ruta, 301);
    }

    // 3. Armar los textos
    const canonica = SITIO + ruta;
    const precio = precioTexto(p);
    const titulo = `${p.titulo} - ${precio} | ${NOMBRE}`;
    const descripcion = descripcionCorta(p);
    const fotos = imagenes(p);
    const foto = fotos[0] || `${SITIO}/img/og-image.jpg`;
    const lugar = [p.direccion, p.zona].filter(Boolean).join(", ");
    const datos = JSON.stringify({ ...p, media: p.media || [] }).replace(/</g, "\\u003c");

    const metaContent = (valor) => ({ element: (el) => el.setAttribute("content", valor) });
    const quitar = { element: (el) => el.remove() };

    // 4. Reescribir el HTML
    const html = new HTMLRewriter()
        .on("head", {
            element(head) {
                // <base> primero: la URL tiene subcarpeta y los links de la página son relativos
                head.prepend('<base href="/">', { html: true });
                head.append(
                    `<link rel="canonical" href="${esc(canonica)}">` +
                    `<meta property="og:url" content="${esc(canonica)}">` +
                    `<meta name="twitter:title" content="${esc(titulo)}">` +
                    `<meta name="twitter:description" content="${esc(descripcion)}">` +
                    `<meta name="twitter:image" content="${esc(foto)}">` +
                    `<script type="application/ld+json">${datosEstructurados(p, canonica)}</script>` +
                    `<script>window.__PROP__=${datos};</script>`,
                    { html: true }
                );
            }
        })
        .on("title", { element: (el) => el.setInnerContent(titulo) })
        .on('meta[name="description"]', metaContent(descripcion))
        .on('meta[property="og:title"]', metaContent(titulo))
        .on('meta[property="og:description"]', metaContent(descripcion))
        .on('meta[property="og:image"]', metaContent(foto))
        .on('meta[property="og:image:alt"]', metaContent(p.titulo))
        // El tamaño y tipo de la imagen genérica no valen para la foto de la propiedad
        .on('meta[property="og:image:width"]', quitar)
        .on('meta[property="og:image:height"]', quitar)
        .on('meta[property="og:image:type"]', quitar)
        // Contenido visible (lo vuelve a completar propiedad.js con los mismos datos)
        .on("#crumb", { element: (el) => el.setInnerContent(p.titulo) })
        .on("#tag", { element: (el) => el.setInnerContent(p.operacion || "") })
        .on("#title", { element: (el) => el.setInnerContent(p.titulo) })
        .on("#address", {
            element: (el) => el.setInnerContent(
                `<i class="fas fa-map-marker-alt"></i> ${esc(lugar)}`, { html: true })
        })
        .on("#price", { element: (el) => el.setInnerContent(precio) })
        .on("#description", { element: (el) => el.setInnerContent(p.descripcion || "") })
        .on("#slide", {
            element: (el) => {
                const portada = primeraFoto(p);
                if (portada) {
                    el.setInnerContent(
                        imagenEncuadrada(portada.url, portada.encuadre, p.titulo, 'fetchpriority="high"'),
                        { html: true });
                }
            }
        })
        .transform(new Response(pagina.body, pagina));

    const headers = new Headers({
        "Content-Type": "text/html; charset=utf-8",
        // Siempre se revalida: si se edita la propiedad, el cambio se ve enseguida
        "Cache-Control": "public, max-age=0, must-revalidate"
    });
    return new Response(html.body, { status: 200, headers });
}
