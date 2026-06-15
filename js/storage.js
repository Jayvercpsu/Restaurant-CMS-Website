(function () {
  "use strict";

  var STORAGE_KEYS = {
    menus: "restaurantCms:menus",
    promotions: "restaurantCms:promotions",
    advertisements: "restaurantCms:advertisements",
    screens: "restaurantCms:screens",
    session: "restaurantCms:session",
    initializedAt: "restaurantCms:initializedAt"
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      var entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return entities[character] || character;
    });
  }

  function createId(prefix) {
    return prefix + "-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8);
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(Number(value) || 0);
  }

  function parseJson(rawValue, fallbackValue) {
    try {
      var parsed = JSON.parse(rawValue);
      return parsed == null ? fallbackValue : parsed;
    } catch (error) {
      return fallbackValue;
    }
  }

  function createPlaceholderArt(config) {
    var title = escapeHtml(config.title || "Luma Bistro");
    var subtitle = escapeHtml(config.subtitle || "Restaurant CMS Demo");
    var tag = escapeHtml(config.tag || "Digital Signage");
    var backgroundStart = config.backgroundStart || "#181116";
    var backgroundEnd = config.backgroundEnd || "#4b241a";
    var accent = config.accent || "#f4c161";

    var svg = ""
      + "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'>"
      + "<defs>"
      + "<linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='100%'>"
      + "<stop offset='0%' stop-color='" + backgroundStart + "'/>"
      + "<stop offset='100%' stop-color='" + backgroundEnd + "'/>"
      + "</linearGradient>"
      + "</defs>"
      + "<rect width='1200' height='800' fill='url(#g)'/>"
      + "<circle cx='960' cy='170' r='210' fill='" + accent + "' opacity='0.18'/>"
      + "<circle cx='260' cy='610' r='220' fill='" + accent + "' opacity='0.08'/>"
      + "<rect x='70' y='90' width='1060' height='620' rx='36' fill='rgba(255,255,255,0.06)' stroke='rgba(255,255,255,0.15)'/>"
      + "<text x='110' y='175' fill='rgba(255,255,255,0.78)' font-size='32' font-family='Manrope, Arial, sans-serif'>" + tag + "</text>"
      + "<text x='110' y='340' fill='#fff7ec' font-size='82' font-weight='700' font-family='Georgia, serif'>" + title + "</text>"
      + "<text x='110' y='420' fill='rgba(255,255,255,0.86)' font-size='34' font-family='Manrope, Arial, sans-serif'>" + subtitle + "</text>"
      + "<rect x='110' y='490' width='220' height='8' rx='4' fill='" + accent + "'/>"
      + "<text x='110' y='565' fill='rgba(255,255,255,0.64)' font-size='24' font-family='Manrope, Arial, sans-serif'>Restaurant Website + LED Display Demo</text>"
      + "</svg>";

    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function createSeedState() {
    return {
      menus: [
        {
          id: "menu-101",
          name: "Citrus Glazed Salmon",
          description: "Charred broccolini, saffron rice, and preserved lemon butter.",
          price: "24.90",
          image: createPlaceholderArt({
            title: "Citrus Glazed Salmon",
            subtitle: "Signature seafood plate | $24.90",
            tag: "Featured Menu",
            accent: "#f1bd59",
            backgroundStart: "#10161c",
            backgroundEnd: "#4b241a"
          })
        },
        {
          id: "menu-102",
          name: "Ember Steak Frites",
          description: "Wood-fired striploin with truffle jus, rosemary fries, and smoked aioli.",
          price: "31.00",
          image: createPlaceholderArt({
            title: "Ember Steak Frites",
            subtitle: "Prime cut | $31.00",
            tag: "Chef Special",
            accent: "#f09365",
            backgroundStart: "#160f12",
            backgroundEnd: "#593125"
          })
        },
        {
          id: "menu-103",
          name: "Forest Mushroom Risotto",
          description: "Creamy arborio rice with porcini, thyme, parmesan, and black garlic.",
          price: "18.50",
          image: createPlaceholderArt({
            title: "Forest Mushroom Risotto",
            subtitle: "Comfort bowl | $18.50",
            tag: "Guest Favorite",
            accent: "#89c584",
            backgroundStart: "#101512",
            backgroundEnd: "#31462f"
          })
        },
        {
          id: "menu-104",
          name: "Midnight Chocolate Torte",
          description: "Dark chocolate ganache, macerated berries, and vanilla bean cream.",
          price: "9.75",
          image: createPlaceholderArt({
            title: "Midnight Chocolate Torte",
            subtitle: "Dessert finish | $9.75",
            tag: "Dessert",
            accent: "#c28bdb",
            backgroundStart: "#17111a",
            backgroundEnd: "#43213d"
          })
        }
      ],
      promotions: [
        {
          id: "promo-201",
          title: "Sunset Tasting Menu",
          description: "A five-course evening journey with optional wine pairing from 5 PM to 8 PM.",
          image: createPlaceholderArt({
            title: "Sunset Tasting Menu",
            subtitle: "Five curated courses every evening",
            tag: "Limited Offer",
            accent: "#ffc96f",
            backgroundStart: "#1a1221",
            backgroundEnd: "#7b4130"
          })
        },
        {
          id: "promo-202",
          title: "Weekend Jazz & Wine",
          description: "Live quartet on Fridays and Saturdays with sommelier-selected pours.",
          image: createPlaceholderArt({
            title: "Weekend Jazz & Wine",
            subtitle: "Live music, premium pours, warm ambience",
            tag: "Weekend Promotion",
            accent: "#ff9d7a",
            backgroundStart: "#11161f",
            backgroundEnd: "#412b4d"
          })
        },
        {
          id: "promo-203",
          title: "Express Lunch Hour",
          description: "Two-course lunch set served in under 20 minutes for business-day diners.",
          image: createPlaceholderArt({
            title: "Express Lunch Hour",
            subtitle: "Fast, polished, and weekday ready",
            tag: "Lunch Promo",
            accent: "#91e2d0",
            backgroundStart: "#101a1f",
            backgroundEnd: "#23434d"
          })
        }
      ],
      advertisements: [
        {
          id: "ad-301",
          title: "Private Events & Celebrations",
          mediaType: "image",
          media: createPlaceholderArt({
            title: "Private Events",
            subtitle: "Reserve our dining room for special occasions",
            tag: "Brand Story",
            accent: "#f2bb68",
            backgroundStart: "#120f16",
            backgroundEnd: "#5b2d25"
          }),
          duration: 5,
          meta: null
        },
        {
          id: "ad-302",
          title: "Crafted Cocktail Hour",
          mediaType: "image",
          media: createPlaceholderArt({
            title: "Crafted Cocktail Hour",
            subtitle: "Signature drinks from 4 PM to 6 PM daily",
            tag: "Bar Feature",
            accent: "#fb8f7c",
            backgroundStart: "#11141c",
            backgroundEnd: "#5b2439"
          }),
          duration: 5,
          meta: null
        },
        {
          id: "ad-303",
          title: "Chef's Table Experience",
          mediaType: "image",
          media: createPlaceholderArt({
            title: "Chef's Table",
            subtitle: "A front-row tasting experience with guided plating",
            tag: "VIP Dining",
            accent: "#9fe5bb",
            backgroundStart: "#101612",
            backgroundEnd: "#244133"
          }),
          duration: 5,
          meta: null
        }
      ],
      screens: [
        {
          id: "screen-401",
          name: "Main Dining LED",
          assignedContent: "all"
        },
        {
          id: "screen-402",
          name: "Lunch Counter Display",
          assignedContent: "promotions"
        }
      ]
    };
  }

  function initialize() {
    var defaults = createSeedState();
    Object.keys(defaults).forEach(function (collectionName) {
      if (!localStorage.getItem(STORAGE_KEYS[collectionName])) {
        localStorage.setItem(STORAGE_KEYS[collectionName], JSON.stringify(defaults[collectionName]));
      }
    });

    if (!localStorage.getItem(STORAGE_KEYS.initializedAt)) {
      localStorage.setItem(STORAGE_KEYS.initializedAt, new Date().toISOString());
    }
  }

  function getCollection(collectionName) {
    initialize();
    var rawValue = localStorage.getItem(STORAGE_KEYS[collectionName]);
    var collection = parseJson(rawValue, []);
    return Array.isArray(collection) ? collection : [];
  }

  function saveCollection(collectionName, items) {
    try {
      localStorage.setItem(STORAGE_KEYS[collectionName], JSON.stringify(items));
      window.dispatchEvent(
        new CustomEvent("cms:data-updated", {
          detail: {
            collection: collectionName
          }
        })
      );
      return items;
    } catch (error) {
      if (error && (error.name === "QuotaExceededError" || error.code === 22)) {
        throw new Error("LocalStorage is full. Remove older media or upload smaller files.");
      }

      throw error;
    }
  }

  function upsertItem(collectionName, item, prefix) {
    var items = getCollection(collectionName);
    var payload = Object.assign({}, item, {
      id: item.id || createId(prefix || collectionName.slice(0, 3))
    });
    var index = items.findIndex(function (entry) {
      return entry.id === payload.id;
    });

    if (index >= 0) {
      items[index] = payload;
    } else {
      items.unshift(payload);
    }

    saveCollection(collectionName, items);
    return payload;
  }

  function deleteItem(collectionName, itemId) {
    var items = getCollection(collectionName);
    var nextItems = items.filter(function (entry) {
      return entry.id !== itemId;
    });

    saveCollection(collectionName, nextItems);
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        resolve("");
        return;
      }

      var reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = function () {
        reject(new Error("Unable to read the selected file."));
      };
      reader.readAsDataURL(file);
    });
  }

  function getSession() {
    return parseJson(localStorage.getItem(STORAGE_KEYS.session), null);
  }

  function setSession(sessionData) {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(sessionData));
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.session);
  }

  function getStatistics() {
    var menus = getCollection("menus");
    var promotions = getCollection("promotions");
    var advertisements = getCollection("advertisements");
    var screens = getCollection("screens");

    return {
      menuCount: menus.length,
      promotionCount: promotions.length,
      advertisementCount: advertisements.length,
      screenCount: screens.length,
      slideCount: menus.length + promotions.length + advertisements.length,
      videoCount: advertisements.filter(function (item) {
        return item.mediaType === "video";
      }).length
    };
  }

  function getAssignedContentOptions() {
    var baseOptions = [
      { value: "all", label: "All content" },
      { value: "menus", label: "All menus" },
      { value: "promotions", label: "All promotions" },
      { value: "ads", label: "All advertisements" }
    ];

    var menuOptions = getCollection("menus").map(function (item) {
      return {
        value: "menu:" + item.id,
        label: "Menu: " + item.name
      };
    });

    var promotionOptions = getCollection("promotions").map(function (item) {
      return {
        value: "promotion:" + item.id,
        label: "Promotion: " + item.title
      };
    });

    var advertisementOptions = getCollection("advertisements").map(function (item) {
      return {
        value: "ad:" + item.id,
        label: "Advertisement: " + item.title
      };
    });

    return baseOptions.concat(menuOptions, promotionOptions, advertisementOptions);
  }

  function resolveAssignedContentLabel(value) {
    var options = getAssignedContentOptions();
    var matched = options.find(function (option) {
      return option.value === value;
    });

    return matched ? matched.label : "All content";
  }

  window.StorageService = {
    keys: STORAGE_KEYS,
    initialize: initialize,
    createId: createId,
    createPlaceholderArt: createPlaceholderArt,
    deleteItem: deleteItem,
    escapeHtml: escapeHtml,
    fileToDataUrl: fileToDataUrl,
    formatCurrency: formatCurrency,
    getAssignedContentOptions: getAssignedContentOptions,
    getCollection: getCollection,
    getSession: getSession,
    getStatistics: getStatistics,
    resolveAssignedContentLabel: resolveAssignedContentLabel,
    saveCollection: saveCollection,
    setSession: setSession,
    clearSession: clearSession,
    upsertItem: upsertItem
  };

  initialize();
})();
