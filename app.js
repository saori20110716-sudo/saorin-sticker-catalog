const typeLabels = {
  sticker: "スタンプ",
  animatedSticker: "動くスタンプ",
  popupSticker: "ポップアップスタンプ",
  emoji: "絵文字",
  theme: "着せかえ",
};

const typeOrder = ["すべて", ...Object.values(typeLabels)];
const globalCategories = ["すべて", "グローバル"];
const featuredCharacterIds = ["saorin", "onpu", "pumm", "saoru"];

const state = {
  category: "すべて",
  globalCategory: "すべて",
  type: "すべて",
  query: "",
};

const characterFilter = document.querySelector("#character-filter");
const globalFilters = document.querySelector("#global-filters");
const typeFilters = document.querySelector("#type-filters");
const characterGrid = document.querySelector("#character-grid");
const searchInput = document.querySelector("#search-input");
const resultCount = document.querySelector("#result-count");
const emptyState = document.querySelector("#empty-state");
const loadError = document.querySelector("#load-error");
const introStats = document.querySelector("#intro-stats");

function compareCharacters(left, right) {
  const orderFor = (character) => {
    if (character.id === "global-designs") {
      return featuredCharacterIds.length + 1;
    }

    const featuredIndex = featuredCharacterIds.indexOf(character.id);
    return featuredIndex === -1 ? featuredCharacterIds.length : featuredIndex;
  };

  return orderFor(left) - orderFor(right);
}

function makeFilter(container, label, active, onSelect) {
  const button = document.createElement("button");
  button.className = "filter-chip";
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", String(active));
  button.addEventListener("click", () => onSelect(label));
  container.append(button);
}

function renderFilters() {
  characterFilter.replaceChildren();
  globalFilters.replaceChildren();
  typeFilters.replaceChildren();

  const allCharacters = document.createElement("option");
  allCharacters.value = "すべて";
  allCharacters.textContent = "すべてのキャラクター";
  characterFilter.append(allCharacters);

  for (const character of [...window.catalogCharacters].sort(compareCharacters)) {
    const option = document.createElement("option");
    option.value = character.id;
    option.textContent = character.name;
    characterFilter.append(option);
  }
  characterFilter.value = state.category;

  for (const category of globalCategories) {
    makeFilter(globalFilters, category, category === state.globalCategory, (value) => {
      state.globalCategory = value;
      renderFilters();
      renderCharacters();
    });
  }

  for (const type of typeOrder) {
    makeFilter(typeFilters, type, type === state.type, (value) => {
      state.type = value;
      renderFilters();
      renderCharacters();
    });
  }
}

function isStoreUrl(url, type) {
  if (typeof url !== "string") {
    return false;
  }

  const stickerPattern = /^https:\/\/store\.line\.me\/stickershop\/product\/\d+\/ja\/?$/;
  const patterns = {
    sticker: stickerPattern,
    animatedSticker: stickerPattern,
    popupSticker: stickerPattern,
    emoji: /^https:\/\/store\.line\.me\/emojishop\/product\/[0-9a-f]{24}\/ja\/?$/i,
    theme: /^https:\/\/store\.line\.me\/themeshop\/product\/\d+\/ja\/?$/,
  };
  return patterns[type]?.test(url) === true;
}

function isLocalImage(path) {
  return typeof path === "string" && /^\.?\/?assets\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(path);
}

function getProductImageUrl(product) {
  if (product.type === "emoji") {
    return `https://stickershop.line-scdn.net/sticonshop/v1/product/${product.id}/iPhone/main.png?v=1`;
  }
  if (
    product.type === "sticker" ||
    product.type === "animatedSticker" ||
    product.type === "popupSticker"
  ) {
    return `https://stickershop.line-scdn.net/stickershop/v1/product/${product.id}/LINEStorePC/main.png?v=1`;
  }
  return null;
}

