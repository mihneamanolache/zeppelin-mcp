import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ZeppelinClient } from "../zeppelin-client.js";

interface ParagraphResult {
  id: string;
  text?: string;
  status?: string;
  results?: {
    code?: string;
    msg?: Array<{ type: string; data: string }>;
  };
}

function formatOutput(result: ParagraphResult): string {
  let text = `Paragraph: ${result.id}\n`;
  text += `Status: ${result.status || "UNKNOWN"}\n`;
  if (result.text !== undefined) {
    text += `\nText:\n${result.text}\n`;
  }
  if (result.results?.msg) {
    text += `\nOutput (${result.results.code || "UNKNOWN"}):\n`;
    for (const msg of result.results.msg) {
      if (msg.data) {
        text += msg.data;
      }
    }
  }
  return text;
}

function wrapError(error: any) {
  return {
    content: [
      { type: "text" as const, text: `Error: ${error.message || error}` },
    ],
    isError: true,
  };
}

export function registerParagraphTools(
  server: McpServer,
  client: ZeppelinClient,
) {
  server.tool(
    "get_paragraph",
    "Read a single paragraph's text and output from a notebook.",
    {
      notebookId: z.string().describe("The notebook ID"),
      paragraphId: z.string().describe("The paragraph ID"),
    },
    async ({ notebookId, paragraphId }) => {
      try {
        const para = await client.get<ParagraphResult>(
          `/api/notebook/${notebookId}/paragraph/${paragraphId}`,
        );
        return {
          content: [{ type: "text" as const, text: formatOutput(para) }],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "update_paragraph",
    "Update a paragraph's text. Use this to write or modify code in a paragraph.",
    {
      notebookId: z.string().describe("The notebook ID"),
      paragraphId: z.string().describe("The paragraph ID"),
      text: z
        .string()
        .describe(
          "The new paragraph text (include interpreter directive like %pyspark on the first line)",
        ),
    },
    async ({ notebookId, paragraphId, text }) => {
      try {
        await client.put(
          `/api/notebook/${notebookId}/paragraph/${paragraphId}`,
          { text },
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Paragraph ${paragraphId} updated.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "create_paragraph",
    "Add a new paragraph to a notebook. Optionally specify text and position index.",
    {
      notebookId: z.string().describe("The notebook ID"),
      text: z
        .string()
        .optional()
        .describe("The paragraph text (default: empty)"),
      index: z
        .number()
        .optional()
        .describe(
          "Position to insert at (0-based). Omit to append at the end.",
        ),
    },
    async ({ notebookId, text, index }) => {
      try {
        const body: Record<string, unknown> = {
          title: "",
          text: text || "",
        };
        if (index !== undefined) {
          body.index = index;
        }
        const paragraphId = await client.post<string>(
          `/api/notebook/${notebookId}/paragraph`,
          body,
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Paragraph created with ID: ${paragraphId}`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "delete_paragraph",
    "Remove a paragraph from a notebook.",
    {
      notebookId: z.string().describe("The notebook ID"),
      paragraphId: z.string().describe("The paragraph ID"),
    },
    async ({ notebookId, paragraphId }) => {
      try {
        await client.del(
          `/api/notebook/${notebookId}/paragraph/${paragraphId}`,
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Paragraph ${paragraphId} deleted.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "run_paragraph",
    "Execute a single paragraph and return its output. This is a synchronous call that waits for execution to complete.",
    {
      notebookId: z.string().describe("The notebook ID"),
      paragraphId: z.string().describe("The paragraph ID"),
    },
    async ({ notebookId, paragraphId }) => {
      try {
        const result = await client.post<ParagraphResult>(
          `/api/notebook/run/${notebookId}/${paragraphId}`,
          {},
        );
        return {
          content: [{ type: "text" as const, text: formatOutput(result) }],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "stop_paragraph",
    "Cancel a running paragraph.",
    {
      notebookId: z.string().describe("The notebook ID"),
      paragraphId: z.string().describe("The paragraph ID"),
    },
    async ({ notebookId, paragraphId }) => {
      try {
        await client.del(
          `/api/notebook/job/${notebookId}/${paragraphId}`,
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Paragraph ${paragraphId} stopped.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "run_all_paragraphs",
    "Execute all paragraphs in a notebook sequentially.",
    {
      notebookId: z.string().describe("The notebook ID"),
    },
    async ({ notebookId }) => {
      try {
        await client.post(`/api/notebook/job/${notebookId}`, {});
        return {
          content: [
            {
              type: "text" as const,
              text: `All paragraphs in notebook ${notebookId} are now running.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );

  server.tool(
    "stop_all_paragraphs",
    "Cancel all running paragraphs in a notebook.",
    {
      notebookId: z.string().describe("The notebook ID"),
    },
    async ({ notebookId }) => {
      try {
        await client.del(`/api/notebook/job/${notebookId}`);
        return {
          content: [
            {
              type: "text" as const,
              text: `All paragraphs in notebook ${notebookId} stopped.`,
            },
          ],
        };
      } catch (error: any) {
        return wrapError(error);
      }
    },
  );
}
