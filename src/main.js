import "./style.css";

const DEFAULT_BASE = "https://tunnel.optgeo.org";
const DEFAULT_PREFIX = "martin";
const ENV_BASE = import.meta.env.VITE_MARTIN_BASE || "";
const ENV_PREFIX = import.meta.env.VITE_MARTIN_PREFIX || "";

const app = document.querySelector("#app");

app.innerHTML = `
  <header>
    <div>
      <h1>Waymarks</h1>
      <p>Human interface to Martin’s /catalog.</p>
    </div>
    <div class="controls">
      <div class="control">
        <label for="baseInput">Base URL</label>
        <input id="baseInput" type="text" placeholder="https://tunnel.optgeo.org" />
      </div>
      <div class="control">
        <label for="prefixInput">Prefix</label>
        <input id="prefixInput" type="text" placeholder="martin" />
      </div>
      <div class="control">
        <label for="searchInput">Search</label>
        <input id="searchInput" type="text" placeholder="id / name / description" />
      </div>
      <div class="control">
        <label for="typeFilter">Type</label>
        <select id="typeFilter">
          <option value="all">All</option>
          <option value="vector">Vector</option>
          <option value="raster">Raster</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div class="control">
        <label>&nbsp;</label>
        <button id="reloadBtn">Reload</button>
      </div>
    </div>
    <div class="status" id="statusLine">Idle</div>
  </header>
  <main>
    <section>
      <h2>Tiles</h2>
      <div id="tilesGrid" class="grid"></div>
    </section>
    <section>
      <h2>Styles</h2>
      <div id="stylesGrid" class="grid"></div>
    </section>
  </main>
  <footer>Waymarks · controlled visibility for distributed tiles</footer>
`;

const baseInput = document.querySelector("#baseInput");
const prefixInput = document.querySelector("#prefixInput");
const searchInput = document.querySelector("#searchInput");
const typeFilter = document.querySelector("#typeFilter");
const reloadBtn = document.querySelector("#reloadBtn");
const statusLine = document.querySelector("#statusLine");
const tilesGrid = document.querySelector("#tilesGrid");
const stylesGrid = document.querySelector("#stylesGrid");

const storedBase = localStorage.getItem("waymarks.base") || ENV_BASE || DEFAULT_BASE;
const storedPrefix = localStorage.getItem("waymarks.prefix") || ENV_PREFIX || DEFAULT_PREFIX;

const readHashParams = () => {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return {};
  const params = new URLSearchParams(raw);
  return {
    base: params.get("base_url") || "",
    prefix: params.get("prefix") || "",
    search: params.get("search") || "",
    type: params.get("type") || ""
  };
};

const writeHashParams = ({ base, prefix, search, type }) => {
  const params = new URLSearchParams();
  if (base) params.set("base_url", base);
  if (prefix) params.set("prefix", prefix);
  if (search) params.set("search", search);
  if (type) params.set("type", type);
  const next = params.toString();
  window.location.hash = next ? `#${next}` : "";
};

const hashParams = readHashParams();
baseInput.value = hashParams.base || storedBase;
prefixInput.value = hashParams.prefix || storedPrefix;
searchInput.value = hashParams.search || "";
typeFilter.value = hashParams.type || "all";

const classifyType = (contentType = "") => {
  const ct = contentType.toLowerCase();
  if (ct.includes("application/x-protobuf")) return "vector";
  if (ct.startsWith("image/")) return "raster";
  return "other";
};

const buildUrl = (base, prefix, path) => {
  const trimmedBase = base.replace(/\/$/, "");
  const trimmedPrefix = prefix.replace(/^\//, "").replace(/\/$/, "");
  const trimmedPath = path.replace(/^\//, "");
  if (!trimmedPrefix) return `${trimmedBase}/${trimmedPath}`;
  return `${trimmedBase}/${trimmedPrefix}/${trimmedPath}`;
};

const tilejsonUrl = (base, prefix, id) => buildUrl(base, prefix, id);
const tileTemplateUrl = (base, prefix, id) => buildUrl(base, prefix, `${id}/{z}/{x}/{y}`);
const styleUrl = (base, prefix, id) => buildUrl(base, prefix, `style/${id}`);

const renderAttribution = (container, html) => {
  container.innerHTML = "";
  if (!html) {
    container.textContent = "—";
    return;
  }
  try {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const fragment = document.createDocumentFragment();
    parsed.body.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        fragment.appendChild(document.createTextNode(node.textContent));
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "A") {
        const link = document.createElement("a");
        link.textContent = node.textContent || node.getAttribute("href") || "link";
        const href = node.getAttribute("href");
        if (href) link.href = href;
        link.target = "_blank";
        link.rel = "noopener";
        fragment.appendChild(link);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        fragment.appendChild(document.createTextNode(node.textContent));
      }
    });
    container.appendChild(fragment);
  } catch {
    container.textContent = html;
  }
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    prompt("Copy to clipboard:", text);
    return false;
  }
};

const setStatus = (message, type = "") => {
  statusLine.textContent = message;
  statusLine.className = `status ${type}`.trim();
};

