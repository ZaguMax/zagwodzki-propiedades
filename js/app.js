/* ==========================================================
   ZAGWODZKI PROPIEDADES - Scripts
   ========================================================== */

/* ---------- Menú móvil ---------- */
function initMobileMenu() {
    const btn = document.querySelector('.mobile-menu-btn');
    const menu = document.querySelector('.nav-menu');
    const icon = btn.querySelector('i');

    function toggleMenu() {
        menu.classList.toggle('active');
        icon.classList.toggle('fa-bars');
        icon.classList.toggle('fa-times');
    }

    btn.addEventListener('click', toggleMenu);

    // Al tocar un link, el menú se cierra solo
    menu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            if (menu.classList.contains('active')) toggleMenu();
        });
    });
}

/* ---------- Testimonios con flechas ---------- */
function initTestimonials() {
    const items = document.querySelectorAll('.testimonial');
    const prev = document.querySelector('.slider-btn--prev');
    const next = document.querySelector('.slider-btn--next');
    if (items.length === 0) return;

    // Con una sola opinión no hacen falta flechas ni rotación
    if (items.length < 2) {
        if (prev) prev.hidden = true;
        if (next) next.hidden = true;
        return;
    }

    let actual = 0;
    let timer;

    function mostrar(i) {
        actual = (i + items.length) % items.length;   // da la vuelta al llegar al final
        items.forEach((t, n) => {
            t.classList.toggle('activo', n === actual);
            t.setAttribute('aria-hidden', n === actual ? 'false' : 'true');
        });
    }

    // Rota sola cada 6 segundos; se frena al pasar el mouse o tocar una flecha
    function iniciar() {
        detener();
        timer = setInterval(() => mostrar(actual + 1), 6000);
    }
    function detener() {
        clearInterval(timer);
    }

    if (prev) prev.addEventListener('click', () => { mostrar(actual - 1); iniciar(); });
    if (next) next.addEventListener('click', () => { mostrar(actual + 1); iniciar(); });

    const zona = document.querySelector('.testimonial-slider');
    zona.addEventListener('mouseenter', detener);
    zona.addEventListener('mouseleave', iniciar);

    mostrar(0);
    iniciar();
}

/* ---------- Inicio ---------- */
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initTestimonials();
});
