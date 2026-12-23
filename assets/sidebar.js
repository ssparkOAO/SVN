// Keep the current page visible without moving the lesson content.
(() => {
  const sidebar = document.querySelector(".sidebar");
  const current = sidebar?.querySelector('a[aria-current="page"]');
  if (!current) return;

  function positionCurrentPage() {
    if (!window.matchMedia("(min-width: 761px)").matches) return;
    const sidebarBox = sidebar.getBoundingClientRect();
    const currentBox = current.getBoundingClientRect();
    sidebar.scrollTop += currentBox.top - sidebarBox.top
      - (sidebar.clientHeight - currentBox.height) / 2;
  }

  window.addEventListener("pageshow", () => {
    window.requestAnimationFrame(positionCurrentPage);
  });
})();
