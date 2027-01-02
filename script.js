let stories = [];
let filteredStories = [];
let visibleCount = 24;

const popularGrid = document.querySelector("#popularGrid");
const catalogGrid = document.querySelector("#catalogGrid");
const chapterList = document.querySelector("#chapterList");
const emptyState = document.querySelector("#emptyState");
const loadMoreButton = document.querySelector("#loadMore");
const reader = document.querySelector("#reader");
const readerFrame = document.querySelector("#readerFrame");
const readerTitle = document.querySelector("#readerTitle");
const readerClose = document.querySelector("#readerClose");
const readerPrev = document.querySelector("#readerPrev");
const readerNext = document.querySelector("#readerNext");
const accountButton = document.querySelector("#accountButton");
const accountModal = document.querySelector("#accountModal");
const accountClose = document.querySelector("#accountClose");
const accountTitle = document.querySelector("#accountTitle");
const authView = document.querySelector("#authView");
const profileView = document.querySelector("#profileView");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const accountMessage = document.querySelector("#accountMessage");
const profileName = document.querySelector("#profileName");
const profileEmail = document.querySelector("#profileEmail");
const historyList = document.querySelector("#historyList");
const favoritesList = document.querySelector("#favoritesList");
const logoutButton = document.querySelector("#logoutButton");
let activeStory = null;
let activeChapterIndex = -1;
let authStore = loadAuthStore();

function loadAuthStore() {
  try {
    return JSON.parse(localStorage.getItem("noellemangas-auth")) || { users: [], currentUser: null };
  } catch {
    return { users: [], currentUser: null };
  }
}

function saveAuthStore() {
  localStorage.setItem("noellemangas-auth", JSON.stringify(authStore));
}

function getCurrentUser() {
  return authStore.users.find(user => user.username === authStore.currentUser) || null;
}

async function hashPassword(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", "\"": "&quot;"
  })[character]);
}

function decodeHtml(value) {
  const element = document.createElement("textarea");
  element.innerHTML = value;
  return element.value;
}

function openAccount() {
  accountModal.hidden = false;
  document.body.style.overflow = "hidden";
  renderAccount();
}

function closeAccount() {
  accountModal.hidden = true;
  document.body.style.overflow = "";
  accountMessage.textContent = "";
}

