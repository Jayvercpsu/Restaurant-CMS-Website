(function () {
  "use strict";

  var state = {
    imageData: ""
  };

  function getSearchTerm() {
    return (window.DashboardState && window.DashboardState.searchTerm) || "";
  }

  function getMenus() {
    return StorageService.getCollection("menus");
  }

  function getFilteredMenus() {
    var term = getSearchTerm();
    var items = getMenus();

    if (!term) {
      return items;
    }

    return items.filter(function (item) {
      return [item.name, item.description, item.price].join(" ").toLowerCase().includes(term);
    });
  }

  function getFallbackImage(name, price) {
    return StorageService.createPlaceholderArt({
      title: name || "Signature Dish",
      subtitle: (price ? StorageService.formatCurrency(price) + " | " : "") + "Fresh from the kitchen",
      tag: "Menu Preview",
      accent: "#f0b54f",
      backgroundStart: "#131519",
      backgroundEnd: "#532a1f"
    });
  }

  function renderMenuPreview(image, altText) {
    var previewElement = document.getElementById("menu-image-preview");
    if (!previewElement) {
      return;
    }

    if (!image) {
      previewElement.innerHTML = "<span>Menu image preview will appear here.</span>";
      return;
    }

    previewElement.innerHTML = "<img src=\"" + image + "\" alt=\"" + StorageService.escapeHtml(altText) + "\" />";
  }

  function updateMenuSubmitLabel(isEditing) {
    var form = document.getElementById("menu-form");
    if (!form) {
      return;
    }

    var submitButton = form.querySelector("button[type='submit']");
    submitButton.textContent = isEditing ? "Update Menu Item" : "Save Menu Item";
  }

  function resetMenuForm() {
    var form = document.getElementById("menu-form");
    if (!form) {
      return;
    }

    form.reset();
    document.getElementById("menu-id").value = "";
    state.imageData = "";
    renderMenuPreview("", "");
    updateMenuSubmitLabel(false);
  }

  function fillMenuForm(item) {
    document.getElementById("menu-id").value = item.id;
    document.getElementById("menu-name").value = item.name;
    document.getElementById("menu-description").value = item.description;
    document.getElementById("menu-price").value = item.price;
    state.imageData = item.image;
    renderMenuPreview(item.image, item.name);
    updateMenuSubmitLabel(true);
  }

  function renderLandingHero() {
    var hero = document.getElementById("hero-menu-highlight");
    if (!hero) {
      return;
    }

    var featuredItem = getMenus()[0];
    if (!featuredItem) {
      hero.innerHTML = "<div class=\"hero-stage__body\"><p>No featured menu item available.</p></div>";
      return;
    }

    hero.innerHTML = ""
      + "<div class=\"hero-stage__topline\">"
      + "<span>Chef Spotlight</span>"
      + "<span>Synced from CMS</span>"
      + "</div>"
      + "<div class=\"hero-feature\">"
      + "<div class=\"hero-feature__media\">"
      + "<img src=\"" + featuredItem.image + "\" alt=\"" + StorageService.escapeHtml(featuredItem.name) + "\" />"
      + "</div>"
      + "<div class=\"hero-feature__content\">"
      + "<span class=\"eyebrow eyebrow--compact\">Signature Dish</span>"
      + "<h2>" + StorageService.escapeHtml(featuredItem.name) + "</h2>"
      + "<p>" + StorageService.escapeHtml(featuredItem.description) + "</p>"
      + "<div class=\"hero-feature__footer\">"
      + "<strong>" + StorageService.formatCurrency(featuredItem.price) + "</strong>"
      + "<span>Updated instantly from the CMS</span>"
      + "</div>"
      + "</div>"
      + "</div>";
  }

  function renderLandingMenus() {
    var grid = document.getElementById("featured-menu-grid");
    if (!grid) {
      return;
    }

    var items = getMenus().slice(0, 3);
    if (!items.length) {
      grid.innerHTML = "<div class=\"empty-state\">No menu items available.</div>";
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        return ""
          + "<article class=\"menu-card reveal-card\">"
          + "<img src=\"" + item.image + "\" alt=\"" + StorageService.escapeHtml(item.name) + "\" loading=\"lazy\" />"
          + "<div class=\"menu-card__body\">"
          + "<div class=\"menu-card__topline\">"
          + "<h3>" + StorageService.escapeHtml(item.name) + "</h3>"
          + "<span>" + StorageService.formatCurrency(item.price) + "</span>"
          + "</div>"
          + "<p>" + StorageService.escapeHtml(item.description) + "</p>"
          + "</div>"
          + "</article>";
      })
      .join("");
  }

  function updateMenuCount() {
    var countElement = document.querySelector("[data-menu-count]");
    if (!countElement) {
      return;
    }

    var total = getMenus().length;
    var filtered = getFilteredMenus().length;
    var hasSearch = Boolean(getSearchTerm());
    countElement.textContent = hasSearch ? filtered + " of " + total + " items" : total + " items";
  }

  function renderAdminMenus() {
    var list = document.getElementById("menu-list");
    if (!list) {
      return;
    }

    var items = getFilteredMenus();
    updateMenuCount();

    if (!items.length) {
      list.innerHTML = "<div class=\"empty-state\">No menu items match the current search.</div>";
      return;
    }

    list.innerHTML = items
      .map(function (item) {
        return ""
          + "<article class=\"admin-item-card\">"
          + "<div class=\"admin-item-card__media\">"
          + "<img src=\"" + item.image + "\" alt=\"" + StorageService.escapeHtml(item.name) + "\" loading=\"lazy\" />"
          + "</div>"
          + "<div class=\"admin-item-card__content\">"
          + "<div class=\"admin-item-card__heading\">"
          + "<h3>" + StorageService.escapeHtml(item.name) + "</h3>"
          + "<span class=\"item-badge\">" + StorageService.formatCurrency(item.price) + "</span>"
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
    var form = document.getElementById("menu-form");
    var list = document.getElementById("menu-list");
    var fileInput = document.getElementById("menu-image");
    var resetButton = document.getElementById("menu-form-reset");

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
          renderMenuPreview(dataUrl, document.getElementById("menu-name").value || file.name);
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

      var id = document.getElementById("menu-id").value.trim();
      var name = document.getElementById("menu-name").value.trim();
      var description = document.getElementById("menu-description").value.trim();
      var price = Number(document.getElementById("menu-price").value || 0).toFixed(2);
      var existing = getMenus().find(function (item) {
        return item.id === id;
      });

      try {
        StorageService.upsertItem(
          "menus",
          {
            id: id || StorageService.createId("menu"),
            name: name,
            description: description,
            price: price,
            image: state.imageData || (existing && existing.image) || getFallbackImage(name, price)
          },
          "menu"
        );

        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast("Menu item saved successfully.", "success");
        }

        resetMenuForm();
        renderLandingHero();
        renderLandingMenus();
        renderAdminMenus();
      } catch (error) {
        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast(error.message, "error");
        }
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(resetMenuForm, 0);
    });

    resetButton.addEventListener("click", function () {
      resetMenuForm();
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

      var item = getMenus().find(function (entry) {
        return entry.id === itemId;
      });

      if (!item) {
        return;
      }

      if (action === "edit") {
        fillMenuForm(item);
        return;
      }

      if (action === "delete" && window.confirm("Delete this menu item?")) {
        StorageService.deleteItem("menus", itemId);
        if (document.getElementById("menu-id").value === itemId) {
          resetMenuForm();
        }
        if (window.DashboardState && DashboardState.showToast) {
          DashboardState.showToast("Menu item deleted.", "success");
        }
      }
    });
  }

  function refreshAll() {
    renderLandingHero();
    renderLandingMenus();
    renderAdminMenus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    refreshAll();
    bindAdminForm();
  });

  window.addEventListener("cms:data-updated", function (event) {
    if (!event.detail || event.detail.collection === "menus") {
      refreshAll();
    }
  });

  window.addEventListener("cms:search-updated", function () {
    renderAdminMenus();
  });

  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === StorageService.keys.menus) {
      refreshAll();
    }
  });

  window.MenusModule = {
    refresh: refreshAll,
    renderAdminMenus: renderAdminMenus,
    renderLandingMenus: renderLandingMenus
  };
})();
