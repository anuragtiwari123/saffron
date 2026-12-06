(() => {
  const features = {
    stories: {
      title: "Stories",
      category: "VIDEO",
      icon: "◌",
      description: "Plan a short, vertical story edit with Saffron's browser-based video tools.",
      availability: "Related tools available",
      availabilityDescription: "A dedicated Stories workspace is not available yet. Open the browser editor to prepare and export a video.",
      onlineHref: "index.html#video-tool",
      steps: ["Choose a video clip from your device.", "Trim or reframe it in the browser editor.", "Preview the result and download your export."]
    },
    "frame-interpolation": {
      title: "Frame Interpolation",
      category: "VIDEO",
      icon: "↔",
      description: "Learn about frame interpolation and open the Saffron speed editor for related playback adjustments.",
      availability: "Related tools available",
      availabilityDescription: "Frame interpolation is not currently offered as a dedicated Saffron tool. Playback speed controls are available online.",
      onlineHref: "index.html#speed-editor",
      steps: ["Choose a video in the browser editor.", "Adjust playback speed with the available controls.", "Export and review the edited video."]
    },
    mosaic: {
      title: "Mosaic",
      category: "VIDEO",
      icon: "▦",
      description: "Prepare video edits in Saffron's browser studio and explore mosaic effects as they become available.",
      availability: "Feature overview",
      availabilityDescription: "A dedicated mosaic effect is not available yet. The online studio includes practical video editing and export tools.",
      onlineHref: "index.html#video-tool",
      steps: ["Load a video into the browser studio.", "Use the available edit controls to prepare your clip.", "Preview and download your video."]
    },
    collage: {
      title: "Collage",
      category: "VIDEO",
      icon: "⊞",
      description: "Arrange media in Saffron Pro Editor and create a layered video composition.",
      availability: "Pro Editor",
      availabilityDescription: "Arrange clips and layers in the existing browser-based timeline workspace.",
      onlineHref: "pro-editor",
      steps: ["Open Pro Editor and add your media.", "Arrange clips and layers on the timeline.", "Preview your composition and export the video."]
    },
    "video-stabilizer": {
      title: "Video Stabilizer",
      category: "VIDEO",
      icon: "⌖",
      description: "Open the Saffron video editor to prepare your footage and access the available browser tools.",
      availability: "Feature overview",
      availabilityDescription: "A dedicated stabilization control is not available yet. You can still trim, reframe, and export your video online.",
      onlineHref: "index.html#video-tool",
      steps: ["Choose a video from your device.", "Use the available browser editing controls.", "Preview and download the result."]
    },
    autocut: {
      title: "AutoCut",
      category: "VIDEO",
      icon: "✧",
      description: "Use the browser timeline to arrange and trim video clips for a concise edit.",
      availability: "Related tools available",
      availabilityDescription: "Automatic scene selection is not currently offered. Pro Editor supports manual clip arrangement and editing.",
      onlineHref: "pro-editor",
      steps: ["Add clips to the browser timeline.", "Arrange and trim the moments you want to keep.", "Preview the sequence and export your video."]
    },
    beatsclips: {
      title: "BeatsClips",
      category: "AUDIO",
      icon: "♫",
      description: "Prepare a music-led edit with Saffron's browser video and audio controls.",
      availability: "Related tools available",
      availabilityDescription: "Easily align your video cuts to music tracks on our multi-track timeline.",
      onlineHref: "pro-editor.html#tool=audio",
      steps: ["Choose your video and a music track.", "Adjust the music and video in the browser editor.", "Preview the mix and download the export."]
    },
    "ai-avatar": {
      title: "AI Avatar",
      category: "AI",
      icon: "◉",
      description: "Explore Saffron's AI creator tools and prepare a video concept in your browser.",
      availability: "AI tools workspace",
      availabilityDescription: "AI Avatar generation is not currently available. Explore the existing AI image, video, and voice workspaces.",
      onlineHref: "ai-tools.html",
      steps: ["Open the AI & Media Tools workspace.", "Choose an available AI image, video, or voice tool.", "Prepare your prompt and review the workspace preview."]
    }
  };

  const params = new URLSearchParams(window.location.search);
  const feature = features[params.get("feature") || ""];
  const title = document.getElementById("featureTitle");
  const steps = document.getElementById("featureSteps");

  if (!feature) {
    title.textContent = "Feature not found";
    document.getElementById("featureDescription").textContent = "This feature link is unavailable. Browse the Saffron tools to find a supported workflow.";
    document.getElementById("featureAvailability").textContent = "No feature selected";
    document.getElementById("featureAvailabilityDescription").textContent = "Choose a feature from the Products and Features menu.";
    document.getElementById("featureGuideHeading").textContent = "Explore Saffron tools";
    document.getElementById("featureGuideIntro").textContent = "Browse the current browser-based editing workspaces.";
    document.getElementById("featureOnlineLink").href = "index.html#tools";
    steps.innerHTML = '<article><span>1</span><h3>Browse available tools</h3><p>Choose an editing or AI workspace from Saffron.</p></article>';
    document.title = "Feature Not Found — Saffron";
    return;
  }

  title.textContent = feature.title;
  document.getElementById("featureBreadcrumb").textContent = feature.title;
  document.getElementById("featureCategory").textContent = `${feature.category} FEATURE`;
  document.getElementById("featureDescription").textContent = feature.description;
  document.getElementById("featureIcon").textContent = feature.icon;
  document.getElementById("featureAvailability").textContent = feature.availability;
  document.getElementById("featureAvailabilityDescription").textContent = feature.availabilityDescription;
  document.getElementById("featureOnlineLink").href = feature.onlineHref;
  if (params.get("feature") === "beatsclips") {
    const appLink = document.querySelector(".feature-actions .app-cta");
    const onlineLink = document.getElementById("featureOnlineLink");
    if (appLink && onlineLink) {
      appLink.classList.add("secondary");
      onlineLink.classList.remove("secondary");
      onlineLink.parentElement.prepend(onlineLink);
    }
  }
  document.getElementById("featureGuideIntro").textContent = `Follow these steps to continue with ${feature.title} in Saffron.`;
  steps.innerHTML = feature.steps.map((step, index) =>
    `<article><span>${index + 1}</span><h3>${["Choose your media", "Make your edit", "Preview and export"][index]}</h3><p>${step}</p></article>`
  ).join("");
  document.querySelector('meta[name="description"]').content = feature.description;
  document.title = `${feature.title} — Saffron`;
})();
