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

  const createPreview = (container, entry, variant, previewLink) => {
    const controls = make("div", "email-library__preview-controls");
    const viewportLabel = make("label", "", "Viewport");
    viewportLabel.htmlFor = "email-library-viewport";
    const viewportSelect = make("select");
    viewportSelect.id = "email-library-viewport";
    [
      ["desktop", "Desktop · 660 px"],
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
      ["light", "Light mode"],
      ["dark", "Dark mode"]
    ].forEach(([value, label]) => {
      const option = make("option", "", label);
      option.value = value;
      themeSelect.append(option);
    });
    themeSelect.value = theme;

    const frameShell = make("div", "email-library__frame-shell");
    let preview;

    const setViewport = () => {
      const selectedWidth = viewport === "mobile" ? 375 : 660;
      preview.style.width = `${selectedWidth}px`;
      preview.style.minWidth = `${viewport === "mobile" ? 375 : 640}px`;
    };
    const setTheme = () => {
      const path = theme === "dark" ? variant.dark_preview_path : variant.preview_path;
      const url = `${libraryRoot}/${path}`;
      preview = make("iframe", "email-library__frame reframe-off");
      preview.title = `Browserpreview: ${entry.name}, ${variant.name}`;
      preview.loading = "lazy";
      preview.setAttribute("sandbox", "");
      preview.referrerPolicy = "no-referrer";
      preview.src = url;
      previewLink.href = url;
      setViewport();
      frameShell.replaceChildren(preview);
    };
    viewportSelect.addEventListener("change", () => {
      viewport = viewportSelect.value;
      setViewport();
    });
    themeSelect.addEventListener("change", () => {
      theme = themeSelect.value;
      setTheme();
    });
    setTheme();
    container.append(controls, frameShell);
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

    const viewSwitch = make("div", "email-library__view-switch");
    viewSwitch.setAttribute("role", "tablist");
    viewSwitch.setAttribute("aria-label", "Weergave");
    const previewTab = make("button", "email-library__view-tab", "Preview");
    previewTab.type = "button";
    previewTab.id = "email-library-tab-preview";
    previewTab.setAttribute("role", "tab");
    previewTab.setAttribute("aria-selected", "true");
    previewTab.setAttribute("aria-controls", "email-library-panel-preview");
    previewTab.tabIndex = 0;
    const codeTab = make("button", "email-library__view-tab", "Code");
    codeTab.type = "button";
    codeTab.id = "email-library-tab-code";
    codeTab.setAttribute("role", "tab");
    codeTab.setAttribute("aria-selected", "false");
    codeTab.setAttribute("aria-controls", "email-library-panel-code");
    codeTab.tabIndex = -1;
    viewSwitch.append(previewTab, codeTab);

    const previewSection = make("section", "email-library__view-panel email-library__preview");
    previewSection.id = "email-library-panel-preview";
    previewSection.setAttribute("role", "tabpanel");
    previewSection.setAttribute("aria-labelledby", previewTab.id);
    previewSection.tabIndex = 0;
    const codeSection = make("section", "email-library__view-panel email-library__code-panel");
    codeSection.id = "email-library-panel-code";
    codeSection.setAttribute("role", "tabpanel");
    codeSection.setAttribute("aria-labelledby", codeTab.id);
    codeSection.tabIndex = 0;
    codeSection.hidden = true;

    const variantLabel = make("label", "", "Variant");
    variantLabel.htmlFor = "email-library-variant";
    const variantSelect = make("select");
    variantSelect.id = "email-library-variant";
    entry.variants.forEach((variant) => {
      const option = make("option", "", variant.name);
      option.value = variant.id;
      variantSelect.append(option);
    });

    const previewLink = makeLink(selectedVariant.preview_path, "Open zelfstandige browserpreview", "email-library__link");
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    const previewLinks = make("div", "email-library__links");
    previewLinks.append(previewLink);

    const previewStage = make("div", "email-library__preview-stage");
    let highlightPath = `${libraryRoot}/${selectedVariant.highlight_path}`;
    const code = make("code", "", "Selecteer Code om de HTML-bron te laden.");
    const codeBlock = make("pre", "highlight email-library__code");
    codeBlock.tabIndex = 0;
    const copyButton = make("button", "", "Copy");
    copyButton.type = "button";
    copyButton.setAttribute("aria-label", "Copy code to clipboard");
    copyButton.disabled = true;
    codeBlock.append(code, copyButton);
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.trimEnd());
        copyButton.textContent = "Copied!";
        copyButton.setAttribute("aria-label", "Code copied to clipboard");
        window.setTimeout(() => {
          copyButton.textContent = "Copy";
          copyButton.setAttribute("aria-label", "Copy code to clipboard");
        }, 2000);
      } catch (error) {
        copyButton.textContent = "Copy failed";
        copyButton.setAttribute("aria-label", `Copy failed: ${error.message}`);
      }
    });
    codeSection.append(codeBlock);

    let sourceRequest = 0;
    const loadSource = () => {
      const requestId = ++sourceRequest;
      code.textContent = "Broncode laden…";
      copyButton.disabled = true;
      fetch(highlightPath)
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.text();
        })
        .then((highlightedHtml) => {
          if (requestId === sourceRequest) {
            const template = document.createElement("template");
            template.innerHTML = highlightedHtml;
            const tokens = [...template.content.childNodes].map((node) => {
              if (node.nodeName === "SPAN" && /^[a-z0-9]+$/i.test(node.className)) {
                return make("span", node.className, node.textContent);
              }
              return document.createTextNode(node.textContent);
            });
            code.replaceChildren(...tokens);
            copyButton.disabled = false;
          }
        })
        .catch((error) => {
          if (requestId === sourceRequest) {
            code.textContent = `Broncode kon niet worden geladen (${error.message}).`;
          }
        });
    };

    const activateTab = (tab) => {
      const showCode = tab === codeTab;
      previewTab.setAttribute("aria-selected", String(!showCode));
      previewTab.tabIndex = showCode ? -1 : 0;
      codeTab.setAttribute("aria-selected", String(showCode));
      codeTab.tabIndex = showCode ? 0 : -1;
      previewSection.hidden = showCode;
      codeSection.hidden = !showCode;
      if (showCode && code.textContent === "Selecteer Code om de HTML-bron te laden.") loadSource();
    };

    [previewTab, codeTab].forEach((tab, index, tabs) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (event) => {
        let nextTab;
        if (event.key === "ArrowRight") nextTab = tabs[(index + 1) % tabs.length];
        if (event.key === "ArrowLeft") nextTab = tabs[(index + tabs.length - 1) % tabs.length];
        if (event.key === "Home") nextTab = tabs[0];
        if (event.key === "End") nextTab = tabs[tabs.length - 1];
        if (!nextTab) return;
        event.preventDefault();
        nextTab.focus();
        activateTab(nextTab);
      });
    });

    const renderVariant = () => {
      const variant = entry.variants.find((candidate) => candidate.id === variantSelect.value);
      highlightPath = `${libraryRoot}/${variant.highlight_path}`;
      previewStage.replaceChildren();
      createPreview(previewStage, entry, variant, previewLink);
      sourceRequest += 1;
      code.textContent = "Selecteer Code om de HTML-bron te laden.";
      if (!codeSection.hidden) loadSource();
    };
    variantSelect.addEventListener("change", renderVariant);

    previewSection.append(variantLabel, variantSelect, previewStage, previewLinks);
    detail.append(heading, description, viewSwitch, previewSection, codeSection);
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
      const licenseLink = makeLink(catalog.license.download_path, catalog.license.name);
      provenance.textContent = "Licentie: ";
      provenance.append(licenseLink);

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
