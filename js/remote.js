/* remote.js — Control remoto con modos: 'browse' | 'modal-browse' | 'video' | 'episodes' */

let remoteVisible = false;
let remoteMode    = 'browse';   // browse | modal-browse | video | episodes
let episodeFocus  = -1;

const pageList = ['home', 'series', 'movies', 'new', 'mylist'];

// ── MOSTRAR / OCULTAR ──
function toggleRemote() {
  remoteVisible = !remoteVisible;
  const rem = document.getElementById('remote');
  rem.classList.toggle('remote-hidden',  !remoteVisible);
  rem.classList.toggle('remote-visible',  remoteVisible);
  if (remoteVisible) refreshCardList();
}

function hideRemote() {
  remoteVisible = false;
  const rem  = document.getElementById('remote');
  const wrap = document.getElementById('remote-wrap');
  if (rem)  { rem.classList.add('remote-hidden'); rem.classList.remove('remote-visible'); }
  if (wrap) wrap.style.display = 'none';
}

// ── PODER ── cierra sesión y oculta el control
function remPower() { hideRemote(); logout(); }

function remHome() {
  closeModal();
  goPage('home');
  remoteMode = 'browse';
}

// ──────────────────────────────────────────────
// D-PAD — lógica por modo
// ──────────────────────────────────────────────
function remUp() {
  switch (remoteMode) {
    case 'video':
      remVol(10); break;
    case 'episodes':
      navigateEpisodes(-1); break;
    case 'modal-browse':
      document.getElementById('modal-box').scrollBy({ top: -220, behavior: 'smooth' }); break;
    default:
      if (focusedCardIndex < 0) { setFocusCard(0); return; }
      setFocusCard(Math.max(0, focusedCardIndex - getCardsPerRow()));
  }
}

function remDown() {
  switch (remoteMode) {
    case 'video':
      remVol(-10); break;
    case 'episodes':
      navigateEpisodes(1); break;
    case 'modal-browse':
      // Si hay sección de episodios visible, cambiar a modo episodios
      const epSection = document.getElementById('modal-episodes-section');
      if (epSection && epSection.style.display !== 'none') {
        const eps = document.querySelectorAll('.ep-card');
        if (eps.length) {
          remoteMode   = 'episodes';
          episodeFocus = 0;
          highlightEpisode(eps);
          eps[0].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          showToast('📺 Navegando episodios — OK para reproducir');
          return;
        }
      }
      document.getElementById('modal-box').scrollBy({ top: 220, behavior: 'smooth' });
      break;
    default:
      if (focusedCardIndex < 0) { setFocusCard(0); return; }
      setFocusCard(Math.min(allCards.length - 1, focusedCardIndex + getCardsPerRow()));
  }
}

function remLeft() {
  switch (remoteMode) {
    case 'video':    vcRew(); break;
    case 'episodes': navigateEpisodes(-1); break; // también ↑↓ y ←→ navegan
    case 'modal-browse': break;
    default:
      if (focusedCardIndex < 0) { setFocusCard(0); return; }
      setFocusCard(Math.max(0, focusedCardIndex - 1));
  }
}

function remRight() {
  switch (remoteMode) {
    case 'video':    vcFF(); break;
    case 'episodes': navigateEpisodes(1); break;
    case 'modal-browse': break;
    default:
      if (focusedCardIndex < 0) { setFocusCard(0); return; }
      setFocusCard(Math.min(allCards.length - 1, focusedCardIndex + 1));
  }
}

// ── OK ──
function remOK() {
  switch (remoteMode) {
    case 'video':
      vcTogglePlay(); break;

    case 'episodes': {
      const eps = document.querySelectorAll('.ep-card');
      if (episodeFocus >= 0 && eps[episodeFocus]) {
        eps[episodeFocus].click();
        remoteMode = 'video';
      }
      break;
    }

    case 'modal-browse': {
      if (getYTIframe()) {
        vcTogglePlay();
        remoteMode = 'video';
      } else {
        document.getElementById('modal-play-btn').click();
      }
      break;
    }

    default: // browse
      if (focusedCardIndex >= 0 && allCards[focusedCardIndex]) {
        allCards[focusedCardIndex].click();
      } else if (currentHero) {
        openModal(currentHero, currentHero.media_type || 'movie');
      }
  }
}

