/* ==========================================================
   FICHA DE PROPIEDAD (lee de Supabase)
   Toma ?id=N de la URL, pide esa propiedad a la base de datos
   y completa la plantilla. Requiere supabase-config.js
   ========================================================== */

const WHATSAPP = WHATSAPP_NUMERO;   // el número se cambia en js/consultas.js

/* ---------- Datos de la propiedad ---------- */
function fillInfo(p) {
    document.title = `${p.titulo} - ${formatPrice(p)} | Zagwodzki Propiedades`;
    $("crumb").textContent = p.titulo;
    $("tag").textContent = p.operacion;
    $("title").textContent = p.titulo;
    $("address").innerHTML = `<i class="fas fa-map-marker-alt"></i> ${esc([p.direccion, p.zona].filter(Boolean).join(", "))}`;
    $("price").textContent = formatPrice(p);
    $("expensas").textContent = p.expensas
        ? `Expensas: $${Number(p.expensas).toLocaleString("es-AR")}` : "";
    $("description").textContent = p.descripcion || "";

    // Barra de datos: solo muestra los que existen
    const facts = [
        ["fa-bed", p.dormitorios, "Dormitorios"],
        ["fa-bath", p.banos, "Baños"],
        ["fa-door-open", p.ambientes, "Ambientes"],
        ["fa-ruler-combined", p.sup_total && p.sup_total + " m²", "Sup. total"],
        ["fa-home", p.sup_cubierta && p.sup_cubierta + " m²", "Sup. cubierta"],
        ["fa-car", p.cochera, "Cocheras"],
        ["fa-calendar", p.antiguedad, "Antigüedad"]
    ];
    $("facts").innerHTML = facts
        .filter(([, valor]) => valor)
        .map(([icono, valor, etiqueta]) => `
            <div class="fact">
                <i class="fas ${icono}"></i>
                <strong>${esc(valor)}</strong>
                <span>${etiqueta}</span>
            </div>`).join("");

    $("features").innerHTML = (p.caracteristicas || [])
        .map((c) => `<li><i class="fas fa-check"></i> ${esc(c)}</li>`).join("");
}

