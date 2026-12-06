(() => {
  const DATABASE_NAME = "clipcraft-projects";
  const DATABASE_VERSION = 2;
  const PROJECT_STORE = "projects";
  const TRANSFER_STORE = "ClipCraftTransfer";
  const RECENT_KEY = "clipcraft.recentProjects";
  const THEME_KEY = "clipcraft.theme";
  const ACCOUNT_CACHE_KEY = "clipcraft.account.snapshot";
  const AI_CREDIT_COSTS = Object.freeze({
    "ai-image-generator": 20,
    "ai-video-generator": 10,
    "ai-avatar": 25,
    "ai-design-logo-generator": 10,
    "ai-voice-generator": 10,
    "auto-caption-generator": 15,
    "remove-background": 20,
    "image-upscaler": 5
  });
  const QUICK_TOOL_PROJECT_NAMES = new Set([
    "Video Trimmer",
    "Speed Editor",
    "Social Canvas",
    "Audio Mixer",
    "Video to MP3",
    "Video Compressor",
    "Creative Edits",
    "Background Music Mixer"
  ]);
  const featureTargets = {
    "multi-track-timeline": "pro-editor.html",
    trim: "index.html#video-tool",
    "speed-curves": "index.html#speed-editor",
    "photo-video-editor": "index.html#video-tool",
    "main-track-mode": "pro-editor.html",
    crop: "index.html#video-tool",
    cutout: "ai-tools.html?tool=remove-background",
    transitions: "pro-editor.html",
    filters: "index.html#video-tool",
    "motion-fx": "index.html#video-tool",
    "keyframe-control": "pro-editor.html",
    "auto-captions": "ai-tools.html?tool=auto-caption-generator",
    "text-editing": "pro-editor.html",
    "animated-titles": "pro-editor.html#tool=text",
    "lower-thirds": "pro-editor.html#tool=text",
    "text-to-speech": "script-studio.html",
    "caption-tools": "script-studio.html",
    "music-sound-fx": "index.html#video-tool",
    denoise: "pro-tools.html",
    "voice-recorder": "pro-tools.html?tab=audio",
    "extract-audio-mp3": "pro-tools.html?tab=audio",
    "character-voice": "ai-tools.html?tool=ai-voice-generator",
    "ai-video-generator": "ai-tools.html?tool=ai-video-generator",
    "ai-image-generator": "ai-tools.html?tool=ai-image-generator",
    "ai-image-enhancer": "ai-tools.html?tool=image-upscaler"
  };
  const featureGroups = [
    {
      title: "Video",
      icon: "◇",
      videoColumns: true,
      items: [
        ["Stories", "stories", "◌"],
        ["Trim", "trim", "✂"],
        ["Frame Interpolation", "frame-interpolation", "↔"],
        ["Speed Curves", "speed-curves", "⌁"],
        ["Photo & Video Editor", "photo-video-editor", "▧"],
        ["Main Track Mode", "main-track-mode", "▤"],
        ["Crop", "crop", "⌑"],
        ["Mosaic", "mosaic", "▦"],
        ["Transitions", "transitions", "⇄"],
        ["Collage", "collage", "⊞"],
        ["Video Stabilizer", "video-stabilizer", "⌖"],
        ["Filters", "filters", "◐"]
      ]
    },
    {
      title: "Text",
      icon: "T",
      items: [
        ["Text Editing", "text-editing", "T"],
        ["Animated Titles", "animated-titles", "✧"],
        ["Lower Thirds", "lower-thirds", "▰"],
        ["Text to Speech", "text-to-speech", "◖"],
        ["Caption Tools", "caption-tools", "☷"]
      ]
    },
    {
      title: "Audio",
      icon: "♫",
      items: [
        ["BeatsClips", "beatsclips", "⌁"],
        ["Voice Recorder", "voice-recorder", "◉"],
        ["Extract Audio (MP3)", "extract-audio-mp3", "♫"],
        ["Music & Sound FX", "music-sound-fx", "♫"],
        ["Denoise", "denoise", "◖"]
      ]
    },
    {
      title: "Advanced Free Tools",
      icon: "⌘",
      items: [
        ["Pro Editor", "multi-track-timeline", "⌗", "FREE", "Full timeline, multi-layer tracks & keyframe tools"],
        ["AutoCut", "autocut", "✧"],
        ["Motion FX", "motion-fx", "⤴"],
        ["Keyframe Control", "keyframe-control", "⌘"]
      ]
    }
  ];
  const premiumFeatures = [
    ["AI Video Generator", "ai-video-generator", "Build a visual concept from a text or image prompt."],
    ["AI Image Generator", "ai-image-generator", "Create an image concept from a prompt and style."],
    ["AI Design & Logo Generator", "ai-design-logo-generator", "Explore editable logo concepts for your brand."],
    ["AI Voice & Character Voice", "ai-voice-generator", "Prepare voice scripts and browser speech previews."],
    ["AI Auto Captions & Transcribe", "auto-caption-generator", "Transcribe media and export timed captions."],
    ["Inpainting Mask Prep", "ai-inpainting", "Export a black-and-white replacement mask for a compatible image service."],
    ["Image Mask Tools", "ai-people-remover", "Mark people or text locally and export a replacement mask.", "ai-tools.html"],
    ["4K AI Image Upscaler", "image-upscaler", "Resize images up to 4× in the browser workspace."],
    ["AI Avatar", "ai-avatar", "Prepare an avatar prompt for a local model.", "ai-tools.html?tool=ai-avatar"]
  ];
  const templateCategories = [
    ["all", "All Templates"],
    ["free", "Free Only"],
    ["pro", "Pro & AI"],
    ["youtube", "YouTube & Shorts"],
    ["instagram", "Instagram Reels"],
    ["gaming", "Gaming & Intro"]
  ];
  const templateCards = [
    ["shorts", "Shorts Story", "youtube", "0:15", "Free", "vertical", "template-art-creator", "pro-editor.html"],
    ["channel-intro", "Channel Intro", "youtube", "0:30", "Pro", "wide", "template-art-sunset", "pro-editor.html"],
    ["reel-launch", "Product Reel", "instagram", "0:15", "Free", "vertical", "template-art-neon", "pro-editor.html"],
    ["daily-vlog", "Daily Vlog", "tiktok", "0:20", "Pro", "vertical", "template-art-violet", "pro-editor.html"],
    ["gaming-intro", "Gaming Intro", "gaming", "0:10", "Pro", "wide", "template-art-gaming", "pro-editor.html"],
    ["product-promo", "Product Promo", "promo", "0:30", "Free", "wide", "template-art-amber", "pro-editor.html"],
    ["travel-montage", "Travel Montage", "youtube", "0:45", "Free", "wide", "template-art-travel", "pro-editor.html"],
    ["tech-review-opener", "Tech Review Opener", "youtube", "0:20", "Free", "wide", "template-art-tech", "pro-editor.html"],
    ["motivational-quote-reel", "Motivational Quote Reel", "instagram", "0:30", "Free", "vertical", "template-art-motivation", "pro-editor.html"],
    ["wedding-highlight", "Wedding Highlight", "promo", "0:45", "Free", "wide", "template-art-wedding", "pro-editor.html"]
  ];
  const paidAiTemplateCards = [
    ["ai-talking-avatar-reel", "AI Talking Avatar Reel", "ai", "0:30", "PRO AI", "vertical", "template-art-avatar"],
    ["ai-faceless-story-video", "AI Faceless Story Video", "ai", "0:45", "PRO AI", "vertical", "template-art-faceless"],
    ["ai-product-ad-commercial", "AI Product Ad Commercial", "ai", "0:20", "PRO AI", "wide", "template-art-ai-product"],
    ["ai-podcast-clip-captions", "AI Podcast Clip & Captions", "ai", "0:30", "PRO AI", "vertical", "template-art-podcast"]
  ];
  let database = null;
  let databasePromise = null;

  function featureHref(id) {
    return featureTargets[id] || `feature-detail.html?feature=${encodeURIComponent(id)}`;
  }

  function renderFeatureLink(item) {
    const badgeClass = item[3] === "FREE" ? "feature-menu-badge feature-menu-badge-free" : "feature-menu-badge";
    const badge = item[3] ? `<span class="${badgeClass}">${item[3]}</span>` : "";
    const subtitle = item[4] ? `<small>${item[4]}</small>` : "";
    const className = item[4] ? " class=\"feature-menu-pro-link\"" : "";
    return `<a${className} href="${featureHref(item[1])}"><span class="feature-menu-icon" aria-hidden="true">${item[2]}</span><span class="feature-menu-link-copy"><span>${item[0]}${badge}</span>${subtitle}</span></a>`;
  }

  function renderFeatureColumn(group) {
    const items = group.items;
    const links = group.videoColumns
      ? `<div class="video-feature-subcolumns">${Array.from({ length: Math.ceil(items.length / 6) }, (_, column) =>
        `<div>${items.slice(column * 6, column * 6 + 6).map(renderFeatureLink).join("")}</div>`
      ).join("")}</div>`
      : items.map(renderFeatureLink).join("");
    return `<section class="mega-menu-column feature-menu-column"><h2><span aria-hidden="true">${group.icon}</span>${group.title}</h2>${links}</section>`;
  }

  function renderPremiumFeature(item) {
    const href = item[3] || `ai-tools.html?tool=${encodeURIComponent(item[1])}`;
    return `<a class="premium-feature-link" href="${href}"><span class="premium-ai-badge">PRO AI</span><span class="premium-feature-copy"><strong>${item[0]}</strong><small>${item[2]}</small></span><span class="premium-feature-arrow" aria-hidden="true">→</span></a>`;
  }

  function renderTemplateCard(item, unlocked = false) {
    const isVertical = item[5] === "vertical";
    const frameClass = isVertical ? "template-frame-vertical" : "template-frame-wide";
    const ratio = isVertical ? "9:16" : "16:9";
    const editorHref = `pro-editor.html?template=${encodeURIComponent(item[0])}`;
    const isFree = item[4].toLowerCase() === "free";
    const isPaidAi = item[4].toLowerCase() === "pro ai";
    const tierClass = isFree ? "free" : isPaidAi ? "pro-ai" : "pro";
    const label = isFree ? "FREE" : isPaidAi ? "✨ PRO AI" : "👑 PRO";
    const cardContent = `<span class="template-card-visual"><span class="template-frame ${frameClass} ${item[6]}" aria-hidden="true"></span><span class="template-duration">${item[3]}</span><span class="template-tier template-tier-${tierClass}">${label}</span>${!isFree && !unlocked ? '<span class="template-lock-icon" aria-label="Locked">🔒</span>' : ""}<span class="template-use-overlay">${isFree ? "Use Free" : unlocked ? "Use Template" : "Unlock with Pro"} <span aria-hidden="true">${isFree || unlocked ? "→" : "🔒"}</span></span></span>
      <span class="template-card-copy"><strong>${item[1]}</strong><span>${ratio} · ${item[3]} · ${item[4]}</span></span>`;
    if (isFree || unlocked) {
      return `<a class="template-preview-card${isFree ? " template-preview-card-free" : " template-preview-card-unlocked"}" data-template-id="${item[0]}" data-template-paid="${!isFree}" data-template-category="${item[2]}" data-template-tier="${tierClass}" href="${editorHref}" aria-label="${isFree ? "Use free" : "Use unlocked"} ${item[1]} template">${cardContent}</a>`;
    }
    return `<button class="template-preview-card template-preview-card-premium template-tier-${tierClass}" type="button" data-template-id="${item[0]}" data-template-paid="true" data-template-category="${item[2]}" data-template-tier="${tierClass}" data-template-premium aria-label="Unlock ${item[1]} with Saffron Pro">${cardContent}</button>`;
  }

  function accountHasProPlan(profile) {
    if (!profile || !(profile.plan === "pro" || profile.isPremium === true)) return false;
    if (!profile.planExpiry) return true;
    const expiry = asDate(profile.planExpiry);
    return Number.isFinite(expiry.getTime()) && expiry.getTime() > Date.now();
  }

  function asDate(value) {
    if (value && typeof value.toDate === "function") return value.toDate();
    if (value && typeof value.seconds === "number") return new Date(value.seconds * 1000);
    return new Date(value);
  }

  function unlockTemplateCards(root) {
    import("./firebase-client.js").then(async ({ getCurrentUser, getUserProfile }) => {
      const user = await getCurrentUser();
      if (!user) return;
      const profile = await getUserProfile(user);
      if (root.isConnected) updateAccountExperience(profile);
    }).catch((error) => console.error("Could not check template access.", error));
  }

  function renderTemplateExplorer(root) {
    const isMenu = root.classList.contains("template-explorer-menu");
    root.innerHTML = `
      <div class="template-explorer-layout">
        <aside class="template-category-sidebar" aria-label="Template categories">
          <strong>Browse by category</strong>
          ${templateCategories.map(([id, label], index) => `<button type="button" data-template-filter="${id}" aria-pressed="${index === 0}">${label}</button>`).join("")}
        </aside>
        <div class="template-catalog">
          <section class="template-catalog-section" data-template-section="standard">
            <div class="template-catalog-heading"><div><h2>${isMenu ? "Templates for every story" : "Choose a starting point"}</h2><p>${isMenu ? "Pick a look, then customize it in the Pro Editor." : "Choose a format, preview the style, and customize it in the Pro Editor."}</p></div>${isMenu ? '<a href="templates.html">Browse all →</a>' : ""}</div>
            <div class="template-preview-grid">${templateCards.map((item) => renderTemplateCard(item)).join("")}</div>
          </section>
          <section class="template-catalog-section template-catalog-paid-ai" data-template-section="ai">
            <div class="template-catalog-heading"><div><h2>✨ Paid AI Templates</h2><p>Premium-ready concepts for polished creator workflows.</p></div><span class="template-ai-section-badge">PRO AI</span></div>
            <div class="template-preview-grid">${paidAiTemplateCards.map((item) => renderTemplateCard(item)).join("")}</div>
          </section>
        </div>
      </div>`;
    root.addEventListener("click", (event) => {
      const premiumCard = event.target.closest("[data-template-premium]");
      if (premiumCard) {
        window.location.assign("premium.html#pricing");
        return;
      }
      const filter = event.target.closest("[data-template-filter]");
      if (!filter) return;
      const category = filter.dataset.templateFilter;
      root.querySelectorAll("[data-template-filter]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button === filter));
      });
      root.querySelectorAll(".template-preview-card").forEach((card) => {
        const tierMatches = category === "free"
          ? card.dataset.templateTier === "free"
          : category === "pro"
            ? card.dataset.templateTier !== "free"
            : true;
        const categoryMatches = !["all", "free", "pro"].includes(category)
          ? card.dataset.templateCategory === category
          : true;
        card.hidden = !(tierMatches && categoryMatches);
      });
      root.querySelectorAll("[data-template-section]").forEach((section) => {
        section.hidden = !section.querySelector(".template-preview-card:not([hidden])");
      });
    });
    unlockTemplateCards(root);
  }

  function openDatabase() {
    if (database) return Promise.resolve(database);
    if (databasePromise) return databasePromise;
    if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB is unavailable."));

    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PROJECT_STORE)) {
          db.createObjectStore(PROJECT_STORE, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(TRANSFER_STORE)) {
          db.createObjectStore(TRANSFER_STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => {
        database = request.result;
        database.onversionchange = () => {
          database.close();
          database = null;
          databasePromise = null;
        };
        resolve(database);
      };
      request.onerror = () => {
        databasePromise = null;
        reject(request.error || new Error("Could not open Saffron project storage."));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error("Close other Saffron tabs to update local project storage."));
      };
    });
    return databasePromise;
  }

  function readRecord(storeName, id) {
    return openDatabase().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readonly");
      const request = transaction.objectStore(storeName).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error(`Could not read ${storeName}.`));
      transaction.onerror = () => reject(transaction.error || new Error(`Could not read ${storeName}.`));
    }));
  }

  function readAllRecords(storeName) {
    return openDatabase().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readonly");
      const request = transaction.objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error(`Could not read ${storeName}.`));
      transaction.onerror = () => reject(transaction.error || new Error(`Could not read ${storeName}.`));
    }));
  }

  function writeRecord(storeName, record) {
    return openDatabase().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put(record);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error(`Could not save ${storeName}.`));
      transaction.onabort = () => reject(transaction.error || new Error(`Could not save ${storeName}.`));
    }));
  }

  function deleteRecord(storeName, id) {
    return openDatabase().then((db) => new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error(`Could not clear ${storeName}.`));
      transaction.onabort = () => reject(transaction.error || new Error(`Could not clear ${storeName}.`));
    }));
  }

  function saveTransfer(file, kind = "video", metadata = {}) {
    if (!file || typeof file.slice !== "function" || !file.size || !["image", "video", "audio"].includes(kind)) {
      return Promise.reject(new Error("Choose a non-empty image, video, or audio asset before opening Pro Editor."));
    }
    const startAt = Number(metadata && metadata.startAt);
    return writeRecord(TRANSFER_STORE, {
      id: "pending",
      blob: file,
      name: file.name || "transferred-video",
      type: file.type || (kind === "image" ? "image/png" : kind === "audio" ? "audio/mpeg" : "video/mp4"),
      kind,
      size: file.size,
      ...(Number.isFinite(startAt) && startAt >= 0 ? { startAt } : {}),
      createdAt: Date.now()
    });
  }

  function getRecentProjects() {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const projects = JSON.parse(raw);
    if (!Array.isArray(projects)) throw new Error("Recent project data is not a list.");
    return projects.filter((project) =>
      project && typeof project.id === "string" && Number.isFinite(Number(project.updatedAt))
    );
  }

  function saveRecentProject(snapshot, savedAt, projectId = snapshot.id || "studio", projectName = snapshot.name || "Pro Editor") {
    const clipCount = snapshot.tracks.reduce((count, track) => count + track.clips.length, 0);
    const existing = getRecentProjects().filter((project) => project.id !== projectId);
    const isQuickToolProject = Boolean(snapshot.quickTool) || QUICK_TOOL_PROJECT_NAMES.has(projectName);
    if (!clipCount && !isQuickToolProject) {
      localStorage.setItem(RECENT_KEY, JSON.stringify(existing));
      return null;
    }
    const project = {
      id: projectId,
      name: projectName,
      updatedAt: savedAt,
      clipCount,
      aspectRatio: snapshot.projectPreset
    };
    localStorage.setItem(RECENT_KEY, JSON.stringify([project, ...existing].slice(0, 5)));
    return project;
  }

  function removeRecentProject(projectId) {
    const existing = getRecentProjects();
    const remaining = existing.filter((project) => project.id !== projectId);
    localStorage.setItem(RECENT_KEY, JSON.stringify(remaining));
    return existing.length !== remaining.length;
  }

  function getGeminiApiKey() {
    return localStorage.getItem("clipcraft_gemini_key")?.trim() || "";
  }

  function saveGeminiApiKey(key) {
    const value = String(key || "").trim();
    if (!value) throw new Error("Enter a Google Gemini API key.");
    localStorage.setItem("clipcraft_gemini_key", value);
  }

  function clearGeminiApiKey() {
    localStorage.removeItem("clipcraft_gemini_key");
  }

  async function postGeminiRequest(path, body, label) {
    const key = getGeminiApiKey();
    let response;
    try {
      response = key
        ? await fetch(`https://generativelanguage.googleapis.com/v1beta/${path}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify(body)
        })
        : await fetch("/.netlify/functions/gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path, body })
        });
    } catch (error) {
      throw new Error(`Could not connect to ${key ? "Google Gemini" : "Saffron's Gemini service"}: ${error.message || String(error)}`);
    }

    const responseText = await response.text();
    let payload;
    try {
      payload = JSON.parse(responseText);
    } catch (error) {
      if (!key) {
        throw new Error("Saffron's Gemini service is unavailable. Deploy the Netlify function with GEMINI_API_KEY or add your own key in Editor Settings.");
      }
      if (!response.ok) throw new Error(`${label} failed (${response.status}).`);
      throw new Error(`Google Gemini returned an invalid ${label.toLowerCase()} response.`);
    }
    if (!response.ok) {
      throw new Error(payload.error?.message || `${label} failed (${response.status}).`);
    }
    return payload;
  }

  function generateGeminiContent(contents, generationConfig = {}) {
    return postGeminiRequest("models/gemini-2.5-flash:generateContent", {
      contents,
      generationConfig
    }, "Gemini generation");
  }

  async function generateGeminiSpeech(text, voice, style) {
    const payload = await postGeminiRequest("models/gemini-2.5-flash-preview-tts:generateContent", {
      contents: [{ parts: [{ text: `${style}\n\n${text}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } }
        }
      }
    }, "Gemini speech generation");
    const audioPart = payload.candidates?.[0]?.content?.parts
      ?.find((part) => part.inlineData?.data);
    if (!audioPart) throw new Error("Google Gemini returned no speech audio.");
    const audio = audioPart.inlineData.data;
    const mimeType = audioPart.inlineData.mimeType || "audio/L16;rate=24000";
    const binary = atob(audio);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    if (/wav/i.test(mimeType)) return new Blob([bytes], { type: "audio/wav" });
    const rate = Number(mimeType.match(/rate=(\d+)/i)?.[1]) || 24000;
    const header = new ArrayBuffer(44);
    const view = new DataView(header);
    const write = (offset, value) => {
      for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
    };
    write(0, "RIFF");
    view.setUint32(4, 36 + bytes.length, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, bytes.length, true);
    return new Blob([header, bytes], { type: "audio/wav" });
  }

  function readTheme() {
    try {
      const theme = localStorage.getItem(THEME_KEY);
      return ["light", "dark", "system"].includes(theme) ? theme : "system";
    } catch (error) {
      console.error("Could not read the Saffron theme preference:", error);
      return "system";
    }
  }

  function applyTheme(theme) {
    const preference = ["light", "dark", "system"].includes(theme) ? theme : "system";
    const activeTheme = preference === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : preference;
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.dataset.themePreference = preference;
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      const nextTheme = activeTheme === "dark" ? "light" : "dark";
      button.textContent = activeTheme === "dark" ? "☀" : "☾";
      button.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
      button.title = `Switch to ${nextTheme} theme`;
      button.setAttribute("aria-pressed", String(activeTheme === "dark"));
    });
  }

  function initializeTheme() {
    applyTheme(readTheme());
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(THEME_KEY, nextTheme);
          applyTheme(nextTheme);
        } catch (error) {
          console.error("Could not save the Saffron theme preference:", error);
          applyTheme(nextTheme);
          button.title = `Theme changed, but its preference could not be saved: ${error.message || String(error)}`;
        }
      });
    });
    window.addEventListener("storage", (event) => {
      if (event.key === THEME_KEY) applyTheme(event.newValue);
    });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
      if (readTheme() === "system") applyTheme("system");
    });
  }

  function initializeAccountModal() {
    if (document.getElementById("subscriptionCreditsModal")) return;
    const modal = document.createElement("dialog");
    modal.id = "subscriptionCreditsModal";
    modal.className = "subscription-credits-modal";
    modal.setAttribute("aria-labelledby", "subscriptionCreditsHeading");
    modal.innerHTML = `
      <section class="subscription-credits-card">
        <button class="subscription-credits-close" type="button" aria-label="Close plan details">×</button>
        <span class="account-eyebrow">YOUR SAFFRON ACCOUNT</span>
        <h2 id="subscriptionCreditsHeading">Plan &amp; AI credits</h2>
        <p class="subscription-current-plan" data-account-plan>Free plan</p>
        <p class="subscription-expiry" data-account-expiry>20 free trial credits included</p>
        <div class="subscription-credit-row"><strong data-account-credits>0</strong><span>AI credits remaining</span></div>
        <progress class="subscription-credit-progress" data-account-progress max="1000" value="0" aria-label="AI credits remaining"></progress>
        <h3>AI generation costs</h3>
        <ul class="subscription-credit-costs">
          <li>Image generation <span>20 credits</span></li>
          <li>Avatar generation <span>25 credits</span></li>
          <li>Video script / voiceover <span>10 credits each</span></li>
          <li>Logo concept <span>10 credits</span></li>
          <li>Auto captions <span>15 credits</span></li>
          <li>Background removal <span>20 credits</span></li>
          <li>Image upscaling <span>5 credits</span></li>
        </ul>
        <a class="subscription-topup-button" href="premium.html#pricing">Top Up Credits <span aria-hidden="true">→</span></a>
      </section>`;
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest(".subscription-credits-close")) modal.close();
    });
    document.body.append(modal);
    try {
      const cached = JSON.parse(localStorage.getItem(ACCOUNT_CACHE_KEY) || "null");
      if (cached) updateAccountExperience(cached);
    } catch (error) {
      console.error("Could not read the cached Saffron account summary.", error);
    }
    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-open-subscription]")) return;
      const current = document.getElementById("subscriptionCreditsModal");
      if (current && !current.open) current.showModal();
    });
  }

  function updateAccountExperience(profile) {
    if (!profile) return;
    const creditBalance = Number.isSafeInteger(Number(profile.aiCredits))
      ? Math.max(0, Number(profile.aiCredits))
      : Math.max(0, Number(profile.credits) || 0);
    const activePro = accountHasProPlan(profile);
    try {
      localStorage.setItem(ACCOUNT_CACHE_KEY, JSON.stringify({
        plan: activePro ? "pro" : "free",
        planExpiry: profile.planExpiry ? asDate(profile.planExpiry).toISOString() : null,
        aiCredits: creditBalance,
        unlockedTemplates: activePro
      }));
    } catch (error) {
      console.error("Could not cache the Saffron account summary.", error);
    }
    document.querySelectorAll(".nav-credit-badge").forEach((button) => {
      button.textContent = `${activePro ? "👑 PRO • " : ""}⚡ ${creditBalance.toLocaleString()} Credits`;
      button.title = "View Pro plan and AI credit usage";
    });
    document.querySelectorAll("option[data-pro-only-export]").forEach((option) => {
      option.disabled = !activePro;
      const select = option.closest("select");
      if (!activePro && select && select.value === option.value) select.value = "1080";
    });
    document.querySelectorAll("[data-template-paid='true']").forEach((card) => {
      const item = [...templateCards, ...paidAiTemplateCards].find((template) => template[0] === card.dataset.templateId);
      if (!item) return;
      const isUnlocked = card.tagName === "A";
      if (isUnlocked === activePro) return;
      const replacementTemplate = document.createElement("template");
      replacementTemplate.innerHTML = renderTemplateCard(item, activePro);
      const replacement = replacementTemplate.content.firstElementChild;
      replacement.hidden = card.hidden;
      card.replaceWith(replacement);
    });
    const modal = document.getElementById("subscriptionCreditsModal");
    if (!modal) return;
    modal.querySelector("[data-account-plan]").textContent = activePro ? "Saffron Pro" : "Free plan";
    modal.querySelector("[data-account-credits]").textContent = creditBalance.toLocaleString();
    const progress = modal.querySelector("[data-account-progress]");
    progress.value = Math.min(1000, creditBalance);
    progress.setAttribute("aria-valuetext", `${creditBalance} credits remaining`);
    const expiry = profile.planExpiry ? asDate(profile.planExpiry) : null;
    modal.querySelector("[data-account-expiry]").textContent = activePro
      ? (expiry && Number.isFinite(expiry.getTime()) ? `Active until ${expiry.toLocaleDateString()}` : "Active Pro pass")
      : "20 free trial credits included";
  }

  function initializeWorkflowTabs() {
    document.querySelectorAll(".workflow-tabs").forEach((tabList) => {
      const tabs = Array.from(tabList.querySelectorAll('[role="tab"][data-tab-target]'));
      const panels = tabs
        .map((tab) => document.getElementById(tab.dataset.tabTarget))
        .filter(Boolean);
      if (!tabs.length || !panels.length) return;

      const activate = (selectedTab, focus = false) => {
        tabs.forEach((tab) => {
          const selected = tab === selectedTab;
          tab.setAttribute("aria-selected", String(selected));
          tab.tabIndex = selected ? 0 : -1;
          if (selected) {
            const panel = document.getElementById(tab.dataset.tabTarget);
            if (panel) panel.hidden = false;
          }
        });
        panels.forEach((panel) => {
          if (panel.id !== selectedTab.dataset.tabTarget) panel.hidden = true;
        });
        if (focus) selectedTab.focus();
      };

      tabs.forEach((tab) => tab.addEventListener("click", () => activate(tab)));
      const requestedTab = new URLSearchParams(window.location.search).get("tab");
      const initialTab = tabs.find((tab) => tab.dataset.tabKey === requestedTab);
      if (initialTab) {
        activate(initialTab);
        initialTab.scrollIntoView({ block: "center" });
      }
      tabList.addEventListener("keydown", (event) => {
        const index = tabs.indexOf(document.activeElement);
        if (index < 0) return;
        let nextIndex = index;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[nextIndex], true);
      });
    });
  }

  function initializeSiteChrome() {
    const favicon = document.createElement("link");
    favicon.rel = "icon";
    favicon.type = "image/svg+xml";
    favicon.href = new URL("icons/saffron.svg", document.baseURI).href;
    document.head.append(favicon);
    const browserTheme = document.querySelector('meta[name="theme-color"]');
    if (browserTheme) browserTheme.content = "#F97316";

    document.querySelectorAll(".tool-grid .tool-card").forEach((card) => {
      if (card.querySelector(".tool-free-badge")) return;
      const badge = document.createElement("span");
      badge.className = "tool-free-badge";
      badge.textContent = "FREE";
      card.prepend(badge);
    });

    const navigation = document.getElementById("siteNavigation");
    if (navigation) {
      const currentPath = window.location.pathname.split("/").pop() || "index.html";
      const isHomepage = currentPath === "index.html";
      navigation.innerHTML = `
        <div class="site-nav-links">
          <details class="tools-dropdown products-dropdown">
            <summary>Products</summary>
            <div class="tools-menu products-mega-menu" aria-label="Saffron products">
              <button class="product-showcase-card product-app-coming-soon" type="button">
                <span class="product-preview product-preview-mobile" aria-hidden="true"><span class="phone-preview"><i></i><b></b><small></small></span></span>
                <strong>Saffron Mobile App <span class="product-card-badge product-coming-soon-badge">COMING SOON</span></strong><span>Photo &amp; Video Editor for Android</span>
              </button>
              <a class="product-showcase-card" href="pro-editor.html">
                <span class="product-preview product-preview-web" aria-hidden="true"><span class="desktop-preview"><i></i><b></b><small></small></span></span>
                <strong>Saffron Pro Editor <span class="product-free-badge">FREE</span></strong><span>Full timeline editing in your browser</span>
              </a>
              <a class="product-showcase-card" href="ai-tools.html">
                <span class="product-preview product-preview-ai" aria-hidden="true"><span>✧</span><i></i><i></i><i></i></span>
                <strong>AI Creator Workflow <span class="product-card-badge product-ai-tools-badge">AI TOOLS</span></strong><span>AI-powered tools for creators</span>
              </a>
              <a class="product-showcase-card" href="templates.html">
                <span class="product-preview product-preview-reels" aria-hidden="true"><span class="reel-preview"><i></i><b>▶</b></span></span>
                <strong>Quick Reels &amp; Ad Maker <span class="product-card-badge product-templates-badge">TEMPLATES</span></strong><span>Create social videos in seconds</span>
              </a>
            </div>
          </details>
          <details class="tools-dropdown premium-dropdown">
            <summary class="premium-nav-link">Premium <span aria-hidden="true">✨</span></summary>
            <div class="tools-menu premium-mega-menu" aria-label="Saffron Premium AI features">
              <div class="premium-menu-heading"><span class="premium-pro-badge">PRO AI</span><strong>Premium AI tools</strong><a href="premium.html#pricing">Plans &amp; pricing →</a></div>
              <div class="premium-feature-grid">${premiumFeatures.map(renderPremiumFeature).join("")}</div>
              <div class="premium-menu-cta"><div><strong>Unlock All AI Tools with Saffron Pro</strong><span>Premium workspaces for your next big idea.</span></div><a href="premium.html#pricing">Upgrade to Pro <span aria-hidden="true">→</span></a></div>
            </div>
          </details>
          <details class="tools-dropdown features-dropdown">
            <summary>Features</summary>
            <div class="tools-menu features-mega-menu" aria-label="Saffron features">
                <p class="features-menu-note">100% Free Browser Tools <span aria-hidden="true">•</span> No Watermark</p>
              <div class="features-menu-toolbar">
                <label class="features-menu-search-label" for="featureToolSearch">Search tools</label>
                  <input id="featureToolSearch" class="features-menu-search" type="search" placeholder="Search free tools (e.g. Trim, Captions, Crop)..." autocomplete="off">
              </div>
              ${featureGroups.map(renderFeatureColumn).join("")}
              <p class="features-menu-empty" role="status" hidden>No tools found.</p>
            </div>
          </details>
          <details class="tools-dropdown templates-dropdown">
            <summary>Templates</summary>
            <div class="tools-menu templates-mega-menu" aria-label="Saffron video templates">
                <div class="template-explorer template-explorer-menu" data-template-explorer></div>
            </div>
          </details>
          <a href="about.html">About</a>
          <a href="contact.html">Help Center</a>
        </div>
        <div class="site-nav-actions">
          <span class="nav-auth-status" role="status" aria-live="polite"></span>
          <a class="nav-login-cta" href="login.html">Login</a>
          <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme" title="Switch to dark theme">☾</button>
          <div class="nav-user-controls" hidden>
            <a class="nav-profile-cta" href="premium.html" aria-label="Account profile"><span class="nav-profile-icon" aria-hidden="true">●</span><span class="nav-profile-name">Account</span></a>
            <button class="nav-credit-badge" type="button" data-open-subscription>⚡ 0 Credits</button>
            <button class="nav-logout-cta" type="button">Logout</button>
          </div>
          ${isHomepage
            ? '<button class="nav-download-cta" type="button" data-open-waitlist>Join Waitlist</button>'
            : '<a class="nav-download-cta" href="index.html#download-app"><span aria-hidden="true">↓</span> Download App</a>'}
        </div>`;
      document.querySelectorAll("[data-template-explorer]").forEach(renderTemplateExplorer);
      navigation.querySelectorAll(".site-nav-links > a").forEach((link) => {
        const linkPath = new URL(link.href, window.location.href).pathname.split("/").pop();
        if (linkPath === currentPath) link.setAttribute("aria-current", "page");
      });
      if (currentPath === "templates.html") navigation.querySelector(".templates-dropdown").dataset.currentPage = "true";
      import("./site-auth.js")
        .then((authModule) => authModule.initializeSiteAuthNavigation())
        .catch((error) => {
          console.error("Saffron sign-in navigation could not initialize.", error);
          const loginLink = navigation.querySelector(".nav-login-cta");
          if (loginLink) loginLink.title = "Sign-in service could not load. Check the Firebase configuration and connection.";
        });
      const dropdowns = Array.from(navigation.querySelectorAll(".tools-dropdown"));
      const dropdownStates = new Map();
      const backdrop = document.createElement("div");
      backdrop.className = "dropdown-backdrop";
      backdrop.hidden = true;
      backdrop.setAttribute("aria-hidden", "true");
      document.body.append(backdrop);
      const syncBackdrop = () => {
        const isOpen = dropdowns.some((dropdown) => dropdown.open);
        const header = document.querySelector(".site-header");
        if (header) document.documentElement.style.setProperty("--clipcraft-header-height", `${header.getBoundingClientRect().bottom}px`);
        backdrop.hidden = !isOpen;
        document.body.classList.toggle("has-open-dropdown", isOpen);
      };
      const featureSearch = navigation.querySelector(".features-menu-search");
      if (featureSearch) {
        featureSearch.addEventListener("input", () => {
          const normalizeSearch = (value) => value.toLocaleLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
          const query = normalizeSearch(featureSearch.value).replace(/\bbg\b/g, "background");
          const terms = query.split(/\s+/).filter(Boolean);
          const columns = navigation.querySelectorAll(".feature-menu-column");
          let visibleCount = 0;
          columns.forEach((column) => {
            const links = Array.from(column.querySelectorAll("a"));
            let columnCount = 0;
            links.forEach((link) => {
              const searchable = normalizeSearch(link.textContent);
              const matches = !terms.length || terms.every((term) => {
                const singular = term.endsWith("ies") ? `${term.slice(0, -3)}y` : term.endsWith("s") ? term.slice(0, -1) : term;
                return searchable.includes(term) || searchable.includes(singular) || (term.startsWith("remov") && searchable.includes("remov"));
              });
              link.hidden = !matches;
              if (matches) columnCount += 1;
            });
            column.hidden = columnCount === 0;
            visibleCount += columnCount;
          });
          const emptyMessage = navigation.querySelector(".features-menu-empty");
          if (emptyMessage) emptyMessage.hidden = visibleCount > 0;
        });
      }
      backdrop.addEventListener("click", () => closeDropdowns());
      dropdowns.forEach((dropdown) => {
        const state = { pinned: false, timer: null };
        dropdownStates.set(dropdown, state);
        const menu = dropdown.querySelector(".tools-menu");
        const desktop = () => window.matchMedia("(min-width: 801px)").matches;
        const cancelHoverClose = () => {
          if (state.timer) window.clearTimeout(state.timer);
          state.timer = null;
        };
        const scheduleHoverClose = () => {
          cancelHoverClose();
          if (!desktop() || state.pinned) return;
          state.timer = window.setTimeout(() => {
            if (!dropdown.matches(":hover") && !dropdown.contains(document.activeElement)) dropdown.open = false;
          }, 220);
        };
        dropdown.addEventListener("pointerenter", (event) => {
          if (!desktop() || event.pointerType === "touch") return;
          cancelHoverClose();
          dropdown.open = true;
        });
        dropdown.addEventListener("pointerleave", scheduleHoverClose);
        if (menu) {
          menu.addEventListener("pointerenter", cancelHoverClose);
          menu.addEventListener("pointerleave", scheduleHoverClose);
        }
        dropdown.querySelector("summary").addEventListener("click", (event) => {
          if (!desktop()) return;
          event.preventDefault();
          state.pinned = !state.pinned;
          cancelHoverClose();
          dropdown.open = state.pinned;
        });
        dropdown.addEventListener("toggle", () => {
          if (dropdown.open) {
            dropdowns.forEach((other) => {
              if (other === dropdown) return;
              other.open = false;
              const otherState = dropdownStates.get(other);
              otherState.pinned = false;
              if (otherState.timer) window.clearTimeout(otherState.timer);
              otherState.timer = null;
            });
          } else {
            state.pinned = false;
          }
          syncBackdrop();
        });
      });
      const closeDropdowns = () => {
        dropdowns.forEach((dropdown) => {
          dropdown.open = false;
          const state = dropdownStates.get(dropdown);
          state.pinned = false;
          if (state.timer) window.clearTimeout(state.timer);
          state.timer = null;
        });
        syncBackdrop();
      };
      const getComingSoonModal = () => {
        let modal = document.getElementById("appComingSoonModal");
        if (modal) return modal;

        modal = document.createElement("dialog");
        modal.id = "appComingSoonModal";
        modal.className = "product-app-modal";
        modal.setAttribute("aria-labelledby", "appComingSoonHeading");
        modal.innerHTML = `
          <div class="product-app-modal-card">
            <button class="product-app-modal-close" type="button" data-close-product-modal aria-label="Close dialog">×</button>
            <span class="product-app-modal-icon" aria-hidden="true">✦</span>
            <span class="product-app-modal-eyebrow">SAFFRON APP</span>
            <h2 id="appComingSoonHeading">Coming Soon on Android &amp; Desktop</h2>
            <p>We’re working on a dedicated app experience. Until then, the Saffron web editor is ready to use in your browser.</p>
            <button class="product-app-modal-primary" type="button" data-close-product-modal>Keep creating on the web</button>
          </div>`;
        modal.addEventListener("click", (event) => {
          if (event.target === modal || event.target.closest("[data-close-product-modal]")) modal.close();
        });
        document.body.append(modal);
        return modal;
      };
      const mobileAppCard = navigation.querySelector(".product-app-coming-soon");
      if (mobileAppCard) {
        mobileAppCard.addEventListener("click", () => {
          closeDropdowns();
          const mobileToggle = document.getElementById("mobileNavToggle");
          if (mobileToggle) mobileToggle.checked = false;
          const modal = getComingSoonModal();
          if (!modal.open) modal.showModal();
        });
      }
      document.addEventListener("click", (event) => {
        const appCta = event.target.closest(".app-cta");
        if (!appCta) return;
        event.preventDefault();
        const modal = getComingSoonModal();
        if (!modal.open) modal.showModal();
      });
      window.addEventListener("resize", syncBackdrop);
      navigation.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          closeDropdowns();
          const mobileToggle = document.getElementById("mobileNavToggle");
          if (mobileToggle) mobileToggle.checked = false;
        });
      });
      document.addEventListener("click", (event) => {
        if (!navigation.contains(event.target)) closeDropdowns();
      });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const openDropdown = dropdowns.find((dropdown) => dropdown.open);
        if (openDropdown) {
          closeDropdowns();
          openDropdown.querySelector("summary").focus();
        }
      });
    }

    const footer = document.querySelector("footer");
    if (footer) {
      footer.classList.add("footer");
      footer.innerHTML = `
        <div class="wrap footer-inner">
          <div class="footer-brand-block">
            <a class="footer-brand" href="index.html#home" aria-label="Saffron home">
              <span class="footer-brand-mark" aria-hidden="true">S</span>
              <span class="footer-brand-name">Saffron</span>
            </a>
            <p class="footer-note">Creative tools for turning ideas into videos.</p>
          </div>
          <div class="footer-section">
            <h2 class="footer-heading">Explore</h2>
            <nav class="footer-links" aria-label="Explore Saffron">
              <a href="ai-tools.html">AI &amp; Media Tools</a>
              <a href="pro-editor.html">Video Editor</a>
              <a href="templates.html">Templates</a>
              <a href="about.html">About Us</a>
              <a href="contact.html">Contact</a>
              <a href="privacy.html">Privacy Policy</a>
              <a href="terms.html">Terms of Service</a>
            </nav>
          </div>
          <div class="footer-section">
            <h2 class="footer-heading">Share Saffron</h2>
            <nav class="footer-social" aria-label="Share Saffron">
              <a data-social-share="facebook" href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Share Saffron on Facebook">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8z"/></svg>
                <span>Facebook</span>
              </a>
              <a data-social-share="x" href="https://x.com/" target="_blank" rel="noopener noreferrer" aria-label="Share Saffron on X">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.6 22H2.4l7.3-8.5L1.8 2h6.5l4.4 6.9zm-1.1 18h1.7L7.3 3.9H5.5z"/></svg>
                <span>X</span>
              </a>
              <a data-social-share="linkedin" href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" aria-label="Share Saffron on LinkedIn">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 8.3a2 2 0 1 0 0-4 2 2 0 0 0 0 4M3.5 9.8h3.4V21H3.5zm5.5 0h3.2v1.5h.1a3.5 3.5 0 0 1 3.2-1.8c3.4 0 4 2.2 4 5.1V21h-3.4v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>
                <span>LinkedIn</span>
              </a>
              <a data-social-share="whatsapp" href="https://www.whatsapp.com/" target="_blank" rel="noopener noreferrer" aria-label="Share Saffron on WhatsApp">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a9.7 9.7 0 0 0-8.3 14.8L2.4 22l5.3-1.4A9.8 9.8 0 1 0 12 2m0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 19.8m4.4-6c-.2-.1-1.4-.7-1.6-.7s-.4-.1-.5.1-.6.7-.7.9-.3.2-.5.1a6.5 6.5 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.4l.4-.5.2-.4c.1-.2 0-.3 0-.5l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3s-.9.9-.9 2.1.9 2.4 1 2.6a9.3 9.3 0 0 0 3.6 3.2c.5.2.9.4 1.2.5.5.2.9.2 1.3.1.4-.1 1.4-.6 1.6-1.1s.2-1 .2-1.1-.2-.2-.4-.3"/></svg>
                <span>WhatsApp</span>
              </a>
            </nav>
          </div>
          <div class="footer-bottom">
            <p>© <span id="year"></span> Saffron. Simple tools, with privacy in mind.</p>
            <a href="contact.html">Need help?</a>
          </div>
        </div>`;
      const year = footer.querySelector("#year");
      if (year) year.textContent = String(new Date().getFullYear());
    }
    initializeAccountModal();
  }

  window.ClipCraftStorage = {
    openDatabase,
    readRecord,
    readAllRecords,
    writeRecord,
    deleteRecord,
    saveTransfer,
    getRecentProjects,
    saveRecentProject,
    removeRecentProject
  };
  window.ClipCraftAI = {
    getGeminiApiKey,
    saveGeminiApiKey,
    clearGeminiApiKey,
    generateContent: generateGeminiContent,
    generateSpeech: generateGeminiSpeech
  };
  window.ClipCraftTheme = { readTheme, applyTheme };
  window.ClipCraftSite = { updateAccountExperience, accountHasProPlan, aiCreditCosts: AI_CREDIT_COSTS };
  applyTheme(readTheme());
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initializeSiteChrome();
      initializeTheme();
      initializeWorkflowTabs();
    }, { once: true });
  } else {
    initializeSiteChrome();
    initializeTheme();
    initializeWorkflowTabs();
  }
  window.addEventListener("pagehide", () => {
    if (database) database.close();
    database = null;
    databasePromise = null;
  });
})();
