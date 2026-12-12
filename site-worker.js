const SITE_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/main/ZyroXzyra_Studio_dengan_Zyra_AI.html";
const IG_VIEWER_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/main/ig-profile-viewer.html";

const IG_CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store" };
function decodeIG(value = "") {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function getIGMeta(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\const IG_VIEWER_HTML = "https://raw.githubusercontent.com/ryugisama692-collab/Zyraxzyro-/main/ig-profile-viewer.html";");
  const patterns = [
    new RegExp('<meta[^>]+property=["\\']' + escaped + '["\\'][^>]+content=["\\']([^"\\']*)["\\']', "i"),
    new RegExp('<meta[^>]+content=["\\']([^"\\']*)["\\'][^>]+property=["\\']' + escaped + '["\\']', "i")
  ];
  for (const pattern of patterns) { const match = html.match(pattern); if (match) return decodeIG(match[1]); }
  return "";
}
async function instagramProfile(request) {
  const username = (new URL(request.url).searchParams.get("username") || "").trim().replace(/^@/, "");
  const json = (body, status = 200) => Response.json(body, { status, headers: IG_CORS });
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(username)) return json({ ok: false, error: "Username Instagram tidak valid." }, 400);
  try {
    const upstream = await fetch("https://www.instagram.com/" + encodeURIComponent(username) + "/", {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "en-US,en;q=0.9" },
      redirect: "follow",
      cf: { cacheTtl: 120, cacheEverything: true }
    });
    if (upstream.status === 404) return json({ ok: false, error: "Profil tidak ditemukan atau tidak dapat diakses." }, 404);
    if (!upstream.ok) return json({ ok: false, error: "Instagram membatasi permintaan otomatis (HTTP " + upstream.status + "). Coba lagi nanti atau buka profil langsung." }, 502);
    const html = await upstream.text();
    const title = getIGMeta(html, "og:title");
    const description = getIGMeta(html, "og:description");
    const image = getIGMeta(html, "og:image");
    if (!title && !description && !image) return json({ ok: false, error: "Instagram tidak memberikan metadata profil. Profil mungkin privat, dibatasi, atau permintaan otomatis ditolak." }, 502);
    const stats = description.match(/([\\d.,KMB]+)\\s+Followers[,·]\\s*([\\d.,KMB]+)\\s+Following[,·]\\s*([\\d.,KMB]+)\\s+Posts/i);
    const nameMatch = title.match(/^(.+?)\\s*\\(@?[^)]+\\)/);
    return json({
      ok: true, username, name: nameMatch ? nameMatch[1].trim() : username, title, bio: description,
      image: /^https:\\/\\//i.test(image) ? image : null,
      followers: stats?.[1] || null, following: stats?.[2] || null, posts: stats?.[3] || null,
      profileUrl: "https://www.instagram.com/" + encodeURIComponent(username) + "/",
      note: "Hanya metadata publik yang diberikan Instagram. Angka atau bio dapat tidak tersedia dan bukan data real-time yang dijamin."
    });
  } catch {
    return json({ ok: false, error: "Tidak dapat menghubungi Instagram saat ini. Coba lagi nanti." }, 502);
  }
}


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/instagram/profile") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: IG_CORS });
      if (request.method !== "GET") return Response.json({ ok: false, error: "Method tidak didukung." }, { status: 405, headers: IG_CORS });
      return instagramProfile(request);
    }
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
