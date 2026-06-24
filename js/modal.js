/* modal.js — Modal completo con YouTube IFrame API via postMessage */

let currentModalItem = null;
let currentModalType = 'movie';
let currentTVData    = null;
let isVideoPlaying   = false;
let ytVolume         = 80;
let ytCurrentTime    = 0;
let ytInterval       = null;
let playerReady      = false;

// ── ABRIR MODAL ──
async function openModal(m, type) {
  if (!m) return;
  currentModalItem = m;
  currentModalType = type || (m.first_air_date || m.name ? 'tv' : 'movie');

  document.getElementById('modal').classList.add('open');
  document.body.style.overflow = 'hidden';

  const title = m.title || m.name || '';
  const year  = (m.release_date || m.first_air_date || '').split('-')[0];
  const score = Math.round((m.vote_average || 0) * 10);

  document.getElementById('modal-title').textContent   = title;
  document.getElementById('modal-year').textContent    = year;
  document.getElementById('modal-match').textContent   = `${score}% coincidencia`;
  document.getElementById('modal-desc').textContent    = m.overview || 'Sin descripción disponible.';
  document.getElementById('modal-runtime').textContent = '';
  document.getElementById('modal-genres').textContent  = '';
  document.getElementById('modal-similar').innerHTML   = '';
  document.getElementById('modal-episodes-section').style.display = 'none';
  document.getElementById('episodes-list').innerHTML   = '';
  document.getElementById('season-select').innerHTML   = '';

  updateMyListBtn(m.id);
  resetVideo(m);

  const playFn = () => loadTrailer(m.id, currentModalType);
  document.getElementById('modal-play-icon').onclick   = playFn;
  document.getElementById('modal-play-btn').onclick    = playFn;

  // Modo remoto → browse mientras no hay video
  remoteMode = 'modal-browse';

  loadDetails(m.id, currentModalType);
  loadSimilar(m.id, currentModalType);
  if (currentModalType === 'tv') loadTVEpisodes(m.id);
}

function resetVideo(m) {
  stopVideo();
  const placeholder = document.getElementById('modal-placeholder');
  const oldIframe   = document.getElementById('yt-iframe');
  if (oldIframe) oldIframe.remove();
  document.getElementById('video-controls').classList.remove('active');
  placeholder.style.display = 'flex';

  const bg = m?.backdrop_path
    ? `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)), url(${IMG_BASE}w780${m.backdrop_path}) center/cover`
    : 'linear-gradient(135deg,#1a1a2e,#0d0d0d)';
  placeholder.style.background = bg;

  isVideoPlaying = false;
  playerReady    = false;
  ytCurrentTime  = 0;
  clearInterval(ytInterval);
}

// ── CARGAR TRÁILER ──
async function loadTrailer(id, type) {
  showToast('⏳ Buscando tráiler...');
  const key = await getTrailerKey(id, type);
  if (!key) {
    showToast('❌ Tráiler no disponible para este título');
    return;
  }

  document.getElementById('modal-placeholder').style.display = 'none';

  // Remover iframe anterior si existe
  const old = document.getElementById('yt-iframe');
  if (old) old.remove();

  const iframe   = document.createElement('iframe');
  iframe.id      = 'yt-iframe';
  // enablejsapi=1 permite postMessage; origin debe coincidir
  iframe.src     = `https://www.youtube.com/embed/${key}?autoplay=1&rel=0&enablejsapi=1&playsinline=1&modestbranding=1`;
  iframe.allow   = 'autoplay; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  document.getElementById('modal-video').appendChild(iframe);
  document.getElementById('video-controls').classList.add('active');

  // Esperar a que el iframe cargue y registrar el volumen inicial
  iframe.addEventListener('load', () => {
    setTimeout(() => {
      ytCmd('setVolume', [ytVolume]);
      playerReady    = true;
      isVideoPlaying = true;
      remoteMode     = 'video';
      showToast('▶ Reproduciendo tráiler');

      // Acumulador de tiempo
      clearInterval(ytInterval);
      ytInterval = setInterval(() => {
        if (isVideoPlaying) ytCurrentTime++;
      }, 1000);
    }, 1500);
  });
}

// ── COMANDOS YouTube IFrame API via postMessage ──
function getYTIframe() { return document.getElementById('yt-iframe'); }

function ytCmd(func, args = null) {
  const f = getYTIframe();
  if (!f) return;
  const msg = { event: 'command', func };
  if (args !== null) msg.args = args;
  try {
    f.contentWindow.postMessage(JSON.stringify(msg), '*');
  } catch (e) { /* cross-origin */ }
}

function vcPlay() {
  ytCmd('playVideo');
  isVideoPlaying = true;
  clearInterval(ytInterval);
  ytInterval = setInterval(() => { if (isVideoPlaying) ytCurrentTime++; }, 1000);
  showToast('▶ Reproduciendo');
  updatePlayPauseBtn(true);
}

