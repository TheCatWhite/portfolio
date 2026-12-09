// Menu mobile
const menu = document.getElementById('menu');
const menuBtn = document.getElementById('menu-btn');
menuBtn.addEventListener('click', () => {
  menuBtn.setAttribute('aria-expanded', menu.classList.toggle('open'));
});
menu.addEventListener('click', () => {
  menu.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', false);
});

// Filtre des projets
const buttons = document.querySelectorAll('.filters button');
buttons.forEach(button => button.addEventListener('click', () => {
  buttons.forEach(b => b.classList.toggle('active', b === button));
  const filter = button.dataset.filter;
  document.querySelectorAll('.card').forEach(card => {
    card.hidden = filter !== 'all' && !card.dataset.type.split(' ').includes(filter);
    card.classList.add('visible');
  });
}));

// Apparition au défilement
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

document.getElementById('year').textContent = new Date().getFullYear();
