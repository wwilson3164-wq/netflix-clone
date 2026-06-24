/* hero.js — hero banner con rotación automática */
let heroItems  = [];
let heroIndex  = 0;
let heroTimer  = null;
let currentHero = null;

function setupHero(items) {
  heroItems = items.filter(m => m.backdrop_path).slice(0, 8);
  if (!heroItems.length) return;

  const dotsEl = document.getElementById('hero-dots');
  dotsEl.innerHTML = heroItems.map((_, i) =>
    `<div class="hero-dot${i === 0 ? ' active' : ''}" onclick="setHero(${i})"></div>`
  ).join('');

  setHero(0);
  clearInterval(heroTimer);
  heroTimer = setInterval(() => setHero((heroIndex + 1) % heroItems.length), 8000);
}

function setHero(i) {
  heroIndex   = i;
  currentHero = heroItems[i];
  const m = currentHero;

  const bg = document.getElementById('hero-bg');
  bg.style.opacity = '0';
  setTimeout(() => {
    bg.style.backgroundImage = `url(${IMG_BASE}original${m.backdrop_path})`;
    bg.style.opacity = '1';
  }, 200);

  document.getElementById('hero-logo-title').textContent = m.title || m.name || '';
  document.getElementById('hero-score').textContent      = `${Math.round((m.vote_average || 0) * 10)}% coincidencia`;
  document.getElementById('hero-year').textContent       = (m.release_date || m.first_air_date || '').split('-')[0];
  document.getElementById('hero-desc').textContent       = m.overview || '';
  document.getElementById('hero-type-badge').textContent = m.media_type === 'tv' || m.first_air_date ? '📺 SERIE' : '🎬 PELÍCULA';

  document.querySelectorAll('.hero-dot').forEach((d, idx) =>
    d.classList.toggle('active', idx === i)
  );
}