function vcPause() {
  ytCmd('pauseVideo');
  isVideoPlaying = false;
  showToast('⏸ Pausado');
  updatePlayPauseBtn(false);
}

function vcTogglePlay() {
  if (isVideoPlaying) vcPause(); else vcPlay();
}

function stopVideo() {
  ytCmd('stopVideo');
  isVideoPlaying = false;
  clearInterval(ytInterval);
}

function vcRew() {
  ytCurrentTime = Math.max(0, ytCurrentTime - 10);
  ytCmd('seekTo', [ytCurrentTime, true]);
  showToast('⏮ −10 seg');
}

function vcFF() {
  ytCurrentTime += 10;
  ytCmd('seekTo', [ytCurrentTime, true]);
  showToast('⏭ +10 seg');
}

let isMutedVC = false;
function vcMute() {
  if (isMutedVC) {
    ytCmd('unMute');
    ytCmd('setVolume', [ytVolume]);
    isMutedVC = false;
    showToast(`🔊 Volumen: ${ytVolume}%`);
  } else {
    ytCmd('mute');
    isMutedVC = true;
    showToast('🔇 Silenciado');
  }
  updateMuteBtn();
}

function vcSetVol(v) {
  ytVolume  = parseInt(v);
  isMutedVC = false;
  ytCmd('unMute');
  ytCmd('setVolume', [ytVolume]);
  syncVolUI(ytVolume);
  showToast(`🔊 Volumen: ${ytVolume}%`);
}

function vcFullscreen() {
  const f = getYTIframe();
  if (!f) return;
  if (f.requestFullscreen) f.requestFullscreen();
  else if (f.webkitRequestFullscreen) f.webkitRequestFullscreen();
  else if (f.mozRequestFullScreen) f.mozRequestFullScreen();
}

function updatePlayPauseBtn(playing) {
  const btn = document.getElementById('vc-playpause');
  if (btn) btn.innerHTML = playing
    ? `<svg viewBox="0 0 24 24" fill="white" width="16" height="16"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="white" width="16" height="16"><path d="M8 5v14l11-7z"/></svg>`;
}

function updateMuteBtn() {
  const btn = document.getElementById('vc-mute');
  if (btn) btn.textContent = isMutedVC ? '🔊' : '🔇';
}

function syncVolUI(v) {
  const slider = document.getElementById('vol-slider');
  const fill   = document.getElementById('rem-vol-fill');
  const num    = document.getElementById('rem-vol-num');
  if (slider) slider.value = v;
  if (fill)   fill.style.width = v + '%';
  if (num)    num.textContent  = v;
}

// ── DETALLES ──
async function loadDetails(id, type) {
  const d = await getDetail(id, type);
  if (!d) return;
  if (d.runtime)
    document.getElementById('modal-runtime').textContent = `${d.runtime} min`;
  else if (d.episode_run_time?.[0])
    document.getElementById('modal-runtime').textContent = `~${d.episode_run_time[0]} min/ep`;
  document.getElementById('modal-genres').textContent = (d.genres || []).map(g => g.name).join(', ');
}

// ── SIMILARES ──
async function loadSimilar(id, type) {
  const items = await getSimilar(id, type);
  if (!items.length) return;
  const wrap = document.getElementById('modal-similar');
  wrap.innerHTML = `<div class="modal-similar-title">Títulos similares</div>
    <div class="modal-similar-grid">
      ${items.map(m => {
        const img = m.backdrop_path ? `${IMG_BASE}w300${m.backdrop_path}`
          : (m.poster_path ? `${IMG_BASE}w185${m.poster_path}` : '');
        const t   = (m.title || m.name || '').replace(/'/g, "&#39;");
        const sc  = Math.round((m.vote_average || 0) * 10);
        const yr  = (m.release_date || m.first_air_date || '').split('-')[0];
        const tp  = m.first_air_date ? 'tv' : type;
        return `<div class="sim-card" onclick='openModal(${JSON.stringify(m).replace(/'/g,"&#39;")}, "${tp}")'>
          ${img ? `<img src="${img}" alt="${t}" onerror="this.style.display='none'">` : '<div class="sim-no-img"></div>'}
          <div class="sim-card-info">
            <div class="sim-card-title">${t}</div>
            <div class="sim-card-meta">
              <span class="sim-card-score">${sc}%</span>
              ${yr ? `<span class="sim-card-year">${yr}</span>` : ''}
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

