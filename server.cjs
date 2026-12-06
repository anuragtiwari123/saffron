const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const paymentApiPort = Number(process.env.PAYMENT_API_PORT || 3000);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webm": "video/webm",
  ".mp4": "video/mp4"
};

http.createServer((request, response) => {
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.setHeader("Cross-Origin-Embedder-Policy", "require-corp");

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  if (pathname === "/api/payments" || pathname.startsWith("/api/payments/") ||
      pathname === "/api/ai/credits" || pathname.startsWith("/api/ai/credits/")) {
    const proxyRequest = http.request({
      hostname: "127.0.0.1",
      port: paymentApiPort,
      path: request.url,
      method: request.method,
      headers: {
        ...request.headers,
        host: `127.0.0.1:${paymentApiPort}`
      }
    }, (proxyResponse) => {
      response.writeHead(proxyResponse.statusCode || 502, proxyResponse.headers);
      proxyResponse.pipe(response);
    });

    proxyRequest.on("error", (error) => {
      console.error("Payment API proxy failed:", error.message);
      if (response.headersSent) {
        response.destroy();
        return;
      }
      response.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({
        detail: `Checkout API is unavailable. Start the payment server on port ${paymentApiPort}.`
      }));
    });
    request.pipe(proxyRequest);
    return;
  }

  if (["/multitrack", "/multitrack/", "/multitrack.html", "/pro-editor/"].includes(pathname)) {
    const search = new URL(request.url, "http://localhost").search;
    response.writeHead(308, { Location: `/pro-editor${search}` });
    response.end();
    return;
  }

  const pathSegments = pathname.split("/").filter(Boolean);
  const containsSensitivePath = pathSegments.some((segment) =>
    segment.startsWith(".") ||
    /^firebase-key\.json$/i.test(segment) ||
    /service.?account.*\.json$/i.test(segment)
  );
  if (containsSensitivePath) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const requestedPath = pathname === "/" ? "/index.html" : pathname === "/pro-editor" ? "/pro-editor.html" : pathname;
  const filePath = path.resolve(root, "." + requestedPath);
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.setHeader("Content-Type", types[path.extname(filePath).toLowerCase()] || "application/octet-stream");
    fs.createReadStream(filePath).pipe(response);
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`ClipCraft running at http://localhost:${port}`);
});


