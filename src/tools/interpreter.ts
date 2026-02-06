import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZeppelinClient } from "../zeppelin-client.js";

export function registerInterpreterTools(
  server: McpServer,
  client: ZeppelinClient,
) {
  server.tool(
    "restart_interpreter",
    "Restart a Zeppelin interpreter by setting name (e.g. 'spark', 'python', 'sh', 'md'). Optionally scope to a specific notebook.",
    {
      interpreterName: z
        .string()
        .describe(
          "Interpreter setting name (e.g. 'spark', 'python', 'sh', 'md')",
        ),
      notebookId: z
        .string()
        .optional()
        .describe(
          "Optional notebook ID to scope the restart to a specific notebook",
        ),
    },
    async ({ interpreterName, notebookId }) => {
      try {
        const body: Record<string, unknown> = {};
        if (notebookId) {
          body.noteId = notebookId;
        }
        await client.put(
          `/api/interpreter/setting/restart/${interpreterName}`,
          body,
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Interpreter '${interpreterName}' restarted.`,
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Error: ${error.message || error}`,
            },
          ],
          isError: true,
        };
      }
    },
  );
}
