// Photo gallery arrows and keyboard scrolling.
document.querySelectorAll('[data-gallery]').forEach(box => {
  const g = box.querySelector('.gal');
  const slide = d => g.scrollBy({ left: d * g.clientWidth * 0.8, behavior: 'smooth' });
  box.querySelector('[data-prev]')?.addEventListener('click', () => slide(-1));
  box.querySelector('[data-next]')?.addEventListener('click', () => slide(1));
  g.tabIndex = 0;
  g.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') slide(1);
    if (e.key === 'ArrowLeft') slide(-1);
  });
});

// Close the phone menu when tapping outside it.
const menu = document.querySelector('details.menu');
document.addEventListener('click', e => {
  if (menu?.open && !menu.contains(e.target)) menu.open = false;
});
