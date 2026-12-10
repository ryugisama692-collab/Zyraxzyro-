# Zyroxzyra Studio — Claude MCP Connector

This Worker exposes a remote Model Context Protocol (MCP) endpoint at `/mcp`.

## Included tools

- `studio_status` — check Workers AI and D1 availability.
- `ask_zyra` — send a prompt to Zyra AI.
- `generate_storyboard` — generate a structured animation storyboard.
- `list_projects`, `get_project`, `save_project`, `update_project`, `delete_project` — manage connector project records stored in D1.

Project records created through these MCP tools are stored in the `studio_projects` D1 table. They are not automatically synchronized with browser-local projects in the Studio UI unless the Studio frontend is separately updated to use these endpoints.

## Deploy

Run these commands from the repository root with Wrangler authenticated to the Cloudflare account that owns the configured D1 database:

```bash
npx wrangler d1 migrations apply zyroxzyra_accounts --remote
npx wrangler secret put MCP_API_KEY
npx wrangler deploy
```

When prompted for `MCP_API_KEY`, enter a newly generated random secret with at least 32 bytes of entropy. Do not commit the key to GitHub or paste it into source files. Keep a copy for the Claude connector setup.

The worker must have its existing Workers AI binding and D1 binding configured. The D1 migration is in `cloudflare/zyraxzyro/migrations`.

## Claude setup

1. Worker `zyraxzyro` is deployed on the account's workers.dev subdomain.
2. The public endpoint is `https://zyraxzyro.ryugisama692.workers.dev/mcp`.
3. In Claude, open **Customize → Connectors → Add custom connector** (the labels may vary by client).
4. Name it **Zyroxzyra Studio** and enter the full HTTPS MCP URL ending in `/mcp`.
5. Choose **API key** authentication and send the key as **Authorization: Bearer**.
6. Paste the same `MCP_API_KEY` value saved as the Cloudflare Worker secret, then add the connector.

## Smoke checks

- Open `https://zyraxzyro.ryugisama692.workers.dev/health` in a browser to check the Worker. The MCP endpoint itself accepts authenticated POST requests at `/mcp`.
- In Claude, connect the connector and call `studio_status`.
- Test `ask_zyra` and `generate_storyboard`.
- Test project CRUD using a small test project before storing important work.

## Security notes

The MCP endpoint rejects requests without the configured bearer key. Anyone who has this shared key can use all exposed tools, including project deletion. Do not share the key. Review destructive tool confirmations in Claude before allowing deletion.


## Sinkronisasi proyek dengan halaman Studio

Halaman storyboard Studio memiliki tombol **Simpan Proyek**, **Pilih proyek tersimpan**, **Muat**, dan **Segarkan**. Data proyek disimpan pada tabel D1 `studio_projects` yang sama dengan tools MCP `list_projects`, `get_project`, `save_project`, dan `update_project`. Dengan demikian, proyek yang Claude simpan dapat dimuat ke editor Studio, dan proyek yang Studio simpan dapat dibaca Claude.

Keamanan:
- Buat secret `STUDIO_API_KEY` yang berbeda dari `MCP_API_KEY`.
- Halaman Studio meminta `STUDIO_API_KEY` saat pertama kali pengguna memakai fitur proyek. Kunci hanya disimpan di memori halaman sampai halaman ditutup/di-refresh; tidak ditanam di HTML atau localStorage.
- Jangan gunakan ulang kunci MCP Claude sebagai kunci Studio.
- Endpoint proyek Studio memerlukan header `Authorization: Bearer <STUDIO_API_KEY>`.

Set secret Studio:
```bash
npx wrangler secret put STUDIO_API_KEY
```

Konektor MCP Claude tetap menggunakan `MCP_API_KEY` seperti petunjuk di atas.


## Deployment state (10 December 2026)

- Worker code with the MCP endpoint and Studio project API was deployed to `zyraxzyro` on 10 December 2026.
- The `studio_projects` D1 table and index were applied to the configured `zyroxzyra_accounts` database.
- Separate `MCP_API_KEY` and `STUDIO_API_KEY` Worker secrets have been configured. Their values are intentionally not stored in this repository.
- The Studio frontend calls `https://zyraxzyro.ryugisama692.workers.dev` directly, so it can work when the HTML is hosted on a separate static-site provider.
- Cloudflare confirmed the upload and secret-triggered deployments. Perform the browser `/health` check and Claude `studio_status` call after connecting to verify runtime behavior.
