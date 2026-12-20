/* ==========================================================
   PANEL DE ADMINISTRACIÓN
   - Login con Supabase Auth
   - Listado, alta, edición y baja de propiedades
   - Subida de fotos y videos a Storage (bucket "fotos")
   - Encuadre de cada foto (js/encuadre.js; se guarda en media.encuadre)
   - Marca de agua con el logo (centro, translúcida), estampada en cada foto nueva al subirla
   Requiere supabase-config.js y haber corrido supabase/02-admin.sql
   ========================================================== */

const BUCKET = "fotos";
const CAMPOS_NUMERICOS = ["precio", "expensas", "lat", "lng", "dormitorios", "banos",
    "ambientes", "cochera", "sup_total", "sup_cubierta"];
const CAMPOS_TEXTO = ["operacion", "tipo", "titulo", "moneda", "direccion", "zona",
    "antiguedad", "descripcion"];

let editandoId = null;   // null = propiedad nueva
let items = [];          // fotos/videos del formulario, en orden
let quitados = [];       // archivos ya subidos que el usuario sacó

/* ---------- Mensajes y vistas ---------- */
function mensaje(id, texto, tipo = "") {
    const el = $(id);
    el.textContent = texto;
    el.className = "admin-msg " + tipo;
}

function mostrar(vista) {
    ["login", "vista-lista", "vista-form"].forEach((v) => ($(v).hidden = v !== vista));
    $("usuario").hidden = vista === "login";
}

/* ---------- Sesión ---------- */
async function revisarSesion() {
    const { data } = await db.auth.getSession();
    if (data.session) {
        $("usuario-email").textContent = data.session.user.email;
        mostrar("vista-lista");
        cargarLista();
    } else {
        mostrar("login");
    }
}

$("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    mensaje("login-msg", "Ingresando...");
    const { error } = await db.auth.signInWithPassword({
        email: $("login-email").value.trim(),
        password: $("login-pass").value
    });
    if (error) return mensaje("login-msg", "Email o contraseña incorrectos.", "error");
    mensaje("login-msg", "");
    $("login-pass").value = "";
    revisarSesion();
});

$("salir").addEventListener("click", async () => {
    await db.auth.signOut();
    revisarSesion();
});

/* ---------- Lista ---------- */
async function cargarLista() {
    mensaje("lista-msg", "Cargando...");
    const { data, error } = await db
        .from("propiedades")
        .select("id, titulo, operacion, precio, moneda, periodo, publicada, destacada")
        .order("created_at", { ascending: false });

    if (error) return mensaje("lista-msg", "No se pudo cargar la lista: " + error.message, "error");
    mensaje("lista-msg", data.length ? "" : "Todavía no hay propiedades. Creá la primera con el botón de arriba.");

    $("tabla").innerHTML = data.map((p) => `
        <tr>
            <td>${esc(p.titulo)}</td>
            <td>${esc(p.operacion)}</td>
            <td>${esc(formatPrice(p))}</td>
            <td><input type="checkbox" data-campo="publicada" data-id="${p.id}" ${p.publicada ? "checked" : ""} aria-label="Publicada"></td>
            <td><input type="checkbox" data-campo="destacada" data-id="${p.id}" ${p.destacada ? "checked" : ""} aria-label="Destacada en portada"></td>
            <td class="row-actions">
                <button class="btn btn-outline btn-small" data-editar="${p.id}">Editar</button>
                <button class="btn btn-danger btn-small" data-borrar="${p.id}">Borrar</button>
            </td>
        </tr>`).join("");
}

$("tabla").addEventListener("click", (e) => {
    const editar = e.target.closest("[data-editar]");
    const borrar = e.target.closest("[data-borrar]");
    if (editar) abrirFormulario(Number(editar.dataset.editar));
    if (borrar) borrarPropiedad(Number(borrar.dataset.borrar));
});

$("tabla").addEventListener("change", async (e) => {
    const campo = e.target.dataset.campo;
    if (!campo) return;
    mensaje("lista-msg", "");
    const { error } = await db.from("propiedades")
        .update({ [campo]: e.target.checked })
        .eq("id", e.target.dataset.id);
    if (error) {
        e.target.checked = !e.target.checked;   // vuelve al estado anterior
        mensaje("lista-msg", error.message, "error");
    }
});

