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

/* ---------- Testimonios rotativos ---------- */
function initTestimonials() {
    const testimonials = document.querySelectorAll('.testimonial');
    if (testimonials.length === 0) return;

    let current = 0;

    function show(index) {
        testimonials.forEach((t) => (t.style.display = 'none'));
        testimonials[index].style.display = 'block';
    }

    show(current);

    // Cambia cada 5 segundos
    setInterval(() => {
        current = (current + 1) % testimonials.length;
        show(current);
    }, 5000);
}

/* ---------- Inicio ---------- */
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initTestimonials();
});
