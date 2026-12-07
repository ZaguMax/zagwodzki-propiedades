/* ==========================================================
   LISTADO DE PROPIEDADES (lee de Supabase) + filtros
   ========================================================== */

let todas = [];   // todas las propiedades publicadas

function aplicarFiltros() {
    const operacion = $("f-operacion").value;
    const tipo = $("f-tipo").value;
    const dorm = Number($("f-dormitorios").value);

    const lista = todas.filter((p) =>
        (!operacion || p.operacion === operacion) &&
        (!tipo || p.tipo === tipo) &&
        (!dorm || (p.dormitorios || 0) >= dorm));

    $("lista").innerHTML = lista.map(tarjeta).join("");
    $("resultados").textContent = lista.length === 1
        ? "1 propiedad encontrada" : `${lista.length} propiedades encontradas`;
    $("vacio").hidden = lista.length > 0;
}

document.addEventListener("DOMContentLoaded", async () => {
    $("lista").innerHTML = esqueletos(6);   // mientras carga

    const { data, error } = await db
        .from("propiedades")
        .select("*, media(url, tipo, orden)")
        .eq("publicada", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        $("lista").innerHTML = "";
        $("resultados").textContent = "No pudimos cargar las propiedades. Intentá de nuevo más tarde.";
        return;
    }
    todas = data;

    // Permite entrar con un filtro desde otro link: propiedades.html?operacion=Alquiler
    const params = new URLSearchParams(location.search);
    if (params.get("operacion")) $("f-operacion").value = params.get("operacion");
    if (params.get("tipo")) $("f-tipo").value = params.get("tipo");

    ["f-operacion", "f-tipo", "f-dormitorios"].forEach((id) =>
        $(id).addEventListener("change", aplicarFiltros));
    $("f-limpiar").addEventListener("click", () => {
        ["f-operacion", "f-tipo", "f-dormitorios"].forEach((id) => ($(id).value = ""));
        aplicarFiltros();
    });

    aplicarFiltros();
});
