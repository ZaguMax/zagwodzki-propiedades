/* ==========================================================
   EDITOR DE ENCUADRE (panel de administración)
   Abre una ventana donde se elige qué zona de la foto se muestra
   cuando se ve recortada (tarjetas, portada, miniaturas):
   - "Elegir zona": un recuadro que se mueve y se agranda/achica
   - "Foto entera con barras": la foto completa, con barras del color elegido
   La foto original no se modifica. Usa imagenEncuadrada() de supabase-config.js.

   editarEncuadre(url, encuadreActual) -> Promise:
     undefined  = canceló (no cambiar nada)
     null       = quitar el encuadre
     { ... }    = encuadre nuevo (ver formato en supabase-config.js)
   ========================================================== */

(function () {
    const RELACION = 1.6;            // proporción del recuadro (ancho / alto), parecida a la de las tarjetas
    const MIN_RELATIVO = 0.15;       // el recuadro no baja del 15% del máximo

    const modal = $("enc-modal");
    const stage = $("enc-stage");
    const img = $("enc-img");
    const caja = $("enc-box");
    const zoom = $("enc-zoom");
    const colores = $("enc-colores");
    const inputColor = $("enc-color");

    let estado = null;     // { modo, x, y, w, a, fondo }
    let cerrar = null;     // función que resuelve la promesa

    const redondear = (n) => Math.round(n * 10000) / 10000;
    const limitar = (n, min, max) => Math.min(max, Math.max(min, n));

    /* ---------- Medidas del recuadro ---------- */
    const wMax = () => Math.min(1, RELACION / estado.a);
    const wMin = () => wMax() * MIN_RELATIVO;
    const alto = (w) => (w * estado.a) / RELACION;     // alto (0 a 1) que le corresponde a un ancho

    function acomodar() {
        estado.w = limitar(estado.w, wMin(), wMax());
        estado.x = limitar(estado.x, 0, 1 - estado.w);
        estado.y = limitar(estado.y, 0, 1 - alto(estado.w));
    }

    /* ---------- Dibujo ---------- */
    function encuadreActual() {
        if (estado.modo === "entera") return { m: "entera", f: estado.fondo };
        return {
            m: "recorte",
            x: redondear(estado.x), y: redondear(estado.y),
            w: redondear(estado.w), h: redondear(alto(estado.w)),
            a: redondear(estado.a)
        };
    }

    function pintar() {
        document.querySelectorAll(".enc-modos button").forEach((b) =>
            b.classList.toggle("activo", b.dataset.modo === estado.modo));
        const entera = estado.modo === "entera";
        stage.classList.toggle("entera", entera);
        colores.hidden = !entera;
        $("enc-tamano").hidden = entera;

        if (!entera) {
            acomodar();
            caja.style.left = estado.x * 100 + "%";
            caja.style.top = estado.y * 100 + "%";
            caja.style.width = estado.w * 100 + "%";
            caja.style.height = alto(estado.w) * 100 + "%";
            zoom.value = Math.round((estado.w / wMax()) * 100);
        } else {
            colores.querySelectorAll("button").forEach((b) =>
                b.classList.toggle("activo", b.dataset.color === estado.fondo));
            inputColor.value = estado.fondo;
        }

        // Vistas previas: se dibujan con la misma función que usa el sitio
        const html = imagenEncuadrada(img.src, encuadreActual(), "");
        $("enc-prev-tarjeta").innerHTML = html;
        $("enc-prev-ficha").innerHTML = html;
    }

    /* ---------- Arrastrar y redimensionar ---------- */
    let gesto = null;

    function posicionRelativa(e) {
        const r = img.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    }

    caja.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const esquina = e.target.dataset.c;
        const p = posicionRelativa(e);
        if (esquina) {
            // La esquina opuesta queda fija
            const sx = esquina.includes("e") ? 1 : -1;
            const sy = esquina.includes("s") ? 1 : -1;
            const h = alto(estado.w);
            gesto = {
                tipo: "tamano", sx, sy,
                ax: sx > 0 ? estado.x : estado.x + estado.w,
                ay: sy > 0 ? estado.y : estado.y + h
            };
        } else {
            gesto = { tipo: "mover", dx: p.x - estado.x, dy: p.y - estado.y };
        }
        caja.setPointerCapture(e.pointerId);
    });

    caja.addEventListener("pointermove", (e) => {
        if (!gesto) return;
        const p = posicionRelativa(e);

        if (gesto.tipo === "mover") {
            estado.x = p.x - gesto.dx;
            estado.y = p.y - gesto.dy;
        } else {
            const { sx, sy, ax, ay } = gesto;
            const deAncho = (p.x - ax) * sx;
            const deAlto = ((p.y - ay) * sy * RELACION) / estado.a;
            let w = Math.max(deAncho, deAlto);
            // que no se salga de la foto
            const espacioX = sx > 0 ? 1 - ax : ax;
            const espacioY = ((sy > 0 ? 1 - ay : ay) * RELACION) / estado.a;
            w = limitar(w, wMin(), Math.min(wMax(), espacioX, espacioY));
            estado.w = w;
            estado.x = sx > 0 ? ax : ax - w;
            estado.y = sy > 0 ? ay : ay - alto(w);
        }
        pintar();
    });

    const soltar = () => { gesto = null; };
    caja.addEventListener("pointerup", soltar);
    caja.addEventListener("pointercancel", soltar);

    // Control de tamaño (cómodo en el celular): agranda o achica desde el centro
    zoom.addEventListener("input", () => {
        const cx = estado.x + estado.w / 2;
        const cy = estado.y + alto(estado.w) / 2;
        estado.w = (zoom.value / 100) * wMax();
        estado.x = cx - estado.w / 2;
        estado.y = cy - alto(estado.w) / 2;
        pintar();
    });

    /* ---------- Modo y color ---------- */
    document.querySelector(".enc-modos").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        estado.modo = b.dataset.modo;
        pintar();
    });

    colores.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-color]");
        if (!b) return;
        estado.fondo = b.dataset.color;
        pintar();
    });

    inputColor.addEventListener("input", () => {
        estado.fondo = inputColor.value;
        pintar();
    });

    /* ---------- Cerrar ---------- */
    function terminar(resultado) {
        modal.hidden = true;
        document.removeEventListener("keydown", alTeclear);
        document.body.classList.remove("sin-scroll");
        if (cerrar) cerrar(resultado);
        cerrar = null;
    }

    function alTeclear(e) {
        if (e.key === "Escape") terminar(undefined);
    }

    $("enc-aplicar").addEventListener("click", () => terminar(encuadreActual()));
    $("enc-quitar").addEventListener("click", () => terminar(null));
    $("enc-cancelar").addEventListener("click", () => terminar(undefined));
    modal.addEventListener("click", (e) => { if (e.target === modal) terminar(undefined); });

    /* ---------- Abrir ---------- */
    window.editarEncuadre = function (url, actual) {
        return new Promise((resolve) => {
            cerrar = resolve;
            img.onload = () => {
                estado = {
                    modo: "recorte",
                    a: img.naturalWidth / img.naturalHeight,
                    x: 0, y: 0, w: 1,
                    fondo: "#000000"
                };
                const enc = encuadreValido(actual);
                if (enc && enc.m === "entera") {
                    estado.modo = "entera";
                    estado.fondo = enc.f.toLowerCase();
                } else if (enc && enc.m === "recorte") {
                    Object.assign(estado, { x: enc.x, y: enc.y, w: enc.w });
                } else {
                    // Sin encuadre: se empieza con la zona más grande, centrada
                    estado.w = wMax();
                    estado.x = (1 - estado.w) / 2;
                    estado.y = (1 - alto(estado.w)) / 2;
                }
                modal.hidden = false;
                document.body.classList.add("sin-scroll");
                document.addEventListener("keydown", alTeclear);
                pintar();
                $("enc-aplicar").focus();
            };
            img.onerror = () => resolve(undefined);
            img.src = url;
        });
    };
})();
