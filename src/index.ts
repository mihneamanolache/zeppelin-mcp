#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ZeppelinClient } from "./zeppelin-client.js";
import { registerAuthTools } from "./tools/auth.js";
import { registerNotebookTools } from "./tools/notebooks.js";
import { registerParagraphTools } from "./tools/paragraphs.js";
import { registerInterpreterTools } from "./tools/interpreter.js";

const ZEPPELIN_URL = process.env.ZEPPELIN_URL;
if (!ZEPPELIN_URL) {
  console.error("ZEPPELIN_URL environment variable is required");
  process.exit(1);
}

const SOCKS5_PROXY = process.env.SOCKS5_PROXY || undefined;

const client = new ZeppelinClient(ZEPPELIN_URL, SOCKS5_PROXY);

const server = new McpServer({
  name: "zeppelin-mcp",
  version: "1.0.0",
});

registerAuthTools(server, client);
registerNotebookTools(server, client);
registerParagraphTools(server, client);
registerInterpreterTools(server, client);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
