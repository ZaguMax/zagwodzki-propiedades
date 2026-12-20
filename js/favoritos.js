/* ==========================================================
   FAVORITOS (se guardan en el navegador de cada visitante)
   - Corazón en cada tarjeta y en la ficha de la propiedad
   - Cualquier botón con data-fav="ID" y la clase "fav-btn" funciona
   - Avisa con el evento "favoritos:cambio" (lo usa el listado)
   ========================================================== */

const CLAVE_FAVORITOS = "favoritos";

function leerFavoritos() {
    try {
        const lista = JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || "[]");
        return Array.isArray(lista) ? lista.map(Number).filter(Boolean) : [];
    } catch (e) {
        return [];
    }
}

function esFavorito(id) {
    return leerFavoritos().includes(Number(id));
}

/* Agrega o saca una propiedad. Devuelve true si quedó como favorita. */
function alternarFavorito(id) {
    id = Number(id);
    let lista = leerFavoritos();
    const quedo = !lista.includes(id);
    lista = quedo ? [...lista, id] : lista.filter((x) => x !== id);
    try {
        localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(lista));
    } catch (e) { /* modo privado o almacenamiento lleno: no pasa nada */ }
    return quedo;
}

/* HTML del corazón de las tarjetas (lo usa tarjeta() en supabase-config.js) */
function botonFavorito(id) {
    const on = esFavorito(id);
    return `<button type="button" class="fav-btn${on ? " activo" : ""}" data-fav="${Number(id)}"
        aria-pressed="${on}" aria-label="${on ? "Quitar de favoritos" : "Guardar en favoritos"}">
        <i class="${on ? "fas" : "far"} fa-heart"></i></button>`;
}

/* Deja un botón con el aspecto de "favorito" o "no favorito" */
function pintarFavorito(btn, on) {
    btn.classList.toggle("activo", on);
    btn.setAttribute("aria-pressed", String(on));
    const corazon = btn.querySelector("i");
    if (corazon) corazon.className = `${on ? "fas" : "far"} fa-heart`;
    const txt = btn.querySelector(".fav-txt");
    if (txt) {
        txt.textContent = on ? "Guardada" : "Guardar";
    } else {
        btn.setAttribute("aria-label", on ? "Quitar de favoritos" : "Guardar en favoritos");
    }
}

document.addEventListener("click", (e) => {
    const btn = e.target.closest(".fav-btn[data-fav]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const id = btn.dataset.fav;
    const on = alternarFavorito(id);
    // Si el mismo corazón aparece más de una vez, se actualizan todos
    document.querySelectorAll(`.fav-btn[data-fav="${id}"]`).forEach((b) => pintarFavorito(b, on));
    document.dispatchEvent(new CustomEvent("favoritos:cambio", { detail: { id: Number(id), on } }));
});
