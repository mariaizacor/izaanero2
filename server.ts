import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Backend For Frontend (Streaming)
  app.post("/api/chat", async (req, res) => {
    // Definimos cabeceras para Server-Sent Events (SSE)
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    
    try {
      const { messages, systemInstruction } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        res.write(`data: ${JSON.stringify({ error: "API Key no configurada en el servidor." })}\n\n`);
        return res.end();
      }

      const formattedMessages = messages.map((m: any) => ({
        role: m.role,
        parts: [{ text: m.parts[0].text }]
      }));

      // Usando el estilo y config (modelo, busqueda, pensamiento) de tu snippet python:
      const responseStream = await ai.models.generateContentStream({
        model: "gemini-3.1-flash-lite-preview",
        contents: formattedMessages,
        config: {
          systemInstruction: systemInstruction,
          thinkingConfig: {
            thinkingLevel: "MINIMAL" as any,
          },
          tools: [{ googleSearch: {} }],
        }
      });

      // Iteramos el chunk igual que el for chunk in client.models.generate_content_stream
      for await (const chunk of responseStream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }
      
      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (error: any) {
      console.error("Error en Serverless Function:", error);
      res.write(`data: ${JSON.stringify({ error: "Interferencia en las líneas de telégrafo." })}\n\n`);
      res.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = import.meta.dirname;
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
