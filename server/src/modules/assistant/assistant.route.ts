import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth.middleware.ts";
import { requireClientOrigin } from "../../middleware/client-origin.middleware.ts";
import { searchDoctors } from "../doctors/doctors.service.ts";

export const assistantRouter = Router();

async function requestGemini(url: string, init: RequestInit) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, init);
      if ((response.status < 500 && response.status !== 429) || attempt === 2) return response;
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    } catch (error) {
      lastError = error;
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gemini connection failed.");
}

assistantRouter.post("/chat", requireClientOrigin, requireAuth, requireRoles("patient"), async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) { res.status(503).json({ success: false, message: "AI assistant is not configured. Set GEMINI_API_KEY on the server." }); return; }
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 4000) { res.status(400).json({ success: false, message: "Enter a message up to 4,000 characters." }); return; }
  try {
    const response = await requestGemini(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: "You are Mednexa AI, a cautious health information assistant. Do not diagnose, prescribe, or claim certainty. Give brief general triage guidance, identify emergency red flags and advise immediate local emergency care if present. For non-emergency symptoms, suggest one department from Cardiology, Dermatology, Dentistry, ENT, Gastroenterology, Neurology, Pediatrics, Orthopedics, or General Medicine. Return plain text with a line 'Suggested department: <department>' when relevant. State that this is not professional medical advice." }] }, contents: [{ role: "user", parts: [{ text: message.trim() }] }], generationConfig: { maxOutputTokens: 700 } }), signal: AbortSignal.timeout(60000),
    });
    const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    if (!response.ok) {
      const details = payload as { error?: { message?: string; status?: string } };
      console.error("Gemini request rejected:", response.status, details.error?.status ?? "unknown", details.error?.message ?? "No provider details.");
      res.status(502).json({ success: false, message: `Gemini rejected the request (${response.status}). Check the API key, enabled Gemini API, billing/access, and model name in server/.env.` });
      return;
    }
    const answer = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    if (!answer) { res.status(502).json({ success: false, message: "The AI returned no response." }); return; }
    const department = answer.match(/Suggested department:\s*([^\n.]+)/i)?.[1]?.trim();
    const specialists = department ? (await searchDoctors({ department, limit: "3" })).doctors.map((doctor) => ({ id: doctor._id.toHexString(), name: doctor.name, department: doctor.department, location: doctor.location })) : [];
    res.json({ success: true, data: { answer, specialists } });
  } catch (error) {
    const causeCode = error instanceof Error && error.cause && typeof error.cause === "object" && "code" in error.cause ? String(error.cause.code) : "";
    const detail = error instanceof Error ? `${error.name}: ${error.message}${causeCode ? ` (${causeCode})` : ""}` : "Unknown network or response error.";
    console.error("Gemini request failed:", detail);
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Gemini took longer than 60 seconds to respond. Try a shorter question or check the server's internet connection."
      : `Gemini request failed: ${detail}. Check server internet access, API key validity, and the configured model.`;
    res.status(502).json({ success: false, message });
  }
});