/* ---------- Mapa ---------- */
function fillMap(p) {
    if (p.lat == null || p.lng == null) {
        document.querySelectorAll("[data-mapa]").forEach((el) => (el.hidden = true));
        return;
    }
    const d = 0.004;
    const bbox = [p.lng - d, p.lat - d, p.lng + d, p.lat + d].join("%2C");
    $("map").src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${p.lat}%2C${p.lng}`;
    $("map-big").href = `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`;
    $("map-route").href = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

/* ---------- WhatsApp ---------- */
function fillWhatsapp(p) {
    const texto = `Hola, me interesa la propiedad "${p.titulo}" (${formatPrice(p)}). ¿Podemos coordinar una visita?`;
    $("whatsapp").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

/* ---------- Galería (fotos y videos en rueda) + pantalla completa ---------- */
function initGallery(media) {
    let actual = 0;
    const slide = $("slide");

    // Pantalla completa (solo para fotos). Se crea una vez y se reutiliza.
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.hidden = true;
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Fotos en pantalla completa");
    lb.innerHTML = `
        <button type="button" class="lightbox__close" aria-label="Cerrar"><i class="fas fa-times"></i></button>
        <button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Anterior"><i class="fas fa-chevron-left"></i></button>
        <img class="lightbox__img" alt="">
        <button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Siguiente"><i class="fas fa-chevron-right"></i></button>
        <span class="lightbox__counter"></span>`;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector(".lightbox__img");
    const lbContador = lb.querySelector(".lightbox__counter");
    const fotos = media.map((m, i) => i).filter((i) => media[i].tipo === "imagen");
    let abierto = false;
    let foco = null;

    function miniatura(m) {
        if (m.tipo === "imagen") return imagenEncuadrada(m.src, m.encuadre, "");
        if (m.tipo === "youtube") return `<img src="https://img.youtube.com/vi/${esc(m.id)}/hqdefault.jpg" alt=""><i class="fas fa-play-circle"></i>`;
        return `<span class="thumb-video"><i class="fas fa-play-circle"></i></span>`;
    }

    function mostrar(i) {
        actual = (i + media.length) % media.length;   // da la vuelta al llegar al final
        const m = media[actual];

        if (m.tipo === "imagen") {
            slide.innerHTML = imagenEncuadrada(m.src, m.encuadre, `Foto ${actual + 1}`);
            slide.classList.toggle("ampliable", fotos.length > 0 && m.src !== SIN_FOTO);
        } else if (m.tipo === "video") {
            slide.innerHTML = `<video src="${esc(m.src)}" controls playsinline></video>`;
            slide.classList.remove("ampliable");
        } else if (m.tipo === "youtube") {
            slide.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(m.id)}" title="Video" allowfullscreen></iframe>`;
            slide.classList.remove("ampliable");
        }

        $("counter").textContent = `${actual + 1} / ${media.length}`;
        document.querySelectorAll(".thumb").forEach((t, n) =>
            t.classList.toggle("active", n === actual));
        if (abierto) pintarLightbox();
    }

    /* ----- pantalla completa ----- */
    function pintarLightbox() {
        const m = media[actual];
        lbImg.src = m.src;
        lbImg.alt = `Foto ${actual + 1}`;
        const pos = fotos.indexOf(actual) + 1;
        lbContador.textContent = `${pos} / ${fotos.length}`;
        const varias = fotos.length > 1;
        lb.querySelector(".lightbox__nav--prev").hidden = !varias;
        lb.querySelector(".lightbox__nav--next").hidden = !varias;
    }

    // Salta a la foto anterior/siguiente, salteando los videos
    function pasoLightbox(dir) {
        let i = actual;
        for (let n = 0; n < media.length; n++) {
            i = (i + dir + media.length) % media.length;
            if (media[i].tipo === "imagen") return mostrar(i);
        }
    }

    function abrirLightbox() {
        if (media[actual].tipo !== "imagen" || media[actual].src === SIN_FOTO) return;
        foco = document.activeElement;
        abierto = true;
        lb.hidden = false;
        document.body.classList.add("sin-scroll");
        pintarLightbox();
        lb.querySelector(".lightbox__close").focus();
    }

    function cerrarLightbox() {
        abierto = false;
        lb.hidden = true;
        document.body.classList.remove("sin-scroll");
        if (foco && foco.focus) foco.focus();
    }

    slide.addEventListener("click", (e) => {
        if (e.target.tagName === "IMG") abrirLightbox();
    });
    lb.querySelector(".lightbox__close").addEventListener("click", cerrarLightbox);
    lb.querySelector(".lightbox__nav--prev").addEventListener("click", () => pasoLightbox(-1));
    lb.querySelector(".lightbox__nav--next").addEventListener("click", () => pasoLightbox(1));
    // Tocar el fondo negro (no la foto ni los botones) también cierra
    lb.addEventListener("click", (e) => { if (e.target === lb) cerrarLightbox(); });

    let lbInicioX = 0;
    lb.addEventListener("touchstart", (e) => (lbInicioX = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => {
        const dx = e.changedTouches[0].clientX - lbInicioX;
        if (Math.abs(dx) > 50) pasoLightbox(dx < 0 ? 1 : -1);
    });

    /* ----- miniaturas y flechas de la galería ----- */
    $("thumbs").innerHTML = media
        .map((m, i) => `<button class="thumb" data-i="${i}" aria-label="Ver ${i + 1}">${miniatura(m)}</button>`)
        .join("");

    $("thumbs").addEventListener("click", (e) => {
        const btn = e.target.closest(".thumb");
        if (btn) mostrar(Number(btn.dataset.i));
    });
    $("prev").addEventListener("click", () => mostrar(actual - 1));
    $("next").addEventListener("click", () => mostrar(actual + 1));

    // Teclado: flechas para pasar, Esc para cerrar la pantalla completa
    document.addEventListener("keydown", (e) => {
        if (abierto) {
            if (e.key === "Escape") cerrarLightbox();
            if (e.key === "ArrowLeft") pasoLightbox(-1);
            if (e.key === "ArrowRight") pasoLightbox(1);
            return;
        }
        if (e.key === "ArrowLeft") mostrar(actual - 1);
        if (e.key === "ArrowRight") mostrar(actual + 1);
    });

    // Celular: deslizar con el dedo
    let inicioX = 0;
    slide.addEventListener("touchstart", (e) => (inicioX = e.touches[0].clientX), { passive: true });
    slide.addEventListener("touchend", (e) => {
        const dx = e.changedTouches[0].clientX - inicioX;
        if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
    });

    // Si hay una sola foto, se ocultan flechas y miniaturas
    if (media.length < 2) {
        $("prev").hidden = $("next").hidden = $("thumbs").hidden = $("counter").hidden = true;
    }

    mostrar(0);
}