// ── VOLVER ──
function remBack() {
  if (remoteMode === 'video') {
    vcPause();
    remoteMode = 'modal-browse';
    showToast('↩ Volviendo al modal');
  } else if (remoteMode === 'episodes') {
    clearEpisodeHighlight();
    remoteMode = 'modal-browse';
    showToast('↩ Volviendo al modal');
  } else if (remoteMode === 'modal-browse') {
    closeModal();
  } else {
    const modal = document.getElementById('modal');
    if (modal.classList.contains('open')) {
      closeModal();
    } else if (document.getElementById('search-bar').classList.contains('open')) {
      toggleSearch();
    } else {
      goPage('home');
    }
    clearCardFocus();
  }
}

// ── INFO ──
function remInfo() {
  if (remoteMode === 'browse' && currentHero) {
    openModal(currentHero, currentHero.media_type || 'movie');
  } else {
    showToast('ℹ Información');
  }
}

// ── REPRODUCCIÓN ──
function remPlay() {
  const modal = document.getElementById('modal');
  if (modal.classList.contains('open')) {
    if (!getYTIframe() && currentModalItem) {
      loadTrailer(currentModalItem.id, currentModalType);
    } else {
      vcPlay();
      remoteMode = 'video';
    }
  }
}

function remPause() { vcPause(); }
function remRew()   { vcRew(); }
function remFF()    { vcFF();  }

// ── VOLUMEN ──
let volLevel = 80;
let isMuted  = false;

function remVol(delta) {
  volLevel = Math.max(0, Math.min(100, volLevel + delta));
  isMuted  = false;
  ytCmd('unMute');
  ytCmd('setVolume', [volLevel]);
  syncVolUI(volLevel);
  const slider = document.getElementById('vol-slider');
  if (slider) slider.value = volLevel;
  showToast(`🔊 Volumen: ${volLevel}%`);
}

function remMute() {
  isMuted = !isMuted;
  if (isMuted) { ytCmd('mute');                         showToast('🔇 Silenciado'); }
  else         { ytCmd('unMute'); ytCmd('setVolume',[volLevel]); showToast(`🔊 Volumen: ${volLevel}%`); }
}

// ── CANALES → cambiar página ──
function remCh(dir) {
  closeModal();
  const idx  = pageList.indexOf(currentActivePage || 'home');
  const next = pageList[(idx + dir + pageList.length) % pageList.length];
  goPage(next);
  remoteMode = 'browse';
}

// ── NUMPAD ──
const numMap = { 1:'home', 2:'series', 3:'movies', 4:'new', 5:'mylist' };
function remNum(n) {
  if (numMap[n]) {
    closeModal(); goPage(numMap[n]);
    showToast(`📺 ${numMap[n].toUpperCase()}`);
    remoteMode = 'browse';
  } else { showToast(`🔢 ${n}`); }
}

// ── NAVEGACIÓN DE EPISODIOS ──
function navigateEpisodes(dir) {
  const eps = document.querySelectorAll('.ep-card');
  if (!eps.length) return;
  episodeFocus = Math.max(0, Math.min(eps.length - 1, episodeFocus + dir));
  highlightEpisode(eps);
}

function highlightEpisode(eps) {
  eps.forEach((ep, i) => {
    const active = i === episodeFocus;
    ep.classList.toggle('ep-focused', active);
    if (active) ep.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function clearEpisodeHighlight() {
  document.querySelectorAll('.ep-card').forEach(ep => ep.classList.remove('ep-focused'));
  episodeFocus = -1;
}

// ── DETECTAR MODO AL HACER CLICK EN EL DOM ──
document.addEventListener('click', e => {
  if (e.target.closest('#episodes-list')) {
    const epCard = e.target.closest('.ep-card');
    remoteMode   = 'episodes';
    episodeFocus = epCard
      ? Array.from(document.querySelectorAll('.ep-card')).indexOf(epCard)
      : 0;
    highlightEpisode(document.querySelectorAll('.ep-card'));
  } else if (e.target.closest('#modal-video')) {
    if (getYTIframe()) remoteMode = 'video';
  } else if (e.target.closest('.modal-box') && !e.target.closest('#modal-video') && !e.target.closest('#episodes-list')) {
    if (document.getElementById('modal').classList.contains('open')) {
      remoteMode = 'modal-browse';
    }
  }
});

// ── INDICADOR VISUAL DE MODO ──
setInterval(() => {
  const ind = document.getElementById('remote-mode-indicator');
  if (!ind) return;
  const labels = {
    'browse':       '🏠 Navegando',
    'modal-browse': '📋 Modal',
    'video':        '▶ Video',
    'episodes':     '📺 Episodios',
  };
  ind.textContent = labels[remoteMode] || remoteMode;
}, 400);
