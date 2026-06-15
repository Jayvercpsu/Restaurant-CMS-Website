(function () {
  "use strict";

  var fullState = {
    index: 0,
    slides: [],
    timeoutId: null
  };

  var previewState = {
    index: 0,
    slides: [],
    timeoutId: null
  };

  var clockIntervalId = null;

  function escapeHtml(value) {
    return StorageService.escapeHtml(value);
  }

  function getScreenFromQuery() {
    var params = new URLSearchParams(window.location.search);
    return params.get("screen");
  }

  function getScreens() {
    return StorageService.getCollection("screens");
  }

  function getResolvedScreen(screenId) {
    var screens = getScreens();
    if (!screens.length) {
      return {
        id: "screen-default",
        name: "Default Display Feed",
        assignedContent: "all"
      };
    }

    var matchedScreen = screens.find(function (screen) {
      return screen.id === screenId;
    });

    return matchedScreen || screens[0];
  }

  function mapMenuSlide(item) {
    return {
      type: "menu",
      title: item.name,
      description: item.description,
      mediaType: "image",
      media: item.image,
      badge: "Signature Menu",
      asideLabel: StorageService.formatCurrency(item.price),
      duration: 5000
    };
  }

  function mapPromotionSlide(item) {
    return {
      type: "promotion",
      title: item.title,
      description: item.description,
      mediaType: "image",
      media: item.image,
      badge: "Limited Offer",
      asideLabel: "Campaign Live",
      duration: 5000
    };
  }

  function mapAdvertisementSlide(item) {
    return {
      type: "advertisement",
      title: item.title,
      description: item.mediaType === "video" ? "Video advertisement spot" : "Brand advertisement spot",
      mediaType: item.mediaType,
      media: item.media,
      badge: item.mediaType === "video" ? "Video Spot" : "Brand Story",
      asideLabel: (Number(item.duration) || 5) + "s rotation",
      duration: (Number(item.duration) || 5) * 1000
    };
  }

  function buildInterleavedSlides(groups) {
    var slides = [];
    var maxLength = groups.reduce(function (currentMax, group) {
      return Math.max(currentMax, group.length);
    }, 0);

    for (var index = 0; index < maxLength; index += 1) {
      groups.forEach(function (group) {
        if (group[index]) {
          slides.push(group[index]);
        }
      });
    }

    return slides;
  }

  function buildSlidesForScreen(screen) {
    var rawMenus = StorageService.getCollection("menus");
    var rawPromotions = StorageService.getCollection("promotions");
    var rawAdvertisements = StorageService.getCollection("advertisements");
    var menus = rawMenus.map(mapMenuSlide);
    var promotions = rawPromotions.map(mapPromotionSlide);
    var advertisements = rawAdvertisements.map(mapAdvertisementSlide);
    var assignedContent = screen.assignedContent || "all";

    if (assignedContent === "menus") {
      return menus;
    }

    if (assignedContent === "promotions") {
      return promotions;
    }

    if (assignedContent === "ads") {
      return advertisements;
    }

    if (assignedContent.indexOf("menu:") === 0) {
      var menuId = assignedContent.split(":")[1];
      return rawMenus
        .filter(function (item) {
          return item.id === menuId;
        })
        .map(mapMenuSlide);
    }

    if (assignedContent.indexOf("promotion:") === 0) {
      var promotionId = assignedContent.split(":")[1];
      return StorageService.getCollection("promotions")
        .filter(function (item) {
          return item.id === promotionId;
        })
        .map(mapPromotionSlide);
    }

    if (assignedContent.indexOf("ad:") === 0) {
      var advertisementId = assignedContent.split(":")[1];
      return StorageService.getCollection("advertisements")
        .filter(function (item) {
          return item.id === advertisementId;
        })
        .map(mapAdvertisementSlide);
    }

    return buildInterleavedSlides([promotions, menus, advertisements]);
  }

  function getFallbackSlide() {
    return {
      type: "promotion",
      title: "Luma Bistro",
      description: "Configure menus, promotions, advertisements, and screens from the CMS dashboard.",
      mediaType: "image",
      media: StorageService.createPlaceholderArt({
        title: "Luma Bistro",
        subtitle: "Restaurant Digital Signage CMS Demo",
        tag: "Display Ready",
        accent: "#f4bc67",
        backgroundStart: "#11131a",
        backgroundEnd: "#4b251d"
      }),
      badge: "Display Feed",
      asideLabel: "Ready",
      duration: 5000
    };
  }

  function getSlideMarkup(slide, mode) {
    var mediaMarkup = slide.mediaType === "video" && slide.media
      ? "<video class=\"display-slide__video\" src=\"" + slide.media + "\" autoplay muted playsinline loop></video>"
      : "<img class=\"display-slide__image\" src=\"" + slide.media + "\" alt=\"" + escapeHtml(slide.title) + "\" />";

    return ""
      + "<article class=\"display-slide-card " + (mode === "preview" ? "display-slide-card--preview" : "") + "\">"
      + "<div class=\"display-slide__media\">" + mediaMarkup + "</div>"
      + "<div class=\"display-slide__shade\"></div>"
      + "<div class=\"display-slide__content\">"
      + "<span class=\"display-chip\">" + escapeHtml(slide.badge) + "</span>"
      + "<h2>" + escapeHtml(slide.title) + "</h2>"
      + "<p>" + escapeHtml(slide.description) + "</p>"
      + "</div>"
      + "<div class=\"display-slide__aside\">"
      + "<span class=\"display-chip display-chip--muted\">Luma Bistro</span>"
      + "<strong>" + escapeHtml(slide.asideLabel) + "</strong>"
      + "</div>"
      + "</article>";
  }

  function resetProgressBar(duration) {
    var progressBar = document.getElementById("display-progress");
    if (!progressBar) {
      return;
    }

    progressBar.style.transition = "none";
    progressBar.style.width = "0%";

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        progressBar.style.transition = "width " + duration + "ms linear";
        progressBar.style.width = "100%";
      });
    });
  }

  function updateClock() {
    var clockElement = document.getElementById("display-time");
    if (!clockElement) {
      return;
    }

    clockElement.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function clearLoop(state) {
    if (state.timeoutId) {
      window.clearTimeout(state.timeoutId);
      state.timeoutId = null;
    }
  }

  function renderCurrentFullSlide() {
    var stage = document.getElementById("display-stage");
    if (!stage || !fullState.slides.length) {
      return;
    }

    var slide = fullState.slides[fullState.index];
    stage.innerHTML = getSlideMarkup(slide, "full");
    resetProgressBar(slide.duration);
    clearLoop(fullState);

    fullState.timeoutId = window.setTimeout(function () {
      fullState.index = (fullState.index + 1) % fullState.slides.length;
      renderCurrentFullSlide();
    }, slide.duration);
  }

  function renderCurrentPreviewSlide(screenName) {
    var stage = document.getElementById("display-preview-stage");
    if (!stage || !previewState.slides.length) {
      return;
    }

    var slide = previewState.slides[previewState.index];
    stage.innerHTML = ""
      + getSlideMarkup(slide, "preview")
      + "<div class=\"display-preview-caption\">"
      + "<span>" + escapeHtml(screenName) + "</span>"
      + "<span>Live rotating signage feed</span>"
      + "</div>";

    clearLoop(previewState);
    previewState.timeoutId = window.setTimeout(function () {
      previewState.index = (previewState.index + 1) % previewState.slides.length;
      renderCurrentPreviewSlide(screenName);
    }, slide.duration);
  }

  function renderDisplayPage() {
    var stage = document.getElementById("display-stage");
    if (!stage) {
      return;
    }

    var screen = getResolvedScreen(getScreenFromQuery());
    fullState.index = 0;
    fullState.slides = buildSlidesForScreen(screen);

    if (!fullState.slides.length) {
      fullState.slides = [getFallbackSlide()];
    }

    var screenTitle = document.getElementById("display-screen-title");
    if (screenTitle) {
      screenTitle.textContent = screen.name;
    }

    renderCurrentFullSlide();
    updateClock();

    if (clockIntervalId) {
      window.clearInterval(clockIntervalId);
    }

    clockIntervalId = window.setInterval(updateClock, 1000);
  }

  function renderPreview() {
    var stage = document.getElementById("display-preview-stage");
    if (!stage) {
      return;
    }

    var screen = getResolvedScreen();
    previewState.index = 0;
    previewState.slides = buildSlidesForScreen(screen);

    if (!previewState.slides.length) {
      previewState.slides = [getFallbackSlide()];
    }

    renderCurrentPreviewSlide(screen.name);
  }

  function refreshDisplaySurfaces() {
    renderDisplayPage();
    renderPreview();
  }

  document.addEventListener("DOMContentLoaded", function () {
    refreshDisplaySurfaces();
  });

  window.addEventListener("cms:data-updated", function () {
    refreshDisplaySurfaces();
  });

  window.addEventListener("storage", function (event) {
    if (
      !event.key
      || event.key === StorageService.keys.menus
      || event.key === StorageService.keys.promotions
      || event.key === StorageService.keys.advertisements
      || event.key === StorageService.keys.screens
    ) {
      refreshDisplaySurfaces();
    }
  });
})();
