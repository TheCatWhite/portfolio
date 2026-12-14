const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// Filtre des projets, avec glissement des cartes vers leur nouvelle place
const buttons = document.querySelectorAll('.filters button');
const cards = [...document.querySelectorAll('.card')];
buttons.forEach(button => button.addEventListener('click', () => {
  buttons.forEach(b => b.classList.toggle('active', b === button));
  const filter = button.dataset.filter;
  const before = new Map(cards.filter(c => !c.hidden).map(c => [c, c.getBoundingClientRect()]));
  cards.forEach(card => {
    card.hidden = filter !== 'all' && !card.dataset.type.split(' ').includes(filter);
    card.classList.add('visible');
  });
  if (calm) return;
  cards.filter(c => !c.hidden).forEach(card => {
    const old = before.get(card), now = card.getBoundingClientRect();
    card.animate(old
      ? [{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }]
      : [{ opacity: 0, transform: 'perspective(1000px) rotateY(-35deg) scale(.9)' }, { opacity: 1, transform: 'none' }],
      { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}));

// Inclinaison 3D des cartes sous la souris
if (!calm && matchMedia('(hover: hover)').matches) {
  cards.forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 9}deg`);
      card.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 9}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
}

if ('IntersectionObserver' in window) {
  // Apparition au défilement
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  // Compteurs
  const counter = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    counter.unobserve(target);
    if (calm) return;
    const end = Number(target.dataset.count), start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 1100);
      target.textContent = Math.round(end * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(el => counter.observe(el));

  // Rubrique en cours dans le menu
  const spy = new IntersectionObserver(entries => entries.forEach(entry => {
    const link = menu.querySelector(`a[href="#${entry.target.id}"]`);
    if (link) link.classList.toggle('current', entry.isIntersecting);
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id], footer[id]').forEach(el => spy.observe(el));
}

// Barre de progression et frise du parcours
const progress = document.getElementById('progress');
const timeline = document.querySelector('.timeline');
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max ? scrollY / max : 0})`;
  if (!calm) {
    const top = timeline.getBoundingClientRect().top;
    timeline.style.setProperty('--draw', Math.max(0, Math.min(1, (innerHeight * .9 - top) / (innerHeight * .5))));
  }
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

document.getElementById('year').textContent = new Date().getFullYear();
