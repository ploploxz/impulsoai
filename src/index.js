
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });

    // Comprobar que ImpulsoAI funciona
    if (url.pathname === "/api/health") {
      return json({
        success: true,
        app: "ImpulsoAI",
        version: "2.0.0",
        ai: Boolean(env.GEMINI_API_KEY)
      });
    }

    // Procesar conversaciones con Gemini
    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return json({ error: "Método no permitido" }, 405);
      }

      if (!env.GEMINI_API_KEY) {
        return json({
          error: "La inteligencia artificial no está configurada."
        }, 500);
      }

      try {
        const body = await request.json();

        const message = String(body.message || "").trim();

        if (!message || message.length > 8000) {
          return json({
            error: "Escribe un mensaje válido de máximo 8000 caracteres."
          }, 400);
        }

        const history = Array.isArray(body.history)
          ? body.history.slice(-12).map(item => ({
              role: item.role === "model" ? "model" : "user",
              parts: [{
                text: String(item.text || "").slice(0, 8000)
              }]
            })).filter(item => item.parts[0].text.trim())
          : [];

        // Evitar terminar el historial con un turno incompleto
        if (history.length && history[history.length - 1].role === "user") {
          history.pop();
        }

        history.push({
          role: "user",
          parts: [{ text: message }]
        });

        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{
                  text: `Eres ImpulsoAI, un asistente de inteligencia artificial integral.
Ayudas a personas de todo el mundo con creatividad, educación,
programación, negocios, tecnología, escritura, investigación
y resolución de problemas.
Responde en el idioma del usuario.
Sé claro, útil, amable y preciso.
Cuando no sepas algo, dilo con honestidad.
Explica paso a paso cuando sea necesario.`
                }]
              },
              contents: history,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 2048
              }
            })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          return json({
            error: "Gemini no pudo procesar tu solicitud.",
            details: result.error?.message || "Error de API"
          }, response.status);
        }

        const answer = result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim();

        if (!answer) {
          return json({
            error: "No se recibió una respuesta de la inteligencia artificial."
          }, 502);
        }

        return json({
          success: true,
          reply: answer
        });

      } catch (error) {
        return json({
          error: "No se pudo procesar la solicitud."
        }, 500);
      }
    }

    // Mostrar la aplicación web
    return env.ASSETS.fetch(request);
  }
};
