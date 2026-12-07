/* ==========================================================
   MODO OSCURO
   Se usa en todas las páginas, incluido el panel de administración.
   Cambia el atributo data-theme de <html>; el CSS redefine las variables.
   ========================================================== */

(function () {
    function iniciar() {
        const btn = document.getElementById('theme-toggle');
        if (!btn) return;

        const root = document.documentElement;
        const icon = btn.querySelector('i');

        function aplicar(tema) {
            const oscuro = tema === 'dark';
            if (oscuro) root.setAttribute('data-theme', 'dark');
            else root.removeAttribute('data-theme');
            icon.className = oscuro ? 'fas fa-sun' : 'fas fa-moon';
            btn.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
            btn.title = oscuro ? 'Modo claro' : 'Modo oscuro';
        }

        aplicar(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

        btn.addEventListener('click', () => {
            const nuevo = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            aplicar(nuevo);
            try { localStorage.setItem('tema', nuevo); } catch (e) {}   // recuerda la elección
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
