/* ===== State ===== */
const state = {
  currentPage: 1,
  currentQuery: '',
  currentGenre: '',
  currentAnime: null,
  isLoading: false,
  hasMore: true,
  favorites: JSON.parse(localStorage.getItem('animeFavorites')) || [],
  searchHistory: JSON.parse(localStorage.getItem('animeSearchHistory')) || [],
  theme: localStorage.getItem('animeTheme') || 'dark',
};

/* ===== DOM Cache ===== */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  header: $('#header'),
  logoLink: $('#logoLink'),
  navBtns: $$('.nav-btn'),
  themeToggle: $('#themeToggle'),
  searchInput: $('#searchInput'),
  searchBtn: $('#searchBtn'),
  searchHistory: $('#searchHistory'),
  genreSelect: $('#genreSelect'),
  trendingSection: $('#trendingSection'),
  trendingGrid: $('#trendingGrid'),
  trendingSkeleton: $('#trendingSkeleton'),
  searchSection: $('#searchSection'),
  searchGrid: $('#searchGrid'),
  searchSkeleton: $('#searchSkeleton'),
  searchResultsTitle: $('#searchResultsTitle'),
  loadMoreContainer: $('#loadMoreContainer'),
  loadMoreBtn: $('#loadMoreBtn'),
  noResults: $('#noResults'),
  favoritesSection: $('#favoritesSection'),
  favoritesGrid: $('#favoritesGrid'),
  noFavorites: $('#noFavorites'),
  favoritesBadge: $('#favoritesBadge'),
  modalOverlay: $('#modalOverlay'),
  animeModal: $('#animeModal'),
  modalClose: $('#modalClose'),
  modalContent: $('#modalContent'),
  modalLoader: $('#modalLoader'),
  backToTop: $('#backToTop'),
  toastContainer: $('#toastContainer'),
};

/* ===== LocalStorage ===== */
function saveFavorites() {
  localStorage.setItem('animeFavorites', JSON.stringify(state.favorites));
  updateFavoritesBadge();
}

function saveSearchHistory() {
  localStorage.setItem('animeSearchHistory', JSON.stringify(state.searchHistory));
}

function loadTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
}

/* ===== Favorites ===== */
function isFavorite(animeId) {
  return state.favorites.some(fav => fav.mal_id === animeId);
}

function toggleFavorite(anime) {
  const idx = state.favorites.findIndex(fav => fav.mal_id === anime.mal_id);
  if (idx > -1) {
    state.favorites.splice(idx, 1);
    saveFavorites();
    showToast('Removed from favorites', 'info');
  } else {
    state.favorites.push(anime);
    saveFavorites();
    showToast('Added to favorites!', 'success');
  }
  updateFavoritesBadge();
  updateAllFavoriteButtons();
  if (dom.favoritesSection.style.display !== 'none') renderFavorites();
}

function updateFavoritesBadge() {
  const count = state.favorites.length;
  dom.favoritesBadge.textContent = count;
  dom.favoritesBadge.style.display = count > 0 ? 'flex' : 'none';
}

function updateAllFavoriteButtons() {
  $$('.favorite-btn').forEach(btn => {
    const id = parseInt(btn.dataset.id);
    if (isFavorite(id)) {
      btn.classList.add('active');
      btn.querySelector('svg').innerHTML = '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" fill="currentColor"/>';
    } else {
      btn.classList.remove('active');
      btn.querySelector('svg').innerHTML = '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>';
    }
  });
}

