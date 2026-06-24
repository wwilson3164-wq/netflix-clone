/* api.js — TMDB API calls — rewritten */
const TMDB_KEY  = '8265bd1679663a7ea12ac168da84d2e8';
const IMG_BASE  = 'https://image.tmdb.org/t/p/';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function fetchTMDB(path, lang = 'es-ES') {
  try {
    const sep = path.includes('?') ? '&' : '?';
    const res = await fetch(`${TMDB_BASE}${path}${sep}api_key=${TMDB_KEY}&language=${lang}`);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { return null; }
}

async function getTrailerKey(id, type) {
  try {
    // Intentar español primero
    let data = await fetchTMDB(`/${type}/${id}/videos`, 'es-ES');
    let t = (data?.results || []).find(v => v.type === 'Trailer' && v.site === 'YouTube');
    // Fallback inglés
    if (!t) {
      data = await fetchTMDB(`/${type}/${id}/videos`, 'en-US');
      t = (data?.results || []).find(v =>
        (v.type === 'Trailer' || v.type === 'Teaser') && v.site === 'YouTube'
      );
    }
    // Fallback cualquier video de YouTube
    if (!t) {
      t = (data?.results || []).find(v => v.site === 'YouTube');
    }
    return t ? t.key : null;
  } catch (e) { return null; }
}

async function getDetail(id, type) {
  return await fetchTMDB(`/${type}/${id}`);
}

async function getSimilar(id, type) {
  const d = await fetchTMDB(`/${type}/${id}/similar`);
  return d ? (d.results || []).filter(m => m.backdrop_path || m.poster_path).slice(0, 6) : [];
}

async function searchTMDB(query) {
  const d = await fetchTMDB(`/search/multi?query=${encodeURIComponent(query)}`);
  return d ? (d.results || []) : [];
}

async function getTVSeasons(id) {
  return await fetchTMDB(`/tv/${id}`);
}

async function getSeasonEpisodes(tvId, seasonNum) {
  return await fetchTMDB(`/tv/${tvId}/season/${seasonNum}`);
}

function imgUrl(path, size = 'w500') {
  return path ? `${IMG_BASE}${size}${path}` : '';
}
