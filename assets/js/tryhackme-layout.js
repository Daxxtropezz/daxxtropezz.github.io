/* Scale the official badge without reading or modifying its cross-origin DOM. */
(() => {
    const badge = document.querySelector('.thm-live-embed');
    if (!badge) return;

    const nativeWidth = 400;
    const fit = () => {
        const width = badge.clientWidth;
        if (width > 0) badge.style.setProperty('--thm-scale', String(width / nativeWidth));
    };

    fit();
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(fit);
        observer.observe(badge);
    } else {
        window.addEventListener('resize', fit);
        window.addEventListener('load', fit);
    }
})();
