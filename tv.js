(function () {
  "use strict";
  function $(s) {
    return document.querySelector(s);
  }
  function tr(a, b) {
    return p.lang === "es" ? b : a;
  }
  var key = "mendez",
    p,
    apps = [],
    list = [],
    view = "home",
    page = 0,
    cols = 5,
    size = 5,
    selected,
    group = 0,
    query = "",
    ambient = false,
    last = Date.now(),
    rotation = last,
    wall = 2,
    toastTimer,
    scan = 0,
    busy = 0,
    wx = null,
    request = null,
    nextWeather = 0,
    problem = "",
    preview =
      !window.tizen &&
      location.port !== "8081" &&
      !/Tizen/i.test(navigator.userAgent);
  var link = ":tube",
    hub = ":brew",
    nav = ["home", "all", "search", "settings"];
  var options = {
    lang: ["en", "es"],
    clock: ["12", "24"],
    theme: ["ocean", "midnight", "sand"],
    unit: ["F", "C"],
    wall: [2, 1, 3, 0],
    idle: [5, 10, 0],
    youtube: [false, true]
  };
  function defaults() {
    var d = {
      favorites: [],
      hidden: [],
      tubeId: link,
      order: [],
      groups: {},
      city: ["Baton Rouge", 30.45, -91.15]
    };
    Object.keys(options).forEach(function (k) {
      d[k] = options[k][0];
    });
    "initialized quiet rotate fast contrast safe weather"
      .split(" ")
      .forEach(function (k) {
        d[k] = false;
      });
    return d;
  }
  function validCity(c) {
    return (
      Array.isArray(c) &&
      typeof c[0] === "string" &&
      c[0].length <= 80 &&
      typeof c[1] === "number" &&
      Math.abs(c[1]) <= 90 &&
      typeof c[2] === "number" &&
      Math.abs(c[2]) <= 180
    );
  }
  function load() {
    p = defaults();
    try {
      var s = JSON.parse(localStorage.getItem(key) || "{}");
      if (!s || typeof s !== "object" || Array.isArray(s)) throw Error();
      Object.keys(p).forEach(function (k) {
        var v = s[k];
        if (v === undefined) return;
        if (k === "tubeId") {
          if (typeof v === "string" && v.length < 256) p.tubeId = v;
        } else if (options[k]) {
          if (options[k].indexOf(v) < 0) throw Error();
          p[k] = v;
        } else if (k === "city") {
          if (!validCity(v)) throw Error();
          p.city = v;
        } else if (k === "groups") {
          Object.keys(v)
            .slice(0, 3000)
            .forEach(function (id) {
              if (id.charAt(0) === "$" && [1, 2, 3].indexOf(v[id]) >= 0)
                p.groups[id] = v[id];
            });
        } else if (Array.isArray(p[k])) {
          if (!Array.isArray(v)) throw Error();
          v.slice(0, 3000).forEach(function (id) {
            if (
              typeof id === "string" &&
              id.length < 256 &&
              p[k].indexOf(id) < 0
            )
              p[k].push(id);
          });
        } else if (typeof v === "boolean") p[k] = v;
        else throw Error();
      });
    } catch (e) {
      p = defaults();
      p.safe = true;
      problem = "Recovery / Recuperación";
    }
    wall = p.wall;
  }
  function tell(s) {
    $("aside").textContent = s;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      $("aside").textContent = "";
    }, 4500);
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(p));
    } catch (e) {
      tell(tr("Cannot save preferences", "No se puede guardar"));
    }
  }
  function tick() {
    var d = new Date(),
      h = d.getHours(),
      m = ("0" + d.getMinutes()).slice(-2);
    $("#clock").textContent =
      p.clock === "12"
        ? (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM")
        : ("0" + h).slice(-2) + ":" + m;
    $("#date").textContent = d.toLocaleDateString(
      p.lang === "es" ? "es-US" : "en-US",
      { weekday: "long", month: "long", day: "numeric" }
    );
  }
  function photo() {
    var n = p.safe ? 0 : wall;
    if ($("#photo").dataset.wall !== String(n)) {
      $("#photo").dataset.wall = n;
      $("#photo").style.backgroundImage =
        "url(" + (n ? n + ".jpg" : "wall0.svg") + ")";
    }
  }
  function toggle(a, id) {
    var i = a.indexOf(id);
    if (i < 0) a.push(id);
    else a.splice(i, 1);
  }
  function labels() {
    return tr(
      ["Home", "Library", "Search", "Settings"],
      ["Inicio", "Biblioteca", "Buscar", "Ajustes"]
    );
  }
  function groups() {
    return tr(
      ["All", "Watch", "Listen", "Play", "Hidden"],
      ["Todo", "Ver", "Escuchar", "Jugar", "Ocultas"]
    );
  }
  // Custom adapter only. Stock hosts never receive a probe or socket connection.
  var signature = location.hash.match(/^#mendez=([0-9a-f]{48})$/),
    session =
      signature &&
      location.origin === "http://127.0.0.1:8081" &&
      location.pathname.indexOf("/module/") === 0
        ? signature[1]
        : "",
    modules = [],
    tubeModule = null,
    firstSync = true,
    nextSync = 0,
    syncing = null,
    connected = false,
    iconQueue = [],
    cache = [],
    loading = 0,
    watchId = null,
    eventTimer,
    iconTimer,
    launching = false;
  if (session) {
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
  }
  function callHost(action, id, version, done) {
    var x = new XMLHttpRequest(),
      ended = false;
    function finish() {
      if (ended) return;
      ended = true;
      var data = null;
      if (x.status === 200) {
        try {
          if (action === "icon") {
            if (x.response.type === "image/png" && x.response.size <= 262144)
              data = x.response;
          } else if (x.responseText.length <= 131072) {
            var r = JSON.parse(x.responseText);
            if (r.schema === 2) data = r;
          }
        } catch (e) {}
      }
      done(data);
    }
    try {
      x.open("POST", "/mendez-v2/" + action, true);
      x.timeout = 3500;
      x.setRequestHeader("X-Mendez", session);
      if (id) x.setRequestHeader("X-App", id);
      if (version) x.setRequestHeader("X-Version", version);
      if (action === "icon") x.responseType = "blob";
      x.onload = x.onerror = x.ontimeout = x.onabort = finish;
      x.send(null);
    } catch (e) {
      setTimeout(finish, 0);
    }
    return x;
  }
  function syncModules() {
    if (!session || p.safe || syncing || document.hidden || launching) return;
    nextSync = Date.now() + 60000;
    syncing = callHost("list", "", "", function (data) {
      syncing = null;
      if (p.safe || document.hidden) return;
      var previousStatus = connected;
      connected = !!(
        data &&
        Array.isArray(data.modules) &&
        data.modules.length <= 256
      );
      if (!connected) {
        if (
          !previousStatus &&
          nextSync > Date.now() + 50000 &&
          session &&
          firstSync
        ) {
          firstSync = false;
          setTimeout(syncModules, 650);
        }
        if (previousStatus || view === "diag") redrawInventory();
        return;
      }
      firstSync = false;
      var mapped = [],
        seen = Object.create(null),
        tube = null;
      data.modules.forEach(function (m) {
        if (
          !m ||
          typeof m.id !== "string" ||
          !/^(gh|npm)\/[\w@./-]{1,196}$/.test(m.id) ||
          seen[m.id] ||
          typeof m.name !== "string" ||
          !m.name.trim() ||
          m.name.length > 80 ||
          typeof m.version !== "string"
        )
          return;
        seen[m.id] = true;
        if (m.tube === true) {
          if (!tube || m.direct) tube = m;
          return;
        }
        mapped.push({
          id: ":module/" + m.id,
          name: m.name,
          version: m.version,
          module: true
        });
      });
      var changed =
        !previousStatus ||
        JSON.stringify(mapped) !== JSON.stringify(modules) ||
        JSON.stringify(tube) !== JSON.stringify(tubeModule);
      modules = mapped;
      tubeModule = tube;
      if (!changed) return;
      redrawInventory();
    });
  }
  function directTube(a) {
    launching = true;
    callHost("tube", tubeModule.id, tubeModule.version, function (r) {
      launching = false;
      if (
        !r ||
        r.url !==
          "https://youtube.com/tv?additionalDataUrl=http%3A%2F%2Flocalhost%3A8085%2Fdial%2Fapps%2FYouTube" ||
        p.safe ||
        document.hidden
      ) {
        connected = false;
        selected = a;
        go("handoff");
        tell(
          tr("Select TizenTube in TizenBrew", "Elige TizenTube en TizenBrew")
        );
        return;
      }
      if (Array.isArray(r.keys))
        r.keys.slice(0, 24).forEach(function (k) {
          if (/^Media[A-Za-z]+$/.test(k))
            try {
              tizen.tvinputdevice.registerKey(k);
            } catch (e) {}
        });
      try {
        location.replace(r.url);
      } catch (e) {
        selected = a;
        go("handoff");
      }
    });
  }
  function clearIcons() {
    clearTimeout(iconTimer);
    iconQueue = [];
    cache.forEach(function (c) {
      if (c.url) URL.revokeObjectURL(c.url);
    });
    cache = [];
  }
  function drain() {
    if (
      !connected ||
      p.safe ||
      document.hidden ||
      loading >= 2 ||
      !iconQueue.length
    )
      return;
    var job = iconQueue.shift();
    if (!document.body.contains(job.img)) return drain();
    for (var c = cache.length - 1; c >= 0; c--)
      if (cache[c].key === job.key) {
        if (cache[c].url) job.img.src = cache[c].url;
        return drain();
      }
    loading++;
    callHost("icon", job.id, "", function (blob) {
      loading--;
      if (p.safe || !connected || document.hidden) return;
      var url = "";
      if (blob)
        try {
          url = URL.createObjectURL(blob);
        } catch (e) {}
      cache.push({ key: job.key, url: url });
      if (cache.length > 12) {
        var expired = cache.shift();
        if (expired.url) URL.revokeObjectURL(expired.url);
      }
      if (url && document.body.contains(job.img)) job.img.src = url;
      drain();
    });
    drain();
  }
  function loadArt(a, g, b) {
    if (p.safe) return;
    var tube =
        a.id === link ||
        (/^tizentube( standalone)?$/i.test(a.name) && !a.module),
      fallback = tube
        ? "artwork/tube.png"
        : a.id === hub
          ? "artwork/brew.png"
          : "",
      nativeApp = a.id.charAt(0) !== ":" && !preview,
      path = a.icon;
    if (!nativeApp && !fallback) return;
    var img = new Image();
    img.alt = "";
    img.style.display = "none";
    img.onload = function () {
      g.style.display = "none";
      img.style.display = "block";
    };
    img.onerror = function () {
      img.style.display = "none";
      g.style.display = "block";
      if (fallback) {
        img.src = fallback;
        fallback = "";
      }
    };
    b.appendChild(img);
    if (nativeApp && connected && !tube && /^[\w.-]{1,180}$/.test(a.id)) {
      var key = a.id + "@" + (a.version || "");
      for (var i = 0; i < cache.length; i++)
        if (cache[i].key === key) {
          if (cache[i].url) img.src = cache[i].url;
          return;
        }
      iconQueue.push({ key: key, id: a.id, img: img });
      clearTimeout(iconTimer);
      iconTimer = setTimeout(drain, 100);
    } else if (
      nativeApp &&
      typeof path === "string" &&
      /^(file:\/\/)?\/(opt\/usr\/apps|usr\/apps|opt\/share\/icons|usr\/share\/icons)\/[a-z0-9_.@/-]+\.(png|jpe?g|webp)$/i.test(
        path
      ) &&
      path.indexOf("..") < 0
    ) {
      img.src = path.charAt(0) === "/" ? "file://" + path : path;
    } else if (fallback) {
      img.src = fallback;
      fallback = "";
    }
  }
  function unwatch() {
    clearTimeout(eventTimer);
    if (watchId !== null)
      try {
        tizen.application.removeAppInfoEventListener(watchId);
      } catch (e) {}
    watchId = null;
  }
  function watch() {
    if (p.safe || preview || watchId !== null) return;
    function changed() {
      clearTimeout(eventTimer);
      if (!document.hidden && !p.safe)
        eventTimer = setTimeout(function () {
          if (!p.safe && !document.hidden) discover();
        }, 400);
    }
    try {
      watchId = tizen.application.addAppInfoEventListener({
        oninstalled: changed,
        onupdated: changed,
        onuninstalled: changed
      });
    } catch (e) {}
  }
  function catalog() {
    var tube,
      other = [],
      idx = Object.create(null);
    apps.forEach(function (a) {
      if (/^tizentube( standalone)?$/i.test(a.name) && !tube) tube = a;
      else if (!/^youtube$/i.test(a.name) || p.youtube) other.push(a);
    });
    other.unshift(tube || { id: link, name: "TizenTube" });
    if (!p.safe) other = other.concat(modules);
    other.push({ id: hub, name: "TizenBrew" });
    other.forEach(function (a) {
      idx[a.id] = a;
    });
    var result = [];
    (view === "home" ? p.favorites : p.order).forEach(function (id) {
      if (idx[id]) {
        result.push(idx[id]);
        delete idx[id];
      }
    });
    if (view === "home" && !result.length && !p.initialized)
      result.push(other[0], other[other.length - 1]);
    if (view !== "home")
      other.forEach(function (a) {
        if (idx[a.id]) result.push(a);
      });
    return result.filter(function (a) {
      var hidden = p.hidden.indexOf(a.id) >= 0;
      if (view === "manage") return true;
      if (view === "all" && group === 4) return hidden;
      return (
        !hidden &&
        (view !== "all" || !group || p.groups["$" + a.id] === group) &&
        (view !== "search" ||
          (a.name + (/^TizenTube/i.test(a.name) ? " youtube" : ""))
            .toLowerCase()
            .indexOf(query.toLowerCase()) >= 0)
      );
    });
  }
  // Background updates must not steal search input, change the selected app
  // when rows shift or close an unrelated settings panel.
  function redrawInventory() {
    if (view === "city" || (view === "search" && $("input:focus"))) return;
    if (view === "edit" || view === "handoff") {
      var match = catalog().filter(function (x) {
        return x.id === selected.id;
      })[0];
      if (match) {
        selected = match;
        return;
      }
      if (selected.id === link || selected.id === hub) return;
      return go("all");
    }
    if (view === "diag") {
      draw();
      return;
    }
    if (["all", "manage", "home", "search"].indexOf(view) < 0) return;
    var focused = document.activeElement;
    var navIndex = Array.prototype.indexOf.call($("nav").children, focused);
    if (focused.app) {
      var id = focused.app.id;
      list = catalog();
      for (var n = 0; n < list.length; n++)
        if (list[n].id === id) {
          page = Math.floor(n / size);
          draw(n % size, false, true);
          return;
        }
    }
    draw();
    if (navIndex >= 0 && $("nav").children[navIndex])
      $("nav").children[navIndex].focus();
  }
  function discover() {
    watch();
    syncModules();
    var token = ++scan,
      timeout = setTimeout(fail, 8000);
    function fail() {
      if (token !== scan) return;
      scan++;
      clearTimeout(timeout);
      problem = tr(
        "Library unavailable · Retry in Settings",
        "Biblioteca no disponible · Reintenta en Ajustes"
      );
      tell(problem);
      redrawInventory();
    }
    function done(rows) {
      if (token !== scan) return;
      var seen = Object.create(null),
        fresh = [],
        self = "";
      try {
        self = tizen.application.getCurrentApplication().appInfo.id;
      } catch (e) {}
      if (!Array.isArray(rows)) return fail();
      rows.forEach(function (a) {
        if (
          !a ||
          !a.show ||
          typeof a.id !== "string" ||
          !a.id ||
          a.id === self ||
          a.id.charAt(0) === ":" ||
          seen[a.id] ||
          typeof a.name !== "string" ||
          !a.name.trim() ||
          /^tizenbrew$/i.test(a.name)
        )
          return;
        seen[a.id] = true;
        fresh.push({
          id: a.id,
          name: a.name.trim(),
          icon: a.iconPath,
          version: a.version
        });
      });
      clearTimeout(timeout);
      scan++;
      apps = fresh;
      problem = "";
      var tube = apps.filter(function (a) {
        return /^tizentube( standalone)?$/i.test(a.name);
      })[0];
      // Keep one logical shortcut across standalone installation and removal.
      var oldTube = p.tubeId || link,
        newTube = tube ? tube.id : link;
      if (oldTube !== newTube) {
        ["favorites", "order", "hidden"].forEach(function (k) {
          if (p[k].indexOf(oldTube) < 0) return;
          p[k] = p[k]
            .filter(function (id) {
              return id !== newTube;
            })
            .map(function (id) {
              return id === oldTube ? newTube : id;
            });
        });
        if (p.groups["$" + oldTube]) {
          p.groups["$" + newTube] = p.groups["$" + oldTube];
          delete p.groups["$" + oldTube];
        }
        p.tubeId = newTube;
        save();
      }
      if (!p.initialized && apps.length) {
        p.favorites = [tube ? tube.id : link].concat(
          apps
            .filter(function (a) {
              return a !== tube && !/^youtube$/i.test(a.name);
            })
            .slice(0, 4)
            .map(function (a) {
              return a.id;
            })
        );
        p.initialized = true;
        save();
      }
      redrawInventory();
    }
    if (preview)
      return done(
        ["YouTube", "Netflix", "Media", "Live TV", "Music", "Gallery"].map(
          function (name, i) {
            return { name: name, id: "demo" + i, show: true };
          }
        )
      );
    try {
      tizen.application.getAppsInfo(done, fail);
    } catch (e) {
      fail();
    }
  }
  function launch(a) {
    if (busy || launching) return;
    if (
      a.id === link &&
      connected &&
      !p.safe &&
      tubeModule &&
      tubeModule.direct === true
    )
      return directTube(a);
    if (a.id === link || a.id === hub || a.module) {
      selected = a;
      go("handoff");
      return;
    }
    if (preview) return tell(tr("Preview", "Vista previa") + " · " + a.name);
    if (busy) return;
    function failed() {
      if (busy !== id) return;
      clearTimeout(id);
      busy = 0;
      tell(tr("Could not open ", "No se pudo abrir ") + a.name);
    }
    var id = (busy = setTimeout(failed, 8000)),
      retried = false;
    function opened() {
      if (busy !== id) return;
      clearTimeout(id);
      busy = setTimeout(function () {
        busy = 0;
      }, 900);
    }
    function retry(err) {
      if (busy !== id || retried) return;
      if (err && /Security|Permission|NotFound/.test(err.name)) return failed();
      retried = true;
      try {
        var control = new tizen.ApplicationControl(
          "http://tizen.org/appcontrol/operation/default"
        );
        tizen.application.launchAppControl(control, a.id, opened, failed);
      } catch (e) {
        failed();
      }
    }
    try {
      tizen.application.launch(a.id, opened, retry);
    } catch (e) {
      retry(e);
    }
  }
  function backToHost() {
    if (
      location.hostname === "127.0.0.1" &&
      location.port === "8081" &&
      location.pathname.indexOf("/module/") === 0 &&
      history.length > 1
    )
      history.back();
    else
      tell(
        tr(
          "Open TizenBrew from the TV menu",
          "Abre TizenBrew desde el menú del TV"
        )
      );
  }
  function button(parent, label, fn, cls) {
    var b = document.createElement("button");
    b.textContent = label;
    b.className = cls || "";
    b.onclick = fn;
    parent.appendChild(b);
    return b;
  }
  function tile(a) {
    var b = button(
        $("#items"),
        "",
        function () {
          view === "manage" ? edit(a) : launch(a);
        },
        "tile"
      ),
      g = document.createElement("div");
    b.app = a;
    if (a.id === link) b.setAttribute("data-kind", "tube");
    var marks = {
      ":tube": "M9 6 L26 16 L9 26 Z",
      ":brew": "M4 4H13V13H4Z M19 4H28V13H19Z M4 19H13V28H4Z M19 19H28V28H19Z",
      demo2: "M4 7H28V25H4Z M13 12L20 16L13 20Z",
      demo3: "M3 7H29V24H3Z M10 29H22",
      demo4:
        "M11 23V8L26 4V20M11 23a4 4 0 1 1 -4 -4h4 M26 20a4 4 0 1 1 -4 -4h4",
      demo5: "M4 4H28V28H4Z M4 23L12 14L18 20L23 15L28 21"
    };
    if (a.id === link || a.id === hub || (preview && marks[a.id])) {
      var ns = "http://www.w3.org/2000/svg",
        svg = document.createElementNS(ns, "svg"),
        shape = document.createElementNS(ns, "path");
      svg.setAttribute("viewBox", "0 0 32 32");
      shape.setAttribute("d", marks[a.id]);
      svg.appendChild(shape);
      g.appendChild(svg);
    } else g.textContent = a.name.substr(0, 1).toUpperCase();
    b.appendChild(g);
    loadArt(a, g, b);
    b.appendChild(
      document.createTextNode(
        a.name + (p.favorites.indexOf(a.id) >= 0 ? " ★" : "")
      )
    );
    b.title = a.name + (a.module ? " · TizenBrew " + a.version : "");
    if (a.module) b.setAttribute("aria-label", b.title);
  }
  var origin = "all",
    previous = 0,
    position = 0,
    results = [];
  function edit(a) {
    selected = a;
    origin = view;
    previous = page;
    position = focusIndex();
    go("edit");
  }
  function restore() {
    view = origin;
    page = previous;
    draw(position);
  }
  function change(a, action) {
    var id = a.id,
      i = list
        .map(function (item) {
          return item.id;
        })
        .indexOf(id);
    if (action === "favorite") toggle(p.favorites, id);
    if (action === "hide") toggle(p.hidden, id);
    if (action === "group")
      p.groups["$" + id] = ((p.groups["$" + id] || 0) + 1) % 4;
    if (typeof action === "number") {
      var j = i + action;
      if (i < 0 || !list[j]) return;
      var ids = view === "home" ? p.favorites : p.order;
      if (view !== "home") {
        var old = view;
        view = "manage";
        ids = p.order = catalog().map(function (x) {
          return x.id;
        });
        view = old;
      }
      var x = ids.indexOf(id),
        y = ids.indexOf(list[j].id);
      ids[x] = list[j].id;
      ids[y] = id;
      page = Math.floor(j / size);
      i = j;
    }
    save();
    draw(i % size);
  }
  function preferences() {
    var rows = [];
    function setting(k, en, es, value) {
      rows.push([
        tr(en, es) +
          "    ·    " +
          (value !== undefined
            ? value
            : p[k]
              ? tr("On", "Sí")
              : tr("Off", "No")),
        function () {
          var a = options[k];
          p[k] = a ? a[(a.indexOf(p[k]) + 1) % a.length] : !p[k];
          if (k === "wall") wall = p.wall;
          if (k === "safe") {
            scan++;
            if (p.safe) {
              apps = [];
              connected = false;
              modules = [];
              tubeModule = null;
              unwatch();
              clearIcons();
              if (syncing) syncing.abort();
            } else setTimeout(discover, 0);
          }
          if (k === "safe" || k === "weather") {
            cancel();
            wx = null;
            nextWeather = 0;
            forecast();
          }
          save();
          draw();
        }
      ]);
    }
    setting(
      "lang",
      "Language",
      "Idioma",
      p.lang === "en" ? "English" : "Español"
    );
    setting("clock", "Clock", "Reloj", p.clock + " h");
    setting(
      "theme",
      "Theme",
      "Tema",
      tr(["Ocean", "Midnight", "Sand"], ["Océano", "Medianoche", "Arena"])[
        options.theme.indexOf(p.theme)
      ]
    );
    setting(
      "wall",
      "Wallpaper",
      "Fondo",
      tr(
        ["Original", "Alps", "Pier", "Canyon"],
        ["Original", "Alpes", "Muelle", "Cañón"]
      )[p.wall]
    );
    setting("rotate", "Rotate photos", "Rotar fotos");
    setting("idle", "Ambient", "Ambiente", p.idle ? p.idle + " min" : "—");
    setting("unit", "Temperature", "Temperatura", "°" + p.unit);
    setting("weather", "Open-Meteo", "Open-Meteo");
    rows.push([
      tr("Location", "Ubicación") + " · " + p.city[0],
      function () {
        if (!p.weather || p.safe)
          return tell(
            tr(
              "Enable weather and leave safe mode",
              "Activa el tiempo y sal del modo seguro"
            )
          );
        results = [];
        go("city");
      }
    ]);
    rows.push([
      tr("Five days · Open-Meteo", "Cinco días · Open-Meteo"),
      function () {
        go("forecast");
      }
    ]);
    setting("quiet", "Reduced motion", "Movimiento reducido");
    setting("fast", "Performance", "Rendimiento");
    setting("contrast", "High contrast", "Alto contraste");
    setting("safe", "Safe mode", "Modo seguro");
    setting("youtube", "Show regular YouTube", "Mostrar YouTube normal");
    rows.push(
      [
        tr("Refresh library", "Actualizar biblioteca"),
        function () {
          clearIcons();
          go("all");
          discover();
        }
      ],
      [
        tr("Diagnostics", "Diagnóstico"),
        function () {
          go("diag");
        }
      ],
      [
        tr("Reset MENDEZ", "Restablecer MENDEZ"),
        function () {
          go("reset");
        }
      ]
    );
    return rows;
  }
  function menu() {
    var back = [tr("Back", "Volver"), escapeView];
    if (view === "settings") return preferences();
    if (view === "handoff")
      return [
        [
          tr("Return and select ", "Volver y elegir ") +
            (selected.id === hub ? tr("a module", "un módulo") : selected.name),
          backToHost
        ],
        back
      ];
    if (view === "reset")
      return [
        back,
        [
          tr("Erase MENDEZ preferences", "Borrar preferencias MENDEZ"),
          function () {
            cancel();
            wx = null;
            problem = "";
            p = defaults();
            wall = p.wall;
            group = 0;
            try {
              clearIcons();
              modules = [];
              tubeModule = null;
              connected = false;
              apps = [];
              scan++;
              localStorage.removeItem(key);
            } catch (e) {
              tell(tr("Storage unavailable", "Sin almacenamiento"));
            }
            go("home");
            discover();
          }
        ]
      ];
    if (view === "edit") {
      return [
        [
          tr("Open", "Abrir"),
          function () {
            launch(selected);
          }
        ],
        [
          tr("Favorite", "Favorito") +
            (p.favorites.indexOf(selected.id) >= 0 ? " ★" : ""),
          function () {
            restore();
            change(selected, "favorite");
          }
        ],
        [
          tr("Group", "Grupo") +
            " · " +
            groups()[p.groups["$" + selected.id] || 0],
          function () {
            var k = "$" + selected.id;
            p.groups[k] = ((p.groups[k] || 0) + 1) % 4;
            save();
            draw();
          }
        ],
        [
          p.hidden.indexOf(selected.id) < 0
            ? tr("Hide", "Ocultar")
            : tr("Show", "Mostrar"),
          function () {
            restore();
            change(selected, "hide");
          }
        ],
        [
          tr("Move left", "Mover izquierda"),
          function () {
            restore();
            change(selected, -1);
          }
        ],
        [
          tr("Move right", "Mover derecha"),
          function () {
            restore();
            change(selected, 1);
          }
        ],
        back
      ];
    }
    if (view === "diag")
      return [
        ["MENDEZ 1.0.0-rc.2", escapeView],
        [
          "TizenBrew · " +
            (connected
              ? modules.length + (tubeModule ? 1 : 0)
              : session
                ? tr("Offline", "Sin conexión")
                : tr("Manual", "Manual")),
          escapeView
        ],
        [
          "TizenTube · " +
            (connected && tubeModule && tubeModule.direct
              ? tr("Bridge", "Puente")
              : "Manual"),
          escapeView
        ],
        [
          tr("Native apps", "Apps nativas") +
            " · " +
            (preview ? "—" : apps.length),
          escapeView
        ],
        [problem || "Tizen API · " + (window.tizen ? "✓" : "—"), escapeView],
        [
          tr("Safe mode", "Modo seguro") + " · " + (p.safe ? "✓" : "—"),
          escapeView
        ],
        back
      ];
    if (view === "city")
      return results
        .map(function (c) {
          return [
            c[0],
            function () {
              p.city = c;
              save();
              wx = null;
              nextWeather = 0;
              go("forecast");
              forecast();
            }
          ];
        })
        .concat([back]);
    if (view === "forecast")
      return (
        wx
          ? wx.daily.time.slice(0, 5).map(function (d, i) {
              return [
                d +
                  "     " +
                  temp(wx.daily.temperature_2m_min[i]) +
                  "  –  " +
                  temp(wx.daily.temperature_2m_max[i]),
                escapeView
              ];
            })
          : [
              [
                tr("Forecast unavailable", "Previsión no disponible"),
                escapeView
              ]
            ]
      ).concat([back]);
    return [];
  }
  function focusIndex() {
    return Array.prototype.indexOf.call(
      $("#items").children,
      document.activeElement
    );
  }
  function focus(i) {
    var box = $("#items");
    (
      box.children[Math.min(i, box.children.length - 1)] || $("nav .current")
    ).focus();
  }
  function go(v) {
    view = v;
    page = 0;
    query = "";
    if (v === "all") group = 0;
    draw(0, true);
  }
  function escapeView() {
    if (view === "edit") return restore();
    if (["reset", "diag", "city", "forecast"].indexOf(view) >= 0)
      return go("settings");
    if (view === "home") return backToHost();
    go("home");
  }
  function draw(index, animate, paging) {
    clearTimeout(iconTimer);
    iconQueue = [];
    var box = $("#items"),
      bar = $("nav"),
      deep = ["home", "all", "search", "manage"].indexOf(view) < 0,
      tab = nav.indexOf(view);
    if (index === undefined) index = Math.max(0, focusIndex());
    if (tab < 0) tab = deep ? 3 : 1;
    document.documentElement.lang = p.lang;
    document.body.className =
      p.theme +
      (p.quiet || p.fast || p.safe ? " quiet" : "") +
      (p.contrast ? " contrast" : "") +
      (deep ? " deep" : "") +
      (ambient ? " ambient" : "");
    tick();
    photo();
    weatherLabel();
    box.textContent = "";
    bar.textContent = "";
    labels().forEach(function (label, i) {
      button(
        bar,
        label,
        function () {
          go(nav[i]);
        },
        i === tab ? "current" : ""
      );
    });

    if (view === "all" || view === "manage") {
      button(bar, groups()[group] + " ▾", function () {
        group = (group + 1) % 5;
        view = "all";
        page = 0;
        draw();
        bar.children[4].focus();
      });
      button(bar, tr("Edit", "Editar"), function () {
        group = 0;
        go("manage");
      });
    }
    if (view === "search" || view === "city") {
      var input = document.createElement("input");
      input.maxLength = 60;
      input.placeholder =
        view === "city"
          ? tr("City + Enter", "Ciudad + Aceptar")
          : tr("Name + Enter", "Nombre + Aceptar");
      input.value = query;
      bar.appendChild(input);
    }
    cols = deep ? 2 : 5;
    size = deep ? 8 : view === "home" ? 5 : 10;
    if (!deep && view !== "home") document.body.className += " library";
    if (!paging) list = deep ? menu() : catalog();
    var pages = Math.max(1, Math.ceil(list.length / size));
    page = Math.max(0, Math.min(page, pages - 1));
    var title =
      {
        home: tr("Favorites", "Favoritos"),
        all: groups()[group],
        manage: tr("Select an app to edit", "Elige una aplicación"),
        edit:
          selected &&
          selected.name +
            (selected.module ? " · TizenBrew " + selected.version : ""),
        forecast: p.city[0] + " · Open-Meteo",
        handoff: tr(
          "Manual selection in TizenBrew",
          "Selección manual en TizenBrew"
        ),
        reset: tr("Reset only MENDEZ?", "¿Restablecer solo MENDEZ?"),
        city: tr(
          "Search · Open-Meteo / GeoNames",
          "Buscar · Open-Meteo / GeoNames"
        ),
        diag: tr("Diagnostics", "Diagnóstico")
      }[view] || labels()[tab];
    $("#caption").textContent =
      title +
      "    ·    " +
      (page + 1) +
      " / " +
      pages +
      (p.safe ? "   ·   " + tr("Safe mode", "Modo seguro") : "");
    list.slice(page * size, (page + 1) * size).forEach(function (a) {
      if (deep) button(box, a[0], a[1], "row");
      else tile(a);
    });
    if (!list.length)
      button(
        box,
        tr("No matches · Open library", "Sin resultados · Biblioteca"),
        function () {
          go("all");
        },
        "row"
      );
    $("footer").textContent =
      (preview ? tr("Preview", "Vista previa") + "   /   " : "") +
      (deep
        ? tr(
            "↑ ↓ Browse     ·     Back to return",
            "↑ ↓ Explorar     ·     Volver"
          )
        : tr(
            "Red  Edit      ·      Green  Favorite      ·      Yellow / Blue  Move      ·      Back",
            "Rojo  Editar      ·      Verde  Favorito      ·      Amarillo / Azul  Mover      ·      Volver"
          ));
    if (animate && !p.fast && !p.quiet && !p.safe) {
      box.className = "";
      void box.offsetWidth;
      box.className = "enter";
    }
    if (input && animate) input.focus();
    else focus(index);
  }
  function temp(n) {
    return Math.round(p.unit === "F" ? n * 1.8 + 32 : n) + "°" + p.unit;
  }
  function weatherLabel() {
    $("#weather").textContent =
      p.weather && !p.safe
        ? p.city[0] +
          "  ·  " +
          (wx ? temp(wx.current.temperature_2m) : "—") +
          "   /   Open-Meteo"
        : "";
  }
  function cancel() {
    if (request) {
      var x = request;
      request = null;
      x.abort();
    }
  }
  function get(url, fn) {
    cancel();
    var x = (request = new XMLHttpRequest());
    function fail() {
      if (request !== x) return;
      if (url.indexOf("https://api.open-meteo.com/") === 0) {
        wx = null;
        weatherLabel();
        if (view === "forecast") draw();
      }
      request = null;
      tell(tr("Weather unavailable", "Tiempo no disponible"));
    }
    try {
      x.open("GET", url, true);
      x.timeout = 9000;
      x.onerror = x.ontimeout = fail;
      x.onload = function () {
        if (x !== request) return;
        if (x.status !== 200) return fail();
        try {
          fn(JSON.parse(x.responseText));
          request = null;
        } catch (e) {
          fail();
        }
      };
      x.send();
    } catch (e) {
      fail();
    }
  }
  function lookup() {
    if (!query || p.safe || !p.weather) return;
    get(
      "https://geocoding-api.open-meteo.com/v1/search?count=5&language=" +
        p.lang +
        "&name=" +
        encodeURIComponent(query),
      function (data) {
        if (view !== "city") return;
        results = (data.results || [])
          .slice(0, 5)
          .map(function (c) {
            return [
              [c.name, c.admin1, c.country_code].filter(Boolean).join(", "),
              c.latitude,
              c.longitude
            ];
          })
          .filter(validCity);
        draw(0);
        if (!results.length) tell(tr("City not found", "Ciudad no encontrada"));
      }
    );
  }
  function forecast() {
    if (request || p.safe || !p.weather || Date.now() < nextWeather) return;
    nextWeather = Date.now() + 1800000;
    get(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        p.city[1] +
        "&longitude=" +
        p.city[2] +
        "&current=temperature_2m&daily=temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto",
      function (data) {
        var d = data.daily;
        if (
          typeof data.current.temperature_2m !== "number" ||
          !Array.isArray(d.time) ||
          d.time.length !== 5 ||
          !d.time.every(function (v, i) {
            return (
              typeof v === "string" &&
              typeof d.temperature_2m_max[i] === "number" &&
              typeof d.temperature_2m_min[i] === "number"
            );
          })
        )
          throw Error();
        wx = data;
        weatherLabel();
        if (view === "forecast") draw();
      }
    );
  }
  function wake() {
    last = Date.now();
    if (ambient) {
      ambient = false;
      document.body.classList.remove("ambient");
      if (document.activeElement === document.body) focus(0);
      return true;
    }
  }
  document.addEventListener(
    "click",
    function (e) {
      if (wake()) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );
  document.addEventListener("keydown", function (e) {
    var k = e.keyCode,
      a = document.activeElement,
      i = focusIndex(),
      bar = $("nav"),
      j = Array.prototype.indexOf.call(bar.children, a);
    if (wake()) {
      e.preventDefault();
      return;
    }
    if (k === 13 && e.repeat && a.app) {
      e.preventDefault();
      return;
    }
    if (launching) {
      e.preventDefault();
      return;
    }
    if (k === 27 || k === 10009) {
      e.preventDefault();
      if (!e.repeat) escapeView();
      return;
    }
    if (a.tagName === "INPUT") {
      if (k === 13 || k === 65376) {
        e.preventDefault();
        query = a.value.trim();
        page = 0;
        if (view === "city") lookup();
        else draw(0);
        return;
      }
      if (k !== 40 && k !== 38 && !(k === 37 && !a.selectionStart)) return;
    }
    if (k === 13) {
      e.preventDefault();
      if (!e.repeat && a.tagName === "BUTTON") a.click();
      return;
    }
    if (a.app && [403, 82, 404, 71, 405, 89, 406, 66].indexOf(k) >= 0) {
      e.preventDefault();
      if (e.repeat) return;
      if (k === 403 || k === 82) edit(a.app);
      else
        change(
          a.app,
          k === 404 || k === 71 ? "favorite" : k === 405 || k === 89 ? -1 : 1
        );
      return;
    }
    if (k < 37 || k > 40) return;
    e.preventDefault();
    if (i < 0) {
      if (k === 40) focus(0);
      else if (k === 37 || k === 39)
        (bar.children[j + (k === 37 ? -1 : 1)] || a).focus();
      return;
    }
    var dest = page * size + i + [-1, -cols, 1, cols][k - 37];
    if (dest < 0) return $("nav .current").focus();
    if (dest >= list.length) {
      if (k !== 40 || page * size + i === list.length - 1) return;
      dest = list.length - 1;
    }
    if (Math.floor(dest / size) !== page) {
      page = Math.floor(dest / size);
      draw(dest % size, false, true);
    } else focus(dest % size);
  });
  document.addEventListener("visibilitychange", function () {
    clearTimeout(busy);
    busy = 0;
    if (document.hidden) {
      if (request) nextWeather = 0;
      cancel();
      return;
    }
    wake();
    tick();
    if (!p.safe) discover();
    forecast();
  });
  function pulse() {
    if (document.hidden) return;
    var now = Date.now();
    tick();
    if (p.idle && !ambient && now - last >= p.idle * 60000 && !$("input")) {
      ambient = true;
      document.body.classList.add("ambient");
    }
    if (!p.safe && !p.fast && p.rotate && now - rotation >= 300000) {
      wall = (wall % 3) + 1;
      rotation = now;
      photo();
    }
    if (!ambient && now >= nextSync && !p.fast) syncModules();
    if (view !== "city") forecast();
  }
  window.addEventListener("pagehide", function () {
    unwatch();
    clearIcons();
  });
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && !p.safe) discover();
  });
  // A failed synchronous startup leaves a marker for the next launch.
  load();
  try {
    if (sessionStorage.getItem("mendez.boot") === "pending") {
      p.safe = true;
      problem = "Recovery / Recuperación";
    }
    sessionStorage.setItem("mendez.boot", "pending");
  } catch (e) {}
  if (location.hash === "#safe") p.safe = true;
  if (problem) tell(problem);
  ["ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue"].forEach(
    function (k) {
      try {
        tizen.tvinputdevice.registerKey(k);
      } catch (e) {}
    }
  );
  draw();
  if (!p.safe) discover();
  forecast();
  setInterval(pulse, 10000);
  try {
    sessionStorage.removeItem("mendez.boot");
  } catch (e) {}
})();
