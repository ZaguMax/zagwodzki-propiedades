/* ==========================================================
   LINKS VIEJOS:  /propiedad?id=12   (antes propiedad.html?id=12)
   Se redirigen (301) a la URL nueva  /propiedad/12-titulo
   para no perder los links ya compartidos ni lo que Google ya conoce.
   ========================================================== */
import { supabaseGet, rutaPropiedad, paginaEstatica } from "./_lib/propiedades.js";

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const id = parseInt(url.searchParams.get("id"), 10);

    if (!id || id < 1) return Response.redirect(url.origin + "/propiedades", 302);

    try {
        const filas = await supabaseGet(env,
            `propiedades?select=id,titulo&id=eq.${id}&publicada=eq.true&limit=1`);
        if (filas[0]) return Response.redirect(url.origin + rutaPropiedad(filas[0]), 301);

        const base = await paginaEstatica(env, url.origin, "/404.html");
        return new Response(base.body, {
            status: 404,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
        });
    } catch (e) {
        // Supabase no respondió: se sirve la página y que el JavaScript lo intente
        return paginaEstatica(env, url.origin, "/propiedad.html");
    }
}
