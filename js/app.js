/* app.js — con autenticación y suscripción */

let currentActivePage = 'home';
let searchTimeout     = null;
let currentUser       = null;

// ── TOKEN ──
function getToken()    { return localStorage.getItem('nf_token'); }
function setToken(t)   { localStorage.setItem('nf_token', t); }
function removeToken() { localStorage.removeItem('nf_token'); }

// ── LLAMADAS AL SERVIDOR ──
async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(endpoint, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error desconocido');
  return data;
}

// ── VERIFICAR SUSCRIPCIÓN ──
function isSubscriptionExpired(user) {
  if (!user?.subscriptionExpires) return true;
  return new Date() > new Date(user.subscriptionExpires);
}

// ── VERIFICAR SESIÓN AL CARGAR ──
async function checkSession() {
  const token = getToken();
  if (!token) return;
  try {
    const { user } = await apiCall('/api/me');
    currentUser = user;
    if (isSubscriptionExpired(user)) {
      showExpired();
    } else {
      enterApp();
    }
  } catch (e) {
    removeToken();
  }
}

// ── PANTALLAS ──
function showSignIn() {
  const landingEmail = document.getElementById('landing-email');
  document.getElementById('login-screen').style.display      = 'none';
  document.getElementById('signin-screen').style.display     = 'flex';
  document.getElementById('register-screen').style.display   = 'none';
  document.getElementById('plans-screen').style.display      = 'none';
  document.getElementById('payment-screen').style.display    = 'none';
  document.getElementById('expired-screen').style.display    = 'none';
  if (landingEmail?.value.trim()) {
    setTimeout(() => {
      const el = document.getElementById('signin-email');
      if (el) el.value = landingEmail.value.trim();
    }, 100);
  }
  setTimeout(() => document.getElementById('signin-email')?.focus(), 200);
}

function showRegister() {
  document.getElementById('login-screen').style.display      = 'none';
  document.getElementById('signin-screen').style.display     = 'none';
  document.getElementById('register-screen').style.display   = 'flex';
  document.getElementById('plans-screen').style.display      = 'none';
  document.getElementById('payment-screen').style.display    = 'none';
  document.getElementById('expired-screen').style.display    = 'none';
  setTimeout(() => document.getElementById('reg-name')?.focus(), 200);
}

function showPlans() {
  document.getElementById('login-screen').style.display      = 'none';
  document.getElementById('signin-screen').style.display     = 'none';
  document.getElementById('register-screen').style.display   = 'none';
  document.getElementById('plans-screen').style.display      = 'flex';
  document.getElementById('payment-screen').style.display    = 'none';
  document.getElementById('expired-screen').style.display    = 'none';
}

function showPayment() {
  document.getElementById('login-screen').style.display      = 'none';
  document.getElementById('signin-screen').style.display     = 'none';
  document.getElementById('register-screen').style.display   = 'none';
  document.getElementById('plans-screen').style.display      = 'none';
  document.getElementById('payment-screen').style.display    = 'flex';
  document.getElementById('expired-screen').style.display    = 'none';
}

function showExpired() {
  document.getElementById('app').style.display               = 'none';
  document.getElementById('login-screen').style.display      = 'none';
  document.getElementById('signin-screen').style.display     = 'none';
  document.getElementById('register-screen').style.display   = 'none';
  document.getElementById('plans-screen').style.display      = 'none';
  document.getElementById('payment-screen').style.display    = 'none';
  document.getElementById('expired-screen').style.display    = 'flex';

  // Mostrar info de la suscripción vencida
  if (currentUser?.subscriptionExpires) {
    const fecha = new Date(currentUser.subscriptionExpires).toLocaleDateString('es-ES');
    const el = document.getElementById('expired-date');
    if (el) el.textContent = fecha;
  }
  if (currentUser?.plan) {
    const el = document.getElementById('expired-plan');
    if (el) el.textContent = currentUser.plan;
  }
}

function focusPassword() {
  document.getElementById('signin-password').focus();
}

// ── PLAN SELECCIONADO ──
let selectedPlan = 'Estándar';

function selectPlan(plan) {
  selectedPlan = plan;
  document.querySelectorAll('.plan-card').forEach(c => c.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
}

function goToPayment() {
  showPayment();
  document.getElementById('payment-plan-name').textContent = selectedPlan;
  const prices = { 'Básico': '$8.99', 'Estándar': '$15.49', 'Premium': '$22.99' };
  document.getElementById('payment-plan-price').textContent = prices[selectedPlan] || '$15.49';
}

// Formatear número de tarjeta
function formatCard(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 16);
  input.value = v.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 4);
  if (v.length >= 2) v = v.substring(0,2) + '/' + v.substring(2);
  input.value = v;
}

