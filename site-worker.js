const SITE_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/main/ZyroXzyra_Studio_dengan_Zyra_AI.html";

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD" }
      });
    }

    if (url.pathname !== "/" &&
        url.pathname !== "/index.html" &&
        url.pathname !== "/ZyroXzyra_Studio_dengan_Zyra_AI.html") {
      return new Response("Not Found", { status: 404 });
    }

    try {
      const upstream = await fetch(SITE_HTML, {
        headers: { Accept: "text/html" },
        cf: { cacheTtl: 60, cacheEverything: true }
      });

      if (!upstream.ok) {
        return new Response("Website sedang disinkronkan. Silakan coba lagi.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" }
        });
      }

      const headers = new Headers(upstream.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "no-store");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

      return new Response(request.method === "HEAD" ? null : upstream.body, {
        status: 200,
        headers
      });
    } catch {
      return new Response("Website sementara tidak dapat mengambil halaman utama. Silakan coba lagi.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" }
      });
    }
  }
};
