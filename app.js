const STORAGE_KEY = "noteflix_items_v4";
let currentView = "home";
let activeSeriesId = null;
let activeEpisodeIndex = 0;

const starterItems = [
  {
    id: "1",
    type: "series",
    title: "Stranger Things",
    season: "S04",
    episode: "E07",
    status: "Watching",
    poster: "banners/sardarji3.png",
    video: "vedios/episode-07.mp4",
    trailer: "",
    body: "Cliffhanger in the Upside Down. Watch E08 next.",
    episodes: [
      {
        season: "S04",
        episode: "E07",
        video: "vedios/episode-07.mp4",
        notes: "Cliffhanger in the Upside Down. Watch E08 next."
      }
    ],
    updatedAt: Date.now() - 20000
  },
  {
    id: "3",
    type: "note",
    title: "Daily Study Notes",
    season: "",
    episode: "",
    status: "",
    poster: "",
    video: "",
    trailer: "",
    episodes: [],
    body: "1. Practice HTML & CSS layout\n2. Add episodes inside Web Series\n3. Export JSON backup",
    updatedAt: Date.now()
  }
];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeItem(item) {
  if (!item || typeof item !== "object") return null;
  if (item.type === "series") {
    item.trailer = item.trailer || "";
    if (!Array.isArray(item.episodes) || item.episodes.length === 0) {
      item.episodes = [
        {
          season: item.season || "S01",
          episode: item.episode || "E01",
          video: item.video || "",
          notes: item.body || ""
        }
      ];
    }
  } else {
    item.type = "note";
    item.trailer = "";
    item.episodes = [];
  }
  return item;
}

function loadItems() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const legacy = localStorage.getItem("noteflix_items_v3");
    if (legacy) {
      try {
        const parsedLegacy = JSON.parse(legacy);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
          const normalized = parsedLegacy.map(normalizeItem).filter(Boolean);
          if (normalized.length > 0) {
            saveItems(normalized);
            return normalized;
          }
        }
      } catch {}
    }
    const seeded = starterItems.map((i) => normalizeItem({ ...i }));
    saveItems(seeded);
    return seeded;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Stored data is not an array");
    }
    return parsed.map(normalizeItem).filter(Boolean);
  } catch {
    const seeded = starterItems.map((i) => normalizeItem({ ...i }));
    saveItems(seeded);
    return seeded;
  }
}

function saveItems(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function setView(view) {
  currentView = view;
  document.querySelectorAll("nav button").forEach((btn) => btn.classList.remove("active"));
  const map = { home: "nav-home", note: "nav-notes", series: "nav-series" };
  const targetBtn = document.getElementById(map[view]);
  if (targetBtn) targetBtn.classList.add("active");
  render();
}

function openModal(defaultType = "note", item = null) {
  document.getElementById("modal-backdrop").classList.add("open");
  document.getElementById("entry-id").value = item ? item.id : "";
  document.getElementById("entry-type").value = item ? item.type : defaultType;
  document.getElementById("entry-title").value = item ? item.title : "";
  document.getElementById("entry-season").value = item ? item.season || "" : "";
  document.getElementById("entry-episode").value = item ? item.episode || "" : "";
  document.getElementById("entry-status").value = item ? item.status || "Watching" : "Watching";
  document.getElementById("entry-poster").value = item ? item.poster || "" : "";
  document.getElementById("entry-video").value = item ? item.video || "" : "";
  document.getElementById("entry-trailer").value = item ? item.trailer || "" : "";
  document.getElementById("entry-body").value = item ? item.body || "" : "";
  document.getElementById("modal-title").textContent = item ? "Edit Series / Note" : "Add Entry";
  toggleSeriesFields();
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.remove("open");
}

function toggleSeriesFields() {
  const isSeries = document.getElementById("entry-type").value === "series";
  document.getElementById("series-fields").classList.toggle("active", isSeries);
  document.getElementById("media-fields").style.display = isSeries ? "block" : "none";
}

function saveEntry(e) {
  e.preventDefault();
  const items = loadItems();
  const id = document.getElementById("entry-id").value;
  const type = document.getElementById("entry-type").value;
  const title = document.getElementById("entry-title").value.trim();
  const season = type === "series" ? document.getElementById("entry-season").value.trim() || "S01" : "";
  const episode = type === "series" ? document.getElementById("entry-episode").value.trim() || "E01" : "";
  const status = type === "series" ? document.getElementById("entry-status").value : "";
  const poster = type === "series" ? document.getElementById("entry-poster").value.trim() : "";
  const video = type === "series" ? document.getElementById("entry-video").value.trim() : "";
  const trailer = type === "series" ? document.getElementById("entry-trailer").value.trim() : "";
  const body = document.getElementById("entry-body").value.trim();

  if (!title) return;

  if (id) {
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      const existing = normalizeItem(items[idx]);
      const updatedEpisodes =
        type === "series"
          ? existing.episodes.map((ep, i) =>
              i === 0 ? { ...ep, season, episode, video: video || ep.video, notes: body || ep.notes } : ep
            )
          : [];

      items[idx] = {
        ...existing,
        type,
        title,
        season,
        episode,
        status,
        poster,
        video,
        trailer,
        body,
        episodes: updatedEpisodes,
        updatedAt: Date.now()
      };
    }
  } else {
    items.unshift({
      id: String(Date.now()),
      type,
      title,
      season,
      episode,
      status,
      poster,
      video,
      trailer,
      body,
      episodes: type === "series" ? [{ season, episode, video, notes: body }] : [],
      updatedAt: Date.now()
    });
  }

  saveItems(items);
  closeModal();
  render();
}

