const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store"
};
const json = (body, status = 200) => Response.json(body, { status, headers: CORS });
function decode(value = "") {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function meta(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp('<meta[^>]+property=["\\']' + escaped + '["\\'][^>]+content=["\\']([^"\\']*)["\\']', "i"),
    new RegExp('<meta[^>]+content=["\\']([^"\\']*)["\\'][^>]+property=["\\']' + escaped + '["\\']', "i")
  ];
  for (const pattern of patterns) { const match = html.match(pattern); if (match) return decode(match[1]); }
  return "";
}
export async function handleInstagramProfile(request) {
  const url = new URL(request.url);
  const username = (url.searchParams.get("username") || "").trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(username)) {
    return json({ ok: false, error: "Username Instagram tidak valid." }, 400);
  }
  try {
    const upstream = await fetch("https://www.instagram.com/" + encodeURIComponent(username) + "/", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9"
      },
      redirect: "follow",
      cf: { cacheTtl: 120, cacheEverything: true }
    });
    if (upstream.status === 404) return json({ ok: false, error: "Profil tidak ditemukan atau tidak dapat diakses." }, 404);
    if (!upstream.ok) return json({ ok: false, error: "Instagram membatasi permintaan otomatis (HTTP " + upstream.status + "). Coba lagi nanti atau buka profil langsung." }, 502);
    const html = await upstream.text();
    const title = meta(html, "og:title");
    const description = meta(html, "og:description");
    const image = meta(html, "og:image");
    if (!title && !description && !image) {
      return json({ ok: false, error: "Instagram tidak memberikan metadata profil. Profil mungkin privat, dibatasi, atau permintaan otomatis ditolak." }, 502);
    }
    const stats = description.match(/([\d.,KMB]+)\s+Followers[,·]\s*([\d.,KMB]+)\s+Following[,·]\s*([\d.,KMB]+)\s+Posts/i);
    const nameMatch = title.match(/^(.+?)\s*\(@?[^)]+\)/);
    return json({
      ok: true,
      username,
      name: nameMatch ? nameMatch[1].trim() : username,
      title,
      bio: description,
      image: /^https:\/\//i.test(image) ? image : null,
      followers: stats?.[1] || null,
      following: stats?.[2] || null,
      posts: stats?.[3] || null,
      profileUrl: "https://www.instagram.com/" + encodeURIComponent(username) + "/",
      source: "Instagram public page metadata",
      note: "Hanya metadata publik yang diberikan Instagram. Angka atau bio dapat tidak tersedia dan bukan data real-time yang dijamin."
    });
  } catch {
    return json({ ok: false, error: "Tidak dapat menghubungi Instagram saat ini. Coba lagi nanti." }, 502);
  }
}
