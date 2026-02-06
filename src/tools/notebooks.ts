import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZeppelinClient } from "../zeppelin-client.js";

interface ZeppelinNotebookListItem {
  id: string;
  path: string;
}

interface ZeppelinParagraph {
  id: string;
  text?: string;
  status?: string;
  results?: {
    code?: string;
    msg?: Array<{ type: string; data: string }>;
  };
}

interface ZeppelinNotebook {
  id: string;
  name: string;
  paragraphs: ZeppelinParagraph[];
}

function formatParagraph(p: ZeppelinParagraph): string {
  let out = `--- Paragraph ${p.id} [${p.status || "UNKNOWN"}] ---\n`;
  out += p.text || "(empty)";
  if (p.results?.msg) {
    out += "\n\n>> Output:\n";
    for (const msg of p.results.msg) {
      if (msg.data) {
        out += msg.data;
      }
    }
  }
  return out;
}

function wrapError(error: any) {
  return {
    content: [
      { type: "text" as const, text: `Error: ${error.message || error}` },
    ],
    isError: true,
  };
}

export function registerNotebookTools(
  server: McpServer,
  client: ZeppelinClient,
) {
  server.tool(
    "list_notebooks",
    "List all notebooks in Zeppelin. Returns notebook IDs and paths.",
    {},
    async () => {
      try {
        const notebooks =
          await client.get<ZeppelinNotebookListItem[]>("/api/notebook");
        const lines = notebooks.map((n) => `${n.id}  ${n.path}`);
        return {
          content: [
            {
              type: "text" as const,
              text:
                lines.length > 0 ? lines.join("\n") : "No notebooks found.",
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "get_notebook",
    "Get a notebook's full content including all paragraphs with their IDs, text, and status.",
    {
      notebookId: z.string().describe("The notebook ID"),
    },
    async ({ notebookId }) => {
      try {
        const notebook = await client.get<ZeppelinNotebook>(
          `/api/notebook/${notebookId}`,
        );
        let text = `Notebook: ${notebook.name} (${notebook.id})\n`;
        text += `Paragraphs: ${notebook.paragraphs.length}\n\n`;
        for (const p of notebook.paragraphs) {
          text += formatParagraph(p) + "\n\n";
        }
        return { content: [{ type: "text" as const, text }] };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "create_notebook",
    "Create a new notebook at the given path. Path uses '/' as folder separator (e.g. 'folder/notebook_name').",
    {
      name: z
        .string()
        .describe("Notebook path/name (e.g. 'my_folder/my_notebook')"),
    },
    async ({ name }) => {
      try {
        const notebookId = await client.post<string>("/api/notebook", {
          name,
        });
        return {
          content: [
            {
              type: "text" as const,
              text: `Notebook created with ID: ${notebookId}`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "delete_notebook",
    "Delete a notebook by ID. This action is irreversible.",
    {
      notebookId: z.string().describe("The notebook ID to delete"),
    },
    async ({ notebookId }) => {
      try {
        await client.del(`/api/notebook/${notebookId}`);
        return {
          content: [
            {
              type: "text" as const,
              text: `Notebook ${notebookId} deleted.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );
}