// ── ERRORES ──
function clearSigninError() {
  document.getElementById('signin-error').style.display = 'none';
}
function showSigninError(msg) {
  const errEl = document.getElementById('signin-error');
  document.getElementById('signin-error-msg').textContent = msg;
  errEl.style.display = 'flex';
  const box = document.querySelector('.signin-box');
  box?.classList.add('shake');
  setTimeout(() => box?.classList.remove('shake'), 500);
}
function clearRegisterError() {
  document.getElementById('reg-error').style.display = 'none';
}
function showRegisterError(msg) {
  const errEl = document.getElementById('reg-error');
  document.getElementById('reg-error-msg').textContent = msg;
  errEl.style.display = 'flex';
  const box = document.querySelector('.register-box');
  box?.classList.add('shake');
  setTimeout(() => box?.classList.remove('shake'), 500);
}
function togglePassword() {
  const inp = document.getElementById('signin-password');
  const btn = document.getElementById('show-pass-btn');
  if (inp.type === 'password') { inp.type = 'text';     btn.textContent = 'OCULTAR'; }
  else                         { inp.type = 'password'; btn.textContent = 'MOSTRAR'; }
}
function toggleRegPassword() {
  const inp = document.getElementById('reg-password');
  const btn = document.getElementById('reg-show-pass-btn');
  if (inp.type === 'password') { inp.type = 'text';     btn.textContent = 'OCULTAR'; }
  else                         { inp.type = 'password'; btn.textContent = 'MOSTRAR'; }
}

// ── LOGIN ──
async function doLogin() {
  const email    = (document.getElementById('signin-email')?.value    || '').trim().toLowerCase();
  const password = (document.getElementById('signin-password')?.value || '').trim();
  const btn      = document.getElementById('signin-btn');

  if (!email)    { showSigninError('Por favor, ingresa tu correo electrónico.'); return; }
  if (!password) { showSigninError('La contraseña es obligatoria.');             return; }

  if (btn) { btn.textContent = 'Iniciando sesión...'; btn.disabled = true; }

  try {
    const { token, user } = await apiCall('/api/login', 'POST', { email, password });
    setToken(token);
    currentUser = user;
    clearSigninError();
    if (isSubscriptionExpired(user)) {
      showExpired();
    } else {
      enterApp();
    }
  } catch (e) {
    showSigninError(e.message);
    document.getElementById('signin-password').value = '';
    document.getElementById('signin-password').focus();
  } finally {
    if (btn) { btn.textContent = 'Iniciar sesión'; btn.disabled = false; }
  }
}

