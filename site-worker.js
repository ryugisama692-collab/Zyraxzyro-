const SITE_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/main/ZyroXzyra_Studio_dengan_Zyra_AI.html";
const IG_VIEWER_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/feature/ig-profile-viewer/ig-profile-viewer.html";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" || url.pathname.startsWith("/api/")) {
      if (!["GET", "POST", "OPTIONS"].includes(request.method)) {
        return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, POST, OPTIONS" } });
      }
      if (!env.AI_API || typeof env.AI_API.fetch !== "function") {
        return Response.json({ error: "AI service binding belum tersedia." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
      try {
        return await env.AI_API.fetch(request);
      } catch {
        return Response.json({ error: "Layanan Zyra AI sementara tidak dapat dijangkau." }, { status: 502, headers: { "Cache-Control": "no-store" } });
      }
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const isIgViewer = url.pathname === "/ig-profile-viewer" || url.pathname === "/ig-profile-viewer.html";
    if (!isIgViewer && url.pathname !== "/" && url.pathname !== "/index.html" && url.pathname !== "/ZyroXzyra_Studio_dengan_Zyra_AI.html") {
      return new Response("Not Found", { status: 404 });
    }
    try {
      const upstream = await fetch(isIgViewer ? IG_VIEWER_HTML : SITE_HTML, { headers: { Accept: "text/html" }, cf: { cacheTtl: 60, cacheEverything: true } });
      if (!upstream.ok) {
        return new Response("Website sedang disinkronkan. Silakan coba lagi.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" } });
      }
      const headers = new Headers(upstream.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "no-store");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      return new Response(request.method === "HEAD" ? null : upstream.body, { status: 200, headers });
    } catch {
      return new Response("Website sementara tidak dapat mengambil halaman utama. Silakan coba lagi.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" } });
    }
  }
};