/* ---------- Guardar y compartir ---------- */
function initAcciones(p) {
    const fav = $("fav-ficha");
    fav.dataset.fav = p.id;
    pintarFavorito(fav, esFavorito(p.id));
    fav.hidden = false;

    const btn = $("compartir");
    btn.hidden = false;
    btn.addEventListener("click", async () => {
        const enlace = location.origin + urlPropiedad(p);
        const datos = { title: p.titulo, text: `${p.titulo} - ${formatPrice(p)}`, url: enlace };
        try {
            if (navigator.share) {
                await navigator.share(datos);          // celular: abre el menú de compartir
                return;
            }
            await navigator.clipboard.writeText(enlace);   // compu: copia el link
            $("compartir-txt").textContent = "¡Link copiado!";
            setTimeout(() => ($("compartir-txt").textContent = "Compartir"), 2000);
        } catch (e) {
            // La persona canceló el menú de compartir: no hay nada que hacer
            if (e && e.name === "AbortError") return;
            window.prompt("Copiá este link:", enlace);
        }
    });
}

function mostrarNoEncontrada(mensaje) {
    $("detalle").innerHTML = `
        <div class="not-found">
            <h2>${mensaje}</h2>
            <a href="propiedades.html" class="btn">Ver todas las propiedades</a>
        </div>`;
}

/* ---------- Inicio ---------- */

/* El id viene al final de la ruta (/propiedad/casa-en-merlo-12), al principio en
   los links viejos (/propiedad/12-casa-en-merlo) o como ?id=12 en los más viejos.
   Devuelve los ids posibles, en orden de prioridad. */
function idsDeLaUrl() {
    const ids = [];
    const m = location.pathname.match(/\/propiedad\/([^/?#]+)/);
    if (m) {
        const texto = decodeURIComponent(m[1]);
        const final = texto.match(/(?:^|-)(\d+)$/);
        const inicio = texto.match(/^(\d+)(?:-|$)/);
        if (final) ids.push(Number(final[1]));
        if (inicio) ids.push(Number(inicio[1]));
    } else {
        ids.push(Number(new URLSearchParams(location.search).get("id")));
    }
    return [...new Set(ids)].filter(Boolean);
}

document.addEventListener("DOMContentLoaded", async () => {
    const ids = idsDeLaUrl();
    if (ids.length === 0) return mostrarNoEncontrada("No encontramos esa propiedad");

    // Si el servidor ya mandó los datos (src/ficha.js) no hace falta pedirlos de nuevo
    let p = window.__PROP__ && ids.includes(window.__PROP__.id) ? window.__PROP__ : null;

    for (const id of ids) {
        if (p) break;
        // Pide a la base de datos la propiedad y sus fotos/videos
        const { data, error } = await db
            .from("propiedades")
            .select("*, media(*)")
            .eq("id", id)
            .eq("publicada", true)
            .maybeSingle();

        if (error) {
            console.error(error);
            return mostrarNoEncontrada("No pudimos cargar la propiedad. Intentá de nuevo más tarde.");
        }
        if (data) p = data;
    }
    if (!p) return mostrarNoEncontrada("No encontramos esa propiedad");

    const media = (p.media || [])
        .sort((a, b) => a.orden - b.orden)
        .map((m) => ({ tipo: m.tipo, src: m.url, id: m.url, encuadre: m.encuadre }));   // en YouTube, "url" guarda el ID del video
    if (media.length === 0) media.push({ tipo: "imagen", src: SIN_FOTO });

    fillInfo(p);
    fillMap(p);
    fillWhatsapp(p);
    window.propiedadActual = { titulo: p.titulo, precio: formatPrice(p), url: location.origin + urlPropiedad(p) };   // lo usa consultas.js
    initGallery(media);
    initAcciones(p);
});
