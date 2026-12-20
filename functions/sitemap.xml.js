/* ==========================================================
   SITEMAP DINÁMICO:  /sitemap.xml
   Páginas fijas + una URL por cada propiedad publicada.
   Reemplaza al sitemap.xml estático (que hay que borrar).
   ========================================================== */
import { SITIO, supabaseGet, rutaPropiedad, esc } from "./_lib/propiedades.js";

const FIJAS = ["/", "/propiedades", "/nosotros", "/contacto"];

async function propiedadesPublicadas(env) {
    try {
        return await supabaseGet(env, "propiedades?select=id,titulo,updated_at&publicada=eq.true&order=id.desc");
    } catch (e) {
        // Si la tabla no tiene updated_at, se pide sin esa columna
        return await supabaseGet(env, "propiedades?select=id,titulo&publicada=eq.true&order=id.desc");
    }
}

export async function onRequestGet({ env }) {
    const urls = FIJAS.map((r) => `  <url><loc>${SITIO}${r}</loc></url>`);

    try {
        const lista = await propiedadesPublicadas(env);
        for (const p of lista) {
            const mod = p.updated_at ? `<lastmod>${esc(String(p.updated_at).slice(0, 10))}</lastmod>` : "";
            urls.push(`  <url><loc>${esc(SITIO + rutaPropiedad(p))}</loc>${mod}</url>`);
        }
    } catch (e) {
        // Si Supabase falla igual se devuelven las páginas fijas, pero sin cachear
        return new Response(armar(urls), {
            headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" }
        });
    }

    return new Response(armar(urls), {
        headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600"
        }
    });
}

function armar(urls) {
    return `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
