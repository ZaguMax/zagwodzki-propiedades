/* ==========================================================
   Utilidades compartidas por las Pages Functions
   (ficha de propiedad, redirección vieja y sitemap).
   La clave "publishable" de Supabase es pública, igual que en
   js/supabase-config.js. Se puede pisar con variables de entorno
   (SUPABASE_URL / SUPABASE_KEY) desde el panel de Cloudflare.
   ========================================================== */

export const SITIO = "https://zagpropiedades.com";
export const NOMBRE = "Zagwodzki Propiedades";

const SUPABASE_URL = "https://qotwujaqpqejdxngynoh.supabase.co";
const SUPABASE_KEY = "sb_publishable_RvBerR1ohdot1ObwG5tTrA_26WR81vq";

/* Llamada a la API REST de Supabase (solo lectura, con la clave pública).
   Lanza un error si Supabase no responde bien, para poder distinguir
   "no existe" (respuesta vacía) de "no pude consultar". */
export async function supabaseGet(env, ruta) {
    const base = (env && env.SUPABASE_URL) || SUPABASE_URL;
    const key = (env && env.SUPABASE_KEY) || SUPABASE_KEY;
    const res = await fetch(`${base}/rest/v1/${ruta}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    if (!res.ok) throw new Error(`Supabase respondió ${res.status}`);
    return res.json();
}

/* Misma lógica que slug() en js/supabase-config.js */
export function slug(texto) {
    return String(texto ?? "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
        .replace(/-+$/g, "");
}

export function rutaPropiedad(p) {
    const s = slug(p.titulo);
    return `/propiedad/${s ? s + "-" : ""}${Number(p.id)}`;
}

/* Ids posibles dentro de la última parte de la ruta.
   Nueva:  casa-en-merlo-12  (el id va al final)
   Vieja:  12-casa-en-merlo  (el id va al principio; se sigue aceptando y redirige) */
export function idsDeRuta(segmento) {
    const texto = String(segmento ?? "");
    const ids = [];
    const final = texto.match(/(?:^|-)(\d+)$/);
    const inicio = texto.match(/^(\d+)(?:-|$)/);
    if (final) ids.push(parseInt(final[1], 10));
    if (inicio && !ids.includes(parseInt(inicio[1], 10))) ids.push(parseInt(inicio[1], 10));
    return ids.filter((n) => n > 0);
}

export function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Miles con punto (110000 -> 110.000), sin depender de Intl */
function miles(n) {
    return String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function precioTexto(p) {
    if (p.precio == null) return "Consultar precio";
    return `${p.moneda || "USD"} ${miles(p.precio)}${p.periodo ? " " + p.periodo : ""}`;
}

export function imagenes(p) {
    return (p.media || [])
        .slice()
        .sort((a, b) => a.orden - b.orden)
        .filter((m) => m.tipo === "imagen" && /^https?:\/\//.test(m.url))
        .map((m) => m.url);
}

/* Primera foto (con su encuadre), para dibujar la portada de la ficha */
export function primeraFoto(p) {
    return (p.media || [])
        .slice()
        .sort((a, b) => a.orden - b.orden)
        .find((m) => m.tipo === "imagen" && /^https?:\/\//.test(m.url)) || null;
}

/* Encuadre de una foto (columna media.encuadre). Misma lógica que imagenEncuadrada()
   en js/supabase-config.js; los estilos están en el bloque ".enc" de css/styles.css.
     null                              -> foto centrada y recortada, como siempre
     { m: "recorte", x, y, w, h, a }   -> zona elegida (valores de 0 a 1 sobre la foto)
     { m: "entera", f: "#000000" }     -> foto completa con barras de ese color */
export function encuadreValido(enc) {
    if (!enc || typeof enc !== "object") return null;
    const num = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
    if (enc.m === "entera" && /^#[0-9a-f]{6}$/i.test(enc.f || "")) return enc;
    if (enc.m === "recorte" && num(enc.x, 0, 1) && num(enc.y, 0, 1) && num(enc.w, 0.01, 1) &&
        num(enc.h, 0.01, 1) && num(enc.a, 0.05, 20)) return enc;
    return null;
}

export function imagenEncuadrada(url, encuadre, alt = "", attrs = "") {
    const enc = encuadreValido(encuadre);
    const base = `src="${esc(url)}" alt="${esc(alt)}" ${attrs}`;
    if (!enc) return `<img ${base}>`;
    if (enc.m === "entera") {
        return `<img ${base} style="object-fit:contain;background:${enc.f}">`;
    }
    const vars = `--a:${enc.a};--cx:${enc.x + enc.w / 2};--cy:${enc.y + enc.h / 2};--w:${enc.w};--h:${enc.h}`;
    return `<span class="enc" style="${vars}"><img class="enc-img" ${base}></span>`;
}

/* Descripción corta para Google y para la vista previa de WhatsApp */
export function descripcionCorta(p) {
    const tipo = p.tipo || "Propiedad";
    const op = p.operacion === "Alquiler" ? "en alquiler" : "en venta";
    const lugar = [p.zona, p.direccion].filter(Boolean)[0];
    const datos = [
        p.dormitorios != null ? `${p.dormitorios} dorm.` : "",
        p.banos != null ? `${p.banos} ${Number(p.banos) === 1 ? "baño" : "baños"}` : "",
        p.sup_total != null ? `${p.sup_total} m²` : ""
    ].filter(Boolean).join(", ");

    const cabecera = `${tipo} ${op}${lugar ? " en " + lugar : ""}. ${precioTexto(p)}.${datos ? " " + datos + "." : ""}`;
    const extra = String(p.descripcion || "").replace(/\s+/g, " ").trim();
    const total = extra ? `${cabecera} ${extra}` : `${cabecera} Consultá por WhatsApp.`;
    return total.length > 158 ? total.slice(0, 155).replace(/\s+\S*$/, "") + "..." : total;
}

/* Datos estructurados (schema.org) de una ficha */
export function datosEstructurados(p, urlCanonica) {
    const fotos = imagenes(p).slice(0, 8);
    const moneda = p.moneda === "ARS" ? "ARS" : "USD";
    const tipos = { Casa: "House", Departamento: "Apartment", PH: "Apartment" };
    const tipoSchema = tipos[p.tipo] || "Place";
    const residencial = tipoSchema === "House" || tipoSchema === "Apartment";

    const about = {
        "@type": tipoSchema,
        name: p.titulo,
        address: {
            "@type": "PostalAddress",
            streetAddress: p.direccion || undefined,
            addressLocality: p.zona || undefined,
            addressRegion: "Buenos Aires",
            addressCountry: "AR"
        }
    };
    if (p.lat != null && p.lng != null) {
        about.geo = { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng };
    }
    if (residencial) {
        if (p.dormitorios != null) about.numberOfBedrooms = p.dormitorios;
        if (p.banos != null) about.numberOfBathroomsTotal = p.banos;
        if (p.ambientes != null) about.numberOfRooms = p.ambientes;
    }
    if (p.sup_total != null) {
        about.floorSize = { "@type": "QuantitativeValue", value: p.sup_total, unitCode: "MTK" };
    }

    const oferta = {
        "@type": "Offer",
        url: urlCanonica,
        availability: "https://schema.org/InStock"
    };
    if (p.precio != null) {
        oferta.price = Number(p.precio);
        oferta.priceCurrency = moneda;
        if (p.operacion === "Alquiler") {
            oferta.priceSpecification = {
                "@type": "UnitPriceSpecification",
                price: Number(p.precio),
                priceCurrency: moneda,
                unitText: "MON"
            };
        }
    }

    const listado = {
        "@context": "https://schema.org",
        "@type": "RealEstateListing",
        name: p.titulo,
        description: descripcionCorta(p),
        url: urlCanonica,
        datePosted: p.created_at || undefined,
        image: fotos.length ? fotos : undefined,
        about,
        offers: oferta,
        provider: { "@type": "RealEstateAgent", name: NOMBRE, url: SITIO + "/" }
    };

    const migas = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: SITIO + "/" },
            { "@type": "ListItem", position: 2, name: "Propiedades", item: SITIO + "/propiedades" },
            { "@type": "ListItem", position: 3, name: p.titulo, item: urlCanonica }
        ]
    };

    // "<" escapado para que un dato con </script> no rompa la página
    return JSON.stringify([listado, migas]).replace(/</g, "\\u003c");
}

/* Lee una página estática del sitio (propiedad.html, 404.html...).
   Cloudflare Pages redirige "/x.html" a "/x": se sigue ese redirect. */
export async function paginaEstatica(env, origen, ruta) {
    let res = await env.ASSETS.fetch(new Request(new URL(ruta, origen)));
    for (let i = 0; i < 2 && res.status >= 300 && res.status < 400; i++) {
        res = await env.ASSETS.fetch(new Request(new URL(res.headers.get("Location"), origen)));
    }
    return res;
}
