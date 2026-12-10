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

1. Deploy the Worker and identify its public Workers URL in the Cloudflare dashboard.
2. Confirm the public endpoint is `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp`.
3. In Claude, open **Customize → Connectors → Add custom connector** (the labels may vary by client).
4. Name it **Zyroxzyra Studio** and enter the full HTTPS MCP URL ending in `/mcp`.
5. Choose **API key** authentication and send the key as **Authorization: Bearer**.
6. Paste the same `MCP_API_KEY` value saved as the Cloudflare Worker secret, then add the connector.

## Smoke checks

- Open `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/health` in a browser to check the Worker. The MCP endpoint itself accepts authenticated POST requests at `/mcp`.
- In Claude, connect the connector and call `studio_status`.
- Test `ask_zyra` and `generate_storyboard`.
- Test project CRUD using a small test project before storing important work.

## Security notes

The MCP endpoint rejects requests without the configured bearer key. Anyone who has this shared key can use all exposed tools, including project deletion. Do not share the key. Review destructive tool confirmations in Claude before allowing deletion.
