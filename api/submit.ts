import type { VercelRequest, VercelResponse } from "@vercel/node";
import fetch from "node-fetch";

const ALLOWED_ORIGINS = [
  "https://forge.dexmiq.com",
];

function applyCors(req: VercelRequest, res: VercelResponse) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Credentials", "true");
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  applyCors(req, res);

  // ✅ PRE-FLIGHT
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "METHOD_NOT_ALLOWED" });
  }

  try {
    const { form, base64File, originalFilename } = req.body || {};

    if (!form || !base64File || !originalFilename) {
      return res.status(400).json({ ok: false, error: "INVALID_PAYLOAD" });
    }

    const payload = {
      form,
      base64File,
      originalFilename,
      secret: process.env.APPS_SCRIPT_SHARED_SECRET,
    };

    const response = await fetch(process.env.APPS_SCRIPT_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await response.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      console.error("Apps Script returned non-JSON:", text);
      return res.status(502).json({
        ok: false,
        error: "INVALID_APPS_SCRIPT_RESPONSE",
      });
    }

    return res.status(200).json(data);
  } catch (err: any) {
    console.error("Proxy error:", err);
    return res.status(500).json({
      ok: false,
      error: "PROXY_ERROR",
      message: err.message,
    });
  }
}