function deleteEntry(id) {
  const items = loadItems().filter((i) => i.id !== id);
  saveItems(items);
  render();
}

function editEntry(id) {
  const item = loadItems().find((i) => i.id === id);
  if (item) openModal(item.type, item);
}

function buildVideoPlayerHtml(videoUrl, posterUrl) {
  if (!videoUrl) {
    return `
      <div class="video-placeholder">
        <p style="font-size: 1rem; color: #fff; margin-bottom: 6px;">No Video Attached for This Episode</p>
        <p style="font-size: 0.85rem;">Click <strong>Edit Details</strong> below to attach a video file path or YouTube URL.</p>
      </div>
    `;
  }

  const ytMatch = videoUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch && ytMatch[1]) {
    const embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
    return `<iframe src="${embedUrl}" title="Episode Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }

  return `<video controls autoplay poster="${escapeHtml(posterUrl || "")}" src="${escapeHtml(videoUrl)}">Your browser does not support the video tag.</video>`;
}

function openTrailerModal(seriesId) {
  const item = loadItems().find((i) => i.id === seriesId);
  if (!item) return;

  activeSeriesId = null;
  document.getElementById("episode-modal-backdrop").classList.add("open");
  document.getElementById("ep-modal-badge").textContent = "Official Trailer";
  document.getElementById("ep-modal-title").textContent = `${item.title} — Trailer`;
  document.getElementById("ep-modal-meta").textContent = [item.season, item.status].filter(Boolean).join(" • ");

  const switcher = document.getElementById("ep-switcher-bar");
  if (switcher) switcher.innerHTML = "";

  document.getElementById("ep-video-container").innerHTML = buildVideoPlayerHtml(item.trailer, item.poster);
  document.getElementById("ep-modal-notes").value = item.body || "";

  const editBtn = document.getElementById("ep-edit-btn");
  editBtn.textContent = "Edit Series";
  editBtn.onclick = () => {
    closeEpisodeModal();
    editEntry(item.id);
  };
}

function openEpisodeModal(id, epIndex = 0) {
  const rawItem = loadItems().find((i) => i.id === id);
  const item = normalizeItem(rawItem);
  if (!item) return;

  activeSeriesId = id;
  activeEpisodeIndex = Math.max(0, Math.min(epIndex, item.episodes.length - 1));
  const currentEp = item.episodes[activeEpisodeIndex] || { season: "S01", episode: "E01", video: "", notes: "" };

  document.getElementById("episode-modal-backdrop").classList.add("open");
  document.getElementById("ep-modal-badge").textContent = `${item.episodes.length} ${item.episodes.length === 1 ? "Episode" : "Episodes"}`;
  document.getElementById("ep-modal-title").textContent = item.title;
  document.getElementById("ep-modal-meta").textContent = `${currentEp.season} ${currentEp.episode} • ${item.status || "Watching"}`;

  let switcher = document.getElementById("ep-switcher-bar");
  if (!switcher) {
    switcher = document.createElement("div");
    switcher.id = "ep-switcher-bar";
    switcher.style.cssText = "display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px; align-items:center;";
    const videoBox = document.getElementById("ep-video-container");
    videoBox.parentNode.insertBefore(switcher, videoBox);
  }

  const epButtons = item.episodes
    .map(
      (ep, idx) => `
        <button type="button"
          class="small-btn ${idx === activeEpisodeIndex ? "view-ep" : ""}"
          onclick="openEpisodeModal('${escapeHtml(item.id)}', ${idx})">
          ${escapeHtml(ep.season)} ${escapeHtml(ep.episode)}
        </button>
      `
    )
    .join("");

  switcher.innerHTML = `
    ${epButtons}
    <button type="button" class="small-btn" style="border:1px dashed #666;" onclick="promptAddEpisode('${escapeHtml(item.id)}')">+ Add Episode</button>
  `;

  document.getElementById("ep-video-container").innerHTML = buildVideoPlayerHtml(currentEp.video, item.poster);
  document.getElementById("ep-modal-notes").value = currentEp.notes || "";

  const editBtn = document.getElementById("ep-edit-btn");
  editBtn.textContent = "Edit Details";
  editBtn.onclick = () => {
    closeEpisodeModal();
    editEntry(item.id);
  };
}

function closeEpisodeModal() {
  document.getElementById("episode-modal-backdrop").classList.remove("open");
  document.getElementById("ep-video-container").innerHTML = "";
  activeSeriesId = null;
}

function promptAddEpisode(seriesId) {
  const items = loadItems();
  const item = normalizeItem(items.find((i) => i.id === seriesId));
  if (!item) return;

  const nextNum = String(item.episodes.length + 1).padStart(2, "0");
  const season = prompt("Enter Season (e.g., S01):", item.season || "S01");
  if (season === null) return;

  const episode = prompt("Enter Episode (e.g., E02):", `E${nextNum}`);
  if (episode === null) return;

  const video = prompt("Enter Video URL or path (optional):", "") || "";

  item.episodes.push({
    season: season.trim() || "S01",
    episode: episode.trim() || `E${nextNum}`,
    video: video.trim(),
    notes: ""
  });
  item.season = season.trim() || item.season;
  item.episode = episode.trim() || item.episode;
  item.updatedAt = Date.now();

  saveItems(items);
  render();
  openEpisodeModal(seriesId, item.episodes.length - 1);
}

function saveEpisodeQuickNote() {
  if (!activeSeriesId) return;
  const items = loadItems();
  const item = items.find((i) => i.id === activeSeriesId);
  if (!item || !item.episodes[activeEpisodeIndex]) return;

  const updatedNote = document.getElementById("ep-modal-notes").value;
  item.episodes[activeEpisodeIndex].notes = updatedNote;
  if (activeEpisodeIndex === 0) {
    item.body = updatedNote;
  }
  item.updatedAt = Date.now();

  saveItems(items);
  render();
}

function markEpisodeCompleted() {
  if (!activeSeriesId) return;
  const items = loadItems();
  const item = items.find((i) => i.id === activeSeriesId);
  if (!item) return;

  item.status = "Completed";
  item.updatedAt = Date.now();
  saveItems(items);
  render();
  openEpisodeModal(activeSeriesId, activeEpisodeIndex);
}

function renderFeaturedBanner(items) {
  const banner = document.getElementById("featured-banner");
  if (!banner) return;

  const featured = items.find((i) => i.type === "series") || items[0];
  if (!featured) {
    banner.style.backgroundImage = "none";
    banner.innerHTML = `
      <div class="hero-scrim"></div>
      <div class="hero-tag">WELCOME TO NOTEFLIX</div>
      <h1>Your Personal Notes & Web Series Hub</h1>
      <p>Track episodes, attach local or YouTube videos, and keep study notes organized in one place.</p>
      <div class="hero-actions">
        <button class="btn" onclick="openModal('series')">+ Add Web Series</button>
        <button class="btn btn-secondary" onclick="openModal('note')">+ New Note</button>
      </div>
    `;
    return;
  }

  const posterUrl = (featured.poster || "").trim();
  const isSeries = featured.type === "series";
  const meta = isSeries
    ? [featured.season, featured.episode, featured.status].filter(Boolean).join(" • ")
    : "Featured Note";

  const bgImageHtml = posterUrl
    ? `<img class="hero-bg-img" src="${escapeHtml(posterUrl)}" alt="${escapeHtml(featured.title)} banner" onerror="this.remove()" />`
    : "";

  banner.style.backgroundImage = "none";
  banner.innerHTML = `
    ${bgImageHtml}
    <div class="hero-scrim"></div>
    <div class="hero-tag">${isSeries ? "FEATURED SERIES" : "FEATURED NOTE"}</div>
    <h1>${escapeHtml(featured.title)}</h1>
    <div class="hero-meta">${escapeHtml(meta)}</div>
    <p>${escapeHtml(featured.body || "No notes added yet.")}</p>
    <div class="hero-actions">
      ${
        isSeries
          ? `<button class="btn btn-play" onclick="openEpisodeModal('${escapeHtml(featured.id)}', 0)">▶ Watch & Notes</button>`
          : `<button class="btn btn-play" onclick="editEntry('${escapeHtml(featured.id)}')">✎ Open Note</button>`
      }
      ${
        isSeries
          ? `<button class="btn btn-trailer" onclick="openTrailerModal('${escapeHtml(featured.id)}')">🎬 Watch Trailer</button>`
          : ""
      }
      <button class="btn btn-secondary" onclick="editEntry('${escapeHtml(featured.id)}')">Edit Details</button>
    </div>
  `;
}

function renderCard(item) {
  const isSeries = item.type === "series";
  const meta = isSeries
    ? [item.season, item.episode, item.status].filter(Boolean).join(" • ")
    : new Date(item.updatedAt || Date.now()).toLocaleDateString();

  const posterImg = item.poster
    ? `<img class="card-cover" src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.style.display='none'" />`
    : `<div class="card-cover-fallback">${escapeHtml(item.title)}</div>`;

  const mediaHtml = isSeries
    ? `
      <div class="card-media-wrap" onclick="openEpisodeModal('${escapeHtml(item.id)}', 0)">
        ${posterImg}
        <span class="video-pill">${item.episodes.length} EP</span>
      </div>
    `
    : "";

  return `
    <article class="card">
      <div>
        ${mediaHtml}
        <div class="card-content">
          <span class="badge ${isSeries ? "series" : ""}">${isSeries ? "WEB SERIES" : "NOTE"}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <div class="meta">${escapeHtml(meta)}</div>
          <div class="preview">${escapeHtml(item.body || "No description.")}</div>
        </div>
      </div>
      <div class="card-actions">
        ${
          isSeries
            ? `<button class="small-btn view-ep" onclick="openEpisodeModal('${escapeHtml(item.id)}', 0)">Watch</button>`
            : `<button class="small-btn view-ep" onclick="editEntry('${escapeHtml(item.id)}')">Open</button>`
        }
        <div style="display:flex; gap:6px;">
          <button class="small-btn" onclick="editEntry('${escapeHtml(item.id)}')">Edit</button>
          <button class="small-btn delete" onclick="deleteEntry('${escapeHtml(item.id)}')">Delete</button>
        </div>
      </div>
    </article>
  `;
}

