// Light or dark version: the visitor's own choice if they made one, otherwise their device setting.
// index.html loads this before the styles, so the page never flashes in the wrong colors.
{
    const root = document.documentElement;
    const device = window.matchMedia('(prefers-color-scheme: dark)');
    let choice = null;
    try { choice = localStorage.getItem('theme'); } catch { /* storage is blocked: follow the device */ }

    function apply() {
        const dark = choice ? choice === 'dark' : device.matches;
        root.dataset.theme = dark ? 'dark' : 'light';
        document.querySelector('.theme-toggle')?.setAttribute('aria-pressed', dark);
    }

    function toggle() {
        choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', choice); } catch { /* still works until the page is closed */ }

        const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !lessMotion) document.startViewTransition(apply); // soft fade
        else apply();
    }

    apply();
    device.addEventListener('change', apply);
    document.addEventListener('DOMContentLoaded', () => {
        apply(); // the button exists now
        document.querySelector('.theme-toggle')?.addEventListener('click', toggle);
    });
}
