const viewer = document.querySelector('.image-viewer');
const title = viewer.querySelector('#viewer-title');
const viewport = viewer.querySelector('.viewer-scroll');
const original = viewer.querySelector('.viewer-original');

// Keep the links usable in older browsers and when opening a new tab.
if (typeof viewer.showModal === 'function') {
  for (const link of document.querySelectorAll('.zoom-image')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();

      const image = link.querySelector('img').cloneNode();
      image.loading = 'eager';
      title.textContent = image.alt;
      original.href = link.href;
      viewport.replaceChildren(image);
      viewer.showModal();
      viewport.scrollTo(0, 0);
    });
  }

  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const { left, right, top, bottom } = viewer.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right ||
        event.clientY < top || event.clientY > bottom) {
      viewer.close();
    }
  });

  viewer.addEventListener('close', () => viewport.replaceChildren());
}