/* ===== API ===== */
const API = {
  BASE: 'https://api.jikan.moe/v4',

  async fetch(endpoint) {
    const url = `${this.BASE}${endpoint}`;
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error('Rate limit exceeded. Please wait a moment.');
      }
      throw new Error(`API error: ${res.status}`);
    }
    const data = await res.json();
    return data;
  },

  async getTop(page = 1) {
    return this.fetch(`/top/anime?page=${page}&limit=25`);
  },

  async search(query, page = 1) {
    return this.fetch(`/anime?q=${encodeURIComponent(query)}&page=${page}&limit=25&order_by=score&sort=desc`);
  },

  async getById(id) {
    return this.fetch(`/anime/${id}/full`);
  },

  async getGenres() {
    return this.fetch(`/genres/anime`);
  },

  async getByGenre(genreId, page = 1) {
    return this.fetch(`/anime?genres=${genreId}&page=${page}&limit=25&order_by=score&sort=desc`);
  },
};

/* ===== Toast ===== */
function showToast(message, type = 'info') {
  const icons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `${icons[type] || icons.info} ${message}`;
  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ===== Card Rendering ===== */
function createAnimeCard(anime) {
  const card = document.createElement('div');
  card.className = 'anime-card';
  card.dataset.id = anime.mal_id;

  const statusClass = anime.status ? `status-${anime.status.toLowerCase().replace(' ', '-')}` : '';

  const genres = anime.genres ? anime.genres.slice(0, 3).map(g =>
    `<span class="card-genre-tag">${g.name}</span>`
  ).join('') : '';

  const rating = anime.score ? anime.score.toFixed(1) : 'N/A';
  const episodes = anime.episodes ? `${anime.episodes} eps` : 'Unknown';
  const status = anime.status || 'Unknown';
  const imageUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';

  const isFav = isFavorite(anime.mal_id);

  card.innerHTML = `
    <div class="card-poster">
      <img src="${imageUrl}" alt="${anime.title}" loading="lazy">
      <div class="card-overlay">
        <span class="card-score">
          <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          ${rating}
        </span>
      </div>
      <div class="card-status">
        <span class="${statusClass}">${status}</span>
      </div>
    </div>
    <div class="card-body">
      <h3 class="card-title">${anime.title}</h3>
      <div class="card-meta">
        <span class="card-meta-item">${episodes}</span>
      </div>
      <div class="card-genres">${genres}</div>
    </div>
    <button class="favorite-btn ${isFav ? 'active' : ''}" data-id="${anime.mal_id}" aria-label="Toggle favorite">
      <svg viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    </button>
  `;

  card.addEventListener('click', (e) => {
    if (e.target.closest('.favorite-btn')) return;
    openModal(anime.mal_id);
  });

  const favBtn = card.querySelector('.favorite-btn');
  favBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFavorite({
      mal_id: anime.mal_id,
      title: anime.title,
      score: anime.score,
      episodes: anime.episodes,
      status: anime.status,
      genres: anime.genres,
      images: anime.images,
      synopsis: anime.synopsis,
      type: anime.type,
      rank: anime.rank,
      popularity: anime.popularity,
      year: anime.year,
      trailer: anime.trailer,
      title_english: anime.title_english,
      title_japanese: anime.title_japanese,
      season: anime.season,
      rating: anime.rating,
      aired: anime.aired,
      duration: anime.duration,
      studios: anime.studios,
    });
  });

  return card;
}

function renderCards(animeList, container, append = false) {
  if (!append) container.innerHTML = '';
  const fragment = document.createDocumentFragment();
  animeList.forEach(anime => {
    fragment.appendChild(createAnimeCard(anime));
  });
  container.appendChild(fragment);
}

function showLoading(container) {
  container.style.display = 'grid';
}

function hideLoading(container) {
  container.style.display = 'none';
}

function showError(container, message) {
  container.innerHTML = `
    <div class="error-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <h3>Something went wrong</h3>
      <p>${message}</p>
      <button class="retry-btn" onclick="location.reload()">Try Again</button>
    </div>
  `;
}

/* ===== Trending ===== */
async function loadTrending() {
  showLoading(dom.trendingSkeleton);
  try {
    const data = await API.getTop(1);
    state.trendingData = data;
    hideLoading(dom.trendingSkeleton);
    renderCards(data.data, dom.trendingGrid);
  } catch (err) {
    hideLoading(dom.trendingSkeleton);
    showError(dom.trendingGrid, err.message);
  }
}

