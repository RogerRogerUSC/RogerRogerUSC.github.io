(function () {
  function initNewsToggle() {
    var newsList = document.getElementById("news-list");
    var showMoreLink = document.getElementById("show-more-news");
    if (!newsList || !showMoreLink) {
      return;
    }

    var newsItems = newsList.children;
    var visibleNewsCount = 10;
    if (newsItems.length <= visibleNewsCount) {
      return;
    }

    for (var i = visibleNewsCount; i < newsItems.length; i += 1) {
      newsItems[i].classList.add("is-hidden");
    }

    showMoreLink.classList.add("is-visible");
    showMoreLink.addEventListener("click", function (event) {
      event.preventDefault();
      for (var j = visibleNewsCount; j < newsItems.length; j += 1) {
        newsItems[j].classList.remove("is-hidden");
      }
      showMoreLink.classList.remove("is-visible");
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

  function renderFallbackLink(status, src, filename) {
    if (!status) {
      return;
    }
    status.textContent = "";
    var link = document.createElement("a");
    link.href = src;
    link.textContent = "Open " + filename;
    status.appendChild(link);
  }

  function initPdfFigures() {
    var figures = document.querySelectorAll(".pdf-figure[data-pdf-src]");
    if (!figures.length) {
      return;
    }

    if (typeof pdfjsLib === "undefined") {
      figures.forEach(function (container) {
        var src = container.getAttribute("data-pdf-src");
        var status = container.querySelector(".pdf-figure-status");
        renderFallbackLink(status, src, src.split("/").pop());
      });
      return;
    }

    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    figures.forEach(function (container) {
      var src = container.getAttribute("data-pdf-src");
      var scale = parseFloat(container.getAttribute("data-pdf-scale")) || 3;
      var status = container.querySelector(".pdf-figure-status");
      var filename = src.split("/").pop();

      pdfjsLib
        .getDocument(src)
        .promise.then(function (pdf) {
          var pagePromises = [];
          for (var pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            pagePromises.push(pdf.getPage(pageNumber));
          }

          return Promise.all(pagePromises).then(function (loadedPages) {
            return Promise.all(
              loadedPages.map(function (page) {
                var viewport = page.getViewport({ scale: scale });
                var canvas = document.createElement("canvas");
                var context = canvas.getContext("2d");

                canvas.width = viewport.width;
                canvas.height = viewport.height;
                container.appendChild(canvas);

                return page.render({ canvasContext: context, viewport: viewport }).promise;
              })
            );
          });
        })
        .then(function () {
          if (status) {
            status.remove();
          }
        })
        .catch(function () {
          renderFallbackLink(status, src, filename);
        });
    });
  }

  initNewsToggle();
  initPublicationLabels();
  initPdfFigures();
})();