function renderRow(title, subtitle, items) {
  return `
    <section class="row-section">
      <div class="row-header">
        <h2>${escapeHtml(title)}</h2>
        <span>${escapeHtml(subtitle)}</span>
      </div>
      ${
        items.length
          ? `<div class="card-row">${items.map(renderCard).join("")}</div>`
          : `<div class="empty">No items found in this section.</div>`
      }
    </section>
  `;
}

function render() {
  const query = (document.getElementById("search-input")?.value || "").trim().toLowerCase();
  const allItems = loadItems();
  const banner = document.getElementById("featured-banner");

  if (banner) {
    banner.style.display = "";
    renderFeaturedBanner(allItems);
  }

  const filtered = query
    ? allItems.filter(
        (i) =>
          i.title.toLowerCase().includes(query) ||
          (i.body || "").toLowerCase().includes(query) ||
          (i.status || "").toLowerCase().includes(query)
      )
    : allItems;

  const seriesItems = filtered.filter((i) => i.type === "series");
  const noteItems = filtered.filter((i) => i.type === "note");
  const container = document.getElementById("app-content");

  if (!container) return;

  if (currentView === "series") {
    container.innerHTML = renderRow("Web Series", `${seriesItems.length} series`, seriesItems);
  } else if (currentView === "note") {
    container.innerHTML = renderRow("Notes", `${noteItems.length} notes`, noteItems);
  } else {
    container.innerHTML =
      renderRow("Continue Watching — Web Series", `${seriesItems.length} series`, seriesItems) +
      renderRow("My Study & Quick Notes", `${noteItems.length} notes`, noteItems);
  }
}

function exportJson() {
  const data = JSON.stringify(loadItems(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `noteflix-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed)) throw new Error("Invalid format");
      const normalized = parsed.map(normalizeItem).filter(Boolean);
      saveItems(normalized);
      render();
    } catch {
      alert("Invalid JSON backup file.");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

document.addEventListener("DOMContentLoaded", render);