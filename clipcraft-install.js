(() => {
  const installButton = document.getElementById("installAppButton");
  const installStatus = document.getElementById("installAppStatus");
  const qrLink = document.getElementById("appQrLink");
  const qrSvg = document.getElementById("appQrCode");
  const websiteUrl = window.location.protocol === "file:" || window.location.origin === "null"
    ? new URL(".", window.location.href).href
    : `${window.location.origin}/`;
  let deferredInstallPrompt = null;

  if (qrLink && qrSvg) {
    qrLink.href = websiteUrl;
    try {
      renderQrCode(qrSvg, websiteUrl);
    } catch (error) {
      console.error("Could not generate the Saffron QR code:", error);
      if (installStatus) installStatus.textContent = "The QR code could not be generated. Open this page's address on your device.";
    }
  }

  const shareUrl = encodeURIComponent(websiteUrl);
  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
    x: `https://twitter.com/intent/tweet?url=${shareUrl}&text=Create%20with%20Saffron`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`Create with Saffron: ${websiteUrl}`)}`
  };
  const updateShareLinks = () => {
    document.querySelectorAll("[data-social-share]").forEach((link) => {
      const url = shareLinks[link.dataset.socialShare];
      if (url) link.href = url;
    });
  };
  if (document.readyState !== "complete") {
    document.addEventListener("DOMContentLoaded", updateShareLinks, { once: true });
  } else {
    updateShareLinks();
  }

  if (installButton && installStatus) {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.disabled = false;
      installStatus.textContent = "Saffron is ready to install on this device.";
    });

    installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) {
        installStatus.textContent = "Install is not available in this browser yet. Use the browser menu to install or add this page to your home screen.";
        return;
      }

      const installPrompt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      installButton.disabled = true;
      try {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        installStatus.textContent = choice.outcome === "accepted"
          ? "Saffron is being installed."
          : "Installation was cancelled.";
      } catch (error) {
        console.error("The Saffron install prompt failed:", error);
        installStatus.textContent = "The install prompt could not be opened. Try the browser menu instead.";
      } finally {
        installButton.disabled = false;
      }
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installStatus.textContent = "Saffron was installed successfully.";
    });
  }

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Could not register the Saffron service worker:", error);
    });
  }

  function renderQrCode(svg, value) {
    const bytes = new TextEncoder().encode(value);
    const dataWordsByVersion = [19, 34, 55, 80, 108];
    const eccWordsByVersion = [7, 10, 15, 20, 26];
    const byteCapacities = [17, 32, 53, 78, 106];
    const version = byteCapacities.findIndex((capacity) => bytes.length <= capacity) + 1;
    if (!version) throw new Error("The website address is too long for this QR code.");

    const bits = [];
    appendBits(bits, 0b0100, 4);
    appendBits(bits, bytes.length, 8);
    bytes.forEach((byte) => appendBits(bits, byte, 8));
    const dataCapacity = dataWordsByVersion[version - 1] * 8;
    for (let i = 0; i < Math.min(4, dataCapacity - bits.length); i++) bits.push(0);
    while (bits.length % 8) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
    }
    for (let pad = 0; data.length < dataWordsByVersion[version - 1]; pad++) {
      data.push(pad % 2 ? 0x11 : 0xec);
    }

    const codewords = data.concat(reedSolomonRemainder(data, eccWordsByVersion[version - 1]));
    const size = version * 4 + 17;
    const matrix = Array.from({ length: size }, () => Array(size).fill(null));
    const setFunction = (x, y, dark) => { matrix[y][x] = dark; };
    drawFinder(matrix, 0, 0);
    drawFinder(matrix, size - 7, 0);
    drawFinder(matrix, 0, size - 7);
    for (let i = 8; i < size - 8; i++) {
      if (matrix[6][i] === null) setFunction(i, 6, i % 2 === 0);
      if (matrix[i][6] === null) setFunction(6, i, i % 2 === 0);
    }
    if (version > 1) drawAlignment(matrix, size - 7, size - 7);
    drawFormatBits(matrix, 0);

    let bitIndex = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vertical = 0; vertical < size; vertical++) {
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vertical : vertical;
        for (let offset = 0; offset < 2; offset++) {
          const x = right - offset;
          if (matrix[y][x] !== null) continue;
          const byte = codewords[bitIndex >>> 3] || 0;
          const dataBit = ((byte >>> (7 - (bitIndex & 7))) & 1) !== 0;
          setFunction(x, y, dataBit !== ((x + y) % 2 === 0));
          bitIndex++;
        }
      }
    }

    const path = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size;) {
        if (!matrix[y][x]) { x++; continue; }
        const start = x;
        while (x < size && matrix[y][x]) x++;
        path.push(`M${start + 4} ${y + 4}h${x - start}v1h-${x - start}z`);
      }
    }

    svg.setAttribute("viewBox", `0 0 ${size + 8} ${size + 8}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("focusable", "false");
    svg.replaceChildren();
    const namespace = "http://www.w3.org/2000/svg";
    const background = document.createElementNS(namespace, "rect");
    background.setAttribute("width", String(size + 8));
    background.setAttribute("height", String(size + 8));
    background.setAttribute("fill", "#fff");
    const modules = document.createElementNS(namespace, "path");
    modules.setAttribute("d", path.join(""));
    modules.setAttribute("fill", "#11131a");
    svg.append(background, modules);
  }

  function appendBits(bits, value, length) {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  }

  function reedSolomonRemainder(data, degree) {
    const exp = new Uint8Array(512);
    const log = new Uint8Array(256);
    let value = 1;
    for (let i = 0; i < 255; i++) {
      exp[i] = value;
      log[value] = i;
      value <<= 1;
      if (value & 0x100) value ^= 0x11d;
    }
    for (let i = 255; i < exp.length; i++) exp[i] = exp[i - 255];
    const multiply = (left, right) => left && right ? exp[log[left] + log[right]] : 0;
    let generator = [1];
    for (let i = 0; i < degree; i++) {
      const next = Array(generator.length + 1).fill(0);
      generator.forEach((coefficient, index) => {
        next[index] ^= coefficient;
        next[index + 1] ^= multiply(coefficient, exp[i]);
      });
      generator = next;
    }
    const remainder = Array(degree).fill(0);
    data.forEach((byte) => {
      const factor = byte ^ remainder.shift();
      remainder.push(0);
      for (let i = 0; i < degree; i++) remainder[i] ^= multiply(generator[i + 1], factor);
    });
    return remainder;
  }

  function drawFinder(matrix, left, top) {
    const size = matrix.length;
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const x = left + dx;
        const y = top + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const inside = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
        const distance = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
        matrix[y][x] = inside && distance !== 2;
      }
    }
  }

  function drawAlignment(matrix, centerX, centerY) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        matrix[centerY + dy][centerX + dx] = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
      }
    }
  }

  function drawFormatBits(matrix, mask) {
    const size = matrix.length;
    const data = (1 << 3) | mask;
    let remainder = data;
    for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    const format = ((data << 10) | remainder) ^ 0x5412;
    const set = (x, y, index) => { matrix[y][x] = ((format >>> index) & 1) !== 0; };
    for (let i = 0; i <= 5; i++) set(8, i, i);
    set(8, 7, 6);
    set(8, 8, 7);
    set(7, 8, 8);
    for (let i = 9; i < 15; i++) set(14 - i, 8, i);
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, i);
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, i);
    matrix[size - 8][8] = true;
  }
})();
