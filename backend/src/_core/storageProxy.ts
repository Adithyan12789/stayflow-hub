import type { FastifyInstance } from "fastify";
import { ENV } from "./env";

export function registerStorageProxy(app: FastifyInstance) {
  app.get<{ Params: { "*": string } }>("/manus-storage/*", async (req, res) => {
    const key = req.params["*"];
    if (!key) {
      return res.code(400).send("Missing storage key");
    }

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      return res.code(500).send("Storage proxy not configured");
    }

    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        return res.code(502).send("Storage backend error");
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        return res.code(502).send("Empty signed URL from backend");
      }

      res.header("Cache-Control", "no-store");
      return res.redirect(url, 307);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      return res.code(502).send("Storage proxy error");
    }
  });
}
