let stories = [];
let filteredStories = [];
let visibleCount = 24;

const popularGrid = document.querySelector("#popularGrid");
const catalogGrid = document.querySelector("#catalogGrid");
const chapterList = document.querySelector("#chapterList");
const emptyState = document.querySelector("#emptyState");
const loadMoreButton = document.querySelector("#loadMore");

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

function storyCard(story) {
  const chapterCount = story.chapters?.length || 0;
  const firstChapter = story.chapters?.[0];
  const readUrl = firstChapter?.url || story.url;
  return `<article class="manga-card">
    <a class="cover" href="${escapeHtml(story.url)}" target="_blank" rel="noopener" aria-label="Abrir ${escapeHtml(story.title)}">
      <img src="${escapeHtml(story.image)}" alt="Portada de ${escapeHtml(story.title)}" loading="lazy">
      <span class="badge">${chapterCount ? `${chapterCount} capítulos` : "Sin capítulos"}</span>
      <span class="cover-title">${escapeHtml(story.title)}</span>
    </a>
    <div class="card-meta"><h3>${escapeHtml(story.title)}</h3><span>Catalogado</span></div>
    <div class="card-footer"><span>${chapterCount ? `${chapterCount} disponibles` : "Ver historia"}</span><a href="${escapeHtml(readUrl)}" target="_blank" rel="noopener">Leer ahora</a></div>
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
  const recent = stories.flatMap(story => story.chapters.map(chapter => ({ ...chapter, story })));
  chapterList.innerHTML = recent.slice(0, 12).map(chapter => `<a class="chapter-item" href="${escapeHtml(chapter.url)}" target="_blank" rel="noopener">
    <img src="${escapeHtml(chapter.story.image)}" alt="" loading="lazy">
    <span><strong>${escapeHtml(chapter.story.title)}</strong><span>${escapeHtml(chapter.title)}</span></span>
    <b>Leer</b>
  </a>`).join("");
}

function applyFilter(filter) {
  visibleCount = 24;
  if (filter === "Con capítulos") {
    filteredStories = stories.filter(story => story.chapters?.length);
  } else if (filter === "Sin capítulos") {
    filteredStories = stories.filter(story => !story.chapters?.length);
  } else {
    filteredStories = stories;
  }
  renderCatalog(filteredStories);
}

fetch("catalog.json")
  .then(response => {
    if (!response.ok) throw new Error("No se pudo cargar el catálogo");
    return response.json();
  })
  .then(catalog => {
    stories = catalog.map(story => ({
      ...story,
      title: decodeHtml(story.title),
      chapters: (story.chapters || []).map(chapter => ({ ...chapter, title: decodeHtml(chapter.title) }))
    }));
    filteredStories = stories;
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

const menuButton = document.querySelector("#menuButton");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", () => nav.classList.remove("open"));
