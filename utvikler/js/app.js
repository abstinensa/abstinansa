(function () {
  var THEME_KEY = "abstinensa-utvikler-theme";
  var themeButton = document.getElementById("theme-toggle");
  var themeMeta = document.getElementById("theme-color");
  var printButtons = [
    document.getElementById("print-cv"),
    document.getElementById("print-cv-hero"),
    document.getElementById("print-cv-bottom")
  ];
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll("#kompetanse-kort .card"));
  var status = document.getElementById("filter-status");

  var labels = {
    alle: "alle kompetansekort",
    backend: "Backend og API",
    frontend: "Frontend og dashbord",
    wordpress: "WordPress og WooCommerce",
    database: "Database og DevOps",
    fritid: "fritidsprosjekter"
  };

  function isDark() {
    var theme = document.documentElement.getAttribute("data-theme");
    if (theme === "dark") return true;
    if (theme === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function applyTheme(theme) {
    if (theme === "light" || theme === "dark") {
      document.documentElement.setAttribute("data-theme", theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    var dark = isDark();
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#121614" : "#f3efe6");
    if (themeButton) {
      themeButton.setAttribute("aria-label", dark ? "Bytt til lyst utseende" : "Bytt til mørkt utseende");
    }
  }

  function storedTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }

  applyTheme(storedTheme());

  if (themeButton) {
    themeButton.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      saveTheme(next);
      applyTheme(next);
    });
  }

  function printCv() {
    window.print();
  }

  printButtons.forEach(function (button) {
    if (button) button.addEventListener("click", printCv);
  });

  function setFilter(filter) {
    var visible = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
      var match = filter === "alle" || tags.indexOf(filter) !== -1;
      card.hidden = !match;
      card.classList.toggle("is-match", match && filter !== "alle");
      if (match) visible += 1;
    });

    chips.forEach(function (chip) {
      var active = chip.getAttribute("data-filter") === filter;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (status) {
      if (filter === "alle") {
        status.textContent = "Viser alle kompetansekort.";
      } else {
        status.textContent = "Viser " + visible + " kort for " + labels[filter] + ".";
      }
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      setFilter(chip.getAttribute("data-filter"));
    });
  });

  window.addEventListener("beforeprint", function () {
    document.documentElement.classList.add("is-printing");
  });
  window.addEventListener("afterprint", function () {
    document.documentElement.classList.remove("is-printing");
  });
})();