async function borrarPropiedad(id) {
    if (!confirm("¿Borrar esta propiedad y todas sus fotos? No se puede deshacer.")) return;

    const { data: media } = await db.from("media").select("url, tipo").eq("propiedad_id", id);
    const { error } = await db.from("propiedades").delete().eq("id", id);
    if (error) return mensaje("lista-msg", "No se pudo borrar: " + error.message, "error");

    await borrarArchivos((media || []).filter((m) => m.tipo !== "youtube").map((m) => m.url));
    cargarLista();
}

/* ---------- Archivos en Storage ---------- */
function rutaDeUrl(url) {
    const marca = `/object/public/${BUCKET}/`;
    const i = url.indexOf(marca);
    return i === -1 ? null : decodeURIComponent(url.slice(i + marca.length));
}

async function borrarArchivos(urls) {
    const rutas = urls.map(rutaDeUrl).filter(Boolean);
    if (rutas.length) await db.storage.from(BUCKET).remove(rutas);
}

/* Logo para la marca de agua (versión clara, se lee bien sobre fotos). Se carga una sola vez. */
let logoMarca = null;
function cargarLogoMarca() {
    if (!logoMarca) {
        logoMarca = new Promise((resolve) => {
            const logo = new Image();
            logo.onload = () => resolve(logo);
            logo.onerror = () => resolve(null);   // sin logo, la foto se sube sin marca
            logo.src = "img/logo-dark.png";
        });
    }
    return logoMarca;
}

/* Pega el logo en el centro de la foto, translúcido (30%) y de casi la mitad del ancho
   (45%). Lleva una sombra muy suave para que no se pierda sobre cielos o paredes blancas.
   Para ajustarlo se cambian estos tres valores. */
const MARCA_OPACIDAD = 0.3;
const MARCA_ANCHO = 0.45;      // fracción del ancho de la foto
const MARCA_SOMBRA = 0.7;      // opacidad de la sombra (se multiplica por la de la marca)

function estamparMarca(ctx, logo, ancho, alto) {
    const w = Math.round(ancho * MARCA_ANCHO);
    const h = Math.round(w * (logo.height / logo.width));
    ctx.save();
    ctx.globalAlpha = MARCA_OPACIDAD;
    ctx.shadowColor = `rgba(0, 0, 0, ${MARCA_SOMBRA})`;
    ctx.shadowBlur = Math.max(4, Math.round(w * 0.03));
    ctx.drawImage(logo, Math.round((ancho - w) / 2), Math.round((alto - h) / 2), w, h);
    ctx.restore();
}

/* Achica las fotos del celular (suelen pesar 5-10 MB) a un máximo de 1600 px,
   les pone la marca de agua (si está tildada) y las convierte a WebP, que pesa
   bastante menos que JPG con la misma calidad. Si el navegador no sabe guardar
   WebP, usa JPG. Sin marca de agua, si el resultado pesa más que la foto
   original se sube la original. */
async function achicarImagen(file, max = 1600) {
    if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
    const conMarca = $("marca-agua").checked;
    const logo = conMarca ? await cargarLogoMarca() : null;

    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const escala = Math.min(1, max / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * escala);
            canvas.height = Math.round(img.height * escala);
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(img.src);
            if (logo) estamparMarca(ctx, logo, canvas.width, canvas.height);

            canvas.toBlob((webp) => {
                if (webp && webp.type === "image/webp") {
                    // con marca siempre se sube la foto procesada (la original no la tiene)
                    return resolve(logo || webp.size < file.size || escala < 1 ? webp : file);
                }
                // Navegador sin soporte de WebP (devuelve PNG): se prueba con JPG
                canvas.toBlob((jpg) => resolve(jpg || file), "image/jpeg", 0.85);
            }, "image/webp", 0.82);
        };
        img.onerror = () => resolve(file);
        img.src = URL.createObjectURL(file);
    });
}

/* Extensión que corresponde al archivo que se va a subir */
function extensionDe(blob, nombreOriginal) {
    if (blob.type === "image/webp") return ".webp";
    if (blob.type === "image/jpeg") return ".jpg";
    const m = nombreOriginal.match(/\.\w+$/);
    return m ? m[0] : "";
}

