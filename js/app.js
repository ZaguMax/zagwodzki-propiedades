/* ==========================================================
   ZAGWODZKI PROPIEDADES - Scripts
   ========================================================== */

/* ---------- Menú móvil ---------- */
function initMobileMenu() {
    const btn = document.querySelector('.mobile-menu-btn');
    const menu = document.querySelector('.nav-menu');
    if (!btn || !menu) return;
    const icon = btn.querySelector('i');

    function toggleMenu() {
        const abierto = menu.classList.toggle('active');
        icon.classList.toggle('fa-bars');
        icon.classList.toggle('fa-times');
        btn.setAttribute('aria-expanded', abierto);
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

/* ---------- Aparición al hacer scroll ---------- */
/* Los bloques con clase "reveal" aparecen cuando entran en pantalla.
   (Sin JavaScript o con "reducir movimiento", se ven siempre: ver el CSS.) */
function initReveal() {
    const bloques = document.querySelectorAll('.reveal');
    if (bloques.length === 0) return;

    if (!('IntersectionObserver' in window)) {
        bloques.forEach((b) => b.classList.add('is-visible'));
        return;
    }

    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('is-visible');
            observador.unobserve(e.target);
            // Terminada la aparición, se saca la demora para que el hover responda al instante
            setTimeout(() => { e.target.style.transitionDelay = ''; e.target.classList.add('is-done'); }, 1000);
        });
    }, { threshold: 0.15 });

    bloques.forEach((b, i) => {
        b.style.transitionDelay = `${(i % 4) * 80}ms`;   // pequeña escalera entre bloques
        observador.observe(b);
    });
}

/* ---------- Inicio ---------- */
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initTestimonials();
    initReveal();
});
