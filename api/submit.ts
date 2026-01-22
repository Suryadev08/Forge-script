import fetch from "node-fetch";
import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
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
      secret: process.env.APPS_SCRIPT_SHARED_SECRET
    };

    const response = await fetch(
      process.env.APPS_SCRIPT_URL as string,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );

    const data = await response.json();
    return res.status(200).json(data);

  } catch (err: any) {
    console.error(err);
    return res.status(500).json({
      ok: false,
      error: "PROXY_ERROR",
      message: err.message
    });
  }
}