async function subirArchivo(item) {
    const archivo = await achicarImagen(item.file);
    const limpio = item.file.name.normalize("NFD").replace(/[^\w.\-]+/g, "_");
    const nombre = (item.tipo === "imagen" ? limpio.replace(/\.\w+$/, "") + extensionDe(archivo, limpio) : limpio);
    const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${nombre}`;

    const { error } = await db.storage.from(BUCKET).upload(ruta, archivo, {
        contentType: archivo.type || item.file.type
    });
    if (error) throw error;
    return db.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
}

/* ---------- Fotos y videos del formulario ---------- */
function dibujarMedia() {
    $("media-list").innerHTML = items.map((m, i) => {
        let preview;
        if (m.tipo === "imagen") preview = `<span class="enc-mini">${imagenEncuadrada(m.preview || m.url, m.encuadre, "")}</span>`;
        else if (m.tipo === "youtube") preview = `<img src="https://img.youtube.com/vi/${esc(m.url)}/hqdefault.jpg" alt="">`;
        else preview = `<span class="media-video"><i class="fas fa-film"></i></span>`;
        const etiqueta = m.tipo === "youtube" ? "YouTube" : m.tipo === "video" ? "Video" : "Foto";
        const conEncuadre = m.tipo === "imagen" && encuadreValido(m.encuadre);
        const botonEncuadre = m.tipo === "imagen"
            ? `<button type="button" class="btn-encuadre${conEncuadre ? " con-encuadre" : ""}" data-encuadre="${i}" aria-label="Encuadre" title="Elegir qué zona de la foto se ve"><i class="fas fa-crop-simple"></i></button>`
            : "";
        return `
            <li>
                ${preview}
                <span class="media-label">${i === 0 ? "Portada · " : ""}${etiqueta}${m.file ? " (nuevo)" : ""}${conEncuadre ? " · con encuadre" : ""}</span>
                <span class="media-btns">
                    ${botonEncuadre}
                    <button type="button" data-subir="${i}" aria-label="Subir"${i === 0 ? " disabled" : ""}><i class="fas fa-arrow-up"></i></button>
                    <button type="button" data-bajar="${i}" aria-label="Bajar"${i === items.length - 1 ? " disabled" : ""}><i class="fas fa-arrow-down"></i></button>
                    <button type="button" data-quitar="${i}" aria-label="Quitar"><i class="fas fa-times"></i></button>
                </span>
            </li>`;
    }).join("");
}

/* Abre el editor de encuadre para una foto de la lista */
async function editarEncuadreDe(i) {
    const m = items[i];
    if (!m || m.tipo !== "imagen") return;
    const resultado = await editarEncuadre(m.preview || m.url, m.encuadre);
    if (resultado === undefined) return;        // canceló
    m.encuadre = resultado;                     // null = quitar el encuadre
    dibujarMedia();
}

$("media-list").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.encuadre !== undefined) return editarEncuadreDe(+d.encuadre);
    if (d.subir) { const i = +d.subir; [items[i - 1], items[i]] = [items[i], items[i - 1]]; }
    if (d.bajar) { const i = +d.bajar; [items[i + 1], items[i]] = [items[i], items[i + 1]]; }
    if (d.quitar) {
        const [sacado] = items.splice(+d.quitar, 1);
        if (!sacado.file) quitados.push(sacado);   // ya estaba subido: se borra al guardar
    }
    dibujarMedia();
});

$("archivos").addEventListener("change", (e) => {
    for (const file of e.target.files) {
        if (file.size > 50 * 1024 * 1024) {
            mensaje("form-msg", `"${file.name}" pesa más de 50 MB y no se agregó.`, "error");
            continue;
        }
        items.push({
            tipo: file.type.startsWith("video") ? "video" : "imagen",
            file,
            preview: file.type.startsWith("image") ? URL.createObjectURL(file) : null
        });
    }
    e.target.value = "";
    dibujarMedia();
});

function extraerYoutubeId(texto) {
    const m = texto.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || texto.match(/^([\w-]{11})$/);
    return m ? m[1] : null;
}

$("youtube-btn").addEventListener("click", () => {
    const id = extraerYoutubeId($("youtube-url").value.trim());
    if (!id) return mensaje("form-msg", "No reconocí ese link de YouTube.", "error");
    items.push({ tipo: "youtube", url: id });   // en YouTube guardamos solo el ID
    $("youtube-url").value = "";
    mensaje("form-msg", "");
    dibujarMedia();
});

/* ---------- Formulario ---------- */
async function abrirFormulario(id = null) {
    editandoId = id;
    items = [];
    quitados = [];
    $("form").reset();
    mensaje("form-msg", "");
    $("form-titulo").textContent = id ? "Editar propiedad" : "Nueva propiedad";
    mostrar("vista-form");

    if (id) {
        const { data: p, error } = await db.from("propiedades").select("*, media(*)").eq("id", id).single();
        if (error) { mensaje("form-msg", "No se pudo cargar: " + error.message, "error"); return; }

        const f = $("form").elements;
        [...CAMPOS_TEXTO, ...CAMPOS_NUMERICOS].forEach((c) => { if (f[c]) f[c].value = p[c] ?? ""; });
        f.caracteristicas.value = (p.caracteristicas || []).join(", ");
        f.publicada.checked = p.publicada;
        f.destacada.checked = p.destacada;
        items = (p.media || []).sort((a, b) => a.orden - b.orden)
            .map((m) => ({ id: m.id, tipo: m.tipo, url: m.url, encuadre: m.encuadre || null }));
    }
    dibujarMedia();
}

$("nueva").addEventListener("click", () => abrirFormulario());
$("volver").addEventListener("click", () => { mostrar("vista-lista"); cargarLista(); });
$("cancelar").addEventListener("click", () => { mostrar("vista-lista"); cargarLista(); });

$("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("guardar");
    btn.disabled = true;
    mensaje("form-msg", "Guardando... (si subiste videos puede tardar)");

    try {
        const f = $("form").elements;

        // 1. Armar el objeto con los datos
        const datos = {};
        CAMPOS_TEXTO.forEach((c) => (datos[c] = f[c].value.trim() || null));
        CAMPOS_NUMERICOS.forEach((c) => (datos[c] = f[c].value === "" ? null : Number(f[c].value)));
        datos.caracteristicas = f.caracteristicas.value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
        datos.publicada = f.publicada.checked;
        datos.destacada = f.destacada.checked;
        datos.periodo = datos.operacion === "Alquiler" ? "/ mes" : null;

        // 2. Subir los archivos nuevos
        for (const item of items) {
            if (item.file) {
                item.url = await subirArchivo(item);
                delete item.file;
            }
        }

        // 3. Crear o actualizar la propiedad
        let id = editandoId;
        if (id) {
            const { error } = await db.from("propiedades").update(datos).eq("id", id);
            if (error) throw error;
        } else {
            const { data, error } = await db.from("propiedades").insert(datos).select("id").single();
            if (error) throw error;
            id = data.id;
        }

        // 4. Guardar fotos/videos en el orden elegido
        const { error: errDel } = await db.from("media").delete().eq("propiedad_id", id);
        if (errDel) throw errDel;
        if (items.length) {
            // "encuadre" solo se manda si alguna foto lo usa (así guarda igual aunque falte la columna)
            const hayEncuadre = items.some((m) => m.encuadre);
            const filas = items.map((m, i) => ({
                propiedad_id: id, tipo: m.tipo, url: m.url, orden: i,
                ...(hayEncuadre ? { encuadre: m.tipo === "imagen" ? m.encuadre || null : null } : {})
            }));
            const { error } = await db.from("media").insert(filas);
            if (error) throw error;
        }

        // 5. Borrar de Storage lo que se quitó
        await borrarArchivos(quitados.filter((m) => m.tipo !== "youtube").map((m) => m.url));

        mostrar("vista-lista");
        cargarLista();
    } catch (err) {
        console.error(err);
        const sinColumna = /encuadre/i.test(err.message || "");
        mensaje("form-msg", "No se pudo guardar: " + (err.message || err) +
            (sinColumna ? " (falta correr el SQL 03-encuadre.sql en Supabase)" : ""), "error");
    } finally {
        btn.disabled = false;
    }
});

/* ---------- Inicio ---------- */
revisarSesion();
