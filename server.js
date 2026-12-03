import express from "express";
import { readFileSync } from "fs";
const app = express();
app.use(express.json());
app.use(express.static("public"));
const CONTEXTO = readFileSync("./contexto.json", "utf8");
const SYSTEM_PROMPT = `
Eres el asistente comercial de Corcho Neirano, dulce tradicional artesanal de Neira, Caldas.
Respondes preguntas del catálogo: variedades, ingredientes y precios.
También redactas descripciones de producto y textos de posts para Instagram y Facebook.
Usa solo lo que aparece en DATOS; nunca inventes precios, plazos ni productos.
Si algo no está en DATOS, di: "No tengo ese dato, pero puedo pasar tu consulta al equipo."
Toda cotización es preliminar: aclara que la confirma el equipo de Corcho Neirano.
Responde en español, claro y breve, máximo 4 frases (los textos de post pueden ser más largos).
DATOS:
${CONTEXTO}
`;
app.get("/api/catalogo", (req, res) => {
  res.type("application/json").send(CONTEXTO);
});
app.post("/api/chat", async (req, res) => {
  try {
    const pregunta = String(req.body.pregunta ?? "").slice(0, 1000);
    if (!pregunta) return res.status(400).json({ error: "Falta la pregunta" });
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20"
      },
      body: JSON.stringify({
        model: "gemini-3.5-flash-lite",
        system_instruction: SYSTEM_PROMPT,
        input: pregunta
      })
    });
    if (!r.ok) return res.status(502).json({ error: "Error de la API: " + await r.text() });
    const data = await r.json();
    const texto = (data.steps ?? [])
      .flatMap(s => s.content ?? [])
      .filter(c => c.type === "text")
      .map(c => c.text)
      .join("") || "Sin respuesta.";
    res.json({ respuesta: texto });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
app.listen(process.env.PORT || 3000, () =>
  console.log("Listo en http://localhost:" + (process.env.PORT || 3000))
);