/* ===== Search ===== */
async function performSearch(query, page = 1, append = false) {
  if (!query.trim()) return;

  state.currentQuery = query.trim();
  state.currentPage = page;
  state.isLoading = true;

  if (page === 1) {
    dom.searchSection.style.display = 'block';
    dom.searchResultsTitle.textContent = `Results for "${query}"`;
    dom.trendingSection.style.display = 'none';
    dom.loadMoreContainer.style.display = 'none';
    dom.noResults.style.display = 'none';
    showLoading(dom.searchSkeleton);
  }

  try {
    const data = await API.search(state.currentQuery, page);

    if (page === 1) hideLoading(dom.searchSkeleton);

    if (data.data && data.data.length > 0) {
      dom.noResults.style.display = 'none';
      renderCards(data.data, dom.searchGrid, append);
      state.hasMore = data.pagination?.has_next_page || false;
      dom.loadMoreContainer.style.display = state.hasMore ? 'block' : 'none';
      dom.loadMoreBtn.disabled = false;
      dom.loadMoreBtn.textContent = 'Load More';
    } else {
      if (!append) {
        dom.searchGrid.innerHTML = '';
        dom.noResults.style.display = 'block';
      }
      dom.loadMoreContainer.style.display = 'none';
      state.hasMore = false;
    }
  } catch (err) {
    if (page === 1) hideLoading(dom.searchSkeleton);
    showError(dom.searchGrid, err.message);
    state.hasMore = false;
    dom.loadMoreContainer.style.display = 'none';
  } finally {
    state.isLoading = false;
    updateNavButtons();
  }
}

/* ===== Genre Filtering ===== */
async function loadGenres() {
  try {
    const data = await API.getGenres();
    const genres = data.data || [];
    dom.genreSelect.innerHTML = '<option value="">All Genres</option>';
    genres.forEach(genre => {
      const opt = document.createElement('option');
      opt.value = genre.mal_id;
      opt.textContent = genre.name;
      dom.genreSelect.appendChild(opt);
    });
  } catch (err) {
    console.warn('Failed to load genres:', err.message);
  }
}

async function filterByGenre(genreId) {
  state.currentGenre = genreId;
  state.currentPage = 1;
  state.isLoading = true;

  dom.searchSection.style.display = 'block';
  dom.trendingSection.style.display = 'none';
  dom.loadMoreContainer.style.display = 'none';
  dom.noResults.style.display = 'none';
  dom.searchGrid.innerHTML = '';

  const genreName = dom.genreSelect.options[dom.genreSelect.selectedIndex]?.text || 'Genre';
  dom.searchResultsTitle.textContent = genreId ? `${genreName} Anime` : 'All Anime';
  showLoading(dom.searchSkeleton);

  try {
    const data = genreId
      ? await API.getByGenre(genreId, 1)
      : await API.search('', 1);

    hideLoading(dom.searchSkeleton);

    if (data.data && data.data.length > 0) {
      dom.noResults.style.display = 'none';
      renderCards(data.data, dom.searchGrid);
      state.hasMore = data.pagination?.has_next_page || false;
      dom.loadMoreContainer.style.display = state.hasMore ? 'block' : 'none';
    } else {
      dom.noResults.style.display = 'block';
      dom.loadMoreContainer.style.display = 'none';
      state.hasMore = false;
    }
  } catch (err) {
    hideLoading(dom.searchSkeleton);
    showError(dom.searchGrid, err.message);
    state.hasMore = false;
    dom.loadMoreContainer.style.display = 'none';
  } finally {
    state.isLoading = false;
    updateNavButtons();
  }
}

