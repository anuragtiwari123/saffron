import { firebaseConfigured, getCurrentUser, getUserProfile } from "./firebase-client.js";
import { beginAIGeneration, completeAIGeneration, getAICreditCost } from "./ai-service.js";

(() => {
  const premiumToolIds = new Set([
    "ai-design-logo-generator",
    "ai-inpainting",
    "ai-avatar",
    "remove-background",
    "ai-people-remover",
    "ai-text-remover",
    "image-upscaler"
  ]);
  const tools = [
    { id: "ai-image-generator", title: "AI Image Generator", icon: "✧", group: "ai", badge: "FREE", description: "Generate an image from your prompt and add it directly to the video timeline.", kind: "pollinations-image", optional: true, fields: [{ id: "prompt", label: "Describe your image", type: "textarea", placeholder: "A quiet mountain lake at sunrise, soft film grain…" }, { id: "style", label: "Visual style", type: "select", options: ["Cinematic", "Anime", "3D Render", "Realistic"] }, { id: "ratio", label: "Aspect ratio", type: "select", options: ["9:16 Portrait", "16:9 Landscape", "1:1 Square"] }] },
    { id: "ai-video-generator", title: "AI Video Concept & Script", icon: "▶", group: "ai", badge: "FREE", description: "Generate a structured video concept and scene-by-scene script with Gemini, then add title cards to the Overlay track.", kind: "gemini-script", fields: [{ id: "prompt", label: "Video topic or concept", type: "textarea", placeholder: "A short, uplifting video about restoring a neighborhood garden…" }, { id: "duration", label: "Approximate duration", type: "select", options: ["15 seconds", "30 seconds", "60 seconds", "90 seconds"] }, { id: "style", label: "Visual style", type: "select", options: ["Cinematic", "Documentary", "Warm and personal", "Fast-paced social"] }] },
    { id: "ai-avatar", title: "AI Image & Avatar Generator", icon: "◉", group: "ai", badge: "PRO", description: "Generate a portrait or avatar image from your prompt and add it to the video timeline.", kind: "pollinations-image", optional: true, fields: [{ id: "prompt", label: "Describe your image or avatar", type: "textarea", placeholder: "A friendly presenter in a bright studio…" }, { id: "style", label: "Visual style", type: "select", options: ["Cinematic", "Anime", "3D Render", "Realistic"] }, { id: "ratio", label: "Aspect ratio", type: "select", options: ["9:16 Portrait", "16:9 Landscape", "1:1 Square"] }] },
    { id: "ai-design-logo-generator", title: "AI Design & Logo Generator", icon: "◈", group: "ai", badge: "PRO", description: "Create an editable logo concept from your brand name and chosen style.", kind: "logo", upload: "image", accept: "image/*", optional: true, fields: [{ id: "brand", label: "Brand name", type: "text", placeholder: "Your brand" }, { id: "style", label: "Logo style", type: "select", options: ["Modern", "Playful", "Elegant", "Geometric"] }] },
    { id: "ai-voice-generator", title: "AI Voice Generator", icon: "◖", group: "ai", badge: "FREE", description: "Preview speech locally with browser voices and generate an audio voiceover clip with Gemini.", kind: "voice", optional: true, fields: [{ id: "text", label: "Text to speak", type: "textarea", placeholder: "Type or paste your voiceover script…" }, { id: "language", label: "Speech language", type: "select", options: ["English", "Hindi", "Spanish", "French", "Japanese"] }, { id: "voice", label: "Gemini voice", type: "select", options: ["Aoede", "Charon", "Fenrir", "Kore", "Puck"] }, { id: "pitch", label: "Pitch", type: "range", min: 0.5, max: 2, step: 0.1, value: 1, unit: "×" }, { id: "rate", label: "Speed", type: "range", min: 0.5, max: 2, step: 0.1, value: 1, unit: "×" }] },
    { id: "auto-caption-generator", title: "Auto Caption & Transcribe Video to Text", icon: "≋", group: "ai", badge: "FREE", description: "Transcribe uploaded audio or video with Gemini, or capture live microphone speech with Web Speech. Add timed captions to the Overlay track.", kind: "captions", upload: "video/audio", accept: "video/*,audio/*", optional: true, fields: [{ id: "language", label: "Transcription language", type: "select", options: ["auto", "en", "hi"] }] },
    { id: "ai-inpainting", title: "Inpainting Mask Prep", icon: "✎", group: "ai", badge: "PRO", description: "Paint and export a black-and-white mask for a compatible inpainting service.", kind: "mask", maskTool: "inpainting", upload: "image", accept: "image/*", fields: [{ id: "prompt", label: "What should replace the masked area?", type: "text", placeholder: "A patch of green grass" }, { id: "style", label: "Visual style", type: "select", options: ["Cinematic", "Anime", "3D Render", "Realistic"] }, { id: "ratio", label: "Aspect ratio", type: "select", options: ["16:9 Landscape", "9:16 Portrait", "1:1 Square"] }, { id: "brush", label: "Brush size", type: "range", min: 8, max: 100, value: 32 }] },
    { id: "ai-people-remover", title: "People Removal Mask", icon: "◎", group: "ai", badge: "PRO", description: "Mark people in an image and export a mask for a compatible cleanup service.", kind: "mask", maskTool: "people", upload: "image", accept: "image/*", fields: [{ id: "brush", label: "Brush size", type: "range", min: 8, max: 100, value: 32 }] },
    { id: "ai-text-remover", title: "Text Removal Mask", icon: "T", group: "ai", badge: "PRO", description: "Mark unwanted text and export a mask for a compatible cleanup service.", kind: "mask", maskTool: "text", upload: "image", accept: "image/*", fields: [{ id: "brush", label: "Brush size", min: 8, max: 100, value: 32, type: "range" }] },
    { id: "remove-background", title: "Remove Background & Portrait Blur", icon: "▧", group: "media", badge: "PRO", description: "Segment a foreground in your browser with MediaPipe and export PNG or WebM.", kind: "background", upload: "image/video", accept: "image/*,video/*", fields: [{ id: "backgroundMode", label: "Background", type: "select", options: ["Transparent Background", "Blur Background", "Custom Color Background", "Custom Image Background"] }, { id: "backgroundColor", label: "Custom background color", type: "color", value: "#4F46E5" }, { id: "edgeSmoothing", label: "Edge smoothing", type: "range", min: 0, max: 12, value: 3 }] },
    { id: "image-upscaler", title: "4K AI Image Upscaler", icon: "⤢", group: "media", badge: "PRO", description: "Resize an image up to 4× locally and compare before and after.", kind: "upscale", upload: "image", accept: "image/*", fields: [{ id: "scale", label: "Scale factor", type: "select", options: ["2x", "4x"] }, { id: "style", label: "Visual style", type: "select", options: ["Cinematic", "Anime", "3D Render", "Realistic"] }, { id: "ratio", label: "Aspect ratio", type: "select", options: ["16:9 Landscape", "9:16 Portrait", "1:1 Square"] }] },
    { id: "meme-maker", title: "Meme Maker", icon: "▤", group: "media", badge: "No watermark", description: "Add custom top and bottom captions, then download your meme.", kind: "meme", upload: "image", accept: "image/*", fields: [{ id: "topText", label: "Top caption", type: "text", placeholder: "WHEN THE EXPORT FINALLY FINISHES" }, { id: "bottomText", label: "Bottom caption", type: "text", placeholder: "AND THE AUDIO IS IN SYNC" }, { id: "fontSize", label: "Caption size", type: "range", min: 18, max: 72, value: 38 }, { id: "fontColor", label: "Font color", type: "color", value: "#ffffff" }] },
    { id: "compress-video", title: "Compress Video", icon: "▱", group: "media", badge: "FREE", description: "Compress a video locally with an adjustable quality preset.", kind: "video-export", operation: "compress", upload: "video", accept: "video/*", fields: [{ id: "quality", label: "Compression quality", type: "select", options: ["Smaller file", "Balanced", "Higher quality"] }] },
    { id: "convert-video-mp4", title: "Convert Video to MP4", icon: "⇄", group: "media", badge: "FREE", description: "Convert a video to MP4 and download the result.", kind: "video-export", operation: "convert", upload: "video", accept: "video/*", fields: [{ id: "quality", label: "MP4 quality", type: "select", options: ["Smaller file", "Balanced", "Higher quality"] }] }
  ];

  const toolGuides = {
    "ai-image-generator": ["Write your image prompt", "Choose a visual style and ratio", "Generate and add the image to your timeline"],
    "ai-video-generator": ["Describe the video topic", "Choose duration and visual style", "Generate the script and add scene title cards"],
    "ai-design-logo-generator": ["Enter your brand name", "Choose a logo style", "Preview and download the editable SVG"],
    "ai-voice-generator": ["Type your voiceover script", "Choose a Gemini voice, language, pitch, and speed", "Preview locally or generate audio for the timeline"],
    "auto-caption-generator": ["Upload media for Gemini transcription or record speech", "Edit timed caption segments", "Preview karaoke styling and add cues to the Overlay track"],
    "ai-avatar": ["Describe an avatar", "Choose a style and canvas ratio", "Generate and add the image to your timeline"],
    "ai-inpainting": ["Upload an image", "Paint the area to replace", "Download the black-and-white mask"],
    "ai-people-remover": ["Upload a photo", "Paint over the people", "Download the black-and-white mask"],
    "ai-text-remover": ["Upload an image", "Paint over the text", "Download the black-and-white mask"],
    "remove-background": ["Upload an image or video", "Choose a background mode and edge smoothing", "Compare and export PNG or recorded WebM"],
    "image-upscaler": ["Upload an image", "Choose a 2× or 4× canvas resize", "Compare and download the PNG"],
    "meme-maker": ["Upload an image", "Add captions and adjust the style", "Preview and download your meme"],
    "compress-video": ["Upload a video", "Choose a quality preset", "Compress and download the MP4"],
    "convert-video-mp4": ["Upload a video", "Choose the output quality", "Convert and download the MP4"]
  };
  const toolGuideDetails = {
    "ai-image-generator": "Image generation uses Pollinations without a key. Anonymous access is rate-limited and may be temporarily unavailable.",
    "ai-video-generator": "Gemini returns a structured scene list with titles and approximate timings.",
    "ai-design-logo-generator": "Select the logo look that best fits your brand.",
    "ai-voice-generator": "Web Speech provides local playback; Gemini generates a downloadable audio clip.",
    "auto-caption-generator": "Gemini can transcribe an uploaded audio/video file. Web Speech Recognition remains available for microphone input.",
    "ai-avatar": "Pollinations generates this image without a key; anonymous generation is rate-limited.",
    "ai-inpainting": "White pixels mark areas to replace; black pixels are preserved. This exports a mask only and does not generate replacement pixels.",
    "ai-people-remover": "White pixels mark people; black pixels are preserved. This exports a mask only and does not remove people.",
    "ai-text-remover": "White pixels mark text; black pixels are preserved. This exports a mask only and does not remove text.",
    "remove-background": "Choose transparent, blur, or custom background output.",
    "image-upscaler": "Browser resampling enlarges pixels; it does not invent AI detail.",
    "meme-maker": "Edit your captions and adjust font size and color.",
    "compress-video": "Choose a quality setting for your compressed video.",
    "convert-video-mp4": "Choose the quality for your MP4 export."
  };

  const $ = (id) => document.getElementById(id);
  const fields = $("toolFields");
  const extras = $("toolExtras");
  const dropArea = $("dropArea");
  const fileInput = $("toolFile");
  const preview = $("previewContent");
  const form = $("toolForm");
  let activeTool = null;
  let selectedFile = null;
  let sourceUrl = null;
  let outputUrl = null;
  let previewUrl = null;
  let outputName = "";
  let outputBlob = null;
  let timelineTransfer = null;
  let maskCanvas = null;
  let maskContext = null;
  let maskSelectionCanvas = null;
  let maskSelectionContext = null;
  let painting = false;
  let speechUtterance = null;
  let speechVoicesListenerInstalled = false;
  let captionCues = [];
  let captionMedia = null;
  let captionCanvas = null;
  let captionAnimation = null;
  let captionRecognition = null;
  let captionRecordingStartedAt = 0;
  let captionLastCueEnd = 0;
  let backgroundSegmenter = null;
  let backgroundVideo = null;
  let backgroundCanvas = null;
  let backgroundSource = null;
  let customBackgroundImage = null;
  let customBackgroundUrl = null;
  let backgroundRecording = null;
  let backgroundChunks = [];
  let backgroundFramePending = false;

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const slugify = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "clipcraft";

  function setStatus(message, isError = false) {
    $("toolStatus").textContent = message;
    $("toolStatus").style.color = isError ? "#ff9d9d" : "";
  }

  function showPremiumModal(message, signedIn) {
    $("premiumModalMessage").textContent = message;
    $("premiumModalLogin").hidden = signedIn;
    const modal = $("premiumUpgradeModal");
    if (!modal.open) modal.showModal();
  }

  function showGeminiKeyModal() {
    const modal = $("geminiKeyModal");
    try {
      $("geminiApiKeyInput").value = window.ClipCraftAI.getGeminiApiKey();
      $("geminiApiKeyInput").type = "password";
      $("toggleGeminiKeyVisibility").textContent = "Show";
      $("toggleGeminiKeyVisibility").setAttribute("aria-pressed", "false");
    } catch (error) {
      setStatus(`Could not read the saved Gemini API key: ${error.message || String(error)}`, true);
    }
    if (!modal.open) modal.showModal();
    $("geminiApiKeyInput").focus();
  }

  function ensureGeminiApiKey() {
    try {
      window.ClipCraftAI.getGeminiApiKey();
      return true;
    } catch (error) {
      setStatus(`Could not read the Gemini API key: ${error.message || String(error)}`, true);
      return false;
    }
  }

  async function hasPremiumAccess(tool) {
    if (!premiumToolIds.has(tool.id)) return true;
    if (!firebaseConfigured) {
      showPremiumModal("Firebase sign-in is not configured yet. Configure Firebase before you can verify Premium access.", false);
      setStatus("Premium access could not be checked because Firebase is not configured.", true);
      return false;
    }

    try {
      const user = await getCurrentUser();
      if (!user) {
        showPremiumModal("Sign in and purchase a Premium plan to run this AI workspace.", false);
        setStatus("Sign in is required for this Premium AI tool.", true);
        return false;
      }
      const profile = await getUserProfile(user);
      if (profile && window.ClipCraftSite?.accountHasProPlan(profile)) return true;
      showPremiumModal("Your account does not have Premium access yet. Choose a plan to unlock this AI workspace.", true);
      setStatus("Saffron Premium is required to run this AI tool.", true);
      return false;
    } catch (error) {
      showPremiumModal("We could not verify your account right now. Please try again after checking your connection.", true);
      setStatus(`Premium access check failed: ${error.message || String(error)}`, true);
      return false;
    }
  }

  function setPreviewMessage(title, message) {
    preview.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "preview-empty";
    const symbol = document.createElement("span");
    symbol.textContent = "✳";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const copy = document.createElement("p");
    copy.textContent = message;
    empty.append(symbol, heading, copy);
    preview.append(empty);
  }

  function renderField(field) {
    const wrapper = document.createElement("div");
    wrapper.className = "ai-field";
    const label = document.createElement("label");
    label.htmlFor = `field-${field.id}`;
    label.textContent = field.label;
    let control;
    if (field.type === "select") {
      control = document.createElement("select");
      field.options.forEach((value) => {
        const option = document.createElement("option");
        option.value = value.toLowerCase().startsWith("16:9") ? "16:9" : value.toLowerCase().startsWith("9:16") ? "9:16" : value.toLowerCase().startsWith("1:1") ? "1:1" : value;
        option.textContent = value === "auto" ? "Auto detect" : value === "en" ? "English" : value === "hi" ? "Hindi" : value;
        control.append(option);
      });
    } else {
      control = document.createElement(field.type === "textarea" ? "textarea" : "input");
      if (field.type !== "textarea") control.type = field.type;
      if (field.placeholder) control.placeholder = field.placeholder;
      if (field.min !== undefined) control.min = field.min;
      if (field.max !== undefined) control.max = field.max;
      if (field.step !== undefined) control.step = field.step;
      if (field.value !== undefined) control.value = field.value;
    }
    control.id = `field-${field.id}`;
    control.name = field.id;
    if (field.type === "range") {
      const readout = document.createElement("span");
      readout.className = "field-hint";
      readout.textContent = `${control.value}${field.unit || "px"}`;
      control.addEventListener("input", () => { readout.textContent = `${control.value}${field.unit || "px"}`; });
      wrapper.append(label, control, readout);
    } else {
      wrapper.append(label, control);
    }
    return wrapper;
  }

  function addCanvasExtras() {
    const toolbar = document.createElement("div");
    toolbar.className = "workspace-actions";
    toolbar.style.marginTop = "15px";
    toolbar.innerHTML = '<button class="ai-button ai-button-quiet" id="clearMask" type="button">Clear mask</button>';
    extras.append(toolbar);
    $("clearMask").addEventListener("click", () => {
      if (!maskCanvas) return;
      drawMaskImage();
      setStatus("Mask cleared. Paint over the area you want to select.");
    });
  }

  function addCaptionExtras() {
    const toolbar = document.createElement("div");
    toolbar.className = "workspace-actions";
    toolbar.innerHTML = `
      <label class="ai-field-label" for="captionStyle">Karaoke style</label>
      <select id="captionStyle" class="caption-style-select">
        <option value="hormozi">Hormozi Bold Yellow</option>
        <option value="neon">Neon Glow</option>
        <option value="minimal">Minimal White Box</option>
      </select>
      <div class="caption-actions">
        <button class="ai-button ai-button-quiet" id="startCaptionRecognition" type="button">● Transcribe microphone</button>
        <button class="ai-button ai-button-quiet" id="stopCaptionRecognition" type="button" disabled>Stop</button>
        <button class="ai-button ai-button-quiet" id="addCaptionCue" type="button">＋ Add cue at playhead</button>
        <button class="ai-button ai-button-quiet" id="copyTranscript" type="button" disabled>Copy transcript</button>
      </div>
      <p class="caption-limit-note">Gemini can transcribe uploaded audio/video up to 20 MB. Live microphone transcription uses Web Speech and may be processed by your browser's speech provider.</p>
      <div class="caption-segment-list" id="captionSegmentList" aria-live="polite"></div>`;
    extras.append(toolbar);
    $("startCaptionRecognition").addEventListener("click", startCaptionRecognition);
    $("stopCaptionRecognition").addEventListener("click", stopCaptionRecognition);
    $("addCaptionCue").addEventListener("click", () => addCaptionCue("Edit this caption", captionMedia?.currentTime || 0, (captionMedia?.currentTime || 0) + 2));
    $("copyTranscript").addEventListener("click", copyCaptionTranscript);
    $("captionStyle").addEventListener("change", drawCaptionFrame);
    renderCaptionSegments();
  }

  function addBackgroundExtras() {
    const controls = document.createElement("div");
    controls.className = "workspace-actions";
    controls.innerHTML = `
      <label class="ai-field" for="customBackgroundFile"><span class="ai-field-label">Custom background image (optional)</span><input id="customBackgroundFile" type="file" accept="image/*"></label>
      <button class="ai-button ai-button-quiet" id="recordBackgroundButton" type="button" hidden>● Record processed WebM</button>`;
    extras.append(controls);
    $("customBackgroundFile").addEventListener("change", () => {
      const file = $("customBackgroundFile").files[0];
      if (!file) return;
      if (customBackgroundUrl) URL.revokeObjectURL(customBackgroundUrl);
      customBackgroundUrl = URL.createObjectURL(file);
      loadImage(customBackgroundUrl).then((image) => {
        customBackgroundImage = image;
        setStatus("Custom image background loaded. Replay the video to render it.");
      }).catch((error) => setStatus(error.message || String(error), true));
    });
    $("recordBackgroundButton").addEventListener("click", toggleBackgroundRecording);
  }

  function addVoiceExtras() {
    const controls = document.createElement("div");
    controls.className = "workspace-actions";
    controls.style.marginTop = "15px";
    controls.innerHTML = `
      <label class="ai-field" for="browserSpeechVoice">
        <span class="ai-field-label">Browser preview voice</span>
        <select id="browserSpeechVoice"></select>
      </label>
      <button class="ai-button ai-button-quiet" id="voicePreview" type="button">▶ Preview locally</button>`;
    extras.append(controls);
    populateBrowserVoiceOptions();
    if ("speechSynthesis" in window && !speechVoicesListenerInstalled) {
      window.speechSynthesis.addEventListener("voiceschanged", populateBrowserVoiceOptions);
      speechVoicesListenerInstalled = true;
    }
    $("voicePreview").addEventListener("click", playVoicePreview);
  }

  function populateBrowserVoiceOptions() {
    const select = $("browserSpeechVoice");
    if (!select || !("speechSynthesis" in window)) return;
    const selectedName = select.value;
    select.replaceChildren(new Option("System default", ""));
    window.speechSynthesis.getVoices().forEach((voice) => {
      select.add(new Option(`${voice.name} · ${voice.lang}`, voice.name));
    });
    if (selectedName && Array.from(select.options).some((option) => option.value === selectedName)) {
      select.value = selectedName;
    }
  }

  function setupTool(tool) {
    if (backgroundVideo && !backgroundVideo.paused) backgroundVideo.pause();
    if (backgroundRecording && backgroundRecording.state === "recording") backgroundRecording.stop();
    activeTool = tool;
    selectedFile = null;
    fileInput.value = "";
    outputBlob = null;
    outputName = "";
    timelineTransfer = null;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    sourceUrl = null;
    outputUrl = null;
    previewUrl = null;
    maskCanvas = null;
    maskContext = null;
    maskSelectionCanvas = null;
    maskSelectionContext = null;
    captionCues = [];
    captionLastCueEnd = 0;
    captionMedia = null;
    captionCanvas = null;
    if (captionAnimation) cancelAnimationFrame(captionAnimation);
    captionAnimation = null;
    if (captionRecognition) {
      captionRecognition.onend = null;
      try { captionRecognition.stop(); } catch (error) { console.warn("Could not stop caption recognition:", error); }
      captionRecognition = null;
    }
    backgroundVideo = null;
    backgroundCanvas = null;
    backgroundSource = null;
    customBackgroundImage = null;
    if (customBackgroundUrl) URL.revokeObjectURL(customBackgroundUrl);
    customBackgroundUrl = null;
    backgroundRecording = null;
    backgroundChunks = [];
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    $("dashboard").hidden = true;
    document.querySelectorAll(".ai-category").forEach((section) => { section.hidden = false; });
    const workspaceDialog = $("toolWorkspace");
    workspaceDialog.hidden = false;
    if (!workspaceDialog.open) workspaceDialog.showModal();
    $("workspaceCategory").textContent = tool.group === "ai" ? "AI FEATURE" : "IMAGE & VIDEO TOOL";
    $("workspaceTitle").textContent = tool.title;
    $("workspaceDescription").textContent = tool.description;
    document.title = `${tool.title} — Saffron`;
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) metaDescription.content = `Use ${tool.title} online with Saffron. ${tool.description}`;
    $("toolGuideHeading").textContent = `How to use ${tool.title}`;
    $("toolGuideDescription").textContent = `${tool.description} Follow these steps to prepare and save your result.`;
    const steps = $("toolGuideSteps");
    steps.replaceChildren(...toolGuides[tool.id].map((title, index) => {
      const article = document.createElement("article");
      article.className = "workspace-guide-step";
      const stepHeading = document.createElement("h3");
      stepHeading.textContent = `${index + 1}. ${title}`;
      const copy = document.createElement("p");
      copy.textContent = index === 0
        ? ["image-prompt", "video-prompt", "avatar", "logo", "voice", "pollinations-image", "gemini-script"].includes(tool.kind)
          ? `Enter the ${tool.kind === "logo" ? "brand details" : tool.kind === "voice" ? "text to speak" : tool.kind === "gemini-script" ? "video topic" : "prompt"} requested above.`
          : `Upload the ${tool.upload || "media"} file requested in the workspace above.`
        : index === 1
          ? toolGuideDetails[tool.id]
          : `Select “${runLabel(tool)}”, then “${downloadLabel(tool)}” to save your result.`;
      article.append(stepHeading, copy);
      return article;
    }));
    $("workspaceNotice").textContent = noticeFor(tool);
    const creditCost = getAICreditCost(tool.id);
    $("workspaceCreditCost").textContent = premiumToolIds.has(tool.id)
      ? `PRO • Active Pro plan required${creditCost ? ` · ${creditCost} credits per successful generation` : ""}.`
      : creditCost
        ? `AI • ${creditCost} credits charged only after a successful generation.`
        : "FREE • No Saffron credits are used.";
    $("runButtonLabel").textContent = runLabel(tool);
    $("downloadResult").disabled = true;
    $("downloadResult").textContent = downloadLabel(tool);
    $("sendToTimelineButton").hidden = true;
    $("progressPanel").hidden = true;
    $("previewTag").textContent = "READY";
    $("previewHint").textContent = previewHint(tool);
    $("dropFileName").textContent = tool.upload ? `Drop or choose an ${tool.upload} file` : "File upload is optional for this tool";
    fileInput.accept = tool.accept || "";
    fileInput.required = false;
    dropArea.hidden = !tool.upload;
    fields.replaceChildren(...(tool.fields || []).map(renderField));
    extras.replaceChildren();
    if (tool.kind === "mask") addCanvasExtras();
    if (tool.kind === "captions") addCaptionExtras();
    if (tool.kind === "background") addBackgroundExtras();
    if (tool.kind === "voice") addVoiceExtras();
    setPreviewMessage("Your canvas is ready", "Choose an input or describe what you want to make.");
    setStatus("");
    updateFileInput();
  }

  function noticeFor(tool) {
    if (tool.kind === "captions") return "Gemini transcribes the selected media file after you save an API key. Live microphone recognition uses your browser's Web Speech provider.";
    if (tool.kind === "gemini-script") return "Gemini uses the topic, duration, and style to create a structured scene list. Prompts are sent to Google.";
    if (tool.kind === "pollinations-image") return "Generates images through Pollinations without a key. The prompt is sent to the image service; browser or service availability may vary.";
    if (tool.kind === "background") return "MediaPipe Selfie Segmentation runs in this browser. Its model files load from jsDelivr; no file is sent to Saffron.";
    if (tool.kind === "video-export") return "Your video is processed on this device. The first export needs an internet connection to load the video editor.";
    if (tool.kind === "mask") return "Paint a mask locally. White areas are marked for replacement and black areas are preserved; no image is uploaded or generated.";
    if (tool.kind === "upscale") return "Uses high-quality browser resampling only; this is not AI detail reconstruction.";
    if (tool.kind === "voice") return "Browser speech synthesis previews locally without a key. Creating an audio file sends text to Google Gemini.";
    if (tool.kind === "logo") return "Create a simple, editable SVG logo concept with your brand name and chosen style.";
    return "Processed in your browser. Your selected image is not uploaded.";
  }

  function previewHint(tool) {
    if (tool.kind === "captions") return "Gemini receives uploaded media for transcription; Web Speech may use your browser's speech provider.";
    if (tool.kind === "background") return "Your media is processed in this browser; the segmentation model loads from jsDelivr.";
    if (tool.kind === "gemini-script" || tool.kind === "voice") return "Your text is sent to Google Gemini only when you generate a result.";
    if (tool.kind === "pollinations-image") return "Your prompt is sent to Pollinations for image generation.";
    if (tool.kind === "video-export") return "Processed locally with FFmpeg.wasm.";
    return "Your files stay on this device unless you connect an API.";
  }

  function runLabel(tool) {
    return ({
      captions: "Transcribe / prepare captions",
      "pollinations-image": "Generate image",
      "gemini-script": "Generate video script",
      background: "Remove background",
      upscale: "Upscale image",
      meme: "Create meme",
      "video-export": tool.operation === "compress" ? "Compress video" : "Convert to MP4",
      mask: "Export mask preview",
      voice: "Generate audio clip",
      "video-prompt": "Create video brief",
      "image-prompt": "Prepare image prompt",
      logo: "Create logo concept"
    })[tool.kind] || "Create preview";
  }

  function downloadLabel(tool) {
    if (tool.kind === "captions") return "Download SRT captions";
    if (tool.kind === "voice") return "Download voiceover (.wav)";
    if (tool.kind === "gemini-script") return "Download script (.json)";
    if (tool.kind === "mask") return "Download mask preview";
    if (tool.kind === "video-prompt") return "Download video brief (.txt)";
    if (tool.kind === "video-export") return "Download video";
    if (tool.kind === "avatar" || tool.kind === "image-prompt" || tool.kind === "video-prompt") return "Download prompt brief (.txt)";
    if (tool.kind === "logo") return "Download SVG concept";
    return "Download result";
  }

  function updateFileInput() {
    $("dropFileName").textContent = selectedFile ? `${selectedFile.name} · ${formatBytes(selectedFile.size)}` : activeTool && activeTool.upload ? `Drop or choose an ${activeTool.upload} file` : "File upload is optional for this tool";
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function setFile(file) {
    if (!activeTool || !file) return;
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    const isAudio = file.type.startsWith("audio/");
    if (activeTool.upload === "video" && !isVideo) return setStatus("Choose a video file.", true);
    if (activeTool.upload === "image" && !isImage) return setStatus("Choose an image file.", true);
    if (activeTool.upload === "video/audio" && !isVideo && !isAudio) return setStatus("Choose a video or audio file.", true);
    if (activeTool.upload === "image/video" && !isImage && !isVideo) return setStatus("Choose an image or video file.", true);
    selectedFile = file;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    if (activeTool.kind === "captions") {
      captionCues = [];
      captionLastCueEnd = 0;
    }
    outputBlob = null;
    outputName = "";
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = null;
    $("downloadResult").disabled = true;
    $("sendToTimelineButton").hidden = true;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl = URL.createObjectURL(file);
    updateFileInput();
    $("downloadResult").disabled = true;
    if (activeTool.kind === "mask") {
      renderMaskCanvas();
    } else if (activeTool.kind === "captions") {
      renderCaptionMedia(file);
    } else if (isVideo) {
      const video = document.createElement("video");
      video.src = sourceUrl;
      video.controls = true;
      video.playsInline = true;
      preview.replaceChildren(video);
    } else if (isImage) {
      const image = document.createElement("img");
      image.src = sourceUrl;
      image.alt = `Preview of ${file.name}`;
      preview.replaceChildren(image);
    } else if (isAudio) {
      const audio = document.createElement("audio");
      audio.src = sourceUrl;
      audio.controls = true;
      preview.replaceChildren(audio);
    }
    $("previewTag").textContent = "INPUT LOADED";
    setStatus("File ready. Run the tool to create an export.");
  }

  function progressStart(label) {
    $("progressPanel").hidden = false;
    $("progressLabel").textContent = label;
    $("toolProgress").removeAttribute("value");
    $("progressPercent").textContent = "Working…";
    $("runTool").disabled = true;
    $("downloadResult").disabled = true;
    $("previewTag").textContent = "WORKING";
  }

  function progressUpdate(value, label) {
    const percent = Math.max(0, Math.min(100, Math.round(value)));
    $("toolProgress").value = percent;
    $("progressPercent").textContent = `${percent}%`;
    if (label) $("progressLabel").textContent = label;
  }

  function progressFinish() {
    progressUpdate(100, "Export ready");
    $("runTool").disabled = false;
    $("previewTag").textContent = "READY";
    window.setTimeout(() => { $("progressPanel").hidden = true; }, 900);
  }

  async function simulateProgress(label) {
    progressStart(label);
    for (let percent = 24; percent <= 88; percent += 32) {
      await new Promise((resolve) => window.setTimeout(resolve, 120));
      progressUpdate(percent);
    }
  }

  function setOutput(blob, name, transfer = null) {
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputBlob = blob;
    outputName = name;
    timelineTransfer = transfer;
    outputUrl = URL.createObjectURL(blob);
    $("downloadResult").disabled = false;
    const insertButton = $("sendToTimelineButton");
    if (insertButton) {
      insertButton.hidden = !timelineTransfer && !/^(image|video|audio)\//.test(blob.type);
      insertButton.disabled = false;
    }
    $("previewTag").textContent = "EXPORT READY";
  }

  async function sendOutputToTimeline() {
    if (!outputBlob || (!timelineTransfer && !/^(image|video|audio)\//.test(outputBlob.type))) {
      setStatus("Create a supported media, script, or caption result before adding it to the timeline.", true);
      return;
    }
    $("sendToTimelineButton").disabled = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const recentProject = window.ClipCraftStorage.getRecentProjects()[0];
      const projectId = params.get("project") || recentProject?.id || "studio";
      const startAt = Math.max(0, Number(params.get("start")) || 0);
      if (timelineTransfer) {
        await window.ClipCraftStorage.writeRecord("ClipCraftTransfer", {
          id: "pending",
          ...timelineTransfer,
          startAt,
          createdAt: Date.now()
        });
      } else {
        const kind = outputBlob.type.startsWith("image/") ? "image" : outputBlob.type.startsWith("audio/") ? "audio" : "video";
        const file = new File([outputBlob], outputName || `clipcraft-${kind}`, { type: outputBlob.type });
        await window.ClipCraftStorage.saveTransfer(file, kind, { startAt });
      }
      const target = new URL("pro-editor.html", window.location.href);
      target.searchParams.set("transfer", "pending");
      target.searchParams.set("project", projectId);
      window.location.href = target.href;
    } catch (error) {
      $("sendToTimelineButton").disabled = false;
      setStatus(`Could not save this result for the Pro Editor: ${error.message || String(error)}`, true);
    }
  }

  function downloadOutput() {
    if (!outputBlob || !outputUrl) return;
    const anchor = document.createElement("a");
    anchor.href = outputUrl;
    anchor.download = outputName;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  }

  function fieldValue(id) {
    const element = $(`field-${id}`);
    return element ? element.value : "";
  }

  function showImage(blob, alt) {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(blob);
    image.alt = alt;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = image.src;
    preview.replaceChildren(image);
  }

  function promptSvg(prompt, style, logo = false) {
    const text = escapeHtml(prompt || (logo ? "Your Brand" : "A new idea"));
    const detail = escapeHtml(style || "Original");
    const gradientId = "clipcraft-gradient";
    const svg = logo
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="${gradientId}" x2="1" y2="1"><stop stop-color="#b99bff"/><stop offset="1" stop-color="#f2a4d5"/></linearGradient></defs><rect width="1200" height="800" rx="42" fill="#17151e"/><circle cx="600" cy="320" r="118" fill="url(#${gradientId})"/><path d="M555 380V250l120 65z" fill="#272132"/><text x="600" y="540" fill="#f3eff8" font-family="Arial,sans-serif" font-size="68" font-weight="700" text-anchor="middle">${text}</text><text x="600" y="610" fill="#c0b5d3" font-family="Arial,sans-serif" font-size="24" letter-spacing="8" text-anchor="middle">${detail.toUpperCase()} · CONCEPT</text></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="${gradientId}" x2="1" y2="1"><stop stop-color="#7554a8"/><stop offset=".5" stop-color="#d082b0"/><stop offset="1" stop-color="#f1bc86"/></linearGradient></defs><rect width="1200" height="800" rx="42" fill="#17151e"/><rect x="38" y="38" width="1124" height="724" rx="28" fill="url(#${gradientId})"/><circle cx="900" cy="230" r="190" fill="#fff" opacity=".14"/><path d="M80 660Q300 450 520 620t390-20 240 65v75H80z" fill="#221d35" opacity=".78"/><text x="90" y="145" fill="#fff" font-family="Arial,sans-serif" font-size="24" letter-spacing="5">${detail.toUpperCase()} · LOCAL CONCEPT</text><text x="90" y="700" fill="#fff" font-family="Arial,sans-serif" font-size="33" font-weight="700">${text}</text></svg>`;
    return new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  }

  function renderMaskCanvas() {
    if (!sourceUrl) return;
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1200 / image.naturalWidth, 1000 / image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      maskCanvas = canvas;
      maskContext = context;
      maskSelectionCanvas = document.createElement("canvas");
      maskSelectionCanvas.width = canvas.width;
      maskSelectionCanvas.height = canvas.height;
      maskSelectionContext = maskSelectionCanvas.getContext("2d", { willReadFrequently: true });
      maskSelectionContext.fillStyle = "#000";
      maskSelectionContext.fillRect(0, 0, canvas.width, canvas.height);
      canvas.style.touchAction = "none";
      canvas.setAttribute("aria-label", "Image mask painting canvas");
      canvas.addEventListener("pointerdown", beginPaint);
      canvas.addEventListener("pointermove", continuePaint);
      canvas.addEventListener("pointerup", stopPaint);
      canvas.addEventListener("pointercancel", stopPaint);
      canvas.addEventListener("pointerleave", stopPaint);
      preview.replaceChildren(canvas);
    };
    image.onerror = () => setStatus("Could not load this image.", true);
    image.src = sourceUrl;
  }

  function pointerPosition(event) {
    const rect = maskCanvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * maskCanvas.width / rect.width,
      y: (event.clientY - rect.top) * maskCanvas.height / rect.height
    };
  }

  function paintAt(event) {
    const point = pointerPosition(event);
    const brush = Number(fieldValue("brush") || 32) * maskCanvas.width / Math.max(1, maskCanvas.getBoundingClientRect().width);
    maskContext.beginPath();
    maskContext.fillStyle = "rgba(255, 54, 153, .48)";
    maskContext.arc(point.x, point.y, Math.max(2, brush / 2), 0, Math.PI * 2);
    maskContext.fill();
    maskSelectionContext.beginPath();
    maskSelectionContext.fillStyle = "#fff";
    maskSelectionContext.arc(point.x, point.y, Math.max(2, brush / 2), 0, Math.PI * 2);
    maskSelectionContext.fill();
  }

  function beginPaint(event) {
    if (!maskCanvas) return;
    painting = true;
    maskCanvas.setPointerCapture(event.pointerId);
    paintAt(event);
  }

  function continuePaint(event) {
    if (painting) paintAt(event);
  }

  function stopPaint() { painting = false; }

  function drawMaskImage() {
    if (!maskCanvas || !sourceUrl) return;
    const image = new Image();
    image.onload = () => {
      maskContext.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskContext.drawImage(image, 0, 0, maskCanvas.width, maskCanvas.height);
    };
    image.src = sourceUrl;
  }

  async function canvasBlob(canvas, type = "image/png", quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create an image export.")), type, quality);
    });
  }

  function drawMemeText(context, text, x, y, maxWidth, fontSize) {
    if (!text.trim()) return;
    const words = text.trim().split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    });
    if (line) lines.push(line);
    lines.forEach((lineText, index) => {
      const lineY = y + index * fontSize * 1.15;
      context.lineWidth = Math.max(3, fontSize * .12);
      context.strokeStyle = "#111";
      context.strokeText(lineText, x, lineY, maxWidth);
      context.fillText(lineText, x, lineY, maxWidth);
    });
  }

  function renderCaptionMedia(file) {
    const stage = document.createElement("div");
    stage.className = "caption-preview-wrap";
    captionCanvas = document.createElement("canvas");
    captionCanvas.setAttribute("aria-label", "Caption preview");
    if (file.type.startsWith("video/")) {
      captionMedia = document.createElement("video");
      captionMedia.controls = true;
      captionMedia.playsInline = true;
      captionMedia.src = sourceUrl;
      captionMedia.addEventListener("loadedmetadata", resizeCaptionCanvas);
      captionMedia.addEventListener("timeupdate", drawCaptionFrame);
      captionMedia.addEventListener("play", animateCaptionFrame);
      captionMedia.addEventListener("pause", stopCaptionAnimation);
      stage.append(captionMedia, captionCanvas);
    } else {
      captionMedia = document.createElement("audio");
      captionMedia.controls = true;
      captionMedia.src = sourceUrl;
      captionMedia.addEventListener("timeupdate", drawCaptionFrame);
      captionMedia.addEventListener("play", animateCaptionFrame);
      captionMedia.addEventListener("pause", stopCaptionAnimation);
      stage.append(captionMedia);
      captionCanvas.hidden = true;
    }
    preview.replaceChildren(stage);
    renderCaptionSegments();
  }

  function resizeCaptionCanvas() {
    if (!captionCanvas || !captionMedia || !(captionMedia instanceof HTMLVideoElement)) return;
    const bounds = captionMedia.getBoundingClientRect();
    const ratio = captionMedia.videoWidth / Math.max(1, captionMedia.videoHeight);
    captionCanvas.width = Math.max(1, captionMedia.videoWidth);
    captionCanvas.height = Math.max(1, captionMedia.videoHeight);
    captionCanvas.style.width = `${bounds.width}px`;
    captionCanvas.style.height = `${bounds.height}px`;
    drawCaptionFrame();
    if (!ratio) return;
  }

  function addCaptionCue(text, start, end) {
    const cue = { start: Math.max(0, Number(start) || 0), end: Math.max(0, Number(end) || 0), text: String(text || "").trim() };
    if (!cue.text) cue.text = "New caption";
    if (cue.end <= cue.start) cue.end = cue.start + 2;
    captionCues.push(cue);
    captionCues.sort((a, b) => a.start - b.start);
    renderCaptionSegments();
    drawCaptionFrame();
    updateCaptionSrt();
  }

  function renderCaptionSegments() {
    const list = $("captionSegmentList");
    if (!list) return;
    list.replaceChildren();
    captionCues.forEach((cue, index) => {
      const row = document.createElement("div");
      row.className = "caption-segment";
      const start = document.createElement("input");
      start.type = "number";
      start.min = "0";
      start.step = "0.1";
      start.value = Number(cue.start.toFixed(2));
      start.setAttribute("aria-label", `Caption ${index + 1} start time in seconds`);
      const end = document.createElement("input");
      end.type = "number";
      end.min = "0";
      end.step = "0.1";
      end.value = Number(cue.end.toFixed(2));
      end.setAttribute("aria-label", `Caption ${index + 1} end time in seconds`);
      const text = document.createElement("textarea");
      text.value = cue.text;
      text.setAttribute("aria-label", `Caption ${index + 1} text`);
      const split = document.createElement("button");
      split.type = "button";
      split.textContent = "Split";
      split.setAttribute("aria-label", `Split caption ${index + 1}`);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", `Delete caption ${index + 1}`);
      [start, end, text].forEach((input) => input.addEventListener("input", () => {
        const updatedText = text.value.trim();
        if (updatedText !== cue.text) cue.words = [];
        cue.start = Math.max(0, Number(start.value) || 0);
        cue.end = Math.max(cue.start + 0.05, Number(end.value) || cue.start + 2);
        cue.text = updatedText;
        drawCaptionFrame();
        updateCaptionSrt();
      }));
      [start, end].forEach((input) => input.addEventListener("change", () => {
        captionCues.sort((a, b) => a.start - b.start);
        renderCaptionSegments();
      }));
      split.addEventListener("click", () => {
        const words = cue.text.trim().split(/\s+/).filter(Boolean);
        if (words.length < 2) {
          setStatus("Add at least two words before splitting a caption.", true);
          return;
        }
        const middle = Math.ceil(words.length / 2);
        const splitTime = (cue.start + cue.end) / 2;
        cue.text = words.slice(0, middle).join(" ");
        cue.end = splitTime;
        captionCues.splice(index + 1, 0, { start: splitTime, end: Math.max(splitTime + 0.05, Number(end.value)), text: words.slice(middle).join(" ") });
        renderCaptionSegments();
        updateCaptionSrt();
      });
      remove.addEventListener("click", () => {
        captionCues.splice(index, 1);
        renderCaptionSegments();
        drawCaptionFrame();
        updateCaptionSrt();
      });
      row.append(start, end, split, text, remove);
      list.append(row);
    });
    const copy = $("copyTranscript");
    if (copy) copy.disabled = captionCues.length === 0;
  }

  function drawCaptionFrame() {
    if (!captionCanvas || !captionMedia || captionCanvas.hidden) return;
    const ctx = captionCanvas.getContext("2d");
    ctx.clearRect(0, 0, captionCanvas.width, captionCanvas.height);
    const time = Number(captionMedia.currentTime) || 0;
    const cue = captionCues.find((item) => time >= item.start && time < item.end);
    if (!cue) return;
    const words = cue.text.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    const duration = Math.max(0.05, cue.end - cue.start);
    const currentWord = Math.min(words.length - 1, Math.floor((time - cue.start) / duration * words.length));
    const fontSize = Math.max(20, Math.round(captionCanvas.width * 0.046));
    ctx.font = `900 ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const wordWidths = words.map((word) => ctx.measureText(`${word} `).width);
    const totalWidth = wordWidths.reduce((sum, width) => sum + width, 0);
    const xStart = (captionCanvas.width - totalWidth) / 2;
    const y = captionCanvas.height * 0.84;
    const style = $("captionStyle")?.value || "hormozi";
    if (style === "minimal") {
      ctx.fillStyle = "rgba(0,0,0,.7)";
      ctx.fillRect(captionCanvas.width * .08, y - fontSize, captionCanvas.width * .84, fontSize * 1.8);
    }
    let x = xStart;
    words.forEach((word, index) => {
      const width = wordWidths[index];
      ctx.textAlign = "left";
      if (style === "neon") {
        ctx.shadowColor = "#48f7ff";
        ctx.shadowBlur = index === currentWord ? fontSize * .7 : 0;
        ctx.fillStyle = index === currentWord ? "#7dfaff" : "#ffffff";
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = index === currentWord && style === "hormozi" ? "#ffe229" : "#ffffff";
      }
      ctx.lineWidth = Math.max(2, fontSize * .09);
      ctx.strokeStyle = "rgba(0,0,0,.86)";
      ctx.strokeText(`${word} `, x, y);
      ctx.fillText(`${word} `, x, y);
      x += width;
    });
    ctx.shadowBlur = 0;
  }

  function animateCaptionFrame() {
    stopCaptionAnimation();
    const draw = () => {
      drawCaptionFrame();
      if (captionMedia && !captionMedia.paused) captionAnimation = requestAnimationFrame(draw);
    };
    draw();
  }

  function stopCaptionAnimation() {
    if (captionAnimation) cancelAnimationFrame(captionAnimation);
    captionAnimation = null;
  }

  function updateCaptionSrt() {
    const srt = captionCues.map((cue, index) =>
      `${index + 1}\n${srtTime(cue.start)} --> ${srtTime(cue.end)}\n${cue.text}\n`
    ).join("\n");
    if (!srt) {
      outputBlob = null;
      timelineTransfer = null;
      $("downloadResult").disabled = true;
      $("sendToTimelineButton").hidden = true;
      return;
    }
    const cues = captionCues.map((cue) => ({
      start: cue.start,
      end: cue.end,
      text: cue.text,
      words: Array.isArray(cue.words) ? cue.words.map((word) => ({ ...word })) : []
    }));
    setOutput(
      new Blob([srt], { type: "application/x-subrip;charset=utf-8" }),
      "clipcraft-captions.srt",
      { kind: "captions", cues }
    );
  }

  function geminiText(payload) {
    const parts = payload.candidates?.[0]?.content?.parts || [];
    return parts.map((part) => part.text || "").join("\n").trim();
  }

  function parseGeminiJson(payload, label) {
    const text = geminiText(payload).replace(/^```(?:json)?\s*|\s*```$/gi, "").trim();
    if (!text) throw new Error(`Google Gemini returned no ${label}.`);
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error(`Google Gemini returned invalid ${label} JSON.`);
    }
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const separator = dataUrl.indexOf(",");
        if (separator < 0) {
          reject(new Error("Could not encode the selected media for Google Gemini."));
          return;
        }
        resolve(dataUrl.slice(separator + 1));
      };
      reader.onerror = () => reject(reader.error || new Error("Could not read the selected media."));
      reader.readAsDataURL(file);
    });
  }

  async function transcribeUploadedMedia(file) {
    if (file.size > 20 * 1024 * 1024) {
      throw new Error("Gemini inline transcription supports media up to 20 MB. Choose a smaller file.");
    }
    if (!/^(audio|video)\//.test(file.type)) {
      throw new Error("Choose a supported audio or video file to transcribe.");
    }
    const base64 = await readFileAsBase64(file);
    const language = fieldValue("language");
    const languageInstruction = language === "auto" ? "Detect the spoken language." : `Transcribe in ${language}.`;
    const prompt = `Transcribe every audible spoken word in this media. ${languageInstruction}
Return only JSON with a "cues" array. Each cue must have numeric "startSeconds" and "endSeconds" in seconds relative to the beginning of this media, plus "text". Also return a "words" array for each cue with one item per spoken word, its text, and estimated startSeconds/endSeconds in media-relative seconds. Keep captions readable and concise, with natural phrase breaks. Do not invent speech or word timings.`;
    const response = await window.ClipCraftAI.generateContent([{
      parts: [{ text: prompt }, { inlineData: { mimeType: file.type, data: base64 } }]
    }], {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          cues: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                startSeconds: { type: "NUMBER" },
                endSeconds: { type: "NUMBER" },
                text: { type: "STRING" },
                words: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      startSeconds: { type: "NUMBER" },
                      endSeconds: { type: "NUMBER" },
                      text: { type: "STRING" }
                    },
                    required: ["startSeconds", "endSeconds", "text"]
                  }
                }
              },
              required: ["startSeconds", "endSeconds", "text", "words"]
            }
          }
        },
        required: ["cues"]
      }
    });
    const result = parseGeminiJson(response, "transcription");
    if (!Array.isArray(result.cues)) throw new Error("Google Gemini returned no timed caption cues.");
    const cues = result.cues.map((cue) => {
      const start = Number(cue.startSeconds);
      const end = Number(cue.endSeconds);
      const words = Array.isArray(cue.words) ? cue.words.map((word) => ({
        start: Number(word.startSeconds),
        end: Number(word.endSeconds),
        text: String(word.text || "").trim()
      })).filter((word) => Number.isFinite(word.start) && Number.isFinite(word.end) &&
        word.start >= start && word.end > word.start && word.end <= end && word.text) : [];
      return { start, end, text: String(cue.text || "").trim(), words };
    }).filter((cue) => Number.isFinite(cue.start) && Number.isFinite(cue.end) &&
      cue.start >= 0 && cue.end > cue.start && cue.text);
    if (!cues.length) throw new Error("Google Gemini did not return any valid timed captions.");
    captionCues = cues.sort((left, right) => left.start - right.start);
  }

  async function runCaption() {
    if (selectedFile) {
      setStatus("Sending selected media to Google Gemini for transcription…");
      await transcribeUploadedMedia(selectedFile);
      renderCaptionSegments();
      drawCaptionFrame();
    }
    if (!captionCues.length) {
      setStatus("Upload media for Gemini transcription, start microphone recognition, or add a cue manually.", true);
      return false;
    }
    updateCaptionSrt();
    setStatus(`${captionCues.length} editable caption cue${captionCues.length === 1 ? "" : "s"} ready. Add them to the Overlay track or download the SRT.`);
    return true;
  }

  async function copyCaptionTranscript() {
    try {
      await navigator.clipboard.writeText(captionCues.map((cue) => cue.text).join("\n"));
      setStatus("Caption transcript copied to clipboard.");
    } catch (error) {
      setStatus(`Could not copy the transcript: ${error.message || String(error)}`, true);
    }
  }

  function startCaptionRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus("Speech recognition is not available in this browser. You can still add and edit cues manually.", true);
      return;
    }
    if (captionRecognition) return;
    const recognition = new Recognition();
    captionRecognition = recognition;
    recognition.lang = ({ en: "en-US", hi: "hi-IN", auto: navigator.language || "en-US" })[fieldValue("language")] || fieldValue("language");
    recognition.continuous = true;
    recognition.interimResults = false;
    captionRecordingStartedAt = Date.now();
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0]?.transcript?.trim();
        if (!text) continue;
        const receivedAt = Math.max(0, (Date.now() - captionRecordingStartedAt) / 1000);
        const duration = Math.max(1, text.split(/\s+/).length * .34);
        const start = Math.max(captionLastCueEnd, receivedAt - duration);
        const end = Math.max(start + 0.3, receivedAt);
        captionLastCueEnd = end;
        addCaptionCue(text, start, end);
      }
    };
    recognition.onerror = (event) => setStatus(`Speech recognition error: ${event.error}. Check microphone permissions and try again.`, true);
    recognition.onend = () => {
      captionRecognition = null;
      $("startCaptionRecognition").disabled = false;
      $("stopCaptionRecognition").disabled = true;
    };
    try {
      recognition.start();
      $("startCaptionRecognition").disabled = true;
      $("stopCaptionRecognition").disabled = false;
      setStatus("Listening to microphone speech. Allow microphone access if your browser asks.");
    } catch (error) {
      captionRecognition = null;
      setStatus(`Could not start speech recognition: ${error.message || String(error)}`, true);
    }
  }

  function stopCaptionRecognition() {
    if (!captionRecognition) return;
    try {
      captionRecognition.stop();
    } catch (error) {
      setStatus(`Could not stop speech recognition: ${error.message || String(error)}`, true);
    }
  }

  function srtTime(seconds) {
    const ms = Math.max(0, Math.round(Number(seconds) * 1000));
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor(ms % 3600000 / 60000);
    const secs = Math.floor(ms % 60000 / 1000);
    const millis = ms % 1000;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
  }

  async function runBackground(file) {
    const customFile = $("customBackgroundFile")?.files?.[0];
    if (fieldValue("backgroundMode") === "Custom Image Background" && !customFile) {
      throw new Error("Choose a custom background image or select a different background mode.");
    }
    await loadBackgroundSegmenter();
    if (customFile) {
      if (!customBackgroundUrl) customBackgroundUrl = URL.createObjectURL(customFile);
      customBackgroundImage = await loadImage(customBackgroundUrl);
    } else customBackgroundImage = null;
    backgroundCanvas = document.createElement("canvas");
    backgroundCanvas.className = "background-output-canvas";
    backgroundSource = null;
    if (file.type.startsWith("image/")) {
      backgroundSource = await loadImage(sourceUrl);
      sizeBackgroundCanvas(backgroundSource.naturalWidth, backgroundSource.naturalHeight);
      preview.replaceChildren(backgroundCanvas);
      await backgroundSegmenter.send({ image: backgroundSource });
      const blob = await canvasBlob(backgroundCanvas);
      showComparison(blob, sourceUrl);
      setOutput(blob, "clipcraft-background-removed.png");
      setStatus("Background processed in this browser. Download the PNG or insert it into the Pro Editor.");
      return;
    }

    backgroundVideo = document.createElement("video");
    backgroundVideo.src = sourceUrl;
    backgroundVideo.controls = true;
    backgroundVideo.muted = true;
    backgroundVideo.playsInline = true;
    backgroundVideo.addEventListener("play", processBackgroundVideoFrame);
    backgroundVideo.addEventListener("loadedmetadata", () => {
      sizeBackgroundCanvas(backgroundVideo.videoWidth, backgroundVideo.videoHeight);
      stage.style.aspectRatio = `${backgroundVideo.videoWidth} / ${backgroundVideo.videoHeight}`;
      processBackgroundVideoFrame();
    });
    const stage = document.createElement("div");
    stage.className = "background-stage";
    stage.append(backgroundVideo, backgroundCanvas);
    preview.replaceChildren(stage);
    await new Promise((resolve, reject) => {
      backgroundVideo.addEventListener("loadedmetadata", resolve, { once: true });
      backgroundVideo.addEventListener("error", () => reject(new Error("Could not decode this video in the browser.")), { once: true });
      backgroundVideo.load();
    });
    await backgroundVideo.play();
    $("recordBackgroundButton").hidden = false;
    progressUpdate(80, "Processing video frames locally…");
    setStatus("Video background removal is live in the preview. Record processed WebM captures video only; source audio is not included.");
  }

  function loadBackgroundSegmenter() {
    if (backgroundSegmenter) return Promise.resolve(backgroundSegmenter);
    if (window.SelfieSegmentation) return createBackgroundSegmenter();
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/selfie_segmentation.js";
      script.crossOrigin = "anonymous";
      script.onload = () => {
        createBackgroundSegmenter().then(resolve, reject);
      };
      script.onerror = () => reject(new Error("Could not load MediaPipe Selfie Segmentation from jsDelivr. Check your connection and try again."));
      document.head.append(script);
    });
  }

  async function createBackgroundSegmenter() {
    if (!window.SelfieSegmentation) throw new Error("MediaPipe Selfie Segmentation did not initialize.");
    const modelBase = "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747";
    const segmenter = new window.SelfieSegmentation({ locateFile: (file) => `${modelBase}/${file}` });
    segmenter.setOptions({ modelSelection: 1, selfieMode: false });
    segmenter.onResults(renderBackgroundResult);
    backgroundSegmenter = segmenter;
    return segmenter;
  }

  function sizeBackgroundCanvas(width, height) {
    if (!backgroundCanvas) return;
    const scale = Math.min(1, 1280 / Math.max(1, width), 1280 / Math.max(1, height));
    backgroundCanvas.width = Math.max(1, Math.round(width * scale));
    backgroundCanvas.height = Math.max(1, Math.round(height * scale));
  }

  function renderBackgroundResult(results) {
    if (!backgroundCanvas) return;
    const ctx = backgroundCanvas.getContext("2d");
    const width = backgroundCanvas.width;
    const height = backgroundCanvas.height;
    const source = results.image || backgroundSource || backgroundVideo;
    if (!source) return;
    const mode = fieldValue("backgroundMode");
    ctx.clearRect(0, 0, width, height);
    if (mode === "Blur Background") {
      ctx.save();
      ctx.filter = `blur(${Math.max(6, Number(fieldValue("edgeSmoothing")) * 3)}px)`;
      ctx.drawImage(source, -12, -12, width + 24, height + 24);
      ctx.restore();
    } else if (mode === "Custom Color Background") {
      ctx.fillStyle = fieldValue("backgroundColor") || "#4F46E5";
      ctx.fillRect(0, 0, width, height);
    } else if (mode === "Custom Image Background") {
      if (customBackgroundImage) ctx.drawImage(customBackgroundImage, 0, 0, width, height);
      else {
        ctx.fillStyle = "#25252d";
        ctx.fillRect(0, 0, width, height);
      }
    }
    const foreground = document.createElement("canvas");
    foreground.width = width;
    foreground.height = height;
    const foregroundContext = foreground.getContext("2d");
    foregroundContext.drawImage(source, 0, 0, width, height);
    foregroundContext.globalCompositeOperation = "destination-in";
    const smoothing = Math.max(0, Number(fieldValue("edgeSmoothing")) || 0);
    foregroundContext.filter = smoothing ? `blur(${smoothing}px)` : "none";
    foregroundContext.drawImage(results.segmentationMask, 0, 0, width, height);
    foregroundContext.filter = "none";
    foregroundContext.globalCompositeOperation = "source-over";
    ctx.drawImage(foreground, 0, 0);
  }

  async function processBackgroundVideoFrame() {
    if (!backgroundVideo || backgroundVideo.paused || backgroundVideo.ended || backgroundFramePending) return;
    backgroundFramePending = true;
    try {
      await backgroundSegmenter.send({ image: backgroundVideo });
    } catch (error) {
      setStatus(`Video frame segmentation failed: ${error.message || String(error)}`, true);
      return;
    } finally {
      backgroundFramePending = false;
    }
    if (backgroundVideo && !backgroundVideo.paused && !backgroundVideo.ended) {
      requestAnimationFrame(processBackgroundVideoFrame);
    }
  }

  function toggleBackgroundRecording() {
    const button = $("recordBackgroundButton");
    if (!backgroundCanvas || !backgroundCanvas.captureStream || !window.MediaRecorder) {
      setStatus("This browser cannot record a processed canvas as WebM.", true);
      return;
    }
    if (backgroundRecording) {
      backgroundRecording.stop();
      button.disabled = true;
      button.textContent = "Saving WebM…";
      return;
    }
    const stream = backgroundCanvas.captureStream(30);
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      stream.getTracks().forEach((track) => track.stop());
      setStatus("This browser does not support WebM recording.", true);
      return;
    }
    backgroundChunks = [];
    backgroundRecording = new MediaRecorder(stream, { mimeType });
    backgroundRecording.addEventListener("dataavailable", (event) => {
      if (event.data.size) backgroundChunks.push(event.data);
    });
    backgroundRecording.addEventListener("stop", () => {
      const blob = new Blob(backgroundChunks, { type: mimeType });
      stream.getTracks().forEach((track) => track.stop());
      backgroundRecording = null;
      button.disabled = false;
      button.textContent = "● Record processed WebM";
      if (!blob.size) {
        setStatus("The WebM recording was empty. Play the source and try again.", true);
        return;
      }
      setOutput(blob, "clipcraft-background-removed.webm");
      setStatus("Processed WebM recording ready for download or the Pro Editor.");
    });
    backgroundRecording.start(250);
    button.textContent = "■ Stop and save WebM";
    setStatus("Recording processed video frames only; source audio is not included. Play the video for the duration you want to export.");
  }

  function showComparison(afterBlob, beforeUrl) {
    const isUpscale = activeTool?.kind === "upscale";
    const stage = document.createElement("div");
    stage.className = "compare-stage";
    const before = document.createElement("img");
    before.className = "compare-before";
    before.src = beforeUrl;
    before.alt = isUpscale ? "Original image before resizing" : "Original image before background removal";
    const afterClip = document.createElement("div");
    afterClip.className = "compare-after-clip";
    const after = document.createElement("img");
    after.src = URL.createObjectURL(afterBlob);
    after.alt = isUpscale ? "Resized image preview" : "Image with processed background";
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = after.src;
    afterClip.append(after);
    const labels = document.createElement("div");
    labels.className = "compare-labels";
    labels.innerHTML = isUpscale ? "<span>Before</span><span>Resized</span>" : "<span>Before</span><span>After</span>";
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.value = "50";
    slider.setAttribute("aria-label", isUpscale ? "Compare original and resized images" : "Compare original and processed background images");
    slider.addEventListener("input", () => {
      afterClip.style.clipPath = `inset(0 ${100 - Number(slider.value)}% 0 0)`;
    });
    afterClip.style.clipPath = "inset(0 50% 0 0)";
    stage.append(before, afterClip, labels, slider);
    preview.replaceChildren(stage);
  }

  async function runUpscale(file) {
    const image = await loadImage(sourceUrl);
    const factor = fieldValue("scale") === "4x" ? 4 : 2;
    const width = image.naturalWidth * factor;
    const height = image.naturalHeight * factor;
    if (width * height > 40000000 || width > 12000 || height > 12000) {
      throw new Error("This scale would exceed the 40-megapixel browser export limit. Choose a smaller source image or 2×.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    const blob = await canvasBlob(canvas);
    showComparison(blob, sourceUrl);
    setOutput(blob, `${slugify(file.name.replace(/\.[^.]+$/, ""))}-${factor}x.png`);
    setStatus(`Image resized to ${width} × ${height} pixels. This resizes pixels; it does not invent AI detail.`);
  }

  async function runMeme(file) {
    const image = await loadImage(sourceUrl);
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const size = Number(fieldValue("fontSize") || 38) * Math.max(1, canvas.width / 700);
    context.textAlign = "center";
    context.textBaseline = "top";
    context.font = `900 ${size}px Impact, "Arial Narrow", sans-serif`;
    context.fillStyle = fieldValue("fontColor") || "#ffffff";
    drawMemeText(context, fieldValue("topText"), canvas.width / 2, size * .5, canvas.width * .9, size);
    context.textBaseline = "bottom";
    const bottomLines = (fieldValue("bottomText") || "").trim().split(/\s+/).filter(Boolean);
    const lineCount = Math.max(1, Math.ceil(context.measureText(bottomLines.join(" ")).width / (canvas.width * .9)));
    drawMemeText(context, fieldValue("bottomText"), canvas.width / 2, canvas.height - size * .45 * lineCount, canvas.width * .9, size);
    const blob = await canvasBlob(canvas);
    showImage(blob, "Meme image preview");
    setOutput(blob, `${slugify(file.name.replace(/\.[^.]+$/, ""))}-meme.png`);
    setStatus("Meme image created.");
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not decode the selected image."));
      image.src = url;
    });
  }

  function playVoicePreview() {
    if (!("speechSynthesis" in window)) {
      setStatus("Speech preview is not supported in this browser.", true);
      return;
    }
    const text = fieldValue("text").trim();
    if (!text) {
      setStatus("Enter some text to preview.", true);
      return;
    }
    window.speechSynthesis.cancel();
    speechUtterance = new SpeechSynthesisUtterance(text);
    const language = fieldValue("language");
    speechUtterance.lang = ({ English: "en-US", Hindi: "hi-IN", Spanish: "es-ES", French: "fr-FR", Japanese: "ja-JP" })[language] || "en-US";
    speechUtterance.pitch = Number(fieldValue("pitch")) || 1;
    speechUtterance.rate = Number(fieldValue("rate")) || 1;
    const browserVoice = window.speechSynthesis.getVoices().find((voice) => voice.name === $("browserSpeechVoice").value);
    if (browserVoice) speechUtterance.voice = browserVoice;
    speechUtterance.onstart = () => { $("voicePreview").textContent = "■ Stop voice preview"; };
    speechUtterance.onend = () => { $("voicePreview").textContent = "▶ Preview locally"; };
    speechUtterance.onerror = () => {
      $("voicePreview").textContent = "▶ Preview locally";
      setStatus("The selected browser voice could not speak this text.", true);
    };
    if ($("voicePreview").textContent.startsWith("■")) {
      window.speechSynthesis.cancel();
      $("voicePreview").textContent = "▶ Preview locally";
      return;
    }
    window.speechSynthesis.speak(speechUtterance);
    setStatus("Playing a local browser voice preview. No API key is required.");
  }

  async function loadFFmpeg(onProgress) {
    try {
      // TODO: Use a trusted self-hosted FFmpeg.wasm build for production deployments.
      const packageUrl = "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
      const utilUrl = "https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js";
      const { FFmpeg } = await import(packageUrl);
      const { toBlobURL } = await import(utilUrl);
      const ffmpeg = new FFmpeg();
      ffmpeg.on("progress", ({ progress }) => onProgress(Math.max(5, Math.min(96, progress * 100))));
      const coreBase = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";
      await ffmpeg.load({
        coreURL: await toBlobURL(`${coreBase}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${coreBase}/ffmpeg-core.wasm`, "application/wasm")
      });
      return ffmpeg;
    } catch (error) {
      throw new Error(`Could not load FFmpeg.wasm. Check your internet connection and verify this page is served with cross-origin isolation headers. ${error.message || ""}`);
    }
  }

  async function runVideoExport(file, tool) {
    if (file.size > 200 * 1024 * 1024) throw new Error("For this browser demo, choose a video smaller than 200 MB.");
    progressStart(tool.operation === "compress" ? "Loading FFmpeg.wasm…" : "Loading video converter…");
    const ffmpeg = await loadFFmpeg((percent) => progressUpdate(percent, "Encoding video…"));
    try {
      const sourceExtension = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
      const inputName = `clipcraft-input.${sourceExtension}`;
      await ffmpeg.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));
      const quality = fieldValue("quality");
      const crf = quality === "Smaller file" ? "32" : quality === "Higher quality" ? "21" : "27";
      const output = "clipcraft-output.mp4";
      await ffmpeg.exec(["-i", inputName, "-c:v", "libx264", "-preset", "ultrafast", "-crf", crf, "-c:a", "aac", "-movflags", "+faststart", output]);
      const data = await ffmpeg.readFile(output);
      const blob = new Blob([data], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.src = url;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = url;
      preview.replaceChildren(video);
      setOutput(blob, `${slugify(file.name.replace(/\.[^.]+$/, ""))}-${tool.operation === "compress" ? "compressed" : "converted"}.mp4`);
      setStatus(`MP4 ready · ${formatBytes(blob.size)}.`);
    } finally {
      ffmpeg.terminate();
    }
  }

  async function generatePollinationsImage() {
    const prompt = fieldValue("prompt").trim();
    const ratio = fieldValue("ratio");
    const dimensions = ratio === "16:9" ? [1920, 1080] : ratio === "1:1" ? [1080, 1080] : [1080, 1920];
    const style = fieldValue("style");
    const fullPrompt = [prompt, style && `${style} style`].filter(Boolean).join(", ");
    const endpoint = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=${dimensions[0]}&height=${dimensions[1]}&nologo=true`;
    progressUpdate(12, "Sending your prompt to the image service…");
    const response = await fetch(endpoint);
    if (!response.ok) {
      const body = await response.text();
      let message = `Pollinations image generation failed (${response.status}).`;
      try {
        const details = JSON.parse(body);
        message = details.error?.message || details.message || message;
      } catch (error) {
        if (body.trim()) message = body.trim();
      }
      throw new Error(message);
    }
    progressUpdate(65, "Image ready · downloading the result…");
    let image;
    if (response.body && response.body.getReader) {
      const reader = response.body.getReader();
      const chunks = [];
      const total = Number(response.headers.get("content-length")) || 0;
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        if (total) progressUpdate(65 + loaded / total * 25, "Downloading generated image…");
      }
      image = new Blob(chunks, { type: response.headers.get("content-type") || "image/png" });
    } else {
      image = await response.blob();
      progressUpdate(90, "Preparing generated image…");
    }
    if (!image.size || !image.type.startsWith("image/")) {
      throw new Error("Pollinations returned an empty or unsupported image.");
    }
    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" })[image.type] || "img";
    const name = `clipcraft-${slugify(prompt)}.${extension}`;
    showImage(image, "Generated image preview");
    setOutput(image, name);
    setStatus("Image generated. Add it to the Video 1 track or download it.");
  }

  async function generateVideoScript() {
    const topic = fieldValue("prompt").trim();
    const duration = Number.parseInt(fieldValue("duration"), 10) || 30;
    const style = fieldValue("style") || "Cinematic";
    const prompt = `Create a polished video concept and a scene-by-scene script about: ${topic}
Target duration: approximately ${duration} seconds. Visual style: ${style}.
Return 4 to 10 ordered scenes with concise title cards and visual descriptions. Use non-overlapping start/end times in seconds within the target duration, beginning near zero. Include brief narration for each scene.
Return only JSON with this shape: {"title":"...","logline":"...","scenes":[{"title":"...","visualDescription":"...","narration":"...","startSeconds":0,"endSeconds":4}]}.`;
    const response = await window.ClipCraftAI.generateContent([{ parts: [{ text: prompt }] }], {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          logline: { type: "STRING" },
          scenes: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                visualDescription: { type: "STRING" },
                narration: { type: "STRING" },
                startSeconds: { type: "NUMBER" },
                endSeconds: { type: "NUMBER" }
              },
              required: ["title", "visualDescription", "narration", "startSeconds", "endSeconds"]
            }
          }
        },
        required: ["title", "logline", "scenes"]
      }
    });
    const result = parseGeminiJson(response, "video script");
    if (!Array.isArray(result.scenes) || result.scenes.length < 1 || result.scenes.length > 30) {
      throw new Error("Google Gemini returned an invalid scene list.");
    }
    let scenes = result.scenes.map((scene) => {
      const startSeconds = Number(scene.startSeconds);
      const endSeconds = Number(scene.endSeconds);
      const title = String(scene.title || "").trim();
      if (!title || !Number.isFinite(startSeconds) || !Number.isFinite(endSeconds) || startSeconds < 0 || endSeconds <= startSeconds) {
        throw new Error("Google Gemini returned a scene with invalid text or timing.");
      }
      return {
        title,
        visualDescription: String(scene.visualDescription || "").trim(),
        narration: String(scene.narration || "").trim(),
        startSeconds: Math.min(duration, startSeconds),
        endSeconds: Math.min(duration, endSeconds)
      };
    }).filter((scene) => scene.endSeconds > scene.startSeconds);
    if (!scenes.length) throw new Error("Google Gemini returned no scenes within the requested duration.");
    scenes.sort((left, right) => left.startSeconds - right.startSeconds);
    let previousEnd = 0;
    scenes = scenes.map((scene) => {
      const startSeconds = Math.max(scene.startSeconds, previousEnd);
      const endSeconds = Math.min(duration, startSeconds + scene.endSeconds - scene.startSeconds);
      if (endSeconds <= startSeconds) throw new Error("Google Gemini returned scenes that cannot fit within the requested duration.");
      previousEnd = endSeconds;
      return { ...scene, startSeconds, endSeconds };
    });
    const title = String(result.title || topic).trim();
    const logline = String(result.logline || "").trim();
    const output = document.createElement("div");
    output.className = "preview-copy";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const summary = document.createElement("p");
    summary.textContent = logline;
    const list = document.createElement("ol");
    scenes.forEach((scene) => {
      const item = document.createElement("li");
      item.textContent = `${scene.startSeconds.toFixed(1)}–${scene.endSeconds.toFixed(1)}s · ${scene.title}: ${scene.visualDescription}`;
      list.append(item);
    });
    output.append(heading, summary, list);
    preview.replaceChildren(output);
    const transfer = { kind: "script", title, scenes };
    const json = JSON.stringify({ title, logline, durationSeconds: duration, scenes }, null, 2);
    setOutput(new Blob([json], { type: "application/json;charset=utf-8" }), `clipcraft-${slugify(topic)}-script.json`, transfer);
    setStatus(`${scenes.length} timed scenes ready. Add title cards to the Overlay track or download the script.`);
  }

  async function runTool(event) {
    event.preventDefault();
    if (!activeTool) return;
    if (!await hasPremiumAccess(activeTool)) return;
    const needsGeminiKey = activeTool.kind === "gemini-script" || activeTool.kind === "voice" ||
      (activeTool.kind === "captions" && !!selectedFile);
    if (needsGeminiKey && !ensureGeminiApiKey()) return;
    if (!selectedFile && !activeTool.optional && activeTool.upload) {
      setStatus("Choose a file before running this tool.", true);
      return;
    }
    if ((activeTool.kind === "background" || activeTool.kind === "upscale" || activeTool.kind === "meme" || activeTool.kind === "mask" || activeTool.kind === "video-export") && !selectedFile) {
      setStatus("Choose a file before running this tool.", true);
      return;
    }
    if (["image-prompt", "video-prompt", "avatar", "pollinations-image", "gemini-script"].includes(activeTool.kind) && !fieldValue("prompt").trim()) {
      setStatus("Describe what you want to create first.", true);
      return;
    }
    if (activeTool.kind === "logo" && !fieldValue("brand").trim()) {
      setStatus("Enter a brand name first.", true);
      return;
    }
    if (activeTool.kind === "voice" && !fieldValue("text").trim()) {
      setStatus("Enter some text first.", true);
      return;
    }

    const billableToolId = activeTool.kind === "captions" && !selectedFile ? "" : activeTool.id;
    let creditSession;
    try {
      creditSession = await beginAIGeneration(billableToolId);
    } catch (error) {
      setStatus(error.message || String(error), true);
      return;
    }

    $("downloadResult").disabled = true;
    outputBlob = null;
    timelineTransfer = null;
    setStatus("");
    $("sendToTimelineButton").hidden = true;
    const jobLabel = activeTool.kind === "captions" ? selectedFile ? "Transcribing media with Gemini…" : "Preparing editable caption output…" :
      activeTool.kind === "gemini-script" ? "Generating a structured video script with Gemini…" :
      activeTool.kind === "pollinations-image" ? "Generating an image with Pollinations…" :
      activeTool.kind === "background" ? "Loading browser segmentation model…" :
      activeTool.kind === "video-export" ? "Preparing video export…" : "Preparing your preview…";
    progressStart(jobLabel);
    try {
      if (activeTool.kind === "pollinations-image") {
        await generatePollinationsImage();
      } else if (activeTool.kind === "gemini-script") {
        await generateVideoScript();
      } else if (activeTool.kind === "captions") {
        if (!await runCaption()) {
          $("runTool").disabled = false;
          $("progressPanel").hidden = true;
          $("previewTag").textContent = "READY";
          return;
        }
      } else if (activeTool.kind === "background") {
        await runBackground(selectedFile);
      } else if (activeTool.kind === "video-export") {
        await runVideoExport(selectedFile, activeTool);
      } else if (activeTool.kind === "upscale") {
        await simulateProgress("Upscaling image in browser…");
        await runUpscale(selectedFile);
      } else if (activeTool.kind === "meme") {
        await simulateProgress("Composing meme image…");
        await runMeme(selectedFile);
      } else if (activeTool.kind === "mask") {
        if (!maskSelectionCanvas) throw new Error("Choose an image before painting a mask.");
        await simulateProgress("Exporting black-and-white mask…");
        const blob = await canvasBlob(maskSelectionCanvas);
        showImage(blob, "Black-and-white edit mask");
        setOutput(blob, `${slugify(selectedFile.name.replace(/\.[^.]+$/, ""))}-${activeTool.maskTool}-mask.png`);
        setStatus("Black-and-white mask exported. White marks the area to replace; this tool does not generate replacement pixels.");
      } else if (activeTool.kind === "logo") {
        await simulateProgress("Creating editable SVG concept…");
        const blob = promptSvg(fieldValue("brand"), fieldValue("style"), true);
        showImage(blob, "Editable SVG logo concept");
        setOutput(blob, `${slugify(fieldValue("brand"))}-logo-concept.svg`);
        setStatus("Editable SVG logo concept ready.");
      } else if (activeTool.kind === "voice") {
        progressUpdate(25, "Generating voiceover with Gemini…");
        const text = fieldValue("text").trim();
        const language = fieldValue("language");
        const style = `Speak in ${language} at ${Number(fieldValue("rate"))}x speed and ${Number(fieldValue("pitch"))}x pitch. Read naturally without adding words.`;
        const audio = await window.ClipCraftAI.generateSpeech(text, fieldValue("voice"), style);
        if (!audio.size) throw new Error("Google Gemini returned an empty voiceover.");
        setOutput(audio, `clipcraft-voiceover-${Date.now()}.wav`);
        const player = document.createElement("audio");
        player.controls = true;
        player.src = outputUrl;
        preview.replaceChildren(player);
        setStatus("Voiceover audio is ready. Add it to Audio 1 at the playhead or download it.");
      }
      const charge = await completeAIGeneration(creditSession);
      if (charge) {
        const details = $("toolStatus").textContent;
        setStatus(`${details} ${charge.creditsDeducted} credits used · ${charge.aiCredits} remaining.`);
      }
      const shouldInsert = new URLSearchParams(window.location.search).has("project") &&
        (activeTool.kind === "gemini-script" || activeTool.kind === "captions");
      if (shouldInsert) await sendOutputToTimeline();
      progressFinish();
    } catch (error) {
      if (creditSession?.charged) {
        outputBlob = null;
        timelineTransfer = null;
        if (outputUrl) URL.revokeObjectURL(outputUrl);
        outputUrl = null;
        $("downloadResult").disabled = true;
        $("sendToTimelineButton").hidden = true;
        setPreviewMessage("Generation needs attention", "The result could not be finalized with your account.");
      }
      $("runTool").disabled = false;
      $("progressPanel").hidden = true;
      $("previewTag").textContent = "NEEDS ATTENTION";
      setStatus(error.message || String(error), true);
    }
  }

  function cardMarkup(tool) {
    const card = document.createElement("a");
    card.className = "ai-tool-card";
    card.href = `ai-tools.html?tool=${encodeURIComponent(tool.id)}`;
    const top = document.createElement("div");
    top.className = "ai-card-top";
    const icon = document.createElement("span");
    icon.className = "ai-tool-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = tool.icon;
    const arrow = document.createElement("span");
    arrow.className = "ai-card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    top.append(icon, arrow);
    const heading = document.createElement("h3");
    heading.textContent = tool.title;
    const description = document.createElement("p");
    description.textContent = tool.description;
    const badge = document.createElement("span");
    badge.className = "ai-tool-badge";
    badge.textContent = tool.badge;
    badge.dataset.tier = tool.badge.toLowerCase();
    card.append(top, heading, description, badge);
    card.addEventListener("click", (event) => {
      event.preventDefault();
      const url = new URL(window.location.href);
      url.searchParams.set("tool", tool.id);
      window.history.pushState({ tool: tool.id }, "", url);
      setupTool(tool);
    });
    return card;
  }

  document.querySelectorAll(".ai-category").forEach((section) => {
    const grid = section.querySelector(".ai-tool-grid");
    tools.filter((tool) => tool.group === (grid.id === "aiFeatureGrid" ? "ai" : "media"))
      .forEach((tool) => grid.append(cardMarkup(tool)));
  });
  const requestedTool = new URLSearchParams(window.location.search).get("tool");
  if (requestedTool) {
    const tool = tools.find((candidate) => candidate.id === requestedTool);
    if (tool) setupTool(tool);
  }
  dropArea.addEventListener("click", () => fileInput.click());
  dropArea.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => setFile(fileInput.files && fileInput.files[0]));
  ["dragenter", "dragover"].forEach((type) => dropArea.addEventListener(type, (event) => {
    event.preventDefault();
    dropArea.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach((type) => dropArea.addEventListener(type, (event) => {
    event.preventDefault();
    dropArea.classList.remove("dragover");
    if (type === "drop" && event.dataTransfer.files.length) setFile(event.dataTransfer.files[0]);
  }));
  form.addEventListener("submit", runTool);
  $("downloadResult").addEventListener("click", downloadOutput);
  $("sendToTimelineButton").addEventListener("click", sendOutputToTimeline);
  $("closeStudioButton").addEventListener("click", () => $("toolWorkspace").close());
  $("toolWorkspace").addEventListener("close", () => {
    stopCaptionRecognition();
    if (backgroundVideo && !backgroundVideo.paused) backgroundVideo.pause();
    if (backgroundRecording && backgroundRecording.state === "recording") backgroundRecording.stop();
    $("dashboard").hidden = false;
    document.title = "All AI & Media Tools — Saffron";
    const url = new URL(window.location.href);
    if (url.searchParams.has("tool")) {
      url.searchParams.delete("tool");
      window.history.replaceState({}, "", url);
    }
  });
  $("toolWorkspace").addEventListener("click", (event) => {
    if (event.target === $("toolWorkspace")) $("toolWorkspace").close();
  });
  window.addEventListener("popstate", () => {
    const requested = new URLSearchParams(window.location.search).get("tool");
    const tool = tools.find((candidate) => candidate.id === requested);
    if (tool) setupTool(tool);
    else if ($("toolWorkspace").open) $("toolWorkspace").close();
  });
  $("closePremiumModal").addEventListener("click", () => $("premiumUpgradeModal").close());
  $("premiumUpgradeModal").addEventListener("click", (event) => {
    if (event.target === $("premiumUpgradeModal")) $("premiumUpgradeModal").close();
  });
  $("closeGeminiKeyModal").addEventListener("click", () => $("geminiKeyModal").close());
  $("toggleGeminiKeyVisibility").addEventListener("click", () => {
    const input = $("geminiApiKeyInput");
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    $("toggleGeminiKeyVisibility").textContent = visible ? "Hide" : "Show";
    $("toggleGeminiKeyVisibility").setAttribute("aria-pressed", String(visible));
  });
  $("clearGeminiKeyButton").addEventListener("click", () => {
    try {
      window.ClipCraftAI.clearGeminiApiKey();
      $("geminiApiKeyInput").value = "";
      $("geminiKeyStatus").textContent = "Your Gemini API key was removed from this browser.";
    } catch (error) {
      $("geminiKeyStatus").textContent = `Could not clear the Gemini API key: ${error.message || String(error)}`;
    }
  });
  $("saveGeminiKeyButton").addEventListener("click", () => {
    try {
      window.ClipCraftAI.saveGeminiApiKey($("geminiApiKeyInput").value);
      $("geminiKeyStatus").textContent = "Gemini API key saved in this browser. Retry the tool to continue.";
      setStatus("Gemini API key saved. Retry the tool to continue.");
      $("geminiKeyModal").close();
    } catch (error) {
      $("geminiKeyStatus").textContent = error.message || String(error);
      setStatus(`Could not save the Gemini API key: ${error.message || String(error)}`, true);
    }
  });
  $("geminiKeyModal").addEventListener("click", (event) => {
    if (event.target === $("geminiKeyModal")) $("geminiKeyModal").close();
  });
  $("year").textContent = String(new Date().getFullYear());
})();
