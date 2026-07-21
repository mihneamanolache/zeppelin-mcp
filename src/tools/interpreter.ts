import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZeppelinClient } from "../zeppelin-client.js";

export function registerInterpreterTools(
  server: McpServer,
  client: ZeppelinClient,
) {
  server.tool(
    "restart_interpreter",
    "Restart a Zeppelin interpreter by setting name (e.g. 'spark', 'python', 'sh', 'md') for a specific notebook. A notebookId is required so the restart is always scoped to one notebook.",
    {
      interpreterName: z
        .string()
        .describe(
          "Interpreter setting name (e.g. 'spark', 'python', 'sh', 'md')",
        ),
      notebookId: z
        .string()
        .describe(
          "Notebook ID to scope the restart to a specific notebook (required — a restart without it would affect all notebooks)",
        ),
    },
    async ({ interpreterName, notebookId }) => {
      try {
        if (!notebookId) {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: notebookId is required to restart an interpreter. A restart without a notebookId would restart the interpreter globally across all notebooks, which is not allowed.",
              },
            ],
            isError: true,
          };
        }
        await client.put(
          `/api/interpreter/setting/restart/${interpreterName}`,
          { noteId: notebookId },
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
