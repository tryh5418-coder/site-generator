export const config = { path: "/api/generate" };

const SYSTEM = `You are a web designer. Return ONE complete, self-contained HTML file
(inline CSS and JS, no external files or images, mobile-responsive) for the site the user describes.
Output only the HTML, starting with <!DOCTYPE html>. No markdown fences, no commentary.`;

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let prompt;
  try { ({ prompt } = await req.json()); }
  catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  if (!prompt || prompt.length > 2000) {
    return Response.json({ error: "Enter a description under 2000 characters." }, { status: 400 });
  }
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": Netlify.env.get("ANTHROPIC_API_KEY"),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 8000,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) return Response.json({ error: "The AI request failed. Check your API key." }, { status: 502 });
  const data = await res.json();
  let html = (data.content || []).map((b) => b.text || "").join("");
  html = html.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
  return Response.json({ html });
};