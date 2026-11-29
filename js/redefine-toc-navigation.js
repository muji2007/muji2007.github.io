/* APlayer's bundled anchor scroller does not decode Chinese heading IDs. */
(() => {
  'use strict';

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0) return;
    const link = event.target.closest?.('.post-toc a.nav-link[href^="#"]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      // The bundled scroller also prevents modifier-click defaults. Skip its
      // target listener while keeping the browser's native link action.
      event.stopPropagation();
      return;
    }

    let id;
    try { id = decodeURIComponent(link.hash.slice(1)); } catch { return; }
    const heading = document.getElementById(id);
    if (!heading) return;

    event.preventDefault();
    const header = document.querySelector('.navbar-container');
    const offset = Math.max(0, header?.getBoundingClientRect().bottom || 0) + 16;
    const top = Math.max(0, window.scrollY + heading.getBoundingClientRect().top - offset);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    // Preventing default also makes APlayer's anchor listener skip this click.
    // Repeated clicks align the heading even if the hash hasn't changed.
    window.scrollTo({ top, behavior: 'instant' });
  }, { capture: true });
})();
