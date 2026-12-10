(() => {
  const root = document.querySelector(".email-library");
  if (!root) return;

  const libraryRoot = root.dataset.libraryRoot.replace(/\/$/, "");
  const search = document.querySelector("#email-library-search");
  const category = document.querySelector("#email-library-category");
  const items = document.querySelector("#email-library-items");
  const detail = document.querySelector("#email-library-detail");
  const status = document.querySelector("#email-library-status");
  let catalog;
  let selectedEntry;
  let viewport = "desktop";
  let theme = "light";

  const make = (tag, className = "", text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const makeLink = (path, text, className) => {
    const link = make("a", className, text);
    link.href = `${libraryRoot}/${path}`;
    return link;
  };

  const entryMatchesFilters = (entry) => {
    const query = search.value.trim().toLocaleLowerCase();
    const searchable = [entry.name, entry.description, entry.category, ...(entry.tags || [])]
      .join(" ")
      .toLocaleLowerCase();
    return (!query || searchable.includes(query)) &&
      (!category.value || entry.category === category.value);
  };

  const renderList = () => {
    const visibleEntries = catalog.entries.filter(entryMatchesFilters);
    items.replaceChildren();

    visibleEntries.forEach((entry) => {
      const listItem = make("li");
      const button = make("button", "email-library__item", entry.name);
      button.type = "button";
      button.setAttribute("aria-current", entry.id === selectedEntry.id ? "true" : "false");
      button.dataset.entryId = entry.id;
      button.addEventListener("click", () => selectEntry(entry));
      listItem.append(button);
      items.append(listItem);
    });

    status.textContent = `${visibleEntries.length} van ${catalog.entries.length} items`;
    if (!visibleEntries.length) {
      detail.replaceChildren(make("p", "email-library__loading", "Geen componenten gevonden."));
    } else if (
      !visibleEntries.some((entry) => entry.id === selectedEntry.id) ||
      !detail.querySelector(".email-library__preview")
    ) {
      selectEntry(visibleEntries.find((entry) => entry.id === selectedEntry.id) || visibleEntries[0]);
    }
  };

  const appendPairs = (parent, pairs) => {
    const list = make("dl", "email-library__metadata");
    pairs.forEach(([term, value]) => {
      list.append(make("dt", "", term));
      const description = make("dd");
      if (Array.isArray(value)) {
        description.textContent = value.length ? value.join(", ") : "Geen aanvullende informatie.";
      } else {
        description.textContent = value || "Niet beschikbaar.";
      }
      list.append(description);
    });
    parent.append(list);
  };

  const applyPreviewMode = (preview) => {
    const documentElement = preview.contentDocument?.documentElement;
    if (!documentElement) return;
    documentElement.dataset.previewMode = theme;
    if (theme === "dark") {
      documentElement.setAttribute("data-ogsb", "");
    } else {
      documentElement.removeAttribute("data-ogsb");
    }
  };

  const createPreview = (container, entry, variant) => {
    const controls = make("div", "email-library__preview-controls");
    const viewportLabel = make("label", "", "Viewport");
    viewportLabel.htmlFor = "email-library-viewport";
    const viewportSelect = make("select");
    viewportSelect.id = "email-library-viewport";
    [
      ["desktop", "Desktop · 640 px"],
      ["mobile", "Mobiel · 375 px"]
    ].forEach(([value, label]) => {
      const option = make("option", "", label);
      option.value = value;
      viewportSelect.append(option);
    });
    viewportSelect.value = viewport;

    const themeLabel = make("label", "", "Previewmodus");
    themeLabel.htmlFor = "email-library-theme";
    const themeSelect = make("select");
    themeSelect.id = "email-library-theme";
    [
      ["light", "Licht · browserpreview"],
      ["dark", "Donker · [data-ogsb]-simulatie"]
    ].forEach(([value, label]) => {
      const option = make("option", "", label);
      option.value = value;
      themeSelect.append(option);
    });
    themeSelect.value = theme;

    const preview = make("iframe", "email-library__frame");
    preview.title = `Browserpreview: ${entry.name}, ${variant.name}`;
    preview.loading = "lazy";
    preview.src = `${libraryRoot}/${variant.preview_path}`;

    const setViewport = () => {
      preview.style.width = `${viewport === "mobile" ? 375 : 640}px`;
    };
    viewportSelect.addEventListener("change", () => {
      viewport = viewportSelect.value;
      setViewport();
    });
    themeSelect.addEventListener("change", () => {
      theme = themeSelect.value;
      applyPreviewMode(preview);
    });
    preview.addEventListener("load", () => applyPreviewMode(preview));
    setViewport();

    const frameShell = make("div", "email-library__frame-shell");
    frameShell.append(preview);
    container.append(
      controls,
      frameShell,
      make("p", "email-library__small-note", "Lichtmodus is een browsergerichte kleurpreview. Donker activeert de bestaande [data-ogsb]-selectors. Geen van beide is een e-mailclientrendering.")
    );
    controls.append(viewportLabel, viewportSelect, themeLabel, themeSelect);
  };

  const selectEntry = (entry) => {
    selectedEntry = entry;
    items.querySelectorAll(".email-library__item").forEach((button) => {
      button.setAttribute("aria-current", button.dataset.entryId === entry.id ? "true" : "false");
    });
    const selectedVariant = entry.variants[0];
    detail.replaceChildren();

    const heading = make("h2", "", entry.name);
    const description = make("p", "email-library__description", entry.description);
    const label = entry.type === "template" ? "Starttemplate" : entry.category;
    const tags = (entry.tags || []).join(" · ");
    const categoryTag = make("p", "email-library__eyebrow", `${label}${tags ? ` · ${tags}` : ""}`);

    const previewSection = make("section", "email-library__preview");
    previewSection.append(make("h3", "", "Preview"));
    const variantLabel = make("label", "", "Variant");
    variantLabel.htmlFor = "email-library-variant";
    const variantSelect = make("select");
    variantSelect.id = "email-library-variant";
    entry.variants.forEach((variant) => {
      const option = make("option", "", variant.name);
      option.value = variant.id;
      variantSelect.append(option);
    });

    const sourceLink = makeLink(selectedVariant.download_path, "Download bron-HTML", "email-library__link");
    sourceLink.setAttribute("download", "");
    const previewLink = makeLink(selectedVariant.preview_path, "Open zelfstandige browserpreview", "email-library__link");
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    const links = make("div", "email-library__links");
    links.append(sourceLink, previewLink);

    const previewStage = make("div", "email-library__preview-stage");
    const code = make("code", "", "Broncode laden…");
    const codeBlock = make("pre");
    codeBlock.tabIndex = 0;
    codeBlock.append(code);
    const sourceDetails = make("details", "email-library__source");
    sourceDetails.append(make("summary", "", "Broncode bekijken"), codeBlock);

    const renderVariant = () => {
      const variant = entry.variants.find((candidate) => candidate.id === variantSelect.value);
      sourceLink.href = `${libraryRoot}/${variant.download_path}`;
      previewLink.href = `${libraryRoot}/${variant.preview_path}`;
      previewStage.replaceChildren();
      createPreview(previewStage, entry, variant);
      code.textContent = "Broncode laden…";

      fetch(sourceLink.href)
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.text();
        })
        .then((html) => {
          code.textContent = html;
        })
        .catch((error) => {
          code.textContent = `Broncode kon niet worden geladen (${error.message}). Gebruik de downloadlink.`;
        });
    };
    variantSelect.addEventListener("change", renderVariant);

    const metadata = make("section", "email-library__documentation");
    metadata.append(make("h3", "", "Technische informatie"));
    appendPairs(metadata, [
      ["Clientcompatibiliteit", entry.client_compatibility?.status === "not_tested" ? "Niet getest" : entry.client_compatibility?.status],
      ["Compatibiliteitstests", entry.client_compatibility?.tests || []],
      ["Toegankelijkheid", entry.accessibility?.status === "not_audited" ? "Niet geaudit" : entry.accessibility?.status],
      ["Toegankelijkheidsnotities", entry.accessibility?.notes || []],
      ["Fallbacks", (entry.fallbacks || []).map((fallback) => `${fallback.scenario}: ${fallback.behavior}`)],
      ["Documentatienotities", entry.notes || []]
    ]);

    previewSection.append(variantLabel, variantSelect, previewStage, links);
    detail.append(categoryTag, heading, description, previewSection, metadata, sourceDetails);
    renderVariant();
    window.history.replaceState(null, "", `#${entry.id}`);
  };

  const loadCatalog = async () => {
    try {
      const response = await fetch(`${libraryRoot}/catalog.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      catalog = await response.json();
      if (!Array.isArray(catalog.entries) || catalog.entries.length === 0) {
        throw new Error("de catalogus bevat geen items");
      }

      const provenance = document.querySelector("#email-library-provenance");
      const sourceLink = make("a", "", `Moby-Dick-bron · ${catalog.source_revision.slice(0, 12)}`);
      sourceLink.href = `${catalog.source_repository}/tree/${catalog.source_revision}`;
      sourceLink.rel = "noopener";
      sourceLink.target = "_blank";
      const licenseLink = makeLink(catalog.license.download_path, catalog.license.name);
      const dirtyNotice = catalog.source_dirty ? " (bron bevatte lokale wijzigingen)" : "";
      provenance.textContent = `Bronrevisie: `;
      provenance.append(sourceLink, document.createTextNode(dirtyNotice), document.createTextNode(" · Licentie: "), licenseLink);

      const categories = [...new Set(catalog.entries.map((entry) => entry.category))]
        .sort((a, b) => a.localeCompare(b, "nl"));
      categories.forEach((name) => {
        const option = make("option", "", name);
        option.value = name;
        category.append(option);
      });

      selectedEntry = catalog.entries.find((entry) => entry.id === location.hash.slice(1)) || catalog.entries[0];
      search.addEventListener("input", renderList);
      category.addEventListener("change", renderList);
      renderList();
    } catch (error) {
      status.textContent = "Catalogus kon niet worden geladen.";
      detail.replaceChildren(make("p", "email-library__loading", `De metadata is niet beschikbaar (${error.message}).`));
    }
  };

  loadCatalog();
})();
