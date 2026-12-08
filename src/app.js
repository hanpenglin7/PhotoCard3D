import { buildViewerHtml } from "./viewer.js";

const $ = (id) => document.getElementById(id);

const state = {
  mode: "single",
  front: null, // { dataUrl, width, height, name }
  back: null,
  lastHtml: "",
};

const els = {
  modeSingle: $("mode-single"),
  modeDual: $("mode-dual"),
  frontInput: $("front-input"),
  backInput: $("back-input"),
  backField: $("back-field"),
  frontPreview: $("front-preview"),
  backPreview: $("back-preview"),
  title: $("title"),
  portrait: $("portrait"),
  confetti: $("confetti"),
  coverLabel: $("cover-label"),
  textLabel: $("text-label"),
  status: $("status"),
  previewBtn: $("preview-btn"),
  downloadHtml: $("download-html"),
  downloadHtm: $("download-htm"),
  frame: $("preview-frame"),
  dropFront: $("drop-front"),
  dropBack: $("drop-back"),
};

function setStatus(msg, kind) {
  els.status.textContent = msg || "";
  els.status.dataset.kind = kind || "";
}

function setMode(mode) {
  state.mode = mode;
  els.modeSingle.classList.toggle("active", mode === "single");
  els.modeDual.classList.toggle("active", mode === "dual");
  els.modeSingle.setAttribute("aria-pressed", mode === "single" ? "true" : "false");
  els.modeDual.setAttribute("aria-pressed", mode === "dual" ? "true" : "false");
  els.backField.hidden = mode === "single";
  if (mode === "single") {
    state.back = null;
    els.backPreview.removeAttribute("src");
    els.backPreview.hidden = true;
    els.backInput.value = "";
  }
}

async function fileToImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please choose an image (JPG / PNG / WEBP)");
  }
  const bitmap = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/webp", 0.9);
  return { dataUrl, width: w, height: h, name: file.name || "photo" };
}

function makeWhiteBack(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  // faint paper grain so it doesn't look like empty CSS
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (var i = 0; i < d.length; i += 4) {
    var n = (Math.random() * 10) | 0;
    d[i] = 255 - n;
    d[i + 1] = 255 - n;
    d[i + 2] = 255 - n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = "rgba(0,0,0,0.08)";
  ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.008));
  const pad = ctx.lineWidth * 3;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
  return {
    dataUrl: canvas.toDataURL("image/webp", 0.85),
    width,
    height,
    name: "white-back",
  };
}

function showThumb(imgEl, dataUrl) {
  imgEl.src = dataUrl;
  imgEl.hidden = false;
}

async function loadSide(which, file) {
  const img = await fileToImage(file);
  if (which === "front") {
    state.front = img;
    showThumb(els.frontPreview, img.dataUrl);
  } else {
    state.back = img;
    showThumb(els.backPreview, img.dataUrl);
  }
  setStatus("Loaded " + img.name + " (" + img.width + "×" + img.height + ")");
}

function bindDrop(zone, input, which) {
  zone.addEventListener("click", () => input.click());
  zone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      input.click();
    }
  });
  ;["dragenter", "dragover"].forEach((ev) => {
    zone.addEventListener(ev, (e) => {
      e.preventDefault();
      zone.classList.add("drag");
    });
  });
  ;["dragleave", "drop"].forEach((ev) => {
    zone.addEventListener(ev, (e) => {
      e.preventDefault();
      zone.classList.remove("drag");
    });
  });
  zone.addEventListener("drop", async (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    try {
      await loadSide(which, file);
    } catch (err) {
      setStatus(err.message || String(err), "err");
    }
  });
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      await loadSide(which, file);
    } catch (err) {
      setStatus(err.message || String(err), "err");
    }
  });
}

function resolveBack() {
  if (state.mode === "dual") {
    if (!state.back) throw new Error("Double-sided mode needs a back photo");
    // Match front aspect by letterboxing onto shared canvas if sizes differ
    if (
      state.back.width === state.front.width &&
      state.back.height === state.front.height
    ) {
      return state.back;
    }
    const w = state.front.width;
    const h = state.front.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / state.back.width, h / state.back.height);
    const dw = state.back.width * scale;
    const dh = state.back.height * scale;
    const img = new Image();
    // data URL sync draw via temporary image is async - use createImageBitmap instead later
    return { needsFit: true, source: state.back, w, h };
  }
  return makeWhiteBack(state.front.width, state.front.height);
}

async function fitBackToFront(back, w, h) {
  const bitmap = await createImageBitmap(await (await fetch(back.dataUrl)).blob());
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const scale = Math.min(w / bitmap.width, h / bitmap.height);
  const dw = bitmap.width * scale;
  const dh = bitmap.height * scale;
  ctx.drawImage(bitmap, (w - dw) / 2, (h - dh) / 2, dw, dh);
  bitmap.close();
  return {
    dataUrl: canvas.toDataURL("image/webp", 0.9),
    width: w,
    height: h,
    name: back.name,
  };
}

async function buildHtml() {
  if (!state.front) throw new Error("Upload a front photo first");
  let back = resolveBack();
  if (back.needsFit) {
    back = await fitBackToFront(back.source, back.w, back.h);
  }
  const html = buildViewerHtml({
    title: els.title.value.trim() || "Photo Card",
    frontDataUrl: state.front.dataUrl,
    backDataUrl: back.dataUrl,
    width: state.front.width,
    height: state.front.height,
    portraitRotate: els.portrait.checked,
    confetti: els.confetti.checked,
    coverLabel: els.coverLabel.value.trim() || "Front",
    textLabel: els.textLabel.value.trim() || "Back",
  });
  state.lastHtml = html;
  return html;
}

function download(filename, text) {
  const blob = new Blob([text], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeName(title) {
  const base = (title || "photo-card").replace(/[\\\\/:*?"<>|]+/g, "_").trim() || "photo-card";
  return base.slice(0, 40);
}

els.modeSingle.addEventListener("click", () => setMode("single"));
els.modeDual.addEventListener("click", () => setMode("dual"));
bindDrop(els.dropFront, els.frontInput, "front");
bindDrop(els.dropBack, els.backInput, "back");

els.previewBtn.addEventListener("click", async () => {
  try {
    setStatus("Building preview…");
    const html = await buildHtml();
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    els.frame.src = url;
    els.frame.hidden = false;
    setStatus("");
  } catch (err) {
    setStatus(err.message || String(err), "err");
  }
});

els.downloadHtml.addEventListener("click", async () => {
  try {
    const html = state.lastHtml || (await buildHtml());
    download(safeName(els.title.value) + ".html", html);
    setStatus("Downloaded .html");
  } catch (err) {
    setStatus(err.message || String(err), "err");
  }
});

els.downloadHtm.addEventListener("click", async () => {
  try {
    const html = state.lastHtml || (await buildHtml());
    download(safeName(els.title.value) + ".htm", html);
    setStatus("Downloaded .htm");
  } catch (err) {
    setStatus(err.message || String(err), "err");
  }
});

setMode("single");
setStatus("");
