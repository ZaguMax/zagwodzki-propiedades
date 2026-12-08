/* ==========================================================
   FICHA DE PROPIEDAD (lee de Supabase)
   Toma ?id=N de la URL, pide esa propiedad a la base de datos
   y completa la plantilla. Requiere supabase-config.js
   ========================================================== */

const WHATSAPP = WHATSAPP_NUMERO;   // el número se cambia en js/consultas.js

/* ---------- Datos de la propiedad ---------- */
function fillInfo(p) {
    document.title = `${p.titulo} - Zagwodzki Propiedades`;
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

/* ---------- Galería (fotos y videos en rueda) ---------- */
function initGallery(media) {
    let actual = 0;
    const slide = $("slide");

    function miniatura(m) {
        if (m.tipo === "imagen") return `<img src="${esc(m.src)}" alt="">`;
        if (m.tipo === "youtube") return `<img src="https://img.youtube.com/vi/${esc(m.id)}/hqdefault.jpg" alt=""><i class="fas fa-play-circle"></i>`;
        return `<span class="thumb-video"><i class="fas fa-play-circle"></i></span>`;
    }

    function mostrar(i) {
        actual = (i + media.length) % media.length;   // da la vuelta al llegar al final
        const m = media[actual];

        if (m.tipo === "imagen") {
            slide.innerHTML = `<img src="${esc(m.src)}" alt="Foto ${actual + 1}">`;
        } else if (m.tipo === "video") {
            slide.innerHTML = `<video src="${esc(m.src)}" controls playsinline></video>`;
        } else if (m.tipo === "youtube") {
            slide.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(m.id)}" title="Video" allowfullscreen></iframe>`;
        }

        $("counter").textContent = `${actual + 1} / ${media.length}`;
        document.querySelectorAll(".thumb").forEach((t, n) =>
            t.classList.toggle("active", n === actual));
    }

    $("thumbs").innerHTML = media
        .map((m, i) => `<button class="thumb" data-i="${i}" aria-label="Ver ${i + 1}">${miniatura(m)}</button>`)
        .join("");

    $("thumbs").addEventListener("click", (e) => {
        const btn = e.target.closest(".thumb");
        if (btn) mostrar(Number(btn.dataset.i));
    });
    $("prev").addEventListener("click", () => mostrar(actual - 1));
    $("next").addEventListener("click", () => mostrar(actual + 1));

    // Teclado: flechas izquierda y derecha
    document.addEventListener("keydown", (e) => {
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

function mostrarNoEncontrada(mensaje) {
    $("detalle").innerHTML = `
        <div class="not-found">
            <h2>${mensaje}</h2>
            <a href="propiedades.html" class="btn">Ver todas las propiedades</a>
        </div>`;
}

/* ---------- Inicio ---------- */
document.addEventListener("DOMContentLoaded", async () => {
    const id = Number(new URLSearchParams(location.search).get("id"));
    if (!id) return mostrarNoEncontrada("No encontramos esa propiedad");

    // Pide a la base de datos la propiedad y sus fotos/videos
    const { data: p, error } = await db
        .from("propiedades")
        .select("*, media(*)")
        .eq("id", id)
        .eq("publicada", true)
        .maybeSingle();

    if (error) {
        console.error(error);
        return mostrarNoEncontrada("No pudimos cargar la propiedad. Intentá de nuevo más tarde.");
    }
    if (!p) return mostrarNoEncontrada("No encontramos esa propiedad");

    const media = (p.media || [])
        .sort((a, b) => a.orden - b.orden)
        .map((m) => ({ tipo: m.tipo, src: m.url, id: m.url }));   // en YouTube, "url" guarda el ID del video
    if (media.length === 0) media.push({ tipo: "imagen", src: SIN_FOTO });

    fillInfo(p);
    fillMap(p);
    fillWhatsapp(p);
    window.propiedadActual = { titulo: p.titulo, precio: formatPrice(p), url: location.href };   // lo usa consultas.js
    initGallery(media);
});