function createStoreAction(product) {
  if (product.verified && isStoreUrl(product.storeUrl, product.type)) {
    const link = document.createElement("a");
    link.className = "store-link";
    link.href = product.storeUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "販売ページへ";
    link.setAttribute("aria-label", `${product.title}をLINE STOREで見る`);
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    return link;
  }

  const status = document.createElement("span");
  status.className = "store-link-disabled";
  status.textContent = "販売ページ確認中";
  return status;
}

function createProductRow(product) {
  const item = document.createElement("li");
  item.className = "work-row";

  const imageUrl = getProductImageUrl(product);
  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "product-icon";
    image.src = imageUrl;
    image.alt = `${product.title}の商品画像`;
    image.loading = "lazy";
    image.decoding = "async";
    image.width = 48;
    image.height = 48;
    item.append(image);
  }

  const title = document.createElement("span");
  title.className = "work-title";
  title.textContent = product.title;
  item.append(title, createStoreAction(product));
  return item;
}

function createTypeGroup(type, products) {
  const section = document.createElement("section");
  section.className = "work-group";
  const heading = document.createElement("h4");
  heading.className = "work-group-title";
  heading.textContent = typeLabels[type];

  const list = document.createElement("ul");
  list.className = "work-list";
  for (const product of products) {
    list.append(createProductRow(product));
  }

  const count = document.createElement("span");
  count.className = "work-count";
  count.textContent = `${products.length}点`;
  heading.append(count);
  section.append(heading, list);
  return section;
}

function createCharacterCard(character, products) {
  const article = document.createElement("article");
  article.className = "character-card";

  const header = document.createElement("div");
  header.className = "character-header";

  const avatarImageUrl = isLocalImage(character.image)
    ? `./${character.image.replace(/^\.\//, "")}`
    : getProductImageUrl(products[0]);
  let avatar;
  if (avatarImageUrl) {
    avatar = document.createElement("img");
    avatar.className = "character-avatar character-avatar-image";
    avatar.src = avatarImageUrl;
    avatar.alt = character.name;
    avatar.loading = "lazy";
    avatar.decoding = "async";
    avatar.referrerPolicy = "no-referrer";
    avatar.width = 64;
    avatar.height = 64;
  } else {
    avatar = document.createElement("span");
    avatar.className = "character-avatar";
    avatar.textContent = character.mark;
    if (/^#[0-9a-f]{6}$/i.test(character.accent)) {
      avatar.style.setProperty("--character-accent", character.accent);
    }
    avatar.setAttribute("aria-hidden", "true");
  }

  const identity = document.createElement("div");
  identity.className = "character-identity";
  const name = document.createElement("h3");
  name.className = "character-name";
  name.textContent = character.name;
  const description = document.createElement("p");
  description.className = "character-description";
  description.textContent = character.description;
  identity.append(name, description);
  header.append(avatar, identity);

  const works = document.createElement("details");
  works.className = "character-works";
  const summary = document.createElement("summary");
  summary.className = "works-summary";
  summary.textContent = "関連作品を見る";
  const count = document.createElement("span");
  count.className = "work-count";
  count.textContent = `${products.length}点`;
  summary.append(count);
  works.append(summary);

  const groups = document.createElement("div");
  groups.className = "work-groups";
  for (const type of Object.keys(typeLabels)) {
    const items = products.filter((product) => product.type === type);
    if (items.length) {
      groups.append(createTypeGroup(type, items));
    }
  }

  works.append(groups);
  article.append(header, works);
  return article;
}

function matchesCategory(character) {
  return state.category === "すべて" || character.id === state.category;
}

