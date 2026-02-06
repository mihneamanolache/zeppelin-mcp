# zeppelin-mcp

See README.md for full docs.

## Architecture

- **`src/index.ts`** — MCP server entry point, tool registration via `@modelcontextprotocol/sdk`
- **`src/zeppelin-client.ts`** — HTTP client wrapping `fetch` with cookie-based auth and optional SOCKS5 proxy
- **`src/tools/auth.ts`** — `zeppelin_login` tool
- **`src/tools/notebooks.ts`** — `list_notebooks`, `get_notebook`, `create_notebook`, `delete_notebook`
- **`src/tools/paragraphs.ts`** — `get_paragraph`, `update_paragraph`, `create_paragraph`, `delete_paragraph`, `run_paragraph`, `run_all_paragraphs`
- **`src/tools/interpreter.ts`** — `restart_interpreter`

## Key Details

- All tools use Zod schemas for input validation
- `ZeppelinClient` stores session cookie in memory (no file-based cookie jar)
- Zeppelin API returns `{ status: "OK", body: ... }` — client extracts `body` automatically
- SOCKS5 proxy support via `socks-proxy-agent`
- `prepublishOnly` script ensures build before `npm publish`
