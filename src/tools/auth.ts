import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZeppelinClient } from "../zeppelin-client.js";

export function registerAuthTools(server: McpServer, client: ZeppelinClient) {
  server.tool(
    "zeppelin_login",
    "Authenticate with Apache Zeppelin using username and password. Must be called before any other tools. Stores session cookie for subsequent requests.",
    {
      username: z.string().describe("Zeppelin username"),
      password: z.string().describe("Zeppelin password"),
    },
    async ({ username, password }) => {
      try {
        await client.authenticate(username, password);
        return {
          content: [
            {
              type: "text" as const,
              text: `Successfully authenticated as "${username}". Session cookie stored.`,
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            { type: "text" as const, text: `Login failed: ${error.message}` },
          ],
          isError: true,
        };
      }
    },
  );
}
