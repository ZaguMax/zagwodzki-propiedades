/* ==========================================================
   WORKER PRINCIPAL
   Reemplaza a la carpeta functions/ de Cloudflare Pages.
   Los archivos estáticos (html, css, js, img) los sirve
   Cloudflare directamente (binding ASSETS); este Worker solo
   se ejecuta primero en las rutas dinámicas definidas en
   wrangler.jsonc ("run_worker_first").
   ========================================================== */
import { onRequestGet as sitemap } from "./sitemap.js";
import { onRequestGet as propiedadVieja } from "./propiedad-redirect.js";
import { onRequestGet as ficha } from "./ficha.js";

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const { pathname } = url;
        const esLectura = request.method === "GET" || request.method === "HEAD";

        if (esLectura) {
            // /sitemap.xml (dinámico)
            if (pathname === "/sitemap.xml") {
                return sitemap({ request, env, ctx });
            }

            // /propiedad?id=12  (links viejos)  ->  redirige a /propiedad/titulo-12
            if (pathname === "/propiedad") {
                return propiedadVieja({ request, env, ctx });
            }

            // /propiedad/casa-en-merlo-12  (ficha con SEO)
            const m = pathname.match(/^\/propiedad\/([^/]+)\/?$/);
            if (m) {
                let id = m[1];
                try { id = decodeURIComponent(id); } catch (e) { /* se deja tal cual */ }
                return ficha({ request, env, ctx, params: { id } });
            }
        }

        // Todo lo demás: archivos estáticos (con 404.html si no existe)
        return env.ASSETS.fetch(request);
    }
};
