export default {
  async fetch(request, env) {
    if (!env.SITE || typeof env.SITE.fetch !== "function") {
      return new Response("Site service binding belum tersedia.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    try {
      // Service Binding routes directly to bold-block-7710.
      // This avoids global fetch to another Worker in the same account,
      // which can trigger Cloudflare Error 1042.
      return await env.SITE.fetch(request);
    } catch {
      return new Response("Layanan website sementara tidak dapat dijangkau.", {
        status: 502,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }
  }
};