// ── REGISTRO ──
async function doRegister() {
  const name     = (document.getElementById('reg-name')?.value     || '').trim();
  const email    = (document.getElementById('reg-email')?.value    || '').trim().toLowerCase();
  const password = (document.getElementById('reg-password')?.value || '').trim();
  const confirm  = (document.getElementById('reg-confirm')?.value  || '').trim();
  const btn      = document.getElementById('reg-btn');

  if (!name || name.length < 2)
    { showRegisterError('El nombre debe tener al menos 2 caracteres.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    { showRegisterError('El correo electrónico no es válido.'); return; }
  if (password.length < 6 || !/\d/.test(password))
    { showRegisterError('La contraseña debe tener al menos 6 caracteres y un número.'); return; }
  if (password !== confirm)
    { showRegisterError('Las contraseñas no coinciden.'); return; }

  // Guardar datos temporalmente y mostrar planes
  window._regData = { name, email, password };
  showPlans();
}

// ── PAGO Y CREACIÓN DE CUENTA ──
async function doPayment() {
  const cardName   = (document.getElementById('card-name')?.value   || '').trim();
  const cardNumber = (document.getElementById('card-number')?.value || '').replace(/\s/g, '');
  const cardExpiry = (document.getElementById('card-expiry')?.value || '').trim();
  const cardCvv    = (document.getElementById('card-cvv')?.value    || '').trim();
  const btn        = document.getElementById('payment-btn');

  if (!cardName)                  { alert('Ingresa el nombre del titular.'); return; }
  if (cardNumber.length !== 16)   { alert('El número de tarjeta debe tener 16 dígitos.'); return; }
  if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) { alert('Ingresa la fecha en formato MM/AA.'); return; }
  if (cardCvv.length < 3)         { alert('El CVV debe tener al menos 3 dígitos.'); return; }

  if (btn) { btn.textContent = 'Procesando...'; btn.disabled = true; }

  try {
    const { name, email, password } = window._regData;
    const { token, user } = await apiCall('/api/register', 'POST', {
      name, email, password, plan: selectedPlan
    });
    setToken(token);
    currentUser = user;
    showToastGlobal(`✅ ¡Bienvenido/a ${user.name}! Suscripción ${selectedPlan} activada.`);
    setTimeout(() => enterApp(), 1500);
  } catch (e) {
    alert(e.message);
  } finally {
    if (btn) { btn.textContent = 'Suscribirme'; btn.disabled = false; }
  }
}

// ── RENOVAR SUSCRIPCIÓN ──
async function doRenew() {
  const btn = document.getElementById('renew-btn');
  if (btn) { btn.textContent = 'Procesando...'; btn.disabled = true; }

  try {
    const { user } = await apiCall('/api/renew', 'POST', { plan: currentUser?.plan || 'Estándar' });
    currentUser = user;
    showToastGlobal('✅ ¡Suscripción renovada por 1 mes!');
    setTimeout(() => enterApp(), 1500);
  } catch (e) {
    alert(e.message);
  } finally {
    if (btn) { btn.textContent = 'Renovar suscripción'; btn.disabled = false; }
  }
}

// ── ENTRAR A LA APP ──
function enterApp() {
  document.querySelectorAll('#login-screen, #signin-screen, #register-screen, #plans-screen, #payment-screen, #expired-screen').forEach(el => el.style.display = 'none');
  document.getElementById('app').style.display         = 'block';
  document.getElementById('remote-wrap').style.display = 'flex';

  document.getElementById('app').style.opacity = '0';
  requestAnimationFrame(() => {
    document.getElementById('app').style.transition = 'opacity 0.6s ease';
    document.getElementById('app').style.opacity    = '1';
  });

  init();
}

// ── LOGOUT ──
function logout() {
  removeToken();
  currentUser = null;
  document.getElementById('app').style.display         = 'none';
  document.getElementById('remote-wrap').style.display = 'none';
  document.querySelectorAll('#signin-screen, #register-screen, #plans-screen, #payment-screen, #expired-screen').forEach(el => el.style.display = 'none');
  document.getElementById('login-screen').style.display = 'flex';
  remoteVisible = false;
  const rem = document.getElementById('remote');
  if (rem) { rem.classList.add('remote-hidden'); rem.classList.remove('remote-visible'); }
  closeModal();
  document.querySelectorAll('[id^="rows-"]').forEach(el => el.innerHTML = '');
  const ep = document.getElementById('signin-email');
  const pp = document.getElementById('signin-password');
  if (ep) ep.value = '';
  if (pp) pp.value = '';
  clearSigninError();
}

function showToastGlobal(msg) {
  if (document.getElementById('toast')) showToast(msg);
  else alert(msg);
}

// ── NAVBAR SCROLL ──
window.addEventListener('scroll', () => {
  document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
});

// ── NAVEGACIÓN ──
function goPage(page) {
  currentActivePage = page;
  document.querySelectorAll('[id^="page-"]').forEach(el => el.style.display = 'none');
  const target = document.getElementById(`page-${page}`);
  if (target) target.style.display = 'block';
  document.querySelectorAll('.nav-link').forEach(a =>
    a.classList.toggle('active', a.dataset.page === page)
  );
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (page === 'mylist') renderMyList();
  clearCardFocus();
  remoteMode = 'browse';
  setTimeout(refreshCardList, 150);
}

document.querySelectorAll('.nav-link').forEach(a => {
  a.addEventListener('click', () => goPage(a.dataset.page));
});

// ── BÚSQUEDA ──
function toggleSearch() {
  const bar    = document.getElementById('search-bar');
  const isOpen = bar.classList.toggle('open');
  if (isOpen) {
    document.getElementById('search-input').focus();
    goPage('search');
  } else {
    document.getElementById('search-input').value = '';
    document.getElementById('rows-search').innerHTML = '<p class="search-hint">Escribe para buscar...</p>';
    goPage('home');
  }
}

async function doSearch(q) {
  clearTimeout(searchTimeout);
  const wrap = document.getElementById('rows-search');
  if (!q.trim()) { wrap.innerHTML = '<p class="search-hint">Escribe para buscar...</p>'; return; }
  wrap.innerHTML = '<p class="search-hint">🔍 Buscando...</p>';
  searchTimeout = setTimeout(async () => {
    const results  = await searchTMDB(q);
    const filtered = results.filter(m => m.media_type !== 'person');
    wrap.innerHTML = '';
    if (!filtered.length) { wrap.innerHTML = `<p class="search-hint">Sin resultados para "<strong>${q}</strong>"</p>`; return; }
    const movies = filtered.filter(m => m.media_type === 'movie' || m.release_date);
    const series = filtered.filter(m => m.media_type === 'tv'    || m.first_air_date);
    const rowAll = buildRow(`Resultados para "${q}"`, filtered, false);
    if (rowAll) wrap.appendChild(rowAll);
    if (movies.length) { const r = buildRow('🎬 Películas', movies, false); if (r) wrap.appendChild(r); }
    if (series.length) { const r = buildRow('📺 Series',    series, true);  if (r) wrap.appendChild(r); }
    setTimeout(refreshCardList, 100);
  }, 400);
}

// ── INIT ──
async function init() {
  goPage('home');
  const [trending, popular, topRated, tvPop, tvTop, tvAiring, action, comedy, horror, scifi, romance, animation, thriller, family, documentary] = await Promise.all([
    fetchTMDB('/trending/all/week'), fetchTMDB('/movie/popular'), fetchTMDB('/movie/top_rated'),
    fetchTMDB('/tv/popular'), fetchTMDB('/tv/top_rated'), fetchTMDB('/tv/on_the_air'),
    fetchTMDB('/discover/movie?with_genres=28'), fetchTMDB('/discover/movie?with_genres=35'),
    fetchTMDB('/discover/movie?with_genres=27'), fetchTMDB('/discover/movie?with_genres=878'),
    fetchTMDB('/discover/movie?with_genres=10749'), fetchTMDB('/discover/movie?with_genres=16'),
    fetchTMDB('/discover/movie?with_genres=53'), fetchTMDB('/discover/movie?with_genres=10751'),
    fetchTMDB('/discover/movie?with_genres=99'),
  ]);
  const r = x => (x?.results || []).filter(m => m.backdrop_path || m.poster_path);
  setupHero(r(trending));
  const homeSection = document.getElementById('rows-home');
  [['🔥 En Tendencia', r(trending)], ['🎬 Películas Populares', r(popular)], ['⭐ Mejor Valoradas', r(topRated)],
   ['📺 Series Populares', r(tvPop), true], ['📡 Series en Emisión', r(tvAiring), true],
   ['💥 Acción', r(action)], ['😂 Comedia', r(comedy)], ['👻 Terror', r(horror)],
   ['🚀 Ciencia Ficción', r(scifi)], ['💕 Romance', r(romance)], ['🎨 Animación', r(animation)],
   ['🎭 Suspenso / Thriller', r(thriller)], ['👨‍👩‍👧 Familiar', r(family)], ['🎥 Documentales', r(documentary)],
  ].forEach(([title, data, isTV]) => { const row = buildRow(title, data, isTV||false); if (row) homeSection.appendChild(row); });
  setTimeout(refreshCardList, 200);

  const [tvAction, tvComedy, tvDrama, tvCrime, tvAnime, tvReality, tvFantasy] = await Promise.all([
    fetchTMDB('/discover/tv?with_genres=10759'), fetchTMDB('/discover/tv?with_genres=35'),
    fetchTMDB('/discover/tv?with_genres=18'), fetchTMDB('/discover/tv?with_genres=80'),
    fetchTMDB('/discover/tv?with_genres=16'), fetchTMDB('/discover/tv?with_genres=10764'),
    fetchTMDB('/discover/tv?with_genres=10765'),
  ]);
  const seriesSection = document.getElementById('rows-series');
  [['📺 Series Populares', r(tvPop), true], ['🏆 Top Series', r(tvTop), true],
   ['📡 En Emisión Ahora', r(tvAiring), true], ['💥 Acción y Aventura', r(tvAction), true],
   ['😂 Comedias', r(tvComedy), true], ['🎭 Drama', r(tvDrama), true],
   ['🔍 Crimen', r(tvCrime), true], ['🎌 Anime', r(tvAnime), true],
   ['🌟 Reality Shows', r(tvReality), true], ['🧙 Fantasía y Sci-Fi', r(tvFantasy), true],
  ].forEach(([title, data, isTV]) => { const row = buildRow(title, data, isTV); if (row) seriesSection.appendChild(row); });

  const moviesSection = document.getElementById('rows-movies');
  [['🎬 Populares', r(popular)], ['⭐ Mejor Valoradas', r(topRated)], ['💥 Acción', r(action)],
   ['😂 Comedia', r(comedy)], ['👻 Terror', r(horror)], ['🚀 Ciencia Ficción', r(scifi)],
   ['💕 Romance', r(romance)], ['🎨 Animación', r(animation)], ['🎭 Suspenso', r(thriller)],
   ['🎥 Documentales', r(documentary)], ['👨‍👩‍👧 Familiar', r(family)],
  ].forEach(([title, data]) => { const row = buildRow(title, data, false); if (row) moviesSection.appendChild(row); });

  const [nowPlaying, upcoming, today] = await Promise.all([
    fetchTMDB('/movie/now_playing'), fetchTMDB('/movie/upcoming'), fetchTMDB('/tv/airing_today'),
  ]);
  const newSection = document.getElementById('rows-new');
  [['🎬 En Cines Ahora', r(nowPlaying), false], ['📅 Próximamente', r(upcoming), false],
   ['📺 Series de Hoy', r(today), true], ['🔥 Tendencia Semanal', r(trending), false],
  ].forEach(([title, data, isTV]) => { const row = buildRow(title, data, isTV); if (row) newSection.appendChild(row); });
}

// ── TOAST ──
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 3000);
}

