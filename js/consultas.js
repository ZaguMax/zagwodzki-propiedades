/* ==========================================================
   FORMULARIOS DE CONSULTA -> WHATSAPP
   Al enviar un formulario "contact-form" (contacto, inicio y ficha
   de propiedad) se arma un mensaje con lo que escribió la persona
   y se abre WhatsApp con el texto ya cargado.
   La persona toca "enviar" en WhatsApp: el mensaje sale de su teléfono.
   ========================================================== */

// Número del cliente: con código de país (54) y el 9 de los celulares, sin "+" ni espacios
const WHATSAPP_NUMERO = "5491163599314";

function valorDe(form, selector) {
    const el = form.querySelector(selector);
    return el ? el.value.trim() : "";
}

/* Arma el texto según los campos que tenga cada formulario.
   Arranca con lo que escribió la persona y después van sus datos. */
function armarMensaje(form) {
    const nombre = valorDe(form, 'input[type="text"]');
    const email = valorDe(form, 'input[type="email"]');
    const tel = valorDe(form, 'input[type="tel"]');
    const motivo = valorDe(form, "select");        // solo está en la página de contacto
    const mensaje = valorDe(form, "textarea");
    const prop = window.propiedadActual;           // la completa propiedad.js en la ficha

    const partes = [];
    if (mensaje) partes.push(mensaje);

    const datos = [];
    if (nombre) datos.push(`Nombre: ${nombre}`);
    if (prop) datos.push(`Propiedad: ${prop.titulo} (${prop.precio})`, prop.url);
    else if (motivo) datos.push(`Motivo: ${motivo}`);
    if (tel) datos.push(`Teléfono: ${tel}`);
    if (email) datos.push(`Email: ${email}`);
    if (datos.length) partes.push(datos.join("\n"));

    return partes.join("\n\n");
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("form.contact-form").forEach((form) => {
        form.addEventListener("submit", (e) => {
            e.preventDefault();

            const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(armarMensaje(form))}`;
            const ventana = window.open(url, "_blank");
            if (ventana) ventana.opener = null;
            else window.location.href = url;   // si el navegador bloquea la ventana nueva

            form.reset();
        });
    });
});