// ── EPISODIOS (SERIES) ──
async function loadTVEpisodes(tvId) {
  const data = await getTVSeasons(tvId);
  if (!data?.seasons) return;
  currentTVData = data;

  const seasons = data.seasons.filter(s => s.season_number > 0);
  if (!seasons.length) return;

  const select = document.getElementById('season-select');
  seasons.forEach(s => {
    const opt = document.createElement('option');
    opt.value       = s.season_number;
    opt.textContent = `Temporada ${s.season_number} (${s.episode_count} eps)`;
    select.appendChild(opt);
  });

  document.getElementById('modal-episodes-section').style.display = 'block';
  loadSeason(seasons[0].season_number);
}

async function loadSeason(seasonNum) {
  if (!currentModalItem) return;
  const list = document.getElementById('episodes-list');
  list.innerHTML = '<div class="ep-loading">Cargando episodios...</div>';

  const data = await getSeasonEpisodes(currentModalItem.id, seasonNum);
  if (!data?.episodes) {
    list.innerHTML = '<div class="ep-loading">No se pudieron cargar los episodios.</div>';
    return;
  }

  list.innerHTML = data.episodes.map(ep => {
    const thumb = ep.still_path
      ? `${IMG_BASE}w300${ep.still_path}`
      : (currentModalItem.backdrop_path ? `${IMG_BASE}w300${currentModalItem.backdrop_path}` : '');
    const dur   = ep.runtime ? `${ep.runtime} min` : '';
    const epName = (ep.name || `Episodio ${ep.episode_number}`).replace(/'/g, "&#39;");
    return `
      <div class="ep-card" 
           data-season="${ep.season_number}" 
           data-ep="${ep.episode_number}"
           onclick="playEpisode(${ep.season_number}, ${ep.episode_number}, '${epName}')">
        <div class="ep-num">${ep.episode_number}</div>
        <div class="ep-thumb">
          ${thumb ? `<img src="${thumb}" alt="Ep ${ep.episode_number}" onerror="this.style.background='#2a2a2a'">` : '<div class="ep-no-thumb"></div>'}
          <div class="ep-play-icon">
            <svg viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
        <div class="ep-info">
          <div class="ep-header">
            <span class="ep-title">${epName}</span>
            <span class="ep-duration">${dur}</span>
          </div>
          <div class="ep-desc">${ep.overview || 'Sin descripción disponible.'}</div>
        </div>
      </div>`;
  }).join('');
}

function playEpisode(season, episode, name) {
  showToast(`▶ ${name} — T${season}E${episode}`);
  loadTrailer(currentModalItem.id, 'tv');
  document.getElementById('modal-box').scrollTo({ top: 0, behavior: 'smooth' });
  remoteMode    = 'video';
  episodeFocus  = document.querySelectorAll('.ep-card').length > 0
    ? Array.from(document.querySelectorAll('.ep-card')).findIndex(
        e => parseInt(e.dataset.ep) === episode
      ) : -1;
}

// ── CERRAR MODAL ──
function closeModal() {
  stopVideo();
  document.getElementById('modal').classList.remove('open');
  document.body.style.overflow = '';
  const iframe = document.getElementById('yt-iframe');
  if (iframe) iframe.remove();
  document.getElementById('modal-placeholder').style.display = 'flex';
  document.getElementById('video-controls').classList.remove('active');
  isVideoPlaying = false;
  ytCurrentTime  = 0;
  playerReady    = false;
  currentTVData  = null;
  remoteMode     = 'browse';
  clearInterval(ytInterval);
  setTimeout(refreshCardList, 100);
}

document.getElementById('modal').addEventListener('click', function (e) {
  if (e.target === this) closeModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

// ── MI LISTA ──
let myList = [];
try { myList = JSON.parse(localStorage.getItem('nf_mylist') || '[]'); } catch (e) {}

function saveMyList() {
  try { localStorage.setItem('nf_mylist', JSON.stringify(myList)); } catch (e) {}
}

function addToMyList(m) {
  const exists = myList.find(x => x.id === m.id);
  if (exists) {
    myList = myList.filter(x => x.id !== m.id);
    showToast('➖ Eliminado de Mi lista');
  } else {
    myList.push(m);
    showToast('✅ Agregado a Mi lista');
  }
  saveMyList();
  updateMyListBtn(m.id);
  renderMyList();
}

function toggleMyList() {
  if (currentModalItem) addToMyList(currentModalItem);
}

function updateMyListBtn(id) {
  const btn    = document.getElementById('mylist-btn');
  if (!btn) return;
  const inList = myList.some(x => x.id === id);
  btn.textContent = inList ? '✓' : '+';
  btn.title       = inList ? 'Quitar de Mi lista' : 'Agregar a Mi lista';
  btn.classList.toggle('in-list', inList);
}

function renderMyList() {
  const wrap = document.getElementById('rows-mylist');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!myList.length) {
    wrap.innerHTML = '<p class="empty-list">Tu lista está vacía. Agrega títulos con el botón +</p>';
    return;
  }
  const row = buildRow('❤️ Mi lista', myList, false);
  if (row) wrap.appendChild(row);
}