const renderTiles = (tiles, base, prefix) => {
  tilesGrid.innerHTML = "";
  if (!tiles.length) {
    tilesGrid.innerHTML = `<div class="empty">No tiles found.</div>`;
    return;
  }

  tiles.forEach(({ id, data }) => {
    const card = document.createElement("article");
    card.className = "card compact";

    const tjson = tilejsonUrl(base, prefix, id);
    const template = tileTemplateUrl(base, prefix, id);
    const contentType = data.content_type || "";
    const typeLabel = classifyType(contentType);

    const header = document.createElement("div");
    header.className = "card-header";
    const title = document.createElement("h3");
    title.textContent = id;
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = typeLabel;
    header.append(title, tag);

    const tilejsonActions = document.createElement("div");
    tilejsonActions.className = "copy-row";
    const copyTileJson = document.createElement("button");
    copyTileJson.className = "secondary";
    copyTileJson.textContent = "Copy TileJSON URL";
    copyTileJson.addEventListener("click", () => copyText(tjson));
    tilejsonActions.append(copyTileJson);

    const templateActions = document.createElement("div");
    templateActions.className = "copy-row";
    const copyTemplate = document.createElement("button");
    copyTemplate.className = "secondary";
    copyTemplate.textContent = "Copy Template";
    copyTemplate.addEventListener("click", () => copyText(template));
    templateActions.append(copyTemplate);

    card.append(header, tilejsonActions, templateActions);
    tilesGrid.appendChild(card);
  });
};

const renderStyles = (styles, base, prefix) => {
  stylesGrid.innerHTML = "";
  if (!styles.length) {
    stylesGrid.innerHTML = `<div class="empty">No styles found.</div>`;
    return;
  }

  styles.forEach(({ id, data }) => {
    const card = document.createElement("article");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = id;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.innerHTML = `
      <div><strong>Path</strong> ${data.path || "—"}</div>
    `;

    const styleEndpoint = styleUrl(base, prefix, id);
    const urlRow = document.createElement("div");
    urlRow.className = "url-row";
    urlRow.innerHTML = `
      <div class="meta"><strong>Style URL</strong></div>
      <code>${styleEndpoint}</code>
    `;

    const actions = document.createElement("div");
    actions.className = "copy-row";
    const copyBtn = document.createElement("button");
    copyBtn.className = "secondary";
    copyBtn.textContent = "Copy Style URL";
    copyBtn.addEventListener("click", () => copyText(styleEndpoint));
    const openBtn = document.createElement("a");
    openBtn.href = styleEndpoint;
    openBtn.target = "_blank";
    openBtn.rel = "noopener";
    openBtn.textContent = "Open";
    actions.append(copyBtn, openBtn);

    card.append(title, meta, urlRow, actions);
    stylesGrid.appendChild(card);
  });
};

let catalogCache = null;

const applyFilters = () => {
  if (!catalogCache) return;

  const base = baseInput.value.trim() || DEFAULT_BASE;
  const prefix = prefixInput.value.trim() || DEFAULT_PREFIX;
  const tiles = Object.entries(catalogCache.tiles || {}).map(([id, data]) => ({ id, data }));
  const styles = Object.entries(catalogCache.styles || {}).map(([id, data]) => ({ id, data }));

  const search = searchInput.value.trim().toLowerCase();
  const filter = typeFilter.value;

  const filteredTiles = tiles
    .filter(({ id, data }) => {
      if (!search) return true;
      return [id, data.name, data.description].some((value) =>
        (value || "").toLowerCase().includes(search)
      );
    })
    .filter(({ data }) => {
      if (filter === "all") return true;
      return classifyType(data.content_type) === filter;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const filteredStyles = styles
    .filter(({ id, data }) => {
      if (!search) return true;
      return [id, data.path].some((value) => (value || "").toLowerCase().includes(search));
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  renderTiles(filteredTiles, base, prefix);
  renderStyles(filteredStyles, base, prefix);
  setStatus(`Loaded ${filteredTiles.length} tiles, ${filteredStyles.length} styles`, "good");
  writeHashParams({
    base,
    prefix,
    search: searchInput.value.trim(),
    type: typeFilter.value
  });
};

const loadCatalog = async () => {
  const base = baseInput.value.trim() || DEFAULT_BASE;
  const prefix = prefixInput.value.trim() || DEFAULT_PREFIX;

  localStorage.setItem("waymarks.base", base);
  localStorage.setItem("waymarks.prefix", prefix);

  const catalogUrl = buildUrl(base, prefix, "catalog");
  setStatus(`Loading ${catalogUrl} ...`);

  try {
    const response = await fetch(catalogUrl, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    catalogCache = await response.json();
    applyFilters();
  } catch (error) {
    console.error(error);
    tilesGrid.innerHTML = `<div class="empty">Failed to load catalog.</div>`;
    stylesGrid.innerHTML = `<div class="empty">Failed to load catalog.</div>`;
    setStatus(`Failed to load catalog: ${error.message}`, "bad");
  }
};

reloadBtn.addEventListener("click", loadCatalog);
searchInput.addEventListener("input", applyFilters);
typeFilter.addEventListener("change", applyFilters);
baseInput.addEventListener("change", loadCatalog);
prefixInput.addEventListener("change", loadCatalog);

loadCatalog();