/* ===== Modal ===== */
async function openModal(animeId) {
  dom.modalOverlay.style.display = 'flex';
  dom.modalLoader.style.display = 'flex';
  dom.modalContent.innerHTML = '';
  document.body.style.overflow = 'hidden';

  try {
    const data = await API.getById(animeId);
    const anime = data.data;
    state.currentAnime = anime;

    dom.modalLoader.style.display = 'none';

    const genres = (anime.genres || []).map(g =>
      `<span class="modal-genre-tag">${g.name}</span>`
    ).join('');

    const studios = (anime.studios || []).map(s => s.name).join(', ') || 'Unknown';
    const rating = anime.score ? anime.score.toFixed(1) : 'N/A';
    const rank = anime.rank ? `#${anime.rank}` : 'N/A';
    const popularity = anime.popularity ? `#${anime.popularity}` : 'N/A';
    const episodes = anime.episodes ? `${anime.episodes}` : 'Unknown';
    const status = anime.status || 'Unknown';
    const synopsis = anime.synopsis || 'No synopsis available.';
    const imageUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
    const trailerUrl = anime.trailer?.url || '';
    const jpTitle = anime.title_japanese || '';
    const isFav = isFavorite(anime.mal_id);

    let synopsisHtml = `<p class="modal-synopsis" id="modalSynopsis">${synopsis}</p>`;
    if (synopsis.length > 300) {
      synopsisHtml += `<span class="modal-synopsis-toggle" id="synopsisToggle">Read more</span>`;
    }

    dom.modalContent.innerHTML = `
      <div class="modal-layout">
        <div class="modal-poster">
          <img src="${imageUrl}" alt="${anime.title}">
        </div>
        <div class="modal-info">
          <h2 class="modal-title">${anime.title}</h2>
          ${jpTitle ? `<p class="modal-title-jp">${jpTitle}</p>` : ''}
          ${synopsisHtml}
          <div class="modal-stats">
            <div class="modal-stat">
              <div class="modal-stat-value">${rating}</div>
              <div class="modal-stat-label">Score</div>
            </div>
            <div class="modal-stat">
              <div class="modal-stat-value">${rank}</div>
              <div class="modal-stat-label">Rank</div>
            </div>
            <div class="modal-stat">
              <div class="modal-stat-value">${popularity}</div>
              <div class="modal-stat-label">Popularity</div>
            </div>
            <div class="modal-stat">
              <div class="modal-stat-value">${episodes}</div>
              <div class="modal-stat-label">Episodes</div>
            </div>
            <div class="modal-stat">
              <div class="modal-stat-value">${status}</div>
              <div class="modal-stat-label">Status</div>
            </div>
            <div class="modal-stat">
              <div class="modal-stat-value">${studios}</div>
              <div class="modal-stat-label">Studio</div>
            </div>
          </div>
          <div class="modal-genres">${genres}</div>
          <div class="modal-actions">
            ${trailerUrl ? `<a href="${trailerUrl}" target="_blank" rel="noopener" class="modal-trailer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              Watch Trailer
            </a>` : ''}
            <button class="modal-favorite-btn ${isFav ? 'active' : ''}" id="modalFavBtn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              ${isFav ? 'Remove from Favorites' : 'Add to Favorites'}
            </button>
          </div>
        </div>
      </div>
    `;

    const synopsisToggle = document.getElementById('synopsisToggle');
    if (synopsisToggle) {
      synopsisToggle.addEventListener('click', () => {
        const synopsisEl = document.getElementById('modalSynopsis');
        const isExpanded = synopsisEl.classList.toggle('expanded');
        synopsisToggle.textContent = isExpanded ? 'Read less' : 'Read more';
      });
    }

    const modalFavBtn = document.getElementById('modalFavBtn');
    if (modalFavBtn) {
      modalFavBtn.addEventListener('click', () => {
        toggleFavorite({
          mal_id: anime.mal_id,
          title: anime.title,
          score: anime.score,
          episodes: anime.episodes,
          status: anime.status,
          genres: anime.genres,
          images: anime.images,
          synopsis: anime.synopsis,
          type: anime.type,
          rank: anime.rank,
          popularity: anime.popularity,
          year: anime.year,
          trailer: anime.trailer,
          title_english: anime.title_english,
          title_japanese: anime.title_japanese,
          season: anime.season,
          rating: anime.rating,
          aired: anime.aired,
          duration: anime.duration,
          studios: anime.studios,
        });
        const isNowFav = isFavorite(anime.mal_id);
        modalFavBtn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${isNowFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          ${isNowFav ? 'Remove from Favorites' : 'Add to Favorites'}
        `;
        modalFavBtn.classList.toggle('active', isNowFav);
      });
    }
  } catch (err) {
    dom.modalLoader.style.display = 'none';
    dom.modalContent.innerHTML = `
      <div style="padding:60px;text-align:center">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <h3 style="margin-top:16px;color:var(--text-primary)">Failed to load details</h3>
        <p style="color:var(--text-secondary);margin-top:8px">${err.message}</p>
      </div>
    `;
  }
}

function closeModal() {
  dom.modalOverlay.style.display = 'none';
  document.body.style.overflow = '';
  state.currentAnime = null;
}

/* ===== Favorites Section ===== */
function renderFavorites() {
  dom.favoritesGrid.innerHTML = '';
  if (state.favorites.length === 0) {
    dom.noFavorites.style.display = 'block';
    return;
  }
  dom.noFavorites.style.display = 'none';
  renderCards(state.favorites, dom.favoritesGrid);
}

/* ===== Search History ===== */
function addSearchHistory(query) {
  query = query.trim();
  if (!query) return;
  state.searchHistory = state.searchHistory.filter(q => q !== query);
  state.searchHistory.unshift(query);
  if (state.searchHistory.length > 10) state.searchHistory.pop();
  saveSearchHistory();
}

function renderSearchHistory() {
  if (state.searchHistory.length === 0) {
    dom.searchHistory.style.display = 'none';
    return;
  }

  dom.searchHistory.innerHTML = `
    <div class="search-history-title">
      Recent Searches
      <button class="clear-history-btn" id="clearHistory">Clear</button>
    </div>
    ${state.searchHistory.map(q => `
      <div class="search-history-item" data-query="${q}">
        <span>${q}</span>
        <span class="remove-history" data-query="${q}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </span>
      </div>
    `).join('')}
  `;

  dom.searchHistory.style.display = 'block';

  dom.searchHistory.querySelectorAll('.search-history-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.remove-history')) return;
      const query = item.dataset.query;
      dom.searchInput.value = query;
      dom.searchHistory.style.display = 'none';
      performSearch(query);
    });
  });

  dom.searchHistory.querySelectorAll('.remove-history').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const query = btn.dataset.query;
      state.searchHistory = state.searchHistory.filter(q => q !== query);
      saveSearchHistory();
      renderSearchHistory();
    });
  });

  const clearBtn = document.getElementById('clearHistory');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.searchHistory = [];
      saveSearchHistory();
      dom.searchHistory.style.display = 'none';
    });
  }
}

/* ===== Theme ===== */
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('animeTheme', state.theme);
}

/* ===== Navigation ===== */
function switchSection(section) {
  dom.navBtns.forEach(btn => btn.classList.remove('active'));

  dom.trendingSection.style.display = 'none';
  dom.searchSection.style.display = 'none';
  dom.favoritesSection.style.display = 'none';

  if (section === 'trending') {
    dom.trendingSection.style.display = 'block';
    dom.navBtns[0].classList.add('active');
    window.scrollTo({ top: dom.trendingSection.offsetTop - 80, behavior: 'smooth' });
  } else if (section === 'favorites') {
    dom.favoritesSection.style.display = 'block';
    dom.navBtns[1].classList.add('active');
    renderFavorites();
    window.scrollTo({ top: dom.favoritesSection.offsetTop - 80, behavior: 'smooth' });
  }
}

function updateNavButtons() {
  const isSearchVisible = dom.searchSection.style.display !== 'none';
  if (isSearchVisible) {
    dom.navBtns.forEach(btn => btn.classList.remove('active'));
  }
}

/* ===== Back to Top ===== */
function handleScroll() {
  const scrollY = window.scrollY;
  dom.backToTop.classList.toggle('visible', scrollY > 400);
}

/* ===== Event Listeners ===== */
function setupEventListeners() {
  // Search
  dom.searchBtn.addEventListener('click', () => {
    const query = dom.searchInput.value.trim();
    if (query) {
      addSearchHistory(query);
      dom.searchHistory.style.display = 'none';
      performSearch(query);
    }
  });

  dom.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = dom.searchInput.value.trim();
      if (query) {
        addSearchHistory(query);
        dom.searchHistory.style.display = 'none';
        performSearch(query);
      }
    }
  });

  dom.searchInput.addEventListener('focus', () => {
    if (state.searchHistory.length > 0) {
      renderSearchHistory();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-bar')) {
      dom.searchHistory.style.display = 'none';
    }
  });

  // Genre filter
  dom.genreSelect.addEventListener('change', () => {
    const genreId = dom.genreSelect.value;
    state.currentQuery = '';
    dom.searchInput.value = '';
    if (genreId) {
      filterByGenre(genreId);
    } else {
      dom.searchSection.style.display = 'none';
      dom.trendingSection.style.display = 'block';
      dom.navBtns.forEach(b => b.classList.remove('active'));
      dom.navBtns[0].classList.add('active');
    }
  });

  // Load more
  dom.loadMoreBtn.addEventListener('click', async () => {
    if (state.isLoading) return;
    dom.loadMoreBtn.disabled = true;
    dom.loadMoreBtn.textContent = 'Loading...';
    state.currentPage++;

    try {
      if (state.currentGenre) {
        const data = await API.getByGenre(state.currentGenre, state.currentPage);
        if (data.data && data.data.length > 0) {
          renderCards(data.data, dom.searchGrid, true);
          state.hasMore = data.pagination?.has_next_page || false;
        } else {
          state.hasMore = false;
        }
      } else if (state.currentQuery) {
        await performSearch(state.currentQuery, state.currentPage, true);
      }
      dom.loadMoreContainer.style.display = state.hasMore ? 'block' : 'none';
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      dom.loadMoreBtn.disabled = false;
      dom.loadMoreBtn.textContent = 'Load More';
    }
  });

  // Navigation
  dom.navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.section;
      switchSection(section);
    });
  });

  // Logo
  dom.logoLink.addEventListener('click', (e) => {
    e.preventDefault();
    dom.searchSection.style.display = 'none';
    dom.favoritesSection.style.display = 'none';
    dom.trendingSection.style.display = 'block';
    dom.navBtns.forEach(b => b.classList.remove('active'));
    dom.navBtns[0].classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Theme toggle
  dom.themeToggle.addEventListener('click', toggleTheme);

  // Modal
  dom.modalClose.addEventListener('click', closeModal);
  dom.modalOverlay.addEventListener('click', (e) => {
    if (e.target === dom.modalOverlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Back to top
  dom.backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('scroll', handleScroll);
}

/* ===== Infinite Scroll ===== */
function setupInfiniteScroll() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && state.hasMore && !state.isLoading) {
        dom.loadMoreBtn.click();
      }
    });
  }, { rootMargin: '200px' });

  observer.observe(dom.loadMoreBtn);
}

/* ===== Initialize ===== */
async function init() {
  loadTheme();
  updateFavoritesBadge();
  setupEventListeners();
  setupInfiniteScroll();
  await Promise.all([loadTrending(), loadGenres()]);
}

document.addEventListener('DOMContentLoaded', init);
