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
let activeStory = null;
let activeChapterIndex = -1;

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
  const storyIndex = stories.indexOf(story);
  return `<article class="manga-card">
    <button class="cover" type="button" data-story-index="${storyIndex}" data-chapter-index="0" aria-label="Leer ${escapeHtml(story.title)}">
      <img src="${escapeHtml(story.image)}" alt="Portada de ${escapeHtml(story.title)}" loading="lazy">
      <span class="badge">${chapterCount ? `${chapterCount} capítulos` : "Sin capítulos"}</span>
      <span class="cover-title">${escapeHtml(story.title)}</span>
    </button>
    <div class="card-meta"><h3>${escapeHtml(story.title)}</h3><span>Catalogado</span></div>
    <div class="card-footer"><span>${chapterCount ? `${chapterCount} disponibles` : "Ver historia"}</span><button data-story-index="${storyIndex}" data-chapter-index="0" type="button">Leer ahora</button></div>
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
  })));
  chapterList.innerHTML = recent.slice(0, 12).map(chapter => `<button class="chapter-item" type="button" data-story-index="${chapter.storyIndex}" data-chapter-index="${chapter.chapterIndex}">
    <img src="${escapeHtml(chapter.story.image)}" alt="" loading="lazy">
    <span><strong>${escapeHtml(chapter.story.title)}</strong><span>${escapeHtml(chapter.title)}</span></span>
    <b>Leer</b>
  </button>`).join("");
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

document.addEventListener("click", event => {
  const readButton = event.target.closest("[data-story-index][data-chapter-index]");
  if (!readButton) return;
  openReader(Number(readButton.dataset.storyIndex), Number(readButton.dataset.chapterIndex));
});

readerClose.addEventListener("click", closeReader);
readerPrev.addEventListener("click", () => navigateChapter(-1));
readerNext.addEventListener("click", () => navigateChapter(1));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !reader.hidden) closeReader();
});

const menuButton = document.querySelector("#menuButton");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", () => nav.classList.remove("open"));
