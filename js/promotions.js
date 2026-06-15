(function () {
  "use strict";

  var state = {
    imageData: ""
  };

  function getSearchTerm() {
    return (window.DashboardState && window.DashboardState.searchTerm) || "";
  }

  function getPromotions() {
    return StorageService.getCollection("promotions");
  }

  function getFilteredPromotions() {
    var term = getSearchTerm();
    var items = getPromotions();

    if (!term) {
      return items;
    }

    return items.filter(function (item) {
      return [item.title, item.description].join(" ").toLowerCase().includes(term);
    });
  }

  function getFallbackImage(title) {
    return StorageService.createPlaceholderArt({
      title: title || "Restaurant Promotion",
      subtitle: "Campaign-ready artwork for digital signage",
      tag: "Promotion Banner",
      accent: "#f3af71",
      backgroundStart: "#14111d",
      backgroundEnd: "#59312a"
    });
  }

  function renderPromotionPreview(image, altText) {
    var previewElement = document.getElementById("promotion-image-preview");
    if (!previewElement) {
      return;
    }

    if (!image) {
      previewElement.innerHTML = "<span>Promotion artwork preview will appear here.</span>";
      return;
    }

    previewElement.innerHTML = "<img src=\"" + image + "\" alt=\"" + StorageService.escapeHtml(altText) + "\" />";
  }

  function updatePromotionSubmitLabel(isEditing) {
    var form = document.getElementById("promotion-form");
    if (!form) {
      return;
    }

    var submitButton = form.querySelector("button[type='submit']");
    submitButton.textContent = isEditing ? "Update Promotion" : "Save Promotion";
  }

  function resetPromotionForm() {
    var form = document.getElementById("promotion-form");
    if (!form) {
      return;
    }

    form.reset();
    document.getElementById("promotion-id").value = "";
    state.imageData = "";
    renderPromotionPreview("", "");
    updatePromotionSubmitLabel(false);
  }

  function fillPromotionForm(item) {
    document.getElementById("promotion-id").value = item.id;
    document.getElementById("promotion-title").value = item.title;
    document.getElementById("promotion-description").value = item.description;
    state.imageData = item.image;
    renderPromotionPreview(item.image, item.title);
    updatePromotionSubmitLabel(true);
  }

  function renderLandingPromotions() {
    var grid = document.getElementById("landing-promotions-grid");
    if (!grid) {
      return;
    }

    var items = getPromotions().slice(0, 3);
    if (!items.length) {
      grid.innerHTML = "<div class=\"empty-state\">No promotions available.</div>";
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        return ""
          + "<article class=\"promo-card reveal-card\">"
          + "<img src=\"" + item.image + "\" alt=\"" + StorageService.escapeHtml(item.title) + "\" loading=\"lazy\" />"
          + "<div class=\"promo-card__body\">"
          + "<span class=\"promo-card__label\">Limited Offer</span>"
          + "<h3>" + StorageService.escapeHtml(item.title) + "</h3>"
          + "<p>" + StorageService.escapeHtml(item.description) + "</p>"
          + "</div>"
          + "</article>";
      })
      .join("");
  }

  function updatePromotionCount() {
    var countElement = document.querySelector("[data-promotion-count]");
    if (!countElement) {
      return;
    }

    var total = getPromotions().length;
    var filtered = getFilteredPromotions().length;
    var hasSearch = Boolean(getSearchTerm());
    countElement.textContent = hasSearch ? filtered + " of " + total + " items" : total + " items";
  }

  function renderAdminPromotions() {
    var list = document.getElementById("promotion-list");
    if (!list) {
      return;
    }

    var items = getFilteredPromotions();
    updatePromotionCount();

    if (!items.length) {
      list.innerHTML = "<div class=\"empty-state\">No promotions match the current search.</div>";
      return;
    }

    list.innerHTML = items
      .map(function (item) {
        return ""
          + "<article class=\"admin-item-card\">"
          + "<div class=\"admin-item-card__media admin-item-card__media--wide\">"
          + "<img src=\"" + item.image + "\" alt=\"" + StorageService.escapeHtml(item.title) + "\" loading=\"lazy\" />"
          + "</div>"
          + "<div class=\"admin-item-card__content\">"
          + "<div class=\"admin-item-card__heading\">"
          + "<h3>" + StorageService.escapeHtml(item.title) + "</h3>"
          + "<span class=\"item-badge\">Promotion</span>"
          + "</div>"
          + "<p>" + StorageService.escapeHtml(item.description) + "</p>"
          + "</div>"
          + "<div class=\"admin-item-card__actions\">"
          + "<button class=\"button-chip\" type=\"button\" data-action=\"edit\" data-id=\"" + item.id + "\">Edit</button>"
          + "<button class=\"button-chip button-chip--danger\" type=\"button\" data-action=\"delete\" data-id=\"" + item.id + "\">Delete</button>"
          + "</div>"
          + "</article>";
      })
      .join("");
  }

  function bindAdminForm() {
    var form = document.getElementById("promotion-form");
    var list = document.getElementById("promotion-list");
    var fileInput = document.getElementById("promotion-image");
    var resetButton = document.getElementById("promotion-form-reset");

    if (!form || form.dataset.bound === "true") {
      return;
    }

    form.dataset.bound = "true";

    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) {
        return;
      }

      StorageService.fileToDataUrl(file)
        .then(function (dataUrl) {
          state.imageData = dataUrl;
          renderPromotionPreview(dataUrl, document.getElementById("promotion-title").value || file.name);
        })
        .catch(function (error) {
          if (window.DashboardState && DashboardState.showToast) {
            DashboardState.showToast(error.message, "error");
          }
        });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) {
        return;
      }

      var id = document.getElementById("promotion-id").value.trim();
      var title = document.getElementById("promotion-title").value.trim();
      var description = document.getElementById("promotion-description").value.trim();
      var existing = getPromotions().find(function (item) {
        return item.id === id;
      });

      try {
        StorageService.upsertItem(
          "promotions",
          {
            id: id || StorageService.createId("promo"),
            title: title,
            description: description,
            image: state.imageData || (existing && existing.image) || getFallbackImage(title)
          },
          "promo"
        );

        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast("Promotion saved successfully.", "success");
        }

        resetPromotionForm();
        renderLandingPromotions();
        renderAdminPromotions();
      } catch (error) {
        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast(error.message, "error");
        }
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(resetPromotionForm, 0);
    });

    resetButton.addEventListener("click", function () {
      resetPromotionForm();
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

      var item = getPromotions().find(function (entry) {
        return entry.id === itemId;
      });

      if (!item) {
        return;
      }

      if (action === "edit") {
        fillPromotionForm(item);
        return;
      }

      if (action === "delete" && window.confirm("Delete this promotion?")) {
        StorageService.deleteItem("promotions", itemId);
        if (document.getElementById("promotion-id").value === itemId) {
          resetPromotionForm();
        }
        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast("Promotion deleted.", "success");
        }
      }
    });
  }

  function refreshAll() {
    renderLandingPromotions();
    renderAdminPromotions();
  }

  document.addEventListener("DOMContentLoaded", function () {
    refreshAll();
    bindAdminForm();
  });

  window.addEventListener("cms:data-updated", function (event) {
    if (!event.detail || event.detail.collection === "promotions") {
      refreshAll();
    }
  });

  window.addEventListener("cms:search-updated", function () {
    renderAdminPromotions();
  });

  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === StorageService.keys.promotions) {
      refreshAll();
    }
  });

  window.PromotionsModule = {
    refresh: refreshAll,
    renderAdminPromotions: renderAdminPromotions,
    renderLandingPromotions: renderLandingPromotions
  };
})();