function getMatchingProducts(character) {
  const query = state.query.trim().toLocaleLowerCase("ja");
  const profileText = [
    character.name,
    character.representative,
    character.description,
    character.category,
    ...(character.aliases ?? []),
  ]
    .join(" ")
    .toLocaleLowerCase("ja");
  const queryMatchesProfile = query && profileText.includes(query);

  return character.products.filter((product) => {
    const matchesType = state.type === "すべて" || typeLabels[product.type] === state.type;
    const matchesGlobal = state.globalCategory !== "グローバル" || product.global === true;
    const matchesQuery = !query || queryMatchesProfile || product.title.toLocaleLowerCase("ja").includes(query);
    return matchesType && matchesGlobal && matchesQuery;
  });
}

function renderIntroStats() {
  const products = window.catalogCharacters.flatMap((character) => character.products);
  const typeCounts = Object.entries(typeLabels)
    .map(([type, label]) => ({
      label,
      count: products.filter((product) => product.type === type).length,
    }))
    .filter(({ count }) => count > 0);

  const summary = document.createElement("p");
  summary.className = "intro-stats-summary";
  summary.textContent = `掲載作品 ${products.length}点・${typeCounts.length}種類`;

  const breakdown = document.createElement("ul");
  breakdown.className = "intro-type-breakdown";
  breakdown.setAttribute("aria-label", "商品タイプ別の掲載数");
  for (const { label, count } of typeCounts) {
    const item = document.createElement("li");
    item.textContent = `${label} ${count}点`;
    breakdown.append(item);
  }

  introStats.replaceChildren(summary, breakdown);
}

function renderCharacters() {
  const characters = window.catalogCharacters
    .filter(matchesCategory)
    .map((character) => ({ character, products: getMatchingProducts(character) }))
    .filter(({ products }) => products.length > 0)
    .sort((left, right) => compareCharacters(left.character, right.character));

  const cards = document.createElement("div");
  cards.className = "character-list";
  let visibleProductCount = 0;
  const visibleProductTypes = new Set();
  for (const { character, products } of characters) {
    visibleProductCount += products.length;
    for (const product of products) {
      visibleProductTypes.add(product.type);
    }
    cards.append(createCharacterCard(character, products));
  }

  characterGrid.replaceChildren(cards);
  resultCount.textContent = `${characters.length} GROUPS · ${visibleProductCount} ITEMS · ${visibleProductTypes.size} TYPES`;
  emptyState.hidden = characters.length !== 0;
}

function validateCatalog(data) {
  if (!Array.isArray(data)) {
    throw new Error("Character data must be an array");
  }

  for (const [index, character] of data.entries()) {
    if (
      !character ||
      typeof character.id !== "string" ||
      typeof character.name !== "string" ||
      typeof character.description !== "string" ||
      typeof character.category !== "string" ||
      !Array.isArray(character.products) ||
      (character.aliases !== undefined &&
        (!Array.isArray(character.aliases) || character.aliases.some((alias) => typeof alias !== "string"))) ||
      (character.image !== undefined && !isLocalImage(character.image))
    ) {
      throw new Error(`Character ${index + 1} has invalid or missing fields`);
    }

    for (const product of character.products) {
      if (
        typeof product.title !== "string" ||
        !typeLabels[product.type] ||
        typeof product.verified !== "boolean" ||
        !(product.storeUrl === null || isStoreUrl(product.storeUrl, product.type)) ||
        (product.global !== undefined && typeof product.global !== "boolean")
      ) {
        throw new Error(`A product in ${character.name} has invalid or missing fields`);
      }
    }
  }

  return data;
}

async function startCatalog() {
  try {
    const response = await fetch("./characters.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Character request failed with status ${response.status}`);
    }

    window.catalogCharacters = validateCatalog(await response.json());
    renderIntroStats();
    renderFilters();
    renderCharacters();
  } catch (error) {
    console.error("Could not load the character catalog.", error);
    characterGrid.replaceChildren();
    resultCount.textContent = "";
    loadError.hidden = false;
  }
}

searchInput.addEventListener("input", () => {
  state.query = searchInput.value;
  renderCharacters();
});

characterFilter.addEventListener("change", () => {
  state.category = characterFilter.value;
  renderCharacters();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

startCatalog();
