const stories = [
  { title: "Amanecer de Hielo", genre: "Fantasía", chapter: "Cap. 42", status: "Nuevo", image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=85" },
  { title: "La Ciudad de Cristal", genre: "Misterio", chapter: "Cap. 18", status: "Popular", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=85" },
  { title: "Cazadora de Estrellas", genre: "Acción", chapter: "Cap. 76", status: "Nuevo", image: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=700&q=85" },
  { title: "Cartas al Amanecer", genre: "Romance", chapter: "Cap. 31", status: "Popular", image: "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&w=700&q=85" },
  { title: "Puerta del Abismo", genre: "Misterio", chapter: "Cap. 55", status: "Nuevo", image: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=700&q=85" },
  { title: "El Último Guardián", genre: "Acción", chapter: "Cap. 24", status: "Popular", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&q=85" },
  { title: "Reino Bajo la Lluvia", genre: "Fantasía", chapter: "Cap. 63", status: "Nuevo", image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=85" },
  { title: "Corazón de Papel", genre: "Romance", chapter: "Cap. 12", status: "Popular", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=85" }
];

const popularGrid = document.querySelector("#popularGrid");
const catalogGrid = document.querySelector("#catalogGrid");
const chapterList = document.querySelector("#chapterList");
const emptyState = document.querySelector("#emptyState");
const toast = document.querySelector("#toast");

function storyCard(story, index) {
  return `<article class="manga-card">
    <a class="cover" href="#" data-story="${story.title}" aria-label="Abrir ${story.title}">
      <img src="${story.image}" alt="Portada de ${story.title}" loading="lazy">
      <span class="badge">${story.status}</span>
      <span class="cover-title">${story.title}</span>
    </a>
    <div class="card-meta"><h3>${story.title}</h3><span>${story.genre}</span></div>
    <div class="card-footer"><span>${story.chapter}</span><button data-story="${story.title}" type="button">Leer ahora</button></div>
  </article>`;
}

function renderCatalog(items) {
  catalogGrid.innerHTML = items.map(storyCard).join("");
  emptyState.hidden = items.length > 0;
}

popularGrid.innerHTML = stories.slice(0, 4).map(storyCard).join("");
renderCatalog(stories);
chapterList.innerHTML = stories.slice(0, 6).map((story, index) => `<a class="chapter-item" href="#" data-story="${story.title}">
  <img src="${story.image}" alt="" loading="lazy">
  <span><strong>${story.title}</strong><span>${story.genre} · Hace ${index + 1} horas</span></span>
  <b>${story.chapter}</b>
</a>`).join("");

document.querySelector("#filters").addEventListener("click", (event) => {
  const button = event.target.closest(".filter");
  if (!button) return;
  document.querySelectorAll(".filter").forEach(item => item.classList.toggle("active", item === button));
  const filter = button.dataset.filter;
  renderCatalog(filter === "Todos" ? stories : stories.filter(story => story.genre === filter));
});

document.querySelector("#heroSearch").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = document.querySelector("#searchInput").value.trim().toLowerCase();
  document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
  renderCatalog(stories.filter(story => `${story.title} ${story.genre}`.toLowerCase().includes(query)));
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-story]");
  if (!link) return;
  event.preventEvent?.();
  event.preventDefault();
  toast.textContent = `Vista de demostración: ${link.dataset.story}`;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
});

const menuButton = document.querySelector("#menuButton");
const nav = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", () => nav.classList.remove("open"));