function switchAuthView(view) {
  const isLogin = view === "login";
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
  document.querySelectorAll(".account-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.authView === view));
  accountTitle.textContent = isLogin ? "Inicia sesión" : "Crear cuenta";
  accountMessage.textContent = "";
}

function renderAccountButton() {
  const user = getCurrentUser();
  accountButton.textContent = user ? user.username : "Cuenta";
}

function renderProfile() {
  const user = getCurrentUser();
  if (!user) {
    authView.hidden = false;
    profileView.hidden = true;
    return;
  }
  authView.hidden = true;
  profileView.hidden = false;
  accountTitle.textContent = "Mi cuenta";
  profileName.textContent = user.username;
  profileEmail.textContent = user.email;
  historyList.innerHTML = (user.history || []).slice(0, 12).map((item, index) => `<div class="profile-item">
    <img src="${escapeHtml(item.image)}" alt="">
    <span><strong>${escapeHtml(item.storyTitle)}</strong><span>${escapeHtml(item.chapterTitle)}</span></span>
    <button type="button" data-history-index="${index}">Leer</button>
  </div>`).join("") || "<p>No tienes historial todavía.</p>";
  favoritesList.innerHTML = (user.favorites || []).map((item, index) => `<div class="profile-item">
    <img src="${escapeHtml(item.image)}" alt="">
    <span><strong>${escapeHtml(item.title)}</strong><span>Favorito</span></span>
    <button type="button" data-favorite-index="${index}">Leer</button>
  </div>`).join("") || "<p>No tienes favoritos todavía.</p>";
}

function renderAccount() {
  renderAccountButton();
  const user = getCurrentUser();
  if (user) renderProfile();
  else {
    authView.hidden = false;
    profileView.hidden = true;
    switchAuthView("login");
  }
}

function recordHistory(story, chapter) {
  const user = getCurrentUser();
  if (!user) return;
  const item = {
    storyUrl: story.url,
    chapterUrl: chapter.url,
    storyTitle: story.title,
    chapterTitle: chapter.title,
    image: story.image,
    timestamp: Date.now()
  };
  user.history = [item, ...(user.history || []).filter(entry => entry.chapterUrl !== item.chapterUrl)].slice(0, 30);
  saveAuthStore();
}

function toggleFavorite(story) {
  const user = getCurrentUser();
  if (!user) {
    openAccount();
    accountMessage.textContent = "Inicia sesión para guardar favoritos.";
    return;
  }
  const favorite = { title: story.title, url: story.url, image: story.image };
  const exists = (user.favorites || []).some(item => item.url === story.url);
  user.favorites = exists
    ? user.favorites.filter(item => item.url !== story.url)
    : [favorite, ...(user.favorites || [])];
  saveAuthStore();
  renderCatalog(filteredStories);
  renderProfile();
}

function storyCard(story) {
  if (story.source === "olympusxyz") {
    return `<article class="manga-card reference-card">
      ${story.image
        ? `<img class="reference-cover" src="${escapeHtml(story.image)}" alt="Portada de ${escapeHtml(story.title)}" loading="lazy" referrerpolicy="no-referrer">`
        : `<div class="reference-cover reference-cover-placeholder">Portada no disponible</div>`}
      <div class="reference-card-info">
        <p class="reference-card-label">OLYMPUS · SERIE</p>
        <h3>${escapeHtml(story.title)}</h3>
        <p class="reference-card-count">${story.chapterCount ? `${story.chapterCount} capítulos` : "Ver capítulos"}</p>
        <a href="${escapeHtml(story.url)}" target="_blank" rel="noopener noreferrer">Ver serie y capítulos ↗</a>
      </div>
    </article>`;
  }
  const chapterCount = story.chapters?.length || 0;
  const storyIndex = stories.indexOf(story);
  const user = getCurrentUser();
  const isFavorite = user?.favorites?.some(item => item.url === story.url);
  return `<article class="manga-card">
    <button class="cover" type="button" data-story-index="${storyIndex}" data-chapter-index="0" aria-label="Leer ${escapeHtml(story.title)}">
      <img src="${escapeHtml(story.image)}" alt="Portada de ${escapeHtml(story.title)}" loading="lazy">
      <span class="badge">${chapterCount ? `${chapterCount} capítulos` : "Sin capítulos"}</span>
      <span class="cover-title">${escapeHtml(story.title)}</span>
    </button>
    <div class="card-meta"><h3>${escapeHtml(story.title)}</h3><span>Catalogado</span></div>
    <div class="card-footer">
      <span>${chapterCount ? `${chapterCount} disponibles` : "Ver historia"}</span>
      <div class="card-actions">
        <button class="favorite-button" data-favorite-story="${storyIndex}" type="button" aria-label="${isFavorite ? "Quitar de favoritos" : "Añadir a favoritos"}">${isFavorite ? "★" : "☆"}</button>
        <button data-story-index="${storyIndex}" data-chapter-index="0" type="button">Leer ahora</button>
      </div>
    </div>
  </article>`;
}

function renderCatalog(items) {
  const visibleItems = items.slice(0, visibleCount);
  catalogGrid.innerHTML = visibleItems.map(storyCard).join("");
  emptyState.hidden = items.length > 0;
  loadMoreButton.hidden = visibleCount >= items.length;
}

function renderPopular() {
  popularGrid.innerHTML = stories.slice(0, 4).map(storyCard).join("");
}

function renderRecent() {
  const recent = stories.flatMap(story => story.chapters.map((chapter, chapterIndex) => ({
    ...chapter,
    story,
    storyIndex: stories.indexOf(story),
    chapterIndex
  }))).sort((a, b) => (Date.parse(b.publishedAt || "") || 0) - (Date.parse(a.publishedAt || "") || 0));
  chapterList.innerHTML = recent.slice(0, 12).map(chapter => {
    const content = `<img src="${escapeHtml(chapter.story.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">
      <span><strong>${escapeHtml(chapter.story.title)}</strong><span>${escapeHtml(chapter.title)}</span></span>
      <b>${chapter.story.source === "olympusxyz" ? "Leer en Olympus" : "Leer"}</b>`;
    if (chapter.story.source === "olympusxyz") {
      return `<a class="chapter-item" href="${escapeHtml(chapter.url)}" target="_blank" rel="noopener noreferrer">${content}</a>`;
    }
    return `<button class="chapter-item" type="button" data-story-index="${chapter.storyIndex}" data-chapter-index="${chapter.chapterIndex}">${content}</button>`;
  }).join("");
}

function openReader(storyIndex, chapterIndex) {
  activeStory = stories[storyIndex];
  activeChapterIndex = Number(chapterIndex);
  if (!activeStory || !activeStory.chapters?.length) return;
  const chapter = activeStory.chapters[activeChapterIndex];
  if (!chapter) return;
  readerTitle.textContent = `${activeStory.title} · ${chapter.title}`;
  readerFrame.src = chapter.url;
  reader.hidden = false;
  document.body.style.overflow = "hidden";
  readerPrev.disabled = activeChapterIndex <= 0;
  readerNext.disabled = activeChapterIndex >= activeStory.chapters.length - 1;
  recordHistory(activeStory, chapter);
}

function closeReader() {
  reader.hidden = true;
  readerFrame.src = "about:blank";
  document.body.style.overflow = "";
}

function navigateChapter(offset) {
  openReader(stories.indexOf(activeStory), activeChapterIndex + offset);
}

function applyFilter(filter) {
  visibleCount = 24;
  if (filter === "Con capítulos") {
    filteredStories = stories.filter(story => story.chapters?.length || story.chapterCount);
  } else if (filter === "Sin capítulos") {
    filteredStories = stories.filter(story => !story.chapters?.length && !story.chapterCount);
  } else if (filter === "Olympus") {
    filteredStories = stories.filter(story => story.source === "olympusxyz");
  } else {
    filteredStories = stories;
  }
  renderCatalog(filteredStories);
}

renderAccountButton();

Promise.all([
  fetch("catalog.json?v=8"),
  fetch("catalog-olympus.json?v=2", { cache: "no-cache" })
])
  .then(async ([catalogResponse, olympusResponse]) => {
    if (!catalogResponse.ok) throw new Error("No se pudo cargar el catálogo");
    if (!olympusResponse.ok) throw new Error("No se pudo cargar el índice de Olympus");
    const [catalog, olympusCatalog] = await Promise.all([
      catalogResponse.json(),
      olympusResponse.json()
    ]);
    const localStories = catalog.map(story => ({
      ...story,
      title: decodeHtml(story.title),
      chapters: (story.chapters || []).map(chapter => ({ ...chapter, title: decodeHtml(chapter.title) }))
    }));
    const referenceStories = olympusCatalog.map(story => {
      const url = new URL(story.url);
      if (url.origin !== "https://olympusxyz.com") throw new Error("Enlace de Olympus no válido");
      const image = story.image ? new URL(story.image) : null;
      if (image && image.origin !== "https://olympusxyz.com") throw new Error("Portada de Olympus no válida");
      const chapters = (story.latestChapters || []).map(chapter => {
        const chapterUrl = new URL(chapter.url);
        if (chapterUrl.origin !== "https://olympusxyz.com") throw new Error("Enlace de capítulo de Olympus no válido");
        return { ...chapter, title: decodeHtml(chapter.title) };
      });
      return { ...story, source: "olympusxyz", title: decodeHtml(story.title), chapters };
    });
    stories = [...localStories, ...referenceStories];
    filteredStories = stories;
    document.querySelector("#olympusFilter").textContent = `Olympus (${referenceStories.length})`;
    renderAccount();
    renderPopular();
    renderCatalog(stories);
    renderRecent();
  })
  .catch(() => {
    emptyState.hidden = false;
    emptyState.textContent = "No se pudo cargar el catálogo.";
  });

document.querySelector("#filters").addEventListener("click", event => {
  const button = event.target.closest(".filter");
  if (!button) return;
  document.querySelectorAll(".filter").forEach(item => item.classList.toggle("active", item === button));
  applyFilter(button.dataset.filter);
});

document.querySelector("#heroSearch").addEventListener("submit", event => {
  event.preventDefault();
  const query = document.querySelector("#searchInput").value.trim().toLowerCase();
  document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
  visibleCount = 24;
  filteredStories = stories.filter(story => story.title.toLowerCase().includes(query));
  renderCatalog(filteredStories);
});

loadMoreButton.addEventListener("click", () => {
  visibleCount += 24;
  renderCatalog(filteredStories);
});

accountButton.addEventListener("click", openAccount);
accountClose.addEventListener("click", closeAccount);
accountModal.addEventListener("click", event => {
  if (event.target === accountModal) closeAccount();
});
document.querySelectorAll(".account-tab").forEach(tab => tab.addEventListener("click", () => switchAuthView(tab.dataset.authView)));

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const username = loginForm.elements.username.value.trim().toLowerCase();
  const passwordHash = await hashPassword(loginForm.elements.password.value);
  const user = authStore.users.find(item => item.username === username && item.passwordHash === passwordHash);
  if (!user) {
    accountMessage.textContent = "Usuario o contraseña incorrectos.";
    return;
  }
  authStore.currentUser = user.username;
  saveAuthStore();
  renderAccount();
  renderCatalog(filteredStories);
  renderPopular();
});

