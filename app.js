(function () {
  "use strict";

  var STORAGE_KEY = "pozdravleniya.records.v1";

  // Пароль для входа в редактор в локальном режиме (без сервера).
  // В облачном режиме пароль проверяется на стороне Google Apps Script.
  var EDITOR_PASSWORD = "admin2027";

  // Адрес веб-приложения Google Apps Script (см. google-apps-script/README.md).
  // Вставьте сюда ссылку вида https://script.google.com/macros/s/.../exec
  // Пока строка пустая — сайт работает локально (localStorage) или с server/server.py.
  var GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzQALoMx2S3eGGqxnMqhwrMWLlGehizUv4ngNeTIBHBEAXH6RBpAp86KWAb603N2PFZ/exec";

  var PLACEHOLDER =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#5B3DF5"/><stop offset="1" stop-color="#FF8A5B"/></linearGradient></defs>' +
        '<rect width="400" height="500" fill="url(#g)"/>' +
        '<path transform="translate(200 250) scale(4.4)" fill="#fff" fill-opacity=".85" d="M0 -11 C1.2 -2.4 2.4 -1.2 11 0 C2.4 1.2 1.2 2.4 0 11 C-1.2 2.4 -2.4 1.2 -11 0 C-2.4 -1.2 -1.2 -2.4 0 -11 Z"/>' +
        "</svg>"
    );

  var DEFAULT_RECORDS = [
    {
      code: "2027",
      name: "Анна",
      title: "С Новым годом, Анна!",
      paragraphs: [
        "Пусть новый год войдёт в ваш дом тихо и радостно: с запахом мандаринов, тёплыми встречами и долгими вечерами, за которыми не хочется смотреть на часы.",
        "Пусть рядом всегда будут близкие, а всё задуманное получается — легко и вовремя. Здоровья, уюта и поводов для улыбки каждый день."
      ],
      signature: "С теплом и самыми добрыми пожеланиями"
    },
    {
      code: "1234",
      name: "Дмитрий",
      title: "С Новым годом, Дмитрий!",
      paragraphs: [
        "Пусть новый год принесёт уверенные решения, интересные проекты и время для того, что по-настоящему важно.",
        "Пусть близкие будут рядом, планы сбываются, а в доме всегда найдётся место празднику. Счастья, здоровья и сил на всё задуманное!"
      ],
      signature: "С наилучшими пожеланиями"
    }
  ];

  /* ------------------------------ Элементы ------------------------------ */

  var screenCode = document.getElementById("screen-code");
  var screenCard = document.getElementById("screen-card");
  var form = document.getElementById("code-form");
  var input = document.getElementById("code-input");
  var field = document.getElementById("code-field");
  var errorEl = document.getElementById("code-error");
  var resetBtn = document.getElementById("reset-btn");
  var confettiBox = document.getElementById("confetti");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var cardGallery = document.getElementById("card-gallery");
  var cardTrack = document.getElementById("card-track");
  var galleryDots = document.getElementById("gallery-dots");
  var galleryPrevBtn = document.getElementById("gallery-prev");
  var galleryNextBtn = document.getElementById("gallery-next");
  var cardCaption = document.getElementById("card-caption");
  var cardTitle = document.getElementById("card-title");
  var cardText = document.getElementById("card-text");
  var cardSign = document.getElementById("card-sign");

  var openEditorBtn = document.getElementById("open-editor");
  var editor = document.getElementById("editor");
  var closeEditorBtn = document.getElementById("close-editor");
  var gate = document.getElementById("gate");
  var gateForm = document.getElementById("gate-form");
  var gatePassword = document.getElementById("gate-password");
  var gateError = document.getElementById("gate-error");
  var closeGateBtn = document.getElementById("close-gate");
  var lockEditorBtn = document.getElementById("lock-editor");
  var recordList = document.getElementById("record-list");
  var newRecordBtn = document.getElementById("new-record");
  var recordForm = document.getElementById("record-form");
  var exportBtn = document.getElementById("export-json");
  var importInput = document.getElementById("import-json");
  var pfPhotoTiles = document.getElementById("pf-photo-tiles");
  var pfPhotoCountEl = document.getElementById("pf-photo-count");
  var pfFile = document.getElementById("pf-file");
  var pfPhotoRemove = document.getElementById("pf-photo-remove");
  var pfPhotoEdit = document.getElementById("pf-photo-edit");
  var photoEditor = document.getElementById("photo-editor");
  var photoCanvas = document.getElementById("photo-canvas");
  var photoZoom = document.getElementById("photo-zoom");
  var photoRotateBtn = document.getElementById("photo-rotate");
  var photoResetBtn = document.getElementById("photo-reset");
  var photoApplyBtn = document.getElementById("photo-apply");
  var photoCancelBtn = document.getElementById("photo-cancel");
  var photoCloseBtn = document.getElementById("photo-close");
  var photoError = document.getElementById("photo-error");
  var pfCode = document.getElementById("pf-code");
  var pfName = document.getElementById("pf-name");
  var pfTitle = document.getElementById("pf-title");
  var pfText = document.getElementById("pf-text");
  var pfSign = document.getElementById("pf-sign");
  var editorError = document.getElementById("editor-error");
  var editorStatus = document.getElementById("editor-status");
  var editorWarning = document.getElementById("editor-warning");
  var storageNote = document.getElementById("storage-note");
  var deleteBtn = document.getElementById("delete-record");

  var baseTitle = document.title;

  /* стартовые фото берём из скрытых элементов — на главном экране их не видно */
  var defaultPhotoAnna = document.getElementById("default-photo-anna");
  var defaultPhotoDmitry = document.getElementById("default-photo-dmitry");
  var DEFAULT_ANNA = defaultPhotoAnna ? defaultPhotoAnna.src : "";
  var DEFAULT_DMITRY = defaultPhotoDmitry ? defaultPhotoDmitry.src : "";

  /* ------------------------------- Данные ------------------------------- */

  var storageAvailable = true;
  var records = [];
  var people = {};
  var editingIndex = -1;
  var formPhotos = [];
  var selectedPhoto = -1;
  var photoEditIndex = -1;
  var statusTimer = null;
  var editorUnlocked = false;
  var serverMode = false;
  var googleMode = !!GOOGLE_SCRIPT_URL;
  var editorPassword = "";
  var lookupSeq = 0;

  var PHOTO_OUT_W = 720;
  var PHOTO_OUT_H = 900;
  var PHOTO_QUALITY = 0.86;
  var photoState = null;
  var photoDrag = null;
  var formDirty = false;
  var discardArmed = false;
  var warnTimer = null;

  var GALLERY_DELAY = 4500;
  var galleryCount = 0;
  var galleryIndex = 0;
  var galleryPos = 0;
  var galleryTimer = null;
  var galleryPaused = false;
  var galleryDragging = false;
  var galleryDrag = null;
  var gallerySnapTimer = null;

  function normalizeCode(value) {
    return String(value == null ? "" : value).replace(/\s+/g, "").toUpperCase();
  }

  function normalizeRecord(raw) {
    var photos = [];
    if (Array.isArray(raw.photos)) {
      photos = raw.photos.map(function (p) { return typeof p === "string" ? p : ""; }).filter(Boolean);
    }
    if (!photos.length && typeof raw.photo === "string" && raw.photo) {
      photos = [raw.photo];
    }
    if (!photos.length) photos = [PLACEHOLDER];
    var rec = {
      code: normalizeCode(raw.code),
      name: String(raw.name == null ? "" : raw.name).trim(),
      title: String(raw.title == null ? "" : raw.title).trim(),
      photos: photos,
      photo: photos[0],
      paragraphs: Array.isArray(raw.paragraphs)
        ? raw.paragraphs.map(function (p) { return String(p).replace(/\s+/g, " ").trim(); }).filter(Boolean)
        : [],
      signature: String(raw.signature == null ? "" : raw.signature).trim()
    };
    if (!rec.title && rec.name) rec.title = "С Новым годом, " + rec.name + "!";
    if (!rec.signature) rec.signature = "С теплом и самыми добрыми пожеланиями";
    rec.photoAlt = "Фотография: " + rec.name;
    rec.caption = rec.code ? rec.name + " · " + rec.code : rec.name;
    return rec;
  }

  function seedRecords() {
    return DEFAULT_RECORDS.map(function (item, index) {
      var copy = JSON.parse(JSON.stringify(item));
      copy.photos = [index === 0 ? DEFAULT_ANNA : DEFAULT_DMITRY];
      return normalizeRecord(copy);
    });
  }

  function probeStorage() {
    try {
      var probeKey = "__pozdravleniya_probe__";
      window.localStorage.setItem(probeKey, "1");
      window.localStorage.removeItem(probeKey);
      return true;
    } catch (err) {
      return false;
    }
  }

  function loadRecords() {
    storageAvailable = probeStorage();
    var raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      storageAvailable = false;
    }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map(normalizeRecord).filter(function (r) { return r.code && r.name; });
        }
      } catch (err) {
        /* повреждённые данные — вернёмся к стандартным записям */
      }
    }
    return seedRecords();
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      storageAvailable = true;
    } catch (err) {
      storageAvailable = false;
    }
    updateStorageNote();
    return storageAvailable;
  }

  function updateStorageNote() {
    if (!storageNote) return;
    if (serverMode) {
      storageNote.classList.remove("is-warning");
      if (googleMode) {
        storageNote.textContent = "Данные сохраняются в Google Таблице, фотографии — на Google Диске. Коды, фото и поздравления доступны всем посетителям сайта.";
      } else {
        storageNote.textContent = "Данные сохраняются в базе данных SQLite на сервере и автоматически дублируются в файл server/data/pozdravleniya.json при каждом изменении. Коды, фото и поздравления доступны всем посетителям сайта.";
      }
      return;
    }
    if (storageAvailable) {
      storageNote.classList.remove("is-warning");
      storageNote.textContent = "Данные хранятся в этом браузере (не на сервере). В другом браузере или на другом устройстве их не будет — скачайте JSON и загрузите его там.";
    } else {
      storageNote.classList.add("is-warning");
      storageNote.textContent = "Сохранение в браузере сейчас недоступно (например, в предпросмотре или при переполненном хранилище). Записи работают до перезагрузки — откройте файл в обычном браузере или скачайте JSON.";
    }
  }

  function fetchJson(url, options) {
    return fetch(url, options).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch (err) {
          data = null;
        }
        return { status: res.status, ok: res.ok, data: data };
      });
    });
  }

  /* Запрос к веб-приложению Google Apps Script.
     Тело отправляем как text/plain, чтобы браузер не делал CORS-предзапрос. */
  function googleCall(action, payload) {
    var body = { action: action };
    if (payload) {
      Object.keys(payload).forEach(function (key) {
        body[key] = payload[key];
      });
    }
    return fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      redirect: "follow"
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch (err) {
          data = null;
        }
        return { status: res.status, ok: res.ok, data: data || {} };
      });
    }).catch(function () {
      return { status: 0, ok: false, data: {} };
    });
  }

  function networkErrorMessage() {
    return googleMode
      ? "Не удалось связаться с сервисом Google. Проверьте подключение к интернету и попробуйте ещё раз."
      : "Не удалось связаться с сервером. Проверьте, что он запущен, и попробуйте ещё раз.";
  }

  function detectServer() {
    if (googleMode) {
      return googleCall("health").then(function (res) {
        return !!(res.data && res.data.ok);
      });
    }
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      return Promise.resolve(false);
    }
    return fetchJson("/api/health", { cache: "no-store" }).then(function (res) {
      return !!(res.ok && res.data && res.data.ok);
    }).catch(function () {
      return false;
    });
  }

  /* Ищет запись по коду: на сервере (если он есть) или в локальном хранилище */
  function resolveCode(code) {
    if (!serverMode) {
      return Promise.resolve({ record: people[code] || null, networkError: false });
    }
    if (googleMode) {
      return googleCall("lookup", { code: code }).then(function (res) {
        if (res.data && res.data.record) {
          return { record: normalizeRecord(res.data.record), networkError: false };
        }
        if (res.data && res.data.error === "not_found") {
          return { record: null, networkError: false };
        }
        return { record: null, networkError: true };
      });
    }
    return fetchJson("/api/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code })
    }).then(function (res) {
      if (res.status === 200 && res.data && res.data.record) {
        return { record: normalizeRecord(res.data.record), networkError: false };
      }
      if (res.status === 404) {
        return { record: null, networkError: false };
      }
      return { record: null, networkError: true };
    }).catch(function () {
      return { record: null, networkError: true };
    });
  }

  function serverPayload() {
    return records.map(function (rec) {
      return {
        code: rec.code,
        name: rec.name,
        title: rec.title,
        signature: rec.signature,
        paragraphs: rec.paragraphs,
        photos: rec.photos
      };
    });
  }

  /* Сохраняет записи: в SQLite на сервере или в localStorage в файловом режиме */
  function saveRecords() {
    if (!serverMode) {
      return Promise.resolve(persist());
    }
    if (googleMode) {
      return googleCall("saveRecords", {
        password: editorPassword,
        records: serverPayload()
      }).then(function (res) {
        var ok = !!(res.data && res.data.ok);
        storageAvailable = ok;
        updateStorageNote();
        return ok;
      });
    }
    return fetchJson("/api/admin/records", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Editor-Password": editorPassword
      },
      body: JSON.stringify({ records: serverPayload() })
    }).then(function (res) {
      var ok = res.status === 200 && res.data && res.data.ok;
      storageAvailable = ok;
      updateStorageNote();
      return ok;
    }).catch(function () {
      storageAvailable = false;
      updateStorageNote();
      return false;
    });
  }

  function saveErrorMessage() {
    if (googleMode) {
      return "Не удалось сохранить в Google: сервис недоступен или пароль не подошёл. Проверьте подключение к интернету и попробуйте ещё раз.";
    }
    if (serverMode) {
      return "Не удалось сохранить в базе данных: сервер недоступен или пароль не подошёл. Проверьте, что сервер запущен, и попробуйте ещё раз.";
    }
    return "Запись работает только до перезагрузки: не удалось сохранить её в браузере (хранилище недоступно или переполнено). Откройте файл в обычном браузере или скачайте JSON, чтобы не потерять данные.";
  }

  function rebuildIndex() {
    people = {};
    records.forEach(function (rec) {
      people[rec.code] = rec;
    });
  }

  /* --------------------------- Экран с кодом ---------------------------- */

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    field.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
  }

  function clearError() {
    errorEl.hidden = true;
    errorEl.textContent = "";
    field.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
  }

  /* --------------------- Карусель карточек с фото --------------------- */

  function gallerySetPos(pos, animate) {
    if (gallerySnapTimer) {
      window.clearTimeout(gallerySnapTimer);
      gallerySnapTimer = null;
    }
    galleryPos = pos;
    if (animate) {
      cardTrack.classList.remove("no-anim");
    } else {
      cardTrack.classList.add("no-anim");
    }
    cardTrack.style.transform = "translateX(" + (-pos * 100) + "%)";
    if (!animate) {
      /* принудительно применяем кадр, затем возвращаем плавность */
      void cardTrack.offsetWidth;
      cardTrack.classList.remove("no-anim");
    } else if (galleryCount > 1 && (pos === 0 || pos === galleryCount + 1)) {
      /* страховка на случай, если transitionend не придёт (например, вкладка скрыта) */
      gallerySnapTimer = window.setTimeout(function () {
        gallerySnapTimer = null;
        if (galleryPos !== pos) return;
        if (pos === 0) {
          gallerySetPos(galleryCount, false);
        } else {
          gallerySetPos(1, false);
        }
      }, 660);
    }
  }

  function galleryUpdateUI() {
    var dots = galleryDots.children;
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle("is-active", i === galleryIndex);
      dots[i].setAttribute("aria-current", i === galleryIndex ? "true" : "false");
    }
    var slides = cardTrack.children;
    var prevIndex = (galleryIndex - 1 + galleryCount) % galleryCount;
    var nextIndex = (galleryIndex + 1) % galleryCount;
    for (var j = 0; j < slides.length; j++) {
      var idx = Number(slides[j].getAttribute("data-index"));
      slides[j].classList.toggle("is-active", idx === galleryIndex);
      slides[j].classList.toggle("is-prev", galleryCount > 1 && idx === prevIndex);
      slides[j].classList.toggle("is-next", galleryCount > 1 && idx === nextIndex);
    }
  }

  function galleryBuild(person) {
    stopGalleryAutoplay();
    var photos = person && Array.isArray(person.photos) && person.photos.length
      ? person.photos.slice()
      : [person && person.photo ? person.photo : PLACEHOLDER];
    galleryCount = photos.length;
    galleryIndex = 0;
    galleryPos = 0;
    galleryDrag = null;
    galleryDragging = false;
    cardTrack.textContent = "";
    galleryDots.textContent = "";
    cardGallery.classList.remove("is-dragging");
    cardGallery.style.removeProperty("--drag-rot");
    cardGallery.classList.toggle("is-single", galleryCount < 2);

    var name = person && person.name ? person.name : "";

    function makeSlide(src, index, isClone) {
      var slide = document.createElement("div");
      slide.className = "gallery-slide";
      slide.setAttribute("data-index", String(index));
      if (isClone) slide.setAttribute("aria-hidden", "true");

      var card = document.createElement("article");
      card.className = "gallery-card";

      var img = document.createElement("img");
      img.className = "gallery-photo";
      img.src = src;
      img.alt = isClone
        ? ""
        : (galleryCount > 1 ? name + " — фото " + (index + 1) + " из " + galleryCount : name);
      img.draggable = false;
      card.appendChild(img);

      if (galleryCount > 1) {
        var meta = document.createElement("div");
        meta.className = "gallery-card-meta";
        var who = document.createElement("b");
        who.textContent = name;
        var counter = document.createElement("span");
        counter.textContent = (index + 1) + " / " + galleryCount;
        meta.appendChild(who);
        meta.appendChild(counter);
        card.appendChild(meta);
      }

      slide.appendChild(card);
      return slide;
    }

    if (galleryCount > 1) {
      cardTrack.appendChild(makeSlide(photos[galleryCount - 1], galleryCount - 1, true));
      photos.forEach(function (src, index) {
        cardTrack.appendChild(makeSlide(src, index, false));
      });
      cardTrack.appendChild(makeSlide(photos[0], 0, true));
      photos.forEach(function (src, index) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "gallery-dot";
        dot.setAttribute("aria-label", "Фото " + (index + 1) + " из " + galleryCount);
        dot.addEventListener("click", function () {
          galleryGo(index);
        });
        galleryDots.appendChild(dot);
      });
      gallerySetPos(1, false);
    } else {
      cardTrack.appendChild(makeSlide(photos[0], 0, false));
      gallerySetPos(0, false);
    }

    galleryUpdateUI();
    if (!screenCard.hidden) restartGalleryAutoplay();
  }

  function galleryNext() {
    if (galleryCount < 2) return;
    if (galleryIndex === galleryCount - 1) {
      galleryIndex = 0;
      gallerySetPos(galleryCount + 1, true);
    } else {
      galleryIndex += 1;
      gallerySetPos(galleryIndex + 1, true);
    }
    galleryUpdateUI();
    restartGalleryAutoplay();
  }

  function galleryPrev() {
    if (galleryCount < 2) return;
    if (galleryIndex === 0) {
      galleryIndex = galleryCount - 1;
      gallerySetPos(0, true);
    } else {
      galleryIndex -= 1;
      gallerySetPos(galleryIndex + 1, true);
    }
    galleryUpdateUI();
    restartGalleryAutoplay();
  }

  function galleryGo(index) {
    if (galleryCount < 2) return;
    index = ((index % galleryCount) + galleryCount) % galleryCount;
    if (index === galleryIndex) return;
    galleryIndex = index;
    gallerySetPos(index + 1, true);
    galleryUpdateUI();
    restartGalleryAutoplay();
  }

  function stopGalleryAutoplay() {
    if (galleryTimer) {
      window.clearInterval(galleryTimer);
      galleryTimer = null;
    }
  }

  function startGalleryAutoplay() {
    stopGalleryAutoplay();
    if (galleryCount < 2 || reduceMotion) return;
    galleryTimer = window.setInterval(function () {
      if (galleryPaused || galleryDragging || document.hidden) return;
      galleryNext();
    }, GALLERY_DELAY);
  }

  function restartGalleryAutoplay() {
    stopGalleryAutoplay();
    if (!screenCard.hidden) startGalleryAutoplay();
  }

  cardTrack.addEventListener("transitionend", function (event) {
    if (event.target !== cardTrack || event.propertyName !== "transform") return;
    if (galleryCount < 2) return;
    if (galleryPos === galleryCount + 1) {
      gallerySetPos(1, false);
    } else if (galleryPos === 0) {
      gallerySetPos(galleryCount, false);
    }
  });

  galleryPrevBtn.addEventListener("click", function () {
    galleryPrev();
  });

  galleryNextBtn.addEventListener("click", function () {
    galleryNext();
  });

  cardGallery.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      galleryPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      galleryNext();
    }
  });

  cardGallery.addEventListener("pointerenter", function (event) {
    if (event.pointerType === "mouse") galleryPaused = true;
  });

  cardGallery.addEventListener("pointerleave", function (event) {
    if (event.pointerType === "mouse") {
      galleryPaused = false;
      if (!galleryDrag) galleryDragging = false;
    }
  });

  function resetGalleryDrag() {
    galleryDrag = null;
    galleryDragging = false;
    cardGallery.classList.remove("is-dragging");
    cardGallery.style.removeProperty("--drag-rot");
    cardTrack.classList.remove("no-anim");
  }

  cardGallery.addEventListener("pointerdown", function (event) {
    if (galleryCount < 2) return;
    if (event.target && event.target.closest && event.target.closest(".gallery-nav, .gallery-dot")) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (gallerySnapTimer) {
      window.clearTimeout(gallerySnapTimer);
      gallerySnapTimer = null;
    }
    galleryDrag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      horizontal: null
    };
    galleryDragging = true;
    if (cardGallery.setPointerCapture) {
      try {
        cardGallery.setPointerCapture(event.pointerId);
      } catch (err) {
        /* указатель мог быть уже отпущен */
      }
    }
  });

  cardGallery.addEventListener("pointermove", function (event) {
    if (!galleryDrag || event.pointerId !== galleryDrag.id) return;
    var dx = event.clientX - galleryDrag.x;
    var dy = event.clientY - galleryDrag.y;
    if (galleryDrag.horizontal === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      galleryDrag.horizontal = Math.abs(dx) > Math.abs(dy);
      if (!galleryDrag.horizontal) {
        /* вертикальный жест — отдаём прокрутке страницы */
        resetGalleryDrag();
        return;
      }
      cardTrack.classList.add("no-anim");
      cardGallery.classList.add("is-dragging");
    }
    /* карточка и трек едут за пальцем */
    cardTrack.style.transform = "translateX(calc(" + (-galleryPos * 100) + "% + " + dx + "px))";
    var rot = Math.max(-5, Math.min(5, dx / 28));
    cardGallery.style.setProperty("--drag-rot", rot.toFixed(2) + "deg");
  });

  cardGallery.addEventListener("pointerup", function (event) {
    if (!galleryDrag || event.pointerId !== galleryDrag.id) return;
    var dx = event.clientX - galleryDrag.x;
    var dy = event.clientY - galleryDrag.y;
    var wasHorizontal = galleryDrag.horizontal === true;
    resetGalleryDrag();
    if (wasHorizontal && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        galleryNext();
      } else {
        galleryPrev();
      }
    } else {
      gallerySetPos(galleryPos, true);
      restartGalleryAutoplay();
    }
  });

  cardGallery.addEventListener("pointercancel", function (event) {
    if (!galleryDrag || event.pointerId !== galleryDrag.id) return;
    resetGalleryDrag();
    gallerySetPos(galleryPos, true);
    restartGalleryAutoplay();
  });

  function renderCard(person) {
    galleryBuild(person);
    cardCaption.textContent = person.caption;
    cardTitle.textContent = person.title;
    cardText.textContent = "";
    person.paragraphs.forEach(function (part) {
      var p = document.createElement("p");
      p.textContent = part;
      cardText.appendChild(p);
    });
    cardSign.textContent = person.signature;
    document.title = person.title + " — Поздравления";
  }

  function showCard(person, code, updateHash) {
    clearError();
    screenCode.hidden = true;
    screenCard.hidden = false;
    renderCard(person);
    if (updateHash && ("#code=" + encodeURIComponent(code)) !== location.hash) {
      location.hash = "code=" + encodeURIComponent(code);
    }
    window.scrollTo(0, 0);
    window.requestAnimationFrame(function () {
      cardTitle.focus({ preventScroll: true });
    });
    launchConfetti();
  }

  function showCover(updateUrl) {
    stopGalleryAutoplay();
    galleryPaused = false;
    galleryDragging = false;
    galleryDrag = null;
    screenCard.hidden = true;
    screenCode.hidden = false;
    document.title = baseTitle;
    if (updateUrl) {
      history.pushState(null, "", location.pathname + location.search);
    }
    window.scrollTo(0, 0);
    input.focus();
  }

  function codeFromHash() {
    var match = /^#code=(.+)$/.exec(location.hash);
    if (!match) return "";
    try {
      return normalizeCode(decodeURIComponent(match[1]));
    } catch (err) {
      return "";
    }
  }

  function applyHash() {
    var code = codeFromHash();
    if (!code) {
      if (!screenCard.hidden) showCover(false);
      return;
    }
    var seq = ++lookupSeq;
    resolveCode(code).then(function (result) {
      if (seq !== lookupSeq) return;
      if (result.record) {
        showCard(result.record, code, false);
        return;
      }
      if (result.networkError) {
        if (!screenCode.hidden) {
          showError("Не удалось связаться с сервером. Проверьте, что он запущен, и попробуйте ещё раз.");
        } else {
          showCover(false);
        }
        return;
      }
      if (!screenCode.hidden) {
        return;
      }
      showCover(false);
    });
  }

  function launchConfetti() {
    if (reduceMotion) return;
    var colors = ["#7c5cff", "#a48fff", "#ff8a5b", "#d8f56a", "#f6f3ff", "#5b3df5"];
    confettiBox.textContent = "";
    for (var i = 0; i < 38; i++) {
      var piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = (Math.random() * 80).toFixed(1) + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.7).toFixed(2) + "s";
      piece.style.animationDuration = (2.4 + Math.random() * 1.8).toFixed(2) + "s";
      piece.style.setProperty("--drift", (Math.random() * 110 - 60).toFixed(0) + "px");
      piece.style.setProperty("--spin", (360 + Math.random() * 540).toFixed(0) + "deg");
      piece.style.width = (6 + Math.random() * 5).toFixed(0) + "px";
      piece.style.height = (11 + Math.random() * 8).toFixed(0) + "px";
      piece.style.opacity = (0.75 + Math.random() * 0.25).toFixed(2);
      piece.addEventListener("animationend", function () {
        if (this.parentNode) this.parentNode.removeChild(this);
      });
      confettiBox.appendChild(piece);
    }
  }

  /* ------------------------------ Редактор ------------------------------ */

  function clearEditorWarning() {
    if (editorWarning) {
      editorWarning.hidden = true;
      editorWarning.textContent = "";
    }
    discardArmed = false;
    if (warnTimer) {
      window.clearTimeout(warnTimer);
      warnTimer = null;
    }
  }

  function clearEditorMessages() {
    editorError.hidden = true;
    editorError.textContent = "";
    editorStatus.hidden = true;
    editorStatus.textContent = "";
    if (statusTimer) {
      window.clearTimeout(statusTimer);
      statusTimer = null;
    }
    clearEditorWarning();
  }

  function showEditorError(message) {
    clearEditorMessages();
    editorError.textContent = message;
    editorError.hidden = false;
  }

  function showEditorStatus(message) {
    clearEditorMessages();
    editorStatus.textContent = message;
    editorStatus.hidden = false;
    statusTimer = window.setTimeout(function () {
      editorStatus.hidden = true;
    }, 5000);
  }

  function showEditorWarning(message) {
    if (!editorWarning) return;
    editorWarning.textContent = message;
    editorWarning.hidden = false;
    discardArmed = true;
    if (warnTimer) window.clearTimeout(warnTimer);
    warnTimer = window.setTimeout(function () {
      warnTimer = null;
      editorWarning.hidden = true;
      discardArmed = false;
    }, 6000);
  }

  /* Несохранённые изменения: первое нажатие предупреждает, повторное — выполняет действие */
  function guardUnsaved(action, message) {
    if (!formDirty) {
      action();
      return;
    }
    if (discardArmed) {
      clearEditorWarning();
      action();
      return;
    }
    showEditorWarning(message);
  }

  function removePhotoAt(index) {
    if (index < 0 || index >= formPhotos.length) return;
    formPhotos.splice(index, 1);
    if (!formPhotos.length) {
      selectedPhoto = -1;
    } else {
      selectedPhoto = Math.min(index, formPhotos.length - 1);
    }
    renderPhotoTiles();
    formDirty = true;
    clearEditorMessages();
  }

  function renderPhotoTiles() {
    pfPhotoTiles.textContent = "";
    formPhotos.forEach(function (src, index) {
      var tile = document.createElement("div");
      tile.className = "photo-tile" + (index === selectedPhoto ? " is-active" : "");

      var pick = document.createElement("button");
      pick.type = "button";
      pick.className = "photo-tile-pick";
      pick.setAttribute("aria-label", "Выбрать фото " + (index + 1));
      pick.setAttribute("aria-pressed", index === selectedPhoto ? "true" : "false");
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      pick.appendChild(img);
      pick.addEventListener("click", function () {
        selectedPhoto = index;
        renderPhotoTiles();
      });

      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "photo-tile-remove";
      rm.setAttribute("aria-label", "Удалить фото " + (index + 1));
      rm.textContent = "×";
      rm.addEventListener("click", function (event) {
        event.stopPropagation();
        removePhotoAt(index);
      });

      tile.appendChild(pick);
      tile.appendChild(rm);
      pfPhotoTiles.appendChild(tile);
    });

    pfPhotoCountEl.textContent = formPhotos.length ? "· " + formPhotos.length : "";
    var hasSelection = selectedPhoto >= 0 && selectedPhoto < formPhotos.length;
    pfPhotoEdit.hidden = !hasSelection;
    pfPhotoRemove.hidden = !hasSelection;
  }

  function fillForm(rec) {
    pfCode.value = rec ? rec.code : "";
    pfName.value = rec ? rec.name : "";
    pfTitle.value = rec ? rec.title : "";
    pfText.value = rec ? rec.paragraphs.join("\n\n") : "";
    pfSign.value = rec ? rec.signature : "";
    formPhotos = rec && Array.isArray(rec.photos) ? rec.photos.slice() : [];
    selectedPhoto = formPhotos.length ? 0 : -1;
    photoEditIndex = -1;
    pfFile.value = "";
    pfTitle.placeholder = "С Новым годом, " + ((rec && rec.name) || "Анна") + "!";
    renderPhotoTiles();
    deleteBtn.hidden = !rec;
    formDirty = false;
    clearEditorMessages();
  }

  function renderList() {
    recordList.textContent = "";
    if (!records.length) {
      var empty = document.createElement("p");
      empty.className = "record-empty";
      empty.textContent = "Пока нет ни одной записи. Нажмите «+ Новая», чтобы добавить первую.";
      recordList.appendChild(empty);
      return;
    }
    records.forEach(function (rec, index) {
      var item = document.createElement("button");
      item.type = "button";
      item.className = "record-item" + (index === editingIndex ? " is-active" : "");
      item.setAttribute("role", "listitem");
      item.dataset.index = String(index);

      var thumb = document.createElement("img");
      thumb.src = rec.photo;
      thumb.alt = "";

      var info = document.createElement("span");
      info.className = "record-info";
      var name = document.createElement("b");
      name.textContent = rec.name;
      var meta = document.createElement("small");
      meta.textContent = "код " + rec.code + (rec.photos && rec.photos.length > 1 ? " · " + rec.photos.length + " фото" : "");
      info.appendChild(name);
      info.appendChild(meta);

      item.appendChild(thumb);
      item.appendChild(info);
      item.addEventListener("click", function () {
        selectRecord(index);
      });
      recordList.appendChild(item);
    });
  }

  function selectRecord(index) {
    if (index < 0 || index >= records.length) {
      startNewRecord();
      return;
    }
    if (index === editingIndex) {
      fillForm(records[index]);
      renderList();
      return;
    }
    guardUnsaved(function () {
      editingIndex = index;
      fillForm(records[index]);
      renderList();
    }, "Есть несохранённые изменения. Нажмите на запись ещё раз, чтобы перейти к ней без сохранения.");
  }

  function startNewRecord() {
    var go = function () {
      editingIndex = -1;
      fillForm(null);
      renderList();
      pfCode.focus();
    };
    if (!editor.hidden && formDirty) {
      guardUnsaved(go, "Есть несохранённые изменения. Нажмите «+ Новая» ещё раз, чтобы создать запись без сохранения текущей.");
      return;
    }
    go();
  }

  function syncBodyLock() {
    document.body.classList.toggle("editor-open", !editor.hidden || !gate.hidden || !photoEditor.hidden);
  }

  function loadServerRecords() {
    clearEditorMessages();
    records = [];
    rebuildIndex();
    editingIndex = -1;
    recordList.textContent = "";
    fillForm(null);
    var listRequest = googleMode
      ? googleCall("listRecords", { password: editorPassword })
      : fetchJson("/api/admin/records", {
          headers: { "X-Editor-Password": editorPassword },
          cache: "no-store"
        });
    listRequest.then(function (res) {
      if (editor.hidden) return;
      var unauthorized = res.status === 401 || (res.data && res.data.error === "unauthorized");
      if (unauthorized) {
        editorUnlocked = false;
        closeEditorNow();
        openGate();
        showGateError("Пароль редактора изменился на сервере. Введите актуальный пароль.");
        return;
      }
      if (!res.data || !Array.isArray(res.data.records)) {
        showEditorError(googleMode
          ? "Не удалось загрузить записи из Google. Проверьте подключение и попробуйте ещё раз."
          : "Не удалось загрузить записи из базы данных. Попробуйте ещё раз.");
        renderList();
        return;
      }
      records = res.data.records.map(normalizeRecord).filter(function (r) { return r.code && r.name; });
      rebuildIndex();
      editingIndex = records.length ? 0 : -1;
      if (records.length) {
        fillForm(records[0]);
        renderList();
      } else {
        startNewRecord();
      }
      updateStorageNote();
    }).catch(function () {
      if (editor.hidden) return;
      showEditorError(networkErrorMessage());
      renderList();
    });
  }

  function openEditor() {
    editor.hidden = false;
    formDirty = false;
    clearEditorWarning();
    updateStorageNote();
    syncBodyLock();
    if (serverMode) {
      loadServerRecords();
    } else if (records.length) {
      selectRecord(Math.min(Math.max(editingIndex, 0), records.length - 1));
    } else {
      startNewRecord();
    }
    window.setTimeout(function () {
      pfCode.focus();
    }, 30);
  }

  function closeEditorNow() {
    editor.hidden = true;
    formDirty = false;
    clearEditorWarning();
    syncBodyLock();
    if (openEditorBtn) openEditorBtn.focus();
  }

  function closeEditor() {
    if (editor.hidden) return;
    guardUnsaved(closeEditorNow, "Есть несохранённые изменения. Нажмите «Сохранить» или закройте редактор ещё раз, чтобы выйти без сохранения.");
  }

  function clearGateError() {
    gateError.hidden = true;
    gateError.textContent = "";
    gatePassword.classList.remove("is-invalid");
    gatePassword.removeAttribute("aria-invalid");
  }

  function showGateError(message) {
    gateError.textContent = message;
    gateError.hidden = false;
    gatePassword.classList.add("is-invalid");
    gatePassword.setAttribute("aria-invalid", "true");
  }

  function openGate() {
    gate.hidden = false;
    syncBodyLock();
    gatePassword.value = "";
    clearGateError();
    window.setTimeout(function () {
      gatePassword.focus();
    }, 30);
  }

  function closeGate() {
    gate.hidden = true;
    gatePassword.value = "";
    clearGateError();
    syncBodyLock();
    if (openEditorBtn) openEditorBtn.focus();
  }

  function requestEditorAccess() {
    if (editorUnlocked) {
      openEditor();
    } else {
      openGate();
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error("Выберите файл изображения: JPG, PNG или WebP."));
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        reject(new Error("Файл слишком большой. Выберите фото до 15 МБ."));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Не удалось прочитать файл. Попробуйте другой."));
      };
      reader.onload = function () {
        resolve(String(reader.result));
      };
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        if (!img.naturalWidth || !img.naturalHeight) {
          reject(new Error("Не удалось открыть изображение. Попробуйте JPG или PNG."));
          return;
        }
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("Не удалось открыть изображение. Попробуйте JPG или PNG."));
      };
      img.src = src;
    });
  }

  /* --------------------------- Редактор фото --------------------------- */

  function rotatedDims(img, rot) {
    return (rot % 180)
      ? { w: img.naturalHeight, h: img.naturalWidth }
      : { w: img.naturalWidth, h: img.naturalHeight };
  }

  function clampPhotoOffsets(st, cw, ch) {
    var rs = rotatedDims(st.img, st.rot);
    var scale = Math.max(cw / rs.w, ch / rs.h) * st.zoom;
    var limX = Math.max(0, (rs.w * scale - cw) / 2) / cw;
    var limY = Math.max(0, (rs.h * scale - ch) / 2) / ch;
    st.ox = Math.max(-limX, Math.min(limX, st.ox));
    st.oy = Math.max(-limY, Math.min(limY, st.oy));
  }

  function drawPhoto(ctx, st, cw, ch) {
    var rs = rotatedDims(st.img, st.rot);
    var scale = Math.max(cw / rs.w, ch / rs.h) * st.zoom;
    ctx.save();
    ctx.fillStyle = "#14111f";
    ctx.fillRect(0, 0, cw, ch);
    ctx.translate(cw / 2 + st.ox * cw, ch / 2 + st.oy * ch);
    ctx.rotate(st.rot * Math.PI / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(
      st.img,
      -st.img.naturalWidth / 2,
      -st.img.naturalHeight / 2,
      st.img.naturalWidth,
      st.img.naturalHeight
    );
    ctx.restore();
  }

  function renderPhotoPreview() {
    if (!photoState) return;
    var cw = photoCanvas.width;
    var ch = photoCanvas.height;
    var ctx = photoCanvas.getContext("2d");
    clampPhotoOffsets(photoState, cw, ch);
    drawPhoto(ctx, photoState, cw, ch);
  }

  function clearPhotoError() {
    photoError.hidden = true;
    photoError.textContent = "";
  }

  function showPhotoError(message) {
    photoError.textContent = message;
    photoError.hidden = false;
  }

  function openPhotoEditor(img) {
    photoState = { img: img, zoom: 1, rot: 0, ox: 0, oy: 0 };
    photoDrag = null;
    photoZoom.value = "1";
    clearPhotoError();
    photoEditor.hidden = false;
    syncBodyLock();
    renderPhotoPreview();
    window.setTimeout(function () {
      photoApplyBtn.focus();
    }, 30);
  }

  function closePhotoEditor() {
    photoEditor.hidden = true;
    photoState = null;
    photoDrag = null;
    photoEditIndex = -1;
    clearPhotoError();
    syncBodyLock();
    if (!pfPhotoEdit.hidden) pfPhotoEdit.focus();
  }

  function applyPhotoEdit() {
    if (!photoState) return;
    try {
      var out = document.createElement("canvas");
      out.width = PHOTO_OUT_W;
      out.height = PHOTO_OUT_H;
      var ctx = out.getContext("2d");
      clampPhotoOffsets(photoState, out.width, out.height);
      drawPhoto(ctx, photoState, out.width, out.height);
      var dataUrl = out.toDataURL("image/jpeg", PHOTO_QUALITY);
      if (photoEditIndex >= 0 && photoEditIndex < formPhotos.length) {
        formPhotos[photoEditIndex] = dataUrl;
        selectedPhoto = photoEditIndex;
      } else {
        formPhotos.push(dataUrl);
        selectedPhoto = formPhotos.length - 1;
      }
      photoEditIndex = -1;
      renderPhotoTiles();
      formDirty = true;
      clearPhotoError();
      closePhotoEditor();
      clearEditorMessages();
    } catch (err) {
      showPhotoError("Не удалось сохранить фото. Попробуйте другое изображение.");
    }
  }

  photoZoom.addEventListener("input", function () {
    if (!photoState) return;
    var z = parseFloat(photoZoom.value);
    photoState.zoom = isFinite(z) ? Math.max(1, Math.min(3, z)) : 1;
    renderPhotoPreview();
  });

  photoRotateBtn.addEventListener("click", function () {
    if (!photoState) return;
    photoState.rot = (photoState.rot + 90) % 360;
    photoState.ox = 0;
    photoState.oy = 0;
    renderPhotoPreview();
  });

  photoResetBtn.addEventListener("click", function () {
    if (!photoState) return;
    photoState.zoom = 1;
    photoState.rot = 0;
    photoState.ox = 0;
    photoState.oy = 0;
    photoZoom.value = "1";
    renderPhotoPreview();
  });

  photoApplyBtn.addEventListener("click", applyPhotoEdit);
  photoCancelBtn.addEventListener("click", closePhotoEditor);
  photoCloseBtn.addEventListener("click", closePhotoEditor);
  photoEditor.addEventListener("click", function (event) {
    if (event.target && event.target.hasAttribute("data-close-photo-editor")) closePhotoEditor();
  });

  photoCanvas.addEventListener("pointerdown", function (event) {
    if (!photoState) return;
    event.preventDefault();
    var rect = photoCanvas.getBoundingClientRect();
    photoDrag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ox: photoState.ox,
      oy: photoState.oy,
      w: rect.width || 1,
      h: rect.height || 1
    };
    if (photoCanvas.setPointerCapture) {
      try {
        photoCanvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* указатель мог быть уже отпущен */
      }
    }
  });

  photoCanvas.addEventListener("pointermove", function (event) {
    if (!photoDrag || !photoState || event.pointerId !== photoDrag.id) return;
    event.preventDefault();
    photoState.ox = photoDrag.ox + (event.clientX - photoDrag.x) / photoDrag.w;
    photoState.oy = photoDrag.oy + (event.clientY - photoDrag.y) / photoDrag.h;
    renderPhotoPreview();
  });

  function endPhotoDrag(event) {
    if (!photoDrag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== photoDrag.id) return;
    photoDrag = null;
  }

  photoCanvas.addEventListener("pointerup", endPhotoDrag);
  photoCanvas.addEventListener("pointercancel", endPhotoDrag);
  photoCanvas.addEventListener("lostpointercapture", endPhotoDrag);

  function exportJson() {
    try {
      var blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "pozdravleniya.json";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showEditorStatus("Файл pozdravleniya.json сохранён");
    } catch (err) {
      showEditorError("Не удалось скачать файл в этом браузере.");
    }
  }

  function parseImported(data) {
    if (!Array.isArray(data)) throw new Error("Файл должен содержать массив записей.");
    var list = [];
    var seen = {};
    data.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var code = normalizeCode(item.code);
      var name = String(item.name == null ? "" : item.name).trim();
      if (!code || !name) return;
      if (seen[code]) return;
      seen[code] = true;
      var paragraphs = Array.isArray(item.paragraphs)
        ? item.paragraphs
        : (typeof item.text === "string" ? item.text.split(/\n\s*\n/) : []);
      list.push(normalizeRecord({
        code: code,
        name: name,
        title: item.title,
        photo: item.photo,
        paragraphs: paragraphs,
        signature: item.signature
      }));
    });
    if (!list.length) throw new Error("В файле не найдено подходящих записей (нужны поля code и name).");
    return list;
  }

  function importJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () {
      showEditorError("Не удалось прочитать файл.");
    };
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var list = parseImported(parsed);
        records = list;
        rebuildIndex();
        editingIndex = records.length ? 0 : -1;
        renderList();
        fillForm(records[0] || null);
        saveRecords().then(function (ok) {
          if (ok) {
            showEditorStatus("Загружено записей: " + records.length);
          } else if (serverMode) {
            showEditorError("Записи загружены, но сохранить их в базе данных не удалось: сервер недоступен или пароль не подошёл.");
          } else {
            showEditorError("Записи загружены, но сохранить их в браузере не удалось: хранилище недоступно или переполнено. Скачайте JSON, чтобы не потерять данные.");
          }
        });
      } catch (err) {
        showEditorError("Не удалось загрузить JSON: " + (err && err.message ? err.message : "неверный формат файла."));
      }
    };
    reader.readAsText(file);
  }

  /* ---------------------------- Обработчики ---------------------------- */

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var code = normalizeCode(input.value);
    if (!code) {
      showError("Введите идентификационный код из приглашения.");
      input.focus();
      return;
    }
    clearError();
    var seq = ++lookupSeq;
    resolveCode(code).then(function (result) {
      if (seq !== lookupSeq) return;
      if (result.networkError) {
        showError(networkErrorMessage());
        input.focus();
        return;
      }
      if (!result.record) {
        showError("Такого кода нет. Проверьте код на приглашении и попробуйте ещё раз.");
        input.focus();
        input.select();
        return;
      }
      input.value = code;
      showCard(result.record, code, true);
    });
  });

  input.addEventListener("input", clearError);

  resetBtn.addEventListener("click", function () {
    input.value = "";
    clearError();
    showCover(true);
  });

  window.addEventListener("hashchange", applyHash);

  openEditorBtn.addEventListener("click", requestEditorAccess);
  closeEditorBtn.addEventListener("click", closeEditor);
  editor.addEventListener("click", function (event) {
    if (event.target && event.target.hasAttribute("data-close-editor")) closeEditor();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (!photoEditor.hidden) {
      closePhotoEditor();
    } else if (!editor.hidden) {
      closeEditor();
    } else if (!gate.hidden) {
      closeGate();
    }
  });

  gateForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var pwd = gatePassword.value;
    if (serverMode) {
      var loginRequest = googleMode
        ? googleCall("login", { password: pwd })
        : fetchJson("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: pwd })
          });
      loginRequest.then(function (res) {
        if (res.data && res.data.ok) {
          editorPassword = pwd;
          editorUnlocked = true;
          closeGate();
          openEditor();
          return;
        }
        if (res.status === 401 || (res.data && res.data.error === "wrong_password")) {
          showGateError("Неверный пароль. Попробуйте ещё раз.");
          gatePassword.focus();
          gatePassword.select();
          return;
        }
        showGateError(googleMode ? "Сервис Google не ответил. Попробуйте ещё раз." : "Сервер не ответил. Попробуйте ещё раз.");
      }).catch(function () {
        showGateError(networkErrorMessage());
      });
      return;
    }
    if (pwd === EDITOR_PASSWORD) {
      editorPassword = pwd;
      editorUnlocked = true;
      closeGate();
      openEditor();
      return;
    }
    showGateError("Неверный пароль. Попробуйте ещё раз.");
    gatePassword.focus();
    gatePassword.select();
  });

  gatePassword.addEventListener("input", clearGateError);

  closeGateBtn.addEventListener("click", closeGate);
  gate.addEventListener("click", function (event) {
    if (event.target && event.target.hasAttribute("data-close-gate")) closeGate();
  });

  lockEditorBtn.addEventListener("click", function () {
    guardUnsaved(function () {
      editorUnlocked = false;
      closeEditorNow();
    }, "Есть несохранённые изменения. Нажмите «Сохранить» или нажмите «Выйти» ещё раз, чтобы выйти без сохранения.");
  });

  newRecordBtn.addEventListener("click", startNewRecord);

  recordForm.addEventListener("input", function () {
    formDirty = true;
  });

  pfName.addEventListener("input", function () {
    var name = pfName.value.trim();
    pfTitle.placeholder = "С Новым годом, " + (name || "Анна") + "!";
  });

  pfFile.addEventListener("change", function () {
    var file = pfFile.files && pfFile.files[0];
    if (!file) return;
    readFileAsDataUrl(file)
      .then(loadImage)
      .then(function (img) {
        clearEditorMessages();
        pfFile.value = "";
        photoEditIndex = -1;
        openPhotoEditor(img);
      })
      .catch(function (err) {
        showEditorError(err && err.message ? err.message : "Не удалось загрузить фото.");
        pfFile.value = "";
      });
  });

  pfPhotoEdit.addEventListener("click", function () {
    if (selectedPhoto < 0 || selectedPhoto >= formPhotos.length) return;
    var index = selectedPhoto;
    loadImage(formPhotos[index])
      .then(function (img) {
        clearEditorMessages();
        photoEditIndex = index;
        openPhotoEditor(img);
      })
      .catch(function () {
        showEditorError("Не удалось открыть фото для редактирования.");
      });
  });

  pfPhotoRemove.addEventListener("click", function () {
    if (selectedPhoto < 0) return;
    removePhotoAt(selectedPhoto);
  });

  recordForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var code = normalizeCode(pfCode.value);
    var name = pfName.value.trim();
    var text = pfText.value.trim();
    if (!code) {
      showEditorError("Введите идентификационный код.");
      pfCode.focus();
      return;
    }
    if (code.length > 30) {
      showEditorError("Код слишком длинный: максимум 30 символов.");
      pfCode.focus();
      return;
    }
    if (!name) {
      showEditorError("Введите имя.");
      pfName.focus();
      return;
    }
    if (!text) {
      showEditorError("Введите текст поздравления.");
      pfText.focus();
      return;
    }
    var clash = records.some(function (rec, index) {
      return rec.code === code && index !== editingIndex;
    });
    if (clash) {
      showEditorError("Код «" + code + "» уже используется другой записью. Укажите другой код.");
      pfCode.focus();
      return;
    }

    var paragraphs = text.split(/\n\s*\n/).map(function (part) {
      return part.replace(/\s+/g, " ").trim();
    }).filter(Boolean);
    if (!paragraphs.length) {
      showEditorError("Введите текст поздравления.");
      pfText.focus();
      return;
    }

    var rec = normalizeRecord({
      code: code,
      name: name,
      title: pfTitle.value.trim(),
      photos: formPhotos.slice(),
      paragraphs: paragraphs,
      signature: pfSign.value.trim()
    });

    if (editingIndex >= 0 && editingIndex < records.length) {
      records[editingIndex] = rec;
    } else {
      records.push(rec);
      editingIndex = records.length - 1;
    }

    rebuildIndex();
    renderList();
    fillForm(rec);

    saveRecords().then(function (ok) {
      if (ok) {
        showEditorStatus("Сохранено");
      } else {
        showEditorError(saveErrorMessage());
      }
    });
  });

  deleteBtn.addEventListener("click", function () {
    if (editingIndex < 0 || editingIndex >= records.length) return;
    records.splice(editingIndex, 1);
    rebuildIndex();
    formDirty = false;
    editingIndex = records.length ? Math.min(editingIndex, records.length - 1) : -1;
    if (editingIndex >= 0) {
      selectRecord(editingIndex);
    } else {
      startNewRecord();
    }
    saveRecords().then(function (ok) {
      if (ok) {
        showEditorStatus("Запись удалена");
      } else if (serverMode) {
        showEditorError("Запись удалена, но сохранить изменения в базе данных не удалось: сервер недоступен. После перезагрузки она может появиться снова.");
      } else {
        showEditorError("Запись удалена, но сохранить изменения в браузере не удалось: после перезагрузки она может появиться снова.");
      }
    });
  });

  exportBtn.addEventListener("click", exportJson);

  importInput.addEventListener("change", function () {
    var file = importInput.files && importInput.files[0];
    if (!file) return;
    importJson(file);
    importInput.value = "";
  });

  /* ------------------------------- Старт ------------------------------- */

  records = loadRecords();
  rebuildIndex();
  updateStorageNote();

  if (location.protocol === "http:" || location.protocol === "https:") {
    /* Если сайт открыт через сервер с базой данных — работаем с ней */
    detectServer().then(function (ok) {
      serverMode = ok;
      updateStorageNote();
      if (codeFromHash()) applyHash();
    });
  } else if (!screenCard.hidden || codeFromHash()) {
    applyHash();
  }
})();
