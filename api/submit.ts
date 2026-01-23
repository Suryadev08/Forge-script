import type { VercelRequest, VercelResponse } from "@vercel/node";

const ALLOWED_ORIGIN = "https://forge.dexmiq.com";

function setCors(res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // --- CORS preflight ---
  if (req.method === "OPTIONS") {
    setCors(res);
    return res.status(204).end();
  }

  setCors(res);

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
      return res.status(500).json({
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