// ── MOSTRAR MODAL DE BLOQUEO ──
function showSubscriptionModal() {
  const modal = document.getElementById('subscription-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  if (currentUser?.subscriptionExpires) {
    const fecha = new Date(currentUser.subscriptionExpires).toLocaleDateString('es-ES');
    const el = document.getElementById('modal-expired-date');
    if (el) el.textContent = fecha;
  }
  if (currentUser?.plan) {
    const el = document.getElementById('modal-expired-plan');
    if (el) el.textContent = currentUser.plan;
  }
}

// ── FORMATEAR TARJETA EN EL MODAL ──
function formatRenewCard(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 16);
  input.value = v.replace(/(.{4})/g, '$1 ').trim();
}

function formatRenewExpiry(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 4);
  if (v.length >= 2) v = v.substring(0,2) + '/' + v.substring(2);
  input.value = v;
}

// ── RENOVAR DESDE EL MODAL ──
async function doRenewModal() {
  const cardName   = (document.getElementById('renew-card-name')?.value   || '').trim();
  const cardNumber = (document.getElementById('renew-card-number')?.value || '').replace(/\s/g, '');
  const cardExpiry = (document.getElementById('renew-card-expiry')?.value || '').trim();
  const cardCvv    = (document.getElementById('renew-card-cvv')?.value    || '').trim();

  if (!cardName)                  { showToast('⚠️ Ingresa el nombre del titular.'); return; }
  if (cardNumber.length !== 16)   { showToast('⚠️ El número de tarjeta debe tener 16 dígitos.'); return; }
  if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) { showToast('⚠️ Ingresa la fecha en formato MM/AA.'); return; }
  if (cardCvv.length < 3)         { showToast('⚠️ El CVV debe tener al menos 3 dígitos.'); return; }

  const btn = document.querySelector('#subscription-modal button');
  if (btn) { btn.textContent = 'Procesando...'; btn.disabled = true; }

  try {
    const { user } = await apiCall('/api/renew', 'POST', { plan: currentUser?.plan || 'Estándar' });
    currentUser = user;
    document.getElementById('subscription-modal').style.display = 'none';
    // Limpiar campos
    ['renew-card-name','renew-card-number','renew-card-expiry','renew-card-cvv'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    showToast('✅ ¡Suscripción renovada! Disfruta Netflix.');
  } catch (e) {
    showToast('❌ Error al renovar. Intenta de nuevo.');
  } finally {
    const btn = document.querySelector('#subscription-modal button');
    if (btn) { btn.textContent = 'Renovar suscripción'; btn.disabled = false; }
  }
}

// ── AL CARGAR ──
document.addEventListener('DOMContentLoaded', () => {
  checkSession();
  document.getElementById('signin-password')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') doLogin();
  });
  document.getElementById('reg-confirm')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') doRegister();
  });

  // Verificar suscripción cada 30 segundos
  setInterval(() => {
    if (currentUser && document.getElementById('app').style.display !== 'none') {
      if (isSubscriptionExpired(currentUser)) {
        showSubscriptionModal();
      }
    }
  }, 30000);
});