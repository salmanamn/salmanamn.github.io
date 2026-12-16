// Scroll progress, card reveals, active menu item and the motion on/off button.
const root = document.querySelector('#gs-motion-redesign');
const toggle = root.querySelector('.gs-motion-motion-toggle');
const read = () => { try { return localStorage.getItem('motion'); } catch { return null; } };
const setMotion = (on) => {
  document.body.classList.toggle('gs-motion-no-motion', !on);
  toggle.setAttribute('aria-pressed', String(on));
};
setMotion(read() ? read() === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches);
toggle.addEventListener('click', () => {
  const on = toggle.getAttribute('aria-pressed') !== 'true';
  setMotion(on);
  try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch {}
});

const bar = root.querySelector('.gs-motion-progress i');
const updateBar = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  bar.style.width = `${Math.min(100, (scrollY / max) * 100)}%`;
};
addEventListener('scroll', updateBar, { passive: true });
updateBar();

const reveal = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) entry.target.classList.add('is-visible');
}), { threshold: 0.1 });
root.querySelectorAll('[data-reveal]').forEach((node) => reveal.observe(node));

const items = [...root.querySelectorAll('[data-nav]')];
const active = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) items.forEach((item) => item.setAttribute('aria-current', String(item.dataset.nav === entry.target.id)));
}), { rootMargin: '-30% 0px -55% 0px' });
items.forEach((item) => active.observe(document.getElementById(item.dataset.nav)));
