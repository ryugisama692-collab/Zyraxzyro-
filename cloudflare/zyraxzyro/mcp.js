const PROTOCOL_VERSION = "2025-03-26";
const MODEL = "@cf/qwen/qwen3.8-27b";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version",
  "Cache-Control": "no-store"
};
const json = (body, status = 200, extra = {}) =>
  Response.json(body, { status, headers: { ...cors, ...extra } });
const textResult = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }]
});
const tools = [
  {
    name: "studio_status",
    description: "Memeriksa status layanan Zyroxzyra Studio, Workers AI, dan database proyek.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "ask_zyra",
    description: "Mengirim pertanyaan atau instruksi kreatif ke Zyra AI dan menerima jawabannya.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Pertanyaan atau instruksi untuk Zyra AI." },
        context: { type: "string", description: "Konteks proyek opsional." }
      },
      required: ["prompt"], additionalProperties: false
    }
  },
  {
    name: "generate_storyboard",
    description: "Membuat paket storyboard animasi berisi cerita, karakter, dan adegan.",
    inputSchema: {
      type: "object",
      properties: {
        idea: { type: "string", description: "Ide atau premis animasi." },
        genre: { type: "string", description: "Genre atau gaya animasi, misalnya Roblox 3D." },
        duration_seconds: { type: "integer", minimum: 10, maximum: 300 }
      },
      required: ["idea"], additionalProperties: false
    }
  },
  {
    name: "list_projects",
    description: "Menampilkan daftar proyek yang tersimpan di Zyroxzyra Studio.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "integer", minimum: 1, maximum: 100 } },
      additionalProperties: false
    }
  },
  {
    name: "get_project",
    description: "Membaca satu proyek berdasarkan ID proyek.",
    inputSchema: {
      type: "object", properties: { project_id: { type: "string" } },
      required: ["project_id"], additionalProperties: false
    }
  },
  {
    name: "save_project",
    description: "Menyimpan proyek baru ke database Zyroxzyra Studio.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        project_data: { type: "object", description: "Data proyek dalam format JSON." }
      },
      required: ["title", "project_data"], additionalProperties: false
    }
  },
  {
    name: "update_project",
    description: "Memperbarui judul, deskripsi, atau data proyek yang sudah ada.",
    inputSchema: {
      type: "object",
      properties: {
        project_id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        project_data: { type: "object" }
      },
      required: ["project_id"], additionalProperties: false
    }
  },
  {
    name: "delete_project",
    description: "Menghapus proyek secara permanen setelah pengguna meminta penghapusan.",
    inputSchema: {
      type: "object", properties: { project_id: { type: "string" } },
      required: ["project_id"], additionalProperties: false
    }
  }
];

