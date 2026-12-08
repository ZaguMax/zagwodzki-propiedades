/* ==========================================================
   CONCEPTO DE DISEÑO - menú móvil y aparición al hacer scroll
   ========================================================== */

/* Menú móvil */
const toggle = document.getElementById('nav-toggle');
const nav = document.getElementById('main-nav');

toggle.addEventListener('click', () => {
    const abierto = nav.classList.toggle('is-open');
    toggle.classList.toggle('is-open', abierto);
    toggle.setAttribute('aria-expanded', abierto);
});

/* Los bloques con clase "reveal" aparecen cuando entran en pantalla */
const bloques = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add('is-visible');
                observador.unobserve(e.target);
            }
        });
    }, { threshold: 0.15 });

    bloques.forEach((b, i) => {
        b.style.transitionDelay = `${(i % 4) * 80}ms`;   // pequeña escalera entre tarjetas
        observador.observe(b);
    });
} else {
    bloques.forEach((b) => b.classList.add('is-visible'));
}
