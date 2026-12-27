/* ==========================================================
   LISTADO DE PROPIEDADES (lee de Supabase) + filtros
   Los filtros quedan guardados en la URL, así un link como
   /propiedades?operacion=Alquiler&zona=Merlo&orden=precio-asc
   se puede compartir y abre el listado ya filtrado.
   ========================================================== */

let todas = [];   // todas las propiedades publicadas

/* id del campo  ->  nombre en la URL */
const FILTROS = {
    "f-operacion": "operacion",
    "f-tipo": "tipo",
    "f-zona": "zona",
    "f-dormitorios": "dorm",
    "f-moneda": "moneda",
    "f-min": "min",
    "f-max": "max",
    "f-orden": "orden"
};

const monedaDe = (p) => p.moneda || "USD";

/* Rellena el selector de zonas con las que existen en las propiedades */
function cargarZonas() {
    const zonas = [...new Set(todas.map((p) => p.zona).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"));
    $("f-zona").innerHTML = `<option value="">Todas</option>` +
        zonas.map((z) => `<option value="${esc(z)}">${esc(z)}</option>`).join("");
}

/* Pasa lo que viene en la URL a los campos del formulario */
function leerUrl() {
    const params = new URLSearchParams(location.search);
    Object.entries(FILTROS).forEach(([id, clave]) => {
        if (params.has(clave)) $(id).value = params.get(clave);
    });
    $("f-fav").checked = params.get("fav") === "1";
}

/* Guarda en la URL los filtros que están en uso (sin recargar ni llenar el historial) */
function guardarUrl() {
    const params = new URLSearchParams();
    Object.entries(FILTROS).forEach(([id, clave]) => {
        if ($(id).value) params.set(clave, $(id).value);
    });
    if ($("f-fav").checked) params.set("fav", "1");
    const qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
}

/* En el celular los filtros van plegados: el botón muestra cuántos hay activos */
function contarFiltros() {
    const activos = Object.keys(FILTROS).filter((id) => id !== "f-orden" && $(id).value).length
        + ($("f-fav").checked ? 1 : 0);
    $("f-cantidad").textContent = activos;
    $("f-cantidad").hidden = activos === 0;
}

function abrirFiltros(abierto) {
    $("f-toggle").closest(".filters").classList.toggle("is-open", abierto);
    $("f-toggle").setAttribute("aria-expanded", String(abierto));
}

function ordenar(lista, orden) {
    if (orden !== "precio-asc" && orden !== "precio-desc") return lista;   // ya vienen por fecha
    const signo = orden === "precio-asc" ? 1 : -1;
    // Con monedas mezcladas no se pueden comparar números: primero USD, después ARS
    return [...lista].sort((a, b) => {
        if (monedaDe(a) !== monedaDe(b)) return monedaDe(a) === "USD" ? -1 : 1;
        return signo * ((Number(a.precio) || 0) - (Number(b.precio) || 0));
    });
}

function aplicarFiltros() {
    const operacion = $("f-operacion").value;
    const tipo = $("f-tipo").value;
    const zona = $("f-zona").value;
    const dorm = Number($("f-dormitorios").value);
    const min = $("f-min").value === "" ? null : Number($("f-min").value);
    const max = $("f-max").value === "" ? null : Number($("f-max").value);
    const soloFav = $("f-fav").checked;
    const favs = soloFav ? leerFavoritos() : [];

    // Un precio solo tiene sentido en una moneda: si no eligieron, se usa USD
    if ((min !== null || max !== null) && !$("f-moneda").value) $("f-moneda").value = "USD";
    const moneda = $("f-moneda").value;

    let lista = todas.filter((p) =>
        (!operacion || p.operacion === operacion) &&
        (!tipo || p.tipo === tipo) &&
        (!zona || p.zona === zona) &&
        (!dorm || (p.dormitorios || 0) >= dorm) &&
        (!moneda || monedaDe(p) === moneda) &&
        (min === null || Number(p.precio) >= min) &&
        (max === null || Number(p.precio) <= max) &&
        (!soloFav || favs.includes(p.id)));

    lista = ordenar(lista, $("f-orden").value);

    $("lista").innerHTML = lista.map(tarjeta).join("");
    $("resultados").textContent = lista.length === 1
        ? "1 propiedad encontrada" : `${lista.length} propiedades encontradas`;
    $("vacio").hidden = lista.length > 0;
    $("vacio").textContent = soloFav && todas.length > 0
        ? "Todavía no guardaste favoritos con esos filtros. Tocá el corazón de una propiedad para guardarla."
        : "No hay propiedades con esos filtros.";
    $("f-ver").textContent = lista.length === 1
        ? "Ver 1 propiedad" : `Ver ${lista.length} propiedades`;
    contarFiltros();
    guardarUrl();
}

document.addEventListener("DOMContentLoaded", async () => {
    // Se conecta antes de cargar los datos, para que el botón responda enseguida
    $("f-toggle").addEventListener("click", () =>
        abrirFiltros($("f-toggle").getAttribute("aria-expanded") !== "true"));
    $("f-ver").addEventListener("click", () => {
        abrirFiltros(false);
        $("f-toggle").focus({ preventScroll: true });
        $("resultados").scrollIntoView({ block: "center" });
    });

    $("lista").innerHTML = esqueletos(6);   // mientras carga

    const { data, error } = await db
        .from("propiedades")
        .select("*, media(*)")
        .eq("publicada", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        $("lista").innerHTML = "";
        $("resultados").textContent = "No pudimos cargar las propiedades. Intentá de nuevo más tarde.";
        return;
    }
    todas = data;
    cargarZonas();
    leerUrl();   // después de cargar las zonas, para poder elegir una desde la URL

    // Los selects y el checkbox filtran al instante; los precios, al dejar de escribir
    Object.keys(FILTROS).filter((id) => id !== "f-min" && id !== "f-max").concat("f-fav")
        .forEach((id) => $(id).addEventListener("change", aplicarFiltros));
    let espera;
    ["f-min", "f-max"].forEach((id) => $(id).addEventListener("input", () => {
        clearTimeout(espera);
        espera = setTimeout(aplicarFiltros, 300);
    }));

    $("f-limpiar").addEventListener("click", () => {
        Object.keys(FILTROS).forEach((id) => ($(id).value = ""));
        $("f-fav").checked = false;
        aplicarFiltros();
    });

    // Si estás viendo solo favoritos y sacás uno, se actualiza la lista
    document.addEventListener("favoritos:cambio", () => {
        if ($("f-fav").checked) aplicarFiltros();
    });

    aplicarFiltros();
});