registerForm.addEventListener("submit", async event => {
  event.preventEvent?.();
  event.preventDefault();
  const username = registerForm.elements.username.value.trim().toLowerCase();
  const email = registerForm.elements.email.value.trim();
  if (authStore.users.some(user => user.username === username)) {
    accountMessage.textContent = "Ese usuario ya existe.";
    return;
  }
  const user = {
    username,
    email,
    passwordHash: await hashPassword(registerForm.elements.password.value),
    favorites: [],
    history: []
  };
  authStore.users.push(user);
  authStore.currentUser = username;
  saveAuthStore();
  renderAccount();
  renderCatalog(filteredStories);
  renderPopular();
});

logoutButton.addEventListener("click", () => {
  authStore.currentUser = null;
  saveAuthStore();
  renderAccount();
  renderCatalog(filteredStories);
  renderPopular();
});

document.addEventListener("click", event => {
  const favoriteButton = event.target.closest("[data-favorite-story]");
  if (favoriteButton) {
    toggleFavorite(stories[Number(favoriteButton.dataset.favoriteStory)]);
    return;
  }

  const historyButton = event.target.closest("[data-history-index]");
  if (historyButton) {
    const item = getCurrentUser()?.history?.[Number(historyButton.dataset.historyIndex)];
    const storyIndex = stories.findIndex(story => story.url === item?.storyUrl);
    const chapterIndex = stories[storyIndex]?.chapters.findIndex(chapter => chapter.url === item?.chapterUrl);
    if (storyIndex >= 0 && chapterIndex >= 0) {
      closeAccount();
      openReader(storyIndex, chapterIndex);
    }
    return;
  }

  const favoriteItem = event.target.closest("[data-favorite-index]");
  if (favoriteItem) {
    const item = getCurrentUser()?.favorites?.[Number(favoriteItem.dataset.favoriteIndex)];
    const storyIndex = stories.findIndex(story => story.url === item?.url);
    if (storyIndex >= 0) {
      closeAccount();
      openReader(storyIndex, 0);
    }
    return;
  }

  const readButton = event.target.closest("[data-story-index][data-chapter-index]");
  if (readButton) openReader(Number(readButton.dataset.storyIndex), Number(readButton.dataset.chapterIndex));
});

readerClose.addEventListener("click", closeReader);
readerPrev.addEventListener("click", () => navigateChapter(-1));
readerNext.addEventListener("click", () => navigateChapter(1));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (!reader.hidden) closeReader();
    else if (!accountModal.hidden) closeAccount();
  }
});

const menuButton = document.querySelector("#menuButton");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", () => nav.classList.remove("open"));
