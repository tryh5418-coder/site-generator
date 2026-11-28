export const config = { path: "/api/generate" };

const SYSTEM = `You are a web designer. Return ONE complete, self-contained HTML file
(inline CSS and JS, no external files or images, mobile-responsive) for the site the user describes.
Keep it compact (under 150 lines total, minimal CSS). Output only the HTML, starting with <!DOCTYPE html>. No markdown fences, no commentary.`;

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let prompt;
  try { ({ prompt } = await req.json()); }
  catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  if (!prompt || prompt.length > 2000) {
    return Response.json({ error: "Enter a description under 2000 characters." }, { status: 400 });
  }
  const model = Netlify.env.get("GEMINI_MODEL") || "gemini-flash-lite-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": Netlify.env.get("GEMINI_API_KEY"),
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 4000 },
      }),
    }
  );
  if (!res.ok) return Response.json({ error: "The AI request failed. Check your API key." }, { status: 502 });
  const data = await res.json();
  let html = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  html = html.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
  return Response.json({ html });
};