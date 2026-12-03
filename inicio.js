/* ==========================================================
   INICIO: propiedades destacadas (las que se marcan en el panel)
   Usa tarjeta() de supabase-config.js
   ========================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    const msg = $("destacadas-msg");

    const { data, error } = await db
        .from("propiedades")
        .select("*, media(url, tipo, orden)")
        .eq("publicada", true)
        .eq("destacada", true)
        .order("created_at", { ascending: false })
        .limit(3);

    if (error) {
        console.error(error);
        msg.textContent = "No pudimos cargar las propiedades. Intentá de nuevo más tarde.";
        return;
    }
    if (data.length === 0) {
        msg.textContent = "Pronto vas a ver acá nuestras propiedades destacadas.";
        return;
    }

    msg.hidden = true;
    $("destacadas").innerHTML = data.map(tarjeta).join("");
});
