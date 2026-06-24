/* cards.js — tarjetas con nombre visible + navegación por filas */

let allCards       = [];
let focusedCardIndex = -1;

function buildRow(title, items, isTV = false) {
  if (!items || !items.length) return null;
  const type = isTV ? 'tv' : 'movie';
  const div  = document.createElement('div');
  div.className = 'row';

  // Determinar tipo por datos si no viene explícito
  div.innerHTML = `
    <div class="row-title">
      <span>${title}</span>
      <span class="row-explore">Explorar todo ›</span>
    </div>
    <div class="cards-wrapper">
      <button class="slide-btn left"  onclick="slide(this,-1)">&#8249;</button>
      <div class="cards-track">${items.slice(0, 20).map(m => buildCard(m, isTV)).join('')}</div>
      <button class="slide-btn right" onclick="slide(this,1)">&#8250;</button>
    </div>`;

  div.querySelectorAll('.card').forEach((card, i) => {
    const m = items[i];
    if (!m) return;
    const itemType = m.media_type === 'tv' || m.first_air_date ? 'tv' : (isTV ? 'tv' : 'movie');
    card.dataset.id   = m.id;
    card.dataset.type = itemType;
    card.setAttribute('tabindex', '0');
    card.addEventListener('click', () => openModal(m, itemType));

    const pb = card.querySelector('.cb-play');
    const lb = card.querySelector('.cb-list');
    if (pb) pb.addEventListener('click', e => { e.stopPropagation(); openModal(m, itemType); });
    if (lb) lb.addEventListener('click', e => { e.stopPropagation(); addToMyList(m); });
  });
  return div;
}

function buildCard(m, isTV = false) {
  const img   = m.backdrop_path
    ? `${IMG_BASE}w500${m.backdrop_path}`
    : (m.poster_path ? `${IMG_BASE}w342${m.poster_path}` : '');
  const title = (m.title || m.name || 'Sin título').replace(/"/g, '&quot;');
  const score = Math.round((m.vote_average || 0) * 10);
  const year  = (m.release_date || m.first_air_date || '').split('-')[0];
  const isShow = m.media_type === 'tv' || m.first_air_date || isTV;

  const imgTag = img
    ? `<img src="${img}" alt="${title}" loading="lazy" onerror="this.style.background='#2a2a2a'">`
    : `<div class="card-no-img"><svg viewBox="0 0 24 24" fill="#555" width="32" height="32"><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM8 15l2.5-3.5L13 14l2.5-3.5L19 15H8z"/></svg></div>`;

  return `
    <div class="card">
      <div class="card-thumb">${imgTag}</div>
      <div class="card-name">${title}</div>
      <div class="card-overlay">
        <div class="card-overlay-thumb">${imgTag}</div>
        <div class="card-overlay-info">
          <div class="card-title-ov">${title}</div>
          <div class="card-meta-ov">
            <span class="card-score-ov">${score}% coincidencia</span>
            ${year ? `<span class="card-year-ov">${year}</span>` : ''}
            <span class="card-type-ov">${isShow ? 'Serie' : 'Película'}</span>
          </div>
          <div class="card-btns">
            <button class="card-btn cb-play" title="Reproducir">
              <svg viewBox="0 0 24 24" fill="white" width="12" height="12"><path d="M8 5v14l11-7z"/></svg>
            </button>
            <button class="card-btn cb-list" title="Mi lista">+</button>
            <button class="card-btn cb-like" title="Me gusta">👍</button>
          </div>
        </div>
      </div>
    </div>`;
}

function slide(btn, dir) {
  const track = btn.parentElement.querySelector('.cards-track');
  const card  = track.querySelector('.card');
  if (!card) return;
  const w   = card.offsetWidth + 4;
  const vis = Math.max(1, Math.floor(track.parentElement.offsetWidth / w));
  const max = Math.max(0, (track.children.length - vis) * w);
  const cur = Math.abs(parseInt(track.dataset.offset || 0));
  let next  = cur + dir * w * Math.max(1, Math.floor(vis / 2));
  next = Math.max(0, Math.min(next, max));
  track.dataset.offset  = next;
  track.style.transform = `translateX(${-next}px)`;
}

/* ── Actualizar lista de tarjetas para navegación remoto ── */
function refreshCardList() {
  const pages = document.querySelectorAll('[id^="page-"]');
  let activePage = null;
  pages.forEach(p => {
    if (p.style.display !== 'none' && p.style.display !== '') activePage = p;
  });
  if (!activePage) activePage = document.getElementById('page-home');
  if (!activePage) { allCards = []; return; }
  allCards = Array.from(activePage.querySelectorAll('.card'));
  if (focusedCardIndex >= allCards.length) focusedCardIndex = -1;
}

function setFocusCard(idx) {
  if (idx < 0 || idx >= allCards.length) return;
  allCards.forEach((c, i) => {
    c.classList.toggle('focused', i === idx);
    if (i === idx) c.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  });
  focusedCardIndex = idx;
}

function clearCardFocus() {
  allCards.forEach(c => c.classList.remove('focused'));
  focusedCardIndex = -1;
}

// Calcular cards por fila (aproximado por el ancho)
function getCardsPerRow() {
  if (!allCards.length) return 6;
  const track = allCards[0]?.closest('.cards-track');
  if (!track) return 6;
  const wrapper = track.parentElement;
  const cardW   = allCards[0].offsetWidth + 4;
  return Math.max(1, Math.floor(wrapper.offsetWidth / cardW));
}
