(function () {
  "use strict";

  var advertisementState = {
    mediaData: "",
    meta: null
  };

  var toastTimeoutId = null;

  function getSearchTerm() {
    return (window.DashboardState && window.DashboardState.searchTerm) || "";
  }

  function formatFileSize(sizeInBytes) {
    var megabytes = Number(sizeInBytes || 0) / 1024 / 1024;
    return Math.max(megabytes, 0.1).toFixed(1) + " MB";
  }

  function showToast(message, type) {
    var toast = document.getElementById("dashboard-toast");
    if (!toast) {
      return;
    }

    toast.textContent = message;
    toast.className = "toast is-visible is-" + (type || "success");

    if (toastTimeoutId) {
      window.clearTimeout(toastTimeoutId);
    }

    toastTimeoutId = window.setTimeout(function () {
      toast.className = "toast";
    }, 3200);
  }

  function filterItems(items, fields) {
    var term = getSearchTerm();
    if (!term) {
      return items;
    }

    return items.filter(function (item) {
      return fields(item).join(" ").toLowerCase().includes(term);
    });
  }

  function setActiveSection(sectionName) {
    var sectionButtons = document.querySelectorAll("[data-section-target]");
    var sections = document.querySelectorAll("[data-section]");

    sectionButtons.forEach(function (button) {
      button.classList.toggle("is-active", button.dataset.sectionTarget === sectionName);
    });

    sections.forEach(function (section) {
      section.classList.toggle("is-active", section.dataset.section === sectionName);
    });
  }

  function bindSectionNavigation() {
    var sectionButtons = document.querySelectorAll("[data-section-target]");
    sectionButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setActiveSection(button.dataset.sectionTarget);
        document.body.classList.remove("sidebar-open");
      });
    });
  }

  function bindSidebarToggle() {
    var toggleButton = document.getElementById("sidebar-toggle");
    if (!toggleButton) {
      return;
    }

    toggleButton.addEventListener("click", function () {
      document.body.classList.toggle("sidebar-open");
    });
  }

  function bindSearch() {
    var input = document.getElementById("global-search");
    if (!input) {
      return;
    }

    input.addEventListener("input", function () {
      window.DashboardState.searchTerm = input.value.trim().toLowerCase();
      window.dispatchEvent(
        new CustomEvent("cms:search-updated", {
          detail: {
            term: window.DashboardState.searchTerm
          }
        })
      );
      renderAdvertisements();
      renderScreens();
    });
  }

  function renderOverview() {
    var statistics = StorageService.getStatistics();
    var menus = StorageService.getCollection("menus");
    var promotions = StorageService.getCollection("promotions");
    var advertisements = StorageService.getCollection("advertisements");
    var screens = StorageService.getCollection("screens");

    var metrics = {
      "stat-menus": statistics.menuCount,
      "stat-promotions": statistics.promotionCount,
      "stat-advertisements": statistics.advertisementCount,
      "stat-screens": statistics.screenCount,
      "stat-slides": statistics.slideCount
    };

    Object.keys(metrics).forEach(function (id) {
      var element = document.getElementById(id);
      if (element) {
        element.textContent = String(metrics[id]);
      }
    });

    var screenLinks = document.getElementById("overview-screen-links");
    if (screenLinks) {
      if (!screens.length) {
        screenLinks.innerHTML = "<div class=\"empty-state\">No screens configured yet.</div>";
      } else {
        screenLinks.innerHTML = screens
          .map(function (screen) {
            return ""
              + "<a class=\"overview-link\" href=\"/display?screen=" + screen.id + "\" target=\"_blank\" rel=\"noreferrer\">"
              + "<span>" + StorageService.escapeHtml(screen.name) + "</span>"
              + "<strong>" + StorageService.escapeHtml(StorageService.resolveAssignedContentLabel(screen.assignedContent)) + "</strong>"
              + "</a>";
          })
          .join("");
      }
    }

    var recentContent = document.getElementById("overview-recent-content");
    if (recentContent) {
      var feed = []
        .concat(
          menus.slice(0, 2).map(function (item) {
            return { type: "Menu", title: item.name, description: item.description };
          }),
          promotions.slice(0, 2).map(function (item) {
            return { type: "Promotion", title: item.title, description: item.description };
          }),
          advertisements.slice(0, 2).map(function (item) {
            return {
              type: item.mediaType === "video" ? "Video Ad" : "Image Ad",
              title: item.title,
              description: (Number(item.duration) || 5) + " second rotation slot"
            };
          })
        )
        .slice(0, 6);

      if (!feed.length) {
        recentContent.innerHTML = "<div class=\"empty-state\">No content available yet.</div>";
      } else {
        recentContent.innerHTML = feed
          .map(function (entry) {
            return ""
              + "<article class=\"overview-list__item\">"
              + "<span class=\"item-badge\">" + StorageService.escapeHtml(entry.type) + "</span>"
              + "<strong>" + StorageService.escapeHtml(entry.title) + "</strong>"
              + "<p>" + StorageService.escapeHtml(entry.description) + "</p>"
              + "</article>";
          })
          .join("");
      }
    }
  }

  function updateAdvertisementSubmitLabel(isEditing) {
    var form = document.getElementById("advertisement-form");
    if (!form) {
      return;
    }

    var submitButton = form.querySelector("button[type='submit']");
    submitButton.textContent = isEditing ? "Update Advertisement" : "Save Advertisement";
  }

  function renderAdvertisementPreview(media, mediaType, title, meta) {
    var preview = document.getElementById("advertisement-media-preview");
    if (!preview) {
      return;
    }

    if (!media) {
      preview.innerHTML = "<span>Advertisement image or video preview will appear here.</span>";
      return;
    }

    var metaMarkup = meta && meta.name
      ? "<div class=\"media-preview__meta\">" + StorageService.escapeHtml(meta.name) + " | " + formatFileSize(meta.size) + "</div>"
      : "";

    preview.innerHTML = mediaType === "video"
      ? "<video src=\"" + media + "\" controls muted playsinline></video>" + metaMarkup
      : "<img src=\"" + media + "\" alt=\"" + StorageService.escapeHtml(title) + "\" />" + metaMarkup;
  }

  function updateAdvertisementAccept() {
    var mediaTypeField = document.getElementById("advertisement-media-type");
    var mediaInput = document.getElementById("advertisement-media");
    if (!mediaTypeField || !mediaInput) {
      return;
    }

    mediaInput.accept = mediaTypeField.value === "video" ? "video/*" : "image/*";
  }

  function resetAdvertisementForm() {
    var form = document.getElementById("advertisement-form");
    if (!form) {
      return;
    }

    form.reset();
    document.getElementById("advertisement-id").value = "";
    document.getElementById("advertisement-media-type").value = "image";
    document.getElementById("advertisement-duration").value = "5";
    advertisementState.mediaData = "";
    advertisementState.meta = null;
    updateAdvertisementAccept();
    renderAdvertisementPreview("", "image", "", null);
    updateAdvertisementSubmitLabel(false);
  }

  function fillAdvertisementForm(item) {
    document.getElementById("advertisement-id").value = item.id;
    document.getElementById("advertisement-title").value = item.title;
    document.getElementById("advertisement-media-type").value = item.mediaType;
    document.getElementById("advertisement-duration").value = item.duration;
    advertisementState.mediaData = item.media;
    advertisementState.meta = item.meta || null;
    updateAdvertisementAccept();
    renderAdvertisementPreview(item.media, item.mediaType, item.title, item.meta || null);
    updateAdvertisementSubmitLabel(true);
  }

  function getAdvertisementFallback(title) {
    return StorageService.createPlaceholderArt({
      title: title || "Restaurant Advertisement",
      subtitle: "Branded content ready for the display loop",
      tag: "Ad Preview",
      accent: "#ef9d61",
      backgroundStart: "#16111a",
      backgroundEnd: "#582a23"
    });
  }

  function updateAdvertisementCount() {
    var countElement = document.querySelector("[data-advertisement-count]");
    if (!countElement) {
      return;
    }

    var total = StorageService.getCollection("advertisements").length;
    var filtered = filterItems(StorageService.getCollection("advertisements"), function (item) {
      return [item.title, item.mediaType, item.duration];
    }).length;

    countElement.textContent = getSearchTerm() ? filtered + " of " + total + " items" : total + " items";
  }

  function renderAdvertisements() {
    var list = document.getElementById("advertisement-list");
    if (!list) {
      return;
    }

    var items = filterItems(StorageService.getCollection("advertisements"), function (item) {
      return [item.title, item.mediaType, item.duration];
    });

    updateAdvertisementCount();

    if (!items.length) {
      list.innerHTML = "<div class=\"empty-state\">No advertisements match the current search.</div>";
      return;
    }

    list.innerHTML = items
      .map(function (item) {
        var mediaMarkup = item.mediaType === "video"
          ? "<video src=\"" + item.media + "\" muted playsinline controls></video>"
          : "<img src=\"" + item.media + "\" alt=\"" + StorageService.escapeHtml(item.title) + "\" loading=\"lazy\" />";
        var metaText = item.meta && item.meta.name
          ? item.meta.name + " | " + formatFileSize(item.meta.size)
          : item.mediaType === "video"
            ? "Video metadata stored in LocalStorage"
            : "Image advertisement";

        return ""
          + "<article class=\"admin-item-card\">"
          + "<div class=\"admin-item-card__media admin-item-card__media--wide\">"
          + mediaMarkup
          + "</div>"
          + "<div class=\"admin-item-card__content\">"
          + "<div class=\"admin-item-card__heading\">"
          + "<h3>" + StorageService.escapeHtml(item.title) + "</h3>"
          + "<span class=\"item-badge\">" + StorageService.escapeHtml(item.mediaType) + "</span>"
          + "</div>"
          + "<p>" + StorageService.escapeHtml(metaText) + "</p>"
          + "<small class=\"meta-text\">Rotation: " + StorageService.escapeHtml(String(item.duration)) + " seconds</small>"
          + "</div>"
          + "<div class=\"admin-item-card__actions\">"
          + "<button class=\"button-chip\" type=\"button\" data-action=\"edit\" data-id=\"" + item.id + "\">Edit</button>"
          + "<button class=\"button-chip button-chip--danger\" type=\"button\" data-action=\"delete\" data-id=\"" + item.id + "\">Delete</button>"
          + "</div>"
          + "</article>";
      })
      .join("");
  }

  function bindAdvertisementForm() {
    var form = document.getElementById("advertisement-form");
    var list = document.getElementById("advertisement-list");
    var mediaInput = document.getElementById("advertisement-media");
    var mediaTypeField = document.getElementById("advertisement-media-type");
    var resetButton = document.getElementById("advertisement-form-reset");

    if (!form || form.dataset.bound === "true") {
      return;
    }

    form.dataset.bound = "true";
    updateAdvertisementAccept();

    mediaTypeField.addEventListener("change", function () {
      updateAdvertisementAccept();
      advertisementState.mediaData = "";
      advertisementState.meta = null;
      mediaInput.value = "";
      renderAdvertisementPreview("", mediaTypeField.value, document.getElementById("advertisement-title").value, null);
    });

    mediaInput.addEventListener("change", function () {
      var file = mediaInput.files && mediaInput.files[0];
      if (!file) {
        return;
      }

      StorageService.fileToDataUrl(file)
        .then(function (dataUrl) {
          advertisementState.mediaData = dataUrl;
          advertisementState.meta = {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified
          };
          renderAdvertisementPreview(dataUrl, mediaTypeField.value, file.name, advertisementState.meta);
        })
        .catch(function (error) {
          showToast(error.message, "error");
        });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) {
        return;
      }

      var id = document.getElementById("advertisement-id").value.trim();
      var title = document.getElementById("advertisement-title").value.trim();
      var mediaType = document.getElementById("advertisement-media-type").value;
      var duration = Number(document.getElementById("advertisement-duration").value || 5);
      var existing = StorageService.getCollection("advertisements").find(function (item) {
        return item.id === id;
      });
      var media = advertisementState.mediaData || (existing && existing.media) || "";

      if (!media && mediaType === "video") {
        showToast("Upload a video file to save a video advertisement.", "error");
        return;
      }

      if (!media && mediaType === "image") {
        media = getAdvertisementFallback(title);
      }

      try {
        StorageService.upsertItem(
          "advertisements",
          {
            id: id || StorageService.createId("ad"),
            title: title,
            mediaType: mediaType,
            media: media,
            duration: duration,
            meta: mediaType === "video" ? (advertisementState.meta || (existing && existing.meta) || null) : null
          },
          "ad"
        );

        showToast("Advertisement saved successfully.", "success");
        resetAdvertisementForm();
        renderAdvertisements();
        populateAssignedContentOptions(document.getElementById("screen-assigned-content").value);
        renderScreens();
        renderOverview();
      } catch (error) {
        showToast(error.message, "error");
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(resetAdvertisementForm, 0);
    });

    resetButton.addEventListener("click", function () {
      resetAdvertisementForm();
    });

    list.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      var action = target.dataset.action;
      var itemId = target.dataset.id;
      if (!action || !itemId) {
        return;
      }

      var item = StorageService.getCollection("advertisements").find(function (entry) {
        return entry.id === itemId;
      });

      if (!item) {
        return;
      }

      if (action === "edit") {
        fillAdvertisementForm(item);
        return;
      }

      if (action === "delete" && window.confirm("Delete this advertisement?")) {
        StorageService.deleteItem("advertisements", itemId);
        if (document.getElementById("advertisement-id").value === itemId) {
          resetAdvertisementForm();
        }
        showToast("Advertisement deleted.", "success");
      }
    });
  }

  function updateScreenSubmitLabel(isEditing) {
    var form = document.getElementById("screen-form");
    if (!form) {
      return;
    }

    var submitButton = form.querySelector("button[type='submit']");
    submitButton.textContent = isEditing ? "Update Screen" : "Save Screen";
  }

  function populateAssignedContentOptions(selectedValue) {
    var select = document.getElementById("screen-assigned-content");
    if (!select) {
      return;
    }

    var options = StorageService.getAssignedContentOptions();
    select.innerHTML = options
      .map(function (option) {
        var selected = option.value === selectedValue ? " selected" : "";
        return "<option value=\"" + option.value + "\"" + selected + ">" + StorageService.escapeHtml(option.label) + "</option>";
      })
      .join("");

    if (!selectedValue) {
      select.value = "all";
    }
  }

  function resetScreenForm() {
    var form = document.getElementById("screen-form");
    if (!form) {
      return;
    }

    form.reset();
    document.getElementById("screen-id").value = "";
    populateAssignedContentOptions("all");
    updateScreenSubmitLabel(false);
  }

  function fillScreenForm(item) {
    document.getElementById("screen-id").value = item.id;
    document.getElementById("screen-name").value = item.name;
    populateAssignedContentOptions(item.assignedContent);
    updateScreenSubmitLabel(true);
  }

  function updateScreenCount() {
    var countElement = document.querySelector("[data-screen-count]");
    if (!countElement) {
      return;
    }

    var total = StorageService.getCollection("screens").length;
    var filtered = filterItems(StorageService.getCollection("screens"), function (item) {
      return [item.name, StorageService.resolveAssignedContentLabel(item.assignedContent)];
    }).length;

    countElement.textContent = getSearchTerm() ? filtered + " of " + total + " items" : total + " items";
  }

  function renderScreens() {
    var list = document.getElementById("screen-list");
    if (!list) {
      return;
    }

    var items = filterItems(StorageService.getCollection("screens"), function (item) {
      return [item.name, StorageService.resolveAssignedContentLabel(item.assignedContent)];
    });

    updateScreenCount();

    if (!items.length) {
      list.innerHTML = "<div class=\"empty-state\">No screens match the current search.</div>";
      return;
    }

    list.innerHTML = items
      .map(function (item) {
        return ""
          + "<article class=\"admin-item-card admin-item-card--compact\">"
          + "<div class=\"admin-item-card__content\">"
          + "<div class=\"admin-item-card__heading\">"
          + "<h3>" + StorageService.escapeHtml(item.name) + "</h3>"
          + "<span class=\"item-badge\">Screen</span>"
          + "</div>"
          + "<p>" + StorageService.escapeHtml(StorageService.resolveAssignedContentLabel(item.assignedContent)) + "</p>"
          + "<small class=\"meta-text\">Display URL: /display?screen=" + StorageService.escapeHtml(item.id) + "</small>"
          + "</div>"
          + "<div class=\"admin-item-card__actions\">"
          + "<a class=\"button-chip\" href=\"/display?screen=" + item.id + "\" target=\"_blank\" rel=\"noreferrer\">Open</a>"
          + "<button class=\"button-chip\" type=\"button\" data-action=\"edit\" data-id=\"" + item.id + "\">Edit</button>"
          + "<button class=\"button-chip button-chip--danger\" type=\"button\" data-action=\"delete\" data-id=\"" + item.id + "\">Delete</button>"
          + "</div>"
          + "</article>";
      })
      .join("");
  }

  function bindScreenForm() {
    var form = document.getElementById("screen-form");
    var list = document.getElementById("screen-list");
    var resetButton = document.getElementById("screen-form-reset");

    if (!form || form.dataset.bound === "true") {
      return;
    }

    form.dataset.bound = "true";
    populateAssignedContentOptions("all");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) {
        return;
      }

      try {
        StorageService.upsertItem(
          "screens",
          {
            id: document.getElementById("screen-id").value.trim() || StorageService.createId("screen"),
            name: document.getElementById("screen-name").value.trim(),
            assignedContent: document.getElementById("screen-assigned-content").value
          },
          "screen"
        );

        showToast("Screen saved successfully.", "success");
        resetScreenForm();
        renderScreens();
        renderOverview();
      } catch (error) {
        showToast(error.message, "error");
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(resetScreenForm, 0);
    });

    resetButton.addEventListener("click", function () {
      resetScreenForm();
    });

    list.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      var action = target.dataset.action;
      var itemId = target.dataset.id;
      if (!action || !itemId) {
        return;
      }

      var item = StorageService.getCollection("screens").find(function (entry) {
        return entry.id === itemId;
      });
      if (!item) {
        return;
      }

      if (action === "edit") {
        fillScreenForm(item);
        return;
      }

      if (action === "delete" && window.confirm("Delete this screen?")) {
        StorageService.deleteItem("screens", itemId);
        if (document.getElementById("screen-id").value === itemId) {
          resetScreenForm();
        }
        showToast("Screen deleted.", "success");
      }
    });
  }

  function initializeDashboard() {
    if (!document.body.classList.contains("dashboard-page")) {
      return;
    }

    window.DashboardState = window.DashboardState || {};
    window.DashboardState.searchTerm = "";
    window.DashboardState.showToast = showToast;

    if (window.AuthService) {
      AuthService.requireAuth();
      AuthService.bindLogoutButtons();
    }

    bindSectionNavigation();
    bindSidebarToggle();
    bindSearch();
    bindAdvertisementForm();
    bindScreenForm();
    resetAdvertisementForm();
    resetScreenForm();
    renderAdvertisements();
    renderScreens();
    renderOverview();
    setActiveSection("overview");
  }

  document.addEventListener("DOMContentLoaded", function () {
    initializeDashboard();
  });

  window.addEventListener("cms:data-updated", function (event) {
    if (!document.body.classList.contains("dashboard-page")) {
      return;
    }

    var collection = event.detail && event.detail.collection;
    if (
      !collection
      || collection === "advertisements"
      || collection === "screens"
      || collection === "menus"
      || collection === "promotions"
    ) {
      renderOverview();
      renderAdvertisements();
      populateAssignedContentOptions(document.getElementById("screen-assigned-content").value);
      renderScreens();
    }
  });

  window.addEventListener("cms:search-updated", function () {
    renderAdvertisements();
    renderScreens();
  });

  window.addEventListener("storage", function () {
    if (!document.body.classList.contains("dashboard-page")) {
      return;
    }

    renderOverview();
    renderAdvertisements();
    populateAssignedContentOptions(document.getElementById("screen-assigned-content").value);
    renderScreens();
  });
})();
