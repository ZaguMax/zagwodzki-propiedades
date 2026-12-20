/* ==========================================================
   CONEXIÓN CON SUPABASE + funciones compartidas
   La clave "publishable" es pública: puede estar en el código.
   NUNCA pongas acá la clave "secret" o "service_role".
   ========================================================== */

const SUPABASE_URL = "https://qotwujaqpqejdxngynoh.supabase.co";
const SUPABASE_KEY = "sb_publishable_RvBerR1ohdot1ObwG5tTrA_26WR81vq";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* Atajo para document.getElementById */
const $ = (id) => document.getElementById(id);

/* Escapa texto antes de meterlo en innerHTML (evita que un dato
   con etiquetas HTML rompa o ensucie la página) */
function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Texto para URL: "Casa 3 amb. en Merlo" -> "casa-3-amb-en-merlo"
   (misma lógica que slug() de src/lib/propiedades.js) */
function slug(texto) {
    return String(texto ?? "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
        .replace(/-+$/g, "");
}

/* Dirección de la ficha de una propiedad: /propiedad/casa-en-merlo-12
   (el número del final es el que identifica la propiedad) */
function urlPropiedad(p) {
    const s = slug(p.titulo);
    return `/propiedad/${s ? s + "-" : ""}${Number(p.id)}`;
}

function formatPrice(p) {
    const monto = Number(p.precio).toLocaleString("es-AR");
    return `${p.moneda || "USD"} ${monto}${p.periodo ? " " + p.periodo : ""}`;
}

/* Imagen gris para propiedades sin fotos */
const SIN_FOTO = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="#ecf0f1"/><text x="50%" y="50%" fill="#999" font-family="sans-serif" font-size="28" text-anchor="middle">Sin foto</text></svg>');

/* ---------- Encuadre de las fotos ----------
   Cada foto puede tener un "encuadre" (columna media.encuadre) que dice qué zona mostrar
   cuando la foto se ve recortada (tarjetas, portada de la ficha, miniaturas):
     null                                  -> como siempre (centrada, recortada)
     { m: "recorte", x, y, w, h, a }       -> zona elegida; x, y, w, h van de 0 a 1 sobre la foto
                                              y "a" es ancho/alto de la foto original
     { m: "entera", f: "#000000" }         -> la foto completa, con barras del color "f"
   La foto original no se toca: al abrirla en pantalla completa siempre se ve entera.
   (Misma lógica que imagenEncuadrada() en src/lib/propiedades.js; los estilos están en
   el bloque ".enc" de css/styles.css.) */
function encuadreValido(enc) {
    if (!enc || typeof enc !== "object") return null;
    const num = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
    if (enc.m === "entera" && /^#[0-9a-f]{6}$/i.test(enc.f || "")) return enc;
    if (enc.m === "recorte" && num(enc.x, 0, 1) && num(enc.y, 0, 1) && num(enc.w, 0.01, 1) &&
        num(enc.h, 0.01, 1) && num(enc.a, 0.05, 20)) return enc;
    return null;
}

function imagenEncuadrada(url, encuadre, alt = "", attrs = "") {
    const enc = encuadreValido(encuadre);
    const base = `src="${esc(url)}" alt="${esc(alt)}" ${attrs}`;
    if (!enc) return `<img ${base}>`;
    if (enc.m === "entera") {
        return `<img ${base} style="object-fit:contain;background:${enc.f}">`;
    }
    const vars = `--a:${enc.a};--cx:${enc.x + enc.w / 2};--cy:${enc.y + enc.h / 2};--w:${enc.w};--h:${enc.h}`;
    return `<span class="enc" style="${vars}"><img class="enc-img" ${base}></span>`;
}

/* Tarjetas de propiedad (las usan el inicio y el listado) */
function portadaMedia(p) {
    const media = (p.media || []).sort((a, b) => a.orden - b.orden);
    const foto = media.find((m) => m.tipo === "imagen");
    if (foto) return { url: foto.url, encuadre: foto.encuadre };
    const yt = media.find((m) => m.tipo === "youtube");
    if (yt) return { url: `https://img.youtube.com/vi/${yt.url}/hqdefault.jpg` };
    return { url: SIN_FOTO };
}

function portada(p) {
    return portadaMedia(p).url;
}

function tarjeta(p) {
    const datos = [
        p.dormitorios != null ? `<span><i class="fas fa-bed"></i> ${esc(p.dormitorios)} Hab.</span>` : "",
        p.banos != null ? `<span><i class="fas fa-bath"></i> ${esc(p.banos)} Baños</span>` : "",
        p.sup_total != null ? `<span><i class="fas fa-ruler-combined"></i> ${esc(p.sup_total)}m²</span>` : ""
    ].join("");

    return `
        <article class="property-card">
            <div class="property-img">
                <span class="property-tag">${esc(p.operacion)}</span>
                ${botonFavorito(p.id)}
                ${imagenEncuadrada(portadaMedia(p).url, portadaMedia(p).encuadre, p.titulo, `loading="lazy" onload="this.classList.add('cargada')" onerror="this.classList.add('cargada')"`)}
            </div>
            <div class="property-content">
                <div class="property-price">${esc(formatPrice(p))}</div>
                <h3><a href="${urlPropiedad(p)}">${esc(p.titulo)}</a></h3>
                <p class="property-address"><i class="fas fa-map-marker-alt"></i> ${esc([p.direccion, p.zona].filter(Boolean).join(", "))}</p>
                <div class="property-features">${datos}</div>
            </div>
        </article>`;
}

/* Tarjetas "fantasma" que se muestran mientras llegan los datos */
function esqueletos(cantidad) {
    const una = `
        <div class="skeleton-card" aria-hidden="true">
            <div class="sk-img"></div>
            <div class="sk-body">
                <div class="sk-line" style="width: 40%"></div>
                <div class="sk-line" style="width: 85%"></div>
                <div class="sk-line" style="width: 65%"></div>
            </div>
        </div>`;
    return una.repeat(cantidad);
}
