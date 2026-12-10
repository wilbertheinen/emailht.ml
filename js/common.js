document.addEventListener("DOMContentLoaded", function() {
  'use strict';

  var html = document.querySelector('html'),
    body = document.querySelector('body'),
    menuToggle = document.querySelector(".hamburger"),
    menuList = document.querySelector(".main-nav"),
    searchOpenIcon = document.querySelector(".icon__search"),
    searchCloseIcon = document.querySelector(".icon__search__close"),
    searchOverlay = document.querySelector(".search__overlay"),
    searchInput = document.querySelector(".search__text"),
    search = document.querySelector(".search"),
    toggleTheme = document.querySelector(".toggle-theme"),
    btnScrollToTop = document.querySelector(".top");


  /* =======================================================
  // Menu + Search + Theme Switcher
  ======================================================= */
  menuToggle.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  searchOpenIcon.addEventListener("click", () => {
    searchOpen();
  });

  searchCloseIcon.addEventListener("click", () => search.close());
  searchOverlay.addEventListener("click", () => search.close());

  function setMenu(open) {
    menuToggle.classList.toggle("is-open", open);
    menuList.classList.toggle("is-visible", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  function searchOpen() {
    setMenu(false);
    search.showModal();
    searchOpenIcon.setAttribute("aria-expanded", "true");
    body.classList.add("search-is-visible");
    searchInput.focus();
  }

  search.addEventListener("close", () => {
    searchOpenIcon.setAttribute("aria-expanded", "false");
    body.classList.remove("search-is-visible");
    const trigger = menuToggle.getClientRects().length ? menuToggle : searchOpenIcon;
    trigger.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !search.open && menuToggle.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      setMenu(false);
      menuToggle.focus();
    }
  });

  // Theme Switcher
  if (toggleTheme) {
    toggleTheme.setAttribute("aria-pressed", String(html.classList.contains("dark-mode")));
    toggleTheme.addEventListener("click", () => {
      darkMode();
    });
  };

  function darkMode() {
    const dark = html.classList.toggle("dark-mode");
    html.toggleAttribute("dark", dark);
    toggleTheme.setAttribute("aria-pressed", String(dark));
    if (dark) {
      localStorage.setItem("theme", "dark");
    } else {
      localStorage.removeItem("theme");
    }
  };


  // =====================
  // Simple Jekyll Search
  // =====================
  const searchResults = document.querySelector("#js-results-container");
  const searchStatus = document.querySelector("#site-search-status");
  new MutationObserver(() => {
    const count = searchResults.querySelectorAll(".search-results__link").length;
    searchStatus.textContent = searchInput.value.trim()
      ? (count === 1 ? "1 resultaat gevonden." : `${count} resultaten gevonden.`)
      : "";
  }).observe(searchResults, { childList: true });

  SimpleJekyllSearch({
    searchInput,
    resultsContainer: searchResults,
    json: "/search.json",
    searchResultTemplate: '<a href="{url}" class="search-results__item search-results__link"><span class="search-results__image" style="background-image: url({image})" aria-hidden="true"></span><span><time class="search-results-date">{date}</time><span class="search-results-title">{title}</span></span></a>',
    noResultsText: '<p class="no-results">Geen resultaten gevonden.</p>'
  });


  /* ================================================================
  // Stop Animations During Window Resizing and Switching Theme Modes
  ================================================================ */
  let disableTransition;

  if (toggleTheme) {
    toggleTheme.addEventListener("click", () => {
      stopAnimation();
    });

    window.addEventListener("resize", () => {
      stopAnimation();
    });

    function stopAnimation() {
      document.body.classList.add("disable-animation");
      clearTimeout(disableTransition);
      disableTransition = setTimeout(() => {
        document.body.classList.remove("disable-animation");
      }, 100);
    }
  }


  /* =======================
  // Responsive Videos
  ======================= */
  reframe(".post__content iframe:not(.reframe-off), .page__content iframe:not(.reframe-off)");


  /* =======================
  // LazyLoad Images
  ======================= */
  var lazyLoadInstance = new LazyLoad({
    elements_selector: ".lazy"
  })


  /* =======================
  // Zoom Image
  ======================= */
  const lightense = document.querySelector(".page__content img, .post__content img, .gallery__image img"),
  imageLink = document.querySelectorAll(".page__content a img, .post__content a img, .gallery__image a img");

  if (imageLink) {
    for (var i = 0; i < imageLink.length; i++) imageLink[i].parentNode.classList.add("image-link");
    for (var i = 0; i < imageLink.length; i++) imageLink[i].classList.add("no-lightense");
  }

  if (lightense) {
    Lightense(".page__content img:not(.no-lightense), .post__content img:not(.no-lightense), .gallery__image img:not(.no-lightense)", {
    padding: 60,
    offset: 30
    });
  }


  /* =======================
  // Copy Code Button
  ======================= */
  document.querySelectorAll('.post__content pre.highlight, .page__content pre.highlight')
  .forEach(function (pre) {
    const button = document.createElement('button');
    const copyText = 'Copy';
    button.type = 'button';
    button.ariaLabel = 'Copy code to clipboard';
    button.innerText = copyText;
    button.addEventListener('click', function () {
      let code = pre.querySelector('code').innerText;
      try {
        code = code.trimEnd();
      } catch (e) {
        code = code.trim();
      }
      navigator.clipboard.writeText(code);
      button.innerText = 'Copied!';
      setTimeout(function () {
        button.blur();
        button.innerText = copyText;
      }, 2e3);
    });
    pre.appendChild(button);
  });


  /* =======================
  // Scroll Top Button
  ======================= */
  window.addEventListener("scroll", function () {
    window.scrollY > window.innerHeight ? btnScrollToTop.classList.add("is-active") : btnScrollToTop.classList.remove("is-active");
  });

  btnScrollToTop.addEventListener("click", function () {
    if (window.scrollY != 0) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "smooth"
      })
    }
  });

});
