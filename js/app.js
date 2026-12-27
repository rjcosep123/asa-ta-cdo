/* Asa Ta? — app logic (no build step, plain JS + MapLibre GL + OSRM) */
(function () {
  "use strict";

  var CITY = (window.CITIES && window.CITIES[0]) || { name: "Cagayan de Oro", center: [8.47, 124.63], zoom: 13 };
  var ALL_CAFES = (window.CAFES || []).filter(function (c) { return !c.city || c.city === CITY.id; });

  /* Merge cafés discovered via Google Maps (js/google-cafes.js).
     Backstage data source only: exact pin/rating/reviews/open-text, but
     no menu — users see "Menu coming soon", never a Google Maps exit.
     De-duped against the curated list by normalized name, so when the
     owner adds a full menu block in data.js it replaces the bare row. */
  function normName(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
  function slugify(s) { return normName(s).replace(/ /g, "-").slice(0, 48); }
  function googleLate(openText) {
    var m = String(openText || "").match(/closes (\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    if (!m) return /24 hours/i.test(openText || "");
    var h = (+m[1]) % 12 + (/pm/i.test(m[3]) ? 12 : 0);
    if (h === 0 && /pm/i.test(m[3])) h = 12;
    if (/am/i.test(m[3]) && +m[1] === 12) h = 24;
    if (/am/i.test(m[3]) && +m[1] < 12) h = 24 + +m[1];
    return h >= 22;
  }
  function categoryOf(c) { return (c && c.category) || "coffee"; }
  (function mergeGooglePlaces() {
    var seen = {};
    ALL_CAFES.forEach(function (c) { seen[normName(c.name)] = true; });
    function prefixFor(cat) { return cat === "milktea" ? "mt-" : cat === "restaurant" ? "r-" : "g-"; }
    function vibeFor(cat, rating, reviews) {
      var who = cat === "milktea" ? "Milk tea shop in CDO" : cat === "restaurant" ? "Restaurant in CDO" : "Newly added café in CDO";
      return who + " ★ " + (rating || "—") + " (" + (reviews || 0) + " reviews). Menu & prices coming soon to Asa Ta.";
    }
    function mergeRows(rows, defaultCategory) {
      (rows || []).forEach(function (r) {
        var name = r[0];
        if (!name || seen[normName(name)]) return;
        seen[normName(name)] = true;
        var cat = r[7] || defaultCategory || "coffee";
        var lat = r[1], lng = r[2], addr = r[5] || "";
        var tags = [];
        if (cat !== "coffee") tags.push(cat);
        if (googleLate(r[6])) tags.push("late");
        ALL_CAFES.push({
          id: prefixFor(cat) + slugify(name),
          name: name, city: CITY.id, category: cat,
          area: addr ? (addr.length > 42 ? addr.slice(0, 42) + "…" : addr) : "Cagayan de Oro",
          address: addr ? addr + ", Cagayan de Oro City" : "Cagayan de Oro City",
          lat: lat, lng: lng,
          rating: r[3], reviews: r[4],
          priceLevel: 0, minDrink: 0,
          tags: tags,
          amenities: {}, hours: null, openText: r[6] || "",
          source: "google",
          phone: r[8] || "", image: "", mustTry: "", menu: [],
          vibe: vibeFor(cat, r[3], r[4]),
        });
      });
    }
    mergeRows(window.GOOGLE_CAFE_ROWS, "coffee");   // js/google-cafes.js  (coffee search)
    mergeRows(window.GOOGLE_PLACE_ROWS, "coffee");  // js/google-places.js (milk tea · cafés · restos)
    mergeRows(window.GOOGLE_MORE_ROWS, "coffee");   // js/google-more.js   (OSM + neighborhood searches, unranked places)
  })();

  var state = {
    query: "", filter: "all", sort: "recommended", view: "list",
    maxBudget: 0, intent: null, sharedIds: null,
    userLoc: null, activeId: null, previewId: null,
    favs: load("asaTaFavs", {}),
    order: { cafeId: null, items: {} }, // items: itemKey -> qty
  };

  /* ---------- tiny helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function load(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function php(n) { return "₱" + Number(n || 0).toLocaleString("en-PH"); }

  /* ---------- SF-style inline icons (no emoji glyphs) ---------- */
  var ICON_PATHS = {
    cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M17 10h1.2a2.8 2.8 0 0 1 0 5.6H17"/><path d="M8 5.5c0-1 .8-1.3.8-2.3M12 5.5c0-1 .8-1.3.8-2.3"/>',
    pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    chevronR: '<polyline points="9 18 15 12 9 6"/>',
    chevronD: '<polyline points="6 9 12 15 18 9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    share: '<path d="M12 15V3.5"/><path d="M8 7l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    list: '<line x1="9" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="9" y1="18" x2="21" y2="18"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none"/>',
    compass: '<circle cx="12" cy="12" r="9.5"/><polygon points="16.24 7.76 13.9 13.9 7.76 16.24 10.1 10.1 16.24 7.76"/>',
    arrowUp: '<line x1="12" y1="20" x2="12" y2="4"/><polyline points="5 11 12 4 19 11"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    tag: '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    paw: '<circle cx="7" cy="8.5" r="1.7"/><circle cx="12" cy="6.5" r="1.7"/><circle cx="17" cy="8.5" r="1.7"/><path d="M12 11.8c3 0 5.6 2.7 5.6 5.1 0 1.7-1.3 3-3 3-1 0-1.7-.4-2.6-.4s-1.6.4-2.6.4c-1.7 0-3-1.3-3-3 0-2.4 2.6-5.1 5.6-5.1z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-4.5 3.5-8.5 9-9.5 3-.6 6-.5 7-.5 0 1 0 4-.5 7C18.5 16 15 20 11 20z"/><path d="M4 21c3.5-5.5 7.5-9.5 12-12"/>',
    parking: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M9.5 17V7h3.6a3.2 3.2 0 0 1 0 6.4H9.5"/>',
    utensils: '<path d="M6 2.5V11M4 2.5v4a2 2 0 0 0 4 0v-4M6 11v10.5"/><path d="M17 2.5c-1.6 1.2-2.3 3.2-2.3 5.2 0 1.9.8 3.3 2.3 3.3v10.5"/>',
  };
  function icon(name, size, filled) {
    return '<svg class="ic" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || "") + "</svg>";
  }
  function toast(msg, ms) {
    var t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._h); toast._h = setTimeout(function () { t.hidden = true; }, ms || 2800);
  }
  function haversineKm(a, b, c, d) {
    var R = 6371, p = Math.PI / 180;
    var x = Math.sin(((c - a) * p) / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin(((d - b) * p) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function fmtHour(h) {
    if (h >= 24) h -= 24;
    var suffix = h >= 12 ? "PM" : "AM", hr = h % 12 === 0 ? 12 : h % 12;
    return hr + " " + suffix;
  }
  function dayIdx(date) { return ((date || new Date()).getDay() + 6) % 7; } // Mon=0

  /* ---------- open-now logic (hours: [open, close] x7, [0,0]=closed, close>24 = past midnight) ---------- */
  function openInfo(cafe, date) {
    if (!cafe.hours) { // Google-sourced: only today's open text was captured on Google Maps
      if (cafe.openText) {
        var isOpen = !/^closed/i.test(cafe.openText);
        return { open: isOpen, text: cafe.openText };
      }
      return { open: false, text: "Hours to be confirmed" };
    }
    date = date || new Date();
    var h = date.getHours() + date.getMinutes() / 60, ti = dayIdx(date);
    var today = cafe.hours[ti] || [0, 0], yesterday = cafe.hours[(ti + 6) % 7] || [0, 0];
    if (yesterday[1] > 24 && h < yesterday[1] - 24) return { open: true, text: "Open now · closes " + fmtHour(yesterday[1]) };
    if (today[0] === 0 && today[1] === 0) return { open: false, text: "Closed today" };
    var open = today[1] > 24 ? (h >= today[0] || h < today[1] - 24) : (h >= today[0] && h < today[1]);
    return open
      ? { open: true, text: "Open now · closes " + fmtHour(today[1]) }
      : { open: false, text: "Closed · opens " + fmtHour(today[0]) + " today" };
  }
  function closesLate(cafe) {
    if (!cafe.hours) return (cafe.tags || []).includes("late");
    var t = cafe.hours[dayIdx()] || [0, 0];
    return t[1] >= 22 || (cafe.tags || []).includes("late");
  }

  /* ---------- filtering / sorting ---------- */
  function matchesFilter(c) {
    var f = state.filter, tags = c.tags || [];
    if (f === "all") return true;
    if (f === "open") return openInfo(c).open;
    if (f === "study") return tags.includes("study");
    if (f === "budget") return c.minDrink > 0 && c.minDrink < 150;
    if (f === "wifi") return c.amenities && c.amenities.wifi && c.amenities.power;
    if (f === "view") return tags.includes("view") || tags.includes("outdoor") || (c.amenities && c.amenities.outdoor);
    if (f === "late") return closesLate(c);
    if (f === "milktea") return categoryOf(c) === "milktea";
    if (f === "restaurant") return categoryOf(c) === "restaurant";
    if (f === "saved") return !!state.favs[c.id];
    return true;
  }
  function matchesQuery(c) {
    var q = state.query.trim().toLowerCase();
    if (!q) return true;
    var hay = [c.name, c.area, c.address, c.vibe, c.mustTry, (c.tags || []).join(" ")]
      .concat((c.menu || []).flatMap(function (g) { return [g.category].concat(g.items.map(function (i) { return i.name; })); }))
      .join(" ").toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.includes(w); });
  }
  function distanceKm(c) {
    return state.userLoc ? haversineKm(state.userLoc.lat, state.userLoc.lng, c.lat, c.lng) : null;
  }
  function visibleCafes() {
    var list = ALL_CAFES.filter(function (c) {
      if (state.sharedIds && !state.sharedIds.includes(c.id)) return false;
      if (state.maxBudget && !(c.minDrink > 0 && c.minDrink <= state.maxBudget)) return false;
      return matchesFilter(c) && matchesQuery(c);
    });
    if (state.sort === "distance" && state.userLoc) list.sort(function (a, b) { return distanceKm(a) - distanceKm(b); });
    else if (state.sort === "rating") list.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
    else if (state.sort === "budget") list.sort(function (a, b) { return (a.minDrink || 999) - (b.minDrink || 999); });
    else list.sort(function (a, b) { return ((b.rating || 0) * Math.log((b.reviews || 0) + 2)) - ((a.rating || 0) * Math.log((a.reviews || 0) + 2)); });
    return list;
  }

  /* ---------- list rendering ---------- */
  var TAG_LABELS = { study: "Study-friendly", budget: "Budget", wifi: "Wi-Fi", view: "Nice view", late: "Open late", chill: "Chill", pet: "Pet-friendly", outdoor: "Outdoor", milktea: "Milk Tea", restaurant: "Restaurant" };
  function renderList() {
    var list = visibleCafes(), wrap = $("cafeList");
    $("resultCount").textContent = list.length + (list.length === 1 ? " place" : " places") +
      (state.sharedIds ? " in shared shortlist" : (state.filter === "saved" ? " saved" : " in " + CITY.name));
    var favCount = Object.keys(state.favs).length;
    $("compareBtn").hidden = favCount < 2;
    if (favCount >= 2) $("compareBtn").textContent = "Compare (" + favCount + ")";
    $("shareShortlistBtn").hidden = !(state.filter === "saved" && favCount > 0);
    $("sharedBanner").hidden = !state.sharedIds;
    syncIntents();
    $("emptyState").hidden = list.length > 0;
    wrap.innerHTML = list.map(function (c, i) {
      var info = openInfo(c), d = distanceKm(c), fav = !!state.favs[c.id];
      var hasMenu = c.menu && c.menu.length > 0;
      var tags = (c.source === "google" ? '<span class="tag tag-google">Menu coming soon</span>' : "") +
        (c.tags || []).slice(0, 4).map(function (t) { return '<span class="tag">' + esc(TAG_LABELS[t] || t) + "</span>"; }).join("");
      return '<article class="cafe-card" style="animation-delay:' + Math.min(i * 35, 350) + 'ms" data-open-cafe="' + esc(c.id) + '">' +
        '<div class="cafe-photo">' + (c.image ? '<img loading="lazy" src="' + esc(c.image) + '" alt="' + esc(c.name) + '" onerror="this.remove()">' : '<div class="photo-fallback">' + icon("cup", 56) + "</div>") +
          '<span class="price-badge">' + (c.minDrink ? "₱".repeat(c.priceLevel || 1) + " · from " + php(c.minDrink) : "Menu soon") + '</span>' +
          '<button type="button" class="fav-btn' + (fav ? " is-fav" : "") + '" data-fav="' + esc(c.id) + '" aria-label="Save place">' + icon("heart", 18, fav) + '</button>' +
          '<button type="button" class="card-nav-btn" data-route="' + esc(c.id) + '" aria-label="Navigate to ' + esc(c.name) + ' now">' + icon("nav", 18, true) + "</button></div>" +
        '<div class="cafe-body">' +
          '<div class="cafe-name-row"><div><h3 class="cafe-name">' + esc(c.name) + '</h3><div class="cafe-area">' + icon("pin", 13) + esc(c.area) + "</div></div>" +
          '<span class="rating">' + icon("star", 13, true) + esc(c.rating || "—") + '<span class="rev">(' + esc(c.reviews || 0) + ")</span></span></div>" +
          '<div class="cafe-meta"><span class="meta-item"><span class="status-dot' + (info.open ? " is-open" : "") + '"></span><span class="open-text ' + (info.open ? "is-open" : "is-closed") + '">' + esc(info.text) + "</span></span>" +
          (d != null ? '<span class="meta-item">' + icon("nav", 12, true) + (d < 1 ? Math.round(d * 1000) + " m" : d.toFixed(1) + " km") + "</span>" : "") +
          '<span class="meta-item">' + icon("cup", 13) + (hasMenu ? "Menu &amp; prices inside" : "Menu &amp; prices coming soon") + "</span></div>" +
          (tags ? '<div class="tag-row">' + tags + "</div>" : "") +
          '<div class="card-actions"><button type="button" class="btn-primary" data-open-cafe="' + esc(c.id) + '">' + (hasMenu ? "View Menu &amp; Prices" : "View Details") + "</button>" +
          '<button type="button" class="btn-ghost" data-pin="' + esc(c.id) + '" aria-label="Show on map">' + icon("map", 17) + "Map</button></div>" +
        "</div></article>";
    }).join("");
  }

  /* ---------- map ---------- */
  var map = null, markers = {}, userMarker = null, destMarker = null, originMarker = null;
  // MapLibre GL with a friendly, colored basemap. Open UI's map references
  // favor a clear anchored map surface and a deliberate mode transition, so
  // the app keeps the map readable while exposing 2D, 3D terrain, and imagery.
  var ESRI_ATTR = "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community";
  var CARTO_ATTR = "© OpenStreetMap contributors © CARTO";
  var MAP_STYLE = {
    version: 8,
    sources: {
      street: { type: "raster", tileSize: 256, maxzoom: 20, attribution: CARTO_ATTR, tiles: ["https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png", "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png", "https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"] },
      satellite: { type: "raster", tileSize: 256, maxzoom: 19, attribution: ESRI_ATTR, tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"] },
      terrain: { type: "raster-dem", tileSize: 256, maxzoom: 15, encoding: "terrarium", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"] },
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#dfe7e8" } },
      { id: "street", type: "raster", source: "street" },
      { id: "satellite", type: "raster", source: "satellite", layout: { visibility: "none" }, paint: { "raster-opacity": 1 } },
    ],
  };
  function emptyFC() { return { type: "FeatureCollection", features: [] }; }
  function lineFeature(lngLatCoords) { return { type: "Feature", geometry: { type: "LineString", coordinates: lngLatCoords }, properties: {} }; }
  function ensureRouteLayers() {
    if (!map || !map.getStyle || !map.getStyle() || map.getSource("route")) return;
    map.addSource("route", { type: "geojson", data: emptyFC() });
    map.addSource("traveled", { type: "geojson", data: emptyFC() });
    map.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 11, "line-opacity": 0.95 } });
    map.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#007aff", "line-width": 6, "line-opacity": 1 } });
    map.addLayer({ id: "route-traveled", type: "line", source: "traveled", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#aeaeb2", "line-width": 6, "line-opacity": 0.9 } });
  }
  function initMap() {
    if (typeof maplibregl === "undefined") { $("map").innerHTML = '<div style="padding:24px;font-weight:600;color:#48484a">Map needs an internet connection.</div>'; return; }
    map = new maplibregl.Map({
      container: "map",
      style: MAP_STYLE,
      center: [CITY.center[1], CITY.center[0]], // MapLibre uses [lng, lat]
      zoom: CITY.zoom,
      attributionControl: false,
      pitchWithRotate: true,
      touchPitch: true,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-left");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
     map.on("load", function () {
       ensureRouteLayers();
       // Terrain is enabled only for 3D mode. Keeping it detached in 2D
       // makes the default map calmer and cheaper to render on phones.
       if (map.getSource("terrain")) map.setTerrain({ source: "terrain", exaggeration: 1.15 });
       map.setTerrain(null);
     });
    map.on("click", function (e) {
      // Ignore clicks on markers/preview card (they bubble to the map container)
      var t = e.originalEvent && e.originalEvent.target;
      if (t && t.closest && t.closest(".maplibregl-marker, #placePreview")) return;
      if (state.previewId && !nav) hidePreview(true);
    });
    renderMarkers();
  }
  function pinHtml(c) {
    var soon = !(c.menu && c.menu.length); // brown pin = full menu here · blue pin = newly listed
    var price = c.priceLevel ? '<span class="pin-price">' + "₱".repeat(c.priceLevel) + "</span>" : "";
    return '<div class="map-pin' + (soon ? " is-soon" : "") + ((state.activeId === c.id || state.previewId === c.id) ? " is-active" : "") + '">' +
      '<svg class="pin-shape" width="34" height="42" viewBox="0 0 34 42" aria-hidden="true">' +
        '<path class="pin-body" d="M17 1a11 11 0 0 0-11 11c0 8 11 29 11 29s11-21 11-29A11 11 0 0 0 17 1z"/>' +
        '<circle cx="17" cy="12.5" r="8" fill="#fff"/>' +
        '<g transform="translate(11.4,6.9) scale(0.47)" fill="none" stroke="' + (soon ? "#007aff" : "#9a5b2e") + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + ICON_PATHS.cup + "</g>" +
      "</svg>" + price + "</div>";
  }
  function refreshPinActive() {
    Object.entries(markers).forEach(function (pair) {
      var root = pair[1].getElement().querySelector(".map-pin");
      if (root) root.classList.toggle("is-active", pair[0] === state.previewId || pair[0] === state.activeId);
    });
  }
  function hidePreview(clearId) {
    if (clearId) state.previewId = null;
    $("placePreview").hidden = true;
    refreshPinActive();
  }
  function showPreview(c) {
    state.previewId = c.id;
    var el = $("placePreview");
    var info = openInfo(c), fav = !!state.favs[c.id];
    var catLabel = { coffee: "Café", milktea: "Milk Tea", restaurant: "Restaurant" }[categoryOf(c)];
    el.innerHTML =
      '<div class="pp-head"><div class="pp-photo">' + (c.image ? '<img src="' + esc(c.image) + '" alt="" onerror="this.remove()">' : icon("cup", 27)) + '</div>' +
        '<div class="pp-info"><div class="pp-name">' + esc(c.name) + "</div>" +
        '<div class="pp-sub">' + icon("pin", 12) + esc(c.area) + " · " + catLabel + "</div>" +
        '<div class="pp-sub"><span class="star-ic">' + icon("star", 12, true) + "</span>" + esc(c.rating || "—") + " (" + esc(c.reviews || 0) + ' reviews) · <span class="status-dot' + (info.open ? " is-open" : "") + '"></span><span class="open-text ' + (info.open ? "is-open" : "is-closed") + '">' + esc(info.text) + "</span></div>" +
        '<div class="pp-sub">' + (c.minDrink ? "Drinks from " + php(c.minDrink) + " · Menu &amp; prices inside" : "Menu &amp; prices coming soon") + "</div></div>" +
        '<button type="button" class="pp-close" data-preview-close aria-label="Close preview">' + icon("x", 13) + "</button></div>" +
      '<div class="pp-actions">' +
        '<button type="button" class="btn-primary" data-route="' + esc(c.id) + '">' + icon("nav", 16, true) + "Navigate</button>" +
        '<button type="button" class="btn-ghost" data-fav="' + esc(c.id) + '">' + icon("heart", 16, fav) + (fav ? "Saved" : "Save") + "</button>" +
        '<button type="button" class="btn-ghost" data-preview-more="' + esc(c.id) + '">More' + icon("chevronR", 15) + "</button>" +
      "</div>";
    el.hidden = false;
    el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    refreshPinActive();
  }
  function renderMarkers() {
    if (!map || typeof maplibregl === "undefined") return;
    Object.values(markers).forEach(function (m) { m.remove(); });
    markers = {};
    visibleCafes().forEach(function (c) {
      var wrap = document.createElement("div");
      wrap.innerHTML = pinHtml(c);
      wrap.title = c.name;
      var m = new maplibregl.Marker({ element: wrap, anchor: "bottom", offset: [0, -9] })
        .setLngLat([c.lng, c.lat]).addTo(map);
      wrap.addEventListener("click", function () { showPreview(c); });
       markers[c.id] = m;
     });
   }
  function setMapMode(mode) {
    if (!map) return;
    var is3d = mode === "3d";
    document.querySelectorAll("[data-map-mode]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.mapMode === mode);
    });
    if (is3d && map.getSource("terrain")) map.setTerrain({ source: "terrain", exaggeration: 1.25 });
    else map.setTerrain(null);
    map.easeTo({
      pitch: is3d ? 52 : 0,
      bearing: is3d ? (map.getBearing() || 18) : 0,
      duration: 650,
      padding: { top: is3d ? 42 : 0, bottom: 0, left: 0, right: 0 }
    });
    toast(is3d ? "3D terrain view" : "2D map view", 1400);
  }
  function toggleSatellite(button) {
    if (!map) return;
    var satellite = map.getLayoutProperty("satellite", "visibility") !== "visible";
    map.setLayoutProperty("satellite", "visibility", satellite ? "visible" : "none");
    map.setPaintProperty("street", "raster-opacity", satellite ? 0 : 1);
    button.classList.toggle("is-active", satellite);
    button.setAttribute("aria-pressed", satellite ? "true" : "false");
    toast(satellite ? "Satellite imagery" : "Street map", 1400);
  }
  function refreshMapSize() { if (map) setTimeout(function () { map.resize(); }, 60); }
  function focusCafeOnMap(c) {
    setView("map");
    if (map) setTimeout(function () { map.resize(); map.flyTo({ center: [c.lng, c.lat], zoom: Math.max(map.getZoom(), 16), duration: 700 }); }, 80);
  }

  /* ---------- detail sheet ---------- */
  var itemByKey = {}; // rebuilt per café
  function flattenMenu(cafe) {
    var out = [], n = 0;
    (cafe.menu || []).forEach(function (g) { g.items.forEach(function (it) { out.push(Object.assign({}, it, { key: cafe.id + ":" + (n++), category: g.category })); }); });
    return out;
  }
  function orderTotal() {
    return Object.entries(state.order.items).reduce(function (sum, pair) {
      var it = itemByKey[pair[0]]; return it ? sum + it.price * pair[1] : sum;
    }, 0);
  }
  function orderCount() { return Object.values(state.order.items).reduce(function (a, b) { return a + b; }, 0); }
  function renderBudget(cafe) {
    var el = $("budgetPanel");
    if (!el) { if (!orderCount()) $("orderTray").hidden = true; return; } // Google-only cafés have no menu/budget panel
    var total = orderTotal(), count = orderCount();
    if (!count) {
      el.innerHTML = '<div class="row"><span>Pang-budget ko</span><span>Drinks from ' + php(cafe.minDrink) + "</span></div>" +
        '<p class="empty-msg">Tap <b>+</b> on menu items you want — we\'ll total it so you know exactly how much money to bring.</p>';
    } else {
      var bring = Math.ceil(total / 50) * 50;
      el.innerHTML = '<div class="row"><span>My order · ' + count + (count === 1 ? " item" : " items") + '</span><span class="total">' + php(total) + "</span></div>" +
        '<div class="bring">Bring at least ' + php(bring) + " <span style=\"color:#aeaeb2;font-weight:500\">(rounded up from " + php(total) + ")</span></div>";
    }
    var tray = $("orderTray");
    if (count) {
      tray.hidden = false;
      $("mapHint").hidden = true; // tray occupies the hint's spot above the dock
      $("orderTrayMeta").textContent = cafe.name.split("—")[0].trim() + " · " + php(total);
    } else { tray.hidden = true; if (!nav) $("mapHint").hidden = false; }
  }
  function hoursTable(cafe) {
    if (!cafe.hours) {
      return '<div class="hours-box"><div style="display:flex;align-items:center;gap:8px;min-height:44px">' + icon("clock", 18) + '<span><b>Hours:</b> ' + esc(cafe.openText || "to be confirmed") +
        ' <span style="color:var(--secondary)">(full week hours will show here once confirmed)</span></span></div></div>';
    }
    var labels = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    var today = dayIdx();
    var rows = labels.map(function (label, i) {
      var h = cafe.hours[i] || [0, 0];
      var txt = (h[0] === 0 && h[1] === 0) ? "Closed" : fmtHour(h[0]) + " – " + fmtHour(h[1]);
      return '<tr' + (i === today ? ' class="today"' : "") + "><td>" + label + (i === today ? " · Today" : "") + "</td><td>" + txt + "</td></tr>";
    }).join("");
    return '<details class="hours-box"><summary>' + icon("clock", 18) + 'Opening Hours<span class="chev">' + icon("chevronD", 16) + "</span></summary><table>" + rows + "</table></details>";
  }
  function openDetail(id) {
    var cafe = ALL_CAFES.find(function (c) { return c.id === id; });
    if (!cafe) return;
    if (state.order.cafeId !== id) state.order = { cafeId: id, items: {} };
    state.activeId = id;
    itemByKey = {};
    flattenMenu(cafe).forEach(function (it) { itemByKey[it.key] = it; });

    var info = openInfo(cafe), fav = !!state.favs[id], d = distanceKm(cafe);
    var amenities = [
      ["wifi", "wifi", "Wi-Fi"], ["power", "zap", "Power outlets"], ["pet", "paw", "Pet-friendly"],
      ["outdoor", "leaf", "Outdoor seating"], ["parking", "parking", "Parking"],
    ].filter(function (pair) { return cafe.amenities && cafe.amenities[pair[0]] !== undefined; }).map(function (pair) {
      var on = cafe.amenities && cafe.amenities[pair[0]];
      return '<span class="amenity' + (on ? "" : " off") + '">' + icon(pair[1], 15) + pair[2] + (on ? "" : " · none") + "</span>";
    }).join("");

    var menuHtml = (cafe.menu || []).map(function (g) {
      var items = g.items.map(function (raw) {
        var it = flattenMenu(cafe).find(function (x) { return x.name === raw.name && x.category === g.category; }) || raw;
        var qty = state.order.items[it.key] || 0;
        return '<div class="menu-item"><div class="menu-item-main"><div class="menu-item-name">' + esc(it.name) +
          (it.popular ? '<span class="popular">' + icon("star", 9, true) + 'Popular</span>' : "") + '</div><div class="menu-item-price">' + php(it.price) + "</div></div>" +
          '<div class="stepper"><button type="button" data-remove="' + it.key + '" aria-label="Remove">' + icon("minus", 16) + "</button>" +
          '<span class="qty" id="qty-' + it.key.replace(":", "-") + '">' + qty + "</span>" +
          '<button type="button" class="add" data-add="' + it.key + '" aria-label="Add">' + icon("plus", 16) + "</button></div></div>";
      }).join("");
      return '<h4 class="menu-cat">' + esc(g.category) + "</h4>" + items;
    }).join("");

    var shareText = cafe.name + " — " + cafe.address + " · Asa Ta: " + location.href.split("?")[0].split("#")[0] + "?cafe=" + id;
    $("detailContent").innerHTML =
      '<div class="sheet-grab" id="sheetGrab" aria-hidden="true"><span></span></div>' +
      '<div class="detail-hero">' + (cafe.image ? '<img src="' + esc(cafe.image) + '" alt="' + esc(cafe.name) + '" onerror="this.remove()">' : '<div class="photo-fallback">' + icon("cup", 64) + "</div>") +
        '<button type="button" class="close-btn" id="detailClose" aria-label="Close">' + icon("x", 15) + "</button>" +
        '<div class="detail-hero-text"><h2>' + esc(cafe.name) + "</h2>" +
        "<p>" + icon("pin", 13) + esc(cafe.area) + " · " + icon("star", 13, true) + esc(cafe.rating || "—") + " (" + esc(cafe.reviews || 0) + " reviews)" + (d != null ? " · " + (d < 1 ? Math.round(d * 1000) + " m away" : d.toFixed(1) + " km away") : "") + "</p></div></div>" +
      '<div class="detail-body">' +
        '<div class="place-actions">' +
          '<button type="button" class="place-btn is-primary" data-route="' + esc(id) + '"><span class="circle">' + icon("nav", 23, true) + '</span><span>Directions</span></button>' +
          '<button type="button" class="place-btn" data-share="' + esc(shareText) + '"><span class="circle">' + icon("share", 21) + '</span><span>Share</span></button>' +
          '<button type="button" class="place-btn' + (fav ? " is-fav" : "") + '" data-fav="' + esc(id) + '"><span class="circle">' + icon("heart", 21, fav) + '</span><span>' + (fav ? "Saved" : "Save") + "</span></button>" +
          (cafe.phone ? '<a class="place-btn" href="tel:' + esc(cafe.phone.replace(/\s/g, "")) + '"><span class="circle">' + icon("phone", 20) + "</span><span>Call</span></a>" : "") +
          '<button type="button" class="place-btn" data-copy="' + esc(cafe.address) + '"><span class="circle">' + icon("copy", 20) + '</span><span>Copy</span></button>' +
        "</div>" +
        '<div class="detail-quick"><span class="meta-item"><span class="status-dot' + (info.open ? " is-open" : "") + '"></span><span class="open-text ' + (info.open ? "is-open" : "is-closed") + '">' + esc(info.text) + "</span></span>" +
        ((categoryOf(cafe) !== "coffee") ? '<span class="meta-item">' + icon(categoryOf(cafe) === "milktea" ? "cup" : "utensils", 15) + (categoryOf(cafe) === "milktea" ? "Milk Tea Shop" : "Restaurant") + "</span>" : "") +
        (cafe.minDrink ? '<span class="meta-item">' + icon("cup", 15) + "Drinks from " + php(cafe.minDrink) + '</span><span class="meta-item">' + icon("tag", 15) + "₱".repeat(cafe.priceLevel || 1) + " price level</span>" : '<span class="meta-item">' + icon("clock", 15) + "Menu &amp; prices coming soon</span>") + "</div>" +
        '<div class="group-card"><p class="detail-vibe">' + esc(cafe.vibe || "") + "</p></div>" +
        (amenities ? '<div class="group-card"><div class="amenities">' + amenities + "</div></div>" : "") +
        hoursTable(cafe) +
        '<div class="address-row">' + icon("pin", 17) + "<span>" + esc(cafe.address) + "</span></div>" +
        (cafe.mustTry ? '<p class="musttry">' + icon("star", 17, true) + "<span>Must-try: " + esc(cafe.mustTry) + "</span></p>" : "") +
        ((cafe.menu && cafe.menu.length)
          ? '<div class="menu-head"><h3>Menu &amp; Prices</h3><p>Tap + to build<br>your budget</p></div>' + menuHtml + '<div id="budgetPanel" class="budget-panel"></div>'
          : '<div class="gmenu-panel"><h3>Menu Coming Soon</h3><p>We\'ve saved this café\'s name, exact pin, rating and address. Its full menu &amp; prices will appear right here in Asa Ta — plan, budget and navigate without leaving the app.</p><div class="detail-actions" style="margin-bottom:0"><button type="button" class="btn-primary" data-route="' + esc(id) + '">' + icon("nav", 16, true) + 'Navigate Here</button><button type="button" class="btn-ghost" data-fav="' + esc(id) + '">' + icon("heart", 16, fav) + (fav ? "Saved" : "Save") + "</button></div></div>") +
      "</div>";

    $("detailBackdrop").hidden = false;
    $("detailSheet").hidden = false;
    $("detailSheet").scrollTop = 0;
    document.body.style.overflow = "hidden";
    renderBudget(cafe);
    renderMarkers();
    $("detailClose").addEventListener("click", closeDetail);
    attachSheetDrag();
  }
  /* Drag the grabber to dismiss — 1:1 tracking, rubber-band at top,
     release velocity projects the landing point (apple-design §2,5,6,9). */
  function attachSheetDrag() {
    var grab = $("sheetGrab"), sheet = $("detailSheet");
    if (!grab || !sheet) return;
    var startY = 0, curY = 0, vel = 0, lastY = 0, lastT = 0, dragging = false;
    grab.addEventListener("pointerdown", function (e) {
      dragging = true; startY = e.clientY; lastY = e.clientY; lastT = performance.now(); vel = 0; curY = 0;
      try { grab.setPointerCapture(e.pointerId); } catch (err) {}
      sheet.style.transition = "none"; sheet.style.animation = "none";
    });
    grab.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var now = performance.now(), dt = now - lastT;
      if (dt > 0) { vel = (e.clientY - lastY) / dt * 1000; lastY = e.clientY; lastT = now; }
      var raw = e.clientY - startY;
      curY = raw < 0 ? raw * 0.35 : raw; // rubber-band past the top edge
      sheet.style.transform = "translateY(" + curY + "px)";
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      sheet.style.transition = ""; sheet.style.animation = "";
      var projected = curY + (vel / 1000) * 0.998 / (1 - 0.998); // momentum projection (px)
      if (curY > 110 || projected > 340) closeDetail();
      else sheet.style.transform = "";
      curY = 0;
    }
    grab.addEventListener("pointerup", endDrag);
    grab.addEventListener("pointercancel", endDrag);
  }
  function closeDetail() {
    $("detailSheet").style.transform = "";
    $("detailBackdrop").hidden = true;
    $("detailSheet").hidden = true;
    document.body.style.overflow = "";
    state.activeId = null;
    renderMarkers();
    var cafe = ALL_CAFES.find(function (c) { return c.id === state.order.cafeId; });
    if (cafe) renderBudget(cafe); else $("orderTray").hidden = true;
  }

  /* ---------- in-app navigation (OSRM steps + live GPS following) ----------
     Kept entirely inside Asa Ta — no handing the user off to another maps app. */
  var nav = null;
  function fmtDist(m) {
    if (m == null) return "";
    return m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1) + " km";
  }
  function stepInstruction(step) {
    var mn = step.maneuver || {}, name = (step.name || "").trim() || "the road";
    var mod = mn.modifier || "";
    function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
    switch (mn.type) {
      case "depart": return "Head " + (mod ? mod + " on " : "on ") + name;
      case "turn":
        if (mod === "continue" || mod === "straight") return "Continue straight on " + name;
        return cap(mod || "turn") + " onto " + name;
      case "new name": return "Road becomes " + name;
      case "merge": return "Merge onto " + name;
      case "on ramp": case "off ramp": return cap(mod || "take ramp") + " onto " + name;
      case "fork": return cap(mod || "keep left") + " at the fork onto " + name;
      case "roundabout": case "rotary": return "At the roundabout, take exit " + (mn.exit || "") + " onto " + name;
      case "arrive": return "Arrive at your destination";
      case "end of road": return cap(mod || "turn") + " onto " + name;
      default: return cap(mod || mn.type || "Continue") + " onto " + name;
    }
  }
  function stepIconName(step) {
    var t = (step.maneuver || {}).type || "";
    if (t === "arrive") return "check";
    if (t === "roundabout" || t === "rotary") return "compass";
    if (t === "merge" || t === "new name") return "arrowUp";
    return "nav";
  }
  function renderNavPanel() {
    var panel = $("navPanel"); if (!nav || !panel) return;
    var remaining = Math.max(0, nav.totalDist - nav.along);
    var remainMins = nav.totalDist > 0 ? Math.max(1, Math.round(nav.totalDur * (remaining / nav.totalDist) / 60)) : 0;
    var cur = nav.steps[nav.stepIdx] || { text: "", dist: 0, icon: "nav" };
    var untilNext = Math.max(0, (nav.stepEnds[nav.stepIdx] || 0) - nav.along);
    var stepsHtml = nav.steps.map(function (s, i) {
      var cls = i === nav.stepIdx ? " is-current" : (i < nav.stepIdx ? " is-done" : "");
      return '<li class="nav-step' + cls + '"><span>' + (i + 1) + '.</span><span>' + esc(s.text) + '</span><span class="dist">' + fmtDist(s.dist) + "</span></li>";
    }).join("");
    panel.innerHTML =
      '<div class="nav-banner"><span class="nav-banner-icon">' + icon(cur.icon || "nav", 23, true) + '</span><div class="nav-banner-text"><strong id="navNext">' + esc(cur.text) + '</strong><span id="navNextDist">' +
        (nav.preview ? "Preview route · enable location for live navigation" : (nav.stepIdx >= nav.steps.length - 1 ? "You are almost there" : "in " + fmtDist(untilNext))) +
      "</span></div></div>" +
      '<ol class="nav-steps-sheet nav-steps" id="navStepsList"' + (nav.showSteps ? "" : " hidden") + ">" + stepsHtml + "</ol>" +
      '<div class="nav-bottombar"><div class="nav-dest"><strong>' + esc(nav.cafe.name) + '</strong><span id="navRemaining">' +
        (nav.preview ? fmtDist(nav.totalDist) + " · ~" + Math.max(1, Math.round(nav.totalDur / 60)) + " min (preview)" : fmtDist(remaining) + " left · ~" + remainMins + " min") +
      '</span></div>' +
      '<button type="button" class="nav-hud-btn" data-nav-steps aria-label="Toggle turn-by-turn steps">' + icon("list", 20) + "<span>Steps</span></button>" +
      '<button type="button" class="nav-hud-btn" data-nav-recenter aria-label="Recenter on me">' + icon("nav", 20, true) + "<span>Recenter</span></button>" +
      '<button type="button" class="nav-end-btn" data-nav-end>End</button></div>';
    if (nav.showSteps) {
      var curEl = panel.querySelector(".nav-step.is-current");
      if (curEl) curEl.scrollIntoView({ block: "nearest" });
    }
  }
  function updateNavProgress() {
    if (!nav || !state.userLoc || !nav.coords.length) return;
    var best = 0, bestD = Infinity;
    nav.coords.forEach(function (c, i) {
      var d = haversineKm(state.userLoc.lat, state.userLoc.lng, c[0], c[1]);
      if (d < bestD) { bestD = d; best = i; }
    });
    nav.along = nav.cum[best] || 0;
    if (best > 0 && map && nav.routeCoords && map.getSource("traveled")) map.getSource("traveled").setData(lineFeature(nav.routeCoords.slice(0, best + 1)));
    var idx = nav.stepEnds.findIndex(function (end) { return nav.along <= end; });
    if (idx === -1) idx = nav.steps.length - 1;
    if (idx !== nav.stepIdx) { nav.stepIdx = idx; renderNavPanel(); }
    else if (!nav.preview) {
      var rem = $("navRemaining");
      if (rem) {
        var remaining = Math.max(0, nav.totalDist - nav.along);
        var mins = nav.totalDist > 0 ? Math.max(1, Math.round(nav.totalDur * (remaining / nav.totalDist) / 60)) : 0;
        rem.textContent = fmtDist(remaining) + " left · ~" + mins + " min";
      }
      var nd = $("navNextDist");
      if (nd) nd.textContent = nav.stepIdx >= nav.steps.length - 1 ? "You are almost there" : "in " + fmtDist(Math.max(0, (nav.stepEnds[nav.stepIdx] || 0) - nav.along));
    }
  }
  function bearingDeg(a, b) {
    var p1 = a.lat * Math.PI / 180, p2 = b.lat * Math.PI / 180, dl = (b.lng - a.lng) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function placeNavUserMarker(heading) {
    if (!map || typeof maplibregl === "undefined" || !state.userLoc) return;
    if (userMarker) userMarker.remove();
    var el = document.createElement("div");
    el.innerHTML = '<div class="nav-heading-arrow" style="transform:rotate(' + Math.round(heading || 0) + 'deg)"><span class="halo"></span><svg width="26" height="26" viewBox="0 0 24 24" fill="#007aff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"><polygon points="12 2.5 19.5 20 12 15.8 4.5 20"/></svg></div>';
    userMarker = new maplibregl.Marker({ element: el, interactive: false })
      .setLngLat([state.userLoc.lng, state.userLoc.lat]).addTo(map);
  }
  function clearRouteLayers() {
    if (map) {
      ["route", "traveled"].forEach(function (id) {
        var s = map.getSource(id);
        if (s) s.setData(emptyFC());
      });
    }
    if (destMarker) { destMarker.remove(); destMarker = null; }
    if (originMarker) { originMarker.remove(); originMarker = null; }
  }
  function startWatch() {
    if (!nav || nav.watchId != null || !navigator.geolocation) return;
    nav.watchId = navigator.geolocation.watchPosition(function (pos) {
      var prev = state.userLoc ? { lat: state.userLoc.lat, lng: state.userLoc.lng } : null;
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      var heading = (typeof pos.coords.heading === "number" && !isNaN(pos.coords.heading))
        ? pos.coords.heading : (prev ? bearingDeg(prev, state.userLoc) : 0);
      placeNavUserMarker(heading);
      if (nav && nav.following && map) {
        nav.heading = heading;
        var center = [state.userLoc.lng, state.userLoc.lat];
        if (!nav.zoomed) { nav.zoomed = true; map.flyTo({ center: center, zoom: 16, bearing: heading, pitch: 48, duration: 800 }); }
        else map.easeTo({ center: center, bearing: heading, pitch: 48, duration: 700 });
      }
      updateNavProgress();
    }, function () { }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  function stopNavigation() {
    if (nav && nav.watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(nav.watchId);
    clearRouteLayers();
    nav = null;
    document.body.classList.remove("nav-active");
    $("navPanel").hidden = true; $("navPanel").innerHTML = "";
    if (state.previewId) $("placePreview").hidden = false;
    placeUserMarker();
    if (map) map.easeTo({ pitch: 0, bearing: 0, duration: 600 });
    if (orderCount() > 0) { $("orderTray").hidden = false; $("mapHint").hidden = true; }
    else $("mapHint").hidden = false;
    refreshMapSize();
  }
  function startNavigation(cafe) {
    if (typeof maplibregl === "undefined" || !map) { toast("Map needs an internet connection for navigation."); return; }
    closeDetail(); document.body.classList.add("nav-active"); setView("map"); refreshMapSize();
    $("orderTray").hidden = true;
    $("placePreview").hidden = true; // restored on End navigation if a preview was open
    var begin = function () {
      var preview = !state.userLoc;
      var origin = state.userLoc || (function () { var c = map.getCenter(); return { lat: c.lat, lng: c.lng }; })();
      var url = "https://router.project-osrm.org/route/v1/driving/" + origin.lng + "," + origin.lat + ";" + cafe.lng + "," + cafe.lat + "?overview=full&geometries=geojson&steps=true";
      toast("Finding route to " + cafe.name + "…");
      fetch(url).then(function (r) { return r.json(); }).then(function (data) {
        if (!data.routes || !data.routes[0]) throw new Error("no route");
        var route = data.routes[0];
        clearRouteLayers();
        ensureRouteLayers();
        var coords = route.geometry.coordinates.map(function (p) { return [p[1], p[0]]; }); // [lat,lng] for progress math
        var routeCoords = coords.map(function (c) { return [c[1], c[0]]; }); // GeoJSON [lng,lat]
        // Visual route: white casing + solid blue line, gray overlay grows over the part you've traveled
        if (map.getSource("route")) map.getSource("route").setData(lineFeature(routeCoords));
        if (destMarker) destMarker.remove();
        var destEl = document.createElement("div");
        destEl.innerHTML = '<div class="dest-pulse"></div>';
        destMarker = new maplibregl.Marker({ element: destEl, anchor: "center", interactive: false })
          .setLngLat([cafe.lng, cafe.lat]).addTo(map);
        if (preview) {
          if (originMarker) originMarker.remove();
          var oEl = document.createElement("div");
          oEl.className = "user-marker";
          originMarker = new maplibregl.Marker({ element: oEl }).setLngLat([origin.lng, origin.lat]).addTo(map);
        }
        var routeBounds = new maplibregl.LngLatBounds(routeCoords[0], routeCoords[0]);
        routeCoords.forEach(function (pt) { routeBounds.extend(pt); });
        var cum = [0];
        for (var i = 1; i < coords.length; i++) cum.push(cum[i - 1] + haversineKm(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]) * 1000);
        var rawSteps = (route.legs && route.legs[0] && route.legs[0].steps) || [];
        var steps = rawSteps.map(function (s) { return { text: stepInstruction(s), dist: s.distance || 0, icon: stepIconName(s) }; });
        if (!steps.length) steps = [{ text: "Head toward " + cafe.name, dist: route.distance, icon: "nav" }];
        var stepEnds = [], acc = 0;
        steps.forEach(function (s) { acc += s.dist; stepEnds.push(acc); });
        nav = { cafe: cafe, coords: coords, routeCoords: routeCoords, bounds: routeBounds, cum: cum, steps: steps, stepEnds: stepEnds, stepIdx: 0, along: 0, totalDist: route.distance, totalDur: route.duration, preview: preview, following: true, showSteps: false, zoomed: false, heading: 0, watchId: null };
        if (!map._navFollowBound) {
          map._navFollowBound = true;
          map.on("dragstart", function () { if (nav) nav.following = false; });
        }
        map.fitBounds(routeBounds, { padding: 70, duration: 800 });
        $("navPanel").hidden = false; $("mapHint").hidden = true; $("orderTray").hidden = true;
        renderNavPanel();
        if (!preview) startWatch();
        toast((route.distance / 1000).toFixed(1) + " km · ~" + Math.max(1, Math.round(route.duration / 60)) + " min — navigating inside Asa Ta");
      }).catch(function () { toast("Could not load route. Check your connection and try again."); });
    };
    if (state.userLoc) begin(); else locate(begin);
  }

  /* ---------- geolocation ---------- */
  function placeUserMarker() {
    if (!map || typeof maplibregl === "undefined" || !state.userLoc) return;
    if (userMarker) userMarker.remove();
    var el = document.createElement("div");
    el.className = "user-marker";
    el.title = "You are here";
    userMarker = new maplibregl.Marker({ element: el }).setLngLat([state.userLoc.lng, state.userLoc.lat]).addTo(map);
  }
  function locate(after) {
    if (!navigator.geolocation) { toast("Geolocation is not supported on this device."); if (after) after(); return; }
    toast("Finding your location…");
    navigator.geolocation.getCurrentPosition(function (pos) {
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (map && typeof maplibregl !== "undefined") {
        placeUserMarker();
        setView("map"); refreshMapSize();
        setTimeout(function () { map.flyTo({ center: [state.userLoc.lng, state.userLoc.lat], zoom: Math.max(map.getZoom(), 15), duration: 800 }); }, 90);
      }
      if (state.sort !== "distance") { state.sort = "distance"; $("sortSelect").value = "distance"; }
      renderList(); renderMarkers();
      toast("Location on — places now sorted by distance");
      if (after) after();
    }, function () {
      toast("Location permission denied. Enable it in your browser to sort by distance & get routes.");
      if (after) after();
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  /* ---------- view switching (mobile bottom nav) ---------- */
  function setView(v) {
    var nav = v;
    if (v === "saved") { state.filter = "saved"; syncChips(); refresh(); v = "list"; }
    else if (v === "list" && state.nav === "saved") { state.filter = "all"; syncChips(); refresh(); }
    state.view = v; state.nav = nav;
    document.body.dataset.view = v;
    document.querySelectorAll("[data-view-btn]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.viewBtn === nav);
    });
    if (v === "map") refreshMapSize();
  }

  /* ---------- events ---------- */
  function syncChips() {
    document.querySelectorAll("#filterChips .chip").forEach(function (ch) {
      ch.classList.toggle("is-active", ch.dataset.filter === state.filter);
    });
  }
  function refresh() { renderList(); renderMarkers(); }

  /* ---------- Decision helpers: intents, random pick, shortlist, compare ---------- */
  var INTENTS = {
    study: { filter: "study", sort: "rating" },
    budget: { filter: "budget", sort: "budget" },
    milktea: { filter: "milktea", sort: "recommended" },
    restaurant: { filter: "restaurant", sort: "rating" },
    late: { filter: "late", sort: "recommended" },
    view: { filter: "view", sort: "rating" },
  };
  function intentCount(name) {
    return ALL_CAFES.filter(function (c) {
      if (!openInfo(c).open) return false;
      var tags = c.tags || [];
      switch (name) {
        case "study": return tags.includes("study");
        case "budget": return c.minDrink > 0 && c.minDrink < 150;
        case "milktea": return categoryOf(c) === "milktea";
        case "restaurant": return categoryOf(c) === "restaurant";
        case "late": return closesLate(c);
        case "view": return tags.includes("view") || tags.includes("outdoor") || (c.amenities && c.amenities.outdoor);
      }
      return false;
    }).length;
  }
  function syncIntents() {
    document.querySelectorAll("[data-intent]").forEach(function (b) {
      var n = b.dataset.intent;
      b.classList.toggle("is-active", state.intent === n);
      var span = b.querySelector("[data-intent-count]");
      if (span) span.textContent = intentCount(n) + " open now";
    });
  }
  function applyIntent(name) {
    var p = INTENTS[name]; if (!p) return;
    state.intent = name; state.filter = p.filter; state.sort = p.sort; state.maxBudget = 0;
    $("budgetSelect").value = "0"; $("sortSelect").value = p.sort;
    syncChips(); syncIntents(); refresh();
    var sb = document.querySelector(".sidebar"); if (sb) sb.scrollTop = 0;
  }
  function randomPick() {
    var pool = visibleCafes().filter(function (c) { return openInfo(c).open; });
    if (!pool.length) pool = visibleCafes();
    if (!pool.length) { toast("No places match those filters — try clearing them"); return; }
    var pick = pool[Math.floor(Math.random() * pool.length)];
    openDetail(pick.id);
    toast("Asa Ta? How about " + pick.name + "!");
  }
  function shareShortlist() {
    var ids = Object.keys(state.favs);
    if (!ids.length) { toast("Save a few places first — tap the heart on cafés you like"); return; }
    var url = location.href.split("?")[0].split("#")[0] + "?places=" + ids.join(",");
    var text = "Our Asa Ta shortlist (" + ids.length + " places) — menus, prices & budget inside:";
    if (navigator.share) { navigator.share({ title: "Asa Ta shortlist", text: text, url: url }).catch(function () { }); }
    else if (navigator.clipboard) {
      navigator.clipboard.writeText(text + " " + url).then(function () { toast("Shortlist link copied — send it to the barkada"); }, function () { toast(url); });
    } else toast(url);
  }
  function openCompare() {
    var favs = ALL_CAFES.filter(function (c) { return state.favs[c.id]; });
    if (favs.length < 2) return;
    var bestRating = Math.max.apply(null, favs.map(function (c) { return c.rating || 0; }));
    var priced = favs.filter(function (c) { return c.minDrink > 0; });
    var cheapest = priced.length ? Math.min.apply(null, priced.map(function (c) { return c.minDrink; })) : null;
    function menuCount(c) { return (c.menu || []).reduce(function (s, g) { return s + g.items.length; }, 0); }
    function row(label, fn, winFn) {
      return "<tr><th class=\"row-label\">" + label + "</th>" + favs.map(function (c) {
        return "<td" + (winFn && winFn(c) ? " class=\"win\"" : "") + ">" + fn(c) + "</td>";
      }).join("") + "</tr>";
    }
    $("compareContent").innerHTML =
      '<div class="compare-head"><h3>Compare Saved</h3><button type="button" class="compare-close" data-compare-close aria-label="Close compare">' + icon("x", 15) + "</button></div>" +
      '<div class="compare-wrap"><table class="compare-table"><tr><th class="row-label"></th>' +
      favs.map(function (c) { return '<th class="place-head"><span class="c-name">' + esc(c.name) + '</span><span class="c-area">' + esc(c.area) + "</span></th>"; }).join("") + "</tr>" +
      row("Status", function (c) { var i = openInfo(c); return '<span class="open-text ' + (i.open ? "is-open" : "is-closed") + '">' + esc(i.text) + "</span>"; }) +
      row("Rating", function (c) { return c.rating ? ("★ " + c.rating + ' <span style="color:var(--secondary)">(' + (c.reviews || 0) + " reviews)</span>") : "No rating yet"; }, function (c) { return bestRating > 0 && c.rating === bestRating; }) +
      row("Drinks from", function (c) { return c.minDrink ? php(c.minDrink) : "Menu soon"; }, function (c) { return cheapest && c.minDrink === cheapest; }) +
      row("Distance", function (c) { var d = distanceKm(c); return d == null ? "Enable Near Me" : (d < 1 ? Math.round(d * 1000) + " m away" : d.toFixed(1) + " km away"); }) +
      row("Category", function (c) { return { coffee: "Café", milktea: "Milk Tea", restaurant: "Restaurant" }[categoryOf(c)]; }) +
      row("Best for", function (c) { var t = (c.tags || []).filter(function (x) { return ["milktea", "restaurant", "late"].indexOf(x) === -1; }).map(function (x) { return TAG_LABELS[x] || x; }); return t.length ? t.join(", ") : "—"; }) +
      row("Menu here", function (c) { return menuCount(c) ? menuCount(c) + " items with prices" : "Coming soon"; }) +
      row("", function (c) { return '<button type="button" class="btn-primary small c-view" data-compare-view="' + esc(c.id) + '">View</button>'; }) +
      "</table></div>";
    $("compareBackdrop").hidden = false;
    $("compareSheet").hidden = false;
  }
  function closeCompare() {
    $("compareBackdrop").hidden = true;
    $("compareSheet").hidden = true;
  }

  function bind() {
    $("searchInput").addEventListener("input", function (e) {
      state.query = e.target.value;
      $("clearSearch").hidden = !state.query;
      refresh();
    });
    $("clearSearch").addEventListener("click", function () {
      $("searchInput").value = ""; state.query = ""; $("clearSearch").hidden = true; refresh(); $("searchInput").focus();
    });
    $("filterChips").addEventListener("click", function (e) {
      var chip = e.target.closest("[data-filter]"); if (!chip) return;
      state.filter = chip.dataset.filter; state.intent = null; syncChips(); syncIntents(); refresh();
      document.querySelectorAll("[data-view-btn]").forEach(function (b) {
        b.classList.toggle("is-active", b.dataset.viewBtn === (state.filter === "saved" && state.view === "list" ? "saved" : state.view));
      });
    });
    $("sortSelect").addEventListener("change", function (e) {
      state.sort = e.target.value;
      if (state.sort === "distance" && !state.userLoc) locate(); else refresh();
    });
    $("resetFilters").addEventListener("click", function () {
      state.query = ""; state.filter = "all"; state.intent = null; state.maxBudget = 0; state.sharedIds = null;
      $("budgetSelect").value = "0";
      $("searchInput").value = ""; $("clearSearch").hidden = true; syncChips(); syncIntents(); refresh();
    });

    // list delegation (cards, fav, pin)
    document.addEventListener("click", function (e) {
      var fav = e.target.closest("[data-fav]");
      if (fav) {
        var id = fav.dataset.fav;
        state.favs[id] = !state.favs[id]; if (!state.favs[id]) delete state.favs[id];
        save("asaTaFavs", state.favs);
        if (state.filter === "saved") refresh(); else renderList();
        // resync detail fav icon if open
        document.querySelectorAll('[data-fav="' + id + '"]').forEach(function (b) {
          var nowFav = !!state.favs[id];
          if (b.classList.contains("place-btn")) b.innerHTML = '<span class="circle">' + icon("heart", 21, nowFav) + '</span><span>' + (nowFav ? "Saved" : "Save") + "</span>";
          else if (b.classList.contains("btn-ghost")) b.innerHTML = icon("heart", 16, nowFav) + (nowFav ? "Saved" : "Save");
          else b.innerHTML = icon("heart", 18, nowFav);
          b.classList.toggle("is-fav", nowFav);
        });
        toast(state.favs[id] ? "Saved to your list" : "Removed from saved");
        return;
      }
      var pin = e.target.closest("[data-pin]");
      if (pin) {
        var c = ALL_CAFES.find(function (x) { return x.id === pin.dataset.pin; });
        if (c) focusCafeOnMap(c);
        return;
      }
      var add = e.target.closest("[data-add]"), rem = e.target.closest("[data-remove]");
      if (add || rem) {
        var key = (add || rem).dataset.add || (add || rem).dataset.remove;
        var cafe = ALL_CAFES.find(function (x) { return x.id === state.order.cafeId; });
        var qty = (state.order.items[key] || 0) + (add ? 1 : -1);
        if (qty <= 0) delete state.order.items[key]; else state.order.items[key] = qty;
        var qEl = $("qty-" + key.replace(":", "-")); if (qEl) qEl.textContent = Math.max(0, qty);
        if (cafe) renderBudget(cafe);
        return;
      }
      var prevMore = e.target.closest("[data-preview-more]");
      if (prevMore) { openDetail(prevMore.dataset.previewMore); return; }
      if (e.target.closest("[data-preview-close]")) { hidePreview(true); return; }
      if (e.target.closest("#placePreview .pp-head") && state.previewId) { openDetail(state.previewId); return; }
      var cmpView = e.target.closest("[data-compare-view]");
      if (cmpView) { closeCompare(); openDetail(cmpView.dataset.compareView); return; }
      if (e.target.closest("[data-compare-close]")) { closeCompare(); return; }
      if (e.target.closest("[data-nav-steps]")) { if (nav) { nav.showSteps = !nav.showSteps; renderNavPanel(); } return; }
      if (e.target.closest("[data-nav-end]")) { stopNavigation(); toast("Navigation ended"); return; }
      if (e.target.closest("[data-nav-recenter]")) {
        if (nav) nav.following = true;
        if (map && state.userLoc) { if (nav) nav.zoomed = true; map.flyTo({ center: [state.userLoc.lng, state.userLoc.lat], zoom: Math.max(map.getZoom(), 16), duration: 700, bearing: nav ? (nav.heading || 0) : map.getBearing(), pitch: nav ? 48 : 0 }); }
        else if (map && nav && nav.bounds) map.fitBounds(nav.bounds, { padding: 70, duration: 700 });
        return;
      }
      var routeBtn = e.target.closest("[data-route]");
      if (routeBtn) {
        var rc = ALL_CAFES.find(function (x) { return x.id === routeBtn.dataset.route; });
        if (rc) startNavigation(rc); // startNavigation closes the detail sheet itself
        return;
      }
      var copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) {
        var txt = copyBtn.dataset.copy;
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast("Address copied"); }, function () { toast(txt); });
        else toast(txt);
        return;
      }
      var shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        var stxt = shareBtn.dataset.share;
        if (navigator.share) navigator.share({ title: "Asa Ta?", text: stxt }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(stxt).then(function () { toast("Copied — send it to the barkada"); });
        return;
      }
      var opener = e.target.closest("[data-open-cafe]");
      if (opener && !e.target.closest(".detail-sheet")) { openDetail(opener.dataset.openCafe); }
    });

    // bottom nav
    document.querySelectorAll("[data-view-btn]").forEach(function (b) {
      b.addEventListener("click", function () { setView(b.dataset.viewBtn); });
    });
    $("locateBtnTop").addEventListener("click", function () { locate(); });
    $("locateBtnNav").addEventListener("click", function () { locate(); });
    $("mapLocateBtn").addEventListener("click", function () { locate(); });
    document.querySelectorAll("[data-map-mode]").forEach(function (b) {
      b.addEventListener("click", function () { setMapMode(b.dataset.mapMode); });
    });
    var satelliteBtn = document.querySelector("[data-map-layer='satellite']");
    if (satelliteBtn) satelliteBtn.addEventListener("click", function () { toggleSatellite(satelliteBtn); });
    $("randomBtn").addEventListener("click", randomPick);
    $("intentRow").addEventListener("click", function (e) {
      var t = e.target.closest("[data-intent]"); if (t) applyIntent(t.dataset.intent);
    });
    $("budgetSelect").addEventListener("change", function (e) {
      state.maxBudget = parseInt(e.target.value, 10) || 0;
      state.intent = null; syncIntents(); refresh();
    });
    $("compareBtn").addEventListener("click", openCompare);
    $("shareShortlistBtn").addEventListener("click", shareShortlist);
    $("sharedClear").addEventListener("click", function () {
      state.sharedIds = null;
      history.replaceState(null, "", location.pathname);
      refresh(); toast("Showing all places");
    });
    $("compareBackdrop").addEventListener("click", closeCompare);
    $("orderTray").addEventListener("click", function () { if (state.order.cafeId) openDetail(state.order.cafeId); });
    $("detailBackdrop").addEventListener("click", closeDetail);
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!$("compareSheet").hidden) closeCompare();
      else if (!$("detailSheet").hidden) closeDetail();
    });
    window.addEventListener("resize", refreshMapSize);
  }

  /* ---------- init ---------- */
  $("brandSub").textContent = "Cafés, milk tea & restos · " + CITY.name + " · " + ALL_CAFES.length + " places";
  bind();
  syncChips();
  // Shared shortlist link: ?places=id1,id2,... (from a barkada chat)
  var sharedParam = new URLSearchParams(location.search).get("places");
  if (sharedParam) {
    var sIds = sharedParam.split(",").filter(function (id) { return ALL_CAFES.some(function (c) { return c.id === id; }); });
    if (sIds.length) state.sharedIds = sIds;
  }
  renderList();
  initMap();
  setTimeout(refreshMapSize, 300);
  // Deep link from a shared place: ?cafe=<id> opens that café directly (still inside Asa Ta)
  var sharedCafe = new URLSearchParams(location.search).get("cafe");
  if (sharedCafe) {
    var sc = ALL_CAFES.find(function (c) { return c.id === sharedCafe; });
    if (sc) setTimeout(function () { openDetail(sc.id); }, 400);
  }
})();