function cleanText(value) {
  return String(value ?? "").replace(/<think>[\\s\\S]*?<\\/think>/gi, "").trim();
}
function parseJsonText(value) {
  const s = cleanText(value).replace(/^\uFEFF/, "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("Model tidak mengembalikan JSON yang valid.");
  return JSON.parse(s.slice(a, b + 1));
}
function isAuthorized(request, env) {
  const secret = env.MCP_API_KEY;
  if (!secret || secret.length < 24) return false;
  return request.headers.get("Authorization") === `Bearer ${secret}`;
}
async function callTool(name, args, env) {
  if (name === "studio_status") {
    let database = "unavailable";
    if (env.DB) {
      try {
        await env.DB.prepare("SELECT 1").first();
        database = "ready";
      } catch { database = "not_ready"; }
    }
    return { service: "Zyroxzyra Studio MCP", ai_available: Boolean(env.AI), database };
  }
  if (name === "ask_zyra") {
    if (!env.AI) throw new Error("Workers AI belum terhubung.");
    const prompt = String(args.prompt || "").trim().slice(0, 5000);
    if (!prompt) throw new Error("Prompt tidak boleh kosong.");
    const context = String(args.context || "").slice(0, 3000);
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: "Kamu adalah Zyra AI, asisten profesional Zyroxzyra Studio untuk produksi animasi, storyboard, karakter, dialog, prompt visual, dan pengelolaan proyek. Jawab dalam bahasa pengguna dan jangan mengaku melakukan tindakan yang belum dilakukan." },
        { role: "user", content: (context ? "KONTEKS PROYEK:\\n" + context + "\\n\\n" : "") + prompt }
      ],
      max_completion_tokens: 1800, temperature: 0.65, reasoning_effort: "low"
    });
    const answer = cleanText(result?.response || result?.result?.response || result?.choices?.[0]?.message?.content || "");
    if (!answer) throw new Error("Zyra AI tidak mengembalikan jawaban.");
    return { reply: answer, model: MODEL };
  }
  if (name === "generate_storyboard") {
    if (!env.AI) throw new Error("Workers AI belum terhubung.");
    const idea = String(args.idea || "").trim().slice(0, 3000);
    if (idea.length < 3) throw new Error("Ide animasi minimal 3 karakter.");
    const duration = Math.max(10, Math.min(300, Number(args.duration_seconds) || 60));
    const genre = String(args.genre || "Roblox 3D").slice(0, 80);
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: "Kamu sutradara animasi dan storyboard artist Zyroxzyra Studio. Hasilkan JSON valid saja, tanpa markdown. Bahasa Indonesia untuk teks cerita, prompt visual berbahasa Inggris." },
        { role: "user", content: `Buat paket produksi animasi. Ide: ${idea}. Genre: ${genre}. Durasi: ${duration} detik. Buat 4-8 adegan berurutan, karakter konsisten, pembukaan-konflik-klimaks-penutup. Format: {"title":"...","summary":"...","moral":"...","characters":[{"name":"...","description":"..."}],"scenes":[{"title":"...","duration_seconds":10,"dialogue":"...","visual_prompt":"...","camera":"...","action":"..."}]}` }
      ],
      max_completion_tokens: 3000, temperature: 0.75, reasoning_effort: "low"
    });
    const raw = result?.response || result?.result?.response || result?.choices?.[0]?.message?.content || "";
    return parseJsonText(raw);
  }
  if (!env.DB) throw new Error("Database D1 belum terhubung.");
  if (name === "list_projects") {
    const limit = Math.max(1, Math.min(100, Number(args.limit) || 30));
    const result = await env.DB.prepare("SELECT id, title, description, created_at, updated_at FROM studio_projects ORDER BY updated_at DESC LIMIT ?").bind(limit).all();
    return { projects: result.results || [] };
  }
  if (name === "get_project") {
    const id = String(args.project_id || "").trim();
    const row = await env.DB.prepare("SELECT id, title, description, project_data, created_at, updated_at FROM studio_projects WHERE id = ?").bind(id).first();
    if (!row) throw new Error("Proyek tidak ditemukan.");
    return { ...row, project_data: JSON.parse(row.project_data) };
  }
  if (name === "save_project") {
    const title = String(args.title || "").trim().slice(0, 180);
    if (!title) throw new Error("Judul proyek wajib diisi.");
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const description = String(args.description || "").slice(0, 3000);
    const data = JSON.stringify(args.project_data ?? {});
    if (data.length > 500000) throw new Error("Data proyek terlalu besar (maksimal 500 KB).");
    await env.DB.prepare("INSERT INTO studio_projects (id, title, description, project_data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, title, description, data, now, now).run();
    return { saved: true, project_id: id, title, updated_at: now };
  }
  if (name === "update_project") {
    const id = String(args.project_id || "").trim();
    const existing = await env.DB.prepare("SELECT id, title, description, project_data FROM studio_projects WHERE id = ?").bind(id).first();
    if (!existing) throw new Error("Proyek tidak ditemukan.");
    const title = args.title === undefined ? existing.title : String(args.title).trim().slice(0, 180);
    const description = args.description === undefined ? existing.description : String(args.description).slice(0, 3000);
    const data = args.project_data === undefined ? existing.project_data : JSON.stringify(args.project_data);
    if (!title || data.length > 500000) throw new Error("Judul kosong atau data proyek terlalu besar.");
    const now = new Date().toISOString();
    await env.DB.prepare("UPDATE studio_projects SET title = ?, description = ?, project_data = ?, updated_at = ? WHERE id = ?")
      .bind(title, description, data, now, id).run();
    return { updated: true, project_id: id, title, updated_at: now };
  }
  if (name === "delete_project") {
    const id = String(args.project_id || "").trim();
    const result = await env.DB.prepare("DELETE FROM studio_projects WHERE id = ?").bind(id).run();
    if (!result.meta?.changes) throw new Error("Proyek tidak ditemukan.");
    return { deleted: true, project_id: id };
  }
  throw new Error("Tool tidak dikenal.");
}

export async function handleMcpRequest(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== "/mcp") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method === "GET") {
    return json({ service: "Zyroxzyra Studio MCP", transport: "Streamable HTTP", endpoint: "/mcp", authenticated: true });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!isAuthorized(request, env)) return json({ error: "Unauthorized. Configure MCP_API_KEY as a Cloudflare Worker secret." }, 401, { "WWW-Authenticate": "Bearer" });
  let message;
  try { message = await request.json(); }
  catch { return json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }, 400); }
  if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return json({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid Request" }, id: message?.id ?? null }, 400);
  }
  if (message.method.startsWith("notifications/")) return new Response(null, { status: 202, headers: cors });
  const id = message.id ?? null;
  try {
    let result;
    if (message.method === "initialize") {
      result = {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "zyroxzyra-studio", version: "1.0.0" },
        instructions: "Konektor resmi Zyroxzyra Studio. Gunakan tools untuk bertanya kepada Zyra AI, membuat storyboard, dan mengelola proyek Studio."
      };
    } else if (message.method === "ping") {
      result = {};
    } else if (message.method === "tools/list") {
      result = { tools };
    } else if (message.method === "tools/call") {
      const name = message.params?.name;
      const args = message.params?.arguments || {};
      const value = await callTool(name, args, env);
      result = { content: textResult(value).content, structuredContent: value, isError: false };
    } else {
      return json({ jsonrpc: "2.0", error: { code: -32601, message: "Method not found" }, id });
    }
    return json({ jsonrpc: "2.0", result, id });
  } catch (error) {
    return json({
      jsonrpc: "2.0",
      result: { content: [{ type: "text", text: String(error?.message || error) }], isError: true },
      id
    });
  }
}
