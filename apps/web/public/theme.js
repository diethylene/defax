/**
 * Applies the stored or system theme to the root element, before the body paints.
 */
(() => {
  const stored = localStorage.getItem('defax-mode');
  const dark =
    stored === 'light' || stored === 'dark'
      ? stored === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches;

  document.documentElement.classList.toggle('dark', dark);
})();
