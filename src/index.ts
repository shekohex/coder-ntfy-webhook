import { transformPayload } from "./transformer";
import type { CoderWebhook } from "./types";

const NTFY_URL = process.env.NTFY_URL || "https://ntfy.sh";
const NTFY_TOPIC = process.env.NTFY_TOPIC || "coder-alerts";
const NTFY_USER = process.env.NTFY_USERNAME;
const NTFY_PASS = process.env.NTFY_PASSWORD;

export const server = Bun.serve({
  port: process.env.PORT || 3000,
  async fetch(req) {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const coderPayload = await req.json() as CoderWebhook;
      const ntfyPayload = transformPayload(coderPayload, NTFY_TOPIC);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (NTFY_USER && NTFY_PASS) {
        const auth = Buffer.from(`${NTFY_USER}:${NTFY_PASS}`).toString("base64");
        headers["Authorization"] = `Basic ${auth}`;
      }

      // Post to Ntfy
      const ntfyRes = await fetch(NTFY_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(ntfyPayload),
      });

      if (!ntfyRes.ok) {
        const errorText = await ntfyRes.text();
        console.error("Ntfy error:", errorText);
        return new Response(errorText || "Error sending to Ntfy", { status: 502 });
      }

      const bodyText = await ntfyRes.text();
      const contentType = ntfyRes.headers.get("content-type") ?? "text/plain";
      return new Response(bodyText, { status: ntfyRes.status, headers: { "content-type": contentType } });
    } catch (e) {
      console.error(e);
      return new Response("Bad Request", { status: 400 });
    }
  },
});

console.log(`Listening on port ${server.port}`);
