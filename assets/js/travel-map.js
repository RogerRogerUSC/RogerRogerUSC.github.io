(function () {
  var MAP = window.WORLD_MAP_NE1;
  var mount = document.getElementById("travel-map-root");
  if (!MAP || !mount) {
    return;
  }

  /* ========================================================================
     Editable Travel Data
     To record a future trip:
     1. Add any new logo key to LOGOS (optional).
     2. Add any new city to CITIES (with lat, lon, ISO numeric countryId, continent).
     3. Add one entry to TRIPS (newest first). Map pins, conference logos, arcs,
        country shading, summary stats, and interactive itinerary update automatically.
     ======================================================================== */

  var LOGOS = {
    neurips: { src: "assets/images/logos/neurips.svg", w: 25, h: 28, cls: "is-neurips" },
    iclr: { src: "assets/images/logos/iclr.svg", w: 28, h: 24, cls: "is-iclr" },
    iccopt: { src: "assets/images/logos/iccopt.svg", w: 22, h: 22, cls: "is-iccopt" },
    wiopt: { src: "assets/images/logos/wiopt.png", w: 58, h: 23, cls: "is-wiopt" }
  };

  var CITIES = {
    rochester: {
      name: "Rochester",
      region: "Rochester, NY, USA",
      lat: 43.1566,
      lon: -77.6088,
      countryId: "840",
      continent: "North America",
      label: [10, -7, "start"]
    },
    vancouver: {
      name: "Vancouver",
      region: "Vancouver, BC, Canada",
      lat: 49.2827,
      lon: -123.1207,
      countryId: "124",
      continent: "North America",
      badge: { logo: "neurips", gap: -7, title: "NeurIPS '24", sub: "Vancouver", dx: -112, dy: -26, leaderX: 96 }
    },
    sunnyvale: {
      name: "Sunnyvale",
      region: "Sunnyvale, CA, USA",
      lat: 37.3688,
      lon: -122.0363,
      countryId: "840",
      continent: "North America",
      label: [-10, -10, "end"]
    },
    los_angeles: {
      name: "Los Angeles",
      region: "Los Angeles, CA, USA",
      lat: 34.0224,
      lon: -118.2851,
      countryId: "840",
      continent: "North America",
      badge: { logo: "iccopt", gap: 6, title: "ICCOPT '25", sub: "Los Angeles", dx: -128, dy: 1, leaderX: 108 }
    },
    san_diego: {
      name: "San Diego",
      region: "San Diego, CA, USA",
      lat: 32.7157,
      lon: -117.1611,
      countryId: "840",
      continent: "North America",
      pinOffset: [1.6, 1.6],
      badge: { logo: "neurips", gap: -7, title: "NeurIPS '25", sub: "San Diego", dx: 60, dy: 34, leaderX: -4 }
    },
    columbus: {
      name: "Columbus",
      region: "Columbus, OH, USA",
      lat: 40.0067,
      lon: -83.0305,
      countryId: "840",
      continent: "North America",
      badge: { logo: "wiopt", gap: 6, title: "& AIMACCS", sub: "Columbus", dx: 34, dy: 15, leaderX: -4, titleDy: 7, subAlign: "logo", subDy: 22 }
    },
    rio: {
      name: "Rio de Janeiro",
      region: "Rio de Janeiro, Brazil",
      lat: -22.9068,
      lon: -43.1729,
      countryId: "076",
      continent: "South America",
      badge: { logo: "iclr", gap: 6, title: "ICLR '26", sub: "Rio de Janeiro", dx: 16, dy: -2 }
    },
    sydney: {
      name: "Sydney",
      region: "Sydney, Australia",
      lat: -33.8688,
      lon: 151.2093,
      countryId: "036",
      continent: "Oceania",
      badge: { logo: "neurips", gap: -7, title: "NeurIPS '26", sub: "Sydney", dx: -120, dy: -14, leaderX: 102 }
    }
  };

  var TRIPS = [
    {
      id: "neurips-2026",
      date: "2026.12",
      event: "NeurIPS 2026",
      logo: "neurips",
      from: "los_angeles",
      to: "sydney",
      routeText: "Los Angeles \u2192 Sydney"
    },
    {
      id: "wiopt-aimaccs-2026",
      date: "2026.06",
      event: "WiOpt & AIMACCS",
      logo: "wiopt",
      from: "sunnyvale",
      to: "columbus",
      venue: "The Ohio State University",
      routeText: "Sunnyvale \u2192 Columbus (OSU)"
    },
    {
      id: "iclr-2026",
      date: "2026.04",
      event: "ICLR 2026",
      logo: "iclr",
      from: "los_angeles",
      to: "rio",
      routeText: "Los Angeles \u2192 Rio de Janeiro"
    },
    {
      id: "neurips-2025",
      date: "2025.12",
      event: "NeurIPS 2025",
      logo: "neurips",
      from: "los_angeles",
      to: "san_diego",
      routeText: "Los Angeles \u2192 San Diego"
    },
    {
      id: "iccopt-2025",
      date: "2025.07",
      event: "ICCOPT 2025",
      logo: "iccopt",
      from: null,
      to: "los_angeles",
      venue: "University of Southern California",
      routeText: "Los Angeles (USC)"
    },
    {
      id: "neurips-2024",
      date: "2024.12",
      event: "NeurIPS 2024",
      logo: "neurips",
      from: "rochester",
      to: "vancouver",
      routeText: "Rochester \u2192 Vancouver"
    }
  ];

  /* ========================================================================
     Projection & Spherical Great-Circle Geometry (Natural Earth I)
     ======================================================================== */

  var SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, attrs[k]);
      });
    }
    if (parent) {
      parent.appendChild(node);
    }
    return node;
  }

  function project(lon, lat) {
    var lam = (lon * Math.PI) / 180;
    var phi = (lat * Math.PI) / 180;
    var p2 = phi * phi;
    var p4 = p2 * p2;
    var xr = lam * (0.870700 - 0.131979 * p2 - 0.013791 * p4 + 0.003971 * p4 * p2 - 0.001529 * p4 * p4);
    var yr = phi * (1.007226 + 0.015085 * p2 - 0.044475 * p4 + 0.028874 * p4 * p2 - 0.005916 * p4 * p4);
    return [MAP.cx + xr * MAP.S, MAP.cy - yr * MAP.S];
  }

  function cityPoint(cityKey) {
    var city = CITIES[cityKey];
    var pt = project(city.lon, city.lat);
    if (city.pinOffset) {
      return [pt[0] + city.pinOffset[0], pt[1] + city.pinOffset[1]];
    }
    return pt;
  }

  function greatCircleSegments(lon1, lat1, lon2, lat2, steps) {
    var p1 = (lat1 * Math.PI) / 180;
    var l1 = (lon1 * Math.PI) / 180;
    var p2 = (lat2 * Math.PI) / 180;
    var l2 = (lon2 * Math.PI) / 180;

    var x1 = Math.cos(p1) * Math.cos(l1);
    var y1 = Math.cos(p1) * Math.sin(l1);
    var z1 = Math.sin(p1);
    var x2 = Math.cos(p2) * Math.cos(l2);
    var y2 = Math.cos(p2) * Math.sin(l2);
    var z2 = Math.sin(p2);

    var dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
    var omega = Math.acos(dot);
    if (omega < 1e-6) {
      return [[[lon1, lat1], [lon2, lat2]]];
    }

    var sinO = Math.sin(omega);
    var pts = [];
    for (var i = 0; i <= steps; i += 1) {
      var t = i / steps;
      var a = Math.sin((1 - t) * omega) / sinO;
      var b = Math.sin(t * omega) / sinO;
      var x = a * x1 + b * x2;
      var y = a * y1 + b * y2;
      var z = a * z1 + b * z2;
      var lat = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
      var lon = (Math.atan2(y, x) * 180) / Math.PI;
      pts.push([lon, lat]);
    }

    var segments = [[]];
    for (var j = 0; j < pts.length; j += 1) {
      var cur = pts[j];
      if (j > 0) {
        var prev = pts[j - 1];
        if (Math.abs(cur[0] - prev[0]) > 180) {
          var d1, d2, frac, crossLat;
          if (prev[0] < 0 && cur[0] > 0) {
            d1 = -180 - prev[0];
            d2 = (cur[0] - 360) - prev[0];
            frac = d1 / d2;
            crossLat = prev[1] + frac * (cur[1] - prev[1]);
            segments[segments.length - 1].push([-180, crossLat]);
            segments.push([[180, crossLat]]);
          } else {
            d1 = 180 - prev[0];
            d2 = (cur[0] + 360) - prev[0];
            frac = d1 / d2;
            crossLat = prev[1] + frac * (cur[1] - prev[1]);
            segments[segments.length - 1].push([180, crossLat]);
            segments.push([[-180, crossLat]]);
          }
        }
      }
      segments[segments.length - 1].push(cur);
    }
    return segments;
  }

  /* ========================================================================
     Derive Visited Countries, City Roles & Summary Counts
     ======================================================================== */

  var visitedCountries = {};
  var visitedContinents = {};
  var confCityKeys = {};
  var usedCityKeys = {};
  var cityEvents = {};

  Object.keys(CITIES).forEach(function (k) {
    cityEvents[k] = { attended: [], departed: [] };
  });

  TRIPS.forEach(function (trip) {
    var dest = CITIES[trip.to];
    if (dest) {
      confCityKeys[trip.to] = true;
      usedCityKeys[trip.to] = true;
      visitedCountries[dest.countryId] = true;
      visitedContinents[dest.continent] = true;
      cityEvents[trip.to].attended.push(trip);
    }
    if (trip.from && CITIES[trip.from]) {
      usedCityKeys[trip.from] = true;
      visitedCountries[CITIES[trip.from].countryId] = true;
      visitedContinents[CITIES[trip.from].continent] = true;
      cityEvents[trip.from].departed.push(trip);
    }
  });

  /* ========================================================================
     Build Map SVG, Conference Logo Callouts, Tooltip & Interactive Itinerary
     ======================================================================== */

  var stage = document.createElement("div");
  stage.className = "travel-map-stage";

  var svg = el(
    "svg",
    {
      class: "travel-map-svg",
      viewBox: "0 0 " + MAP.W + " " + MAP.H,
      role: "img",
      "aria-label": "World map showing conference travel routes, venues, and conference logos"
    },
    stage
  );

  // Globe ocean background
  el("path", { class: "map-ocean", d: MAP.outline }, svg);

  // Countries layer
  var countriesGroup = el("g", { class: "map-countries" }, svg);
  MAP.countries.forEach(function (entry) {
    var cid = entry[0];
    var pathData = entry[1];
    el(
      "path",
      {
        class: visitedCountries[cid] ? "map-country is-visited" : "map-country",
        d: pathData
      },
      countriesGroup
    );
  });

  // Flight routes layer
  var routesGroup = el("g", { class: "map-routes" }, svg);
  var routeNodes = {};

  TRIPS.forEach(function (trip) {
    if (!trip.from || !CITIES[trip.from] || !CITIES[trip.to]) {
      return;
    }
    var c1 = CITIES[trip.from];
    var c2 = CITIES[trip.to];
    var segs = greatCircleSegments(c1.lon, c1.lat, c2.lon, c2.lat, 56);
    var group = el("g", { class: "map-route", "data-trip": trip.id }, routesGroup);

    var dAll = segs
      .map(function (seg) {
        return (
          "M" +
          seg
            .map(function (pt, idx) {
              var xy = project(pt[0], pt[1]);
              if (idx === seg.length - 1 && c2.pinOffset) {
                xy = [xy[0] + c2.pinOffset[0], xy[1] + c2.pinOffset[1]];
              }
              return xy[0].toFixed(1) + "," + xy[1].toFixed(1);
            })
            .join("L")
        );
      })
      .join(" ");

    el("path", { class: "map-route-hit", d: dAll }, group);
    el("path", { class: "map-route-line", d: dAll }, group);
    routeNodes[trip.id] = group;
  });

  // Pins layer (departure hubs first, conference venues on top)
  var pinsGroup = el("g", { class: "map-pins" }, svg);
  var calloutsGroup = el("g", { class: "map-callouts" }, svg);
  var pinNodes = {};
  var calloutNodes = {};

  var orderedCities = Object.keys(usedCityKeys).sort(function (a, b) {
    var aConf = confCityKeys[a] ? 1 : 0;
    var bConf = confCityKeys[b] ? 1 : 0;
    return aConf - bConf;
  });

  orderedCities.forEach(function (key) {
    var city = CITIES[key];
    var pt = cityPoint(key);
    var isConf = Boolean(confCityKeys[key]);

    var g = el(
      "g",
      {
        class: isConf ? "map-pin is-venue" : "map-pin is-origin",
        "data-city": key,
        tabindex: "0",
        role: "button",
        "aria-label": city.region
      },
      pinsGroup
    );

    el("circle", { class: "pin-hit", cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: "10.5" }, g);
    if (isConf) {
      el("circle", { class: "pin-halo", cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: "8.5" }, g);
      el("circle", { class: "pin-dot", cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: "4.6" }, g);
    } else {
      el("circle", { class: "pin-origin", cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: "3.6" }, g);
    }
    pinNodes[key] = g;

    // Conference logo + label callout (or lightweight origin label)
    var cg = el(
      "g",
      {
        class: isConf ? "map-callout is-venue" : "map-callout is-origin",
        "data-city": key
      },
      calloutsGroup
    );

    if (city.badge && LOGOS[city.badge.logo]) {
      var b = city.badge;
      var logo = LOGOS[b.logo];
      var bx = pt[0] + b.dx;
      var by = pt[1] + b.dy;

      if (typeof b.leaderX === "number") {
        el(
          "line",
          {
            class: "map-leader",
            x1: pt[0].toFixed(1),
            y1: pt[1].toFixed(1),
            x2: (bx + b.leaderX).toFixed(1),
            y2: (by + 2).toFixed(1)
          },
          cg
        );
      }

      var ix = bx;
      var iy = by - logo.h / 2;
      el(
        "image",
        {
          class: "map-conf-logo " + logo.cls,
          href: logo.src,
          x: ix.toFixed(1),
          y: iy.toFixed(1),
          width: logo.w,
          height: logo.h,
          preserveAspectRatio: "xMidYMid meet"
        },
        cg
      );

      var tx = ix + logo.w + (typeof b.gap === "number" ? b.gap : 6);
      var ty = by + (typeof b.titleDy === "number" ? b.titleDy : 1);
      var titleNode = el(
        "text",
        {
          class: "map-label is-venue",
          x: tx.toFixed(1),
          y: ty.toFixed(1),
          "text-anchor": "start"
        },
        cg
      );
      titleNode.textContent = b.title;

      var subX = b.subAlign === "logo" ? ix : tx;
      var subY = by + (typeof b.subDy === "number" ? b.subDy : 16);
      var subNode = el(
        "text",
        {
          class: "map-label-sub",
          x: subX.toFixed(1),
          y: subY.toFixed(1),
          "text-anchor": "start"
        },
        cg
      );
      subNode.textContent = b.sub;
    } else if (city.label) {
      var lbl = el(
        "text",
        {
          class: isConf ? "map-label is-venue" : "map-label is-origin",
          x: (pt[0] + city.label[0]).toFixed(1),
          y: (pt[1] + city.label[1]).toFixed(1),
          "text-anchor": city.label[2]
        },
        cg
      );
      lbl.textContent = city.name;
    }

    calloutNodes[key] = cg;
  });

  // Floating tooltip
  var tooltip = document.createElement("div");
  tooltip.className = "travel-tooltip";
  tooltip.setAttribute("role", "status");
  tooltip.setAttribute("aria-live", "polite");
  stage.appendChild(tooltip);

  // Legend + stats bar
  var bar = document.createElement("div");
  bar.className = "travel-map-bar";

  var legend = document.createElement("div");
  legend.className = "travel-legend";
  legend.innerHTML =
    '<span class="legend-item"><span class="legend-dot is-venue"></span>Conference</span>' +
    '<span class="legend-item"><span class="legend-dot is-origin"></span>Departure</span>' +
    '<span class="legend-item"><span class="legend-line"></span>Route</span>';

  var stats = document.createElement("div");
  stats.className = "travel-stats";
  var tripCount = TRIPS.length;
  var countryCount = Object.keys(visitedCountries).length;
  var continentCount = Object.keys(visitedContinents).length;
  stats.textContent =
    tripCount + " trips \u00b7 " + countryCount + " countries \u00b7 " + continentCount + " continents";

  bar.appendChild(legend);
  bar.appendChild(stats);

  // Compact interactive itinerary strip
  var tripList = document.createElement("ul");
  tripList.className = "travel-trips";
  var tripRowNodes = {};

  TRIPS.forEach(function (trip) {
    var li = document.createElement("li");
    li.className = "travel-trip-item";
    li.setAttribute("data-trip", trip.id);
    li.setAttribute("tabindex", "0");

    var dateEl = document.createElement("span");
    dateEl.className = "travel-trip-date";
    dateEl.textContent = trip.date;

    var mainEl = document.createElement("span");
    mainEl.className = "travel-trip-main";

    var eventEl = document.createElement("span");
    eventEl.className = "travel-trip-event";
    eventEl.textContent = trip.event;

    var routeEl = document.createElement("span");
    routeEl.className = "travel-trip-route";
    routeEl.textContent = trip.routeText;

    mainEl.appendChild(eventEl);
    mainEl.appendChild(routeEl);
    li.appendChild(dateEl);
    li.appendChild(mainEl);
    tripList.appendChild(li);
    tripRowNodes[trip.id] = li;
  });

  mount.innerHTML = "";
  mount.appendChild(stage);
  mount.appendChild(bar);
  mount.appendChild(tripList);

  /* ========================================================================
     Interactive Highlighting & Tooltips
     ======================================================================== */

  var lockedKey = null;

  function positionTooltip(px, py) {
    var pctX = (px / MAP.W) * 100;
    var pctY = (py / MAP.H) * 100;
    tooltip.style.left = pctX.toFixed(2) + "%";
    tooltip.style.top = pctY.toFixed(2) + "%";
    tooltip.classList.toggle("align-right", pctX > 72);
    tooltip.classList.toggle("align-left", pctX < 24);
    tooltip.classList.toggle("place-below", pctY < 24);
  }

  function showCityTooltip(cityKey) {
    var city = CITIES[cityKey];
    var info = cityEvents[cityKey];
    var pt = cityPoint(cityKey);

    tooltip.innerHTML = "";
    var title = document.createElement("div");
    title.className = "travel-tooltip-title";
    title.textContent = city.region;
    tooltip.appendChild(title);

    info.attended.forEach(function (trip) {
      var row = document.createElement("div");
      row.className = "travel-tooltip-row";
      if (trip.logo && LOGOS[trip.logo]) {
        var img = document.createElement("img");
        img.className = "travel-tooltip-logo " + LOGOS[trip.logo].cls;
        img.src = LOGOS[trip.logo].src;
        img.alt = "";
        img.setAttribute("aria-hidden", "true");
        row.appendChild(img);
      }
      var textWrap = document.createElement("div");
      var detail = trip.venue ? " (" + trip.venue + ")" : "";
      var origin = trip.from ? " \u00b7 from " + CITIES[trip.from].name : "";
      textWrap.innerHTML =
        "<strong>" + trip.event + "</strong>" + detail + " <span>" + trip.date + origin + "</span>";
      row.appendChild(textWrap);
      tooltip.appendChild(row);
    });

    if (info.departed.length) {
      var dep = document.createElement("div");
      dep.className = "travel-tooltip-meta";
      var names = info.departed
        .map(function (t) {
          return t.event + " (" + CITIES[t.to].name + ")";
        })
        .join(", ");
      dep.textContent = "Departed for: " + names;
      tooltip.appendChild(dep);
    }

    positionTooltip(pt[0], pt[1]);
    tooltip.classList.add("is-visible");
  }

  function hideTooltip() {
    tooltip.classList.remove("is-visible");
  }

  function clearHighlight() {
    svg.classList.remove("has-focus");
    Object.keys(routeNodes).forEach(function (id) {
      routeNodes[id].classList.remove("is-active");
    });
    Object.keys(pinNodes).forEach(function (k) {
      pinNodes[k].classList.remove("is-active");
      calloutNodes[k].classList.remove("is-active");
    });
    Object.keys(tripRowNodes).forEach(function (id) {
      tripRowNodes[id].classList.remove("is-active");
    });
    hideTooltip();
  }

  function focusTrip(tripId, showTip) {
    var trip = TRIPS.find(function (t) {
      return t.id === tripId;
    });
    if (!trip) {
      return;
    }
    clearHighlight();
    svg.classList.add("has-focus");
    if (routeNodes[trip.id]) {
      routeNodes[trip.id].classList.add("is-active");
    }
    if (trip.from && pinNodes[trip.from]) {
      pinNodes[trip.from].classList.add("is-active");
      calloutNodes[trip.from].classList.add("is-active");
    }
    if (pinNodes[trip.to]) {
      pinNodes[trip.to].classList.add("is-active");
      calloutNodes[trip.to].classList.add("is-active");
    }
    if (tripRowNodes[trip.id]) {
      tripRowNodes[trip.id].classList.add("is-active");
    }
    if (showTip) {
      showCityTooltip(trip.to);
    }
  }

  function focusCity(cityKey) {
    clearHighlight();
    svg.classList.add("has-focus");
    pinNodes[cityKey].classList.add("is-active");
    calloutNodes[cityKey].classList.add("is-active");

    TRIPS.forEach(function (trip) {
      if (trip.to === cityKey || trip.from === cityKey) {
        if (routeNodes[trip.id]) {
          routeNodes[trip.id].classList.add("is-active");
        }
        if (trip.from && pinNodes[trip.from]) {
          pinNodes[trip.from].classList.add("is-active");
          calloutNodes[trip.from].classList.add("is-active");
        }
        if (pinNodes[trip.to]) {
          pinNodes[trip.to].classList.add("is-active");
          calloutNodes[trip.to].classList.add("is-active");
        }
        if (tripRowNodes[trip.id]) {
          tripRowNodes[trip.id].classList.add("is-active");
        }
      }
    });
    showCityTooltip(cityKey);
  }

  function bindCityNode(node, key) {
    node.addEventListener("mouseenter", function () {
      if (!lockedKey) {
        focusCity(key);
      }
    });
    node.addEventListener("mouseleave", function () {
      if (!lockedKey) {
        clearHighlight();
      }
    });
    node.addEventListener("click", function (event) {
      event.stopPropagation();
      var id = "city:" + key;
      if (lockedKey === id) {
        lockedKey = null;
        clearHighlight();
      } else {
        lockedKey = id;
        focusCity(key);
      }
    });
  }

  // Bind pin and callout events so clicking either the dot or the conference logo works
  orderedCities.forEach(function (key) {
    var pin = pinNodes[key];
    bindCityNode(pin, key);
    pin.addEventListener("focus", function () {
      if (!lockedKey) {
        focusCity(key);
      }
    });
    pin.addEventListener("blur", function () {
      if (!lockedKey) {
        clearHighlight();
      }
    });
    if (confCityKeys[key]) {
      bindCityNode(calloutNodes[key], key);
    }
  });

  // Bind route events
  Object.keys(routeNodes).forEach(function (tripId) {
    var node = routeNodes[tripId];
    node.addEventListener("mouseenter", function () {
      if (!lockedKey) {
        focusTrip(tripId, true);
      }
    });
    node.addEventListener("mouseleave", function () {
      if (!lockedKey) {
        clearHighlight();
      }
    });
    node.addEventListener("click", function (event) {
      event.stopPropagation();
      var id = "trip:" + tripId;
      if (lockedKey === id) {
        lockedKey = null;
        clearHighlight();
      } else {
        lockedKey = id;
        focusTrip(tripId, true);
      }
    });
  });

  // Bind itinerary row events
  TRIPS.forEach(function (trip) {
    var row = tripRowNodes[trip.id];
    row.addEventListener("mouseenter", function () {
      if (!lockedKey) {
        focusTrip(trip.id, false);
      }
    });
    row.addEventListener("mouseleave", function () {
      if (!lockedKey) {
        clearHighlight();
      }
    });
    row.addEventListener("focus", function () {
      if (!lockedKey) {
        focusTrip(trip.id, false);
      }
    });
    row.addEventListener("blur", function () {
      if (!lockedKey) {
        clearHighlight();
      }
    });
    row.addEventListener("click", function (event) {
      event.stopPropagation();
      var id = "trip:" + trip.id;
      if (lockedKey === id) {
        lockedKey = null;
        clearHighlight();
      } else {
        lockedKey = id;
        focusTrip(trip.id, true);
      }
    });
  });

  document.addEventListener("click", function () {
    if (lockedKey) {
      lockedKey = null;
      clearHighlight();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && lockedKey) {
      lockedKey = null;
      clearHighlight();
    }
  });
})();
