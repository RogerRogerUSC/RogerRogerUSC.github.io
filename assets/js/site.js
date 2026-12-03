(function () {
  function copyText(text, trigger) {
    var feedback = trigger.parentElement && trigger.parentElement.querySelector(".copy-feedback");

    function markCopied() {
      if (feedback) {
        feedback.textContent = "Copied!";
        feedback.classList.add("is-visible");
        window.clearTimeout(trigger._copyTimer);
        trigger._copyTimer = window.setTimeout(function () {
          feedback.classList.remove("is-visible");
        }, 1800);
        return;
      }

      if (trigger.querySelector(".bibtex-copied-label")) {
        trigger.classList.add("is-copied");
        window.clearTimeout(trigger._copyTimer);
        trigger._copyTimer = window.setTimeout(function () {
          trigger.classList.remove("is-copied");
        }, 1800);
        return;
      }

      var originalLabel = trigger.getAttribute("data-label") || trigger.textContent;
      trigger.setAttribute("data-label", originalLabel);
      trigger.textContent = "Copied!";
      trigger.classList.add("is-copied");
      window.clearTimeout(trigger._copyTimer);
      trigger._copyTimer = window.setTimeout(function () {
        trigger.textContent = originalLabel;
        trigger.classList.remove("is-copied");
      }, 1800);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      var textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        markCopied();
      } finally {
        textarea.remove();
      }
    }
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-text]").forEach(function (button) {
      button.addEventListener("click", function () {
        copyText(button.getAttribute("data-copy-text"), button);
      });
    });

    document.querySelectorAll(".bibtex-copy-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        var item = button.closest("li");
        var tpl = item && item.querySelector(".bibtex-data");
        if (tpl) {
          copyText(tpl.content.textContent.trim(), button);
        }
      });
    });
  }

  function initNewsToggle() {
    var newsList = document.getElementById("news-list");
    var toggleBtn = document.getElementById("show-more-news");
    if (!newsList || !toggleBtn) {
      return;
    }

    var newsItems = newsList.children;
    var visibleNewsCount = 10;
    if (newsItems.length <= visibleNewsCount) {
      return;
    }

    var hiddenCount = newsItems.length - visibleNewsCount;
    var isExpanded = false;

    function renderState() {
      for (var i = visibleNewsCount; i < newsItems.length; i += 1) {
        newsItems[i].classList.toggle("is-hidden", !isExpanded);
      }
      toggleBtn.textContent = isExpanded ? "Show less" : "Show more (" + hiddenCount + ")";
      toggleBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
    }

    renderState();
    toggleBtn.classList.add("is-visible");
    toggleBtn.addEventListener("click", function (event) {
      event.preventDefault();
      isExpanded = !isExpanded;
      renderState();
    });
  }

  function initPublicationLabels() {
    var prefixes = {
      "journal-papers": "J",
      "conference-papers": "C",
      "preprint-papers": "P",
      "workshop-papers": "W"
    };

    Object.entries(prefixes).forEach(function (entry) {
      var className = entry[0];
      var prefix = entry[1];

      document.querySelectorAll("." + className).forEach(function (list) {
        var items = list.querySelectorAll(":scope > li");
        var total = items.length;

        items.forEach(function (item, index) {
          item.setAttribute("data-label", prefix + (total - index) + ".");
        });
      });
    });
  }

  function initPublicationFilters() {
    var filterBar = document.querySelector(".pub-filters");
    if (!filterBar) {
      return;
    }

    var buttons = filterBar.querySelectorAll(".filter-btn[data-filter]");
    var sections = document.querySelectorAll(".pub-section[data-category]");

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        var filter = button.getAttribute("data-filter");

        buttons.forEach(function (btn) {
          var active = btn === button;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });

        sections.forEach(function (section) {
          var match = filter === "all" || section.getAttribute("data-category") === filter;
          section.classList.toggle("is-hidden", !match);
        });
      });
    });
  }

  function initLightbox() {
    var figureImages = document.querySelectorAll(".research-figure img");
    if (!figureImages.length) {
      return;
    }

    var overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Figure preview");

    var dialog = document.createElement("div");
    dialog.className = "lightbox-dialog";

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lightbox-close";
    closeBtn.setAttribute("aria-label", "Close preview");
    closeBtn.textContent = "\u00d7";

    var img = document.createElement("img");
    img.className = "lightbox-img";

    var caption = document.createElement("p");
    caption.className = "lightbox-caption";

    dialog.appendChild(closeBtn);
    dialog.appendChild(img);
    dialog.appendChild(caption);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    function closeLightbox() {
      overlay.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    figureImages.forEach(function (figureImg) {
      figureImg.addEventListener("click", function () {
        var figure = figureImg.closest("figure");
        var figCaption = figure && figure.querySelector("figcaption");
        img.src = figureImg.src;
        img.alt = figureImg.alt || "";
        caption.textContent = figCaption
          ? figCaption.textContent.replace(/\s*\(Click to zoom\)\s*$/, "")
          : "";
        overlay.classList.add("is-open");
        document.body.style.overflow = "hidden";
      });
    });

    closeBtn.addEventListener("click", closeLightbox);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) {
        closeLightbox();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay.classList.contains("is-open")) {
        closeLightbox();
      }
    });
  }

  function initThemeToggle() {
    var toggle = document.getElementById("theme-toggle");
    if (!toggle) {
      return;
    }

    function syncLabel() {
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      var label = isDark ? "Switch to light mode" : "Switch to dark mode";
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
    }

    syncLabel();
    toggle.addEventListener("click", function () {
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        try { localStorage.setItem("theme", "light"); } catch (e) {}
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        try { localStorage.setItem("theme", "dark"); } catch (e) {}
      }
      syncLabel();
    });
  }

  initThemeToggle();
  initCopyButtons();
  initNewsToggle();
  initPublicationLabels();
  initPublicationFilters();
  initLightbox();
})();
